const path = require('path');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const express = require('express');
const { Server } = require('socket.io');
const { Game, GameError, MAP, FACTIONS, CARDS } = require('./game');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/health', (_, res) => res.json({ ok: true }));
app.get('/api/cards', (_, res) => res.json(CARDS));
app.get('/api/factions', (_, res) => res.json(FACTIONS));

const server = http.createServer(app);
const io = new Server(server);
const games = new Map(); // code -> Game

// ---------- salvataggi su disco (in Docker: volume /app/saves) ----------
const SAVE_DIR = process.env.SAVE_DIR || path.join(__dirname, '..', 'saves');
fs.mkdirSync(SAVE_DIR, { recursive: true });
const saveFile = code => path.join(SAVE_DIR, code.replace(/[^A-Z0-9]/g, '') + '.json');
function saveGame(g) {
  if (g.phase !== 'playing') return;
  const data = { savedAt: Date.now(), game: g.toJSON() };
  const f = saveFile(g.code), tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, f);
}
function deleteSave(code) { try { fs.unlinkSync(saveFile(code)); } catch (_) {} }
function loadSave(code) {
  try { return JSON.parse(fs.readFileSync(saveFile(code), 'utf8')); } catch (_) { return null; }
}
// salvataggio automatico, al massimo una volta ogni 2 secondi per partita
const autosaveTimers = new Map();
function autosave(g) {
  if (g.phase === 'ended') { deleteSave(g.code); return; }
  if (g.phase !== 'playing' || autosaveTimers.has(g.code)) return;
  autosaveTimers.set(g.code, setTimeout(() => { autosaveTimers.delete(g.code); if (games.get(g.code) === g) { try { saveGame(g); } catch (e) { console.error('Salvataggio fallito', e); } } }, 2000));
}
// partite salvate in cui il giocatore (token) è presente
function savesFor(token) {
  const out = [];
  for (const f of fs.readdirSync(SAVE_DIR)) {
    if (!f.endsWith('.json')) continue;
    const d = loadSave(f.slice(0, -5));
    if (!d || !d.game.players.some(p => p.token === token && !p.ai)) continue;
    const g = d.game;
    out.push({ code: g.code, savedAt: d.savedAt, round: g.round, tutorial: !!g.tutorial, live: games.has(g.code),
      players: g.players.map(p => ({ name: p.name, faction: p.faction, ai: !!p.ai, me: p.token === token })) });
  }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}
// carica in memoria una partita salvata (se non è già in corso)
function restore(code, token) {
  let g = games.get(code);
  if (g) return g.players.some(p => p.token === token) ? g : null;
  const d = loadSave(code);
  if (!d || !d.game.players.some(p => p.token === token && !p.ai)) return null;
  g = Game.fromJSON(d.game);
  g.onChange = () => broadcast(g);
  games.set(code, g);
  g.addLog(`💾 Partita ripresa (round ${g.round}).`);
  g.resume();
  return g;
}

const newCode = () => { let c; do { c = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5); } while (games.has(c) || fs.existsSync(saveFile(c))); return c; };

function broadcast(game) {
  autosave(game);
  for (const s of io.sockets.sockets.values()) if (s.data.code === game.code) s.emit('state', game.view(s.data.token));
  broadcastRooms();
}
function roomsList() {
  return [...games.values()].filter(g => !g.tutorial).map(g => ({ code: g.code, phase: g.phase, players: g.players.map(p => p.name), factions: g.players.map(p => p.faction) }));
}
function broadcastRooms() { io.emit('rooms', roomsList()); }

