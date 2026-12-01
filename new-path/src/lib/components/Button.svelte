<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Variant = 'primary' | 'secondary' | 'accent' | 'neutral' | 'outline' | 'ghost';
  type Size = 'xs' | 'sm' | 'md' | 'lg';

  let {
    children,
    variant = 'primary',
    size = 'md',
    block = false,
    class: extra = '',
    type = 'button',
    ...rest
  }: HTMLButtonAttributes & {
    children?: Snippet;
    variant?: Variant;
    size?: Size;
    block?: boolean;
  } = $props();
</script>

<button
  {type}
  class={[
    'btn',
    `btn-${variant}`,
    size !== 'md' && `btn-${size}`,
    block && 'w-full',
    'gloss-btn',
    extra
  ]}
  {...rest}
>
  {@render children?.()}
</button>
