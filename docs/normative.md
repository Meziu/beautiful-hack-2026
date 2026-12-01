Per integrare le tutele economiche e previdenziali nel motore di calcolo della piattaforma, la base di conoscenza normativa va strutturata come un **sistema di regole deterministiche (`IF-THEN`)** alimentato da cinque variabili di input raccolte dall'utente o estratte dai referti: **Patologia**, **Tipo di percorso terapeutico**, **CAP/Regione di residenza**, **Regione dell'ospedale selezionato** e **Fascia ISEE / Stato lavorativo**.

| Dominio Normativo | Fonte Giuridica | Variabili di Innesco | Output per il Paziente |
| --- | --- | --- | --- |
| **1. Esenzioni Ticket** | DPCM 12 gennaio 2017 (LEA), D.M. 329/1999 | Patologia (oncologica, rara o cronica) | Codice esenzione (es. `048` o `R...`), iter attivazione ASL, esami coperti. |
| **2. Invalidità e Legge 104** | L. 104/1992, L. 80/2006 (art. 6), L. 18/1980, D.Lgs. 62/2024 | Patologia grave/oncologica + Stato lavorativo + Caregiver | Alert *Fast-Track 15 giorni*, permessi retribuiti, accompagnamento, checklist INPS. |
| **3. Rimborsi Trial Clinici** | Linee Guida CCNCE, Reg. (UE) 536/2014, D.Lgs. 52/2019 | Percorso = `Studio Clinico` + Sponsor = `Profit` + Distanza > soglia | Diritto al rimborso viaggi/alloggio (paziente + accompagnatore), modulo rendicontazione. |
| **4. Mobilità Fuori Regione** | Leggi Regionali assistenza indiretta/viaggi + TUIR art. 15 | `Regione_Residenza ≠ Regione_Ospedale` + ISEE | Contributi ASL pre-partenza (se previsti dalla Regione), detrazioni IRPEF, alloggi solidali. |

---

### Modulo 1: Regole per Esenzioni Ticket

