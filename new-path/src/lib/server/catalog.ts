import {
  ensureImported,
  getDiseaseReport,
  listDiseases,
  type DiseaseKey,
  type TherapyRow
} from './db';
import { distanceFromRomeKm, regionInfo } from '#lib/regions.js';

export type CenterCard = {
  name: string;
  region: string;
  distanceKm: number;
  navUrl: string;
  mapLat: number;
  mapLng: number;
};

export type TherapyCard = {
  eudract: string;
  title: string;
  acronym: string | null;
  condition: string | null;
  phase: string | null;
  sponsor: string | null;
  contactEmail: string | null;
  activeIngredient: string | null;
  route: string | null;
  duration: string | null;
  centerCount: number;
  centers: CenterCard[];
};

export type CatalogData = {
  diseases: ReturnType<typeof listDiseases>;
  selected: DiseaseKey;
  diseaseName: string;
  exemption: {
    code: string;
    name: string;
    source: string;
    note: string;
  };
  therapies: TherapyCard[];
  summary: {
    studies: number;
    centers: number;
    rows: number;
  };
};

const STOP_WORDS = new Set([
  'fase',
  'pazienti',
  'soggetti',
  'adulti',
  'bambini',
  'sicurezza',
  'efficacia',
  'trattamento',
  'terapia',
  'studio',
  'sperimentazione',
  'valutare',
  'valutazione',
  'una',
  'uno',
  'un',
  'questo',
  'questa',
  'cui',
  'cronica',
  'acuta',
  'recidivante',
  'refrattaria'
]);

function extractActiveIngredient(title: string): string | null {
  const matches = title.matchAll(
    /\b(?:di|con|del|della|dell')\s+([A-Za-z][A-Za-z0-9-]{2,}(?:\s+[A-Z][A-Za-z0-9-]+)?)/g
  );

  for (const match of matches) {
    const candidate = match[1].trim();
    const first = candidate.split(/\s+/)[0].toLowerCase();
    if (STOP_WORDS.has(first)) continue;
    if (!/[A-Z0-9]/.test(candidate)) continue;
    return candidate;
  }

  return null;
}

function extractRoute(title: string): string | null {
  const text = title.toLowerCase();
  if (/intratecale/.test(text)) return 'Intratecale';
  if (/sottocutane/.test(text)) return 'Sottocutanea';
  if (/endovenos|infusione|infusion|via ev\b/.test(text)) return 'Endovenosa';
  if (/intramuscolare/.test(text)) return 'Intramuscolare';
  if (/orale|compress|tablett/.test(text)) return 'Orale';
  return null;
}

function extractDuration(title: string): string | null {
  const weeks = title.match(/(\d+)\s*settiman/i);
  if (weeks) return `${weeks[1]} settimane`;
  const months = title.match(/(\d+)\s*mes/i);
  if (months) return `${months[1]} mesi`;
  return null;
}

function buildTherapies(rows: TherapyRow[]): TherapyCard[] {
  const grouped = new Map<string, TherapyRow[]>();

  for (const row of rows) {
    const group = grouped.get(row.eudract);
    if (group) group.push(row);
    else grouped.set(row.eudract, [row]);
  }

  const therapies: TherapyCard[] = [];

  for (const [eudract, studyRows] of grouped) {
    const first = studyRows[0];
    const centers: CenterCard[] = [];
    const seen = new Set<string>();

    for (const row of studyRows) {
      if (!row.centerName || row.centerWarning) continue;
      const region = regionInfo(row.centerRegion);
      if (!region) continue;

      const key = `${row.centerName}\u0000${region.name}`;
      if (seen.has(key)) continue;
      seen.add(key);

      centers.push({
        name: row.centerName,
        region: region.name,
        distanceKm: distanceFromRomeKm(region),
        navUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${row.centerName}, ${region.name}, Italia`
        )}`,
        mapLat: region.lat,
        mapLng: region.lng
      });
    }

    centers.sort((a, b) => a.distanceKm - b.distanceKm || a.name.localeCompare(b.name, 'it'));

    therapies.push({
      eudract,
      title: first.title,
      acronym: first.acronym && first.acronym !== '-' ? first.acronym : null,
      condition: first.condition && first.condition !== '-' ? first.condition : null,
      phase: first.phase,
      sponsor: first.sponsor,
      contactEmail: first.contactEmail,
      activeIngredient: extractActiveIngredient(first.title),
      route: extractRoute(first.title),
      duration: extractDuration(first.title),
      centerCount: centers.length,
      centers: centers.slice(0, 8)
    });
  }

  therapies.sort((a, b) => {
    const centerA = a.centers[0]?.distanceKm ?? Number.MAX_SAFE_INTEGER;
    const centerB = b.centers[0]?.distanceKm ?? Number.MAX_SAFE_INTEGER;
    return centerA - centerB || a.title.localeCompare(b.title, 'it');
  });

  return therapies;
}

export function loadCatalog(selected: DiseaseKey): CatalogData {
  ensureImported();

  const report = getDiseaseReport(selected);

  return {
    diseases: listDiseases(),
    selected,
    diseaseName: report.disease.name,
    exemption: report.disease.exemption,
    therapies: buildTherapies(report.therapies),
    summary: {
      studies: report.summary.studies,
      centers: report.summary.centers,
      rows: report.summary.rows
    }
  };
}
