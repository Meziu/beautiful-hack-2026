# NewPath

An accessible proof of concept for finding clinical trials near you. The visual language is a
clean, Lilly-inspired editorial system: signature red, warm neutral surfaces, soft gloss, and
generous rounding.

> Demo data only. NewPath is not medical advice.

## What is included

- **Trial search demo** with quick suggestions and live status announcements.
- **Map component** built on Leaflet + OpenStreetMap, with numbered markers, a route, keyboard
  panning, and a text list of every site.
- **Phone card** with a `tel:` link and a copy-to-clipboard action.
- **Calendar card** that generates Google Calendar links and downloadable `.ics` files for Apple
  Calendar / Outlook, including a reminder alarm.
- **Accessibility panel** available from every screen.

## Accessibility

The control panel is opened from the header button or the footer link.

- **Text size** — compact, default, large, and extra large. The entire UI scales with rem-based
  spacing, and components use wrapping/flexible layouts so they reflow instead of overlapping.
- **Colorblind-safe palettes** — deuteranopia, protanopia, tritanopia, and a high-contrast dark
  palette. Every palette is built from high-contrast pairs (4.5:1 or better for text).
- **Keyboard support** — native radio groups support arrow keys; every control is tabbable; focus
  rings are always visible; `Esc` closes the accessibility panel; `/` jumps to the trial search.
- **Motion control** — respects `prefers-reduced-motion` and includes an override switch.
- **Screen readers** — semantic landmarks, labels, live regions for status messages, and a text
  fallback for the map.
- **Voice narration** is intentionally marked “coming soon”; the UI is not shipping a fake
  voiceover feature.

Preferences are stored in `localStorage` and applied by a tiny inline script in `src/app.html`
before first paint, so there is no flash of default styling.

## Components

```svelte
<script>
  import Map from '#lib/components/Map.svelte';
  import PhoneCard from '#lib/components/PhoneCard.svelte';
  import CalendarCard from '#lib/components/CalendarCard.svelte';
</script>
```

The reusable components live in `src/lib/components`:

| Component | Purpose |
| --- | --- |
| `Map.svelte` | Leaflet map with points, route, numbered markers, and a screen-reader-friendly site list |
| `PhoneCard.svelte` | Accessible phone number box with call and copy actions |
| `CalendarCard.svelte` | Google Calendar link + `.ics` download for Apple Calendar / Outlook |
| `ChoiceGroup.svelte` | Native radio-based segmented control (arrow keys work automatically) |
| `AccessibilityPanel.svelte` | Text size, palettes, motion, keyboard help, and reset |
| `Button.svelte` / `Card.svelte` | Glossy, theme-aware primitives |

## Developing

```sh
bun install
bun run dev
```

Type-check and build:

```sh
bun run check
bun run build
```

The project uses Svelte 5 runes, SvelteKit, Tailwind CSS 4, daisyUI 5, Leaflet, and
`@lucide/svelte`.
