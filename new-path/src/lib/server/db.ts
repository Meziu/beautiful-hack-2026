import { Database } from 'bun:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type DiseaseKey = 'sla' | 'diabete' | 'leucemia';

export type TherapyRow = {
  eudract: string;
  title: string;
  acronym: string | null;
  condition: string | null;
  area: string | null;
  phase: string | null;
  sponsor: string | null;
  contactEmail: string | null;
  centerName: string | null;
  centerRegion: string | null;
  centerWarning: string | null;
};

export type DiseaseReport = {
  disease: {
    key: DiseaseKey;
    name: string;
    isRare: boolean;
    exemption: {
      code: string;
      name: string;
      source: string;
      note: string;
    };
  };
  therapies: TherapyRow[];
  summary: {
    studies: number;
    centers: number;
    rows: number;
    studiesWithoutCenter: number;
  };
};

export type CenterSummary = {
  name: string;
  region: string | null;
  studyCount: number;
};

export type DiseaseSummary = {
  key: DiseaseKey;
  name: string;
  isRare: boolean;
  exemptionCode: string;
  exemptionName: string;
  exemptionSource: string;
  exemptionNote: string;
};

export type DbStats = {
  databasePath: string;
  studies: number;
  centerRows: number;
  diseases: number;
};

export type ImportReport = {
  csvPath: string;
  rowsRead: number;
  rowsSkipped: number;
  studiesInserted: number;
  centerRows: number;
  studiesWithoutCenter: number;
  duplicatesIgnored: number;
  committeeWarnings: number;
};

// ---------------------------------------------------------------------------
// Costanti di configurazione (catalogo manuale, non derivato dal CSV)
// ---------------------------------------------------------------------------

const DISEASE_KEYS: DiseaseKey[] = ['sla', 'diabete', 'leucemia'];

const EXEMPTION_NOTE =
  'Codice di esenzione indicativo, da confermare con ASL/medico. ' +
  'Codice indicativo, da verificare con ASL/medico.';

const DISEASE_SEED: Array<{
  key: DiseaseKey;
  name: string;
  isRare: boolean;
  exemptionCode: string;
  exemptionName: string;
  exemptionSource: string;
  includePatterns: string[];
  excludePatterns: string[];
}> = [
  {
    key: 'sla',
    name: 'Sclerosi laterale amiotrofica (SLA)',
    isRare: true,
    exemptionCode: 'RF0100',
    exemptionName: 'Esenzione SLA',
    exemptionSource: 'DPCM 12/01/2017, allegato malattie rare',
    includePatterns: ['sclerosi laterale amiotrofica', 'sla', 'malattia di lou gehrig'],
    excludePatterns: [],
  },
  {
    key: 'diabete',
    name: 'Diabete di tipo 1',
    isRare: false,
    exemptionCode: '013',
    exemptionName: 'Esenzione diabete mellito',
    exemptionSource: 'DM 329/1999 / DPCM LEA, codice 013',
    includePatterns: [
      'diabete di tipo 1',
      'diabete tipo 1',
      'diabete mellito di tipo 1',
      'dt1',
      't1d',
    ],
    excludePatterns: ['non diabetica', 'non diabetico', 'senza diabete'],
  },
  {
    key: 'leucemia',
    name: 'Leucemia',
    isRare: false,
    exemptionCode: '048',
    exemptionName: 'Esenzione patologie oncologiche',
    exemptionSource: 'DM 329/1999 / DPCM LEA, codice 048',
    includePatterns: [
      'leucemia',
      'leucemie',
      'leukaemia',
      'lma',
      'lla',
      'lmc',
      'llc',
      'cml',
      'cll',
      'aml',
      'sll',
    ],
    excludePatterns: [],
  },
];

