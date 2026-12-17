# 🍕 Le mie pizze

Archivio delle pizze che faccio e delle cene in cui le servo.

**Pizze**: nome, base rossa/bianca, stagione, ingredienti, note, foto, voto, preferite e quante volte l'ho fatta. Ricerca anche nelle note, filtro per ingredienti e per stagione.

**Cene**: data, chi c'era, pizze servite, altro servito e note. Quando prepari una cena nuova e scegli chi viene, l'app:
- segna ⚠️ le pizze che qualcuno di loro ha già mangiato (con chi e quanto tempo fa);
- propone per prime quelle nuove per tutti, di stagione, preferite e col voto più alto;
- chiede conferma se salvi una cena con pizze già mangiate.
Le cene contano anche come "volte fatta" nella scheda di ogni pizza, che mostra in quali cene è stata servita.

**Impasti**: tipologia (napoletana, contemporanea, teglia, pala, focaccia), farina (marca e W, anche miscele di più farine con la W media), idratazione, lievito (tipo e %), sale %, olio %, procedimento e note. Il **calcolatore** chiede numero di panetti e peso del panetto e calcola farina (divisa tra le farine della miscela), acqua, sale, lievito (con l'equivalente secco/fresco) e olio; c'è l'opzione +3% per l'impasto che resta nella ciotola. Le percentuali sono sul peso della farina: il peso dei panetti è farina + acqua (+ olio), quindi farina = peso totale ÷ (1 + idratazione + olio); sale e lievito si calcolano poi sulla farina.

**💾 Backup**: crea un file con pizze, foto, cene e impasti. Su un altro telefono: *Carica un backup* (nessun doppione).
I dati restano sul telefono (IndexedDB) e l'app funziona offline.
Dopo una modifica ai file, cambia `pizza-app-v13` in `sw.js` (es. `v7`).
