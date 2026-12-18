# La vecchia demo di The Lighthouse (recuperata)

Questa è la demo che era online su https://the-lighthouse-app.vercel.app (ultimo aggiornamento: maggio 2026).
Il suo repository GitHub non esiste più, quindi l'abbiamo scaricata direttamente dal sito il 18 dicembre 2026.

## Cosa c'è in questa cartella

| Cartella | Cosa contiene |
|---|---|
| `sito-originale/` | Il sito esattamente come era online. Si può ripubblicare così com'è. |
| `codice-leggibile/app-formattata.js` | Lo stesso codice, solo "messo in ordine" per poterlo leggere. Il codice dell'app vera inizia circa alla riga 9370 (prima c'è React). |
| `codice-leggibile/logo.png` | Il logo (la T gotica) estratto dal sito. |
| `screenshot/` | Le foto di ogni schermata, viste da telefono. |

**Nota importante:** il sito online è la versione "compilata" (già impacchettata per il browser), non i file originali su cui si lavorava. Il codice leggibile funziona come riferimento, ma i nomi delle variabili sono diventati lettere a caso. Per questo conviene **rifare** le schermate nella nuova app React, prendendo questa demo come modello, invece di copiarla pezzo per pezzo.

## Com'è fatta: lo stile

- Sfondo color carta (#eceae3), schede bianche, testo quasi nero. Niente colori accesi: tutto bianco e nero.
- Caratteri: **Bebas Neue / Anton** per i titoli grandi (es. "FIND YOUR NEXT INK"), **Playfair Display** corsivo per i sottotitoli eleganti, **Outfit** per il testo normale.
- Barra in basso con 6 icone: Home, Artists, Map, Merch, Admin, Settings.
- Testi quasi tutti in inglese (alcuni pezzi in italiano, come "Come arrivare").

## Le schermate, una per una

### 1. Home (`screenshot/01-home.png`)
- In alto: logo + "THE LIGHTHOUSE" e il pulsante Instagram.
- Grande titolo "FIND YOUR NEXT INK", con "4.8 ★ · 800+ artisti nel mondo" e il pulsante **EXPLORE ARTISTS**.
- **Top Rated This Season**: le schede degli artisti migliori, con cuore per salvarli tra i preferiti.
- **Voices of the Culture**: recensioni dei clienti che scorrono di lato.
- Riquadro "Non siamo solo un elenco…" con il pulsante **SHOP THE MERCH**.
- **From Our Community**: 4 pagine Instagram di tatuaggi (oldschooltattz, irezumiartist, neotradtattz, artesobscurae_official).
- 4 riquadri del marchio (qualità, design ispirati ai tatuaggi, spedizioni, community).
- Piè di pagina con logo, link (Shop, About, FAQ, Contatti, Termini, Privacy) e indirizzo di Trieste.

### 2. Artists (`screenshot/02-artists.png`)
- Barra di ricerca: "cerca artista, città o stile".
- Filtri a pillole per stile: All, Irezumi, Neo-trad, Blackwork, Fine line, ecc.
- Elenco di schede: foto di copertina, avatar, nome con spunta di verificato, stile, città, prezzo ($, $$, $$$), stelle e numero di recensioni.

### 3. Profilo artista (`screenshot/07-profilo-artista.png`)
- Copertina grande, pulsante indietro e cuore preferiti.
- Nome, @instagram, stile, città.
- Tre riquadri: voto, numero recensioni, fascia di prezzo.
- Etichette (es. Bodysuit, Hand-poke, Dragons) e biografia.
- Pulsante **BOOK A SESSION** (apre un link esterno, tipo Calendly), pulsanti Instagram e sito web.
- **Come arrivare**: apre Google Maps sull'indirizzo dello studio.
- **Portfolio**: griglia di foto dei lavori.
- **Reviews**: le recensioni. Il pulsante "+ Write a review" c'era ma **non faceva niente** (era solo grafica).

### 4. Map (`screenshot/03-map.png`)
- Mappa vera (libreria Leaflet) con un segnaposto per ogni artista, filtrabile per stile.
- Sotto, la lista degli artisti con il pulsante per avere le indicazioni.
- (Nello screenshot la mappa è grigia solo perché il nostro computer di prova non poteva scaricare le immagini della mappa.)

### 5. Merch (`screenshot/04-merch.png`)
- Negozio delle magliette The Lighthouse (Dawn of Light, Hannya, Rebel, Omertà, Heritage, Original, Sinner).
- Ogni prodotto ha foto, prezzo e "QUICK BUY", che porta al sito thelighthouseapparel.com. Non si paga nell'app.

### 6. Admin (`screenshot/05-admin.png`)
- Pannello per **aggiungere, modificare ed eliminare** artisti e prodotti del merch.
- Per ogni artista: nome, città, stile, voto, prezzo, Instagram, foto profilo e copertina, indirizzo, latitudine e longitudine per la mappa, link prenotazione, sito web, etichette, bio.
- Pulsante "Reset to demo data" per tornare ai dati iniziali.
- **Attenzione:** le modifiche venivano salvate **solo nel telefono di chi le faceva** (memoria del browser), non su un server. Chiunque apriva il sito vedeva il pannello Admin, senza password.

### 7. Settings (`screenshot/06-settings.png`)
- Interruttori per cookie di analisi, cookie di marketing, notifiche push e **modalità scura**.
- Link a Instagram, negozio, Cookie Policy, Privacy Policy, Contatti.
- In fondo il logo e "v1.0 · Made for ink lovers".

## Cosa non c'era (era solo finto)

- Nessun database: 6 artisti inventati (Kenji Tanaka, Lola Vega, Dmitri Volkov, Mia Carter, Rocco Bianchi, Aroha Ngata) scritti dentro il codice.
- Nessun login, nessuna recensione vera, nessuna prenotazione vera.
- Notifiche e cookie erano solo interruttori, senza effetto reale.

## Cosa portare nella nuova app React (The-Lighthouse-App)

La nuova app ha già: Home, ricerca artisti, profilo artista, account con login, recensioni vere e database Supabase. Dalla demo mancano ancora:

1. **Lo stile grafico** (colori carta/nero, i tre caratteri, le schede con copertina): è la cosa che dà più "faccia" all'app.
2. **La mappa** degli artisti con filtro per stile.
3. **I preferiti** (cuore sulle schede).
4. **"Come arrivare"** e **"Book a session"** nel profilo.
5. **Il merch** con link al negozio esterno.
6. **Le impostazioni** con modalità scura.
7. **L'Admin**, ma questa volta protetto da password e salvato su Supabase, non nel telefono.
8. Le sezioni della Home: recensioni della community, pagine Instagram partner, piè di pagina.
