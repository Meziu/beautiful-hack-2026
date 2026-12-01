# Dataset AIFA e fonti pubbliche: farmaci e sperimentazioni cliniche per ospedale

*Raccolta di link e note per l’hackathon, aggiornata al 1 dicembre 2026. I link provengono dalle pagine Open Data AIFA, lette direttamente sulle pagine; i CSV non sono stati scaricati né aperti, quindi colonne e chiavi di incrocio vanno verificate sui file.*

## 1. Dataset base: strutture e centri

- **Strutture abilitate a prescrivere i farmaci a monitoraggio (registri AIFA)**, per regione, aggiornato al 27/11/2026: [Strutture\_registri\_regioni\_2026-11-27.csv](https://www.aifa.gov.it/documents/20142/1826055/Strutture_registri_regioni_2026-11-27.csv)
- **Registri e piani terapeutici attivi** (19/11/2026): [Elenco\_Registri\_PT\_attivi\_19.11.2026.csv](https://www.aifa.gov.it/documents/20142/3258518/Elenco_Registri_PT_attivi_19.11.2026.csv), e [chiusi (02/11/2026)](https://www.aifa.gov.it/documents/20142/3258518/Elenco_Registri_PT_chiusi_02.11.2026.csv). Entrambi sono sulla pagina [Liste dei farmaci](https://www.aifa.gov.it/liste-dei-farmaci).
- **Mappa EMA dei centri di sperimentazione**, con ricerca per area e condizione e recapiti del ricercatore principale: [trialmap.ema.europa.eu](https://trialmap.ema.europa.eu/?language=it). Vedi anche la [pagina AIFA](https://www.aifa.gov.it/mappa-dei-centri-di-sperimentazione-clinica).
- **Anagrafe nazionale di ospedali e farmacie** (Ministero della Salute): non verificata. Il sito del Ministero ha bloccato l’accesso, e le copie trovate sono vecchie mirror regionali del 2019. Il portale da controllare a mano è `dati.salute.gov.it` (sezioni “Farmacie” e “Strutture di ricovero”, i codici HSP11/STS11 che AIFA stessa usa per le anagrafiche).

## 2. Ricerca clinica negli ospedali (OsSC)

Tutti i file sono su [aifa.gov.it/sperimentazioni-cliniche](https://www.aifa.gov.it/web/guest/sperimentazioni-cliniche):

- [In corso (on-going)](https://drive.aifa.gov.it/farmaci/sc_approvate.zip)
- [Concluse](https://drive.aifa.gov.it/farmaci/sc_concluse.zip)
- [Non approvate o ritirate](https://drive.aifa.gov.it/farmaci/sc_non_approvate.zip)
- [Glossario dei campi](https://drive.aifa.gov.it/farmaci/glossario_etichette.csv)

Avvertenze su questi file:

- Coprono gli studi presenti in OsSC dal secondo semestre 2018; le fasi 1 solo su adulti non vengono pubblicate.
- Un’approvazione positiva non significa che l’arruolamento sia attivo in quel momento sul territorio. Per un paziente è il limite più importante.
- I dati si aggiornano il primo venerdì del mese e vengono pubblicati il 25.
- Per filtrare per ospedale si usa la colonna CENTRO\_PARTECIPANTE. Non è noto se il file contenga anche un codice struttura. Se non c’è, l’incrocio con le anagrafi richiede un abbinamento per nome e una geocodifica.

Per gli studi più recenti, avviati con il nuovo regolamento europeo, la fonte è CTIS (mappa EMA sopra) più l’[API di ClinicalTrials.gov](https://clinicaltrials.gov/api/v2/studies).

## 3. Distribuzione legale dei farmaci

### Anagrafica e liste (CSV AIFA, dalla pagina [Liste dei farmaci](https://www.aifa.gov.it/liste-dei-farmaci))

- Anagrafica farmaci autorizzati, aggiornata ogni giorno: [confezioni\_fornitura.csv](https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv), [PA\_confezioni.csv](https://drive.aifa.gov.it/farmaci/PA_confezioni.csv), [atc.csv](https://drive.aifa.gov.it/farmaci/atc.csv)
- Classe A (SSN) e classe H (ospedaliera): [A per principio attivo](https://www.aifa.gov.it/documents/20142/3815901/Classe-A_per_principio-attivo_31-07-2026.csv), [A per nome commerciale](https://www.aifa.gov.it/documents/20142/3815901/Classe-A_per_nome-commerciale_31-07-2026.csv), [H per principio attivo](https://www.aifa.gov.it/documents/20142/3815901/Classe-H_per_principio-attivo_31-07-2026.csv), [H per nome commerciale](https://www.aifa.gov.it/documents/20142/3815901/Classe-H_per_nome-commerciale_31-07-2026.csv)
- Farmaci carenti (27/11/2026): [elenco\_medicinali\_carenti.csv](https://www.aifa.gov.it/documents/20142/847339/elenco_medicinali_carenti.csv)
- Legge 648/96, uso speciale (25/11/2026): [elenco-farmaci-MR-l648](https://www.aifa.gov.it/documents/20142/4308001/elenco-farmaci-MR-l648_25.11.2026.csv) e la lista per [malattie rare](https://www.aifa.gov.it/documents/20142/4308001/lista-farmaci-malattie-rare_25.11.2026.csv)
- Uso compassionevole (05/11/2026): [programmi\_uso\_compassionevole](https://www.aifa.gov.it/documents/20142/4235401/programmi_uso_compassionevole_05.11.2026.csv)
- Farmaci orfani (anno 2025): [Lista-farmaci-orfani-2025.csv](https://www.aifa.gov.it/documents/20142/842593/Lista-farmaci-orfani-2025.csv)

### Spesa e consumi

Dati per ATC IV livello, dal 2016 al 2025, per farmaceutica convenzionata e acquisti diretti, dalla [pagina dedicata](https://www.aifa.gov.it/web/guest/spesa-e-consumo-relativi-al-flusso-della-farmaceutica-convenzionata-e-degli-acquisti-diretti): [anno 2024](https://www.aifa.gov.it/documents/20142/847578/dati2024_04.12.2025.csv) e [anno 2025 (zip)](https://www.aifa.gov.it/documents/20142/847578/dati_2025_260514.zip).

La pagina non dice se i dati arrivano a livello regionale, quindi va controllata l’intestazione del file. Il link al “Manuale operativo” sulla pagina punta a un PDF che sembra una cover letter, quindi probabilmente è sbagliato.

### Officine di produzione (CSV)

[Medicinali (30/06/2026)](https://www.aifa.gov.it/documents/20142/847386/officine_autorizzate_medicinali_30.06.2026.csv), [gas medicali (30/06/2026)](https://www.aifa.gov.it/documents/20142/847386/officine_autorizzate_gas_medicali_30.06.2026.csv), [materie prime attive (30/06/2025)](https://www.aifa.gov.it/documents/20142/847386/OFFICINE_API_GIUGNO_2025.csv).

## 4. Distribuzione illegale: non c’è un dataset aperto

- La banca dati AIFA sui furti di medicinali è interna e non accessibile; solo gli utenti accreditati ricevono un report mensile.
- Non sono stati trovati dataset aperti su farmacie online illegali o farmaci contraffatti. Ci sono solo notizie e comunicati AIFA, nella pagina [Contrasto al crimine farmaceutico](https://www.aifa.gov.it/contrasto-al-crimine-farmaceutico). Sono utili per il pitch, ad esempio quello sui [prodotti per il diabete da canali non autorizzati](https://www.aifa.gov.it/-/trattamenti-estetici-e-per-il-diabete-in-aumento-acquisti-canali-illegali) e quello sul [60% di annunci illeciti non riconosciuti](https://www.aifa.gov.it/-/farmaci-contraffatti-sei-annunci-online-illeciti-su-dieci-non-vengono-riconosciuti).
- Per il lato “sicuro” dell’app serve la lista ufficiale delle farmacie online autorizzate, sulla [pagina del Ministero](https://www.salute.gov.it/new/it/tema/farmacie/autorizzazione-alla-vendita-line/). Non è stato possibile aprirla. Esiste una copia regionale (Puglia) su [dati.puglia.it](https://dati.puglia.it/ckan/dataset/farmacie-autorizzate-alla-vendita-online-di-medicinali-sop-otc-per-uso-umano/resource/ef7f6edb-c278-45a7-b524-7daafcaf0515), ma non se ne conosce l’aggiornamento e va confrontata con la fonte ministeriale prima dell’uso.

## 5. Come incrociare i dati

Il filo più concreto è: **struttura (registri AIFA) ↔ centro partecipante (OsSC) ↔ sede studio (ClinicalTrials.gov/CTIS) ↔ farmacia ospedaliera (anagrafe Ministero)**.

Mancano però un identificativo comune e le coordinate, quindi il primo passo è aprire i CSV e vedere cosa hanno in comune. Un possibile passo successivo è uno script che scarichi i file, ne stampi le intestazioni e provi un primo abbinamento per nome tra strutture e centri partecipanti.




## DATI scarto tra l'approvazione europea e lo stato italiano

https://www.ema.europa.eu/en/medicines/download-medicine-data
Presente un CSV dove è presente tra le varie cose data inizio ricerca e ultimo update 

