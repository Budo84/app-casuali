# ☁️ Collegare Spesa Smart a Google Drive

Una volta sola, circa 15 minuti, gratis. Serve un computer (dal telefono la console Google è scomoda).

Alla fine avrai:
- **menu, lista della spesa, allergie e ricette** uguali su tutti i telefoni di casa (file `spesa-smart-dati.json` sul tuo Drive);
- **volantini** caricati in una cartella Drive (PDF o foto), letti dal robot ogni 3 ore;
- niente più token GitHub salvato nel telefono.

L'app usa il permesso più ristretto di Drive: vede **solo** i file che crea lei o che scegli tu, non il resto del tuo Drive.

---

## Parte 1 – Progetto Google Cloud

1. Vai su <https://console.cloud.google.com> con il tuo account Google.
2. In alto, accanto al logo, apri il selettore dei progetti → **Nuovo progetto** → nome `Spesa Smart` → **Crea**. Assicurati che sia selezionato.
3. Menu ☰ → **API e servizi** → **Libreria**. Cerca e **abilita** queste due:
   - **Google Drive API**
   - **Google Picker API**

## Parte 2 – Schermata di accesso (Google Auth Platform)

1. Menu ☰ → **Google Auth Platform** (o *API e servizi → Schermata consenso OAuth*) → **Inizia**.
2. Nome app: `Spesa Smart`, email di assistenza: la tua → Avanti.
3. Pubblico: **Esterno** → Avanti. Email di contatto: la tua → Avanti → accetta → **Crea**.
4. Vai su **Pubblico** (Audience) → **Utenti di test** → **Add users**: aggiungi il tuo Gmail e quello di chi in famiglia userà l'app → Salva.
   (L'app resta "in test": va benissimo per uso familiare, fino a 100 persone.)

## Parte 3 – Le tre chiavi per `config.js`

1. **Client ID** – In Google Auth Platform → **Client** → **Crea client**
   - Tipo: **Applicazione web**, nome `Spesa Smart web`
   - **Origini JavaScript autorizzate** → Aggiungi URI: `https://budo84.github.io`
   - **Crea** e copia l'**ID client** (finisce con `.apps.googleusercontent.com`). Il "client secret" non serve.
2. **Chiave API** – Menu ☰ → **API e servizi** → **Credenziali** → **Crea credenziali** → **Chiave API**. Poi aprila e:
   - *Restrizioni applicazione*: **Siti web** → aggiungi `https://budo84.github.io/*`
   - *Restrizioni API*: **Limita chiave** → scegli **Google Picker API** → Salva. Copia la chiave (inizia con `AIza`).
3. **Numero di progetto** – Menu ☰ → **IAM e amministrazione** → **Impostazioni**: copia il **Numero progetto** (solo cifre).

Ora su GitHub apri `spesa/config.js` → matita ✏️ → incolla i tre valori tra gli apici → **Commit changes**:

```js
window.SPESA_CONFIG = {
  GOOGLE_CLIENT_ID: '123456789012-xxxx.apps.googleusercontent.com',
  GOOGLE_API_KEY: 'AIzaSy....',
  GOOGLE_APP_ID: '123456789012'
};
```

> Questi valori non sono password: funzionano solo dal tuo sito grazie alle restrizioni sopra. Le modifiche su Google possono metterci da 5 minuti a qualche ora per attivarsi.

## Parte 4 – Il robot dei volantini (service account)

1. Menu ☰ → **IAM e amministrazione** → **Account di servizio** → **Crea account di servizio**: nome `robot-volantini` → **Crea e continua** → salta i ruoli → **Fine**.
2. Copia il suo indirizzo email (tipo `robot-volantini@spesa-smart-123456.iam.gserviceaccount.com`).
3. Aprilo → scheda **Chiavi** → **Aggiungi chiave** → **Crea nuova chiave** → **JSON** → si scarica un file.
4. Su GitHub: repo `app-casuali` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - Nome `GOOGLE_SA_JSON`, valore: **tutto** il contenuto del file JSON appena scaricato (aprilo con un editor di testo e copia tutto).
   - Poi cancella il file JSON dal computer: è come una password del robot.

(Il secret `GEMINI_KEY` che hai già resta com'è.)

## Parte 5 – Primo collegamento dall'app

1. Apri Spesa Smart (se non vedi le novità ricarica la pagina due volte) → **⚙️ Opzioni** → **Crea lo spazio di famiglia**. Accedi con Google e consenti.
   Se compare "Google non ha verificato questa app": **Avanzate → Vai a Spesa Smart** (è la tua app in test).
2. Sul tuo Drive compare la cartella **Spesa Smart** con dentro `spesa-smart-dati.json` e la cartella **Volantini**.
3. **Condividi con la famiglia**: su Drive, cartella *Spesa Smart* → Condividi → aggiungi i loro Gmail come **Editor**.
4. **Condividi con il robot**: cartella *Volantini* → Condividi → incolla l'email del service account (Parte 4) come **Visualizzatore** (togli la spunta "invia notifica").
5. In app, in Opzioni, tocca **Copia** sotto "codice della cartella Volantini" e crea su GitHub un altro secret: nome `DRIVE_FOLDER_ID`, valore il codice copiato.

## Parte 6 – Gli altri telefoni

Ognuno apre l'app → **⚙️ Opzioni** → **Mi unisco a uno spazio già condiviso** → nel selettore di Google, scheda "Condivisi con me", seleziona **sia** il file `spesa-smart-dati.json` **sia** la cartella `Volantini` (la cartella serve solo per caricare volantini dal telefono) → **Seleziona**.

## Come si usano i volantini

- Dall'app: **🏷️ Offerte → Nuovo volantino**, scrivi il supermercato e scegli il PDF o le foto. Il volantino vecchio dello stesso supermercato viene tolto.
- Oppure dall'app Google Drive: metti il file nella cartella *Volantini* chiamandolo col nome del supermercato (`Lidl.pdf`, `Conad.pdf`; più foto: `Conad 1.jpg`, `Conad 2.jpg`) e cancella il vecchio.
- Il robot guarda la cartella ogni 3 ore e legge solo i file nuovi. **Se cancelli un volantino da Drive, le sue offerte spariscono**: così non restano prezzi scaduti.
- Le offerte **scadono da sole dopo 14 giorni** dalla lettura, anche se il file resta su Drive.
- Per farlo subito: GitHub → **Actions** → **Aggiorna Spesa Smart** → **Run workflow**.

## Volantini senza Drive

1. Chiama il PDF col nome del supermercato (`Conad.pdf`, `Lidl.pdf`).
2. Su GitHub: cartella `spesa/volantini` → *Add file → Upload files* → **Commit changes**. (Se la cartella non c'è più: sul computer crea una cartella chiamata `volantini` con dentro il PDF, poi nella pagina `spesa` di GitHub scegli *Add file → Upload files* e trascina l'intera cartella.)
3. Il robot parte da solo e in pochi minuti le offerte sono nell'app.

Le offerte si tolgono da sole: dopo **14 giorni**, quando **cancelli il PDF** o quando carichi un PDF nuovo con lo stesso nome.
Per svuotarle tutte subito: **Actions → Aggiorna Spesa Smart → Run workflow → spunta "Svuota TUTTE le offerte" → Run**.
L'app comunque non usa mai offerte più vecchie di 14 giorni, e toglie dalla lista della spesa i prezzi presi da offerte scadute.

## Pulizia consigliata

I vecchi PDF nella cartella `spesa/volantini` della repo non servono più (pesano oltre 30 MB): puoi cancellarli da GitHub. Anche il token GitHub che usavi nell'app non serve più: puoi revocarlo da GitHub → Settings → Developer settings → Personal access tokens.

## Se qualcosa non va

| Problema | Soluzione |
|---|---|
| `origin_mismatch` o `invalid_client` | Controlla l'origine `https://budo84.github.io` nel Client (senza `/` finale) e il Client ID in `config.js`. Attendi qualche minuto. |
| "Accesso bloccato: app non verificata" | Aggiungi quel Gmail agli **Utenti di test** (Parte 2, punto 4). |
| Il selettore di file non si apre | Controlla `GOOGLE_API_KEY` e `GOOGLE_APP_ID`, e che la Google Picker API sia abilitata. |
| L'etichetta in alto dice "Tocca per ricollegare Drive" | Normale dopo un po' di tempo: tocca e conferma con Google. |
| Il robot dice `Drive ha risposto 404` | La cartella *Volantini* non è condivisa con l'email del service account, oppure `DRIVE_FOLDER_ID` è sbagliato. |
