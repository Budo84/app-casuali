# 🏫 Gestione Orario Scolastico e Supplenze

Un'applicazione web *stand-alone* (funziona interamente nel browser senza bisogno di server o database esterni) progettata per gestire in modo avanzato l'orario scolastico, le cattedre, le compresenze e le supplenze di un intero Istituto Comprensivo (Infanzia, Primaria e Secondaria).

## 🚀 Come iniziare
Apri la pagina dal sito (cartella `orario-scuola`). Funziona anche senza connessione dopo la prima apertura e si può **installare** come app: in Chrome/Edge icona "Installa" nella barra degli indirizzi; su iPad/iPhone Safari → Condividi → *Aggiungi alla schermata Home*.
I dati inseriti vengono **salvati in automatico** nella memoria del browser (*localStorage*) del dispositivo che usi.

> ⚠️ **IMPORTANTE:** Poiché i dati risiedono nel browser, ricordati di utilizzare spesso la funzione **"Esporta Backup (.json)"** (nella scheda "Dati & Excel") per creare copie di sicurezza sul tuo PC!

---

## 🛠️ Guida alle Funzionalità (Schede)

L'applicazione è divisa in 6 comode schede (Tab) per seguire un flusso di lavoro logico:

### 1. Dati Base
È il punto di partenza per configurare l'istituto.
* **Materia / Attività:** Inserisci le materie di insegnamento o attività speciali (es. *Matematica, Sorveglianza Mensa, TSP*).
* **Classi:** Crea le classi specificando a quale ordine di scuola appartengono (Infanzia, Primaria, Secondaria).
* **Generatore Automatico:** Permette di creare in un solo clic la griglia oraria di un'intera settimana per un ordine di scuola (es. 8 ore da 60 minuti a partire dalle 08:00).
* **Editor Interattivo Fasce:** Permette di personalizzare le fasce orarie create, modificare gli orari al minuto, inserire le "Ricreazioni" o il "Pranzo" eliminando le lezioni da quegli specifici slot.
* **Struttura oraria salvata:** le fasce di ogni ordine (giorni, orari, ricreazioni, pranzo) si salvano da sole, anche se l'orario non è compilato, ed entrano nel backup JSON. Da qui puoi riapplicare la struttura di un ordine che non ha fasce (**Applica**), dimenticarla, **esportarla** in un file o **caricarla** da un file (anche da un backup: se l'ordine ha già lezioni, vengono spostate sulle nuove fasce nella stessa posizione).

### 2. Assegnazioni (Cattedre)
Qui definisci il corpo docenti e dove insegnano.
* **Crea Docente:** Inserisci nome, giorno libero e monte ore settimanale.
* **Assegna alle Classi:** Selezionando un docente dall'elenco (rigorosamente in ordine alfabetico), vedrai tutte le classi dell'istituto. Metti una spunta sulla classe desiderata e scegli la materia che il docente insegna in quella classe. *Premi "Salva Assegnazioni".*

### 3. Componi Orario
La "scacchiera" in cui si posizionano i docenti nel tabellone.
* Seleziona una classe: apparirà la griglia della settimana.
* Clicca sulla tendina di una cella per aggiungere un docente. L'app ti proporrà solo i docenti precedentemente assegnati a quella classe.
* **Compresenze illimitate:** Puoi inserire più di un docente nella stessa casella (es. Titolare + Sostegno).
* **Prevenzione Errori:** Se provi a inserire un docente nel suo giorno libero, o in un'ora in cui sta già insegnando in un'altra classe, l'app ti bloccherà avvisandoti dell'errore.

### 4. Assenze & Supplenze (Sistema Intelligente)
Il cuore dinamico dell'applicazione per le emergenze giornaliere.
* Scegli un docente assente e la **Data esatta** dell'assenza tramite il calendario.
* L'app ti mostrerà solo le ore in cui quel docente doveva insegnare.
* Per ogni ora scoperta, potrai assegnare un Sostituto. L'app **filtra automaticamente i docenti liberi** escludendo chi è già impegnato, chi ha il giorno libero o chi sta già facendo un'altra supplenza in quell'ora.

