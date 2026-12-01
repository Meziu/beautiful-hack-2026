#!/usr/bin/env python3
"""
csv_inventory.py - Find all CSV files in a directory and report their metadata.

Usage:
    python csv_inventory.py /path/to/dir                 # prints JSON to the terminal
    python csv_inventory.py /path/to/dir -o inventory.json
    python csv_inventory.py /path/to/dir --no-recursive  # top level only
    python csv_inventory.py /path/to/dir --sample 3      # also include 3 sample rows
    python csv_inventory.py /path/to/dir --no-hash       # skip SHA-256 (faster)

By default NO row data is included - only file info, column names and guessed
column types - so the output is safe to paste elsewhere. Title/notice lines found
above the real header (common in government exports) are included as
"preamble_text" because they usually describe the file. Use --sample only if you
are comfortable sharing a few real rows.

Only the Python standard library is required (3.8+).
"""

import argparse
import codecs
import csv
import hashlib
import itertools
import json
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone

csv.field_size_limit(min(sys.maxsize, 2**31 - 1))

DELIMITERS = ",;\t|"
HEAD_BYTES = 256 * 1024   # text used to guess the delimiter
PREVIEW_ROWS = 200        # rows used to locate the header row
TYPE_SAMPLE_ROWS = 1000   # data rows used to guess column types

INT_RE = re.compile(r"^[+-]?\d+$")
FLOAT_RE = re.compile(r"^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$")
IT_FLOAT_RE = re.compile(r"^[+-]?(\d{1,3}(\.\d{3})+|\d+),\d+$")  # 1.234,56 or 12,5
BOOLS = {"true", "false", "yes", "no", "t", "f", "y", "n", "si", "sì"}
DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y", "%m/%d/%Y", "%d-%m-%Y", "%d.%m.%Y",
                "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S", "%d/%m/%Y %H:%M:%S")


# ----------------------------------------------------------------- discovery
def find_csv_files(root, recursive=True):
    """Yield absolute paths of all .csv files (case-insensitive) under root."""
    if recursive:
        for dirpath, _dirnames, filenames in os.walk(root):
            for name in sorted(filenames):
                if name.lower().endswith(".csv"):
                    yield os.path.join(dirpath, name)
    else:
        for name in sorted(os.listdir(root)):
            path = os.path.join(root, name)
            if os.path.isfile(path) and name.lower().endswith(".csv"):
                yield path


def file_hash(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


# ------------------------------------------------------------------ encoding
def _decodes_fully(path, encoding):
    """True if the WHOLE file decodes cleanly (not just the first chunk)."""
    decoder = codecs.getincrementaldecoder(encoding)()
    try:
        with open(path, "rb") as f:
            while True:
                chunk = f.read(1024 * 1024)
                if not chunk:
                    break
                decoder.decode(chunk)
            decoder.decode(b"", final=True)
        return True
    except UnicodeDecodeError:
        return False


def detect_encoding(path):
    """
    UTF-16/32 are only chosen when the file has a BOM or the classic null-byte
    pattern (almost any bytes "decode" as UTF-16, which causes false positives).
    """
    with open(path, "rb") as f:
        start = f.read(4)

    if start.startswith((codecs.BOM_UTF32_LE, codecs.BOM_UTF32_BE)):
        candidates = ["utf-32"]
    elif start.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)):
        candidates = ["utf-16"]
    elif len(start) == 4 and start[1] == 0 and start[3] == 0 and start[0] != 0:
        candidates = ["utf-16-le"]
    elif len(start) == 4 and start[0] == 0 and start[2] == 0 and start[1] != 0:
        candidates = ["utf-16-be"]
    else:
        candidates = ["utf-8-sig", "cp1252"]

    for enc in candidates + ["latin-1"]:  # latin-1 never fails: last resort
        if _decodes_fully(path, enc):
            return enc
    return "unknown"


