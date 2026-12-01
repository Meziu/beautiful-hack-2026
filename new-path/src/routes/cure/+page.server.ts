import { isDiseaseKey } from '#lib/disease.js';
import { loadCatalog } from '#lib/server/catalog.js';

export function load({ url }: { url: URL }) {
  const requested = url.searchParams.get('patologia');
  const selected = isDiseaseKey(requested) ? requested : 'diabete';
  return loadCatalog(selected);
}
