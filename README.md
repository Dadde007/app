# App di Davide

Le mie app personali per iPhone. Sono web app: si aprono da Safari e si salvano sulla schermata Home.
Il sito è pubblicato con GitHub Pages a partire da questo repository (`Dadde007/app`).

| App | Cartella | Cosa fa |
|-----|----------|---------|
| **Resto** | `spese/` | Spese, abbonamenti, rate, carte e risparmi, con l'assistente Spiccio |
| **GymFire** | `gymfire/` | Allenamenti, serie di giorni, sfide, note sugli esercizi, calorie |
| **Blobbi** | `blobbi/` | Mini home con 12 giochini antistress e suoni ASMR (barattolo, pluriball, sabbia, slime, vetro...) |

> La cartella di Resto si chiama ancora `spese/` di proposito: è il link che chi usa l'app
> ha già salvato sull'iPhone. Se la rinomini, quel link smette di funzionare.

## Struttura

```
Progetto/
├── README.md            ← questo file
├── CLAUDE.md            ← regole del progetto per Claude Code
├── Avvia Claude Code.bat← doppio clic: apre Claude Code in questa cartella (solo sul PC)
│
├── spese/               ← app RESTO
│   ├── index.html       ← pagina principale + schermata d'apertura
│   ├── manifest.json    ← nome e icona quando la salvi sull'iPhone
│   ├── sw.js            ← funzionamento offline e aggiornamenti
│   ├── css/style.css    ← tutta la grafica
│   ├── img/             ← logo, icona, scritta "Resto"
│   ├── js/
│   │   ├── base.js      ← dati, salvataggio, funzioni comuni
│   │   ├── spiccio.js   ← l'assistente Spiccio
│   │   ├── extra.js     ← impostazioni, profilo, schermate extra
│   │   ├── money.js     ← conti, carte, spese e risparmi
│   │   ├── photos.js    ← foto e scontrini
│   │   └── tour.js      ← tutorial e novità
│   └── lib/             ← librerie esterne (lettura PDF e testo dalle foto). Non modificare.
│
└── gymfire/             ← app GYMFIRE
    ├── index.html
    ├── manifest.json
    ├── sw.js
    ├── css/style.css
    ├── js/app.js
    └── img/             ← icone
```

## Come si lavora

1. Apri la cartella con VS Code oppure fai doppio clic su `Avvia Claude Code.bat`.
2. Chiedi a Claude cosa modificare.
3. Prova l'app sul PC: apri `spese/index.html` o `gymfire/index.html` con il browser.
4. Quando va bene, pubblica:
   ```
   git add -A
   git commit -m "Descrizione della modifica"
   git push
   ```
   Dopo 1-2 minuti l'aggiornamento arriva a tutti quelli che usano l'app.