# ----------------------------------------------------------------- structure
def detect_delimiter(head):
    """
    Choose the delimiter that splits the first lines into the most consistent,
    widest rows. More reliable than csv.Sniffer on files with title lines or
    many trailing empty columns.
    """
    if "\n" in head:
        head = head.rsplit("\n", 1)[0]
    lines = head.splitlines()[:PREVIEW_ROWS]
    best, best_score = ",", 0.0
    for d in DELIMITERS:
        rows = [r for r in csv.reader(lines, delimiter=d) if r]
        if not rows:
            continue
        counts = Counter(len(r) for r in rows)
        modal, n = counts.most_common(1)[0]
        if modal < 2:
            continue
        score = (n / len(rows)) * min(modal, 50)
        if score > best_score:
            best, best_score = d, score
    return best


def effective_len(row):
    """Length of a row ignoring trailing empty cells."""
    n = len(row)
    while n and not row[n - 1].strip():
        n -= 1
    return n


def find_header_row(rows):
    """
    Index of the first row that is as 'full' as a typical row. Skips title or
    notice lines (which have only one or two filled cells) above the real header.
    """
    counts = [sum(1 for c in r if c.strip()) for r in rows]
    multi = [c for c in counts if c >= 2]
    if not multi:
        for i, c in enumerate(counts):
            if c >= 1:
                return i
        return 0
    target = Counter(multi).most_common(1)[0][0]
    for i, c in enumerate(counts):
        if c >= target:
            return i
    return 0


def looks_like_header(row):
    """A row is a header unless it is empty or every non-empty cell looks numeric."""
    cells = [c.strip() for c in row if c.strip()]
    if not cells:
        return False
    return not all(INT_RE.match(c) or FLOAT_RE.match(c) or IT_FLOAT_RE.match(c) for c in cells)


def clean_name(name):
    return re.sub(r"\s+", " ", name).strip()


def guess_type(values):
    """Guess a simple type from a list of string values."""
    vals = [v.strip() for v in values if v and v.strip()]
    if not vals:
        return "empty"

    if all(INT_RE.match(v) for v in vals):
        # codes such as 000123 must stay text, otherwise the zeros get lost
        if any(len(v.lstrip("+-")) > 1 and v.lstrip("+-").startswith("0") for v in vals):
            return "integer_with_leading_zeros"
        return "integer"
    if all(FLOAT_RE.match(v) for v in vals):
        return "float"
    if all(IT_FLOAT_RE.match(v) or INT_RE.match(v) for v in vals):
        return "float_decimal_comma"
    if all(v.lower() in BOOLS for v in vals):
        return "boolean"
    for fmt in DATE_FORMATS:
        try:
            for v in vals:
                datetime.strptime(v, fmt)
            return "date/datetime"
        except ValueError:
            continue
    return "text"


