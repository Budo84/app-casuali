# 🛒 Spesa Magica

Scrivi o incolla la lista della spesa, una cosa per riga: diventa una lista di carte con **immagine + parola** che il bambino spunta toccandole.

## Come si usa
1. Incolla la lista (anche copiata dalle Note del telefono), una cosa per riga.
   Puoi scrivere le quantità così: `3 mele` oppure `yogurt x4`.
2. Tocca **✨ Crea la lista**.
3. Il bambino tocca la carta quando mette il prodotto nel carrello: ✅ e coriandoli.
4. I prodotti sono divisi per reparto (frutta e verdura, pane, frigo…) e quelli presi scendono in fondo, in "Nel carrello".
5. Quando spunta un prodotto si apre **Quanto costa?**: scrive il prezzo letto sullo scaffale (o tocca *Dopo*). Se ne prende più di uno scrive il prezzo di 1 e l'app mostra il calcolo (es. 4 × 0,65 € = 2,60 €). Il prezzo si può correggere toccandolo sulla carta.
   In basso c'è **Scopri il totale**: prima prova a fare il conto a mente, poi lo scopre e alla cassa lo confronta con lo scontrino.
6. Quando ha preso tutto: coppa 🏆 e festa.
7. Con la matita ✏️ torni al testo per cambiare la lista.

Funziona anche senza connessione e ricorda la lista.

## Pubblicarla su GitHub Pages
1. Crea un repository su GitHub (es. `spesa-magica`).
2. Carica tutti i file di questa cartella, compresa la cartella `icons`.
3. **Settings → Pages** → *Deploy from a branch* → `main`, cartella `/ (root)` → Save.
4. Dopo 1–2 minuti l'app è su `https://TUO-NOME.github.io/spesa-magica/`.

## Installarla sul telefono
- **Android (Chrome)**: menu ⋮ → **Installa app**.
- **iPhone (Safari)**: **Condividi** ⬆️ → **Aggiungi alla schermata Home**.

## Aggiungere immagini
Le parole riconosciute sono in `data.js` (es. `'banan': '🍌'`, basta l'inizio della parola). Se una parola non è riconosciuta compare 🛒 e il prodotto va in "Altro". I reparti sono in fondo a `data.js`.
Dopo una modifica cambia il numero di versione in `sw.js` (`spesa-magica-v5` → `v6`).
