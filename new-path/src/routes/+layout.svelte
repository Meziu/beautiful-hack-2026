<script lang="ts">
  import '@fontsource-variable/source-sans-3';
  import '../app.css';

  let { children } = $props();
</script>

<div class="min-h-screen bg-base-200">
  <header class="navbar bg-base-100 px-4">
    <a href="/" class="text-xl font-bold">Trials Near You</a>
  </header>
  <main class="mx-auto max-w-4xl space-y-4 p-4">
    {@render children()}
  </main>
</div>
