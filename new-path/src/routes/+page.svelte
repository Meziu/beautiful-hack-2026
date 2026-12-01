<script lang="ts">
  import {
    AlertTriangle,
    Bell,
    Check,
    CircleCheck,
    Clock,
    Package,
    Plus,
    Trash2
  } from '@lucide/svelte';
  import { onDestroy, onMount } from 'svelte';
  import {
    THERAPY_SLOTS,
    todayKey,
    user,
    type TherapyEntry,
    type TherapySlot
  } from '#lib/user.svelte.js';

  let { data } = $props();

  let formOpen = $state(false);
  let form = $state({
    nome: '',
    slot: 'Mattina' as TherapySlot,
    ora: '08:00',
    giorniScorta: 30,
    note: '',
    scadenza: ''
  });

  let toast = $state<{ title: string; text: string } | null>(null);
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  const reminded = new Set<string>();

  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(today);

  const diseaseName = $derived(
    data.diseases.find((disease) => disease.key === user.profile.patologia)?.name ??
      'Diabete di tipo 1'
  );

  const grouped = $derived(
    THERAPY_SLOTS.map((slot) => ({
      slot,
      entries: user.therapies
        .filter((entry) => entry.slot === slot)
        .sort((a, b) => a.ora.localeCompare(b.ora))
    })).filter((group) => group.entries.length > 0)
  );

  const doneToday = $derived(user.therapies.filter((entry) => entry.ultimaConferma === todayKey()).length);
  const lowStock = $derived(user.therapies.filter((entry) => entry.giorniScorta <= 5));

  function formatDate(value: string): string {
    if (!value) return '';
    const parsed = new Date(`${value}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return value;
    return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(
      parsed
    );
  }

  function dismissToast() {
    toast = null;
    if (toastTimer) clearTimeout(toastTimer);
  }

  function showToast(title: string, text: string, gentleSound = false) {
    toast = { title, text };
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(dismissToast, 10_000);
    if (gentleSound) playGentleSound();
  }

  function playGentleSound() {
    try {
      const AudioContextClass = window.AudioContext;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 660;
      oscillator.type = 'sine';
      gain.gain.value = 0.025;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.18);
      oscillator.onended = () => void context.close();
    } catch {
      // Il browser può bloccare l'audio finché non c'è un tocco. Il toast resta.
    }
  }

  function checkReminders() {
    if (!user.hydrated) return;

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const dateKey = todayKey(now);

    for (const entry of user.therapies) {
      if (entry.ultimaConferma === dateKey) continue;
      const [hours, minutes] = entry.ora.split(':').map(Number);
      const dueMinutes = hours * 60 + minutes;
      const key = `${dateKey}:${entry.id}:dose`;
      if (nowMinutes >= dueMinutes && nowMinutes - dueMinutes <= 15 && !reminded.has(key)) {
        reminded.add(key);
        showToast(
          `È ora di ${entry.nome}`,
          `Fascia ${entry.slot.toLowerCase()}, ore ${entry.ora}. Conferma con il pulsante “Fatto”.`,
          true
        );
        return;
      }
    }

    const low = user.therapies.find((entry) => entry.giorniScorta <= 5);
    if (low) {
      const key = `${dateKey}:${low.id}:stock`;
      if (!reminded.has(key)) {
        reminded.add(key);
        showToast(
          `Scorta bassa: ${low.nome}`,
          low.giorniScorta <= 0
            ? 'La scorta risulta esaurita. Contatta la farmacia.'
            : `Rimangono ${low.giorniScorta} giorni di terapia. Programma il rifornimento.`,
          true
        );
      }
    }
  }

  function addTherapy(event: SubmitEvent) {
    event.preventDefault();
    const name = form.nome.trim();
    if (!name) return;

    user.addTherapy({
      nome: name,
      slot: form.slot,
      ora: form.ora || '08:00',
      giorniScorta: Math.max(0, Number(form.giorniScorta) || 0),
      note: form.note.trim(),
      scadenza: form.scadenza
    });

    form = { nome: '', slot: 'Mattina', ora: '08:00', giorniScorta: 30, note: '', scadenza: '' };
    formOpen = false;
    showToast('Terapia aggiunta', 'La giornata è aggiornata e salvata automaticamente.');
  }

  function stockWidth(entry: TherapyEntry): number {
    return Math.max(3, Math.min(100, (entry.giorniScorta / 30) * 100));
  }

  onMount(() => {
    const firstCheck = setTimeout(checkReminders, 1200);
    const interval = setInterval(checkReminders, 60_000);
    return () => {
      clearTimeout(firstCheck);
      clearInterval(interval);
    };
  });

  onDestroy(() => {
    if (toastTimer) clearTimeout(toastTimer);
  });
</script>

<svelte:head>
  <title>Oggi — NewPath</title>
</svelte:head>

{#if toast}
  <div class="toast-banner" role="status" aria-live="polite" aria-atomic="true">
    <div class="flex items-start gap-3">
      <Bell class="mt-0.5 shrink-0" size={24} aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <p class="font-bold">{toast.title}</p>
        <p class="mt-1 text-sm">{toast.text}</p>
      </div>
      <button type="button" class="btn btn-outline btn-sm" onclick={dismissToast}>
        Ho capito
      </button>
    </div>
  </div>
{/if}

<header>
  <p class="eyebrow" data-tts>Oggi · {dateLabel}</p>
  <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl" data-tts>
    La giornata in un colpo d'occhio
  </h1>
  <p class="lead mt-3 max-w-2xl" data-tts>
    Terapie, insulina, scorte e note per la farmacia. Tutto su una sola colonna e sempre
    salvato su questo dispositivo.
  </p>
  <p class="mt-2 flex flex-wrap items-center gap-2 text-sm">
    <span class="pill pill--info">Patologia seguita: {diseaseName}</span>
    <a class="link text-sm" href="/diritti">Vedi i tuoi diritti</a>
  </p>
</header>

<section class="grid gap-3 sm:grid-cols-3" aria-label="Riepilogo di oggi">
  <div class="panel p-4" data-tts>
    <p class="flex items-center gap-2 text-sm font-bold">
      <Package size={18} aria-hidden="true" /> Terapie in piano
    </p>
    <p class="mt-1 text-2xl font-bold">{user.therapies.length}</p>
  </div>
  <div class="panel p-4" data-tts>
    <p class="flex items-center gap-2 text-sm font-bold">
      <CircleCheck size={18} aria-hidden="true" /> Confermate oggi
    </p>
    <p class="mt-1 text-2xl font-bold">{doneToday} di {user.therapies.length}</p>
  </div>
  <div class="panel p-4" data-tts>
    <p class="flex items-center gap-2 text-sm font-bold">
      <AlertTriangle size={18} aria-hidden="true" /> Scorte basse
    </p>
    <p class="mt-1 text-2xl font-bold">{lowStock.length}</p>
  </div>
</section>

<section aria-labelledby="timeline-title">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h2 id="timeline-title" class="text-2xl font-bold" data-tts>Timeline di oggi</h2>
    <button
      type="button"
      class="btn btn-primary gap-2"
      aria-expanded={formOpen}
      aria-controls="therapy-form"
      onclick={() => (formOpen = !formOpen)}
    >
      <Plus size={20} aria-hidden="true" />
      {formOpen ? 'Chiudi modulo' : 'Aggiungi terapia'}
    </button>
  </div>

  {#if formOpen}
    <form
      id="therapy-form"
      class="panel mt-4 grid gap-4 p-4 sm:p-5"
      onsubmit={addTherapy}
      aria-label="Aggiungi una terapia alla giornata"
    >
      <div class="grid gap-2">
        <label class="label-text" for="therapy-name">Nome del farmaco o della terapia</label>
        <input
          id="therapy-name"
          class="input w-full"
          bind:value={form.nome}
          required
          autocomplete="off"
          placeholder="Es. insulina basale"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid gap-2">
          <label class="label-text" for="therapy-slot">Fascia oraria</label>
          <select id="therapy-slot" class="select w-full" bind:value={form.slot}>
            {#each THERAPY_SLOTS as slot}
              <option value={slot}>{slot}</option>
            {/each}
          </select>
        </div>
        <div class="grid gap-2">
          <label class="label-text" for="therapy-time">Orario</label>
          <input id="therapy-time" class="input w-full" type="time" bind:value={form.ora} required />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid gap-2">
          <label class="label-text" for="therapy-stock">Giorni di terapia rimasti</label>
          <input
            id="therapy-stock"
            class="input w-full"
            type="number"
            min="0"
            max="365"
            bind:value={form.giorniScorta}
          />
        </div>
        <div class="grid gap-2">
          <label class="label-text" for="therapy-expiry">Scadenza confezione aperta</label>
          <input id="therapy-expiry" class="input w-full" type="date" bind:value={form.scadenza} />
        </div>
      </div>

      <div class="grid gap-2">
        <label class="label-text" for="therapy-note">Note d'acquisto e farmacia</label>
        <textarea
          id="therapy-note"
          class="textarea w-full"
          rows="2"
          bind:value={form.note}
          placeholder="Es. serve ricetta del piano terapeutico"
        ></textarea>
      </div>

      <div class="flex flex-wrap gap-3">
        <button type="submit" class="btn btn-primary gap-2">
          <Plus size={18} aria-hidden="true" /> Aggiungi alla giornata
        </button>
        <button type="button" class="btn btn-outline" onclick={() => (formOpen = false)}>
          Annulla
        </button>
      </div>
    </form>
  {/if}

  {#if user.therapies.length === 0}
    <div class="panel mt-4 p-5" data-tts>
      <p class="text-lg font-bold">Nessuna terapia inserita</p>
      <p class="muted mt-2">
        Aggiungi la prima terapia con il pulsante qui sopra. Non ci sono dati inventati: la
        giornata contiene solo ciò che inserisci tu.
      </p>
    </div>
  {:else}
    <div class="timeline mt-4">
      {#each grouped as group}
        <section class="timeline__slot" aria-labelledby={`slot-${group.slot}`}>
          <h3 id={`slot-${group.slot}`} class="flex items-center gap-2 text-xl font-bold" data-tts>
            <Clock size={20} aria-hidden="true" />
            {group.slot}
          </h3>

          <div class="mt-3 grid gap-4">
            {#each group.entries as entry (entry.id)}
              <article class="dose-card" data-tts>
                <div class="dose-card__body">
                  <div class="flex flex-wrap items-center gap-2">
                    <h4 class="text-lg font-bold">{entry.nome}</h4>
                    <span class="pill">{entry.ora}</span>
                    {#if entry.ultimaConferma === todayKey()}
                      <span class="pill pill--success">
                        <Check size={14} aria-hidden="true" /> Confermata
                      </span>
                    {/if}
                  </div>

                  <div class="mt-3">
                    <p class="flex items-center justify-between gap-2 text-sm font-bold">
                      <span>
                        {entry.giorniScorta <= 0
                          ? 'Scorta esaurita'
                          : `Rimangono ${entry.giorniScorta} giorni di terapia`}
                      </span>
                      {#if entry.giorniScorta <= 5}
                        <span class="pill pill--warning">
                          <AlertTriangle size={14} aria-hidden="true" /> Scorta bassa
                        </span>
                      {/if}
                    </p>
                    <div
                      class="stock-bar mt-2"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={30}
                      aria-valuenow={entry.giorniScorta}
                      aria-label={`Giorni di terapia rimasti per ${entry.nome}`}
                    >
                      <div
                        class={`stock-bar__fill ${entry.giorniScorta <= 5 ? 'stock-bar__fill--low' : ''}`}
                        style={`width: ${stockWidth(entry)}%`}
                      ></div>
                    </div>
                  </div>

                  <div class="note-box mt-3">
                    <p class="text-sm font-bold">Note d'acquisto e scadenze</p>
                    <p class="mt-1 text-sm">
                      {entry.note || 'Nessuna nota. Aggiungi qui le istruzioni della farmacia.'}
                    </p>
                    {#if entry.scadenza}
                      <p class="mt-1 text-sm">
                        Confezione aperta: scade il <strong>{formatDate(entry.scadenza)}</strong>.
                      </p>
                    {/if}
                  </div>
                </div>

                <div class="flex flex-wrap items-start gap-3">
                  <button
                    type="button"
                    class="done-button gap-2"
                    aria-pressed={entry.ultimaConferma === todayKey()}
                    aria-label={`Segna ${entry.nome} delle ${entry.ora} come fatto`}
                    onclick={() => user.toggleDone(entry.id)}
                  >
                    <Check size={24} aria-hidden="true" />
                    Fatto
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline btn-sm gap-1"
                    onclick={() => user.removeTherapy(entry.id)}
                    aria-label={`Rimuovi ${entry.nome}`}
                  >
                    <Trash2 size={16} aria-hidden="true" /> Rimuovi
                  </button>
                </div>
              </article>
            {/each}
          </div>
        </section>
      {/each}
    </div>
  {/if}
</section>

<p class="muted text-sm" role="status" aria-live="polite">
  Salvataggio automatico attivo. Le modifiche restano su questo dispositivo.
</p>
