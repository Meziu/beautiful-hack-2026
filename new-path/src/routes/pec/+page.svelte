<script lang="ts">
  import {
    CheckCircle2,
    ClipboardCopy,
    FileCheck2,
    Mail,
    Send,
    UserRound
  } from '@lucide/svelte';
  import { user } from '#lib/user.svelte.js';

  let { data } = $props();

  let status = $state('');

  const diseaseName = $derived(
    data.diseases.find((item) => item.key === user.profile.patologia)?.name ?? 'patologia'
  );

  const attachmentsComplete = $derived(
    user.pec.allegati.documento && user.pec.allegati.tessera && user.pec.allegati.referto
  );

  const mailtoHref = $derived(
    `mailto:${encodeURIComponent(user.profile.centroEmail)}?subject=${encodeURIComponent(
      user.pec.oggetto
    )}&body=${encodeURIComponent(user.pec.corpo)}`
  );

  function buildBody(): string {
    const name = `${user.profile.nome} ${user.profile.cognome}`.trim() || '[nome e cognome]';
    const center = user.profile.centroNome || '[centro da selezionare]';

    return `Gentile segreteria di ${center},

mi chiamo ${name} e sono residente a ${user.profile.citta || '[città]'} (${user.profile.cap || '[CAP]'}), ${user.profile.regione}.

Sono seguito per ${diseaseName}. Ho visto nei dati AIFA lo studio ${user.profile.studioEudract || '[codice EudraCT]'}${user.profile.studioTitolo ? ` — ${user.profile.studioTitolo}` : ''}.

Chiedo cortesemente:
1. se lo studio è attualmente in arruolamento presso il vostro centro;
2. quali requisiti clinici e documenti servono per una valutazione;
3. se sono previsti rimborsi per viaggio e alloggio.

Resto a disposizione per fornire referti e tessera sanitaria. Il mio recapito è ${user.profile.email || '[email]'}${user.profile.telefono ? `, telefono ${user.profile.telefono}` : ''}.

Distinti saluti,
${name}

Codice fiscale: ${user.profile.codiceFiscale || '[da inserire]'}
Consenso al trattamento dei dati per questa richiesta: sì.`;
  }

  function regenerateBody() {
    user.pec.corpo = buildBody();
    status = 'Testo aggiornato con i dati attuali.';
  }

  async function copyPec() {
    const text = `Oggetto: ${user.pec.oggetto}\n\n${user.pec.corpo}`;

    try {
      await navigator.clipboard.writeText(text);
      status = 'Testo PEC copiato negli appunti.';
      return;
    } catch {
      // Fallback per browser senza Clipboard API.
    }

    try {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      status = copied ? 'Testo PEC copiato negli appunti.' : 'Copia non riuscita: seleziona il testo a mano.';
    } catch {
      status = 'Copia non riuscita: seleziona il testo a mano.';
    }
  }

  $effect(() => {
    if (!user.hydrated || user.pec.corpo) return;
    user.pec.corpo = buildBody();
  });
</script>

<svelte:head>
  <title>Invia PEC — NewPath</title>
</svelte:head>

<header>
  <p class="eyebrow" data-tts>Invia PEC · tre passaggi</p>
  <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl" data-tts>
    Prepara la richiesta al centro
  </h1>
  <p class="lead mt-3 max-w-2xl" data-tts>
    Controlla i dati, spunta gli allegati e copia il testo. Tutto viene salvato
    automaticamente; nessun modulo va inviato senza la tua conferma.
  </p>
</header>

