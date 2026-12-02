# Regole del progetto

Rispondi sempre in italiano. Davide è principiante: spiega in modo semplice cosa hai cambiato.

## Struttura
- `spese/` = app **Resto** (spese, abbonamenti, rate, carte, risparmi; assistente **Spiccio**).
  NON rinominare la cartella: il link è già salvato sugli iPhone di altre persone.
- `gymfire/` = app **GymFire** (palestra, sfide, note esercizi, contacalorie).
- HTML, CSS e JS restano in file separati: `index.html`, `css/`, `js/`, `img/`.
- `spese/lib/` contiene librerie esterne: non modificarle.
- Sito pubblicato con GitHub Pages dal ramo `main` del repo `Dadde007/app`.

## Regole fisse
- **Resto: a ogni modifica aggiorna SEMPRE anche il tutorial** (`spese/js/tour.js`), sia quello
  che si avvia a richiesta sia quello proposto all'apertura dell'app.
- Ogni volta che cambi un file dell'app aumenta il numero della cache in `sw.js`
  (es. `resto-v23` → `resto-v24`). Se aggiungi un file, aggiungilo anche alla lista `FILES`.
- I dati restano solo sul telefono (localStorage). Mai server, account o invio di dati altrove.
- Le app devono restare facili anche per chi è poco pratico di tecnologia.
- Grafica curata con effetti. Resto usa i toni verde, bianco, rosso e nero.
- Non fare `git push` senza che Davide lo chieda.
