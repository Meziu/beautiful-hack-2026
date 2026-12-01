<script lang="ts">
  import {
    Contrast,
    Eye,
    MapPinned,
    Square,
    Type,
    Volume2
  } from '@lucide/svelte';
  import { onDestroy } from 'svelte';
  import { prefs, TEXT_SIZE_OPTIONS, type TextSize } from '#lib/a11y.svelte.js';

  let speaking = $state(false);
  let notice = $state('');
  let runId = 0;

  function setTextSize(value: TextSize) {
    prefs.textSize = value;
  }

  function toggleContrast() {
    prefs.highContrast = !prefs.highContrast;
  }

  function toggleColorblind() {
    prefs.colorblind = !prefs.colorblind;
  }

  function currentBlocks(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>('main [data-tts]')).filter(
      (element) => element.offsetParent !== null && Boolean(element.textContent?.trim())
    );
  }

  function splitText(text: string): string[] {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (clean.length <= 180) return [clean];

    const parts: string[] = [];
    let buffer = '';
    for (const sentence of clean.split(/(?<=[.!?])\s+/)) {
      if ((buffer + ' ' + sentence).trim().length <= 180) {
        buffer = `${buffer} ${sentence}`.trim();
      } else {
        if (buffer) parts.push(buffer);
        buffer = sentence;
      }
    }
    if (buffer) parts.push(buffer);
    return parts;
  }

  function speak(text: string): Promise<void> {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'it-IT';
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }

  async function startReading() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      notice = 'La lettura ad alta voce non è disponibile in questo browser.';
      return;
    }

    stopReading();
    const blocks = currentBlocks();
    if (blocks.length === 0) {
      notice = 'Nessun contenuto da leggere in questa pagina.';
      return;
    }

    speaking = true;
    notice = 'Lettura avviata.';
    const id = ++runId;

    for (const block of blocks) {
      if (id !== runId) break;
      block.classList.add('tts-current');
      block.scrollIntoView({ block: 'center', behavior: 'smooth' });

      for (const chunk of splitText(block.textContent ?? '')) {
        if (id !== runId) break;
        await speak(chunk);
      }

      block.classList.remove('tts-current');
    }

    if (id === runId) {
      speaking = false;
      notice = 'Lettura terminata.';
    }
  }

  function stopReading() {
    runId += 1;
    if (typeof window === 'undefined') return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    document.querySelectorAll('.tts-current').forEach((element) => {
      element.classList.remove('tts-current');
    });
    speaking = false;
  }

  function toggleReading() {
    if (speaking) {
      stopReading();
      notice = 'Lettura interrotta.';
    } else {
      void startReading();
    }
  }

  onDestroy(stopReading);
</script>

<header class="a11y-bar">
  <div class="a11y-bar__inner">
    <a class="a11y-bar__brand" href="/" aria-label="NewPath, vai a Oggi">
      <MapPinned size={24} strokeWidth={2.2} aria-hidden="true" />
      <span>NewPath</span>
    </a>

    <div class="a11y-group" role="group" aria-label="Dimensione del testo">
      <span class="a11y-group__label" aria-hidden="true">
        <Type size={14} class="inline" aria-hidden="true" /> Testo
      </span>
      {#each TEXT_SIZE_OPTIONS as option}
        <button
          type="button"
          class="a11y-control"
          aria-pressed={prefs.textSize === option.value}
          aria-label={`${option.label} (${option.px} pixel)`}
          onclick={() => setTextSize(option.value)}
        >
          {option.short}
        </button>
      {/each}
    </div>

    <div class="a11y-group" role="group" aria-label="Contrasto">
      <span class="a11y-group__label" aria-hidden="true">
        <Contrast size={14} class="inline" aria-hidden="true" /> Contrasto
      </span>
      <button
        type="button"
        class="a11y-control"
        aria-pressed={!prefs.highContrast}
        onclick={() => (prefs.highContrast = false)}
      >
        Standard
      </button>
      <button
        type="button"
        class="a11y-control"
        aria-pressed={prefs.highContrast}
        onclick={toggleContrast}
      >
        Alto
      </button>
    </div>

    <div class="a11y-group">
      <span class="a11y-group__label" aria-hidden="true">
        <Eye size={14} class="inline" aria-hidden="true" /> Colori
      </span>
      <button
        type="button"
        class="a11y-control"
        role="switch"
        aria-checked={prefs.colorblind}
        onclick={toggleColorblind}
      >
        Daltonismo {prefs.colorblind ? 'attivo' : 'spento'}
      </button>
    </div>

    <div class="a11y-group">
      <button
        type="button"
        class="a11y-control"
        aria-pressed={speaking}
        onclick={toggleReading}
        aria-label={speaking ? 'Ferma la lettura ad alta voce' : 'Leggi la pagina ad alta voce'}
      >
        {#if speaking}
          <Square size={18} aria-hidden="true" />
          Ferma lettura
        {:else}
          <Volume2 size={18} aria-hidden="true" />
          Ascolta pagina
        {/if}
      </button>
    </div>

    <p class="sr-only" role="status" aria-live="polite">{notice}</p>
  </div>
</header>
