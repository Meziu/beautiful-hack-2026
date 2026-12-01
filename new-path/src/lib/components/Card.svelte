<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="card border border-base-300 bg-base-100">
  <div class="card-body">
    <h2 class="card-title">{title}</h2>
    {@render children()}
  </div>
</section>
