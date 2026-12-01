<script lang="ts">
  import { Clock, Copy, Phone } from '@lucide/svelte';
  import Button from './Button.svelte';

  let {
    name = 'Study team',
    number,
    description,
    hours,
    class: extra = ''
  }: {
    name?: string;
    number: string;
    description?: string;
    hours?: string;
    class?: string;
  } = $props();

  const titleId = $props.id();

  const telHref = $derived(`tel:${number.replace(/[^\d+]/g, '')}`);
  let status = $state('');

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(number);
      status = `Copied ${number} to the clipboard.`;
      return;
    } catch {
      // Fall through to the selection-based fallback below.
    }

    try {
      const field = document.createElement('textarea');
      field.value = number;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      status = copied
        ? `Copied ${number} to the clipboard.`
        : 'Could not copy automatically. Select the number to copy it.';
    } catch {
      status = 'Could not copy automatically. Select the number to copy it.';
    }
  }
</script>

<section
  class={['gloss-card rounded-[var(--radius-box)] p-5 sm:p-6', extra]}
  aria-labelledby={titleId}
>
  <div class="flex min-w-0 items-start gap-3">
    <span class="icon-tile" aria-hidden="true">
      <Phone size={20} />
    </span>
    <div class="min-w-0">
      <p class="eyebrow">Talk to a human</p>
      <h2 id={titleId} class="mt-1 text-lg font-semibold tracking-tight">{name}</h2>
      {#if description}
        <p class="mt-1 text-sm text-base-content/70">{description}</p>
      {/if}
    </div>
  </div>

  <a
    class="phone-number"
    href={telHref}
    aria-label={`Call ${name} at ${number}`}
    aria-describedby={hours ? `${titleId}-hours` : undefined}
  >
    {number}
  </a>

  {#if hours}
    <p id={`${titleId}-hours`} class="mt-2 flex items-start gap-2 text-sm text-base-content/70">
      <Clock class="mt-0.5 shrink-0" size={15} aria-hidden="true" />
      <span>{hours}</span>
    </p>
  {/if}

  <div class="mt-4 flex flex-wrap gap-2">
    <a class="btn btn-primary gloss-btn gap-2" href={telHref} aria-label={`Call ${name} now at ${number}`}>
      <Phone size={17} aria-hidden="true" />
      Call now
    </a>
    <Button variant="outline" class="gap-2" onclick={copyNumber}>
      <Copy size={16} aria-hidden="true" />
      Copy number
    </Button>
  </div>

  <p class="mt-2 min-h-5 text-sm text-success" role="status" aria-live="polite">{status}</p>
</section>
