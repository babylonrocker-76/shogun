# Shōgun · L'ascesa dei Daimyo

Gioco da tavolo multiplayer (1–4 giocatori, ognuno nel proprio browser) ambientato nel Giappone feudale.
Regole e fazioni: vedi [GAME_DESIGN.md](GAME_DESIGN.md).

![Schermata iniziale](docs/img/home.jpg)

| Scelta del clan | In partita |
|---|---|
| ![Scelta del clan con i ritratti degli eroi](docs/img/clan.jpg) | ![Mappa del Giappone a esagoni, pannello carte e barra laterale](docs/img/partita.jpg) |
| **Partita guidata** | **Compendio delle carte** |
| ![Tutorial con suggerimenti sull'interfaccia](docs/img/tutorial.jpg) | ![Carte degli eroi e delle truppe](docs/img/carte.jpg) |

## Avvio con Docker
```bash
docker compose up -d --build
```
Apri http://localhost:3000. Gli altri giocatori della stessa rete usano http://IP-DEL-TUO-PC:3000.

## Avvio senza Docker
```bash
npm install
npm start
```

## Come si gioca
1. Inserisci il nome, crea una stanza e condividi il codice di 5 caratteri.
2. Ognuno sceglie un clan; chi ha creato la stanza preme **Inizia**.
3. Sulla mappa: **rotella** = zoom, **trascina** = sposta, **click** su una tua pedina per selezionarla, poi click su un esagono e scegli l'azione nel pannello a destra (cliccare due volte un esagono evidenziato in giallo = muovi).
4. Prima volta? Premi **Partita guidata (tutorial)** nella schermata iniziale: giochi da solo con il Clan Hayabusa contro i clan dell'IA e una guida passo passo spiega mappa, carte, azioni, mercato, scambi e vittoria.
5. **Difficoltà dell'IA**: nella stanza, chi l'ha creata sceglie *Facile* (predefinita), *Normale* o *Difficile*. Vale per i clan non scelti dai giocatori.
6. **La mano** è un ventaglio di carte in fondo alla mappa: passa il mouse per sollevarle, clicca per aprire il menu o fai doppio clic per giocarle, arruolarle o equipaggiarle subito. La barra laterale scorre come un'unica colonna, senza riquadri annidati.
7. **Caserma del castello**: selezionando un tuo castello puoi addestrare truppe di guarnigione del tipo scelto o forgiare la carta truppa corrispondente.
8. **Battaglie**: ogni scontro che ti riguarda (anche quando è l'IA ad attaccarti) apre un pannello con le due armate, eroi, carte al seguito, ogni bonus voce per voce, il lancio dei dadi, l'esito, le perdite e il bottino, con tamburi taiko ed effetti sonori di vittoria, sconfitta e bottino.
9. Se ricarichi la pagina rientri automaticamente nella tua partita.
10. **🔊 Suono**: musica zen di sottofondo (koto, shakuhachi, campana del tempio) ed effetti per le azioni principali, tutti generati in tempo reale dal browser con la Web Audio API: nessun file audio, nessuna licenza. Il pulsante 🔊 regola musica ed effetti o silenzia tutto, e la scelta viene ricordata.
11. **💾 Salva ed esci** (in alto, accanto a «Fine turno») salva la partita e la chiude per tutti. Nella schermata iniziale compare **Partite salvate**: ognuno rientra con un clic nel proprio clan, dallo stesso browser con cui giocava. La partita viene anche salvata automaticamente a ogni mossa, quindi sopravvive a un riavvio del server.

## Struttura
- `tools/build_map.py` – genera `public/img/map.jpg` e `server/mapdata.json` da dati di elevazione reali (AWS Terrain Tiles, formato Terrarium, zoom 8)
- `server/map.js` – nomi delle province e dei mari, terreni, adiacenze degli esagoni
- `server/data.js` – fazioni, eroi, carte
- `server/game.js` – regole di gioco (autoritative sul server)
- `server/index.js` – Express + Socket.io (stanze, sincronizzazione in tempo reale)
- `public/tutorial.js` – passi della partita guidata
- `public/audio.js` – musica generativa ed effetti sonori (Web Audio API)
- `public/battle.js` – pannello pop-up delle battaglie (armate, bonus, dadi, esito, bottino)
- `public/` – client web (SVG, nessun framework); font Yuji Syuku e Shippori Mincho (SIL OFL) in `public/fonts/`, ridotti con `tools/subset_fonts.py`
- `server/selftest.js` – test con 4 giocatori simulati (`npm test` con il server avviato)

Le partite salvate stanno in `saves/` (in Docker nel volume `shogun-saves`, montato su `/app/saves`), quindi restano anche dopo un riavvio o una ricostruzione del container. Per cancellarle tutte: `docker compose down -v`.

## Rigenerare la mappa
Serve solo se vuoi cambiare stile o dimensione degli esagoni (richiede Python 3 con numpy e Pillow):
```bash
mkdir tiles && cd tiles
for x in $(seq 219 232); do for y in $(seq 91 105); do curl -s -o 8_${x}_${y}.png https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/$x/$y.png; done; done
cd .. && python3 tools/build_map.py tiles .
```
Dati di elevazione: Mapzen/AWS Terrain Tiles (SRTM, GMTED, ETOPO1 e altre fonti pubbliche).
