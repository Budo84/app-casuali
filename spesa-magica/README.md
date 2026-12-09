# 🛒 Spesa Magica

La lista della spesa divertente per bambini (dai 6 anni). Il grande prepara la lista, il bambino spunta i prodotti al supermercato e intanto vince stelle e adesivi.

## Cosa fa
- **Area dei grandi** (si apre tenendo premuto il 🔒 per 1 secondo): scegli i prodotti per reparto toccando le figure (più tocchi = più pezzi), aggiungi prodotti tuoi con l'emoji che preferisci.
- **Modalità bambino**: carte grandi con immagini, nomi in STAMPATELLO, quantità mostrate con le figurine da contare.
  - 🔊 la voce legge il nome del prodotto (utile per chi sta imparando a leggere)
  - 🐻 l'orsetto dice cosa cercare dopo e fa i complimenti
  - 🛒 il carrello avanza verso il traguardo 🏁 a ogni prodotto preso
  - ✨ coriandoli, suoni, ⭐ una stella per ogni prodotto
  - 🏆 a fine spesa si vince un adesivo nuovo per l'album (24 animali da collezionare)
- I prodotti sono raggruppati per reparto, così si gira il supermercato in ordine.
- **↺ Togli spunte**: riusa la stessa lista la settimana dopo.
- Funziona **offline** e salva tutto sul telefono (niente account, niente dati inviati).

## Pubblicarla su GitHub Pages
1. Crea un nuovo repository su GitHub (es. `spesa-magica`), anche pubblico.
2. Carica **tutti i file di questa cartella** nella radice del repository (*Add file → Upload files*), inclusa la cartella `icons`.
3. Vai su **Settings → Pages**, in *Source* scegli **Deploy from a branch**, branch `main`, cartella `/ (root)`, e salva.
4. Dopo 1–2 minuti l'app è su `https://TUO-NOME.github.io/spesa-magica/`.

## Installarla sul telefono
- **Android (Chrome)**: apri il link → menu **⋮** → **Installa app**.
- **iPhone/iPad (Safari)**: apri il link → **Condividi** ⬆️ → **Aggiungi alla schermata Home**.

## Modifiche
- I prodotti, gli adesivi e le frasi di complimento sono in `data.js`.
- Dopo una modifica, cambia `spesa-magica-v1` in `sw.js` (es. `v2`), così i telefoni scaricano la nuova versione (si aggiorna alla seconda apertura).

Nota: su iPhone i suoni non si sentono se l'interruttore silenzioso è attivo.