// Le 23 colonne attese nel CSV. Solo alcune vengono importate; le altre
// servono a validare il tracciato e a ignorare esplicitamente i campi vietati.
const EXPECTED_HEADER = [
  'CONDIZIONE_CLINICA_TECNICO',
  'CONDIZIONE_CLINICA',
  'AREA_TERAPEUTICA',
  'TITOLO_STUDIO',
  'NOME_STUDIO',
  'NUMERO_EUDRACT',
  'FASE',
  'VALUTAZIONE_AC',
  'DATA_VAL_AC',
  'VALUTAZIONE_CEC',
  'DATA_VAL_CEC',
  'ETA_PEDIATRICA',
  'ADULTI',
  'ANZIANI',
  'FEMMINE',
  'MASCHI',
  'CENTRO_COORDINATORE',
  'REGIONE_CENTRO_COORDINATORE',
  'CENTRO_PARTECIPANTE',
  'REGIONE_CENTRO_PARTECIPANTE',
  'PROMOTORE',
  'CONTATTO_PROMOTORE',
  'RICHIEDENTE',
] as const;

const DEFAULT_CSV_PATH = fileURLToPath(
  new URL('../../../datasets/20250103_sc_approvate.csv', import.meta.url),
);
const DEFAULT_DATABASE_PATH = './app.sqlite';

// ---------------------------------------------------------------------------
// Normalizzazione e matching
// ---------------------------------------------------------------------------

/**
 * Minuscolo, niente accenti, ogni carattere non alfanumerico diventa spazio,
 * spazi multipli compressi. Il risultato è circondato da uno spazio.
 *
 * Esempio: "Sclerosi Laterale Amiotrofica (SLA)"
 *       -> " sclerosi laterale amiotrofica sla "
 */
export function normalizeText(value: string | null | undefined): string {
  const input = value ?? '';
  const lower = input.toLocaleLowerCase('it-IT');
  const withoutAccents = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleaned = withoutAccents.replace(/[^a-z0-9]+/g, ' ');
  const compact = cleaned.replace(/ +/g, ' ').trim();
  return ` ${compact} `;
}

function aliasForSql(pattern: string): string {
  return normalizeText(pattern).trim();
}

// ---------------------------------------------------------------------------
// Connessione singleton
// ---------------------------------------------------------------------------

type DbHandle = {
  db: Database;
  path: string;
};

const globalForDb = globalThis as typeof globalThis & {
  __beautifulHack2026Db?: DbHandle;
};

function databasePath(): string {
  const configured = process.env.DATABASE_PATH?.trim() || DEFAULT_DATABASE_PATH;
  if (configured === ':memory:') return configured;
  return resolve(configured);
}