Il motore mappa la diagnosi estratta dal referto (o selezionata dall'utente) ai codici ministeriali nazionali, distinguendo tre casistiche:

* **Patologie Oncologiche (`Codice 048`):**
* *Regola:* Se `categoria_patologia == "oncologica"`, il paziente ha diritto all'esenzione totale dal ticket per tutte le prestazioni diagnostiche, terapeutiche e di follow-up correlate alla neoplasia, inclusi gli esami ematochimici e strumentali preparatori (se prescritti su ricetta del SSN).
* *Output operativo:* Istruzione per farsi rilasciare il certificato dallo specialista ospedaliero o dal medico di medicina generale (MMG) e registrarlo presso lo sportello ASL o il fascicolo sanitario regionale.


* **Malattie Rare (`Codici R001 – RNG`):**
* *Regola:* Se `patologia IN elenco_allegato_7_LEA`, si attiva l'esenzione specifica. A differenza dello `048`, questa esenzione copre **anche gli esami genetici e molecolari finalizzati alla diagnosi**, purché eseguiti presso un Presidio accreditato della Rete Nazionale Malattie Rare.


* **Invalidità Civile Riconosciuta (`Codici C01 – C06`):**
* *Regola:* Regola secondaria che estende l'esenzione a *tutte* le prestazioni specialistiche (anche non legate alla patologia principale) se l'invalidità civile riconosciuta è pari o superiore al **67%** (`C03`) o al **100%** (`C01`/`C02`).



---

### Modulo 2: Invalidità Civile, Legge 104/1992 e Tutele Lavorative

Questo modulo traduce lo stato clinico in diritti economici e lavorativi, evidenziando le corsie preferenziali previste dalla legge italiana:

* **Regola "Fast-Track Oncologico" (Legge 80/2006, art. 6):**
* *Condizione:* `categoria_patologia == "oncologica"`.
* *Azione:* Il motore attiva un banner prioritario che informa il paziente che la visita medico-legale INPS deve essere fissata **entro 15 giorni** dalla presentazione della domanda. Inoltre, i benefici lavorativi della Legge 104 decorrono **immediatamente** dalla presentazione della domanda tramite certificato provvisorio rilasciato dallo specialista oncologo (D.L. 90/2014), senza dover attendere il verbale definitivo.


* **Mappatura delle Tutele Attivabili:**
* **Legge 104/1992 – Art. 3, comma 3 (Connotazione di gravità):**
* *Per il paziente lavoratore:* 3 giorni di permesso retribuito al mese (o 2 ore al giorno) e diritto di priorità nell'accesso al lavoro agile (*smart working*).
* *Per il familiare Caregiver lavoratore:* 3 giorni di permesso retribuito al mese + diritto al **Congedo Straordinario Retribuito fino a 2 anni** nell'arco della vita lavorativa (D.Lgs. 151/2001) per coniuge, parte dell'unione civile o parente convivente.


* **Indennità di Accompagnamento (Legge 18/1980):**
* *Condizione:* Incapacità di deambulare senza aiuto o necessità di assistenza continua durante cicli di terapie sperimentali/chemioterapiche fortemente debilitanti.
* *Nota chiave per il motore:* **Non è soggetta ad alcun limite di reddito** ed è compatibile con l'attività lavorativa, purché sussista il requisito sanitario.


* **Assegno Ordinario di Invalidità / Pensione di Inabilità:**
* *Condizione:* Invalidità ≥ 74% (assegno mensile) o 100% (pensione di inabilità), subordinati al rispetto delle soglie di reddito personale aggiornate annualmente dall'INPS.




* **Nota procedurale (Riforma Disabilità – D.Lgs. 62/2024):**
* Il motore avvisa l'utente che l'iter si avvia sempre dal **Certificato Medico Introduttivo telematico** compilato dal medico certificatore (MMG o specialista ospedaliero), senza necessità di allegare separatamente domanda amministrativa nelle province in cui è attiva la procedura unificata INPS.



---

### Modulo 3: Rimborsi nei Trial Clinici (Linee Guida CCNCE)

Basato sulle *Linee di indirizzo del Centro di Coordinamento Nazionale dei Comitati Etici (CCNCE)* su indennità e rimborso spese per i partecipanti alle sperimentazioni cliniche:

* **Condizioni di eleggibilità:**
1. `percorso_scelto == "studio_clinico"`
2. `tipo_promotore == "profit"` (azienda farmaceutica sponsor; negli studi *no-profit* accademici i rimborsi sono rari e vanno verificati caso per caso nel consenso informato)
3. `distanza_km > 30` (o spostamento intercomunale/interregionale) oppure `necessita_accompagnatore == true`


* **Regole di rimborso generate dalla piattaforma:**
* **Voci coperte:** Biglietti di trasporto pubblico (treno 2ª classe/standard, aereo classe economica, traghetto), pedaggi autostradali, rimborso chilometrico secondo tabelle ACI (se autorizzato dal protocollo), vitto e pernottamento alberghiero per visite di screening o somministrazioni su più giorni.
* **Regola Accompagnatore:** Se l'utente dichiara difficoltà motorie, patologia oncologica avanzata o tossicità da trattamento, il motore include automaticamente nel calcolo e nella richiesta di rimborso le spese di viaggio e alloggio per **1 accompagnatore**.
* **Regime fiscale:** Il motore specifica che il rimborso delle spese documentate ha natura risarcitoria e **non costituisce reddito imponibile** IRPEF (non riduce quindi il diritto a pensioni o assegni di invalidità).
* **Vincolo operativo:** Le spese vengono rimborsate **a piè di lista** solo dietro presentazione di giustificativi nominativi (fatture, ricevute, biglietti). L'app attiva quindi un promemoria per fotografare ogni ricevuta dal primo giorno di screening.



---

### Modulo 4: Contributi Regionali per Cure Fuori Regione

Quando `Regione_Residenza ≠ Regione_Ospedale_Hub`, le prestazioni sanitarie ospedaliere sono sempre coperte dal SSN tramite compensazione interregionale, ma i **costi logistici (viaggio e alloggio)** seguono regole regionali molto diverse:

| Cluster Regionale | Regioni Coinvolte | Regola del Motore di Calcolo | Vincolo Critico da Segnalare |
| --- | --- | --- | --- |
| **Cluster A: Regioni con rimborso diretto viaggi/soggiorno** | Sicilia (L.R. 20/1990), Sardegna (L.R. 26/1991), Calabria (L.R. 11/1989), Puglia, Basilicata, Campania, Molise | Calcola il diritto al contributo per spese di viaggio (paziente + accompagnatore) e diaria/rimborso soggiorno, modulato in base alle **fasce ISEE** regionali. | **Obbligo di autorizzazione preventiva:** La domanda (con certificazione dello specialista che attesta l'impossibilità di cura in Regione) va inviata alla propria ASL/ASP **prima della partenza**. |
| **Cluster B: Regioni con rimborsi limitati a casi specifici** | Lazio, Abruzzo, Marche, Umbria, Liguria, Friuli-Venezia Giulia | Verifica se la patologia rientra nelle deroghe specifiche (es. trapianti d'organo, malattie rare ad altissima complessità, pazienti pediatrici). | Per le patologie ordinarie non coperte da fondi regionali, il motore attiva automaticamente il piano alternativo (Cluster C). |
| **Cluster C: Regioni senza rimborso logistico ordinario** | Lombardia, Veneto, Emilia-Romagna, Piemonte, Toscana, Trentino-Alto Adige, Valle d'Aosta | Disattiva la richiesta rimborso ASL e mostra due strumenti immediati: **1)** Detrazione IRPEF del 19% sulle spese sanitarie/trasporto in dichiarazione dei redditi; **2)** Mappa delle **Case Alloggio gratuite** (AIL, LILT, associazioni) vicine all'ospedale. | Segnala che, se il paziente entra in un trial sponsorizzato, il rimborso va chiesto direttamente allo **sponsor tramite il centro sperimentatore** (Modulo 3). |