{#if !user.profile.centroNome}
  <div class="panel border-warning p-4" role="status">
    <p class="font-bold">Nessun centro selezionato</p>
    <p class="mt-1 text-sm">
      Apri <a class="link" href="/cure">Trova cure</a>, scegli una scheda e premi
      “Prepara PEC per questo centro” per compilare automaticamente i dati.
    </p>
  </div>
{/if}

<section class="panel p-4 sm:p-6" aria-labelledby="passo-1">
  <p class="eyebrow">Passaggio 1 di 3</p>
  <h2 id="passo-1" class="mt-1 flex items-center gap-2 text-2xl font-bold" data-tts>
    <UserRound size={24} aria-hidden="true" /> Controlla i tuoi dati
  </h2>

  <div class="mt-4 grid gap-4 sm:grid-cols-2">
    <div class="grid gap-2">
      <label class="label-text" for="pec-nome">Nome</label>
      <input id="pec-nome" class="input w-full" bind:value={user.profile.nome} autocomplete="given-name" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-cognome">Cognome</label>
      <input id="pec-cognome" class="input w-full" bind:value={user.profile.cognome} autocomplete="family-name" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-cf">Codice fiscale</label>
      <input id="pec-cf" class="input w-full" bind:value={user.profile.codiceFiscale} autocomplete="off" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-cap">CAP</label>
      <input id="pec-cap" class="input w-full" bind:value={user.profile.cap} inputmode="numeric" maxlength="5" autocomplete="postal-code" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-citta">Città</label>
      <input id="pec-citta" class="input w-full" bind:value={user.profile.citta} autocomplete="address-level2" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-email">La tua email</label>
      <input id="pec-email" class="input w-full" type="email" bind:value={user.profile.email} autocomplete="email" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-telefono">Telefono (facoltativo)</label>
      <input id="pec-telefono" class="input w-full" type="tel" bind:value={user.profile.telefono} autocomplete="tel" />
    </div>
    <div class="grid gap-2">
      <label class="label-text" for="pec-destinatario">Email o PEC del centro</label>
      <input
        id="pec-destinatario"
        class="input w-full"
        type="email"
        bind:value={user.profile.centroEmail}
        autocomplete="off"
        placeholder="Inserisci l'indirizzo ufficiale"
      />
    </div>
  </div>

  <div class="note-box mt-4 text-sm">
    <p class="font-bold">Centro e studio</p>
    <p class="mt-1">{user.profile.centroNome || 'Centro da selezionare'}{user.profile.centroRegione ? ` · ${user.profile.centroRegione}` : ''}</p>
    {#if user.profile.studioEudract}
      <p class="muted mt-1">Studio {user.profile.studioEudract}</p>
    {/if}
    <p class="muted mt-2 text-xs">
      I dataset AIFA non contengono gli indirizzi PEC dei centri. Verifica l'indirizzo
      ufficiale sul sito del centro o sull'Indice delle Pubbliche Amministrazioni (IPA).
    </p>
  </div>
</section>

<section class="panel p-4 sm:p-6" aria-labelledby="passo-2">
  <p class="eyebrow">Passaggio 2 di 3</p>
  <h2 id="passo-2" class="mt-1 flex items-center gap-2 text-2xl font-bold" data-tts>
    <FileCheck2 size={24} aria-hidden="true" /> Spunta gli allegati
  </h2>
  <p class="muted mt-1 text-sm">
    Prepara i file nella stessa email o PEC. Le spunte restano salvate.
  </p>

  <div class="mt-4 grid gap-3">
    <label class="note-box flex min-h-12 cursor-pointer items-center gap-3">
      <input type="checkbox" class="checkbox checkbox-primary size-6" bind:checked={user.pec.allegati.documento} />
      <span class="font-bold">Documento d'identità</span>
    </label>
    <label class="note-box flex min-h-12 cursor-pointer items-center gap-3">
      <input type="checkbox" class="checkbox checkbox-primary size-6" bind:checked={user.pec.allegati.tessera} />
      <span class="font-bold">Tessera sanitaria</span>
    </label>
    <label class="note-box flex min-h-12 cursor-pointer items-center gap-3">
      <input type="checkbox" class="checkbox checkbox-primary size-6" bind:checked={user.pec.allegati.referto} />
      <span class="font-bold">Ultimo referto</span>
    </label>
  </div>

  {#if !attachmentsComplete}
    <p class="pill pill--warning mt-3">
      Mancano alcuni allegati: puoi comunque copiare il testo e completare dopo.
    </p>
  {:else}
    <p class="pill pill--success mt-3">
      <CheckCircle2 size={16} aria-hidden="true" /> Tutti gli allegati sono pronti
    </p>
  {/if}
</section>

<section class="panel p-4 sm:p-6" aria-labelledby="passo-3">
  <p class="eyebrow">Passaggio 3 di 3</p>
  <h2 id="passo-3" class="mt-1 flex items-center gap-2 text-2xl font-bold" data-tts>
    <Mail size={24} aria-hidden="true" /> Copia o invia la PEC
  </h2>

  <div class="mt-4 grid gap-4">
    <div class="grid gap-2">
      <label class="label-text" for="pec-oggetto">Oggetto</label>
      <input id="pec-oggetto" class="input w-full" bind:value={user.pec.oggetto} />
    </div>

    <div class="grid gap-2">
      <label class="label-text" for="pec-corpo">Testo della richiesta</label>
      <textarea id="pec-corpo" class="textarea w-full" rows="14" bind:value={user.pec.corpo}></textarea>
    </div>
  </div>

  <div class="mt-4 flex flex-wrap gap-3">
    <button type="button" class="btn btn-primary gap-2" onclick={copyPec}>
      <ClipboardCopy size={18} aria-hidden="true" />
      Copia testo PEC
    </button>
    {#if user.profile.centroEmail}
      <a class="btn btn-outline gap-2" href={mailtoHref}>
        <Send size={18} aria-hidden="true" />
        Apri bozza email
      </a>
    {/if}
    <button type="button" class="btn btn-outline" onclick={regenerateBody}>
      Aggiorna testo con i miei dati
    </button>
  </div>

  <p class="mt-3 min-h-6 text-sm font-bold" role="status" aria-live="polite">{status}</p>
  <p class="muted text-sm">
    NewPath non invia nulla al posto tuo: copia il testo e allegati nel tuo client di posta
    o nella PEC. Salvataggio automatico attivo.
  </p>
</section>
