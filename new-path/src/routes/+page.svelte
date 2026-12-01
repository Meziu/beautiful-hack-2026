<script lang="ts">
  import Button from '#lib/components/Button.svelte';
  import Card from '#lib/components/Card.svelte';
</script>

<Card title="Find clinical trials">
  <input class="input w-full" aria-label="Condition" placeholder="Condition" />
  <Button type="button">Search nearby</Button>
</Card>