function createSchema(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS diseases (
      key TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      is_rare INTEGER NOT NULL,
      exemption_code TEXT NOT NULL,
      exemption_name TEXT NOT NULL,
      exemption_source TEXT NOT NULL,
      include_patterns TEXT NOT NULL,
      exclude_patterns TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS studies (
      id INTEGER PRIMARY KEY,
      eudract TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      acronym TEXT,
      condition_text TEXT,
      condition_technical TEXT,
      area TEXT,
      phase TEXT,
      sponsor TEXT,
      contact_email TEXT,
      search_text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_centers (
      id INTEGER PRIMARY KEY,
      study_id INTEGER NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
      center_name TEXT NOT NULL,
      center_region TEXT,
      center_warning TEXT,
      UNIQUE(study_id, center_name, center_region)
    );

    CREATE INDEX IF NOT EXISTS idx_study_centers_study_id
      ON study_centers(study_id);
    CREATE INDEX IF NOT EXISTS idx_study_centers_center_name
      ON study_centers(center_name);
  `);
}

function seedDiseases(db: Database): void {
  const upsert = db.query(`
    INSERT INTO diseases (
      key, name, is_rare, exemption_code, exemption_name,
      exemption_source, include_patterns, exclude_patterns
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      name = excluded.name,
      is_rare = excluded.is_rare,
      exemption_code = excluded.exemption_code,
      exemption_name = excluded.exemption_name,
      exemption_source = excluded.exemption_source,
      include_patterns = excluded.include_patterns,
      exclude_patterns = excluded.exclude_patterns
  `);

  const seed = db.transaction(() => {
    for (const disease of DISEASE_SEED) {
      upsert.run(
        disease.key,
        disease.name,
        disease.isRare ? 1 : 0,
        disease.exemptionCode,
        disease.exemptionName,
        disease.exemptionSource,
        JSON.stringify(disease.includePatterns),
        JSON.stringify(disease.excludePatterns),
      );
    }
  });

  seed();
}

function openDatabase(): DbHandle {
  const path = databasePath();

  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }

  const db = new Database(path, { create: true });
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  createSchema(db);
  seedDiseases(db);

  return { db, path };
}

function getDb(): DbHandle {
  const current = globalForDb.__beautifulHack2026Db;
  const desiredPath = databasePath();

  if (current && current.path === desiredPath) {
    return current;
  }

  if (current) {
    current.db.close();
  }

  const handle = openDatabase();
  globalForDb.__beautifulHack2026Db = handle;
  return handle;
}

// ---------------------------------------------------------------------------
// Query pubbliche
// ---------------------------------------------------------------------------

type DiseaseRow = {
  key: string;
  name: string;
  is_rare: number;
  exemption_code: string;
  exemption_name: string;
  exemption_source: string;
  include_patterns: string;
  exclude_patterns: string;
};

type ReportRow = {
  eudract: string;
  title: string;
  acronym: string | null;
  condition: string | null;
  area: string | null;
  phase: string | null;
  sponsor: string | null;
  contact_email: string | null;
  center_name: string | null;
  center_region: string | null;
  center_warning: string | null;
};

function isDiseaseKey(value: string): value is DiseaseKey {
  return (DISEASE_KEYS as string[]).includes(value);
}

export function getDiseaseReport(diseaseKey: DiseaseKey): DiseaseReport {
  if (!isDiseaseKey(diseaseKey)) {
    throw new Error(
      `Malattia sconosciuta "${String(diseaseKey)}". Valori ammessi: sla, diabete, leucemia.`,
    );
  }

  const { db } = getDb();

  const disease = db
    .query<DiseaseRow, [string]>(
      `SELECT key, name, is_rare, exemption_code, exemption_name,
              exemption_source, include_patterns, exclude_patterns
       FROM diseases
       WHERE key = ?`,
    )
    .get(diseaseKey);

  if (!disease) {
    throw new Error(`La malattia "${diseaseKey}" non è presente nel catalogo.`);
  }

  const includePatterns = JSON.parse(disease.include_patterns) as string[];
  const excludePatterns = JSON.parse(disease.exclude_patterns) as string[];

  const includeClauses = includePatterns.map(
    () => `instr(s.search_text, ' ' || ? || ' ') > 0`,
  );
  const excludeClauses = excludePatterns.map(
    () => `instr(s.search_text, ' ' || ? || ' ') = 0`,
  );

  const whereParts = [
    `(${includeClauses.join(' OR ')})`,
    ...excludeClauses.map((clause) => `(${clause})`),
  ];
  const params = [
    ...includePatterns.map(aliasForSql),
    ...excludePatterns.map(aliasForSql),
  ];

  const rows = db
    .query<ReportRow, string[]>(
      `SELECT
         s.eudract,
         s.title,
         s.acronym,
         s.condition_text AS condition,
         s.area,
         s.phase,
         s.sponsor,
         s.contact_email,
         c.center_name,
         c.center_region,
         c.center_warning
       FROM studies s
       LEFT JOIN study_centers c ON c.study_id = s.id
       WHERE ${whereParts.join(' AND ')}
       ORDER BY s.title COLLATE NOCASE,
                c.center_region COLLATE NOCASE,
                c.center_name COLLATE NOCASE`,
    )
    .all(...params);

  const therapies: TherapyRow[] = rows.map((row) => ({
    eudract: row.eudract,
    title: row.title,
    acronym: row.acronym,
    condition: row.condition,
    area: row.area,
    phase: row.phase,
    sponsor: row.sponsor,
    contactEmail: row.contact_email,
    centerName: row.center_name,
    centerRegion: row.center_region,
    centerWarning: row.center_warning,
  }));

  const studyIds = new Set<string>();
  const centers = new Set<string>();
  const studiesWithoutCenter = new Set<string>();

  for (const row of therapies) {
    studyIds.add(row.eudract);
    if (row.centerName === null) {
      studiesWithoutCenter.add(row.eudract);
    } else {
      centers.add(`${row.centerName}\u0000${row.centerRegion ?? ''}`);
    }
  }

  return {
    disease: {
      key: disease.key as DiseaseKey,
      name: disease.name,
      isRare: disease.is_rare === 1,
      exemption: {
        code: disease.exemption_code,
        name: disease.exemption_name,
        source: disease.exemption_source,
        note: EXEMPTION_NOTE,
      },
    },
    therapies,
    summary: {
      studies: studyIds.size,
      centers: centers.size,
      rows: therapies.length,
      studiesWithoutCenter: studiesWithoutCenter.size,
    },
  };
}

export function searchCenters(query?: string, region?: string): CenterSummary[] {
  const { db } = getDb();

  // Confronto in TypeScript: così è case-insensitive e ignora anche gli
  // accenti, cosa che lower() di SQLite non garantisce sui caratteri non ASCII.
  const nameTerm = normalizeText(query).trim();
  const regionTerm = normalizeText(region).trim();

  const rows = db
    .query<
      { name: string; region: string | null; studyCount: number },
      []
    >(
      `SELECT
         c.center_name AS name,
         c.center_region AS region,
         COUNT(DISTINCT c.study_id) AS studyCount
       FROM study_centers c
       GROUP BY c.center_name, c.center_region
       ORDER BY c.center_name COLLATE NOCASE, c.center_region COLLATE NOCASE`,
    )
    .all();

  return rows
    .filter((row) => {
      if (nameTerm && !normalizeText(row.name).includes(` ${nameTerm} `)) {
        return false;
      }
      if (
        regionTerm &&
        !normalizeText(row.region).includes(` ${regionTerm} `)
      ) {
        return false;
      }
      return true;
    })
    .slice(0, 100)
    .map((row) => ({
      name: row.name,
      region: row.region,
      studyCount: row.studyCount,
    }));
}

export function listDiseases(): DiseaseSummary[] {
  const { db } = getDb();

  const rows = db
    .query<
      {
        key: string;
        name: string;
        is_rare: number;
        exemption_code: string;
        exemption_name: string;
        exemption_source: string;
      },
      []
    >(
      `SELECT key, name, is_rare, exemption_code, exemption_name, exemption_source
       FROM diseases
       ORDER BY CASE key
         WHEN 'diabete' THEN 1
         WHEN 'leucemia' THEN 2
         WHEN 'sla' THEN 3
         ELSE 4
       END`,
    )
    .all();

  return rows.map((row) => ({
    key: row.key as DiseaseKey,
    name: row.name,
    isRare: row.is_rare === 1,
    exemptionCode: row.exemption_code,
    exemptionName: row.exemption_name,
    exemptionSource: row.exemption_source,
    exemptionNote: EXEMPTION_NOTE,
  }));
}

export type StudyDetail = {
  eudract: string;
  title: string;
  acronym: string | null;
  condition: string | null;
  area: string | null;
  phase: string | null;
  sponsor: string | null;
  contactEmail: string | null;
  centers: Array<{ name: string; region: string | null; warning: string | null }>;
};

export function getStudyByEudract(eudract: string): StudyDetail | null {
  const { db } = getDb();

  const study = db
    .query<
      {
        eudract: string;
        title: string;
        acronym: string | null;
        condition: string | null;
        area: string | null;
        phase: string | null;
        sponsor: string | null;
        contact_email: string | null;
      },
      [string]
    >(
      `SELECT eudract, title, acronym, condition_text AS condition, area, phase,
              sponsor, contact_email
       FROM studies
       WHERE eudract = ?`,
    )
    .get(eudract);

  if (!study) return null;

  const centers = db
    .query<{ name: string; region: string | null; warning: string | null }, [string]>(
      `SELECT center_name AS name, center_region AS region, center_warning AS warning
       FROM study_centers
       WHERE study_id = (SELECT id FROM studies WHERE eudract = ?)
       ORDER BY center_region COLLATE NOCASE, center_name COLLATE NOCASE`,
    )
    .all(eudract);

  return {
    eudract: study.eudract,
    title: study.title,
    acronym: study.acronym,
    condition: study.condition,
    area: study.area,
    phase: study.phase,
    sponsor: study.sponsor,
    contactEmail: study.contact_email,
    centers,
  };
}

/** Importa il CSV AIFA la prima volta che il server viene usato. */
export function ensureImported(): ImportReport | null {
  const stats = getDbStats();
  if (stats.studies > 0) return null;
  return importApprovedStudies();
}

export function getDbStats(): DbStats {
  const { db, path } = getDb();

  const studies = db
    .query<{ n: number }, []>('SELECT COUNT(*) AS n FROM studies')
    .get()?.n ?? 0;
  const centerRows = db
    .query<{ n: number }, []>('SELECT COUNT(*) AS n FROM study_centers')
    .get()?.n ?? 0;
  const diseases = db
    .query<{ n: number }, []>('SELECT COUNT(*) AS n FROM diseases')
    .get()?.n ?? 0;

  return {
    databasePath: path,
    studies,
    centerRows,
    diseases,
  };
}

// ---------------------------------------------------------------------------
// Parser CSV minimale (senza dipendenze)
// ---------------------------------------------------------------------------

function parseCsv(text: string): string[][] {
  let source = text;
  if (source.charCodeAt(0) === 0xfeff) {
    source = source.slice(1);
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let index = 0;

  while (index < source.length) {
    const char = source[index];

    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }

    if (char === ';') {
      row.push(field);
      field = '';
      index += 1;
      continue;
    }

    if (char === '\r' || char === '\n') {
      if (char === '\r' && source[index + 1] === '\n') {
        index += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      index += 1;
      continue;
    }

    field += char;
    index += 1;
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function isBlankRow(row: string[]): boolean {
  return row.every((value) => value.trim() === '');
}

function missing(value: string | undefined): boolean {
  const trimmed = (value ?? '').trim();
  return trimmed === '' || trimmed === '-';
}

function optional(value: string | undefined): string | null {
  if (missing(value)) return null;
  return (value as string).trim();
}

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function centerWarning(centerName: string): string | null {
  const upper = centerName.toUpperCase();
  if (
    upper.includes('COMITATO ETICO') ||
    upper.includes('CET') ||
    upper.includes('STRUTTURA PER')
  ) {
    return 'probabile comitato etico';
  }
  return null;
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

type StudyAccumulator = {
  eudract: string;
  rows: string[][];
};

export function importApprovedStudies(csvPath?: string): ImportReport {
  const { db } = getDb();
  const sourcePath = resolve(csvPath?.trim() || DEFAULT_CSV_PATH);

  let text: string;
  try {
    text = readFileSync(sourcePath, 'utf8');
  } catch {
    throw new Error(`Impossibile leggere il CSV: ${sourcePath}`);
  }

  const parsed = parseCsv(text);
  if (parsed.length === 0) {
    throw new Error(`CSV vuoto: ${sourcePath}`);
  }

  const header = parsed[0].map((value) => value.trim());
  const headerIndex = new Map<string, number>();
  header.forEach((name, position) => {
    if (!headerIndex.has(name)) headerIndex.set(name, position);
  });

  const missingColumns = EXPECTED_HEADER.filter((name) => !headerIndex.has(name));
  if (missingColumns.length > 0) {
    throw new Error(
      `Header CSV non valido: mancano ${missingColumns.length} colonne attese (${missingColumns.join(', ')}).`,
    );
  }

  const column = (name: (typeof EXPECTED_HEADER)[number]): number => {
    const position = headerIndex.get(name);
    if (position === undefined) {
      throw new Error(`Colonna attesa non trovata: ${name}`);
    }
    return position;
  };

  const idx = {
    eudract: column('NUMERO_EUDRACT'),
    title: column('TITOLO_STUDIO'),
    acronym: column('NOME_STUDIO'),
    condition: column('CONDIZIONE_CLINICA'),
    conditionTechnical: column('CONDIZIONE_CLINICA_TECNICO'),
    area: column('AREA_TERAPEUTICA'),
    phase: column('FASE'),
    sponsor: column('PROMOTORE'),
    contact: column('CONTATTO_PROMOTORE'),
    center: column('CENTRO_PARTECIPANTE'),
    region: column('REGIONE_CENTRO_PARTECIPANTE'),
    adults: column('ADULTI'),
    males: column('MASCHI'),
  };

  const dataRows = parsed.slice(1).filter((row) => !isBlankRow(row));

  const groups = new Map<string, StudyAccumulator>();
  let rowsSkipped = 0;

  for (const row of dataRows) {
    const adults = (row[idx.adults] ?? '').trim();
    const males = (row[idx.males] ?? '').trim();

    // Filtro demo obbligatorio: solo studi con adulti e maschi = SI.
    if (adults !== 'SI' || males !== 'SI') {
      rowsSkipped += 1;
      continue;
    }

    const eudract = (row[idx.eudract] ?? '').trim();
    if (!eudract) {
      rowsSkipped += 1;
      continue;
    }

    const existing = groups.get(eudract);
    if (existing) {
      existing.rows.push(row);
    } else {
      groups.set(eudract, { eudract, rows: [row] });
    }
  }

  const insertStudy = db.query(`
    INSERT INTO studies (
      eudract, title, acronym, condition_text, condition_technical,
      area, phase, sponsor, contact_email, search_text
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertCenter = db.query(`
    INSERT OR IGNORE INTO study_centers (
      study_id, center_name, center_region, center_warning
    ) VALUES (?, ?, ?, ?)
  `);

  const runImport = db.transaction((): ImportReport => {
    // I centri cascano per foreign key; il catalogo malattie resta intatto.
    db.exec('DELETE FROM studies');

    let studiesInserted = 0;
    let centerRows = 0;
    let studiesWithoutCenter = 0;
    let duplicatesIgnored = 0;
    let committeeWarnings = 0;

    for (const group of groups.values()) {
      const first = group.rows[0];

      const title = (first[idx.title] ?? '').trim() || 'Titolo non disponibile';
      const acronym = optional(first[idx.acronym]);
      const conditionText = optional(first[idx.condition]);
      const conditionTechnical = optional(first[idx.conditionTechnical]);
      const area = optional(first[idx.area]);
      const phase = optional(first[idx.phase]);
      const sponsor = optional(first[idx.sponsor]);
      const contactRaw = (first[idx.contact] ?? '').trim();
      const contactEmail = looksLikeEmail(contactRaw) ? contactRaw : null;

      const searchText = normalizeText(
        [conditionText, conditionTechnical, title, acronym, area]
          .filter((value): value is string => Boolean(value))
          .join(' '),
      );

      const inserted = insertStudy.run(
        group.eudract,
        title,
        acronym,
        conditionText,
        conditionTechnical,
        area,
        phase,
        sponsor,
        contactEmail,
        searchText,
      );

      const studyId = Number(inserted.lastInsertRowid);
      studiesInserted += 1;

      const seenCenters = new Set<string>();
      let centersForStudy = 0;

      for (const row of group.rows) {
        const centerName = optional(row[idx.center]);
        if (!centerName) continue;

        const centerRegion = optional(row[idx.region]);
        const dedupeKey = `${centerName}\u0000${centerRegion ?? ''}`;

        if (seenCenters.has(dedupeKey)) {
          duplicatesIgnored += 1;
          continue;
        }
        seenCenters.add(dedupeKey);

        const warning = centerWarning(centerName);
        if (warning) committeeWarnings += 1;

        insertCenter.run(studyId, centerName, centerRegion, warning);
        centerRows += 1;
        centersForStudy += 1;
      }

      if (centersForStudy === 0) {
        studiesWithoutCenter += 1;
      }
    }

    return {
      csvPath: sourcePath,
      rowsRead: dataRows.length,
      rowsSkipped,
      studiesInserted,
      centerRows,
      studiesWithoutCenter,
      duplicatesIgnored,
      committeeWarnings,
    };
  });

  return runImport();
}