io.on('connection', socket => {
  socket.emit('static', { map: MAP, factions: FACTIONS, cards: CARDS });
  socket.emit('rooms', roomsList());

  const wrap = fn => (...args) => {
    try { fn(...args); } catch (e) {
      if (e instanceof GameError) socket.emit('toast', e.message); else { console.error(e); socket.emit('toast', 'Errore interno del server.'); }
    }
  };
  const game = () => { const g = games.get(socket.data.code); if (!g) throw new GameError('Non sei in una stanza.'); return g; };

  socket.on('hello', wrap(({ token, code }) => {
    socket.data.token = token && /^[a-f0-9]{32}$/.test(token) ? token : crypto.randomBytes(16).toString('hex');
    socket.emit('session', { token: socket.data.token });
    socket.emit('saves', savesFor(socket.data.token));
    // dopo un riavvio del server la partita viene ricaricata dal salvataggio
    const g = typeof code === 'string' && /^[A-Z0-9]{5}$/.test(code) && restore(code, socket.data.token);
    if (g && g.players.some(p => p.token === socket.data.token)) {
      socket.data.code = code; socket.join(code);
      g.players.find(p => p.token === socket.data.token).connected = true;
      broadcast(g);
    }
  }));
  socket.on('create', wrap(({ name }) => {
    const g = new Game(newCode());
    g.onChange = () => broadcast(g);
    games.set(g.code, g);
    g.addPlayer(socket.data.token, name);
    socket.data.code = g.code; socket.join(g.code);
    broadcast(g);
  }));
  // Partita tutorial: un solo giocatore (Clan Hayabusa) contro i clan dell'IA, avviata subito
  socket.on('tutorial', wrap(({ name }) => {
    const g = new Game(newCode());
    g.tutorial = true;
    g.onChange = () => broadcast(g);
    games.set(g.code, g);
    g.addPlayer(socket.data.token, name);
    g.pickFaction(socket.data.token, 'hayabusa');
    g.start(socket.data.token);
    socket.data.code = g.code; socket.join(g.code);
    broadcast(g);
  }));
  socket.on('join', wrap(({ code, name }) => {
    const g = games.get((code || '').toUpperCase().trim());
    if (!g) throw new GameError('Stanza inesistente.');
    g.addPlayer(socket.data.token, name);
    socket.data.code = g.code; socket.join(g.code);
    broadcast(g);
  }));
  socket.on('saves', wrap(() => socket.emit('saves', savesFor(socket.data.token))));
  socket.on('resume', wrap(({ code } = {}) => {
    if (typeof code !== 'string' || !/^[A-Z0-9]{5}$/.test(code)) throw new GameError('Salvataggio non valido.');
    const g = restore(code, socket.data.token);
    if (!g) throw new GameError('Salvataggio non trovato o non sei tra i suoi giocatori.');
    g.players.find(p => p.token === socket.data.token).connected = true;
    socket.data.code = g.code; socket.join(g.code);
    broadcast(g);
  }));
  socket.on('deleteSave', wrap(({ code } = {}) => {
    if (typeof code !== 'string' || !/^[A-Z0-9]{5}$/.test(code)) return;
    const d = loadSave(code);
    if (d && d.game.players.some(p => p.token === socket.data.token && !p.ai) && !games.has(code)) deleteSave(code);
    socket.emit('saves', savesFor(socket.data.token));
  }));
  // Salva ed esci: la partita viene salvata e chiusa per tutti; si riprende dalla schermata iniziale
  socket.on('saveExit', wrap(() => {
    const g = game(); const p = g.player(socket.data.token);
    if (g.phase !== 'playing') throw new GameError('Non c\'è una partita in corso da salvare.');
    g.addLog(`💾 ${p.name} salva la partita.`);
    clearTimeout(autosaveTimers.get(g.code)); autosaveTimers.delete(g.code);
    saveGame(g);
    g.phase = 'paused'; games.delete(g.code);
    for (const s of io.sockets.sockets.values()) if (s.data.code === g.code) {
      s.leave(g.code); s.data.code = null;
      s.emit('state', null);
      s.emit('toast', s === socket ? 'Partita salvata. La trovi in «Partite salvate».' : `${p.name} ha salvato e chiuso la partita: riprendila da «Partite salvate».`);
      s.emit('saves', savesFor(s.data.token));
    }
    broadcastRooms();
  }));
  socket.on('leave', wrap(() => {
    const g = games.get(socket.data.code);
    if (g && g.tutorial) { g.phase = 'ended'; games.delete(g.code); deleteSave(g.code); }
    else if (g) { g.removePlayer(socket.data.token); if (!g.players.length) games.delete(g.code); else broadcast(g); }
    socket.leave(socket.data.code); socket.data.code = null;
    socket.emit('state', null); broadcastRooms();
  }));
  socket.on('difficulty', wrap(d => { const g = game(); g.setDifficulty(socket.data.token, d); broadcast(g); }));
  socket.on('faction', wrap(f => { const g = game(); g.pickFaction(socket.data.token, f); broadcast(g); }));
  socket.on('start', wrap(() => { const g = game(); g.start(socket.data.token); broadcast(g); }));
  socket.on('act', wrap(a => { const g = game(); g.act(socket.data.token, a || {}); broadcast(g); }));
  socket.on('trade', wrap(a => { const g = game(); g.trade(socket.data.token, a || {}); broadcast(g); }));
  socket.on('chat', wrap(msg => {
    const g = game(); const p = g.player(socket.data.token);
    g.addLog(`💬 ${p.name}: ${String(msg).slice(0, 200)}`); broadcast(g);
  }));
  socket.on('disconnect', () => {
    const g = games.get(socket.data.code);
    if (!g) return;
    const p = g.players.find(x => x.token === socket.data.token);
    if (p) p.connected = false;
    broadcast(g);
    // Le stanze abbandonate vengono chiuse dopo 10 minuti senza giocatori connessi
    setTimeout(() => { if (games.get(g.code) === g && g.players.every(x => !x.connected)) { games.delete(g.code); broadcastRooms(); } }, 10 * 60 * 1000);
  });
});

server.listen(PORT, () => console.log(`Shōgun in ascolto su http://localhost:${PORT}`));