**⚙️ Regole di Supplenza Avanzate:**
L'app possiede un filtro intelligente attivabile tramite interruttori:
* **Regola Ristretta (Primaria/Secondaria):** Se attivata, l'app propone come supplenti SOLO i docenti che *già insegnano in quella specifica classe*.
* **Gestione Pomeriggi:** Puoi spuntare in quali giorni il pomeriggio è "Curricolare" (es. Martedì e Giovedì). In questi giorni la regola ristretta varrà anche dopo le 13:30. Nei pomeriggi "Extra" (es. Lunedì, Mercoledì, Venerdì), la regola ristretta si spegne automaticamente dopo le 13:30, permettendoti di usare come supplente qualsiasi docente del plesso.

### 5. Monitor & Stampa
La plancia di comando per visualizzare l'orario finito e fare modifiche "al volo".
* **Vista per Ordine:** Mostra tutto il tabellone di una scuola (es. tutta la Secondaria) affiancando le classi.
* **Vista per Classe o Docente:** Mostra l'orario specifico di una sezione o di un professore.
* **Visualizzazione per Data:** Mostra solo le lezioni e le supplenze attive per il giorno selezionato nel calendario.
* **Modifica al volo:** Cliccando su qualsiasi cella del tabellone, si aprirà una finestra per assegnare rapidamente una supplenza senza dover passare dalla scheda 4. Anche qui, l'elenco dei docenti sarà in ordine alfabetico e indicherà tra parentesi il plesso di appartenenza `[es. Primaria, Secondaria]`.
* **Stampa PDF:** Premi "Stampa questa vista" per ottenere una versione ottimizzata A4 Orizzontale, perfetta per il registro o la bacheca.

### 6. Dati & Excel
Strumenti essenziali per la sicurezza e l'esportazione dei dati, più il convertitore da immagine (vedi sotto).
* **Esporta/Importa Backup JSON:** Salva l'intero database sul tuo PC o ripristinalo. *(Usalo come salvataggio a fine giornata!)*
* **Caricare un backup con solo alcuni ordini** (es. solo la Primaria): scegli come caricarlo.
  * *Sostituisci i dati, mantenendo la struttura oraria* (consigliato): gli ordini che nel file mancano ritrovano le loro fasce, vuote.
  * *Aggiorna solo gli ordini presenti nel file*: gli altri ordini restano come sono, con classi, orario e supplenze; i docenti vengono collegati per nome.
  * *Sostituisci tutto* esattamente come nel file (la struttura degli altri ordini resta comunque salvata e si riapplica dalla scheda 1).
* **Reset:** l'app chiede se mantenere la struttura oraria.
* **Esporta in Excel:** Esporta tabelle `.xlsx` eleganti e leggibili dell'intero Tabellone, della singola classe o del singolo docente.
* **Importa da Excel:** Scarica il template, compilalo e caricalo per popolare l'app massivamente senza digitare a mano materie, classi e docenti.

### 📷 Da immagine o Excel a orario (nella scheda "Dati & Excel")
Trasforma il tabellone in dati dell'app, un ordine di scuola alla volta.
1. Scegli l'**ordine di scuola** e carica il file: **Excel** (.xlsx, .xls, .ods, .csv) oppure **foto, screenshot o PDF**.
2. Premi **Leggi il file**:
   * **Excel → letto direttamente, senza IA**, gratis e senza inviare nulla. Riconosce da solo le disposizioni più comuni: ore sulle righe e classi sulle colonne (con colonna del giorno, titoli "LUNEDÌ" sopra ogni blocco, oppure inizio/fine in due colonne); classi sulle righe e giorni+ore sulle colonne; **orario per docente** (nelle caselle le classi: si spunta l'opzione e l'app lo capovolge). Legge anche l'Excel "Tabellone per Ordine" esportato dall'app. Le materie tra parentesi, es. "ROSSI (Matematica)", vengono tolte. Se nel file ci sono solo i numeri delle ore, usa **🕒 Prendi gli orari mancanti dall'app** oppure scrivi gli orari di un giorno e **Copia gli orari** sugli altri.
   * **Immagine/PDF → letta con l'IA** scelta nelle impostazioni ⚙️:
     * **Claude** o **Gemini** con la tua chiave API (pochi centesimi a lettura; Gemini ha anche un piano gratuito, ma lì Google può usare i dati inviati).
     * **Ollama**, sul tuo computer: gratis e senza inviare nulla, più lento e con qualche errore in più. Nelle impostazioni c'è la guida "Come installare Ollama" (modello consigliato `qwen3-vl:8b-instruct`, Mac con almeno 16 GB; con 8 GB `qwen3-vl:4b-instruct`) e il pulsante **🔌 Verifica collegamento**. Ollama non legge i PDF: usa uno screenshot.
     * *Senza chiave:* "Copia le istruzioni", incollale in una chat (Claude, Gemini, ChatGPT) con la foto e incolla qui la risposta.
