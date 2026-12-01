<script lang="ts">
  import {
    ArrowRight,
    CircleCheck,
    Clock,
    MapPin,
    PersonWheelchair,
    Phone,
    Route,
    Search,
    Sparkles,
    Stethoscope
  } from '@lucide/svelte';
  import { prefs } from '#lib/a11y.svelte.js';
  import Button from '#lib/components/Button.svelte';
  import CalendarCard from '#lib/components/CalendarCard.svelte';
  import Card from '#lib/components/Card.svelte';
  import Map from '#lib/components/Map.svelte';
  import PhoneCard from '#lib/components/PhoneCard.svelte';

  let condition = $state('');
  let searchStatus = $state('');

  const suggestions = ['Type 2 diabetes', 'Migraine', 'Asthma'];

  const trials = [
    {
      title: 'A study of daily oral therapy for type 2 diabetes',
      phase: 'Phase 2',
      status: 'Recruiting',
      site: 'Mass General Brigham',
      distance: '1.2 mi',
      visits: '4 visits over 12 weeks',
      tags: 'Type 2 diabetes · Adults 18–75',
      phone: '+1 (617) 555-0142'
    },
    {
      title: 'Migraine prevention with a monthly injection',
      phase: 'Phase 3',
      status: 'Recruiting',
      site: 'Brigham and Women’s Hospital',
      distance: '2.4 mi',
      visits: '6 visits over 6 months',
      tags: 'Migraine · Adults 18–65',
      phone: '+1 (617) 555-0188'
    },
    {
      title: 'Asthma control with a new inhaled combination',
      phase: 'Phase 2',
      status: 'Recruiting',
      site: 'Boston Medical Center',
      distance: '3.1 mi',
      visits: '5 visits over 16 weeks',
      tags: 'Asthma · Adults 18–70',
      phone: '+1 (617) 555-0124'
    }
  ];

  const points = [
    {
      id: 'mgh',
      name: 'Mass General Brigham',
      address: '55 Fruit St, Boston, MA',
      lat: 42.3631,
      lng: -71.0685,
      phone: '+1 (617) 555-0142',
      note: 'Site 01 · 1.2 mi · Diabetes study'
    },
    {
      id: 'bmc',
      name: 'Boston Medical Center',
      address: '1 Boston Medical Center Pl, Boston, MA',
      lat: 42.3355,
      lng: -71.072,
      phone: '+1 (617) 555-0124',
      note: 'Site 02 · 3.1 mi · Asthma study'
    },
    {
      id: 'bwh',
      name: 'Brigham and Women’s Hospital',
      address: '75 Francis St, Boston, MA',
      lat: 42.3358,
      lng: -71.1069,
      phone: '+1 (617) 555-0188',
      note: 'Site 03 · 2.4 mi · Migraine study'
    }
  ];

  const route: Array<[number, number]> = [
    [42.355, -71.0656],
    [42.3631, -71.0685],
    [42.3355, -71.072],
    [42.3358, -71.1069]
  ];

  function announceSearch(query: string) {
    const trimmed = query.trim();
    searchStatus = trimmed
      ? `Showing demo studies for “${trimmed}” near Boston.`
      : 'Showing all demo studies near Boston.';
  }

  function handleSearch(event: SubmitEvent) {
    event.preventDefault();
    announceSearch(condition);
  }

  function pickSuggestion(suggestion: string) {
    condition = suggestion;
    announceSearch(suggestion);
  }
</script>

<svelte:head>
  <title>NewPath — Find a clinical trial near you</title>
  <meta
    name="description"
    content="NewPath is an accessible proof of concept for finding clinical trials, viewing sites on a map, calling study teams, and adding visits to your calendar."
  />
</svelte:head>

