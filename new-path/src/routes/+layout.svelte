<script lang="ts">
  import '@fontsource-variable/source-sans-3';
  import '../app.css';

  import { MapPinned, PersonWheelchair } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import { applyPreferences, prefs } from '#lib/a11y.svelte.js';
  import AccessibilityPanel from '#lib/components/AccessibilityPanel.svelte';

  let { children } = $props();

  onMount(() => {
    prefs.hydrate();
  });

  $effect(() => {
    if (!prefs.hydrated) return;
    applyPreferences(prefs);
    prefs.persist();
  });

  function handleKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

    // Never pull focus out of an open modal dialog.
    if (document.querySelector('dialog[open]')) return;

    const target = event.target as HTMLElement | null;
    const isTyping = target?.matches('input, textarea, select, [contenteditable="true"]');

    if (event.key === '/' && !isTyping) {
      const search = document.getElementById('trial-search');

      if (search instanceof HTMLInputElement) {
        event.preventDefault();
        search.focus();
        search.select();
      }
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<a class="skip-link" href="#main">Skip to main content</a>
<div class="top-accent" aria-hidden="true"></div>

<div class="min-h-screen bg-base-200 text-base-content">
  <header class="site-header sticky top-0 z-40">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
      <a href="/" class="brand" aria-label="NewPath home">
        <span class="brand-mark" aria-hidden="true">
          <MapPinned size={22} strokeWidth={2.2} />
        </span>
        <span class="brand-copy">
          <span class="brand-name">NewPath</span>
          <span class="brand-tag hidden sm:block">Clinical trial finder</span>
        </span>
      </a>

      <nav class="hidden items-center gap-1 md:flex" aria-label="Primary">
        <a class="nav-link" href="#trials">Trials</a>
        <a class="nav-link" href="#map">Map</a>
        <a class="nav-link" href="#accessibility">Accessibility</a>
      </nav>

      <div class="ms-auto flex items-center gap-2">
        <button
          type="button"
          class="btn btn-outline btn-sm gap-2"
          aria-haspopup="dialog"
          aria-controls="accessibility-dialog"
          onclick={() => prefs.openPanel()}
        >
          <PersonWheelchair size={18} aria-hidden="true" />
          <span class="hidden sm:inline">Accessibility</span>
          <span class="sr-only sm:hidden">Accessibility settings</span>
        </button>
      </div>
    </div>
  </header>

  <main id="main" tabindex="-1" class="mx-auto max-w-6xl px-4 py-6 sm:py-10">
    {@render children()}
  </main>

  <footer class="site-footer">
    <div class="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-4 px-4 py-6">
      <div class="max-w-xl">
        <p class="flex items-center gap-2 text-sm font-semibold">
          <MapPinned size={16} aria-hidden="true" />
          NewPath
        </p>
        <p class="mt-1 text-sm text-base-content/70">
          A proof of concept for finding clinical trials. Demo data only — not medical advice.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-ghost btn-sm gap-2" onclick={() => prefs.openPanel()}>
          <PersonWheelchair size={16} aria-hidden="true" />
          Accessibility settings
        </button>
        <a class="btn btn-ghost btn-sm" href="#main">Back to top</a>
      </div>
    </div>
  </footer>
</div>

<AccessibilityPanel />
