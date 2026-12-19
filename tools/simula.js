// Simulatore di bilanciamento: fa giocare partite intere fra i 6 clan guidati dall'IA, senza ritardi né server.
// Uso: node tools/simula.js [partite=200] [difficoltà=difficile]
// "difficile" dà a tutti i clan prestigio pieno, quindi è il confronto più neutro fra le fazioni.
const { Game, MAP, FACTIONS } = require('../server/game');
const { aiStep } = require('../server/ai');
const HEX = MAP.hexes;
const N = +process.argv[2] || 200, DIFF = process.argv[3] || 'difficile';
// MESCOLA=1: a ogni partita le capitali vengono assegnate a caso ai clan, per separare il peso della posizione da quello delle abilità
const MIX = !!process.env.MESCOLA;
const HOMES = Object.fromEntries(Object.entries(FACTIONS).map(([f, x]) => [f, x.home]));
const homeName = Object.fromEntries(Object.entries(HOMES).map(([f, c]) => [c.join(), HEX[MAP.nearest(c[0], c[1])].name]));
const byHome = {};
console.error = () => {}; // tace gli errori dell'IA durante le simulazioni (vengono contati sotto)

Game.prototype.scheduleAI = function (p) { this._next = p; };
const F = Object.keys(FACTIONS);
const stat = Object.fromEntries(F.map(f => [f, { wins: 0, kyoto: 0, prestige: 0, terr: 0, castles: 0, koku: 0, alive: 0, kyotoHeld: 0, res: {}, startTerr: {} }]));
// fonti del prestigio e conteggio delle azioni, per clan
const src = Object.fromEntries(F.map(f => [f, {}])), acts = Object.fromEntries(F.map(f => [f, {}]));
const origAct = Game.prototype.act, origBegin = Game.prototype.beginTurn;
Game.prototype.act = function (token, a) {
  const p = this.players.find(x => x.token === token), before = p.prestige, k0 = p.koku;
  origAct.call(this, token, a);
  const key = a.type === 'goods' ? 'goods-' + a.side : a.type;
  acts[p.faction][key] = (acts[p.faction][key] || 0) + 1 / N;
  src[p.faction][key] = (src[p.faction][key] || 0) + (p.prestige - before) / N;
};
Game.prototype.beginTurn = function () {
  const p = this.current(), before = p.prestige;
  origBegin.call(this);
  src[p.faction].rendita = (src[p.faction].rendita || 0) + (p.prestige - before) / N;
};
let rounds = 0, kyotoWins = 0, aiErrors = 0;
for (let n = 0; n < N; n++) {
  if (MIX) { const hs = Object.values(HOMES).sort(() => Math.random() - 0.5); Object.keys(FACTIONS).forEach((f, i) => (FACTIONS[f].home = hs[i])); }
  const g = new Game('SIM' + n); g.difficulty = DIFF; g.start(null);
  // territori iniziali di ogni clan: terreno
  for (const p of g.players) for (const h of g.owned(p)) { const s = stat[p.faction].startTerr; const k = HEX[h].terrain; s[k] = (s[k] || 0) + 1 / N; }
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 5000) {
    const p = g._next; g._next = null;
    if (!p) break;
    let steps = 0;
    try { while (g.phase === 'playing' && g.current() === p && aiStep(g, p, HEX, MAP) && steps++ < 200); }
    catch (e) { aiErrors++; p.hand.length = Math.min(p.hand.length, 5); g.endTurn(p); }
    if (g.phase === 'playing' && g.current() === p && !g._next) { try { g.endTurn(p); } catch (_) { p.hand.length = 5; g.endTurn(p); } }
    for (const R of [5, 10, 15]) if (g.round === R && g.turnIdx === 0 && !g['_snap' + R]) { g['_snap' + R] = 1; for (const q of g.players) { const s = (stat[q.faction].snap ||= {}); s[R] = (s[R] || [0, 0]); s[R][0] += g.owned(q).length / N; s[R][1] += q.prestige / N; } }
    if (g.round >= 3) for (const q of g.players) if (g.terr[MAP.kyoto].owner === q.token && g.current() === q) stat[q.faction].kyotoHeld += 1 / N;
  }
  rounds += g.round;
  const w = g.players.find(p => p.token === g.winner);
  if (w) { const hn = homeName[FACTIONS[w.faction].home.join()]; byHome[hn] = (byHome[hn] || 0) + 1; }
  if (w) { stat[w.faction].wins++; if (g.terr[MAP.kyoto].owner === w.token) { stat[w.faction].kyoto++; kyotoWins++; } }
  for (const p of g.players) {
    const s = stat[p.faction], own = g.owned(p);
    s.prestige += p.prestige / N; s.terr += own.length / N; s.castles += own.filter(h => g.terr[h].castle).length / N; s.koku += p.koku / N;
    for (const [k, v] of Object.entries(g.res(p))) s.res[k] = (s.res[k] || 0) + v / N;
  }
}
const pct = x => (100 * x / N).toFixed(1).padStart(5) + '%';
console.log(`${N} partite (${DIFF}), round medio ${(rounds / N).toFixed(1)}, vittorie a Kyōto ${pct(kyotoWins)}, errori IA ${aiErrors}`);
console.log('clan        vittorie  (Kyōto)  prestigio terr castelli koku | legna pietra ferro oro | terreni iniziali');
for (const f of F) {
  const s = stat[f];
  const st = Object.entries(s.startTerr).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
  console.log(`${f.padEnd(10)} ${pct(s.wins)} ${pct(s.kyoto)}   ${s.prestige.toFixed(1).padStart(6)} ${s.terr.toFixed(1).padStart(5)} ${s.castles.toFixed(1).padStart(6)} ${s.koku.toFixed(0).padStart(5)} | ${['legna', 'pietra', 'ferro', 'oro'].map(k => (s.res[k] || 0).toFixed(0).padStart(5)).join(' ')} | ${st}`);
}
console.log('\nprestigio per fonte (media a partita)');
for (const f of F) console.log(f.padEnd(10), Object.entries(src[f]).filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
console.log('\nazioni per partita');
for (const f of F) console.log(f.padEnd(10), Object.entries(acts[f]).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
console.log('\nvittorie per capitale di partenza:', Object.entries(byHome).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v).trim()}`).join(', '));
console.log('\nterritori / prestigio all\'inizio dei round 5, 10, 15');
for (const f of F) console.log(f.padEnd(10), [5, 10, 15].map(R => { const x = stat[f].snap?.[R] || [0, 0]; return `${x[0].toFixed(1).padStart(5)} / ${x[1].toFixed(0).padStart(3)}`; }).join('   '));