<section class="hero-glow overflow-hidden rounded-3xl border border-base-300/70 p-6 sm:p-10">
  <div class="max-w-3xl">
    <p class="eyebrow">
      <Sparkles size={14} aria-hidden="true" />
      Clinical trials, made human
    </p>
    <h1 class="hero-title mt-3 font-semibold tracking-tight">
      Find a trial near you — without the guesswork.
    </h1>
    <p class="mt-4 max-w-2xl text-lg text-base-content/70">
      Search recruiting studies, see every site on a map, call the study team, and add your
      visit to Google or Apple Calendar.
    </p>
  </div>

  <form class="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]" onsubmit={handleSearch}>
    <div class="relative min-w-0">
      <label class="sr-only" for="trial-search">Condition or study</label>
      <Search
        class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base-content/50"
        size={20}
        aria-hidden="true"
      />
      <input
        id="trial-search"
        class="input input-lg w-full pl-12"
        placeholder="Condition, e.g. type 2 diabetes"
        bind:value={condition}
        autocomplete="off"
        aria-keyshortcuts="/"
        aria-describedby="search-hint"
      />
    </div>
    <Button type="submit" size="lg" class="gap-2">
      <Search size={18} aria-hidden="true" />
      Find trials
    </Button>
  </form>

  <p id="search-hint" class="mt-2 text-sm text-base-content/60">
    Demo data only. Press <kbd class="kbd kbd-xs">/</kbd> to jump back to search.
  </p>

  <div class="mt-4 flex flex-wrap items-center gap-2">
    <span class="text-sm font-medium">Try:</span>
    {#each suggestions as suggestion}
      <button type="button" class="chip" onclick={() => pickSuggestion(suggestion)}>
        {suggestion}
      </button>
    {/each}
  </div>

  <p class="mt-3 min-h-5 text-sm text-base-content/70" role="status" aria-live="polite">
    {searchStatus}
  </p>
</section>

<div id="trials" class="mt-8 flex flex-wrap items-end justify-between gap-3">
  <div>
    <p class="eyebrow">Boston, MA · 50 mile radius</p>
    <h2 class="mt-1 text-2xl font-semibold tracking-tight">
      3 recruiting studies match your search
    </h2>
  </div>
  <span class="badge badge-success badge-lg gap-2">
    <span class="size-2 rounded-full bg-current" aria-hidden="true"></span>
    Recruiting now
  </span>
</div>

<div class="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(19rem,1fr)]">
  <div class="min-w-0 space-y-4">
    <Card
      id="map"
      eyebrow="See it on a map"
      title="Trial sites near Boston"
      description="Numbered pins match the list under the map. The blue line is a suggested route between sites."
    >
      <Map {points} {route} label="Map of clinical trial sites near Boston" />

      <div class="mt-3 flex flex-wrap gap-2">
        <a
          class="btn btn-outline btn-sm gap-2"
          href="https://www.google.com/maps/dir/?api=1&origin=Current+Location&destination=42.3631,-71.0685&travelmode=transit"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Route size={16} aria-hidden="true" />
          Open route in Google Maps
          <span class="sr-only">(opens in a new tab)</span>
        </a>
        <a
          class="btn btn-ghost btn-sm gap-2"
          href="https://maps.apple.com/?daddr=42.3631,-71.0685"
          target="_blank"
          rel="noopener noreferrer"
        >
          <MapPin size={16} aria-hidden="true" />
          Apple Maps
          <span class="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </Card>

    <Card
      id="trial-list"
      eyebrow="Demo results"
      title="Studies that may fit"
      description="Sample data for the proof of concept. Always confirm eligibility with the study team."
    >
      <ul class="grid gap-3" aria-label="Demo clinical trials">
        {#each trials as trial, index}
          <li class="trial-item">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-semibold uppercase tracking-wide text-primary">
                  #{index + 1} · {trial.phase}
                </p>
                <h3 class="mt-1 text-base font-semibold leading-snug">{trial.title}</h3>
                <p class="mt-1 text-sm text-base-content/70">
                  {trial.site} · {trial.distance} away
                </p>
              </div>
              <span class="badge badge-success gap-1">
                <CircleCheck size={14} aria-hidden="true" />
                {trial.status}
              </span>
            </div>

            <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-base-content/70">
              <span class="inline-flex items-center gap-1.5">
                <Clock size={15} aria-hidden="true" />
                {trial.visits}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Stethoscope size={15} aria-hidden="true" />
                {trial.tags}
              </span>
            </div>

            <div class="mt-4 flex flex-wrap gap-2">
              <a class="btn btn-primary btn-sm gap-2" href="#map">
                View on map
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              <a class="btn btn-outline btn-sm gap-2" href={`tel:${trial.phone.replace(/[^\d+]/g, '')}`}>
                <Phone size={15} aria-hidden="true" />
                Call site
              </a>
            </div>
          </li>
        {/each}
      </ul>
    </Card>
  </div>

  <aside class="min-w-0 space-y-4" aria-label="Study contact and visit tools">
    <PhoneCard
      name="Brigham study team"
      number="+1 (617) 555-0142"
      description="A real person can walk you through eligibility and next steps."
      hours="Mon–Fri · 8:00am–6:00pm ET"
    />

    <CalendarCard
      title="Screening visit"
      start="2026-12-08T10:00:00-05:00"
      durationMinutes={60}
      location="Mass General Brigham · 55 Fruit St, Boston, MA"
      description="Bring a photo ID, a medication list, and a support person if you’d like."
      timeZone="America/New_York"
      reminderMinutes={60}
    />

    <Card
      id="accessibility"
      eyebrow="Built in"
      title="Make it yours"
      description="Text size, colorblind-safe palettes, and keyboard-first controls are available on every screen."
    >
      <ul class="grid gap-3 text-sm">
        <li class="flex gap-2.5">
          <CircleCheck class="mt-0.5 shrink-0 text-success" size={17} aria-hidden="true" />
          <span>Text size from compact to extra large, with layouts that reflow instead of overlapping.</span>
        </li>
        <li class="flex gap-2.5">
          <CircleCheck class="mt-0.5 shrink-0 text-success" size={17} aria-hidden="true" />
          <span>Colorblind-safe palettes with stronger contrast for deuteranopia, protanopia, and tritanopia.</span>
        </li>
        <li class="flex gap-2.5">
          <CircleCheck class="mt-0.5 shrink-0 text-success" size={17} aria-hidden="true" />
          <span>Arrow-key selection in every group, visible focus rings, a skip link, and a <kbd class="kbd kbd-xs">/</kbd> search shortcut.</span>
        </li>
      </ul>

      <Button
        type="button"
        variant="outline"
        class="mt-4 w-full gap-2"
        onclick={() => prefs.openPanel()}
      >
        <PersonWheelchair size={17} aria-hidden="true" />
        Open accessibility settings
      </Button>

      <p class="text-xs text-base-content/60">
        Voice narration for maps and result cards is planned, and every control already works
        with system screen readers.
      </p>
    </Card>
  </aside>
</div>
