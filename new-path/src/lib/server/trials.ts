export async function findTrials(
  lat: number,
  lon: number,
  condition = '',
  radiusKm = 50
) {
  const params = new URLSearchParams({
    'filter.geo': `distance(${lat},${lon},${radiusKm}km)`,
    'filter.overallStatus': 'RECRUITING',
    pageSize: '20'
  });
  if (condition) params.set('query.cond', condition);

  const res = await fetch(`https://clinicaltrials.gov/api/v2/studies?${params}`);
  if (!res.ok) throw new Error(`ClinicalTrials.gov error: ${res.status}`);
  return res.json();
}
