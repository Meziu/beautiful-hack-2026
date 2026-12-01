L'approccio visivo ideale per questo progetto è il **"Calm Clinical Design"**: un'interfaccia ispirata ai migliori servizi pubblici sanitari (come NHS UK e GOV.UK), costruita su una **singola colonna ariosa**, contrasti netti, zero animazioni decorative e pulsanti grandi. Ogni schermata elimina il rumore visivo per ridurre l'affaticamento cognitivo (*chemo brain*) e facilitare l'uso anche a chi ha ipovisione, daltonismo o tremori alle mani.

---

### 1. Barra Permanente di Accessibilità (Sempre visibile in alto)

In cima a ogni pagina — senza menu nascosti nelle impostazioni — risiede una barra di controllo immediato composta da quattro comandi grandi (`48x48 px` minimi):

| Controllo | Funzione visiva e tecnica | Beneficio per l'utente |
| --- | --- | --- |
| **Testo (`A` / `A+` / `A++`)** | Scala l'intero sito da `18px` base fino a `24px`, adattando automaticamente gli spazi senza tagliare i testi. | Lettura immediata senza occhiali da lettura o zoom manuali. |
| **Contrasto (`Standard` / `Alto`)** | Passa da uno sfondo **carta calda (`#F8FAFC`)** con testo antracite (`#0F172A`) al **nero puro su bianco** (rapporto > 14:1, standard WCAG AAA). | Elimina l'abbagliamento da schermo bianco per chi ha fotofobia o emicranie. |
| **Modalità Daltonismo** | Sostituisce le coppie rosso/verde con **Blu Reale (`#0B5ED7`)** e **Ambra Scuro (`#B45309`)**, affiancando sempre **icone e forme diverse** ai colori. | Distinzione sicura tra stati urgenti, scadenze e conferme per ogni tipo di daltonismo. |
| **Ascolta Pagina (TTS)** | Un pulsante *"Leggi ad alta voce"* che legge i contenuti chiave della schermata evidenziando riga per riga il testo letto. | Supporto diretto per ipovedenti e persone troppo stanche per leggere. |

---

### 2. Struttura di Navigazione (4 Sezioni Chiare, Zero Sottomenu)

La piattaforma usa una barra di navigazione fissa (in basso su smartphone, a sinistra su desktop) con **4 sole voci**, ognuna dotata di icona ad alto contrasto ed etichetta testuale esplicita:

1. **Oggi (Terapie & Insulina):** La giornata attuale con orari di assunzione, controllo scorte e note per la farmacia.
2. **Trova Cure (AIFA & Ospedali):** Ricerca semplificata di studi clinici e terapie innovative vicine a casa.
3. **Diritti & Rimborsi:** Riepilogo automatico di esenzioni ticket, Legge 104 e rimborsi viaggio.
4. **Invia PEC:** Modulo guidato per generare e inviare la richiesta formale all'ospedale.

---

### 3. Design delle 4 Schermate Principali

#### A. Schermata "Oggi": Insulina, Farmaci e Scadenze

Pensata per essere consultata in 5 secondi, senza grafici complessi:

* **Timeline verticale per fasce orarie** (*Mattina, Pranzo, Sera, Notte*): ogni farmaco o somministrazione di insulina è una scheda larga con **pulsante di conferma gigante (`56x56 px`)** *"Fatto"*.
* **Indicatore di scorta e rifornimento farmacia:** Accanto al farmaco appare una barra visiva semplice (es. *"Rimangono 4 giorni di terapia"*). Quando scende sotto una soglia, attiva un promemoria periodico per l'acquisto.
* **Box "Note d'acquisto e Scadenze":** Un riquadro chiaro sotto ogni farmaco con istruzioni pratiche (es. *"Serve ricetta piano terapeutico"*, *"Prenotare in farmacia 48h prima"*) e la data di scadenza della confezione aperta (fondamentale per le penne di insulina).
* **Notifiche a scomparsa non invasive (Toast Banner):** Quando arriva l'orario dell'insulina o di un controllo scorte, appare in alto un avviso largo con bordo spesso e segnale acustico gentile. **Scompare da solo dopo 10 secondi** (o con un tocco su *"Ho capito"*), senza mai bloccare lo schermo con finestre pop-up difficili da chiudere.

#### B. Schermata "Trova Cure": Schede Studio Essenziali

Incociando i database pubblici **AIFA** e **`data.gov.it`**, ogni risultato viene presentato come una **"Scheda Pulita" a 4 blocchi**, priva di gergo burocratico:

1. **Intestazione chiara:** Nome semplice della terapia + **Principio attivo sperimentato** + Distanza esatta (es. *"14 km da casa tua – Ospedale San Raffaele"*).
2. **Come funziona e tempi:** 3 punti elenco brevi (*Somministrazione*, *Durata prevista*, *Frequenza visite*).
3. **Requisiti richiesti al paziente:** Pillole visive ad alto contrasto (es. *"Richiesto test genetico"*, *"Nessuna precedente immunoterapia"*, *"Rimborso viaggi previsto"*).
4. **Due sole azioni grandi:** **`[Vedi Mappa e Contatti]`** e **`[Prepara PEC per questo Centro]`**.

#### C. Sezione Mappe: "Da Casa Tua alla Cura"

Per evitare mappe affollate di icone commerciali illeggibili, la mappa usa uno **stile cartografico semplificato** (strade principali ad alto contrasto e scritte grandi):

* Mostra contemporaneamente **3 soli punti chiave**: l'**indirizzo di abitazione** (punto di partenza), i **centri/ospedali** con studi attivi e le **farmacie più vicine** (per ritiro farmaci/insulina).
* Ogni segnaposto sulla mappa è replicato subito sotto in una **lista testuale accessibile** (compatibile con gli screen reader) con indirizzo completo, distanza in km, contatti telefonici diretti della segreteria e un pulsante unico **`[Avvia navigatore sul telefono]`**.

#### D. Schermate "Diritti & Rimborsi" e "Invia PEC"

* **Schede a risposta diretta:** In base a patologia e CAP inseriti, mostra solo 3 riquadri essenziali (*Esenzione Ticket spettante*, *Tutele Legge 104 / Invalidità*, *Rimborsi Viaggio CCNCE o Regionali*), evitando muri di testo legale.
* **PEC in 3 passaggi lineari:** L'utente controlla i propri dati precompilati, spunta gli allegati richiesti (*Documento*, *Tessera Sanitaria*, *Ultimo Referto*) e preme **`[Copia o Invia PEC]`**, con l'indirizzo ufficiale dell'ospedale (`IPA` / `data.gov.it`) già inserito.

---

### 4. Regole Visive e di Usabilità (Anti-Frizione)

* **Tipografia ad alta leggibilità:** Uso del font open-source **Atkinson Hyperlegible** (progettato dal Braille Institute per distinguere lettere simili come `I`, `l`, `1` o `O`, `0`) abbinato a interlinea ampia (`1.6`).
* **Spazio di sicurezza attorno ai pulsanti:** Almeno `12 px` di spazio vuoto tra un bottone e l'altro per impedire tocchi involontari a chi soffre di neuropatie periferiche o affaticamento motorio.
* **Salvataggio automatico continuo:** Nessun pulsante "Salva" obbligatorio nei moduli; ogni nota o orario inserito viene memorizzato istantaneamente.
* **Zero caroselli orizzontali:** Tutto il contenuto scorre esclusivamente dall'alto verso il basso, il gesto più naturale e prevedibile sia su smartphone sia con tastiera o lettori vocali.
