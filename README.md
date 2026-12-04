# Shōgun · L'ascesa dei Daimyo

Gioco da tavolo multiplayer (1–4 giocatori, ognuno nel proprio browser) ambientato nel Giappone feudale.
Regole e fazioni: vedi [GAME_DESIGN.md](GAME_DESIGN.md).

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
4. Se ricarichi la pagina rientri automaticamente nella tua partita.

## Struttura
- `server/map.js` – contorno del Giappone e generazione della griglia esagonale
- `server/data.js` – fazioni, eroi, carte
- `server/game.js` – regole di gioco (autoritative sul server)
- `server/index.js` – Express + Socket.io (stanze, sincronizzazione in tempo reale)
- `public/` – client web (SVG, nessun framework)
- `server/selftest.js` – test con 4 giocatori simulati (`npm test` con il server avviato)

Le partite sono in memoria: riavviando il container si perdono.
