export type TextSize = 'md' | 'lg' | 'xl';

export const TEXT_SIZE_OPTIONS = [
  { value: 'md', short: 'A', label: 'Testo normale', px: 18 },
  { value: 'lg', short: 'A+', label: 'Testo grande', px: 21 },
  { value: 'xl', short: 'A++', label: 'Testo molto grande', px: 24 }
] as const satisfies ReadonlyArray<{
  value: TextSize;
  short: string;
  label: string;
  px: number;
}>;

const STORAGE_KEY = 'newpath:a11y';
const TEXT_SIZES = new Set<TextSize>(TEXT_SIZE_OPTIONS.map((option) => option.value));

type StoredPreferences = {
  textSize?: unknown;
  highContrast?: unknown;
  colorblind?: unknown;
  reduceMotion?: unknown;
};

function isTextSize(value: unknown): value is TextSize {
  return typeof value === 'string' && TEXT_SIZES.has(value as TextSize);
}

class A11yPreferences {
  textSize = $state<TextSize>('md');
  highContrast = $state(false);
  colorblind = $state(false);
  reduceMotion = $state(false);
  hydrated = $state(false);

  hydrate() {
    if (typeof window === 'undefined' || this.hydrated) return;

    const dataset = document.documentElement.dataset;
    let stored: StoredPreferences | null = null;

    try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as StoredPreferences | null;
    } catch {
      stored = null;
    }

    this.textSize = isTextSize(dataset.textSize)
      ? dataset.textSize
      : isTextSize(stored?.textSize)
        ? stored.textSize
        : 'md';
    this.highContrast =
      dataset.contrast === 'high' || (typeof stored?.highContrast === 'boolean' && stored.highContrast);
    this.colorblind =
      dataset.colorblind === 'true' || (typeof stored?.colorblind === 'boolean' && stored.colorblind);
    this.reduceMotion =
      dataset.motion === 'reduced' ||
      (typeof stored?.reduceMotion === 'boolean' ? stored.reduceMotion : false);

    this.hydrated = true;
  }

  persist() {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          textSize: this.textSize,
          highContrast: this.highContrast,
          colorblind: this.colorblind,
          reduceMotion: this.reduceMotion
        })
      );
    } catch {
      // Storage can be unavailable in private modes. The UI still works.
    }
  }

  reset() {
    this.textSize = 'md';
    this.highContrast = false;
    this.colorblind = false;
    this.reduceMotion = false;
  }
}

export const prefs = new A11yPreferences();

export function applyPreferences(preferences = prefs) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.dataset.textSize = preferences.textSize;
  root.dataset.contrast = preferences.highContrast ? 'high' : 'standard';
  root.dataset.colorblind = preferences.colorblind ? 'true' : 'false';
  root.dataset.motion = preferences.reduceMotion ? 'reduced' : 'standard';

  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) {
    themeColor.content = preferences.highContrast ? '#ffffff' : '#f8fafc';
  }
}
