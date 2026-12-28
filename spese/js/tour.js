/* ---------- ATTENZIONE: le novità dopo un aggiornamento ---------- */
// OGNI nuova versione dell'app: aggiungi qui in cima un elemento con v più alto (senza, la finestra «Resto si è aggiornato» non compare)
// e aggiorna anche il tutorial (TOUR_T qui sotto): vale sia per il tutorial scelto in ⚙️ sia per il giro proposto al primo avvio
const NEWS = [
  { v: 52, items: [
    ['🚚', 'Passa alla nuova RESTO', 'In <b>⚙️ → 💾 Backup</b> c\'è il nuovo riquadro <b>«🚚 Trasferisci nella nuova RESTO»</b>. Crea un file con saldi, spese, entrate, giroconti, spese fisse e rate da caricare nella nuova app (Impostazioni → Copia completa → Ripristina da una copia). Il backup normale resta com\'è. Le foto degli scontrini e gli obiettivi restano qui.'] ]},
  { v: 51, items: [
    ['💳', 'Apple Pay con un tocco', 'In cima al Riepilogo c\'è il riquadro <b>«💳 Hai pagato con Apple Pay?»</b>. Dopo aver pagato col telefono aprilo, tocca «Incolla» quando l\'iPhone te lo chiede e la spesa è già salvata (importo, negozio, carta e ora): niente più ＋ → Spesa veloce → Apple Pay → Salva. Se qualcosa non va tocca «✏️ Modifica» o «↩️ Annulla». Se tocchi due volte, lo stesso pagamento non lo salvo due volte. Non ti serve? Lo nascondi in ⚙️ → «🧭 Schermate e menu».'] ]},
  { v: 50, items: [
    ['🤖', 'Aggiorni il saldo? Le spese di oggi restano', 'Se oggi avevi già speso qualcosa (es. 100 € per un gioco) e poi aggiornavi il saldo in <b>Conto → 🔄 Aggiorna</b>, Spiccio dimenticava quelle spese e ti diceva che potevi ancora spendere come se oggi non avessi speso niente. Ora le conta sempre: «Oggi puoi spendere» resta giusto anche dopo l\'aggiornamento.'] ]},
  { v: 49, items: [
    ['🎆', 'Dal 27 dicembre stile «Anno nuovo»', 'Gli stili delle feste ora cambiano da soli: <b>l\'8 dicembre</b> metto «🎄 Natale» e <b>il 27 dicembre</b> «🎆 Anno nuovo» (anche se l\'app è aperta a mezzanotte). Te lo dico con un messaggio. Puoi sempre scegliere un altro stile in ⚙️ → «🎨 Aspetto»: lo cambio da solo una volta sola, poi resta quello che scegli tu. Gli stili delle feste ci sono solo dall\'8 dicembre al 6 gennaio; il 7 gennaio torna lo stile che avevi prima.'] ]},
  { v: 48, items: [
    ['🕒', 'L\'ora c\'è già', 'Quando apri <b>＋ → Spesa veloce</b>, nel campo «Ora» trovi già l\'ora di adesso (es. 17:42), così le spese non restano senza orario. Se hai pagato a un\'altra ora la cambi tu; se non la sai la cancelli e risulta «non specificato». Se cambi il giorno della spesa, l\'ora messa da sola sparisce. Scontrini e Apple Pay usano l\'ora che leggono loro.'] ]},
  { v: 47, items: [
    ['✅', 'Contanti: li paghi quando confermi tu', 'Una spesa in <b>💵 contanti</b> con «Pago più avanti» non toglie più i contanti da sola nel giorno scelto: resta in «In arrivo» (anche se il giorno è lontano) finché non tocchi ✓. Puoi pagarla anche prima. Quando tocchi ✓ scrivi <b>quanto hai pagato davvero</b> e, se hai vinto o ti hanno ridato dei soldi (es. alla tombola), quanti: li aggiungo ai contanti. Se non la paghi più tocca «Non la pago, eliminala».'] ]},
  { v: 46, items: [
    ['💵', 'Contanti: pago più avanti', 'Prima «🗓️ Addebito più avanti» c\'era solo con le carte: se sceglievi «💵 Contanti» spariva e i soldi venivano tolti subito. Ora c\'è anche con i contanti e si chiama <b>«Pago più avanti»</b>: segni la spesa oggi (es. la tombola), scegli il giorno in cui paghi e i contanti escono solo quel giorno. Fino ad allora la vedi in «In arrivo». Se poi non la paghi più, elimina la spesa.'] ]},
  { v: 45, items: [
    ['⛽', 'Totale della benzina corretto da solo', 'A volte sulla ricevuta del distributore leggevo male il totale (es. 85,00 invece di 35,00, perché il 3 sembrava un 8) e allora sbagliavo anche i litri. Ora, se prezzo al litro e litri li leggo bene, controllo il conto: se prezzo × litri fa un importo che c\'è sulla ricevuta, o che è uguale al totale tranne per una cifra che si confonde (3 e 8, 0 e 9…), uso quello giusto. Vale sia per la foto fatta dall\'app sia per quella scelta dalla galleria.'] ]},
  { v: 44, items: [
    ['💳', 'Con quale carta paghi', 'Nel Riepilogo, in «In arrivo», sotto ogni abbonamento, bolletta o rata ora c\'è scritta la carta con cui lo paghi (es. «💳 Hype ••1234», con le ultime 4 cifre se le hai segnate in Carte), oppure «💵 Contanti». Se c\'è «❔ carta non scelta», tocca la spesa e scegli la carta in «Carta». Lo vedi anche nella lista completa (tocca la <b>i</b>).'] ]},
  { v: 43, items: [
    ['🧾', 'Scontrini letti meglio', 'Se fotografi lo scontrino con la luce della sera (la carta diventa un po\' azzurra) adesso lo trovo tutto, non solo la parte sinistra: prima su uno scontrino Lidl avevo letto 1,19 € invece di 20,58 €. Se le scritte sono piccole ingrandisco la foto prima di leggerla, e capisco le casse che stampano lo zero barrato (Ø), che prima potevo scambiare per un 9 (29,58 invece di 20,58). Se un pezzo dell\'indirizzo non si legge bene, il luogo lo lascio vuoto invece di scrivere «Via Di Cas».'] ]},
  { v: 42, items: [
    ['🧹', 'Tolto «Ti restano questo mese»', 'Nel Riepilogo, nel riquadro «Entrate e uscite», non c\'è più la riga «Ti restano questo mese»: era solo Entrano − Escono del mese e si confondeva con i soldi sul conto e con la cifra di Spiccio. Quanto puoi spendere te lo dice Spiccio, i soldi che hai adesso li vedi in <b>Conto</b>.'] ]},
  { v: 41, items: [
    ['🔒', 'Giochi con la neve e l\'app resta ferma', 'Con lo stile <b>«🎄 Natale»</b>, se il dito parte dalla striscia di neve appena sopra la barra in basso, muovi solo la neve: la pagina non scorre, non rimbalza e non cambia scheda. Toccare i pulsanti e il tasto ＋ funziona come sempre. Nel resto dello schermo strisci tra le pagine e scorri come prima.'] ]},
  { v: 40, items: [
    ['❄️', 'La neve sopra la barra si muove', 'Con lo stile <b>«🎄 Natale»</b> anche la neve appoggiata sopra la barra in basso è vera: passaci sopra col dito e la spingi da una parte, dove passi resta pulito e più in là si fa una gobba. Se strisci veloce un po\' di neve vola via. I fiocchi che cadono si posano lì sopra. Non diventa mai troppo alta, così la barra si vede sempre bene, e se la lasci stare torna piano piano uniforme.'] ]},
  { v: 39, items: [
    ['👆', 'La neve si muove col dito', 'Con lo stile <b>«🎄 Natale»</b> striscia il dito sullo schermo: la neve viene trascinata e un po\' si alza da dove passi. Se la spingi verso i lati si attacca e si ammucchia, e scivolando giù fa un cumulo negli angoli sopra la barra. Striscia dal bordo verso il centro per portarla via. Se la lasci stare, dopo un po\' si scioglie.'],
    ['🔄', 'Aggiornamenti più sicuri', 'A volte, appena uscito un aggiornamento, il telefono teneva qualche pezzo vecchio dell\'app (per esempio niente neve con lo stile di Natale). Ora, quando sei connesso, controllo sempre di avere tutti i pezzi nuovi.'] ]},
  { v: 38, items: [
    ['🎄', 'Stili delle feste: Natale e Anno nuovo', 'In ⚙️ → «🎨 Aspetto», sotto gli altri stili, ci sono <b>«🎄 Natale»</b> (neve che cade, lucine e palline in alto, Spiccio e il tasto ＋ con il cappello di Babbo Natale, i campanelli quando salvi) e <b>«🎆 Anno nuovo»</b> (oro e viola, brillantini, fuochi d\'artificio, il cappellino da festa e il «pop» dello spumante). Sotto la data del Riepilogo vedi quanto manca a Natale o all\'anno nuovo.'],
    ['🗓️', 'Solo nelle feste', 'Li puoi scegliere solo <b>dall\'8 dicembre al 6 gennaio</b>. Il 7 gennaio torna da solo lo stile che avevi prima, e te lo dico. Se in ⚙️ → «🔊 Suoni ed effetti» spegni gli effetti, le decorazioni restano ferme e la neve non cade.'] ]},
  { v: 37, items: [
    ['⛽', 'Ricevute della benzina lette meglio', 'Quando fotografi la ricevuta del distributore ora trovo anche <b>litri</b> e <b>prezzo al litro</b>, non solo il totale: ritaglio lo scontrino anche se lo tieni in mano o c\'è il pavimento dietro, lo raddrizzo, rileggo a parte la colonna dei numeri e controllo che prezzo × litri faccia il totale. Riconosco anche i distributori IP, Shell, Repsol, Enilive e TotalEnergies.'],
    ['📥', 'La foto nella galleria', 'L\'iPhone non lascia alle app web mettere le foto in galleria da sole. Dopo la scansione tocca <b>«📥 Salva la foto nella galleria»</b> e scegli «Salva immagine». La foto della ricevuta ora resta anche dentro il rifornimento (📎), come per le altre spese.'] ]},
  { v: 36, items: [
    ['⚠️', 'Pagamenti che dovevi fare', 'Se una spesa automatica ti chiede «È giusto?» e rispondi «No» (perché la banca non l\'ha ancora scalata), non sparisce più: resta in «In arrivo» con la scritta rossa <b>«Dovevi pagarla oggi»</b>, poi «ieri», «l\'altro ieri» o la data. Lo stesso per le spese con la spunta dei giorni scorsi che non hai spuntato. Finché non la paghi Spiccio la tiene da parte, così non te la fa spendere.'],
    ['✓', 'Pagata o tolta', 'Quando la banca la scala tocca ✓: la tolgo dal conto con la data di oggi. Se non la pagherai più (per esempio l\'hai disdetta), tocca la riga e scegli «Non la pago, toglila»: sparisce e non la conto più. Hai qualche secondo per annullare.'] ]},
  { v: 35, items: [
    ['🔁', 'Abbonamento appena fatto: conta su oggi', 'Se aggiungi una spesa fissa oggi e il primo pagamento è oggi (per esempio un abbonamento appena fatto), quando la spunti come pagata (o scatta in automatico) Spiccio la conta come spesa di oggi: la vedi in «Oggi ne hai già spesi» e la cifra che puoi spendere oggi scende. Le spese fisse che avevi già (Netflix, rate, bollette…) restano come prima: sono già tolte dalla quota di tutti i giorni, così il giorno dell\'addebito non ti svuotano la cifra di oggi.'] ]},
  { v: 34, items: [
    ['🫴', 'Soldi ridati: contano su oggi', 'Quando spunti «Li ho ridati» (per esempio i soldi da ridare a un amico), oltre a toglierli dalla banca o dai contanti ora Spiccio li conta come spesa di oggi: li vedi in «Oggi ne hai già spesi» e la cifra che puoi spendere oggi scende. Finché non li ridai restano messi da parte (divisi sui giorni fino allo stipendio); quando li ridai quella parte torna libera nei giorni dopo.'] ]},
  { v: 33, items: [
    ['🗓️', 'Addebito più avanti: conta su oggi', 'Una spesa fatta oggi con «Addebito più avanti» (la banca la scala tra qualche giorno) ora conta subito in «Oggi ne hai già spesi», come le altre. Prima veniva divisa su tutti i giorni fino allo stipendio.'] ]},
  { v: 32, items: [
    ['🔔', 'In arrivo fino a fine mese', 'Nel Riepilogo, in «In arrivo», tocca la tendina sotto il titolo: oltre a «Prossimi 7 giorni» e «Prossimi 14 giorni» c\'è <b>«Fino a fine dicembre»</b> (il nome cambia col mese). Ti mostra quello che devi pagare e quello che ti arriva da oggi all\'ultimo giorno del mese, non i prossimi 30 giorni. Ho anche sistemato il titolo del riquadro, che prima andava a capo storto.'] ]},
  { v: 31, items: [
    ['✋', 'Sposta i pulsanti del menu ＋', 'Apri il menu del tasto <b>＋</b>, tieni premuto un pulsante (Spesa veloce, Calcolatrice, Chiedi a Spiccio…) finché si solleva e trascinalo più su o più giù. Ricordo l\'ordine. Puoi spostarli anche con le frecce in ⚙️ → «🧭 Schermate e menu» → «Menu del pulsante ＋», dove c\'è anche il tasto per rimettere l\'ordine di partenza.'] ]},
  { v: 30, items: [
    ['🎂', 'Compleanno, e a fine anno anche Capodanno', 'In ⚙️ la voce ora si chiama <b>«🎂 Compleanno»</b> e dentro c\'è solo la data del tuo compleanno. <b>Dal 29 dicembre al 4 gennaio</b> diventa «🎉 Compleanno e Capodanno» e compare il riquadro «📊 Il riepilogo del tuo anno»: dal 29 al 31 è bloccato, <b>dal 1° al 4 gennaio</b> lo apri quante volte vuoi. Dal 5 gennaio sparisce di nuovo fino al Capodanno dopo.'],
    ['📊', 'Un promemoria per il riepilogo', 'Tra il 29 e il 31 dicembre Spiccio ti manda un messaggio (una volta sola) che ti spiega quando e dove vedere il riepilogo del tuo anno, così non te lo scordi.'] ]},
  { v: 29, items: [
    ['🎂', 'Il riquadro del compleanno', 'In ⚙️ → «🎉 Compleanno e Capodanno» il riquadro dove scrivi la data ora si chiama <b>«🎂 Il tuo compleanno»</b>: lì segni solo quando sei nato. Gli auguri di buon anno a Capodanno arrivano da soli, senza segnare niente.'] ]},
  { v: 28, items: [
    ['📅', 'Quanto ho speso un giorno preciso o in un periodo', 'Nel menu ☰ di Spiccio, sotto «Quanto ho speso», ci sono oggi, ieri, l\'altro ieri e due voci nuove: <b>«📅 Un giorno preciso…»</b> e <b>«🗓️ Un periodo (dal… al…)»</b>. Scegli la data con il calendario e tocca «Vedi». Puoi anche scriverlo tu: <i>«quanto ho speso il 9 novembre 2026?»</i> oppure <i>«quanto ho speso dal 15 ottobre al 15 novembre?»</i>. Per un periodo ti dico anche quanti giorni sono e quanto hai speso in media al giorno.'] ]},
  { v: 27, items: [
    ['✕', 'La ✕ ti riporta indietro', 'Dentro una pagina delle impostazioni (es. «🔊 Suoni ed effetti») la ✕ in alto ti riporta al menu delle impostazioni invece di chiudere tutto. Anche le finestre aperte dalle impostazioni (es. «Importa dalla tua IA» o le novità) con la ✕ tornano lì. Dal menu principale la ✕ chiude.'],
    ['☰', 'Tutti i comandi di Spiccio in un menu', 'Nella chat di Spiccio tocca ☰ accanto alla casella: si apre un menu a tendina con tutte le domande rapide, divise per argomento (oggi, quanto ho speso, il mese, i miei soldi, comprare, risparmiare, abitudini, prestiti). Tocchi una domanda e Spiccio risponde. Le domande rapide sotto la chat restano come prima.'],
    ['🧾', 'Quanto ho speso oggi, ieri…', 'Chiedi a Spiccio <i>«quanto ho speso oggi?»</i>, <i>«…ieri?»</i>, <i>«…l\'altro ieri?»</i>, <i>«…lunedì?»</i>, <i>«…sabato scorso?»</i>, <i>«…il 3?»</i>, <i>«…3 giorni fa?»</i>, <i>«…negli ultimi 7 giorni?»</i>, <i>«…il weekend?»</i>, <i>«…a novembre?»</i>. Per un giorno solo ti mostra tutte le spese di quel giorno. Poi puoi continuare con <i>«e ieri?»</i> o <i>«e in benzina?»</i>.'] ]},
  { v: 26, items: [
    ['🔊', 'Suoni più affidabili', 'A volte i suoni delle sorprese non partivano finché non riavviavi l\'app: succedeva quando l\'iPhone metteva in pausa l\'audio (dopo una chiamata, tornando nell\'app…). Ora lo riattivo da solo al primo tocco.'],
    ['🤫', 'Solo nei giorni speciali', 'Le sorprese di compleanno e Capodanno non si possono più provare dalle impostazioni: arrivano solo nel giorno giusto. Gli auguri di buon anno arrivano a mezzanotte in punto del 1° gennaio, anche se hai l\'app aperta (se non la apri, te li faccio fino al 4).'],
    ['📊', 'Riepilogo dal 1° al 4 gennaio', 'Il riepilogo dell\'anno appena finito lo rivedi quante volte vuoi dal 1° al 4 gennaio: c\'è un riquadro in cima al Riepilogo e un tasto in ⚙️. Il 4 gennaio ti avviso che è l\'ultimo giorno; dal 5 non c\'è più.'],
    ['🔔', 'Suoni ed effetti per le cose importanti', 'Un piccolo suono e un\'animazione quando salvi una spesa, elimini, annulli, ricevi soldi, segni lo stipendio o un pagamento, metti da parte, raggiungi un obiettivo, scansioni uno scontrino o Spiccio ti risponde. In ⚙️ → «🔊 Suoni ed effetti» ci sono due interruttori separati: uno per i suoni, uno per gli effetti (coriandoli e animazioni).'],
    ['⚙️', 'Impostazioni più ordinate', 'Le impostazioni ora sono divise in categorie: Conti, Compleanno e Capodanno, Aspetto, Suoni ed effetti, Schermate e menu, Categorie, Importa dalla tua IA, Backup. Tocca una riga con › per aprirla e «‹ Impostazioni» per tornare indietro: niente più scorrere all\'infinito.'],
    ['✓', 'Salva anche in alto', 'Nelle finestre con il tasto «Salva» (spese, spese fisse, entrate, obiettivi, carte…) c\'è anche «✓ Salva» in alto, accanto alla ✕: non serve più scorrere fino in fondo.'] ]},
  { v: 25, items: [
    ['📊', 'Il riepilogo del tuo anno', 'A Capodanno, dopo gli auguri, Spiccio ti chiede se vuoi rivedere com\'è andato il tuo anno. Si apre una pagina alla volta, come le «storie» (tocca per andare avanti): entrate e uscite, mese per mese con il più caro e il più tranquillo, le categorie, i posti dove vai più spesso, le spese fisse, i tuoi obiettivi, qualche curiosità e un consiglio per l\'anno nuovo. Conta solo i mesi in cui hai segnato le spese.'],
    ['⚙️', 'Rivedilo quando vuoi', 'Dal 1° al 4 gennaio lo riapri quando ti va, dal Riepilogo o da ⚙️ → «📊 Il riepilogo del tuo anno». Con i numeri che salgono, la musichetta e i coriandoli alla fine.'] ]},
  { v: 24, items: [
    ['🎆', 'Auguri di buon anno', 'A Capodanno Spiccio ti fa gli auguri: conto alla rovescia, fuochi d\'artificio con i suoni, quello che hai fatto nell\'anno appena finito, una battuta e un consiglio sui soldi (ogni anno diversi). Se l\'1 gennaio non apri l\'app, te li fa nei giorni dopo.'],
    ['🎂', 'Compleanno con i suoni', 'La sorpresa del compleanno ora ha anche la canzoncina «Tanti auguri», le trombette e i botti dei coriandoli. In ⚙️ → «Compleanno e Capodanno» puoi spegnere i suoni (ora in ⚙️ → «🔊 Suoni ed effetti»).'] ]},
  { v: 23, items: [
    ['🤖', 'Cosa vuol dire «al giorno»', 'Nel riquadro di Spiccio ora è spiegato chiaro: la cifra <b>al giorno</b> è quanto puoi spendere ogni giorno per non andare in negativo fino al prossimo stipendio. Se la spendi tutta ogni giorno, il giorno dello stipendio arrivi a 0 € sul conto. Le spese fisse in arrivo sono già tolte, e se oggi hai già speso qualcosa te lo scrivo.'] ]},
  { v: 22, items: [
    ['⚡', 'Scegli a che ora scala', 'Nelle spese fisse il riquadro «⚡ Scala in automatico» è più chiaro e ora puoi scegliere <b>a che ora</b> la tolgo dal conto il giorno dell\'addebito (es. alle 7:00, quando la banca la scala davvero). Se non cambi niente resta alle 11:00.'] ]},
  { v: 21, items: [
    ['📷', 'Scanner più preciso', 'Quando scansioni uno scontrino o lo screenshot di un pagamento, ora capisco meglio il nome del negozio: riconosco le catene e le app (Conad, McDonald\'s, Amazon, Just Eat…), non scambio più gli articoli, la banca o le scritte dell\'app per il negozio, e se il nome non si legge lascio il campo vuoto invece di mettere parole a caso.'],
    ['🛵', 'Pagamenti online', 'Il Comando Rapido di Apple Pay copia il pagamento solo quando paghi in negozio, non online. Per Just Eat, Amazon e simili fai lo screenshot della conferma (o del movimento nel Wallet) e scansionalo con ＋ → «📷 Scansiona».'] ]},
  { v: 20, items: [
    ['🤖', 'Importa dalla tua IA', 'Si chiamava «Importa da ChatGPT», ma va bene con qualsiasi IA: ChatGPT, Claude, Gemini, DeepSeek… La trovi in ⚙️ → «🤖 Importa dalla tua IA». C\'è anche il tasto «❓ Come funziona e chi lo può usare»: ti spiega quando serve (l\'IA deve già sapere qualcosa dei tuoi soldi) e quando no.'] ]},
  { v: 19, items: [
    ['🗓️', 'Addebito più avanti', 'Hai comprato oggi ma la banca ti scala i soldi più avanti (per esempio con la carta di credito, il mese dopo)? Quando segni la spesa, sotto «Togli dal conto», accendi «🗓️ Addebito più avanti» e scegli il giorno in cui la banca scala i soldi. La spesa resta nel giorno in cui l\'hai fatta, ma dal conto la tolgo solo quel giorno. Fino ad allora la vedi in «In arrivo».'] ]},
  { v: 18, items: [
    ['🤖', 'Importa da ChatGPT', 'Hai già i tuoi conti su ChatGPT? Vai in ⚙️ → «🤖 Importa da ChatGPT»: copi il messaggio, lo mandi a ChatGPT e incolli qui la risposta (oppure scegli il file che ti dà). Saldo, entrate, spese fisse, rate, spese, obiettivi e soldi da ridare si compilano da soli. Prima di salvare vedi il riepilogo e scegli se metterli in un conto nuovo o in quello attuale, anche cancellando tutto e ripartendo da zero.'] ]},
  { v: 17, items: [
    ['🧠', 'Chiedi a un\'IA più forte', 'Apri Spiccio e tocca «🧠 Chiedi a un\'IA più forte». Scrivi la domanda (es. <i>sabato scarpe da 120 €, mi conviene?</i>): preparo un messaggio con la domanda e il riassunto dei tuoi soldi (conti, stipendio, spese fisse, rate, abitudini, obiettivi). Poi lo mandi con un tocco a ChatGPT, Claude o Gemini, oppure lo copi. La tua IA ti risponde come un consulente che conosce tutti i tuoi numeri.'] ]},
  { v: 16, items: [
    ['✅', 'Cosa hai già pagato, in «Perché così tanto?»', 'Nel Riepilogo tocca «🔍 Perché così tanto?»: in cima vedi quanto hai ✅ <b>già pagato</b> e quanto è ⏳ <b>ancora da pagare</b>, con una barra. Ogni spesa ha la sua etichetta: ✅ pagata, ⏳ da pagare, 🕑 oggi o ⚠️ in ritardo.'],
    ['📅', 'Fisse e rate pagate dentro il mese', 'In Spese apri la tendina del mese (es. 📅 Dicembre): in fondo c\'è un\'altra tendina, «✅ Fisse e rate pagate a dicembre», con solo quelle già uscite e il giorno.'],
    ['🔔', 'In arrivo: 7 o 14 giorni', 'Nel Riepilogo tocca «7 giorni ⌄» nel titolo di «In arrivo» e scegli se vedere i prossimi <b>7</b> o <b>14</b> giorni. Me lo ricordo per le prossime volte.'],
    ['📐', 'Titoli più ordinati', 'Quando il titolo di una tendina va a capo, la seconda riga resta allineata al testo e non va più sotto l\'emoji.'],
    ['🎓', 'Tutorial aggiornato', 'Ora spiega anche il mese diviso in tre, «Perché così tanto?», le fisse pagate dentro il mese, i pagamenti di ogni spesa fissa, il mese diverso dal solito, più rate insieme, «In arrivo» a 7 o 14 giorni e le domande sul mese a Spiccio. Lo trovi in ⚙️ → Tutorial guidato.'] ]},
  { v: 15, items: [
    ['📆', 'Il mese diviso in tre', 'Nel Riepilogo, sotto «Questo mese spendi», vedi: ✅ <b>già speso</b> dall\'1 a oggi, 🕑 <b>da pagare oggi</b> e ⏳ <b>ancora da pagare</b> fino a fine mese. Tocca una riga per la lista con i giorni.'],
    ['💳', 'Carte più chiare', 'Al posto di «Questo mese» c\'è il mese in tutto (es. «Dicembre in tutto»): spese fisse e acquisti con quella carta, divisi in ✅ già pagato e ⏳ ancora da pagare. Tocca la <b>i</b> per il dettaglio.'],
    ['✅', 'Le tracce dei pagamenti', 'In Spese, sotto la tendina del mese, c\'è «Fisse e rate pagate»: solo quelle già uscite, con il giorno. Apri una spesa fissa e in «📒 Pagamenti» vedi mese per mese quando è scesa dal conto e quanto.'],
    ['📅', 'Mese diverso: anche il giorno', 'In «📅 Un mese diverso dal solito» puoi scrivere anche il giorno in cui l\'hai pagata, solo per quel mese. E ora basta il tasto «Salva» in fondo: salvo anche quello (prima serviva «＋ Salva l\'importo di quel mese»).'],
    ['🤖', 'Spiccio e il mese', 'Chiedi <i>«quanto spendo questo mese?»</i> per tutto il mese, oppure <i>«quanto ho già speso?»</i> per quello che è uscito dall\'1 a oggi.'] ]},
  { v: 14, items: [
    ['💬', 'Spiccio si ricorda la chat', 'Quello che scrivi a Spiccio resta lì anche quando chiudi l\'app (solo sul telefono). Per ricominciare da capo tocca 🧹 in alto nella chat.'],
    ['🧠', 'Spiccio più sveglio', 'Capisce le domande di seguito: dopo <i>«posso spendere 97?»</i> scrivi <i>«e venerdì?»</i> o <i>«e 50?»</i>. Chiedigli <i>«quando posso comprare un MacBook da 900?»</i> e ti dice in quanti mesi o settimane. Capisce anche <i>1k</i>, <i>nn</i>, <i>xké</i>.'],
    ['📅', 'Un mese diverso dal solito', 'Questo mese un abbonamento ti è costato di più? Apri la spesa fissa → «📅 Un mese diverso dal solito», scrivi mese e importo: vale solo per quel mese, poi torna normale.'],
    ['💳', 'Più rate insieme', 'Apri una rata → «💳 Pagare più rate insieme» e scrivi quante ne paghi quel mese (es. 2 rate = 400 €). La rata finisce prima e i mesi che restano si aggiornano da soli.'] ]},
  { v: 13, items: [
    ['🤖', 'Quando posso averlo?', 'Quando crei un obiettivo tocca «🤖 Quando posso averlo?» (o «🤖 Opzioni» nella scheda dell\'obiettivo): ti propongo i tempi, da subito a con calma, con quanto mettere da parte e quanto ti resta al giorno. Con la barra scegli tu i mesi.'] ]},
  { v: 12, items: [
    ['↩️', 'Stipendio segnato per sbaglio?', 'Se tocchi «Sì, è arrivato» per sbaglio, per 20 minuti in «In arrivo» c\'è il tasto «Annulla» e torna tutto come prima. Anche dopo puoi toglierlo: Conto → riquadro dello stipendio → «Non è ancora arrivato».'] ]},
  { v: 11, items: [
    ['✋', 'Sposta le schede in basso', 'Tieni premuta una scheda della barra in basso (Riepilogo, Spese, Obiettivi…) e trascinala a destra o a sinistra. Ricordo l\'ordine; lo rimetti com\'era in ⚙️ → Barra in basso.'],
    ['🔔', '«In arrivo»: cosa vuol dire il totale', 'Sotto il totale c\'è scritto «da pagare» e, in verde, quanto ti entra in quei giorni. Tocca la <b>i</b> accanto per la spiegazione.'] ]},
  { v: 10, items: [
    ['🎨', 'Scegli lo stile dell\'app', 'In ⚙️ Impostazioni → «Stile dell\'app»: <b>Amichevole</b> (com\'è adesso), <b>Professionale</b> (senza emoji, colori sobri), <b>Essenziale</b> (senza emoji né animazioni) o <b>Vivace</b> (più colori e coriandoli). Cambia tutta l\'app.'],
    ['🤖', 'Spiccio risponde a più domande', 'Prova: <i>«Quanti soldi ho?»</i> (in tutto e conto per conto), <i>«Quanto ho su Hype?»</i>, <i>«Quanto ho speso questa settimana?»</i>, <i>«…in benzina»</i>, <i>«Quanto pago di abbonamenti?»</i>, <i>«Ultime spese»</i>. Scrivi <i>«cosa sai fare»</i> per l\'elenco.'],
    ['💶', 'Stipendio in un periodo', 'Se non ti arriva sempre lo stesso giorno, tocca lo stipendio in «In arrivo» e scegli «In un periodo» (es. dall\'1 al 7): in quei giorni te lo ricordo e lo segni appena arriva. Anche con il giorno preciso puoi spuntarlo prima, se arriva in anticipo.'] ]},
  { v: 9, items: [
    ['ℹ️', 'Tocca la «i» per capire i numeri', 'Nei riquadri del Riepilogo (media al mese, prossimi 12 mesi, addebiti, rate), in «Escono», «Ti restano», nel totale del Conto e negli Obiettivi c\'è una piccola <b>i</b>: toccala e ti spiego cosa vuol dire quel numero, con il dettaglio.'],
    ['💶', 'Stipendio automatico o con la spunta', 'Tocca lo stipendio in «In arrivo» (oppure Conto → Impostazioni) e scegli. <b>Automatico</b>: il giorno di paga alle ore 11:00 lo aggiungo io. <b>Con la spunta</b>: dai 2 giorni prima te lo ricordo ogni giorno e lo aggiungo solo quando tocchi ✓, con la data in cui lo segni. Comodo se non arriva sempre lo stesso giorno.'],
    ['🎯', 'Obiettivi: se salti un mese', 'Se in un mese non metti da parte la quota, all\'inizio del mese dopo ti chiedo cosa preferisci: mettere un po\' di più ogni mese (es. da 555 € a 572 €) oppure allungare la scadenza di un mese o due.'] ]},
  { v: 8, items: [
    ['💶', 'Lo stipendio arriva da solo', 'Il giorno di paga, alle ore 11:00, aggiungo io lo stipendio sul conto che scegli in <b>Conto → Impostazioni</b>. Quando apri l\'app ti chiedo se è arrivato: «Sì», «Cambia importo», «Busta paga» oppure «Non ancora». Le entrate fisse (es. 200 € il 1°) vanno sul conto della carta predefinita, se non ne scegli un altro.'],
    ['ℹ️', 'Cosa vuol dire «Entrano»', 'Nel Riepilogo tocca la <b>i</b> accanto a «Entrano»: vedi quali soldi sono già arrivati e quali devono ancora arrivare, con le date. Non sono soldi già sul conto.'],
    ['✋', 'Metti le sezioni in ordine', 'In ogni scheda tieni premuta una sezione (es. «In arrivo nei prossimi 7 giorni») e trascinala più su o più giù. Ricordo l\'ordine; lo rimetti com\'era in ⚙️ → Riepilogo.'],
    ['🤖', 'Spiccio sa che giorno è', 'Chiedigli per i prossimi giorni: <i>«venerdì posso spendere 30?»</i>, <i>«il 4 posso andare al Mac?»</i>, <i>«quando arriva lo stipendio?»</i>. Tiene conto dei soldi che ti arrivano prima di quel giorno.'],
    ['🏧', 'Deposito bancomat', 'In <b>Conto</b>, accanto a «Prelievo bancomat», c\'è «Deposito bancomat»: i contanti versati vanno sul conto che scegli. Anche nel prelievo scegli da quale conto.'],
    ['🎂', 'Il tuo compleanno', 'In ⚙️ Impostazioni scrivi la data del tuo compleanno: quel giorno Spiccio ti fa gli auguri con una sorpresa.'],
    ['👆', 'Elimina col dito', 'Entrate fisse, soldi ricevuti e trasferimenti si eliminano scorrendo verso sinistra, come le spese (con «Annulla» se sbagli).'],
    ['🛠️', 'Correzioni', 'Lo sfondo resta fermo quando apri una finestra, la tastiera non copre più i campi, il cambio scheda col dito è meno sensibile, nel Riepilogo c\'è il giorno di oggi e «alle ore 11:00» spiega cosa succede. Le entrate medie del «mese tipo» contano anche le entrate fisse.'] ]},
  { v: 7, items: [
    ['🔁', 'Trasferire soldi tra conti', 'Nella scheda <b>Conto</b> tocca «🔁 Trasferisci soldi tra conti»: una volta sola o ogni mese in un giorno preciso (es. il 5 dalla banca a Hype).'],
    ['📥', 'Entrate fisse', 'Soldi che arrivano ogni mese in un giorno preciso (es. 600 € il 5 e 600 € il 10): <b>＋ → Aggiungi altro → 📥 Entrata fissa</b>. Li aggiungo solo da quel giorno, non prima.'],
    ['🎁', 'Soldi ricevuti', 'In <b>Spese → 📥 Ricevuti</b> vedi e modifichi tutti i soldi ricevuti: chi te li ha dati, quando arrivano e quando li hai segnati.'],
    ['⚡', 'Pagamenti automatici o con la spunta', 'In ogni spesa fissa scegli se toglierla in automatico (il giorno stesso alle ore 11:00, poi ti chiedo conferma quando apri l\'app) oppure solo quando metti la spunta.'],
    ['💶', 'Stipendio e bonus', 'Nel Riepilogo vedi quanto entra al mese e all\'anno con i numeri precisi: solo stipendio e stipendio con il bonus.'],
    ['🎓', 'Tutorial con «← Indietro»', 'Se vai avanti per sbaglio puoi tornare al passo prima. Al primo avvio il giro parte subito, senza scegliere gli argomenti.'],
    ['🛠️', 'Correzioni', 'Importi con il punto delle migliaia (2.350,00), salvataggi e backup più sicuri, spese fisse senza giorno, data giusta dei pagamenti Wallet e altre piccole cose.'] ]},
  { v: 6, items: [
    ['🧩', 'Sposta i riquadri del Conto', 'Nella scheda <b>Conto</b> tieni premuto un riquadro (banca, contanti, Hype…) e trascinalo dove vuoi. Se uno resta da solo si allarga e va al centro, così non restano buchi.'],
    ['⭐', '«In banca» e la carta predefinita', 'Nel riquadro <b>In banca</b> ora c\'è scritto quale carta usa quel conto: la tua carta ⭐ predefinita. La cambi in <b>Carte</b> con «☆ Rendi predefinita».'] ]},
  { v: 5, items: [
    ['🎓', 'Tutorial aggiornato', 'Ora spiega anche le novità: carta predefinita, più conti, «Togli dal conto», avvisi sul saldo, dividere le spese e come ricevere gli aggiornamenti. Lo trovi in ⚙️ → Tutorial guidato.'] ]},
  { v: 4, items: [
    ['🔓', 'Scorri in su per entrare', 'All\'apertura ora scorri lo schermo verso l\'alto per entrare. Sotto trovi un promemoria: quando hai finito, chiudi Resto anche dalle app aperte in background. Così, se ci saranno aggiornamenti, li riceverai alla prossima apertura e te li mostrerò in questa finestra.'] ]},
  { v: 3, items: [
    ['🏦', 'Più conti', 'In <b>Conto</b> puoi aggiungere altri conti oltre a banca e contanti (es. Revolut, PostePay). Ognuno ha il suo saldo e scende con le spese delle sue carte.'],
    ['⭐', 'Carta predefinita', 'In <b>Carte</b> scegli la tua carta principale. Se non riconosco la carta di uno scontrino o di Apple Pay, uso quella. Se poi nella spesa scegli un\'altra carta, i soldi tornano da soli sul conto giusto.'],
    ['🔘', 'Togli dal conto', 'Quando segni una spesa puoi spegnere l\'interruttore: la spesa resta nelle statistiche ma non tocca i soldi del conto. Utile per le cose comprate tempo fa. Tocca <b>?</b> per la spiegazione.'],
    ['⚠️', 'Avvisi sul saldo', 'Se una spesa porta un conto a zero o sotto zero, te lo dico subito.'] ]},
  { v: 2, items: [
    ['📎', 'Foto e screenshot', 'Dentro ogni spesa, sotto le note, puoi allegare foto: lo scontrino, l\'ordine Amazon con il tracking, la garanzia.'] ]},
  { v: 1, items: [
    ['🫴', 'Devi dare', 'Dal <b>＋</b> scegli «Devo dei soldi»: segni a chi, quanto ed entro quando, e ogni volta che apri Resto te lo ricordo. Le notifiche sul telefono arriveranno con l\'app ufficiale.'] ]},
];
const NEWS_V = NEWS[0].v;
function newsPending(){ return (UI.newsSeen || 0) < NEWS_V; }
function newsShow(all){
  const L = NEWS.filter(n => n.v > (all ? 0 : UI.newsSeen || 0));
  UI.newsSeen = NEWS_V; saveUI();
  if(!L.length) return;
  const row = x => `<div class="news-it"><span class="news-e">${x[0]}</span><div><b>${x[1]}</b><div class="sm mut">${x[2]}</div></div></div>`;
  openModal(`<div class="news-head"><img src="img/resto-180.png" class="wel-logo" alt=""><div><span class="news-badge">⚠️ ATTENZIONE</span></div>
      <h3 style="font-size:22px;margin-top:10px">${all ? 'Le novità di Resto' : 'Resto si è aggiornato'}</h3>
      <div class="sm mut" style="margin-top:4px;line-height:1.45">Ecco cosa c'è di nuovo${!all && L.length > 1 ? ' dall\'ultima volta che l\'hai aperta' : ''}:</div></div>
    ${L.length > 1 ? '<div class="news-sec">Ultimo aggiornamento</div>' : ''}${L[0].items.map(row).join('')}
    ${L.length > 1 ? '<div class="news-sec">Aggiornamenti precedenti</div>' + L.slice(1).map(n => n.items.map(row).join('')).join('') : ''}
    <div class="xs mut news-foot">🔒 I tuoi dati restano sul tuo telefono: gli aggiornamenti non li toccano.</div>
    <button class="btn pri full" style="margin-top:14px" data-act="news-ok">Ho capito 👍</button>
    <button class="btn ghost full sm" style="margin-top:8px" data-act="news-tour">🎓 Guarda il tutorial</button>`);
}
function newsAction(act){
  if(act === 'news-open'){ newsShow(true); return true; }
  if(act === 'news-ok'){ closeModal(); setTimeout(debtRemind, 700); return true; }
  if(act === 'news-tour'){ closeModal(); setTimeout(tourPick, 300); return true; }
  return false;
}
/* ---------- tutorial guidato: scegli gli argomenti, salti quello che vuoi ---------- */
const firstRow = sel => [...document.querySelectorAll(sel)].find(el => !el.closest('.acc:not(.open)') && el.getBoundingClientRect().height > 20);
const TOUR_T = [
  { id: 'home', e: '📊', t: 'Il riepilogo', d: 'Quanto entra, quanto esce, quanto ti resta', steps: [
    { tab: 'home', sel: '#t-month', t: 'Il mese', x: 'Qui vedi il mese che stai guardando. Con ‹ e › vai avanti e indietro.' },
    { tab: 'home', sel: '#app .ai-banner', t: 'Quanto puoi spendere oggi', x: 'Spiccio fa i conti per te: prende i soldi che hai, toglie le spese fisse in arrivo e divide il resto per i giorni che mancano allo stipendio. Sotto vedi la quota <b>al giorno</b>: se ogni giorno spendi proprio quella cifra, il giorno dello stipendio arrivi a 0 € sul conto, senza andare in negativo. In grande vedi quanto ti resta oggi, tolto quello che hai già speso. Toccalo per fargli una domanda.' },
    { tab: 'home', sel: '#t-up', t: 'In arrivo', x: 'Le spese dei prossimi giorni (abbonamenti, bollette, rate) e i soldi che ti arrivano, così non ti prendono di sorpresa. Sotto ogni spesa vedi con quale carta la paghi (o 💵 contanti). Quella di oggi l\'hai già pagata? Tocca la spunta ✓ a destra e sparisce. Se c\'è la scritta rossa «⚠️ Dovevi pagarla…» non risulta ancora pagata: resta qui finché non tocchi ✓, oppure toccala e scegli «Non la pago, toglila». Le spese in 💵 contanti da pagare più avanti restano qui finché non tocchi ✓, anche se il giorno è lontano.' },
    { tab: 'home', sel: '#t-up .up-dd', t: '7 giorni, 14 o fino a fine mese', x: 'Quando vuoi, tocca qui: si apre una tendina e scegli se vedere i prossimi <b>7</b> giorni, i prossimi <b>14</b> oppure <b>fino a fine mese</b> (da oggi all\'ultimo giorno del mese in cui sei, es. fino al 31 dicembre). Me lo ricordo per le prossime volte.' },
    { tab: 'home', sel: '#t-money', t: 'Entrate e uscite', x: 'Quanto entra e quanto esce questo mese. Sotto vedi quanto entra al mese e all\'anno, con i numeri precisi: solo stipendio e, se hai un bonus, con il bonus. Con ✏️ cambi le entrate.' },
    { tab: 'home', sel: '#app .msplit', t: 'Il mese diviso in tre', x: 'Sotto «Questo mese spendi» vedi: ✅ <b>già speso</b> dall\'1 a oggi, 🕑 <b>da pagare oggi</b> e ⏳ <b>ancora da pagare</b> fino a fine mese. Tocca una riga per vedere la lista con i giorni.' },
    { tab: 'home', sel: '#app [data-act="why-month"]', t: 'Perché così tanto?', x: 'Ti mostro cosa pesa di più nel mese, voce per voce. In cima vedi quanto hai ✅ già pagato e quanto è ⏳ ancora da pagare; ogni spesa ha la sua etichetta: ✅ pagata, ⏳ da pagare, 🕑 oggi o ⚠️ in ritardo.' },
    { tab: 'home', sel: '#t-acc', t: 'I dettagli a tendina', x: 'Più in basso ci sono i dettagli: per carta, per categoria, rate, grafico… Tocca una tendina per aprirla e ritoccala per chiuderla.' },
    { tab: 'home', sel: '#t-money .ibtn', t: 'Cosa vuol dire «Entrano»', x: 'Tocca la <b>i</b>: ti spiego quali soldi sono già arrivati sul conto e quali devono ancora arrivare, con le date.' },
    { big: 'ℹ️', t: 'Tocca la «i»', x: 'Dove vedi una piccola <b>i</b> accanto a un numero, toccala: ti spiego cosa vuol dire e da cosa è fatto.' },
    { big: '✋', t: 'Metti le sezioni in ordine', x: 'In ogni scheda tieni premuta una sezione (es. «In arrivo nei prossimi 7 giorni») finché si solleva, poi trascinala più su o più giù. Ricordo l\'ordine che scegli.' },
    { sel: '#nav', t: 'Cambiare scheda', x: 'Tocca le schede qui sotto, oppure scorri col dito a destra e a sinistra sullo schermo, come su Instagram. Tieni premuta una scheda per spostarla a destra o a sinistra: ricordo l\'ordine.' }]},
  { id: 'add', e: '➕', t: 'Segnare una spesa', d: 'Il tasto ＋ e cosa c\'è dentro', steps: [
    { sel: '#dial .fab', t: 'Il tasto ＋', x: 'È il tasto più importante: da qui aggiungi tutto. Vediamo cosa c\'è dentro. Nel menu puoi tenere premuto un pulsante e trascinarlo più su o più giù: ricordo l\'ordine che scegli.' },
    { dial: 1, sel: '#dial [data-act="quick-new"]', t: 'Spesa veloce', x: 'Per un caffè, la spesa, un pieno: scrivi quanto e cosa, scegli la carta o i contanti e salvi. La categoria la indovino io, e l\'ora è già quella di adesso (se serve la cambi).' },
    { big: '📋', t: 'Pagato con Apple Pay?', x: 'Se hai installato il Comando Rapido, dopo aver pagato apri Resto e tocca il riquadro <b>«💳 Hai pagato con Apple Pay?»</b> in cima al Riepilogo: l\'iPhone ti chiede «Incolla» e la spesa è già salvata, con importo, negozio, carta e ora. Se qualcosa non va tocca «Modifica» o «Annulla». Lo stesso pagamento non lo salvo due volte. Il riquadro lo nascondi in ⚙️ → «🧭 Schermate e menu». C\'è anche «📋 Apple Pay» dentro la spesa veloce, se vuoi controllare prima di salvare.' },
    { big: '🏦', t: 'Togli dal conto', x: 'Dentro la spesa c\'è l\'interruttore «🏦 Togli dal conto».<br><b>Acceso</b> (normale): i soldi scendono dal conto della carta o dai contanti.<br><b>Spento</b>: la spesa conta nelle statistiche ma il saldo non cambia. Serve per le cose comprate tempo fa, già uscite dal conto. Il tasto <b>?</b> te lo rispiega.' }, { big: '🗓️', t: 'Addebito più avanti', x: 'Sotto «Togli dal conto» c\'è «🗓️ Addebito più avanti». Accendilo quando compri oggi ma la banca ti scala i soldi un altro giorno (es. carta di credito, il mese dopo) e scegli quel giorno. La spesa conta nel giorno in cui l\'hai fatta; dal conto la tolgo solo il giorno dell\'addebito, e fino ad allora la vedi in «In arrivo». Se paghi in <b>💵 contanti</b> si chiama «Pago più avanti»: la trovi in «In arrivo» e i contanti escono solo quando tocchi ✓ (anche prima del giorno scelto). Lì scrivi quanto hai pagato davvero e quanto hai vinto, se hai vinto qualcosa.' },
    { big: '⚠️', t: 'Avvisi sul saldo', x: 'Se una spesa porta un conto a zero o sotto zero, appena salvi compare un avviso. Non ti blocca e non ti chiede «Sei sicuro?»: la spesa viene salvata comunque.' },
    { dial: 1, sel: '#dial [data-act="new"]', t: 'Aggiungi altro', x: 'Per abbonamenti, bollette, rate o soldi in più (es. un regalo, la tredicesima).' },
    { dial: 1, sel: '#dial [data-act="calc"]', t: 'Calcolatrice', x: 'Per fare due conti al volo, per esempio dividere uno scontrino, senza uscire dall\'app.' },
    { dial: 1, sel: '#dial [data-act="privacy"]', t: 'Nascondi gli importi', x: 'Se qualcuno guarda il telefono, con 🙈 nascondi tutte le cifre. Lo ritocchi e ricompaiono.' }]},
  { id: 'scan', e: '📷', t: 'Foto degli scontrini', d: 'Scontrini, fatture PDF e screenshot', steps: [
    { dial: 1, sel: '#dial [data-act="scan"]', t: 'Scansiona uno scontrino', x: 'Fai una foto allo scontrino, oppure scegli una fattura PDF o lo screenshot di un pagamento (es. Apple Pay).' },
    { big: '🧾', t: 'Leggo tutto io', x: 'Trovo importo, data, ora, negozio, luogo e carta, anche se lo scontrino è lontano, un po\' storto o con la luce della sera. Funziona anche con lo screenshot di un pagamento online (Just Eat, Amazon, il movimento nel Wallet): è il modo più veloce per segnarli. Se il nome del negozio non si legge, lo lascio vuoto e lo scrivi tu. Se sullo scontrino c\'è scritto contanti metto «contanti»; se la carta non si capisce metto la tua ⭐ carta predefinita. Se manca l\'ora, «non specificato».<br>Vuoi la foto anche in galleria? Dopo la scansione tocca «📥 Salva la foto nella galleria» e scegli «Salva immagine»: l\'iPhone non lascia alle app web salvarla da sole.' },
    { big: '✅', t: 'Controlla e salva', x: 'Prima di salvare dai un\'occhiata: se qualcosa non va lo correggi al volo. La foto resta sul telefono e non la vede nessuno.' }]},
  { id: 'list', e: '🧾', t: 'Spese e filtri', d: 'Trovare, modificare ed eliminare', steps: [
    { tab: 'list', prep: () => { listKind = 'all'; listCat = 'all'; listQ = ''; listFilter = 'all'; }, sel: '#t-kind', t: 'Cosa vuoi vedere', x: 'Tutte le spese insieme, solo gli acquisti (bar, negozi…), solo le fisse (abbonamenti, bollette) o i soldi che hai ricevuto.' },
    { tab: 'list', sel: '#app .catchips', t: 'Filtra per categoria', x: 'Tocca una categoria per vedere solo quella, es. 💡 Bollette o 🚗 Auto. Il numero dice quante spese ci sono.' },
    { tab: 'list', sel: '#t-search', t: 'Cerca', x: 'Cerca per nome (es. «Netflix») oppure scegli una carta o i contanti.' },
    { tab: 'list', sel: () => firstRow('#lst .item[data-edit]'), demo: 'swipe', t: 'Modifica o elimina', x: 'Tocca una spesa per modificarla o duplicarla. Per eliminarla scorrila verso sinistra: ti chiedo sempre «Sei sicuro?».' },
    { tab: 'list', sel: '#app [data-acc^="lm-"] > .acc-h', t: 'Le spese mese per mese', x: 'Gli acquisti sono divisi per mese: tocca la tendina del mese (es. 📅 Dicembre) per aprirla o chiuderla. Dentro, in fondo, c\'è un\'altra tendina: «✅ Fisse e rate pagate», con solo quelle già uscite e il giorno.' },
    { tab: 'list', sel: () => [...document.querySelectorAll('#app [data-acc^="lp-"] > .acc-h')].find(h => !h.closest('.acc:not(.open) .acc')), t: 'Fisse e rate già pagate', x: 'Eccola: toccala per aprirla. Vedi le spese fisse e le rate già scese dal conto in quel mese, divise per categoria. Quelle ancora da pagare qui non ci sono.' },
    { big: '📎', t: 'Foto e screenshot', x: 'Dentro ogni spesa, sotto le note, puoi allegare foto: lo scontrino, lo screenshot dell\'ordine Amazon con il tracking, la garanzia… Tocca la foto per ingrandirla o per copiarne il testo. Restano solo sul tuo telefono.' }]},
  { id: 'fixed', e: '🔁', t: 'Abbonamenti e bollette', d: 'Spese fisse, ordine e date di inizio', steps: [
    { tab: 'list', prep: () => { listKind = 'fixed'; listCat = 'all'; listQ = ''; listFilter = 'all'; }, sel: '#t-group', t: 'Raggruppa', x: 'Le spese fisse le raggruppi per categoria, carta, ogni quanto si pagano o data.' },
    { tab: 'list', prep: () => { listKind = 'fixed'; listGroup = 'date'; }, sel: '#t-sort', t: 'Mettile in ordine', x: 'Con «Data» scegli tu l\'ordine: le più recenti, le meno recenti o per giorno del mese, dal 1 al 31.' },
    { tab: 'list', sel: () => firstRow('#lst .item[data-edit]'), t: 'Giorno e inizio', x: 'Sotto ogni voce vedi il giorno dell\'addebito e da quando la paghi. Se parte più avanti c\'è scritto «⏳ inizia…».' },
    { dial: 1, sel: '#dial [data-act="new"]', t: 'Aggiungerne una', x: 'Dal ＋ scegli «Aggiungi altro». Per le bollette c\'è già pronto «ogni 2 mesi».' },
    { big: '⚡', t: 'Automatica o con la spunta', x: 'Dentro ogni spesa fissa scegli «⚡ Scala in automatico».<br><b>Acceso</b>: il giorno dell\'addebito, all\'orario che scegli (se non lo cambi alle 11:00), la tolgo da sola dal conto; quando apri l\'app ti chiedo «È giusto?» e se dici «No» non la tolgo dal conto, ma resta in «In arrivo» con la scritta rossa «Dovevi pagarla…» finché non la paghi (tocca ✓) o la togli.<br><b>Spento</b>: la tolgo solo quando metti la spunta ✓ in «In arrivo». Comodo per gli abbonamenti che potresti disdire.<br>Se la aggiungi <b>oggi</b> e si paga oggi (es. un abbonamento appena fatto), quando è pagata la conto come spesa di oggi in Spiccio.' },
    { big: '📒', t: 'I pagamenti di ogni spesa fissa', x: 'Apri una spesa fissa: in «📒 Pagamenti» vedi mese per mese quando è scesa dal conto (o quando scenderà) e quanto.' },
    { big: '📅', t: 'Un mese diverso dal solito', x: 'Un mese ti è costata di più o l\'hai pagata un altro giorno? Apri la spesa fissa → «📅 Un mese diverso dal solito»: scrivi mese, importo e, se vuoi, il giorno. Vale solo per quel mese, poi torna normale. Basta il tasto «Salva» in fondo.' },
    { big: '💳', t: 'Più rate insieme', x: 'Apri una rata → «💳 Pagare più rate insieme» e scrivi quante ne paghi quel mese (es. 2 rate). La rata finisce prima e i mesi che restano si aggiornano da soli.' }]},
  { id: 'income', e: '📥', t: 'Entrate fisse e soldi ricevuti', d: 'Soldi che arrivano ogni mese o una volta', steps: [
    { big: '📥', t: 'Entrate fisse', x: 'Soldi che ti arrivano ogni mese in un giorno preciso: lo stipendio, 600 € che qualcuno ti manda il 5, altri 600 € il 10… Tocca ＋ → «Aggiungi altro» → «📥 Entrata fissa». Li aggiungo al conto solo da quel giorno, mai prima.' },
    { big: '⚡', t: 'Arrivano da sole', x: 'Con «⚡ In automatico» acceso li aggiungo io il giorno stabilito alle ore 11:00 e quando apri l\'app ti chiedo se sono arrivati. Spento: compaiono in «In arrivo» e li aggiungo quando metti la spunta ✓.' },
    { tab: 'list', prep: () => { listKind = 'in'; listCat = 'all'; listQ = ''; listFilter = 'all'; }, sel: '#t-kind [data-kind="in"]', t: 'Soldi ricevuti', x: 'In Spese → «📥 Ricevuti» trovi le entrate fisse e tutti i soldi ricevuti: chi te li ha dati, quando arrivano e quando li hai segnati. Toccali per modificarli, oppure scorrili verso sinistra per eliminarli.' },
    { big: '💶', t: 'Lo stipendio arriva da solo', x: 'Il giorno di paga, alle ore 11:00, aggiungo io lo stipendio sul conto che scegli in Conto → Impostazioni. Quando apri l\'app ti chiedo se è arrivato: «Sì», «Cambia importo», «Busta paga» oppure «Non ancora» (te lo richiedo il giorno dopo).' },
    { big: '📆', t: 'Oppure in un periodo', x: 'Se ti arriva in giorni diversi (es. tra l\'1 e il 7), tocca lo stipendio in «In arrivo» e scegli «In un periodo»: in quei giorni te lo ricordo e lo segni appena lo vedi sul conto.' },
      { big: '↩️', t: 'Ti sei sbagliato?', x: 'Se segni lo stipendio come arrivato per sbaglio, per 20 minuti trovi «Annulla» in «In arrivo». Dopo, in Conto tocca il riquadro dello stipendio e scegli «Non è ancora arrivato».' },
    { big: '✓', t: 'Oppure con la spunta', x: 'Se lo stipendio non arriva sempre lo stesso giorno, toccalo in «In arrivo» e spegni «⚡ In automatico»: dai 2 giorni prima te lo ricordo ogni giorno e lo aggiungo al conto solo quando tocchi ✓.' }]},
  { id: 'cards', e: '💳', t: 'Le carte', d: 'Aggiungere e usare le carte', steps: [
    { tab: 'cards', sel: () => { const b = document.querySelector('#app [data-act="card-edit"]'); return b && b.closest('.card'); }, t: 'Le tue carte', x: 'Ogni carta ha il suo colore. In alto vedi il mese in tutto: quanto paghi con lei (spese fisse e acquisti), diviso in ✅ già pagato e ⏳ ancora da pagare. Tocca la i per il dettaglio.' },
    { tab: 'cards', sel: '#app [data-act="card-new"]', t: 'Aggiungi una carta', x: 'Puoi averne quante vuoi. Basta un nome (es. «Hype», «PostePay»). Mai il numero intero: al massimo le ultime 4 cifre, così la riconosco sugli scontrini.' },
    { tab: 'cards', big: '⭐', t: 'La carta predefinita', x: 'Se hai più carte, scegli quella che usi di più con «☆ Rendi predefinita» (oppure dentro la carta con «⭐ Carta predefinita»). La propongo per prima nelle spese nuove e la uso quando uno scontrino o Apple Pay non dicono con che carta hai pagato. I suoi soldi sono quelli 🏦 In banca nella scheda Conto, se non la colleghi a un altro conto.' },
    { tab: 'cards', big: '🏦', t: 'Da quale conto escono i soldi', x: 'Se in Conto hai più conti, dentro ogni carta scegli «I soldi escono da». Per esempio Hype dalla banca e Revolut dal conto Revolut: così ogni spesa scende dal conto giusto.' },
    { tab: 'cards', big: '🔀', t: 'Hai sbagliato carta?', x: 'Apri la spesa e cambia la carta. Se le due carte usano conti diversi, rimetto i soldi sul primo conto e li tolgo dall\'altro, e te lo dico con un avviso.' }]},
  { id: 'conto', e: '🏦', t: 'Banca, contanti e conti', d: 'Quanti soldi hai e dove', steps: [
    { tab: 'conto', sel: '#t-bank', t: 'I soldi in banca', x: 'È il conto principale, quello della tua carta ⭐ predefinita: sotto ne vedi il nome. Scrivi il saldo che vedi nell\'app della banca, poi lo aggiorno io con le spese e le entrate che segni.' },
    { tab: 'conto', sel: '#t-cash', t: 'I contanti', x: 'Conta i soldi nel portafoglio e scrivili qui. Le spese pagate in contanti li fanno scendere da soli.' },
    { tab: 'conto', sel: '[data-act="acc-new"]', t: 'Altri conti', x: 'Hai più carte con soldi separati (es. Revolut, PostePay)? Tocca «＋ Aggiungi conto», scrivi quanto c\'è e scegli le carte che lo usano. Ogni conto ha il suo saldo e scende con le spese delle sue carte.' },
    { tab: 'conto', sel: '#t-pots', t: 'Sposta i riquadri', x: 'Tieni premuto un riquadro e trascinalo dove vuoi. Se uno resta da solo si allarga e va al centro, così non restano buchi.' },
    { tab: 'conto', big: '🔁', t: 'Trasferire soldi', x: 'Con «🔁 Trasferisci soldi tra conti» sposti soldi da un conto o una carta all\'altro, per esempio dalla banca a Hype. Puoi farlo una volta o ogni mese in un giorno preciso: il totale dei tuoi soldi non cambia.' },
    { tab: 'conto', sel: '#t-conto', t: 'Tutti i tuoi soldi', x: 'In alto vedi il totale di banca, contanti e altri conti. Se prelevi al bancomat tocca 🏧: scegli da quale conto e sposto i soldi nei contanti.' },
    { tab: 'conto', big: '🎁', t: 'Soldi in più', x: 'Regali, rimborsi, cose vendute: tocca ＋ → «Aggiungi altro» → «🎁 Soldi in più» e scegli dove sono finiti (banca, un altro conto o contanti). Li aggiungo lì.' },
    { tab: 'conto', big: '🔄', t: 'Aggiorna ogni tanto', x: 'Sono stime che partono dal saldo che scrivi tu. Ogni tanto guarda l\'app della banca e tocca «🔄 Aggiorna». Le spese con una data prima dell\'aggiornamento le considero già comprese. Quelle di oggi però Spiccio le conta lo stesso in «Oggi puoi spendere», anche se le hai fatte prima di aggiornare.' },
    { tab: 'conto', big: '🏧', t: 'Prelievo e deposito', x: 'Con «Prelievo bancomat» sposti soldi da un conto ai contanti; con «Deposito bancomat» dai contanti al conto che scegli.' }]},
  { id: 'split', e: '👥', t: 'Dividere una spesa', d: 'Pizza in gruppo: chi ti deve i soldi', steps: [
    { dial: 1, sel: '#dial [data-act="split-new"]', t: 'Spesa di gruppo', x: 'Hai pagato tu per tutti? Scegli «Spesa di gruppo» (oppure tocca «👥 Dividi con altri» nella spesa veloce). Scrivi il totale e quanti siete: le quote le calcolo io.' },
    { big: '🔢', t: 'Quanti siete e chi', x: 'Con − e ＋ scegli quanti siete, tu compreso, e scrivi i nomi di chi ti deve i soldi. Gli amici delle altre volte compaiono sotto: toccali per aggiungerli al volo.' },
    { big: '✏️', t: 'Quote diverse', x: 'Qualcuno ha preso di più? Cambia la sua cifra e il resto lo divido io tra gli altri. Vedi subito quanto ti devono in tutto e qual è la tua parte.' },
    { big: '✅', t: 'Spunta chi ti paga', x: 'Quando uno ti ridà i soldi tocca il suo cerchio e scegli come: contanti, oppure carta o bonifico (anche Satispay, PayPal…). I soldi tornano da soli nei contanti o in banca.' },
    { big: '🤝', t: 'Chi ti deve ancora', x: 'Nel Riepilogo e nella scheda Conto trovi «🤝 Ti devono»: chi deve ancora pagarti e quanto. Nelle statistiche conto solo la tua parte, non tutto il conto della pizza.' },
    { big: '📂', t: 'Dividere dopo', x: 'Hai già segnato la spesa? Aprila e tocca «👥 Dividi con altri». Se è già divisa, con «✏️ Modifica» cambi le quote o tocchi «Non dividere più».' }]},
  { id: 'debt', e: '🫴', t: 'Soldi da ridare', d: 'Il promemoria per i soldi che devi', steps: [
    { dial: 1, sel: '#dial [data-act="debt-new"]', t: 'Devo dei soldi', x: 'Qualcuno ha pagato per te o ti ha prestato dei soldi? Scegli «Devo dei soldi»: scrivi a chi, quanto, per cosa ed entro quando.' },
    { big: '🔔', t: 'Te lo ricordo io', x: 'Nel Riepilogo trovi «Devi dare» e ogni volta che apri Resto ti ricordo cosa c\'è da ridare. Il giorno della scadenza va in cima, in giallo. Con l\'app ufficiale arriveranno anche le notifiche sul telefono.' },
    { big: '✅', t: 'Spunta quando li ridai', x: 'Tocca il cerchio e scegli contanti o carta: li segno come spesa di oggi e li tolgo dai contanti o dalla banca. Finché non li ridai li tengo da parte (li divido sui giorni fino allo stipendio); il giorno che li ridai contano come spesa di quel giorno e li vedi in «oggi ne hai già spesi».' }]},
  { id: 'fuel', e: '⛽', t: 'Benzina', d: 'Rifornimenti, consumi e come guidi', steps: [
    { tab: 'list', sel: '#app .chip.fuelchip', t: 'La benzina', x: 'In Spese tocca ⛽ Benzina: segni ogni rifornimento con prezzo al litro, litri, quanto hai speso e i km.' },
    { big: '🛣️', t: 'Che guidatore sei?', x: 'Con i km di ogni pieno calcolo quanti km fai con un litro. Dopo un paio di mesi ti dico se guidi in modo risparmioso o più aggressivo.' },
    { big: '📷', t: 'Foto della ricevuta', x: 'Fotografa la ricevuta del distributore: leggo io litri, prezzo al litro, totale, data e distributore, e controllo che prezzo × litri faccia il totale: se il totale l\'ho letto male (es. un 3 scambiato per un 8), lo correggo io. Inquadra tutta la ricevuta, dritta e con buona luce. La foto resta nel rifornimento (📎); con «📥 Salva la foto nella galleria» la metti anche nelle Foto.' }]},
  { id: 'goal', e: '🎯', t: 'Obiettivi', d: 'Risparmiare per le cose che vuoi', steps: [
    { tab: 'goal', sel: '#app .card.hero, #app .card.empty', t: 'Obiettivi', x: 'Metti da parte i soldi per le cose che vuoi: macchina, viaggio, fondo emergenze… Anche più di uno.' },
    { tab: 'goal', sel: '#app .btn[data-act="goal-new"]', t: 'Nuovo obiettivo', x: 'Scegli cosa, quanto ed entro quando: ti dico quanto mettere da parte ogni mese. Con «🤖 Quando posso averlo?» ti propongo io i tempi.' },
    { tab: 'goal', sel: '#app .btn[data-act="dep-new"]', t: 'Metti da parte', x: 'Quando risparmi qualcosa segnalo qui: la barra si riempie e vedi quanto manca.' },
    { big: '📅', t: 'Se salti un mese', x: 'Se in un mese non metti da parte la quota, all\'inizio del mese dopo ti chiedo se vuoi mettere un po\' di più nei mesi che restano oppure allungare la scadenza.' }]},
  { id: 'ai', e: '🤖', t: 'Spiccio, l\'assistente', d: 'Le domande che puoi fargli', steps: [
    { tab: 'home', sel: '#app .ai-banner', t: 'Ciao, sono Spiccio', x: 'Ti dico quanto puoi spendere oggi, se puoi permetterti una cosa, come stai andando e ti faccio la pagella del mese.' },
    { big: '🔒', t: 'Tutto resta sul telefono', x: 'Spiccio non usa internet: legge solo i dati che hai qui. Nessuno vede le tue spese, nemmeno chi ha creato l\'app.' },
    { big: '🧠', t: 'Chiedi a un\'IA più forte', x: 'Nella chat tocca «🧠 Chiedi a un\'IA più forte» e scrivi la domanda. Preparo un messaggio con la domanda e il riassunto dei tuoi soldi di oggi: lo mandi con un tocco a ChatGPT, Claude o Gemini (oppure lo copi e lo incolli). Così la tua IA ti risponde conoscendo tutti i tuoi numeri. Il messaggio esce dal telefono solo quando lo mandi tu.' },
    { big: '🧹', t: 'Si ricorda la chat', x: 'Quello che scrivi resta lì anche quando chiudi l\'app, solo sul telefono. Per ricominciare da capo tocca 🧹 in alto nella chat.' },
    { big: '💬', t: 'Chiedigli quello che vuoi sapere', x: '«Quanti soldi ho?», «Quanto ho speso oggi?», «…ieri?», «…il 9 novembre 2026?», «…dal 15 ottobre al 15 novembre?», «Quanto ho speso questa settimana?», «Quanto pago di abbonamenti?», «Ultime spese»… Scrivi «cosa sai fare» per vedere tutte le domande che capisce.' },
    { big: '☰', t: 'Tutti i comandi in un menu', x: 'Nella chat tocca ☰ accanto alla casella: si apre un menu a tendina con tutte le domande rapide, divise per argomento. Tocchi una domanda e te la mando io. Così non te ne perdi nessuna. Con «📅 Un giorno preciso…» o «🗓️ Un periodo» scegli le date dal calendario.' },
    { big: '📅', t: 'Sa che giorno è', x: 'Puoi chiedergli anche dei prossimi giorni: «domani posso spendere 20?», «venerdì vorrei andare al Mac», «il 4 posso spendere 50?». Se prima di quel giorno ti arriva lo stipendio, ne tiene conto.' },
    { big: '📆', t: 'Domande sul mese', x: '«Quanto spendo questo mese?» ti dà tutto il mese, diviso in già speso e ancora da pagare. «Quanto ho già speso?» ti dice quello che è uscito dall\'1 a oggi. Capisce anche le domande di seguito: dopo «posso spendere 97?» scrivi «e venerdì?».' }]},
  { id: 'set', e: '⚙️', t: 'Persone, impostazioni e aggiornamenti', d: 'Più persone, backup, novità', steps: [
    { sel: '#app .prof-chip', top: 1, t: 'I conti 👤 (persone)', x: 'Qui passi da una persona all\'altra, es. tu e la nonna: ognuno ha spese, carte e soldi suoi, separati. Sono una cosa diversa dai conti 🏦 della scheda Conto.' },
    { sel: '#app .gear', top: 1, t: 'Impostazioni', x: 'Sono divise in categorie: tocca una riga con › per aprirla; per tornare indietro tocca «‹ Impostazioni» o la ✕. Dentro trovi conti, aspetto, suoni ed effetti, ordine delle schede, categorie, backup, «📣 Le novità dell\'app» e questo tutorial, se vuoi rivederlo.' },
    { big: '🔊', t: 'Suoni ed effetti', x: 'Quando salvi, elimini, ricevi soldi o raggiungi un obiettivo senti un piccolo suono e vedi un\'animazione. In ⚙️ → «🔊 Suoni ed effetti» li spegni con due interruttori separati: <b>Suoni</b> ed <b>Effetti</b>. Con il tasto silenzioso dell\'iPhone i suoni non si sentono.' },
    { big: '✓', t: 'Salva anche in alto', x: 'Nelle finestre lunghe, come «Modifica spesa», tocca «✓ Salva» in alto accanto alla ✕: salvi senza scorrere fino in fondo.' },
    { big: '💾', t: 'Fai un backup', x: 'I dati restano solo sul tuo telefono: se cambi telefono o cancelli l\'app, si perdono. Ogni tanto vai in ⚙️ → «💾 Backup», tocca «⬇️ Salva backup» e tieni il file al sicuro. Per passare alla nuova app RESTO usa invece «🚚 Trasferisci nella nuova RESTO», lì sotto.' },
    { big: '🤖', t: 'Importa dalla tua IA', x: 'Hai già parlato dei tuoi soldi con ChatGPT, Claude, Gemini, DeepSeek o un\'altra IA? In ⚙️ → «🤖 Importa dalla tua IA» copi un messaggio già pronto, lo mandi alla tua IA e incolli qui la sua risposta (o scegli il file che ti dà). Funziona solo se l\'IA sa già qualcosa dei tuoi soldi: il tasto «❓ Come funziona e chi lo può usare» ti spiega tutto. Ti mostro un riepilogo e scegli: <b>conto nuovo</b> oppure <b>conto attuale</b>, aggiungendo solo quello che manca o con la spunta «Cancella tutto e ricomincia da zero». Subito dopo puoi ancora annullare.' },
    { big: '🔄', t: 'Ricevere gli aggiornamenti', x: 'Quando hai finito, chiudi Resto del tutto, anche dalle app aperte in background. Così, se ci saranno aggiornamenti, li riceverai alla prossima apertura e te li mostrerò nella finestra ⚠️ ATTENZIONE.' },
    { sel: '#app .gear', top: 1, t: 'Lo stile dell\'app', x: 'In ⚙️ Impostazioni → «🎨 Aspetto» scegli come vuoi Resto: Amichevole, Professionale, Essenziale o Vivace.' + (festSeason() ? '<br>🎄 Fino al 6 gennaio ci sono anche gli stili delle feste: <b>Natale</b> (neve, lucine, palline e campanelli: striscia il dito e la neve si sposta, si ammucchia ai lati e anche quella sopra la barra in basso si muove: lì l\'app resta ferma mentre giochi) e <b>Anno nuovo</b> (oro, brillantini e fuochi d\'artificio). L\'8 dicembre metto da solo Natale e il 27 dicembre Anno nuovo (puoi sempre cambiarlo). Il 7 gennaio torna da solo lo stile di prima.' : '') },
    { big: '🎂', t: 'Compleanno e Capodanno', x: 'In ⚙️ Impostazioni → «🎂 Compleanno» scrivi la data del tuo compleanno: quel giorno Spiccio ti fa gli auguri con una sorpresa, con canzoncina e trombette. Per Capodanno non devi segnare niente: gli auguri di buon anno, con i fuochi d\'artificio, una battuta e un consiglio sui soldi, arrivano a mezzanotte del 1° gennaio. Subito dopo ti propongo il <b>riepilogo del tuo anno</b>, che si può vedere <b>solo dal 1° al 4 gennaio</b> (in cima al Riepilogo o in ⚙️). Dal 29 dicembre la voce delle impostazioni diventa «🎉 Compleanno e Capodanno», con il riquadro del riepilogo, e ti mando un messaggio per ricordartelo; dal 5 gennaio torna solo «🎂 Compleanno». I suoni li spegni in ⚙️ → «🔊 Suoni ed effetti».' }]},
];
const TP_SEL = new Set(TOUR_T.map(tp => tp.id));
let TOUR = null;
const tpHidden = tp => tp.steps.every(st => st.tab && !TAB_ORDER.includes(st.tab));
function tpLabel(){ const n = TOUR_T.filter(tp => TP_SEL.has(tp.id) && !tpHidden(tp)).length; return n ? `▶️ Inizia (${n} ${n === 1 ? 'argomento' : 'argomenti'})` : 'Scegli almeno un argomento'; }
function tourPick(){
  openModal(`<div style="text-align:center"><img src="img/resto-180.png" class="wel-logo" alt=""><h3 style="font-size:22px;margin-top:10px">🎓 Tutorial guidato</h3><div class="sm mut" style="margin-top:4px;line-height:1.45">Scegli cosa vuoi imparare. Durante il giro puoi saltare ogni parte o uscire quando vuoi.</div></div>
    <div style="margin-top:14px">${TOUR_T.map(tp => tpHidden(tp) ? `<div class="set-row off"><span class="set-e">${tp.e}</span><span class="grow"><b class="sm">${tp.t}</b><div class="xs mut">scheda nascosta (la riattivi in ⚙️ → Barra in basso)</div></span></div>` : `<div class="set-row"><span class="set-e">${tp.e}</span><span class="grow"><b class="sm">${tp.t}</b><div class="xs mut">${tp.d}</div></span>${swBtn(TP_SEL.has(tp.id), 'tp-toggle', tp.id)}</div>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm grow" data-act="tp-all" data-id="1">✅ Tutti</button><button class="btn sm grow" data-act="tp-all" data-id="0">Nessuno</button></div>
    <button class="btn pri full" style="margin-top:14px" data-act="tour-go" id="tp-go">${tpLabel()}</button>`);
}
function tourOffer(){
  openModal(`<div style="text-align:center"><img src="img/resto-180.png" class="wel-logo" alt=""><h3 style="font-size:21px;margin-top:10px">Ti faccio fare un giro?</h3><div class="sm mut" style="margin-top:6px;line-height:1.45">In un minuto ti mostro come funziona Resto. Puoi saltare tutto quello che non ti interessa.</div></div>
    <button class="btn pri full" style="margin-top:18px" data-act="tour-all">🎓 Sì, fammi vedere</button>
    <button class="btn ghost full sm" style="margin-top:6px" data-act="close-modal">No, grazie</button>`);
}
function tourStart(ids){
  const steps = [];
  TOUR_T.filter(tp => ids.includes(tp.id)).forEach(tp => {
    const ss = tp.steps.filter(st => !st.tab || TAB_ORDER.includes(st.tab));
    ss.forEach((st, k) => steps.push(Object.assign({}, st, { tp, k, n: ss.length })));
  });
  if(!steps.length){ toast('Scegli almeno un argomento 🙂'); return; }
  closeModal(); closeRowSwipe();
  TOUR = { steps, i: 0, back: { TAB, listKind, listCat, listGroup, listQ, listFilter, viewMonth } };
  viewMonth = ym(new Date());
  document.body.insertAdjacentHTML('beforeend', '<div class="tour" id="tour"><div class="tour-hole none" id="tour-hole"></div><div class="tour-card" id="tour-card"></div></div>');
  $('#tour').addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  tourShow();
}
const tourEl = st => !st.sel ? null : (typeof st.sel === 'function' ? st.sel() : document.querySelector(st.sel)) || null;
function tourShow(){
  const T = TOUR; if(!T) return;
  const st = T.steps[T.i];
  tourDemoOff(); closeDial();
  if(st.prep) st.prep();
  if((st.tab && st.tab !== TAB) || st.prep){ if(st.tab) TAB = st.tab; ANIM = ''; render(); }
  if(st.dial){ const d = $('#dial'); if(d) d.classList.add('open'); }
  const el = tourEl(st);
  if(st.sel && !el){ T.i += T.dir < 0 ? -1 : 1; if(T.i < 0){ T.i = 0; T.dir = 1; } if(T.i >= T.steps.length) return tourEnd(true); return tourShow(); }   // niente da mostrare: passo dopo (o prima, se torni indietro)
  if(el && !st.dial && !el.closest('#nav,#dial')){
    if(st.top || el.closest('.topbar')) window.scrollTo(0, 0);
    else { const r = el.getBoundingClientRect(), want = r.height > innerHeight * .45 ? innerHeight * .1 : innerHeight * .2; window.scrollTo(0, Math.max(0, window.scrollY + r.top - want)); }
  }
  setTimeout(() => { if(TOUR === T && T.steps[T.i] === st) tourPlace(st); }, st.dial ? 420 : 90);
}
function tourPlace(st){
  const hole = $('#tour-hole'), card = $('#tour-card'); if(!hole || !card || !TOUR) return;
  const el = tourEl(st), vw = innerWidth, vh = innerHeight, P = 6, cs = getComputedStyle(document.body);
  const top0 = parseFloat(cs.paddingTop) || 20, sb = Math.max(0, (parseFloat(cs.paddingBottom) || 96) - 96);
  let r = el ? el.getBoundingClientRect() : null;
  if(r && (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh)) r = null;
  if(r){
    const x = Math.max(4, r.left - P), y = Math.max(4, r.top - P), w = Math.min(vw - 4, r.right + P) - x, h = Math.min(vh - 4, r.bottom + P) - y;
    Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: el.classList.contains('fab') ? '50%' : '16px' });
    hole.classList.remove('none');
  } else { Object.assign(hole.style, { left: vw / 2 + 'px', top: vh / 2 + 'px', width: '0px', height: '0px' }); hole.classList.add('none'); }
  const T = TOUR, last = T.i === T.steps.length - 1, lastK = st.k === st.n - 1;
  card.innerHTML = `<div class="tour-in"><div class="row between" style="gap:8px"><span class="xs mut tour-crumb">${st.tp.e} ${esc(st.tp.t)} · ${st.k + 1}/${st.n}</span><button class="xbtn sm" data-tour="exit" aria-label="Esci dal tutorial">✕</button></div>
    ${st.big ? `<div class="tour-big">${st.big}</div>` : ''}<b class="tour-t">${st.t}</b><div class="sm tour-x">${st.x}</div>
    ${st.n > 1 ? `<div class="tour-dots">${Array.from({ length: st.n }, (_, j) => `<i class="${j === st.k ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:14px">${T.i > 0 ? '<button class="btn sm" data-tour="back">← Indietro</button>' : ''}<button class="btn pri sm grow" data-tour="next">${last ? 'Fine 🎉' : lastK ? 'Prossimo argomento →' : 'Avanti →'}</button></div>
    ${lastK ? '' : '<button class="btn ghost sm full tour-skip" data-tour="skip">Salta questa parte ⏭</button>'}</div>`;
  const ch = card.offsetHeight;
  let top;
  if(!r) top = (vh - ch) / 2;
  else if(r.bottom + P + 12 + ch < vh - 12 - sb) top = r.bottom + P + 12;
  else if(r.top - P - 12 - ch > top0) top = r.top - P - 12 - ch;
  else top = Math.max(top0, vh - ch - 16 - sb);
  card.style.top = top + 'px';
  card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  if(st.demo === 'swipe' && el) setTimeout(() => { if(!TOUR || TOUR.steps[TOUR.i] !== st) return; el.classList.add('swiping', 'snap', 'tour-demo'); requestAnimationFrame(() => el.style.setProperty('--dx', -ROWOPEN + 'px')); }, 700);
}
function tourDemoOff(){ document.querySelectorAll('#app .item.tour-demo').forEach(x => { x.classList.remove('tour-demo'); x.style.setProperty('--dx', '0px'); setTimeout(() => x.classList.remove('swiping', 'snap'), 260); }); }
function tourGo(j){ if(!TOUR) return; if(j >= TOUR.steps.length) return tourEnd(true); TOUR.i = j; tourShow(); }
function tourEnd(done){
  const T = TOUR; if(!T) return; TOUR = null;
  tourDemoOff(); closeDial();
  const t = $('#tour'); if(t){ t.id = ''; t.classList.add('out'); setTimeout(() => t.remove(), 260); }
  const b = T.back; TAB = b.TAB; listKind = b.listKind; listCat = b.listCat; listGroup = b.listGroup; listQ = b.listQ; listFilter = b.listFilter; viewMonth = b.viewMonth;
  ANIM = 'u'; render(); window.scrollTo(0, 0);
  if(done) setTimeout(() => celebrate('🎓', 'Tutorial finito!', 'Ora sai usare Resto.<br>Lo ritrovi in ⚙️ quando vuoi.', '', { burst: true, ms: 2300 }), 200);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tour]'); if(!b || !TOUR) return;
  const a = b.dataset.tour, T = TOUR;
  if(a === 'next'){ T.dir = 1; tourGo(T.i + 1); }
  else if(a === 'back'){ if(T.i > 0){ T.dir = -1; T.i--; tourShow(); } }
  else if(a === 'skip'){ T.dir = 1; const tp = T.steps[T.i].tp; let j = T.i; while(j < T.steps.length && T.steps[j].tp === tp) j++; tourGo(j); }
  else tourEnd(false);
});
addEventListener('resize', () => { if(TOUR) tourPlace(TOUR.steps[TOUR.i]); });

viewMonth = ym(new Date());
render();
if(DATA_BROKEN) refreshAlert();
if(!S.autoFrom || window.AUTO_FROM_NEW){ S.autoFrom = S.autoFrom || todayStr(); window.AUTO_FROM_NEW = false; save(); }  // salvo subito da quando chiedere conferma
whenUnlocked(autoAsk, 1300);
whenUnlocked(bdayAsk, 1700);
whenUnlocked(goalAsk, 2100);
{
  if(FRESH){ UI.v3 = 1; UI.newsSeen = NEWS_V; saveUI(); whenUnlocked(welcomeForm, 450); }
  else if(newsPending()){ UI.v3 = 1; saveUI(); whenUnlocked(() => { if(!$('#modal') && !TOUR) newsShow(); }, 350); }
  else if(!UI.v3){ UI.v3 = 1; saveUI(); whenUnlocked(() => toast('✨ Ora mi chiamo <b>Resto</b>! Il tutorial guidato è in ⚙️', 4500), 500); }
}
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && !TOUR){ render(); setTimeout(autoAsk, 800); BDAY_T = setTimeout(bdayAsk, 1400); GOAL_T = setTimeout(goalAsk, 1900); } });
// Resto aperto in due schede (es. sul computer): se l'altra salva, ricarico i dati invece di sovrascriverli
addEventListener('storage', e => {
  if(RESTORING || !e.key || ![keyOf(PROF.cur), PKEY, UKEY].includes(e.key)) return;
  if(document.querySelector('.modal-bg')){ toast('🔄 Hai cambiato qualcosa in un\'altra scheda: chiudi questa finestra e ricarico i dati', 5000); return; }
  location.reload();
});
if('serviceWorker' in navigator && location.protocol === 'https:'){ navigator.serviceWorker.register('sw.js').catch(() => {}); }