3. **Controlla la griglia** giorno per giorno: puoi correggere ogni casella, gli orari, aggiungere o togliere fasce e classi. Le caselle **rosse** hanno lo stesso docente in due classi nella stessa ora. Compresenze: nomi separati da `/`.
4. **Nomi dei docenti:** rinomina (cambia in tutta la griglia, e se scrivi un nome già esistente li unisce) o togli (es. "nuoto"). L'etichetta *nell'app* indica che verrà collegato al docente che hai già.
5. **Importa nell'app** (sostituisce solo l'ordine scelto, oppure crea un database nuovo) o **Scarica il JSON** da caricare con "Carica Backup JSON". Prima di importare l'app salva i dati attuali: con **↩️ Annulla l'ultima importazione** torni indietro.
* **💾 Salva la griglia** per riprenderla in seguito. Nella cartella `griglie/` ci sono le griglie di Primaria 2026-2027 e Secondaria trascritte in precedenza (si riaprono da "Non hai una chiave?" → "riapri una griglia salvata").

---

## 🆕 Novità (dicembre 2026)
* **Accavallamenti reali:** il controllo confronta gli orari veri, quindi blocca anche un docente in Primaria 8:00–9:00 e in Secondaria 8:00–8:55.
* **Supplenti più affidabili:** non vengono proposti i docenti già impegnati in un'altra supplenza, quelli soli nella loro classe o quelli assenti lo stesso giorno. Chi è in **compresenza** in un'altra classe compare nel gruppo giallo. Se nella classe c'è già un compresente, l'app lo segnala.
* **Spostamenti e scambi (scheda 4):** se per un'ora non c'è nessuno libero, o si vuole evitare un'ora in più, il pulsante **🔄 Spostamenti** propone di riorganizzare l'orario del giorno:
  * *anticipare o posticipare* l'ora di un collega della stessa classe (se in quell'altra ora c'è un compresente non serve nessuno, altrimenti entra un supplente);
  * *a catena*: un docente della classe lascia un'altra classe dove insegna da solo, e lì entra un collega libero.
  Ogni proposta mostra quante ore in più costa. Il pulsante **🧩 Copri tutto in automatico** sceglie per ogni ora scoperta la soluzione più conveniente (supplente diretto o spostamento), mostra il piano e lo applica solo dopo la tua conferma. Gli spostamenti valgono solo per quella data; con "Annulla spostamento" si annullano tutte le ore collegate.
* **Nessun docente in due classi insieme:** chi è in compresenza e ha già una supplenza in quell'ora non viene più proposto per una seconda classe.
* **Supplenze distribuite:** accanto a ogni nome c'è quante supplenze ha già fatto nel mese, e i nomi sono ordinati da chi ne ha fatte meno.
* **Excel per settimana:** gli export mostrano solo le supplenze della settimana scelta (oppure nessuna, togliendo la spunta).
* **Elenchi modificabili:** si possono eliminare materie e classi (scheda 1) e modificare o eliminare i docenti (scheda 2).
* **Monte ore:** la scheda 2 mostra le ore in orario rispetto al monte ore, e la composizione avvisa se lo si supera.
* **Riepilogo supplenze** con colonna per la firma.

## 💡 Tips & Tricks
* **Ordini di Scuola Sincronizzati:** Se un docente insegna sia alla Primaria che alla Secondaria, ti basta assegnargli classi di entrambi i livelli nella Tab 2. L'app confronta gli orari reali e impedisce accavallamenti tra i due plessi, anche con fasce di durata diversa.
* **Stampa Riepilogo Supplenze:** Nella Tab 4 (Assenze) c'è un comodo tasto per stampare o salvare in PDF un foglio giornaliero firmabile con l'elenco esatto delle supplenze del giorno (ora, classe, assente e sostituto).
* **Nomi automatici:** Quando esporti un PDF o un Excel, l'app assegna automaticamente un nome file intelligente (es. `Orario_Classe_1A_Sec.pdf` o `Supplenze_2026-05-11`).