# ---------------------------------------------------------------- inspection
def inspect_csv(path, root, sample=0, do_hash=True):
    stat = os.stat(path)
    info = {
        "file_name": os.path.basename(path),
        "relative_path": os.path.relpath(path, root),
        "size_bytes": stat.st_size,
        "modified_utc": datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(timespec="seconds"),
        "created_utc": datetime.fromtimestamp(stat.st_ctime, tz=timezone.utc).isoformat(timespec="seconds"),
    }
    if do_hash:
        info["sha256"] = file_hash(path)

    if stat.st_size == 0:
        info.update({"encoding": None, "delimiter": None, "row_count": 0, "column_count": 0,
                     "columns": [], "note": "empty file"})
        return info

    encoding = detect_encoding(path)
    info["encoding"] = encoding
    if encoding == "unknown":
        info["error"] = "could not decode file with common encodings"
        return info

    try:
        with open(path, "r", encoding=encoding, newline="") as f:
            head = f.read(HEAD_BYTES)
            f.seek(0)
            delimiter = detect_delimiter(head)
            info["delimiter"] = delimiter

            reader = csv.reader(f, delimiter=delimiter)
            preview = list(itertools.islice(reader, PREVIEW_ROWS))
            if not preview:
                info.update({"row_count": 0, "column_count": 0, "columns": [], "note": "no rows"})
                return info

            header_idx = find_header_row(preview)
            header_row = preview[header_idx]
            has_header = looks_like_header(header_row)
            info["has_header_guess"] = has_header

            if header_idx:
                lines = [" ".join(c.strip() for c in r if c.strip()) for r in preview[:header_idx]]
                lines = [l[:300] for l in lines if l]
                info["preamble_rows_skipped"] = header_idx
                if lines:
                    info["preamble_text"] = lines[:3]

            data_start = header_idx + 1 if has_header else header_idx
            first_data = preview[data_start:]

            data_lens = [effective_len(r) for r in first_data if effective_len(r) > 0]
            modal_len = Counter(data_lens).most_common(1)[0][0] if data_lens else 0
            ncols = max(effective_len(header_row), modal_len) or len(header_row)

            if has_header:
                names = [clean_name(header_row[i]) if i < len(header_row) else "" for i in range(ncols)]
                names = [n or f"unnamed_{i + 1}" for i, n in enumerate(names)]
            else:
                names = [f"column_{i + 1}" for i in range(ncols)]

            type_values = [[] for _ in range(ncols)]
            sample_rows = []
            row_count = blank_rows = too_many = too_few = 0

            for row in itertools.chain(first_data, reader):
                n = effective_len(row)
                if n == 0:
                    blank_rows += 1
                    continue
                row_count += 1
                if n > ncols:
                    too_many += 1
                elif len(row) < ncols:
                    too_few += 1
                if row_count <= TYPE_SAMPLE_ROWS:
                    for i in range(min(ncols, len(row))):
                        type_values[i].append(row[i])
                if sample and len(sample_rows) < sample:
                    sample_rows.append(row[:ncols])

        info["row_count"] = row_count
        info["column_count"] = ncols
        info["columns"] = [{"name": names[i], "guessed_type": guess_type(type_values[i])}
                           for i in range(ncols)]
        if blank_rows:
            info["blank_rows"] = blank_rows
        if too_many:
            info["rows_with_extra_columns"] = too_many
        if too_few:
            info["rows_with_missing_columns"] = too_few
        if sample:
            info["sample_rows"] = sample_rows
    except Exception as exc:  # keep going if one file is broken
        info["error"] = f"{type(exc).__name__}: {exc}"

    return info


def main():
    parser = argparse.ArgumentParser(description="List CSV files in a directory with metadata.")
    parser.add_argument("directory", help="Directory to scan")
    parser.add_argument("-o", "--output", help="Write JSON to this file instead of printing it")
    parser.add_argument("--no-recursive", action="store_true", help="Do not scan subdirectories")
    parser.add_argument("--sample", type=int, default=0, metavar="N",
                        help="Include N sample rows per file (off by default)")
    parser.add_argument("--no-hash", action="store_true", help="Skip SHA-256 hashing")
    args = parser.parse_args()

    root = os.path.abspath(args.directory)
    if not os.path.isdir(root):
        sys.exit(f"Error: '{args.directory}' is not a directory.")

    files = [inspect_csv(p, root, args.sample, not args.no_hash)
             for p in find_csv_files(root, recursive=not args.no_recursive)]

    result = {
        "scanned_directory": root,
        "scanned_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "csv_file_count": len(files),
    }

    by_hash = defaultdict(list)
    for fi in files:
        if "sha256" in fi:
            by_hash[fi["sha256"]].append(fi["relative_path"])
    identical = [names for names in by_hash.values() if len(names) > 1]
    if identical:
        result["identical_files"] = identical

    result["files"] = files
    text = json.dumps(result, indent=2, ensure_ascii=False)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Wrote metadata for {len(files)} CSV file(s) to {args.output}")
    else:
        print(text)


if __name__ == "__main__":
    main()
