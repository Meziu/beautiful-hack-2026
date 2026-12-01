<script lang="ts">
  import { Accessibility, BadgeEuro, MapPin, ReceiptText, ShieldCheck } from '@lucide/svelte';
  import { REGIONS, reimbursementRule, regionInfo } from '#lib/regions.js';
  import { user } from '#lib/user.svelte.js';

  let { data } = $props();

  const disease = $derived(
    data.diseases.find((item) => item.key === user.profile.patologia) ?? data.diseases[0]
  );

  const centerRegion = $derived(user.profile.centroRegione || user.profile.regione);
  const rule = $derived(reimbursementRule(user.profile.regione, centerRegion));
  const residence = $derived(regionInfo(user.profile.regione));

  const disability = $derived.by(() => {
    if (user.profile.patologia === 'leucemia') {
      return {
        title: 'Fast-track oncologico',
        text:
          'La visita medico-legale INPS va fissata entro 15 giorni dalla domanda (Legge 80/2006, art. 6). Chiedi al centro il certificato provvisorio per i permessi lavorativi.'
      };
    }
    if (user.profile.patologia === 'sla') {
      return {
        title: 'Tutele per gravità',
        text:
          'La SLA rientra tra le patologie gravi: valuta con il medico la Legge 104 art. 3 comma 3 e l’indennità di accompagnamento (Legge 18/1980), senza limite di reddito.'
      };
    }
    return {
      title: 'Valutazione caso per caso',
      text:
        'Con il diabete di tipo 1 le tutele dipendono dalle complicanze e dal grado di invalidità. La domanda parte dal certificato medico introduttivo telematico.'
    };
  });
</script>

<svelte:head>
  <title>Diritti e rimborsi — NewPath</title>
</svelte:head>

<header>
  <p class="eyebrow" data-tts>Diritti e rimborsi · risposte dirette</p>
  <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl" data-tts>
    Cosa ti spetta, senza muri di testo
  </h1>
  <p class="lead mt-3 max-w-2xl" data-tts>
    Inserisci patologia e residenza: NewPath mostra solo tre riquadri essenziali. Le regole
    sono indicative e vanno confermate con ASL, INPS o centro di cura.
  </p>
</header>

