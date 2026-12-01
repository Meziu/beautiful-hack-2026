<script lang="ts">
  import { List, Move } from '@lucide/svelte';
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
  };

  let {
    points,
    route = [],
    center = [42.3601, -71.0589],
    zoom = 12,
    label = 'Map of clinical trial sites',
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
  const listId = `${hintId}-list`;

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

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(mapInstance);

        if (route.length > 1) {
          L.polyline(route, {
            color: '#ffffff',
            weight: 8,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(mapInstance);

          L.polyline(route, {
            color: '#005ab5',
            weight: 4,
            opacity: 0.95,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(mapInstance);
        }

        const rootFontSize =
          Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const markerSize = Math.round(rootFontSize * 2.125);
        const bounds: Array<[number, number]> = [];

        points.forEach((point, index) => {
          const icon = L.divIcon({
            className: 'trial-marker',
            html: `<span class="trial-marker__dot">${index + 1}</span>`,
            iconSize: [markerSize, markerSize],
            iconAnchor: [markerSize / 2, markerSize / 2],
            popupAnchor: [0, -markerSize / 2]
          });

          const marker = L.marker([point.lat, point.lng], {
            icon,
            title: point.name,
            alt: `Site ${index + 1}: ${point.name}`,
            keyboard: true
          }).addTo(mapInstance);

          marker.bindPopup(buildPopup(point));
          bounds.push([point.lat, point.lng]);
        });

        if (bounds.length > 1) {
          mapInstance.fitBounds(bounds, { padding: [36, 36], maxZoom: zoom });
        }

        window.setTimeout(() => {
          mapInstance.invalidateSize();
          loading = false;
        }, 0);
      } catch (error) {
        console.error('Could not load the map', error);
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
      aria-label={`${label}. Focus the map, then use the arrow keys to pan and plus or minus to zoom.`}
      aria-describedby={hintId}
      aria-busy={loading}
    ></div>

    {#if loadError}
      <p class="map-fallback mt-2" role="status">
        The interactive map could not load. Use the numbered site list below, or open the
        directions links in the card actions.
      </p>
    {/if}
  </div>

  <p id={hintId} class="map-hint">
    <Move class="mt-0.5 shrink-0" size={15} aria-hidden="true" />
    <span>Focus the map and use arrow keys to pan. Use + / − to zoom. Numbered pins match the list.</span>
  </p>

  <div>
    <h3 class="flex items-center gap-2 text-sm font-semibold">
      <List size={16} aria-hidden="true" />
      Sites on this map
    </h3>
    <ol id={listId} class="map-points mt-2" aria-label="Clinical trial sites shown on the map">
      {#each points as point, index (point.id)}
        <li class="map-point">
          <span class="map-point-number" aria-hidden="true">{index + 1}</span>
          <span class="min-w-0 text-sm">
            <span class="font-semibold">{point.name}</span>
            <span class="block text-base-content/70">{point.address}</span>
            {#if point.note}
              <span class="block text-base-content/60">{point.note}</span>
            {/if}
            {#if point.phone}
              <a class="link link-hover text-sm" href={`tel:${point.phone.replace(/[^\d+]/g, '')}`}>
                {point.phone}
              </a>
            {/if}
          </span>
        </li>
      {/each}
    </ol>
  </div>
</div>
