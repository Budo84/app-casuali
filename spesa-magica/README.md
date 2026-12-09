# 🛒 Spesa Magica

Scrivi o incolla la lista della spesa, una cosa per riga: diventa una lista di carte con **immagine + parola** che il bambino spunta toccandole.

## Come si usa
1. Incolla la lista (anche copiata dalle Note del telefono), una cosa per riga.
   Puoi scrivere le quantità così: `3 mele` oppure `yogurt x4`.
2. Tocca **✨ Crea la lista**.
3. Il bambino tocca la carta quando mette il prodotto nel carrello: ✅, suono, coriandoli. Il tasto 🔊 legge il nome ad alta voce.
4. Quando ha preso tutto: coppa 🏆 e festa.
5. Con la matita ✏️ torni al testo per cambiare la lista.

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
Le parole riconosciute sono in `data.js` (es. `'banan': '🍌'`, basta l'inizio della parola). Se una parola non è riconosciuta compare 🛒.
Dopo una modifica cambia il numero di versione in `sw.js` (`spesa-magica-v2` → `v3`).
