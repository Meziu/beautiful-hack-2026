<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    eyebrow,
    description,
    children,
    actions,
    class: extra = '',
    id,
    padded = true
  }: {
    title?: string;
    eyebrow?: string;
    description?: string;
    children: Snippet;
    actions?: Snippet;
    class?: string;
    id?: string;
    padded?: boolean;
  } = $props();
</script>

<section {id} class={['card gloss-card border border-base-300/70 bg-base-100', extra]}>
  <div class={['card-body min-w-0', padded ? 'gap-4 p-5 sm:p-6' : 'p-0']}>
    {#if eyebrow}
      <p class="eyebrow">{eyebrow}</p>
    {/if}
    {#if title}
      <h2 class="card-title text-xl font-semibold tracking-tight">{title}</h2>
    {/if}
    {#if description}
      <p class="-mt-2 max-w-prose text-sm text-base-content/70">{description}</p>
    {/if}
    {@render children()}
    {#if actions}
      <div class="card-actions mt-2 flex flex-wrap items-center gap-2">
        {@render actions()}
      </div>
    {/if}
  </div>
</section>
