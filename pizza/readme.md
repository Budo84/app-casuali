# 🍕 Le mie pizze

Archivio delle pizze che faccio e delle cene in cui le servo.

**Pizze**: nome, base rossa/bianca, stagione, ingredienti, note, foto, voto, preferite e quante volte l'ho fatta. Ricerca anche nelle note, filtro per ingredienti e per stagione.

**Cene**: data, chi c'era, pizze servite, altro servito e note. Quando prepari una cena nuova e scegli chi viene, l'app:
- segna ⚠️ le pizze che qualcuno di loro ha già mangiato (con chi e quanto tempo fa);
- propone per prime quelle nuove per tutti, di stagione, preferite e col voto più alto;
- chiede conferma se salvi una cena con pizze già mangiate.
Le cene contano anche come "volte fatta" nella scheda di ogni pizza, che mostra in quali cene è stata servita.

**💾 Backup**: crea un file con pizze, foto e cene. Su un altro telefono: *Carica un backup* (nessun doppione).
I dati restano sul telefono (IndexedDB) e l'app funziona offline.
Dopo una modifica ai file, cambia `pizza-app-v6` in `sw.js` (es. `v7`).
