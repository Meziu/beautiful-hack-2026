<script lang="ts" generics="T extends string">
  import { Check } from '@lucide/svelte';

  type Option = {
    value: T;
    label: string;
    short?: string;
    description?: string;
    swatches?: readonly string[];
  };

  let {
    legend,
    name,
    value = $bindable(),
    options,
    orientation = 'horizontal',
    hint,
    class: extra = ''
  }: {
    legend: string;
    name: string;
    value: T;
    options: readonly Option[];
    orientation?: 'horizontal' | 'vertical';
    hint?: string;
    class?: string;
  } = $props();
</script>

<fieldset class={['choice-group', extra]}>
  <legend class="choice-legend">{legend}</legend>
  {#if hint}
    <p class="choice-hint">{hint}</p>
  {/if}
  <div class={['choice-options', orientation === 'vertical' && 'choice-options--vertical']}>
    {#each options as option (option.value)}
      <label class="choice-option">
        <input
          class="sr-only"
          type="radio"
          {name}
          value={option.value}
          bind:group={value}
        />
        <span class="choice-content">
          {#if option.swatches}
            <span class="swatch-stack" aria-hidden="true">
              {#each option.swatches as color}
                <span class="swatch" style={`--swatch:${color}`}></span>
              {/each}
            </span>
          {/if}
          <span class="choice-text">
            <span class="choice-label">
              {#if option.short}
                <span class="choice-short" aria-hidden="true">{option.short}</span>
              {/if}
              {option.label}
            </span>
            {#if option.description}
              <span class="choice-description">{option.description}</span>
            {/if}
          </span>
          <span class="choice-check" aria-hidden="true">
            <Check size={14} strokeWidth={3} />
          </span>
        </span>
      </label>
    {/each}
  </div>
</fieldset>
