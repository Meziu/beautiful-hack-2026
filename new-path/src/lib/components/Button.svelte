<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let { children, class: extra = '', ...rest }: HTMLButtonAttributes = $props();
</script>

<button {...rest} class={['btn btn-primary', extra]}>
  {@render children?.()}
</button>
