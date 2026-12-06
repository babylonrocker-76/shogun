// Avviare il server con AI_DELAY=5 per non attendere le mosse dell'IA.
// Test end-to-end: 4 client socket.io creano/entrano in una stanza e giocano turni casuali.
const { io } = require('socket.io-client');
const URL = process.env.URL || 'http://localhost:3000';
const FACTIONS = ['kurogane', 'hayabusa', 'shiranami', 'onikuma'];
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const clients = [];
  for (let i = 0; i < 4; i++) {
    const s = io(URL, { transports: ['websocket'] });
    const c = { s, state: null, toasts: [], i };
    s.on('state', st => (c.state = st)); s.on('toast', m => c.toasts.push(m));
    s.on('static', d => (c.map = d.map));
    await new Promise(r => s.on('connect', r));
    s.emit('hello', {}); await wait(100);
    clients.push(c);
  }
  clients[0].s.emit('create', { name: 'Fabio' }); await wait(200);
  const code = clients[0].state.code;
  for (let i = 1; i < 4; i++) { clients[i].s.emit('join', { code, name: 'P' + i }); await wait(100); }
  clients.forEach((c, i) => c.s.emit('faction', FACTIONS[i])); await wait(200);
  clients[1].s.emit('start'); await wait(100);
  if (!clients[1].toasts.length) throw new Error('un non-host ha potuto avviare');
  clients[0].s.emit('start'); await wait(300);
  if (clients[0].state.phase !== 'playing') throw new Error('partita non avviata: ' + clients[0].toasts);
  console.log('Partita avviata, stanza', code, 'esagoni', clients[0].map.hexes.length);
  let actions = 0, errors = 0, aiWaits = 0;
  for (let turn = 0; turn < 60 && clients[0].state.phase === 'playing'; turn++) {
    const st = clients[0].state;
    const c = clients.find(x => x.state.players[st.turn].me);
    if (!c) { await wait(60); turn--; if (++aiWaits > 3000) throw new Error('IA bloccata'); continue; } // turno di un clan IA
    for (let k = 0; k < 6; k++) {
      const S = c.state, my = S.players.findIndex(p => p.me);
      const pawns = S.pawns.filter(p => p.o === my);
      const pw = pawns[Math.floor(Math.random() * pawns.length)];
      if (!pw) break;
      const adj = c.map.hexes[pw.hex].adj;
      const target = adj[Math.floor(Math.random() * adj.length)];
      const t = S.territories[target];
      const me = S.players[my];
      let a;
      if (me.hand.length && Math.random() < 0.3) a = { type: 'play', idx: 0, pawnId: pw.id };
      else if (t.fog) a = { type: 'explore', pawnId: pw.id, hex: target };
      else if (t.o == null && S.submitCosts?.[target] <= me.koku) a = { type: 'submit', hex: target };
      else if (t.o !== my) a = { type: Math.random() < 0.3 ? 'raid' : 'conquer', pawnId: pw.id, hex: target };
      else if (S.reach?.[pw.id]?.length) a = { type: 'move', pawnId: pw.id, hex: S.reach[pw.id][0] };
      else a = { type: 'goods', res: 'legna', qty: 1, side: 'buy' };
      const before = c.toasts.length;
      c.s.emit('act', a); await wait(25); actions++;
      if (c.toasts.length > before) errors++;
    }
    // scarta fino al limite e passa
    while (c.state.players.find(p => p.me).hand.length > 5) { c.s.emit('act', { type: 'discard', idx: 0 }); await wait(20); }
    c.s.emit('act', { type: 'end' }); await wait(40);
  }
  // scambio: il giocatore 0 offre la prima carta al giocatore 1 in cambio di 1 koku
  if (clients[0].state.phase === 'playing') {
    const S0 = clients[0].state, me0 = S0.players.findIndex(p => p.me);
    const c1 = clients.find(c => c !== clients[0]); const idx1 = c1.state.players.findIndex(p => p.me);
    if (!S0.players[me0].hand.length) { clients[0].s.emit('act', { type: 'end' }); }
    const card = clients[0].state.players[me0].hand[0];
    clients[0].s.emit('trade', { type: 'offer', to: idx1, give: [0], giveKoku: 0, askKoku: 1 }); await wait(80);
    const off = c1.state.offers.find(o => o.from === me0);
    if (!off) throw new Error('offerta non ricevuta: ' + clients[0].toasts.slice(-1));
    c1.s.emit('trade', { type: 'respond', id: off.id, accept: true }); await wait(80);
    const last = (clients[0].state.log.slice().reverse().find(l => l.msg.includes('Scambio concluso') || l.msg.includes('rifiuta lo scambio')) || { msg: 'nessuno' }).msg;
    if (!last.includes('Scambio concluso')) throw new Error('scambio fallito: ' + last + ' | ' + clients[0].toasts.slice(-2) + ' | ' + c1.toasts.slice(-2) + ' | fase ' + clients[0].state.phase);
    console.log('Scambio OK:', last);
  }
  const fin = clients[0].state;
  console.log(`Round ${fin.round}, ${actions} azioni (${errors} rifiutate dal server come previsto dalle regole).`);
  for (const p of fin.players) console.log(` ${p.name.padEnd(6)} ${p.faction.padEnd(10)} prestigio ${p.prestige} koku ${p.koku} territori ${p.territories}`);
  console.log('Ultimi eventi:\n  ' + fin.log.slice(-8).map(l => l.msg).join('\n  '));
  const serverErrors = clients.flatMap(c => c.toasts).filter(t => t.includes('interno'));
  if (serverErrors.length) throw new Error('Errori interni: ' + serverErrors.length);
  console.log('OK');
  process.exit(0);
})().catch(e => { console.error('FALLITO', e); process.exit(1); });
