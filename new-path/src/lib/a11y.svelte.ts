export type TextSize = 'sm' | 'md' | 'lg' | 'xl';
export type Palette =
  | 'default'
  | 'deuteranopia'
  | 'protanopia'
  | 'tritanopia'
  | 'high-contrast';

export const TEXT_SIZE_OPTIONS = [
  {
    value: 'sm',
    short: 'A−',
    label: 'Compact',
    description: '90% text size, with more content on screen',
    scale: '90%'
  },
  {
    value: 'md',
    short: 'A',
    label: 'Default',
    description: '100% text size, recommended',
    scale: '100%'
  },
  {
    value: 'lg',
    short: 'A+',
    label: 'Large',
    description: '112.5% text size, easier reading',
    scale: '112.5%'
  },
  {
    value: 'xl',
    short: 'A++',
    label: 'Extra large',
    description: '125% text size, maximum comfort',
    scale: '125%'
  }
] as const satisfies ReadonlyArray<{
  value: TextSize;
  short: string;
  label: string;
  description: string;
  scale: string;
}>;

export const PALETTE_OPTIONS = [
  {
    value: 'default',
    label: 'Signature red',
    description: 'Warm red with teal accents',
    swatches: ['#c8102e', '#0b6e75', '#23201f']
  },
  {
    value: 'deuteranopia',
    label: 'Deuteranopia',
    description: 'Blue, amber, and teal · red/green safe',
    swatches: ['#005ab5', '#9a4a00', '#007a5e']
  },
  {
    value: 'protanopia',
    label: 'Protanopia',
    description: 'Navy, purple, and teal · red-safe',
    swatches: ['#004e8c', '#6a3d9a', '#006b5b']
  },
  {
    value: 'tritanopia',
    label: 'Tritanopia',
    description: 'Magenta, blue, and teal · blue/yellow safe',
    swatches: ['#a3125b', '#0072b2', '#006b5b']
  },
  {
    value: 'high-contrast',
    label: 'High contrast',
    description: 'Black canvas, white text, yellow focus',
    swatches: ['#ffd400', '#7dd3fc', '#ffffff']
  }
] as const satisfies ReadonlyArray<{
  value: Palette;
  label: string;
  description: string;
  swatches: readonly string[];
}>;

const STORAGE_KEY = 'newpath:a11y';

const TEXT_SIZES = new Set<TextSize>(TEXT_SIZE_OPTIONS.map((option) => option.value));
const PALETTES = new Set<Palette>(PALETTE_OPTIONS.map((option) => option.value));

function isTextSize(value: unknown): value is TextSize {
  return typeof value === 'string' && TEXT_SIZES.has(value as TextSize);
}

function isPalette(value: unknown): value is Palette {
  return typeof value === 'string' && PALETTES.has(value as Palette);
}

type StoredPreferences = {
  textSize?: unknown;
  palette?: unknown;
  reduceMotion?: unknown;
};

class A11yPreferences {
  textSize = $state<TextSize>('md');
  palette = $state<Palette>('default');
  reduceMotion = $state(false);
  panelOpen = $state(false);
  hydrated = $state(false);

  /**
   * Reads the values the inline boot script already applied to <html>.
   * That script runs before paint, so there is no flash of default styling.
   */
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

    this.palette = isPalette(dataset.palette)
      ? dataset.palette
      : isPalette(stored?.palette)
        ? stored.palette
        : 'default';

    this.reduceMotion =
      dataset.motion === 'reduced' ||
      (typeof stored?.reduceMotion === 'boolean' ? stored.reduceMotion : false);

    this.hydrated = true;
  }

  openPanel() {
    this.panelOpen = true;
  }

  closePanel() {
    this.panelOpen = false;
  }

  reset() {
    this.textSize = 'md';
    this.palette = 'default';
    this.reduceMotion = false;
  }

  persist() {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          textSize: this.textSize,
          palette: this.palette,
          reduceMotion: this.reduceMotion
        })
      );
    } catch {
      // Storage can be unavailable in private modes. The UI still works.
    }
  }
}

export const prefs = new A11yPreferences();

const THEME_COLORS: Record<Palette, string> = {
  default: '#c8102e',
  deuteranopia: '#005ab5',
  protanopia: '#004e8c',
  tritanopia: '#a3125b',
  'high-contrast': '#080808'
};

/** Keeps the <html> attributes and mobile browser chrome in sync. */
export function applyPreferences(preferences = prefs) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.dataset.textSize = preferences.textSize;
  root.dataset.palette = preferences.palette;
  root.dataset.motion = preferences.reduceMotion ? 'reduced' : 'standard';

  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) {
    themeColor.content = THEME_COLORS[preferences.palette];
  }
}
