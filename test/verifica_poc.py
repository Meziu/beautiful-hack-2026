#!/usr/bin/env python3
"""Verifica il collegamento patologia -> centri/regione -> promotori.
Uso: python3 verifica_poc.py <cartella_datasets>   (solo libreria standard)"""
import csv, re, sys
from pathlib import Path

PATOLOGIE = {
    "Diabete": r"(?<!non-)(?<!non )(?<!non)diabet(?!\w*\s+insipid)",
    "Leucemia": r"leucemi|leuka?emi",
    "SLA": r"amiotrofic|amyotrophic|\bSLA\b",
}
# colonne in cui cercare la patologia (AREA_TERAPEUTICA e' troppo generica)
TESTO = ["CONDIZIONE_CLINICA_TECNICO", "CONDIZIONE_CLINICA", "TITOLO_STUDIO"]
CAMPI = ["NUMERO_EUDRACT", "CENTRO_PARTECIPANTE", "REGIONE_CENTRO_PARTECIPANTE",
         "PROMOTORE", "CONTATTO_PROMOTORE"]

def leggi(percorso):
    with open(percorso, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, delimiter=";"))

def val(riga, campo):
    return (riga.get(campo) or "").strip()

def main(cartella):
    cartella = Path(cartella)
    approvate = leggi(cartella / "20250103_sc_approvate.csv")
    concluse = {val(r, "NUMERO_EUDRACT") for r in leggi(cartella / "20250103_sc_concluse.csv")} - {""}
    uscita = []
    for nome, regex in PATOLOGIE.items():
        # \bSLA\b resta sensibile alle maiuscole, il resto no
        parti = regex.split("|")
        pattern = re.compile("|".join(p if p == r"\bSLA\b" else f"(?i:{p})" for p in parti))
        righe = [r for r in approvate if any(pattern.search(val(r, c)) for c in TESTO)]
        studi = {val(r, "NUMERO_EUDRACT") for r in righe} - {""}
        print(f"\n== {nome} ==")
        print(f"righe: {len(righe)} | studi distinti: {len(studi)} | presenti anche in 'concluse': {len(studi & concluse)}")
        for c in CAMPI:
            pieni = sum(bool(val(r, c)) for r in righe)
            print(f"  {c}: compilato {pieni}/{len(righe)}, valori distinti {len({val(r, c) for r in righe} - {''})}")
        for campo in ["REGIONE_CENTRO_PARTECIPANTE", "CENTRO_PARTECIPANTE"]:
            print(f"  esempi {campo}:", sorted({val(r, campo) for r in righe} - {""})[:5])
        for r in righe:
            uscita.append({"PATOLOGIA_DEMO": nome, **{c: val(r, c) for c in TESTO + CAMPI},
                           "IN_CONCLUSE": val(r, "NUMERO_EUDRACT") in concluse})
    with open("collegamenti_demo.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, ["PATOLOGIA_DEMO"] + TESTO + CAMPI + ["IN_CONCLUSE"], delimiter=";")
        w.writeheader(); w.writerows(uscita)
    print(f"\nScritto collegamenti_demo.csv ({len(uscita)} righe)")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
