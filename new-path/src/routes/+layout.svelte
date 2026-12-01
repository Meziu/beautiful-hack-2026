<script lang="ts">
  import '@fontsource/atkinson-hyperlegible/400.css';
  import '@fontsource/atkinson-hyperlegible/700.css';
  import '../app.css';

  import { page } from '$app/state';
  import { CalendarCheck, Mail, ShieldCheck, Stethoscope } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import { applyPreferences, prefs } from '#lib/a11y.svelte.js';
  import AccessibilityBar from '#lib/components/AccessibilityBar.svelte';
  import { user } from '#lib/user.svelte.js';

  let { children } = $props();

  const navItems = [
    { href: '/', label: 'Oggi', short: 'Terapie e insulina', icon: CalendarCheck },
    { href: '/cure', label: 'Trova cure', short: 'AIFA e ospedali', icon: Stethoscope },
    { href: '/diritti', label: 'Diritti e rimborsi', short: 'Esenzioni e tutele', icon: ShieldCheck },
    { href: '/pec', label: 'Invia PEC', short: 'Richiesta al centro', icon: Mail }
  ];

  function isActive(pathname: string, href: string) {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  onMount(() => {
    prefs.hydrate();
    user.hydrate();

    const bar = document.querySelector<HTMLElement>('.a11y-bar');
    if (!bar) return;

    const updateHeight = () => {
      document.documentElement.style.setProperty('--header-h', `${bar.getBoundingClientRect().height}px`);
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(bar);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (!prefs.hydrated) return;
    applyPreferences(prefs);
    prefs.persist();
  });

  $effect(() => {
    if (!user.hydrated) return;
    user.persist();
  });
</script>

<svelte:head>
  <title>NewPath — Terapie e diritti, senza ostacoli</title>
  <meta
    name="description"
    content="NewPath riunisce terapie sperimentali AIFA, centri italiani, diritti e richieste PEC per diabete di tipo 1, leucemia e SLA."
  />
</svelte:head>

<a class="skip-link" href="#main">Vai al contenuto principale</a>

<AccessibilityBar />

<div class="app-body">
  <nav class="main-nav" aria-label="Sezioni principali">
    <ul class="main-nav__list">
      {#each navItems as item}
        <li>
          <a
            class="main-nav__link"
            href={item.href}
            aria-current={isActive(page.url.pathname, item.href) ? 'page' : undefined}
          >
            <item.icon size={24} strokeWidth={2.2} aria-hidden="true" />
            <span>
              <span class="block">{item.label}</span>
              <span class="block text-[0.68rem] font-normal opacity-80">{item.short}</span>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <main id="main" tabindex="-1" class="app-main">
    <div class="app-content">
      {@render children()}

      <footer class="mt-4 border-t-2 border-base-content/25 pt-4 text-sm">
        <p class="font-bold">NewPath</p>
        <p class="muted mt-1">
          Dati pubblici AIFA/OsSC e normative indicative. Non sostituisce il parere del medico.
          Le coordinate dei centri sono mostrate sul capoluogo di regione perché i dataset non
          contengono indirizzi.
        </p>
      </footer>
    </div>
  </main>
</div>
