<script lang="ts">
  import {
    ALargeSmall,
    Keyboard,
    Palette,
    PersonWheelchair,
    RotateCcw,
    SlidersHorizontal,
    Volume2,
    X
  } from '@lucide/svelte';
  import {
    PALETTE_OPTIONS,
    TEXT_SIZE_OPTIONS,
    prefs
  } from '#lib/a11y.svelte.js';
  import ChoiceGroup from './ChoiceGroup.svelte';

  let dialogEl = $state<HTMLDialogElement>();
  let closeButton = $state<HTMLButtonElement>();
  let status = $state('');

  const activeTextSize = $derived(
    TEXT_SIZE_OPTIONS.find((option) => option.value === prefs.textSize) ?? TEXT_SIZE_OPTIONS[1]
  );

  $effect(() => {
    const dialog = dialogEl;
    if (!dialog) return;

    if (prefs.panelOpen && !dialog.open) {
      dialog.showModal();
      closeButton?.focus();
    } else if (!prefs.panelOpen && dialog.open) {
      dialog.close();
    }
  });

  function close() {
    prefs.closePanel();
  }

  function handleClose() {
    prefs.panelOpen = false;
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === dialogEl) {
      close();
    }
  }

  function reset() {
    prefs.reset();
    status = 'Accessibility settings reset to their defaults.';
  }
</script>

<dialog
  bind:this={dialogEl}
  id="accessibility-dialog"
  class="a11y-dialog"
  aria-labelledby="a11y-title"
  aria-describedby="a11y-summary"
  onclose={handleClose}
  onclick={handleBackdropClick}
>
  <div class="a11y-shell">
    <header class="a11y-header">
      <div class="flex min-w-0 items-start gap-3">
        <span class="a11y-icon" aria-hidden="true">
          <PersonWheelchair size={21} />
        </span>
        <div class="min-w-0">
          <h2 id="a11y-title" class="text-xl font-semibold tracking-tight">Accessibility</h2>
          <p id="a11y-summary" class="text-sm text-base-content/70">
            Make NewPath work for your eyes, hands, and keyboard.
          </p>
        </div>
      </div>
      <button
        bind:this={closeButton}
        type="button"
        class="btn btn-ghost btn-circle shrink-0"
        onclick={close}
        aria-label="Close accessibility settings"
      >
        <X size={20} aria-hidden="true" />
      </button>
    </header>

    <div class="a11y-body">
      <section class="a11y-section" aria-labelledby="a11y-text-size">
        <div class="a11y-section-heading">
          <span class="a11y-section-icon" aria-hidden="true">
            <ALargeSmall size={18} />
          </span>
          <div>
            <h3 id="a11y-text-size">Text size</h3>
            <p>Scales the whole interface, not just paragraphs, so cards reflow instead of overlapping.</p>
          </div>
        </div>

        <ChoiceGroup
          legend="Choose a text size"
          name="text-size"
          orientation="vertical"
          options={TEXT_SIZE_OPTIONS}
          bind:value={prefs.textSize}
          hint="Use the arrow keys to move between sizes. The page updates immediately."
        />

        <p class="a11y-preview" aria-live="polite">
          <span class="font-semibold">Preview · {activeTextSize.label}</span>
          <span class="block text-sm text-base-content/70">
            {activeTextSize.scale} — The quick brown fox jumps over the lazy dog.
          </span>
        </p>
      </section>

      <section class="a11y-section" aria-labelledby="a11y-palette">
        <div class="a11y-section-heading">
          <span class="a11y-section-icon" aria-hidden="true">
            <Palette size={18} />
          </span>
          <div>
            <h3 id="a11y-palette">Color palette</h3>
            <p>
              Colorblind-safe palettes swap the accent colors while keeping at least 4.5:1
              contrast for text.
            </p>
          </div>
        </div>

        <ChoiceGroup
          legend="Choose a palette"
          name="palette"
          orientation="vertical"
          options={PALETTE_OPTIONS}
          bind:value={prefs.palette}
          hint="Swatches show the primary, accent, and neutral colors in each palette."
        />
      </section>

      <section class="a11y-section" aria-labelledby="a11y-motion">
        <div class="a11y-section-heading">
          <span class="a11y-section-icon" aria-hidden="true">
            <SlidersHorizontal size={18} />
          </span>
          <div>
            <h3 id="a11y-motion">Motion</h3>
            <p>Turn off hover lifts, modal transitions, and other non-essential animation.</p>
          </div>
        </div>

        <label class="a11y-toggle" for="reduce-motion">
          <span class="min-w-0">
            <span class="block font-semibold">Reduce motion</span>
            <span id="reduce-motion-help" class="block text-sm text-base-content/65">
              Follows your system setting by default; this switch overrides it.
            </span>
          </span>
          <input
            id="reduce-motion"
            type="checkbox"
            class="toggle toggle-primary"
            bind:checked={prefs.reduceMotion}
            aria-describedby="reduce-motion-help"
          />
        </label>
      </section>

      <section class="a11y-section" aria-labelledby="a11y-voice">
        <div class="a11y-section-heading">
          <span class="a11y-section-icon" aria-hidden="true">
            <Volume2 size={18} />
          </span>
          <div>
            <h3 id="a11y-voice" class="flex flex-wrap items-center gap-2">
              Voice narration
              <span class="badge badge-ghost badge-sm">Coming soon</span>
            </h3>
            <p>
              Spoken descriptions for maps and result cards are on the roadmap. Every control
              already has a screen-reader label and works with system voiceover today.
            </p>
          </div>
        </div>
      </section>

      <section class="a11y-section" aria-labelledby="a11y-keyboard">
        <div class="a11y-section-heading">
          <span class="a11y-section-icon" aria-hidden="true">
            <Keyboard size={18} />
          </span>
          <div>
            <h3 id="a11y-keyboard">Keyboard</h3>
            <p>No mouse required. These shortcuts work across the proof of concept.</p>
          </div>
        </div>

        <dl class="shortcut-list">
          <div>
            <dt><kbd class="kbd kbd-sm">Tab</kbd><kbd class="kbd kbd-sm">Shift</kbd> + <kbd class="kbd kbd-sm">Tab</kbd></dt>
            <dd>Move forward or backward through every control.</dd>
          </div>
          <div>
            <dt>
              <kbd class="kbd kbd-sm">←</kbd><kbd class="kbd kbd-sm">→</kbd>
              <kbd class="kbd kbd-sm">↑</kbd><kbd class="kbd kbd-sm">↓</kbd>
            </dt>
            <dd>Choose an option in a group, or pan the map when it has focus.</dd>
          </div>
          <div>
            <dt><kbd class="kbd kbd-sm">/</kbd></dt>
            <dd>Jump to the trial search from anywhere on the page.</dd>
          </div>
          <div>
            <dt><kbd class="kbd kbd-sm">Esc</kbd></dt>
            <dd>Close this panel and return focus to where you were.</dd>
          </div>
        </dl>
      </section>
    </div>

    <footer class="a11y-footer">
      <button type="button" class="btn btn-ghost btn-sm gap-2" onclick={reset}>
        <RotateCcw size={16} aria-hidden="true" />
        Reset to defaults
      </button>
      <p class="min-h-5 text-sm text-success" role="status" aria-live="polite">{status}</p>
    </footer>
  </div>
</dialog>
