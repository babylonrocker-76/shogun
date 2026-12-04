const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const { Game, GameError, MAP, FACTIONS, CARDS } = require('./game');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/health', (_, res) => res.json({ ok: true }));
app.get('/api/cards', (_, res) => res.json(CARDS));

const server = http.createServer(app);
const io = new Server(server);
const games = new Map(); // code -> Game

const newCode = () => { let c; do { c = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5); } while (games.has(c)); return c; };

function broadcast(game) {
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
    const g = code && games.get(code);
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
  socket.on('leave', wrap(() => {
    const g = games.get(socket.data.code);
    if (g && g.tutorial) { g.phase = 'ended'; games.delete(g.code); }
    else if (g) { g.removePlayer(socket.data.token); if (!g.players.length) games.delete(g.code); else broadcast(g); }
    socket.leave(socket.data.code); socket.data.code = null;
    socket.emit('state', null); broadcastRooms();
  }));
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