<section class="panel p-4 sm:p-5" aria-labelledby="dati-title">
  <h2 id="dati-title" class="text-lg font-bold" data-tts>I tuoi dati</h2>
  <p class="muted mt-1 text-sm">Ogni modifica viene salvata subito su questo dispositivo.</p>

  <div class="mt-4 grid gap-4 sm:grid-cols-2">
    <div class="grid gap-2">
      <label class="label-text" for="diritti-patologia">Patologia</label>
      <select id="diritti-patologia" class="select w-full" bind:value={user.profile.patologia}>
        {#each data.diseases as item}
          <option value={item.key}>{item.name}</option>
        {/each}
      </select>
    </div>

    <div class="grid gap-2">
      <label class="label-text" for="diritti-cap">CAP di residenza</label>
      <input
        id="diritti-cap"
        class="input w-full"
        inputmode="numeric"
        maxlength="5"
        bind:value={user.profile.cap}
        autocomplete="postal-code"
        placeholder="Es. 00100"
      />
    </div>

    <div class="grid gap-2">
      <label class="label-text" for="diritti-citta">Città</label>
      <input
        id="diritti-citta"
        class="input w-full"
        bind:value={user.profile.citta}
        autocomplete="address-level2"
        placeholder="Es. Roma"
      />
    </div>

    <div class="grid gap-2">
      <label class="label-text" for="diritti-regione">Regione di residenza</label>
      <select id="diritti-regione" class="select w-full" bind:value={user.profile.regione}>
        {#each REGIONS as region}
          <option value={region.name}>{region.name}</option>
        {/each}
      </select>
    </div>
  </div>

  <div class="note-box mt-4 text-sm">
    <p class="font-bold">Centro selezionato</p>
    {#if user.profile.centroNome}
      <p class="mt-1">
        {user.profile.centroNome}
        {#if user.profile.centroRegione}· {user.profile.centroRegione}{/if}
      </p>
      <a class="link" href="/cure">Cambia centro in Trova cure</a>
    {:else}
      <p class="mt-1">Nessun centro selezionato. La regola usa la regione di residenza.</p>
      <a class="link" href="/cure">Scegli un centro in Trova cure</a>
    {/if}
  </div>
</section>

<section class="grid gap-4" aria-label="Tre riquadri sui diritti">
  <article class="panel p-4 sm:p-5" data-tts>
    <div class="flex items-start gap-3">
      <span class="icon-tile" aria-hidden="true"><ReceiptText size={22} /></span>
      <div class="min-w-0">
        <p class="eyebrow">Esenzione ticket</p>
        <h2 class="mt-1 text-xl font-bold">
          {disease ? `Codice ${disease.exemptionCode}` : 'Codice da verificare'}
        </h2>
      </div>
    </div>
    {#if disease}
      <p class="mt-3 text-sm">
        <strong>{disease.exemptionName}</strong> per {disease.name}. Fonte: {disease.exemptionSource}.
      </p>
      <p class="muted mt-2 text-sm">{disease.exemptionNote}</p>
      <p class="mt-2 text-sm">
        Come attivarla: fai certificare la patologia dallo specialista o dal medico di
        medicina generale, poi registra il codice allo sportello ASL o nel fascicolo
        sanitario regionale.
      </p>
    {:else}
      <p class="mt-3 text-sm">Dati non disponibili: verifica con la tua ASL.</p>
    {/if}
  </article>

  <article class="panel p-4 sm:p-5" data-tts>
    <div class="flex items-start gap-3">
      <span class="icon-tile" aria-hidden="true"><Accessibility size={22} /></span>
      <div class="min-w-0">
        <p class="eyebrow">Legge 104 e invalidità</p>
        <h2 class="mt-1 text-xl font-bold">{disability.title}</h2>
      </div>
    </div>
    <p class="mt-3 text-sm">{disability.text}</p>
    <p class="mt-2 text-sm">
      Documenti di partenza: certificato medico introduttivo telematico, referti e tessera
      sanitaria. La riforma disabilità (D.Lgs. 62/2024) unifica la procedura INPS in molte
      province.
    </p>
  </article>

  <article class="panel p-4 sm:p-5" data-tts>
    <div class="flex items-start gap-3">
      <span class="icon-tile" aria-hidden="true"><BadgeEuro size={22} /></span>
      <div class="min-w-0">
        <p class="eyebrow">Rimborsi viaggio</p>
        <h2 class="mt-1 text-xl font-bold">{rule.title}</h2>
      </div>
    </div>
    <p class="mt-3 text-sm">{rule.text}</p>
    <p class="mt-2 flex flex-wrap gap-2 text-sm">
      <span class="pill pill--info">
        <MapPin size={14} aria-hidden="true" />
        Residenza: {user.profile.regione}
      </span>
      <span class="pill pill--info">
        <ShieldCheck size={14} aria-hidden="true" />
        Centro: {centerRegion}
      </span>
      {#if residence}
        <span class="pill">Gruppo regionale {residence.cluster}</span>
      {/if}
    </p>
    <p class="muted mt-2 text-xs">
      Se partecipi a uno studio sponsorizzato, chiedi il rimborso direttamente allo sponsor
      tramite il centro sperimentatore. Conserva ricevute e biglietti dal primo giorno.
    </p>
  </article>
</section>

<p class="muted text-sm">
  Fonte normativa indicativa: DPCM 12 gennaio 2017, D.M. 329/1999, Legge 104/1992, Legge
  80/2006, D.Lgs. 62/2024 e linee guida CCNCE sui rimborsi delle sperimentazioni.
</p>
