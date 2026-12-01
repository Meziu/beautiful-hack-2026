import { ensureImported, listDiseases } from '#lib/server/db.js';

export function load() {
  try {
    ensureImported();
    return { diseases: listDiseases() };
  } catch (error) {
    console.error('Database AIFA non disponibile', error);
    return { diseases: [] };
  }
}
