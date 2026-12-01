export type RegionCluster = 'A' | 'B' | 'C';

export type RegionInfo = {
  name: string;
  capital: string;
  lat: number;
  lng: number;
  cluster: RegionCluster;
};

// Coordinate reali dei capoluoghi di regione. Servono solo a dare una
// posizione indicativa ai centri: i dataset AIFA non contengono indirizzi.
export const REGIONS: RegionInfo[] = [
  { name: 'Abruzzo', capital: "L'Aquila", lat: 42.3498, lng: 13.3995, cluster: 'B' },
  { name: 'Basilicata', capital: 'Potenza', lat: 40.6404, lng: 15.8056, cluster: 'A' },
  { name: 'Calabria', capital: 'Catanzaro', lat: 38.9098, lng: 16.5877, cluster: 'A' },
  { name: 'Campania', capital: 'Napoli', lat: 40.8518, lng: 14.2681, cluster: 'A' },
  { name: 'Emilia-Romagna', capital: 'Bologna', lat: 44.4949, lng: 11.3426, cluster: 'C' },
  { name: 'Friuli-Venezia Giulia', capital: 'Trieste', lat: 45.6495, lng: 13.7768, cluster: 'B' },
  { name: 'Lazio', capital: 'Roma', lat: 41.9028, lng: 12.4964, cluster: 'B' },
  { name: 'Liguria', capital: 'Genova', lat: 44.4056, lng: 8.9463, cluster: 'B' },
  { name: 'Lombardia', capital: 'Milano', lat: 45.4642, lng: 9.19, cluster: 'C' },
  { name: 'Marche', capital: 'Ancona', lat: 43.6158, lng: 13.5189, cluster: 'B' },
  { name: 'Molise', capital: 'Campobasso', lat: 41.5603, lng: 14.6627, cluster: 'A' },
  { name: 'Piemonte', capital: 'Torino', lat: 45.0703, lng: 7.6869, cluster: 'C' },
  { name: 'Puglia', capital: 'Bari', lat: 41.1171, lng: 16.8719, cluster: 'A' },
  { name: 'Sardegna', capital: 'Cagliari', lat: 39.2238, lng: 9.1217, cluster: 'A' },
  { name: 'Sicilia', capital: 'Palermo', lat: 38.1157, lng: 13.3615, cluster: 'A' },
  { name: 'Toscana', capital: 'Firenze', lat: 43.7696, lng: 11.2558, cluster: 'C' },
  { name: 'Trentino-Alto Adige', capital: 'Trento', lat: 46.0748, lng: 11.1217, cluster: 'C' },
  { name: 'Umbria', capital: 'Perugia', lat: 43.1122, lng: 12.3888, cluster: 'B' },
  { name: "Valle d'Aosta", capital: 'Aosta', lat: 45.737, lng: 7.3201, cluster: 'C' },
  { name: 'Veneto', capital: 'Venezia', lat: 45.4408, lng: 12.3155, cluster: 'C' }
];

export const HOME = {
  label: 'Casa tua',
  address: 'Roma (Lazio)',
  lat: 41.9028,
  lng: 12.4964
};

const REGION_BY_KEY = new Map(
  REGIONS.map((region) => [region.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), region])
);

export function regionInfo(name: string | null | undefined): RegionInfo | null {
  if (!name) return null;
  const key = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  return REGION_BY_KEY.get(key) ?? null;
}

export function distanceFromRomeKm(region: RegionInfo): number {
  return Math.round(haversineKm(HOME.lat, HOME.lng, region.lat, region.lng));
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const radius = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function reimbursementRule(residence: string, center: string) {
  const home = regionInfo(residence);
  const hub = regionInfo(center);

  if (!home || !hub) {
    return {
      cluster: null,
      title: 'Verifica regionale necessaria',
      text: 'Seleziona la regione di residenza e la regione del centro per leggere la regola applicabile.'
    };
  }

  if (home.name === hub.name) {
    return {
      cluster: home.cluster,
      title: 'Nessuna mobilità fuori regione',
      text: 'Cure nella tua regione: valgono le regole regionali ordinarie per viaggio e alloggio.'
    };
  }

  if (home.cluster === 'A') {
    return {
      cluster: 'A' as const,
      title: 'Possibile rimborso viaggio e soggiorno',
      text: `La ${home.name} rientra nel gruppo di regioni con contributi per cure fuori regione. Serve l'autorizzazione preventiva della ASL prima della partenza.`
    };
  }

  if (home.cluster === 'B') {
    return {
      cluster: 'B' as const,
      title: 'Rimborso solo in casi specifici',
      text: `La ${home.name} prevede rimborsi logistici limitati a deroghe specifiche. Verifica con la ASL se la patologia rientra tra quelle ammesse.`
    };
  }

  return {
    cluster: 'C' as const,
    title: 'Nessun rimborso logistico ordinario',
    text: `La ${home.name} non prevede un rimborso ordinario per il viaggio. Puoi usare la detrazione IRPEF del 19% e chiedere allo sponsor dello studio.`
  };
}
