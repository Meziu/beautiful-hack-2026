<script lang="ts">
  import { List, Move, Navigation } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import type { Map as LeafletMap } from 'leaflet';
  import 'leaflet/dist/leaflet.css';

  export type MapPoint = {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    phone?: string;
    note?: string;
    navUrl?: string;
    shortLabel?: string;
  };

  let {
    points,
    route = [],
    center = [41.9028, 12.4964],
    zoom = 6,
    label = 'Mappa dei centri',
    class: extra = ''
  }: {
    points: MapPoint[];
    route?: Array<[number, number]>;
    center?: [number, number];
    zoom?: number;
    label?: string;
    class?: string;
  } = $props();

  const hintId = $props.id();

  let container = $state<HTMLDivElement>();
  let loading = $state(true);
  let loadError = $state(false);
  let map: LeafletMap | undefined;

  function buildPopup(point: MapPoint) {
    const wrapper = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = point.name;
    wrapper.appendChild(name);

    const address = document.createElement('div');
    address.textContent = point.address;
    wrapper.appendChild(address);

    if (point.note) {
      const note = document.createElement('div');
      note.textContent = point.note;
      wrapper.appendChild(note);
    }

    if (point.phone) {
      const phone = document.createElement('a');
      phone.href = `tel:${point.phone.replace(/[^\d+]/g, '')}`;
      phone.textContent = point.phone;
      phone.style.display = 'inline-block';
      phone.style.marginTop = '0.35rem';
      wrapper.appendChild(phone);
    }

    return wrapper;
  }

  onMount(() => {
    let disposed = false;

    (async () => {
      try {
        const L = await import('leaflet');
        if (disposed || !container) return;

        const mapInstance = L.map(container, {
          center,
          zoom,
          scrollWheelZoom: false,
          keyboard: true,
          zoomControl: true
        });

        map = mapInstance;

        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        }).addTo(mapInstance);

        if (route.length > 1) {
          L.polyline(route, { color: '#0b5ed7', weight: 4, opacity: 0.95 }).addTo(mapInstance);
        }

        const rootFontSize =
          Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 18;
        const markerSize = Math.round(rootFontSize * 2.1);
        const bounds: Array<[number, number]> = [];

        points.forEach((point, index) => {
          const icon = L.divIcon({
            className: 'trial-marker',
            html: `<span class="trial-marker__dot">${point.shortLabel ?? index + 1}</span>`,
            iconSize: [markerSize, markerSize],
            iconAnchor: [markerSize / 2, markerSize / 2],
            popupAnchor: [0, -markerSize / 2]
          });

          const marker = L.marker([point.lat, point.lng], {
            icon,
            title: point.name,
            alt: `Punto ${index + 1}: ${point.name}`,
            keyboard: true
          }).addTo(mapInstance);

          marker.bindPopup(buildPopup(point));
          bounds.push([point.lat, point.lng]);
        });

        if (bounds.length > 1) {
          mapInstance.fitBounds(bounds, { padding: [36, 36], maxZoom: 9 });
        }

        window.setTimeout(() => {
          mapInstance.invalidateSize();
          loading = false;
        }, 0);
      } catch (error) {
        console.error('Impossibile caricare la mappa', error);
        loadError = true;
        loading = false;
      }
    })();

    return () => {
      disposed = true;
      map?.remove();
      map = undefined;
    };
  });
</script>

<div class={['map-shell', extra]}>
  <div class="relative">
    <div
      bind:this={container}
      class="trial-map"
      role="region"
      aria-label={`${label}. Sposta il focus sulla mappa e usa le frecce per spostarti, più e meno per lo zoom.`}
      aria-describedby={hintId}
      aria-busy={loading}
    ></div>

    {#if loadError}
      <p class="panel mt-2 border-warning p-3 text-sm" role="status">
        La mappa interattiva non è disponibile. Usa l'elenco testuale qui sotto e i link al
        navigatore.
      </p>
    {/if}
  </div>

  <p id={hintId} class="muted flex items-start gap-2 text-sm">
    <Move class="mt-0.5 shrink-0" size={16} aria-hidden="true" />
    <span>
      Sposta il focus sulla mappa e usa le frecce per spostarti. I numeri sulla mappa
      corrispondono all'elenco qui sotto.
    </span>
  </p>

  <div>
    <h3 class="flex items-center gap-2 text-base font-bold">
      <List size={18} aria-hidden="true" />
      Punti sulla mappa
    </h3>
    <ol class="map-points mt-3" aria-label="Punti mostrati sulla mappa">
      {#each points as point, index (point.id)}
        <li class="map-point" data-tts>
          <span class="map-point-number" aria-hidden="true">{point.shortLabel ?? index + 1}</span>
          <span class="min-w-0 text-sm">
            <span class="block font-bold">{point.name}</span>
            <span class="block">{point.address}</span>
            {#if point.note}
              <span class="muted block">{point.note}</span>
            {/if}
            {#if point.phone}
              <a class="link" href={`tel:${point.phone.replace(/[^\d+]/g, '')}`}>{point.phone}</a>
            {/if}
            {#if point.navUrl}
              <a
                class="btn btn-outline btn-sm mt-2 gap-2"
                href={point.navUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation size={16} aria-hidden="true" />
                Avvia navigatore sul telefono
                <span class="sr-only">(apre una nuova scheda)</span>
              </a>
            {/if}
          </span>
        </li>
      {/each}
    </ol>
  </div>
</div>
