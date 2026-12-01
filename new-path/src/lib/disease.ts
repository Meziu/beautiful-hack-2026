export type DiseaseKey = 'diabete' | 'leucemia' | 'sla';

export const DISEASE_NAMES: Record<DiseaseKey, string> = {
  diabete: 'Diabete di tipo 1',
  leucemia: 'Leucemia',
  sla: 'Sclerosi laterale amiotrofica (SLA)'
};

export function isDiseaseKey(value: string | null | undefined): value is DiseaseKey {
  return value === 'diabete' || value === 'leucemia' || value === 'sla';
}
