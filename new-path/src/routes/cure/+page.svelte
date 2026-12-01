<script lang="ts">
  import {
    AlertCircle,
    Building2,
    CalendarClock,
    ChevronRight,
    Clock,
    FileText,
    MapPin,
    Pill,
    Search,
    Send,
    Stethoscope,
    Users
  } from '@lucide/svelte';
  import { goto } from '$app/navigation';
  import { tick } from 'svelte';
  import Map from '#lib/components/Map.svelte';
  import { HOME } from '#lib/regions.js';
  import { user } from '#lib/user.svelte.js';

  type MapPoint = {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    note?: string;
    navUrl?: string;
    shortLabel?: string;
  };

  let { data } = $props();

  let query = $state('');
  let selectedEudract = $state('');

  const selectedTherapy = $derived(
    data.therapies.find((therapy) => therapy.eudract === selectedEudract) ?? data.therapies[0]
  );

  $effect(() => {
    if (!data.therapies.some((therapy) => therapy.eudract === selectedEudract)) {
      selectedEudract = data.therapies[0]?.eudract ?? '';
    }
  });

  const filtered = $derived.by(() => {
    const term = query.trim().toLowerCase();
    if (!term) return data.therapies;

    return data.therapies.filter((therapy) => {
      const haystack = [
        therapy.title,
        therapy.acronym,
        therapy.condition,
        therapy.activeIngredient,
        therapy.eudract,
        therapy.phase,
        ...therapy.centers.map((center) => `${center.name} ${center.region}`)
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  });

  const mapPoints = $derived.by(() => {
    const points: MapPoint[] = [
      {
        id: 'casa',
        name: HOME.label,
        address: HOME.address,
        lat: HOME.lat,
        lng: HOME.lng,
        note: 'Punto di partenza predefinito',
        shortLabel: 'C',
        navUrl: 'https://www.google.com/maps/search/?api=1&query=Roma%2C%20Italia'
      }
    ];

    if (!selectedTherapy) return points;

    const seenRegions = new Set<string>();
    for (const center of selectedTherapy.centers) {
      if (seenRegions.has(center.region)) continue;
      seenRegions.add(center.region);
      points.push({
        id: `${center.region}-${center.name}`,
        name: center.name,
        address: `${center.region} · distanza indicativa da Roma ≈ ${center.distanceKm} km`,
        lat: center.mapLat,
        lng: center.mapLng,
        note: 'Posizione sul capoluogo di regione: il dataset AIFA non contiene l’indirizzo civico.',
        shortLabel: `${points.length}`,
        navUrl: center.navUrl
      });
      if (points.length === 3) break;
    }

    return points;
  });

  async function showMap(therapy: (typeof data.therapies)[number]) {
    selectedEudract = therapy.eudract;
    await tick();
    document.getElementById('mappa')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function preparePec(therapy: (typeof data.therapies)[number]) {
    const center = therapy.centers[0];
    user.setCenter({
      nome: center?.name ?? 'Centro da selezionare',
      regione: center?.region ?? '',
      email: center?.email ?? therapy.contactEmail ?? '',
      eudract: therapy.eudract,
      titolo: therapy.title
    });
    void goto('/pec');
  }
</script>

<svelte:head>
  <title>Trova cure — NewPath</title>
</svelte:head>

<header>
  <p class="eyebrow" data-tts>Trova cure · AIFA e ospedali italiani</p>
  <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl" data-tts>
    Terapie sperimentali vicine a casa
  </h1>
  <p class="lead mt-3 max-w-2xl" data-tts>
    Solo studi clinici italiani per diabete di tipo 1, leucemia e SLA. Ogni scheda usa i
    campi del dataset AIFA senza aggiungere informazioni inventate.
  </p>
</header>

<section class="panel p-4 sm:p-5" aria-labelledby="patologia-title">
  <h2 id="patologia-title" class="text-lg font-bold" data-tts>Scegli la patologia</h2>
  <div class="mt-3 flex flex-wrap gap-3">
    {#each data.diseases as disease}
      <a
        class="btn"
        class:btn-primary={data.selected === disease.key}
        href={`/cure?patologia=${disease.key}`}
        aria-current={data.selected === disease.key ? 'true' : undefined}
      >
        {disease.name}
      </a>
    {/each}
  </div>
  <p class="muted mt-3 text-sm">
    {data.summary.studies} studi · {data.summary.centers} centri nelle regioni italiane.
    Le strutture segnalate come comitati etici sono escluse.
  </p>
</section>

<section class="panel p-4 sm:p-5" aria-labelledby="cerca-title">
  <label id="cerca-title" class="label-text" for="cure-search">
    Cerca per terapia, principio attivo o ospedale
  </label>
  <div class="relative mt-2">
    <Search
      class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
      size={20}
      aria-hidden="true"
    />
    <input
      id="cure-search"
      class="input w-full pl-11"
      type="search"
      bind:value={query}
      placeholder="Es. VX-264, Roma, leucemia"
      autocomplete="off"
    />
  </div>
  <p class="muted mt-2 text-sm" role="status" aria-live="polite">
    {filtered.length} {filtered.length === 1 ? 'scheda trovata' : 'schede trovate'} per
    {data.diseaseName}.
  </p>
</section>

<section id="mappa" class="panel scroll-mt-32 p-4 sm:p-6" aria-labelledby="mappa-title">
  <p class="eyebrow">Da casa tua alla cura</p>
  <h2 id="mappa-title" class="mt-1 text-2xl font-bold" data-tts>
    Casa, centri e navigatore
  </h2>
  <p class="muted mt-2 text-sm" data-tts>
    La mappa mostra al massimo tre punti: casa a Roma e i primi due centri dello studio
    selezionato. La posizione del centro è indicativa perché il dataset non contiene
    l'indirizzo civico. Ogni punto è ripetuto nell'elenco accessibile con il link al
    navigatore.
  </p>
  <div class="mt-4">
    <Map
      points={mapPoints}
      label="Mappa di casa e dei centri dello studio selezionato"
      center={[HOME.lat, HOME.lng]}
    />
  </div>
  <p class="muted mt-3 text-xs">
    Le farmacie non sono presenti nei dataset AIFA caricati, quindi non vengono mostrate
    come punti inventati.
  </p>
</section>

<section aria-labelledby="schede-title">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <p class="eyebrow">Schede studio essenziali</p>
      <h2 id="schede-title" class="mt-1 text-2xl font-bold">Risultati</h2>
    </div>
    {#if selectedTherapy}
      <span class="pill pill--info">
        <MapPin size={14} aria-hidden="true" />
        Mappa: {selectedTherapy.acronym ?? selectedTherapy.eudract}
      </span>
    {/if}
  </div>

  {#if filtered.length === 0}
    <div class="panel mt-4 p-5" data-tts>
      <p class="text-lg font-bold">Nessuna scheda corrisponde alla ricerca</p>
      <p class="muted mt-2">
        Prova con il nome del principio attivo, la patologia o la regione del centro.
      </p>
    </div>
  {:else}
    <div class="mt-4 grid gap-4">
      {#each filtered as therapy (therapy.eudract)}
        <article class="panel p-4 sm:p-5" data-tts>
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="eyebrow">Scheda studio · {therapy.phase ?? 'Fase non indicata'}</p>
              <h3 class="mt-1 text-xl font-bold">
                {therapy.acronym ?? therapy.condition ?? `Studio ${therapy.eudract}`}
              </h3>
              <p class="mt-1 text-sm">
                <strong>Principio attivo sperimentato:</strong>
                {therapy.activeIngredient ?? 'non indicato nel dataset AIFA'}
              </p>
              <p class="mt-1 text-sm">
                <strong>Distanza:</strong>
                {#if therapy.centers[0]}
                  ≈ {therapy.centers[0].distanceKm} km da Roma –
                  {therapy.centers[0].name}
                  <span class="muted">(indicativa, calcolata dal capoluogo di regione)</span>
                {:else}
                  centro non indicato nel dataset AIFA
                {/if}
              </p>
            </div>
            <span class="pill">
              <FileText size={14} aria-hidden="true" />
              {therapy.eudract}
            </span>
          </div>

          <details class="mt-3">
            <summary class="cursor-pointer font-bold">Titolo completo dello studio</summary>
            <p class="mt-2 text-sm">{therapy.title}</p>
            {#if therapy.condition}
              <p class="muted mt-2 text-sm">Condizione: {therapy.condition}</p>
            {/if}
          </details>

          <section class="mt-4" aria-labelledby={`come-${therapy.eudract}`}>
            <h4 id={`come-${therapy.eudract}`} class="flex items-center gap-2 font-bold">
              <Clock size={18} aria-hidden="true" /> Come funziona e tempi
            </h4>
            <ul class="mt-2 grid gap-2 text-sm">
              <li class="flex gap-2">
                <Pill class="mt-0.5 shrink-0" size={16} aria-hidden="true" />
                <span><strong>Somministrazione:</strong> {therapy.route ?? 'non indicata nei dati AIFA'}</span>
              </li>
              <li class="flex gap-2">
                <CalendarClock class="mt-0.5 shrink-0" size={16} aria-hidden="true" />
                <span><strong>Durata prevista:</strong> {therapy.duration ?? 'non indicata nei dati AIFA'}</span>
              </li>
              <li class="flex gap-2">
                <Users class="mt-0.5 shrink-0" size={16} aria-hidden="true" />
                <span><strong>Frequenza visite:</strong> non indicata nei dati AIFA, da concordare con il centro.</span>
              </li>
            </ul>
          </section>

          <section class="mt-4" aria-labelledby={`requisiti-${therapy.eudract}`}>
            <h4 id={`requisiti-${therapy.eudract}`} class="font-bold">Requisiti richiesti al paziente</h4>
            <div class="mt-2 flex flex-wrap gap-2">
              <span class="pill pill--info">
                <Stethoscope size={14} aria-hidden="true" />
                Fase {therapy.phase ?? 'non indicata'}
              </span>
              <span class="pill pill--info">
                <Building2 size={14} aria-hidden="true" />
                {therapy.centerCount} centri italiani
              </span>
              <span class="pill pill--info">
                <Users size={14} aria-hidden="true" />
                {therapy.contactEmail ? 'Contatto studio disponibile' : 'Contatto studio non disponibile'}
              </span>
              <span class="pill pill--warning">
                <AlertCircle size={14} aria-hidden="true" />
                Requisiti clinici da verificare con il centro
              </span>
            </div>
          </section>

          <div class="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" class="btn btn-primary gap-2" onclick={() => showMap(therapy)}>
              <MapPin size={18} aria-hidden="true" />
              Vedi mappa e contatti
            </button>
            <button type="button" class="btn btn-outline gap-2" onclick={() => preparePec(therapy)}>
              <Send size={18} aria-hidden="true" />
              Prepara PEC per questo centro
            </button>
          </div>

          {#if therapy.centers.length > 0}
            <details class="mt-4">
              <summary class="cursor-pointer font-bold">
                {therapy.centerCount} centri partecipanti
              </summary>
              <p class="muted mt-2 text-sm">
                Mostriamo fino a 8 centri, ordinati per distanza indicativa da Roma.
              </p>
              <ul class="mt-3 grid gap-3">
                {#each therapy.centers as center}
                  <li class="note-box text-sm">
                    <p class="font-bold">{center.name}</p>
                    <p>{center.region} · ≈ {center.distanceKm} km da Roma</p>
                    {#if center.email}
                      <a class="link" href={`mailto:${center.email}`}>{center.email}</a>
                    {/if}
                    <a
                      class="btn btn-outline btn-sm mt-2 gap-2"
                      href={center.navUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ChevronRight size={16} aria-hidden="true" />
                      Apri nel navigatore
                      <span class="sr-only">(nuova scheda)</span>
                    </a>
                  </li>
                {/each}
              </ul>
            </details>
          {/if}
        </article>
      {/each}
    </div>
  {/if}
</section>
