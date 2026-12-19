// Logica di gioco autoritativa (lato server).
const { buildMap } = require('./map');
const { FACTIONS, CARDS, randomTreasure, MASTER_FIND, randomMasterwork, UNIT_SHORT, UNIT_CARD, CAVALRY, MATCHUP_BONUS, GARRISON, GARRISON_BY_TERRAIN, TERRAIN_DEF, CASTLE, CASTLE_GARRISON, CASTLE_CARDS, GARRISON_MAX, RESOURCES, TERRAIN_YIELD, CAPITAL_YIELD, START_RES, CASTLE_BUILD, RECRUIT_COST, UNIT_COST, GOODS_BASE } = require('./data');
const { aiStep, aiAcceptsTrade } = require('./ai');

const MAP = buildMap();
const HEX = MAP.hexes;
const SHOGUN_PRESTIGE = 30;
const MAX_ROUNDS = 25;
const PRISON_TURNS = 5;
const MAX_PAWNS = 4;

const d6 = () => 1 + Math.floor(Math.random() * 6);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const axialDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;

// Costo di movimento minimo (Dijkstra) con costo per esagono variabile
function paths(start, maxCost, costOf) {
  const best = new Map([[start, 0]]);
  const open = [[0, start]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, id] = open.shift();
    if (c > best.get(id)) continue;
    for (const n of HEX[id].adj) {
      const k = costOf(n);
      if (k == null) continue;
      const nc = c + k;
      if (nc <= maxCost && (!best.has(n) || nc < best.get(n))) { best.set(n, nc); open.push([nc, n]); }
    }
  }
  return best;
}

function bfs(start, maxD, canPass) {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const c = queue.shift();
    if (dist.get(c) >= maxD) continue;
    for (const n of HEX[c].adj) if (!dist.has(n) && (!canPass || canPass(n))) { dist.set(n, dist.get(c) + 1); queue.push(n); }
  }
  return dist;
}

class GameError extends Error { constructor(m) { super(m); this.name = 'GameError'; } }
const fail = m => { throw new GameError(m); };

class Game {
  constructor(code, onChange) {
    this.code = code;
    this.onChange = onChange;
    this.phase = 'lobby';
    this.players = [];
    this.hostToken = null;
    this.log = [];
    this.pawns = [];
    this.nextPawnId = 1;
    this.round = 0;
    this.turnIdx = 0;
    this.winner = null;
    this.difficulty = 'facile';
  }

  // ---------- salvataggio ----------
  // Stato completo e serializzabile in JSON (i Set diventano array); onChange e connessioni non si salvano.
  toJSON() {
    const keys = ['code', 'tutorial', 'difficulty', 'battles', 'phase', 'hostToken', 'log', 'pawns', 'nextPawnId', 'round', 'turnIdx', 'winner', 'terr', 'deck', 'discard', 'market', 'ninja', 'offers', 'prices'];
    const o = Object.fromEntries(keys.map(k => [k, this[k]]));
    o.players = this.players.map(p => ({ ...p, connected: false, explored: [...p.explored] }));
    return o;
  }
  static fromJSON(o) {
    const g = new Game(o.code);
    Object.assign(g, o);
    g.players = o.players.map(p => ({ ...p, connected: !!p.ai, explored: new Set(p.explored) }));
    for (const p of g.players) if (p.ai) g.handicap(p);
    // vecchi salvataggi: Kyōto è sempre visibile a tutti
    if (g.phase !== 'lobby') for (const p of g.players) p.explored.add(MAP.kyoto);
    // vecchi salvataggi: le carte rimaste sul banco del mercato tornano nel cimitero
    if (g.market?.length) { g.discard = [...(g.discard || []), ...g.market]; g.market = []; }
    return g;
  }
  // Riprende la partita dopo il caricamento: se tocca a un clan dell'IA, riparte a giocare.
  resume() { const p = this.current(); if (this.phase === 'playing' && p?.ai) this.scheduleAI(p); }

  // ---------- lobby ----------
  addPlayer(token, name) {
    let p = this.players.find(x => x.token === token);
    if (p) { p.name = name || p.name; return p; }
    if (this.phase !== 'lobby') fail('La partita è già iniziata.');
    if (this.players.length >= 4) fail('La stanza è piena (massimo 4 daimyo).');
    p = { token, name: (name || 'Daimyo').slice(0, 20), faction: null, connected: true, koku: 0, prestige: 0, hand: [], equip: [], army: [], explored: new Set(), ap: 0, flags: {} };
    this.players.push(p);
    if (!this.hostToken) this.hostToken = token;
    this.addLog(`${p.name} entra nella stanza.`);
    return p;
  }
  removePlayer(token) {
    if (this.phase !== 'lobby') return;
    this.players = this.players.filter(p => p.token !== token);
    if (this.hostToken === token) this.hostToken = this.players[0]?.token || null;
  }
  // Svantaggio dei clan IA ai livelli facile e normale: guadagnano solo una parte del prestigio (metà a facile, il 60% a normale).
  handicap(p) {
    const g = this; let raw = p.prestige || 0, frac = 0;
    Object.defineProperty(p, 'prestige', { enumerable: true, configurable: true, get: () => raw,
      set: n => { const d = n - raw; if (d <= 0) { raw = n; return; } frac += d * ({ facile: 0.5, normale: 0.6 }[g.difficulty] || 1); const add = Math.floor(frac); frac -= add; raw += add; } });
  }
  setDifficulty(token, d) {
    if (this.phase !== 'lobby') fail('La partita è già iniziata.');
    if (token !== this.hostToken) fail('Solo chi ha creato la stanza sceglie la difficoltà.');
    if (!['facile', 'normale', 'difficile'].includes(d)) fail('Difficoltà sconosciuta.');
    this.difficulty = d;
  }
  pickFaction(token, faction) {
    if (this.phase !== 'lobby') fail('Partita già iniziata.');
    if (!FACTIONS[faction]) fail('Fazione sconosciuta.');
    if (this.players.some(p => p.faction === faction && p.token !== token)) fail('Fazione già scelta da un altro giocatore.');
    this.player(token).faction = faction;
  }
  start(token) {
    if (token !== this.hostToken) fail('Solo chi ha creato la stanza può iniziare.');
    if (this.phase !== 'lobby') fail('Partita già iniziata.');
    if (this.players.some(p => !p.faction)) fail('Tutti devono scegliere una fazione.');
    // i clan non scelti entrano in gioco guidati dall'IA
    for (const f of Object.keys(FACTIONS)) if (!this.players.some(p => p.faction === f)) {
      const ai = { token: 'ai-' + f, ai: true, name: FACTIONS[f].name, faction: f, connected: true, koku: 0, prestige: 0, hand: [], equip: [], army: [], explored: new Set(), ap: 0, flags: {} };
      this.handicap(ai);
      this.players.push(ai);
    }
    this.setupBoard();
    this.phase = 'playing';
    shuffle(this.players);
    if (this.tutorial) {
      // partita guidata: il giocatore muove per primo con una mano pensata per imparare
      const human = this.players.find(p => !p.ai);
      this.players = [human, ...this.players.filter(p => p !== human)];
      human.hand = ['fanteria', 'katana', 'tributo'];
      human.koku = 15;
    }
    this.round = 1; this.turnIdx = 0;
    this.addLog(`La guerra comincia! Ordine di turno: ${this.players.map(p => p.name).join(', ')}.`);
    this.beginTurn();
  }

  setupBoard() {
    // guarnigioni indipendenti: 2-4 truppe secondo il valore (+1 in montagna), di un tipo che dipende dal terreno
    this.terr = HEX.map(h => ({ owner: null, garrison: !h.land ? 0 : 1 + (h.value || 1) + (h.terrain === 'montagna' ? 1 : 0), gtype: h.land ? GARRISON_BY_TERRAIN[h.terrain]?.[h.id % 3] || 'milizia' : null, castle: false, devastated: 0 }));
    const always = [...HEX.filter(h => !h.land).map(h => h.id), MAP.kyoto]; // mare, continente e la capitale Kyōto sono sempre visibili
    const k = this.terr[MAP.kyoto]; k.garrison = 6; k.gtype = 'samurai'; k.castle = true;
    // Mazzo
    this.deck = shuffle(Object.entries(CARDS).flatMap(([id, c]) => Array(c.copies).fill(id)));
    this.discard = [];
    this.market = []; // il mercato delle carte non c'è più: mazzo di pesca e cimitero
    const homes = [];
    for (const p of this.players) {
      const f = FACTIONS[p.faction];
      const home = MAP.nearest(f.home[0], f.home[1]);
      homes.push(home);
      p.home = home;
      Object.assign(this.terr[home], { owner: p.token, castle: true, garrison: 2, gtype: 'fanteria', mix: null });
      for (const n of HEX[home].adj.filter(n => HEX[n].land && !this.terr[n].owner).slice(0, 2)) Object.assign(this.terr[n], { owner: p.token, garrison: 1, gtype: 'milizia', mix: null });
      for (const id of bfs(home, 2).keys()) p.explored.add(id);
      for (const id of always) p.explored.add(id);
      this.pawns.push({ id: this.nextPawnId++, owner: p.token, hex: home, troops: 3, hero: true, moved: false });
      p.koku = 5; p.prestige = 0; p.res = { ...START_RES };
      p.hand = [this.draw(), this.draw(), this.draw()];
    }
    // Nazione ninja: Kage no Kuni, sparsa tra le montagne lontano da capitali e Kyoto
    const avoid = [...homes, MAP.kyoto];
    const mountains = HEX.filter(h => h.land && h.terrain === 'montagna').sort((a, b) => ((a.q * 7 + a.r * 13) % 11) - ((b.q * 7 + b.r * 13) % 11));
    this.ninja = [];
    for (const h of mountains) {
      if (this.ninja.length >= 7) break;
      if (avoid.some(a => axialDist(HEX[a], h) < 3)) continue;
      if (this.ninja.some(n => axialDist(HEX[n], h) < 4)) continue;
      this.ninja.push(h.id);
      Object.assign(this.terr[h.id], { owner: 'ninja', garrison: 5, gtype: 'ninja', mix: null, castle: false });
    }
  }

  // ---------- utilità ----------
  player(token) { const p = this.players.find(x => x.token === token); if (!p) fail('Giocatore non trovato.'); return p; }
  current() { return this.players[this.turnIdx]; }
  hero(p) { return this.pawns.find(x => x.owner === p.token && x.hero); }
  addLog(msg) { this.log.push({ t: Date.now(), msg }); if (this.log.length > 200) this.log.shift(); }
  draw() {
    if (!this.deck.length) { this.deck = shuffle(this.discard); this.discard = []; }
    return this.deck.pop() || 'tributo';
  }
  owned(p) { if (!this.terr) return []; return this.terr.map((t, i) => (t.owner === p.token ? i : -1)).filter(i => i >= 0); }
  // gli Asagiri pescano 2 carte nei round dispari, 1 nei pari (2 a ogni turno valevano quasi il doppio delle vittorie degli altri clan)
  drawCount(p) { return p.faction === 'asagiri' && this.round % 2 ? 2 : 1; }
  handLimit(p) { return p.faction === 'asagiri' ? 7 : 5; }
  heroSlots(p) { return FACTIONS[p.faction].hero.slots || 5; }
  armySlots() { return 8; }
  // Le carte truppa nell'esercito dell'eroe rappresentano le sue truppe: se le truppe scendono, le carte più deboli cadono.
  syncArmy(o) {
    if (!o.army) return [];
    const hero = this.hero(o);
    const have = hero ? hero.troops : 0;
    const fallen = [];
    while (o.army.length && o.army.reduce((s, c) => s + CARDS[c].troops, 0) > have) {
      let wi = 0; o.army.forEach((c, i) => { if (CARDS[c].troops < CARDS[o.army[wi]].troops) wi = i; });
      const [c] = o.army.splice(wi, 1); this.recycle(c); fallen.push(CARDS[c].name);
    }
    if (fallen.length) this.addLog(`☠ Cadono in battaglia nell'esercito di ${o.name}: ${fallen.join(', ')}.`);
    return fallen;
  }
  equipSum(p, key) { return p.equip.reduce((s, c) => s + (CARDS[c][key] || 0), 0); }
  moveRange(p, pawn) {
    let m = p.faction === 'hayabusa' ? 3 : 2;
    if (pawn.hero) { if (FACTIONS[p.faction].hero.move) m = FACTIONS[p.faction].hero.move; m += this.equipSum(p, 'move'); }
    return m;
  }
  pawnName(p, pawn) { return pawn.hero ? FACTIONS[p.faction].hero.name : `armata di ${p.name}`; }
  enemyPawnsAt(hex, token) { return this.pawns.filter(x => x.hex === hex && x.owner !== token); }
  myPawn(p, pawnId) {
    const pawn = this.pawns.find(x => x.id === pawnId && x.owner === p.token);
    if (!pawn) fail('Seleziona prima una tua pedina.');
    return pawn;
  }
  near(pawn, hex) { return pawn.hex === hex || HEX[pawn.hex].adj.includes(hex); }
  spendAP(p, n = 1) { if (p.ap < n) fail('Non hai più azioni in questo turno.'); p.ap -= n; }
  attackPower(p, pawn, targetHex) {
    let s = this.troopLines(p, pawn, 'atk').lines.reduce((x, l) => x + l[1], 0);
    if (pawn.hero) {
      s += FACTIONS[p.faction].hero.power + this.equipSum(p, 'power');
      if (p.faction === 'shiranami' && (HEX[targetHex].coastal || HEX[pawn.hex].coastal)) s += FACTIONS.shiranami.hero.coastBonus;
    }
    if (p.faction === 'onikuma') s += 1;
    if (p.faction === 'kurogane' && pawn.hero) s += Math.min(3, p.equip.length);
    return s;
  }

  // ---------- turni ----------
  beginTurn() {
    const p = this.current();
    // a livello facile i clan dell'IA hanno 2 azioni per turno invece di 3
    p.ap = p.ai && this.difficulty === 'facile' ? 2 : 3; p.flags = {};
    for (const pw of this.pawns) if (pw.owner === p.token) { pw.moved = false; pw.marched = false; pw.mp = this.moveRange(p, pw); }
    this.heroReturn(p);
    const terrs = this.owned(p);
    const gather = {};
    for (const i of terrs) for (const [k, v] of Object.entries(this.yieldOf(i))) gather[k] = (gather[k] || 0) + v;
    const income = terrs.length + terrs.filter(i => this.terr[i].castle).length + (p.faction === 'asagiri' ? 2 : 0) - terrs.filter(i => this.terr[i].devastated).length + (gather.koku || 0);
    p.koku += Math.max(0, income);
    const r = this.res(p);
    // i Kurogane, maestri forgiatori, ricavano 1 ferro in più a ogni turno
    if (p.faction === 'kurogane') { gather.ferro = (gather.ferro || 0) + 1; gather.pietra = (gather.pietra || 0) + 1; }
    for (const k of Object.keys(RESOURCES)) r[k] += gather[k] || 0;
    const mats = Object.keys(RESOURCES).filter(k => gather[k]).map(k => `+${gather[k]} ${RESOURCES[k][0]}`).join(' ');
    const glory = Math.floor(terrs.length / 6) + (this.terr[MAP.kyoto].owner === p.token ? 1 : 0);
    p.prestige += glory;
    const n = this.drawCount(p);
    for (let i = 0; i < n; i++) p.hand.push(this.draw());
    this.addLog(`— Turno di ${p.name} (round ${this.round}): +${Math.max(0, income)} koku${mats ? ' ' + mats : ''}${glory ? `, +${glory} prestigio` : ''}, pesca ${n} carta/e.`);
    if (this.terr[MAP.kyoto].owner === p.token && p.prestige >= SHOGUN_PRESTIGE) {
      this.phase = 'ended'; this.winner = p.token;
      this.addLog(`🏯 L'Imperatore nomina ${p.ai ? p.name : `${p.name} (${FACTIONS[p.faction].name})`} SHOGUN del Giappone!`);
    }
    if (p.ai && this.phase === 'playing') this.scheduleAI(p);
  }
  // L'IA gioca una mossa alla volta, con una breve pausa per renderla visibile ai giocatori
  scheduleAI(p) {
    const delay = +process.env.AI_DELAY || 650;
    const tick = () => {
      if (this.phase !== 'playing' || this.current() !== p) return;
      let more = false;
      try { more = aiStep(this, p, HEX, MAP); }
      catch (e) { console.error('Errore IA', e); try { p.hand.length = Math.min(p.hand.length, 5); this.endTurn(p); } catch (_) {} }
      this.onChange?.();
      if (more) setTimeout(tick, delay);
    };
    setTimeout(tick, delay);
  }
  endTurn(p) {
    if (p.hand.length > this.handLimit(p)) fail(`Hai troppe carte: scartane fino a ${this.handLimit(p)}.`);
    this.addLog(`${p.name} termina il turno.`);
    this.turnIdx++;
    if (this.turnIdx >= this.players.length) {
      this.turnIdx = 0; this.round++;
      this.driftPrices();
      for (const t of this.terr) if (t.devastated) t.devastated--;
      if (this.round > MAX_ROUNDS) {
        const best = [...this.players].sort((a, b) => b.prestige - a.prestige)[0];
        this.phase = 'ended'; this.winner = best.token;
        this.addLog(`Il tempo è scaduto: ${best.name} è il daimyo più prestigioso e diventa Shogun!`);
        return;
      }
    }
    this.beginTurn();
  }

  // ---------- azioni ----------
  act(token, a) {
    if (this.phase !== 'playing') fail('La partita non è in corso.');
    const p = this.player(token);
    if (this.current().token !== token) fail('Non è il tuo turno.');
    const fn = this['do_' + a.type];
    if (!fn) fail('Azione sconosciuta.');
    fn.call(this, p, a);
  }

  do_end(p) { this.endTurn(p); }

  do_move(p, { pawnId, hex }) {
    const pawn = this.myPawn(p, pawnId);
    if (pawn.moved) fail('Questa pedina ha esaurito il movimento di questo turno.');
    const { all, inner } = this.movePaths(p, pawn);
    if (pawn.marched && !inner.has(hex)) fail('Questa pedina ha già marciato fuori dalle sue terre: in questo turno può solo spostarsi dentro i tuoi territori.');
    if (!all.has(hex) || hex === pawn.hex || !(HEX[hex].land || p.faction === 'shiranami')) fail('Destinazione non raggiungibile (deve essere esplorata, libera da nemici e non di proprietà altrui).');
    // dentro i propri territori lo spostamento non costa azioni: consuma solo movimento
    const free = inner.has(hex);
    if (!free) this.spendAP(p);
    pawn.mp = Math.max(0, this.mpOf(p, pawn) - (free ? inner.get(hex) : all.get(hex)));
    // una marcia fuori dalle proprie terre chiude il movimento esterno del turno
    if (!free) pawn.marched = true;
    pawn.hex = hex; pawn.moved = pawn.mp <= 0 || (pawn.marched && !this.movePaths(p, pawn).inner.size);
    this.addLog(`${this.pawnName(p, pawn)} ${free ? 'si sposta nelle sue terre fino a' : 'marcia verso'} ${HEX[hex].name}.`);
  }
  mpOf(p, pawn) { return pawn.moved ? 0 : pawn.mp ?? this.moveRange(p, pawn); }
  // Si attraversa il mare (1 movimento per esagono, 0,5 per gli Shiranami) ma solo gli Shiranami possono fermarsi in mare.
  // Il movimento di un turno si può dividere in più spostamenti; quelli tutti dentro i propri territori non costano azioni.
  movePaths(p, pawn) {
    const pirate = p.faction === 'shiranami', mp = this.mpOf(p, pawn);
    const cost = id => {
      const h = HEX[id];
      if (h.foreign || !p.explored.has(id) || this.enemyPawnsAt(id, p.token).length) return null;
      if (h.sea) return pirate ? 0.5 : 1;
      return this.terr[id].owner === null || this.terr[id].owner === p.token ? 1 : null;
    };
    const own = this.terr[pawn.hex]?.owner === p.token;
    const all = paths(pawn.hex, mp, cost);
    const inner = own ? paths(pawn.hex, mp, id => HEX[id].land && this.terr[id].owner === p.token && !this.enemyPawnsAt(id, p.token).length ? 1 : null) : new Map();
    inner.delete(pawn.hex);
    return { all, inner };
  }
  reachable(p, pawn) {
    if (pawn.moved) return [];
    const pirate = p.faction === 'shiranami', mp = this.movePaths(p, pawn);
    return [...(pawn.marched ? mp.inner : mp.all).keys()].filter(id => id !== pawn.hex && (HEX[id].land || pirate));
  }
  reachFree(p, pawn) { return pawn.moved ? [] : [...this.movePaths(p, pawn).inner.keys()]; }
  needLand(hex) { if (!HEX[hex] || !HEX[hex].land) fail('Serve un territorio di terraferma.'); }

  do_explore(p, { pawnId, hex }) {
    this.needLand(hex);
    const pawn = this.myPawn(p, pawnId);
    if (!this.near(pawn, hex)) fail('Puoi esplorare solo esagoni adiacenti alla pedina.');
    if (p.explored.has(hex)) fail('Territorio già esplorato.');
    this.spendAP(p);
    p.explored.add(hex);
    const firstEver = !this.players.some(o => o !== p && o.explored.has(hex));
    const h = HEX[hex];
    const nearNinja = this.terr[hex].owner === 'ninja' || h.adj.some(n => this.terr[n].owner === 'ninja');
    const r = Math.random();
    let msg = `${this.pawnName(p, pawn)} esplora ${h.name}: `;
    const immune = pawn.hero && (p.faction === 'kitsune' || p.faction === 'hayabusa');
    if (r < (nearNinja ? 0.4 : 0.12)) {
      if (immune) msg += 'un\'imboscata ninja viene sventata!';
      else if (pawn.troops > 1) { pawn.troops--; msg += 'imboscata ninja! Perde 1 truppa.'; this.addLog(msg); this.syncArmy(p); msg = ''; }
      else msg += 'ombre tra gli alberi, ma nessun attacco.';
    } else if (r < 0.45) {
      const t = randomTreasure();
      p.hand.push(t); msg += `trova un tesoro ${['', 'comune', 'RARO', 'LEGGENDARIO'][CARDS[t].tier]}: «${CARDS[t].name}»!`;
    } else if (r < 0.7) {
      const k = 1 + Math.floor(Math.random() * 3); p.koku += k; msg += `villaggi generosi offrono ${k} koku.`;
    } else if (r < 0.8) {
      // materiali abbandonati, secondo il terreno esplorato
      const y = Object.keys(TERRAIN_YIELD[h.terrain] || {}).filter(k => k !== 'koku');
      const k = y.length ? y[Math.floor(Math.random() * y.length)] : 'legna', n = 2 + Math.floor(Math.random() * 2);
      this.res(p)[k] += n; msg += `trova un deposito abbandonato: +${n} ${RESOURCES[k][1].toLowerCase()} ${RESOURCES[k][0]}.`;
    } else if (r < 0.86) {
      p.hand.push(this.draw()); msg += 'un viandante racconta segreti utili (pesca 1 carta).';
    } else msg += 'terre tranquille.';
    if (firstEver) { p.prestige += 1; msg += ' Primo a mapparle: +1 prestigio.'; }
    if (msg) this.addLog(msg);
    // i maestri al seguito dell'eroe cercano materiali rari: a volte ne nasce un capolavoro
    if (pawn.hero) for (const m of p.equip.filter(id => CARDS[id].master)) if (Math.random() < MASTER_FIND) this.forgeMasterwork(p, m);
  }

  do_raid(p, { pawnId, hex }) {
    this.needLand(hex);
    const pawn = this.myPawn(p, pawnId);
    const t = this.terr[hex];
    if (!this.near(pawn, hex)) fail('Il territorio deve essere adiacente alla pedina.');
    if (!p.explored.has(hex)) fail('Devi prima esplorare il territorio.');
    if (t.owner === p.token) fail('Non puoi razziare le tue terre.');
    if (t.owner === 'ninja') fail('I villaggi ninja non hanno nulla da razziare... o forse è una trappola.');
    if (t.devastated) fail('Territorio già devastato.');
    if (this.enemyPawnsAt(hex, p.token).length) fail('Un\'armata nemica difende il territorio.');
    this.spendAP(p);
    let gain = HEX[hex].value * 2 + (p.faction === 'hayabusa' ? 2 : 0) + (p.faction === 'shiranami' && HEX[hex].coastal ? 1 : 0);
    p.koku += gain; t.devastated = 2;
    let msg = `${this.pawnName(p, pawn)} razzia ${HEX[hex].name} e porta via ${gain} koku.`;
    if (p.faction !== 'onikuma') { p.prestige = Math.max(0, p.prestige - 1); msg += ' (-1 prestigio)'; }
    if (t.owner) { const v = this.player(t.owner); msg += ` ${v.name} è furioso!`; }
    this.addLog(msg);
  }

  submitCost(p, hex) {
    if (p.flags.freeSubmit) return 0;
    const c = HEX[hex].value * 2 + this.terr[hex].garrison;
    return p.faction === 'kitsune' ? Math.ceil(c / 2) : c;
  }
  do_submit(p, { hex }) {
    this.needLand(hex);
    const t = this.terr[hex];
    if (!p.explored.has(hex)) fail('Devi prima esplorare il territorio.');
    if (t.owner !== null) fail('Si possono sottomettere solo territori indipendenti.');
    if (HEX[hex].capital) fail('Kyōto non si piega: va presa con la forza.');
    const linked = HEX[hex].adj.some(n => this.terr[n].owner === p.token) || this.pawns.some(x => x.owner === p.token && this.near(x, hex));
    if (!linked) fail('Il territorio deve confinare con le tue terre o con una tua armata.');
    if (this.enemyPawnsAt(hex, p.token).length) fail('Un\'armata nemica occupa il territorio.');
    const cost = this.submitCost(p, hex);
    if (p.koku < cost) fail(`Servono ${cost} koku per sottomettere ${HEX[hex].name}.`);
    this.spendAP(p);
    p.koku -= cost; p.flags.freeSubmit = false;
    Object.assign(t, { owner: p.token, garrison: 1, gtype: 'milizia', mix: null });
    const pr = p.faction === 'kitsune' ? 2 : 1;
    p.prestige += pr;
    this.addLog(`${p.name} ottiene la fedeltà di ${HEX[hex].name} per ${cost} koku (+${pr} prestigio).`);
  }

  // ---------- calcolo di una battaglia (usato dalla conquista e dall'IA) ----------
  // Ogni voce è [descrizione, valore, icona]: il pannello della battaglia le mostra come gettoni.
  troopLines(o, pawn, mode) {
    const lines = [], units = [];
    if (!pawn.hero) { if (pawn.troops) lines.push([`Truppe dell'armata ×${pawn.troops}`, pawn.troops, '兵']); return { lines, units }; }
    const count = {};
    for (const id of o.army) count[id] = (count[id] || 0) + 1;
    let inCards = 0;
    for (const [id, n] of Object.entries(count)) {
      const c = CARDS[id]; inCards += c.troops * n;
      lines.push([`${c.name}${n > 1 ? ' ×' + n : ''} (${mode === 'atk' ? 'attacco' : 'difesa'} ${c[mode]})`, c[mode] * n, c.kanji]);
      for (let i = 0; i < n; i++) units.push(c.unit);
    }
    const loose = Math.max(0, pawn.troops - inCards);
    if (loose) lines.push([`Truppe senza carta ×${loose}`, loose, '兵']);
    return { lines, units };
  }
  // forze e debolezze: ogni carta forte ▲ contro un tipo nemico dà +1 alla sua parte,
  // ogni carta debole ▼ contro un tipo nemico toglie 1 alla sua parte (la cavalleria non ha vantaggi contro le mura)
  matchupLines(myUnits, foeUnits, myCastleFoe, foeCastleFoe) {
    const lines = [], plus = {}, minus = {};
    const short = u => UNIT_SHORT[u] || CARDS[UNIT_CARD[u]].name;
    for (const u of myUnits) {
      const c = CARDS[UNIT_CARD[u]];
      const hit = myCastleFoe && CAVALRY.includes(u) ? null : (c.strong || []).find(x => foeUnits.includes(x));
      if (hit) { const k = u + '>' + hit; plus[k] = (plus[k] || 0) + 1; }
      // debole: un tipo nemico è forte contro di me (la cavalleria nemica non vale contro le mie mura)
      const by = foeUnits.find(x => !(foeCastleFoe && CAVALRY.includes(x)) && (CARDS[UNIT_CARD[x]].strong || []).includes(u));
      if (by) { const k = u + '<' + by; minus[k] = (minus[k] || 0) + 1; }
    }
    for (const [k, n] of Object.entries(plus)) { const [u, v] = k.split('>'); lines.push([`▲ ${short(u)}${n > 1 ? ' ×' + n : ''} forte contro ${short(v)}`, MATCHUP_BONUS * n, '利']); }
    for (const [k, n] of Object.entries(minus)) { const [u, v] = k.split('<'); lines.push([`▼ ${short(u)}${n > 1 ? ' ×' + n : ''} debole contro ${short(v)}`, -MATCHUP_BONUS * n, '弱']); }
    return lines;
  }
  garrisonType(hex) { const t = this.terr[hex]; return t.gtype || (t.owner === 'ninja' ? 'ninja' : t.owner ? 'milizia' : GARRISON_BY_TERRAIN[HEX[hex].terrain]?.[hex % 3] || 'milizia'); }
  // guarnigione mista: { tipo: numero }; t.garrison resta il totale
  garrisonMix(hex) { const t = this.terr[hex]; if (!t.garrison) return {}; return t.mix ? { ...t.mix } : { [this.garrisonType(hex)]: t.garrison }; }
  setMix(hex, mix) {
    const t = this.terr[hex];
    for (const k of Object.keys(mix)) if (!mix[k]) delete mix[k];
    const types = Object.keys(mix);
    t.garrison = types.reduce((x, k) => x + mix[k], 0);
    t.gtype = types.sort((a, b) => mix[b] - mix[a])[0] || t.gtype;
    t.mix = types.length > 1 ? mix : null;
  }
  // perdite: cadono prima le truppe più deboli
  garrisonLose(hex, n) {
    const mix = this.garrisonMix(hex);
    for (let k = 0; k < n; k++) {
      const u = Object.keys(mix).filter(x => mix[x] > 0).sort((a, b) => (GARRISON[a]?.rate || 1) - (GARRISON[b]?.rate || 1))[0];
      if (!u) break; mix[u]--;
    }
    this.setMix(hex, mix);
  }
  battleCalc(p, pawn, hex) {
    const t = this.terr[hex];
    const defenders = this.enemyPawnsAt(hex, p.token);
    const defOwner = t.owner && t.owner !== 'ninja' ? this.player(t.owner) : null;
    const castle = !!t.castle;
    // ---- attaccante ----
    const A = this.troopLines(p, pawn, 'atk');
    const aLines = [...A.lines];
    if (pawn.hero) {
      aLines.push([`Eroe: ${FACTIONS[p.faction].hero.name}`, FACTIONS[p.faction].hero.power, '英']);
      for (const id of p.equip) if (CARDS[id].power) aLines.push([CARDS[id].name, CARDS[id].power, CARDS[id].kanji]);
      if (p.faction === 'shiranami' && (HEX[hex].coastal || HEX[pawn.hex].coastal)) aLines.push(['Re delle Maree: costa', FACTIONS.shiranami.hero.coastBonus, '波']);
    }
    if (p.faction === 'onikuma') aLines.push(['Furia Onikuma', 1, '熊']);
    if (p.faction === 'kurogane' && pawn.hero && p.equip.length) aLines.push(['Acciaio forgiato (Kurogane)', Math.min(3, p.equip.length), '鉄']);
    if (p.flags.ambush) aLines.push(['Tattica e sorpresa', p.flags.ambush, '策']);
    // ---- difensori ----
    const dTroops = [], dOther = [], foeUnits = [];
    const gt = this.garrisonType(hex);
    for (const [u, n] of Object.entries(this.garrisonMix(hex))) {
      const gname = t.owner === 'ninja' ? 'Guerrieri ombra' : `Guarnigione: ${CARDS[UNIT_CARD[u]].name}`;
      dTroops.push([`${gname} ×${n}`, Math.ceil(n * (GARRISON[u]?.rate || 1)), CARDS[UNIT_CARD[u]].kanji]);
      foeUnits.push(u);
    }
    const defUnits = [];
    for (const d of defenders) {
      const o = this.player(d.owner);
      const D = this.troopLines(o, d, 'def');
      dTroops.push(...D.lines); foeUnits.push(...D.units);
      if (d.hero) {
        dOther.push([`Eroe: ${FACTIONS[o.faction].hero.name}`, FACTIONS[o.faction].hero.power, '英']);
        for (const id of o.equip) { const v = (CARDS[id].defense || 0) + (CARDS[id].power || 0); if (v) dOther.push([CARDS[id].name, v, CARDS[id].kanji]); }
      }
      defUnits.push({ idx: this.players.indexOf(o), hero: d.hero, troops: d.troops, army: d.hero ? [...o.army] : [], equip: d.hero ? [...o.equip] : [] });
    }
    const dLines = [...dTroops];
    if (castle) {
      dLines.push(['Mura del castello', CASTLE.walls, '城']);
      const sheltered = dTroops.reduce((x, l) => x + l[1], 0);
      const extra = Math.ceil(sheltered * CASTLE.shelter);
      if (extra) dLines.push([`Truppe al riparo delle mura (+${Math.round(CASTLE.shelter * 100)}%)`, extra, '壁']);
    }
    if (TERRAIN_DEF[HEX[hex].terrain]) dLines.push([`Terreno: ${HEX[hex].terrain}`, TERRAIN_DEF[HEX[hex].terrain], '地']);
    dLines.push(...dOther);
    const defFaction = defOwner?.faction || (defenders[0] && this.player(defenders[0].owner).faction);
    if (defFaction === 'kurogane') dLines.push(['Il ferro non si piega (Kurogane)', 1, '鉄']);
    // ---- forze e debolezze ----
    // garrison units count once per type
    const foeTypes = [...new Set(foeUnits)];
    aLines.push(...this.matchupLines(A.units, foeTypes, castle, false));
    dLines.push(...this.matchupLines(foeUnits, [...new Set(A.units)], false, castle));
    const sum = ls => ls.reduce((x, l) => x + l[1], 0);
    return { aLines, dLines, att: sum(aLines), def: sum(dLines), defenders, defOwner, defUnits, gt };
  }

  do_conquer(p, { pawnId, hex }) {
    this.needLand(hex);
    const pawn = this.myPawn(p, pawnId);
    const t = this.terr[hex];
    if (!HEX[pawn.hex].adj.includes(hex)) fail('Puoi attaccare solo un esagono adiacente alla pedina.');
    if (HEX[pawn.hex].sea && p.faction !== 'shiranami') fail('Solo i pirati Shiranami attaccano dal mare.');
    if (!p.explored.has(hex)) fail('Devi prima esplorare il territorio.');
    if (t.owner === p.token && !this.enemyPawnsAt(hex, p.token).length) fail('Il territorio è già tuo.');
    if (pawn.troops < 1 && !pawn.hero) fail('L\'armata non ha truppe.');
    this.spendAP(p);
    const { aLines, dLines, att, def, defenders, defOwner, defUnits } = this.battleCalc(p, pawn, hex);
    p.flags.ambush = 0;
    // scontro al meglio di 3 assalti (5 contro un castello): ogni assalto forza + d6 contro forza + d6, il pareggio va al difensore
    // con un castello l'assedio è al meglio di 5 assalti
    const need = t.castle ? 3 : 2, bestOf = need * 2 - 1;
    const rounds = []; let aw = 0, dw = 0;
    while (aw < need && dw < need) {
      const ra = d6(), rd = d6(), A = att + ra, D = def + rd, w = A > D ? 'att' : 'def';
      rounds.push({ a: ra, d: rd, A, D, w }); if (w === 'att') aw++; else dw++;
    }
    const ra = rounds[0].a, rd = rounds[0].d, A = rounds[0].A, D = rounds[0].D;
    const defName = t.owner === 'ninja' ? 'i ninja di Kage no Kuni' : defOwner ? defOwner.name : defenders.length ? this.player(defenders[0].owner).name : 'i difensori locali';
    const rep = { id: Date.now() + Math.random(), round: this.round, hex, hexName: HEX[hex].name, terrain: HEX[hex].terrain, capital: !!HEX[hex].capital,
      att: { idx: this.players.indexOf(p), unit: this.pawnName(p, pawn), hero: !!pawn.hero, troops: pawn.troops, army: pawn.hero ? [...p.army] : [], equip: pawn.hero ? [...p.equip] : [], lines: aLines, total: att, die: ra, sum: A },
      def: { kind: t.owner === 'ninja' ? 'ninja' : defOwner || defenders.length ? 'clan' : 'indip', idx: defOwner ? this.players.indexOf(defOwner) : defUnits[0]?.idx ?? null, name: defName, units: defUnits, lines: dLines, total: def, die: rd, sum: D },
      tokens: [p.token, ...(defOwner ? [defOwner.token] : []), ...defenders.map(d => d.owner)], rounds, bestOf, score: [aw, dw], loot: {}, notes: [] };
    let msg = `⚔ ${this.pawnName(p, pawn)} attacca ${HEX[hex].name} difesa da ${defName}: forza ${att} contro ${def}, assalti ${rounds.map(r => `${r.A}-${r.D}`).join(', ')} (${aw}-${dw}). `;
    if (aw === need) {
      rep.win = true;
      rep.attLoss = 0;
      if (dw > 0 && pawn.troops > 0) { const l = Math.min(dw, pawn.troops); pawn.troops -= l; rep.attLoss = l; rep.notes.push(`Vittoria sofferta (${aw}-${dw}): l'attaccante perde ${l} ${l === 1 ? 'truppa' : 'truppe'}.`); }
      rep.defLoss = t.garrison + defenders.reduce((x, d) => x + d.troops, 0);
      for (const d of defenders) { if (!d.hero) rep.notes.push('L\'armata in difesa viene distrutta.'); this.routPawn(d, hex, p, rep); }
      const wasNinja = t.owner === 'ninja', wasKyoto = HEX[hex].capital;
      Object.assign(t, { owner: p.token, garrison: 0, gtype: 'milizia', mix: null, devastated: 0 });
      // entrare nel territorio conquistato costa 1 movimento: se ne resta, la pedina può ancora spostarsi
      pawn.hex = hex; pawn.mp = Math.max(0, this.mpOf(p, pawn) - 1); pawn.marched = true; pawn.moved = pawn.mp <= 0 || !this.movePaths(p, pawn).inner.size;
      let pr = 2 + (defOwner ? 1 : 0) + (wasKyoto ? 3 : 0) + (wasNinja ? 1 : 0) + (pawn.hero ? this.equipSum(p, 'glory') : 0);
      const before = p.prestige; p.prestige += pr;
      rep.loot.prestige = p.prestige - before; rep.loot.territory = HEX[hex].name;
      if (defOwner) { defOwner.prestige = Math.max(0, defOwner.prestige - 1); rep.loot.defPrestige = -1; }
      if (wasNinja) { const t = randomTreasure(0.35); p.hand.push(t); rep.loot.treasure = t; msg += `I ninja si dileguano abbandonando un tesoro: «${CARDS[t].name}»! `; }
      if (wasKyoto) rep.loot.kyoto = true;
      msg += `Vittoria! ${HEX[hex].name} è conquistata (+${pr} prestigio).`;
      if (wasKyoto) msg += ' 🏯 La capitale imperiale è nelle sue mani!';
    } else {
      rep.win = false;
      // sconfitta: perde 1 truppa per ogni assalto che mancava alla vittoria (0-2 → 2, 1-2 → 1; 0-3 → 3 …) (+1 se la difesa era molto più forte); il difensore perde 1 truppa per ogni assalto perso
      const loss = Math.min(pawn.troops, (need - aw) + (def - att >= 5 ? 1 : 0));
      pawn.troops -= loss; rep.attLoss = loss; rep.defLoss = 0;
      for (let k = 0; k < aw; k++) { if (t.garrison > 0) { this.garrisonLose(hex, 1); rep.defLoss++; } else if (defenders[0] && defenders[0].troops > 0) { defenders[0].troops--; rep.defLoss++; } }
      msg += `Sconfitta: perde ${loss} ${loss === 1 ? 'truppa' : 'truppe'}.`;
      if (!pawn.hero && pawn.troops <= 0) { this.pawns = this.pawns.filter(x => x !== pawn); msg += ' L\'armata è annientata.'; rep.notes.push('L\'armata attaccante è annientata.'); }
      if (pawn.hero && pawn.troops <= 0) {
        const back = this.escapeHex(p, pawn.hex, true);
        if (back == null) { this.addLog(msg); msg = ''; this.heroFall(p, pawn, defOwner || (defenders[0] && this.player(defenders[0].owner)) || null, rep, 'att'); }
        else if (back !== pawn.hex) { pawn.hex = back; rep.notes.push(`${FACTIONS[p.faction].hero.name} ripiega senza truppe a ${HEX[back].name}.`); }
      }
    }
    if (msg) this.addLog(msg);
    rep.att.fallen = this.syncArmy(p);
    rep.def.fallen = [...new Set(defenders.map(d => d.owner))].flatMap(o => this.syncArmy(this.player(o)));
    (this.battles ||= []).push(rep);
    if (this.battles.length > 12) this.battles.shift();
  }
  // un'armata sconfitta viene distrutta; un eroe fugge in un proprio territorio confinante libero,
  // altrimenti viene catturato o ucciso da chi lo ha sconfitto
  routPawn(d, fromHex, captor, rep) {
    const o = this.player(d.owner);
    if (!d.hero) { this.pawns = this.pawns.filter(x => x !== d); this.addLog(`L'armata di ${o.name} viene distrutta.`); return; }
    const back = this.escapeHex(o, fromHex, false);
    if (back == null) return this.heroFall(o, d, captor, rep, 'def');
    d.hex = back; d.troops = 0;
    rep?.notes.push(`${FACTIONS[o.faction].hero.name} fugge senza truppe a ${HEX[back].name}.`);
    this.addLog(`${FACTIONS[o.faction].hero.name} ripiega su ${HEX[back].name} senza truppe.`);
  }
  // territorio proprio e libero da nemici dove l'eroe può fuggire: confinante con fromHex (o fromHex stesso, se ammesso)
  escapeHex(o, fromHex, allowSelf) {
    const ok = i => HEX[i].land && this.terr[i].owner === o.token && !this.enemyPawnsAt(i, o.token).length;
    if (allowSelf && ok(fromHex)) return fromHex;
    const safe = HEX[fromHex].adj.filter(ok);
    return safe.length ? safe.find(i => this.terr[i].castle) ?? safe[0] : null;
  }
  // eroe senza via di fuga: catturato (torna dopo 2 turni, pagando un riscatto) o ucciso (un erede arriva dopo 3 turni)
  heroFall(o, pawn, captor, rep, side) {
    const hero = FACTIONS[o.faction].hero.name;
    const by = captor ? captor.name : side === 'att' ? 'i difensori' : 'il nemico';
    this.pawns = this.pawns.filter(x => x !== pawn);
    const fate = d6() <= 3 ? 'catturato' : 'ucciso';
    const info = { side, fate, hero, by };
    if (fate === 'catturato') {
      const ransom = this.ransomCost(o); info.ransom = ransom;
      if (captor) { captor.prestige += 2; info.prestige = 2; }
      o.heroDown = { state: 'prigioniero', turns: PRISON_TURNS, by, captor: captor?.token || null, ransom };
      this.addLog(`⛓ ${hero} non ha via di fuga ed è catturato da ${by}! ${o.name} può liberarlo pagando un riscatto di ${ransom} koku, altrimenti fuggirà dopo ${PRISON_TURNS} turni.`);
    } else {
      const best = [...o.equip].sort((a, b) => ((CARDS[b].power || 0) + (CARDS[b].defense || 0)) - ((CARDS[a].power || 0) + (CARDS[a].defense || 0)))[0];
      if (best && captor) { captor.hand.push(best); info.item = best; o.equip = o.equip.filter(x => x !== best); }
      for (const id of o.equip) this.recycle(id);
      o.equip = [];
      const lost = Math.min(o.prestige, 3); o.prestige -= lost; info.lost = lost;
      if (captor) { captor.prestige += 4; info.prestige = 4; }
      o.heroDown = { state: 'caduto', turns: 3, by };
      this.addLog(`☠ ${hero} non ha via di fuga e cade per mano di ${by}! ${o.name} perde ${lost ? lost + ' prestigio e ' : ''}l'equipaggiamento; un erede prenderà il comando tra 3 turni.`);
    }
    if (!rep) this.syncArmy(o); // nella conquista le carte cadute si contano nel resoconto
    if (rep) { rep.heroFall = info; rep.notes.push(fate === 'catturato' ? `${hero} è catturato: si libera con un riscatto di ${info.ransom} koku (o fugge da solo dopo ${PRISON_TURNS} turni).` : `${hero} è ucciso: un erede arriverà tra 3 turni.`); }
  }
  // riscatto: cresce con la fama del clan e con il passare della guerra
  ransomCost(o) { return 6 + Math.floor(this.round / 3) + Math.floor(o.prestige / 10); }
  heroBack(p, msg) {
    const own = this.owned(p).filter(i => !this.enemyPawnsAt(i, p.token).length);
    if (!own.length) return false;
    const at = own.find(i => i === p.home) ?? own.find(i => this.terr[i].castle) ?? own[0];
    this.pawns.push({ id: this.nextPawnId++, owner: p.token, hex: at, troops: 0, hero: true, moved: true });
    this.addLog(msg(HEX[at].name));
    p.heroDown = null;
    return true;
  }
  // pagare il riscatto non consuma azioni: l'eroe torna subito in un proprio territorio
  do_ransom(p) {
    const d = p.heroDown;
    if (!d || d.state !== 'prigioniero') fail('Il tuo eroe non è prigioniero.');
    if (p.koku < d.ransom) fail(`Il riscatto è di ${d.ransom} koku.`);
    const captor = d.captor ? this.player(d.captor) : null;
    const name = FACTIONS[p.faction].hero.name, cost = d.ransom;
    if (!this.heroBack(p, at => `💰 ${p.name} paga ${cost} koku di riscatto${captor ? ' a ' + captor.name : ''}: ${name} torna libero a ${at}.`)) fail('Non hai un territorio libero dove accoglierlo.');
    p.koku -= cost; if (captor) captor.koku += cost;
  }
  // all'inizio del turno: l'eroe prigioniero torna libero, o l'erede del caduto arriva in un castello
  heroReturn(p) {
    if (!p.heroDown || this.hero(p)) return;
    if (p.heroDown.state === 'prigioniero') p.heroDown.ransom = Math.max(p.heroDown.ransom, this.ransomCost(p));
    if (--p.heroDown.turns > 0) return;
    const name = FACTIONS[p.faction].hero.name;
    if (!this.heroBack(p, at => p.heroDown.state === 'prigioniero' ? `${name} evade dalla prigionia e raggiunge ${at}.` : `Un erede raccoglie la spada di ${name} e prende il comando a ${at}.`)) p.heroDown.turns = 1;
  }

  // ---------- mercato delle merci ----------
  goodsPrice(k) { return Math.max(1, Math.round((this.prices ||= { ...GOODS_BASE })[k] ?? GOODS_BASE[k])); }
  goodsSell(k) { return Math.max(1, Math.floor(this.goodsPrice(k) / 2)); }
  // Dama Hanae (Asagiri, sul campo) vende le merci ai 3/4 del prezzo invece che a metà (a prezzo pieno si guadagnava comprando e rivendendo)
  sellDiv(p) { return p && p.faction === 'asagiri' && this.hero(p) ? 4 / 3 : 2; }
  driftPrices() { const pr = (this.prices ||= { ...GOODS_BASE }); for (const k of Object.keys(GOODS_BASE)) pr[k] += (GOODS_BASE[k] - pr[k]) * 0.3; }
  do_goods(p, { res, qty, side }) {
    if (!GOODS_BASE[res]) fail('Merce sconosciuta.');
    const n = Math.max(1, Math.min(10, Math.floor(+qty || 1)));
    const pr = (this.prices ||= { ...GOODS_BASE }), r = this.res(p);
    let total = 0;
    if (side === 'buy') {
      // il prezzo sale del 15% della base per ogni unità comprata
      const sim = pr[res]; let x = sim;
      for (let i = 0; i < n; i++) { total += Math.max(1, Math.round(x)); x = Math.min(GOODS_BASE[res] * 3, x + GOODS_BASE[res] * 0.15); }
      if (p.koku < total) fail(`Servono ${total} koku.`);
      p.koku -= total; r[res] += n; pr[res] = x;
      this.addLog(`${p.name} compra ${n} ${RESOURCES[res][1].toLowerCase()} ${RESOURCES[res][0]} al mercato per ${total} koku.`);
    } else if (side === 'sell') {
      if ((r[res] || 0) < n) fail(`Hai solo ${r[res] || 0} ${RESOURCES[res][1].toLowerCase()}.`);
      let x = pr[res];
      const dv = this.sellDiv(p);
      for (let i = 0; i < n; i++) { total += Math.max(1, Math.floor(Math.round(x) / dv)); x = Math.max(GOODS_BASE[res] / 2, x - GOODS_BASE[res] * 0.15); }
      r[res] -= n; p.koku += total; pr[res] = x;
      this.addLog(`${p.name} vende ${n} ${RESOURCES[res][1].toLowerCase()} ${RESOURCES[res][0]} al mercato per ${total} koku.`);
    } else fail('Operazione non valida.');
  }
  goodsQuote(k, n, side, p) {
    const b = GOODS_BASE[k], dv = this.sellDiv(p); let x = (this.prices ||= { ...GOODS_BASE })[k], t = 0;
    for (let i = 0; i < n; i++) { if (side === 'buy') { t += Math.max(1, Math.round(x)); x = Math.min(b * 3, x + b * 0.15); } else { t += Math.max(1, Math.floor(Math.round(x) / dv)); x = Math.max(b / 2, x - b * 0.15); } }
    return t;
  }

  // ---------- risorse ----------
  res(p) { return (p.res ||= { ...START_RES }); }
  canPay(p, cost) { return Object.entries(cost).every(([k, v]) => (k === 'koku' ? p.koku : this.res(p)[k] || 0) >= v); }
  costText(cost) { return Object.entries(cost).map(([k, v]) => `${v} ${k === 'koku' ? 'koku' : RESOURCES[k][1].toLowerCase()}`).join(', '); }
  needPay(p, cost) { if (!this.canPay(p, cost)) fail(`Servono ${this.costText(cost)}.`); }
  pay(p, cost) { for (const [k, v] of Object.entries(cost)) { if (k === 'koku') p.koku -= v; else this.res(p)[k] -= v; } }
  // raccolto di un territorio a ogni turno (i territori devastati non producono)
  yieldOf(hex) {
    if (this.terr[hex].devastated) return {};
    const y = { ...(TERRAIN_YIELD[HEX[hex].terrain] || {}) };
    if (HEX[hex].capital) for (const [k, v] of Object.entries(CAPITAL_YIELD)) y[k] = (y[k] || 0) + v;
    return y;
  }

  // ogni castello produce al massimo una truppa per turno (recluta, addestra o forgia) e non costa azioni
  castleProduce(p, hex) {
    const t = this.castleReady(p, hex);
    if ((p.flags.prod || []).includes(hex)) fail('Questo castello ha già prodotto una truppa in questo turno.');
    return t;
  }
  markProduced(p, hex) { (p.flags.prod ||= []).push(hex); }
  trainCost(unit) { return Object.fromEntries(Object.entries(UNIT_COST[unit].cost).map(([k, v]) => [k, Math.ceil(v / 2)])); }
  do_recruit(p, { hex }) {
    this.castleProduce(p, hex);
    this.needPay(p, RECRUIT_COST);
    const n = p.faction === 'onikuma' ? 2 : 1;
    const here = this.pawns.find(x => x.owner === p.token && x.hex === hex);
    if (!here && this.pawns.filter(x => x.owner === p.token).length >= MAX_PAWNS) fail(`Hai già ${MAX_PAWNS} pedine.`);
    this.pay(p, RECRUIT_COST); this.markProduced(p, hex);
    if (here) here.troops += n;
    else this.pawns.push({ id: this.nextPawnId++, owner: p.token, hex, troops: n, hero: false, moved: true });
    this.addLog(`${p.name} recluta ${n} ${n === 1 ? 'truppa' : 'truppe'} a ${HEX[hex].name}.`);
  }
  castleReady(p, hex) {
    this.needLand(hex);
    const t = this.terr[hex];
    if (t.owner !== p.token || !t.castle) fail('Serve un tuo territorio con castello.');
    if (this.enemyPawnsAt(hex, p.token).length) fail('Il castello è assediato.');
    return t;
  }
  // costo e prerequisiti di un tipo di truppa prodotto nel castello
  unitReq(p, unit) {
    const r = UNIT_COST[unit]?.req || {}, miss = [];
    if (r.pianura && !this.owned(p).some(i => HEX[i].terrain === 'pianura')) miss.push('serve una pianura per i cavalli');
    if (r.prestige && p.prestige < r.prestige) miss.push(`serve prestigio ${r.prestige}`);
    return miss;
  }
  checkUnit(p, unit, cost) {
    if (!UNIT_COST[unit]) fail('Questa truppa non si produce nel castello.');
    const miss = this.unitReq(p, unit);
    if (miss.length) fail(`${CARDS[UNIT_CARD[unit]].name}: ${miss.join(', ')}.`);
    this.needPay(p, cost || UNIT_COST[unit].cost);
  }
  do_train(p, { hex, unit }) {
    const t = this.castleProduce(p, hex);
    if (!CASTLE_GARRISON.includes(unit)) fail('Questa truppa non si addestra come guarnigione.');
    if (t.garrison >= GARRISON_MAX) fail(`La guarnigione è al completo (${GARRISON_MAX} truppe).`);
    this.checkUnit(p, unit, this.trainCost(unit));
    this.pay(p, this.trainCost(unit)); this.markProduced(p, hex);
    const n = 1;
    const mix = this.garrisonMix(hex); mix[unit] = (mix[unit] || 0) + n; this.setMix(hex, mix);
    this.addLog(`${p.name} addestra ${n} ${CARDS[UNIT_CARD[unit]].name} nella guarnigione di ${HEX[hex].name}.`);
  }
  // caserma del castello: forgia una carta truppa che va in mano
  do_forge(p, { hex, unit }) {
    this.castleProduce(p, hex);
    if (!CASTLE_CARDS.includes(unit)) fail('Questa carta non si forgia nel castello.');
    this.checkUnit(p, unit);
    this.pay(p, UNIT_COST[unit].cost); this.markProduced(p, hex);
    const id = UNIT_CARD[unit]; p.hand.push(id);
    this.addLog(`${p.name} arruola nel castello di ${HEX[hex].name}: la carta «${CARDS[id].name}» entra nella mano.`);
  }

  // il castello ha un costo fisso e alto (i Kurogane, maestri costruttori, pagano un quarto in meno)
  castleCost(p) {
    const mult = p.faction === 'kurogane' ? 0.75 : 1;
    return Object.fromEntries(Object.entries(CASTLE_BUILD).map(([k, v]) => [k, Math.ceil(v * mult)]));
  }
  do_castle(p, { hex }) {
    this.needLand(hex);
    const t = this.terr[hex];
    if (t.owner !== p.token) fail('Il territorio deve essere tuo.');
    if (t.castle) fail('C\'è già un castello.');
    const cost = this.castleCost(p);
    this.needPay(p, cost);
    this.spendAP(p); this.pay(p, cost); t.castle = true; p.prestige += 1;
    // il castello arriva con la sua guarnigione di ashigaru
    if (t.garrison < 2) { const m = this.garrisonMix(hex); m.fanteria = (m.fanteria || 0) + 2 - t.garrison; this.setMix(hex, m); }
    this.addLog(`${p.name} erige un castello a ${HEX[hex].name} e vi pone una guarnigione di ashigaru (+1 prestigio).`);
  }

  // ---------- maestri e capolavori ----------
  takenMasterworks() { return this.players.flatMap(o => [...o.hand, ...o.equip]); }
  forgeMasterwork(p, masterId) {
    const m = CARDS[masterId];
    const id = randomMasterwork(m.master, this.takenMasterworks());
    p.hand.push(id);
    this.addLog(`⚒ ${m.name} di ${p.name} forgia un capolavoro: «${CARDS[id].name}»!`);
    return id;
  }

  // ---------- carte ----------
  cardCost(p, id) {
    let c = CARDS[id].cost;
    if (p.faction === 'kurogane' && CARDS[id].type === 'equip') c -= 2;
    if (p.faction === 'asagiri') c -= 1;
    return Math.max(0, c);
  }
  // il mercato delle carte è stato tolto: le carte arrivano pescando, esplorando e forgiando nel castello
  do_buy(p, { idx }) {
    fail('Il mercato delle carte è chiuso: le carte si pescano a ogni turno, si trovano esplorando e si forgiano nel castello.');
    const id = this.market[idx];
    if (!id) fail('Carta non disponibile.');
    const cost = this.cardCost(p, id);
    if (p.koku < cost) fail(`Servono ${cost} koku.`);
    p.koku -= cost; p.hand.push(id); this.market[idx] = this.draw();
    this.addLog(`${p.name} acquista «${CARDS[id].name}» al mercato per ${cost} koku.`);
  }
  takeFromHand(p, idx) {
    const id = p.hand[idx];
    if (!id) fail('Carta non valida.');
    p.hand.splice(idx, 1);
    return id;
  }
  recycle(id) { if (CARDS[id].copies > 0) this.discard.push(id); } // tesori rari e leggendari escono dal gioco
  do_discard(p, { idx }) {
    const id = this.takeFromHand(p, idx);
    this.recycle(id);
    p.koku += 1;
    this.addLog(`${p.name} scarta «${CARDS[id].name}» (+1 koku).`);
  }
  do_unequip(p, { idx }) {
    const id = p.equip[idx];
    if (!id) fail('Equipaggiamento non valido.');
    p.equip.splice(idx, 1);
    p.hand.push(id);
    this.addLog(`${p.name} toglie «${CARDS[id].name}» all'eroe e lo rimette in mano.`);
  }
  do_disband(p, { idx }) {
    const id = p.army[idx];
    if (!id) fail('Truppa non valida.');
    const hero = this.hero(p);
    p.army.splice(idx, 1); p.hand.push(id);
    if (hero) hero.troops = Math.max(0, hero.troops - CARDS[id].troops);
    this.addLog(`${p.name} congeda «${CARDS[id].name}» dall'esercito (torna in mano).`);
  }
  applyGains(p, c) {
    const out = [];
    if (c.gKoku) { p.koku += c.gKoku; out.push(`+${c.gKoku} koku`); }
    if (c.gPrestige) { p.prestige += c.gPrestige; out.push(`+${c.gPrestige} prestigio`); }
    if (c.gAp) { p.ap += c.gAp; out.push(`+${c.gAp} azion${c.gAp > 1 ? 'i' : 'e'}`); }
    if (c.gDraw) { for (let i = 0; i < c.gDraw; i++) p.hand.push(this.draw()); out.push(`pesca ${c.gDraw} cart${c.gDraw > 1 ? 'e' : 'a'}`); }
    if (c.gAmbush) { p.flags.ambush = (p.flags.ambush || 0) + c.gAmbush; out.push(`+${c.gAmbush} forza al prossimo attacco`); }
    return out;
  }
  do_play(p, { idx, pawnId }) {
    const id = p.hand[idx];
    const c = CARDS[id];
    if (!c) fail('Carta non valida.');
    if (c.type === 'equip' || c.equip) {
      if (p.equip.length >= this.heroSlots(p)) fail('L\'eroe non ha slot liberi: togli prima un equipaggiamento.');
      this.takeFromHand(p, idx); p.equip.push(id);
      this.addLog(`${FACTIONS[p.faction].hero.name} si equipaggia con «${c.name}».`);
      // un maestro forgia subito un capolavoro, la prima volta che entra al servizio di questo daimyo
      if (c.master && !(p.mastersHired ||= []).includes(id)) { p.mastersHired.push(id); this.forgeMasterwork(p, id); }
      return;
    }
    if (c.type === 'truppa') {
      const pawn = this.hero(p);
      if (!pawn) fail('Il tuo eroe non è sul campo.');
      if (p.army.length >= this.armySlots()) fail('L\'esercito è al completo (8 carte truppa): congeda prima una truppa.');
      this.takeFromHand(p, idx);
      p.army.push(id);
      pawn.troops += c.troops;
      const out = [`+${c.troops} truppe`, ...this.applyGains(p, c)];
      if (c.ready && (pawn.moved || (pawn.mp ?? 9) < this.moveRange(p, pawn))) { pawn.moved = false; pawn.marched = false; pawn.mp = this.moveRange(p, pawn); out.push('la pedina può muovere di nuovo'); }
      if (c.scout1) { for (const h of bfs(pawn.hex, 2).keys()) p.explored.add(h); out.push('esplora i dintorni'); }
      if (c.sabotage) {
        let n = 0;
        for (const h of HEX[pawn.hex].adj) { const t = this.terr[h]; if (HEX[h].land && t.owner !== p.token && t.garrison > 0) { this.garrisonLose(h, c.sabotage); n++; } }
        out.push(`sabota ${n} guarnigion${n === 1 ? 'e' : 'i'}`);
      }
      this.addLog(`«${c.name}» entra nell'esercito di ${this.pawnName(p, pawn)}: ${out.join(', ')}.`);
      return;
    }
    this.takeFromHand(p, idx);
    const out = [];
    switch (c.effect) {
      case 'freeSubmit': p.flags.freeSubmit = true; out.push('la prossima sottomissione è gratuita'); break;
      case 'scout': for (const pw of this.pawns.filter(x => x.owner === p.token)) for (const h of bfs(pw.hex, 2).keys()) p.explored.add(h); out.push('le spie mappano le terre vicine'); break;
      case 'steal': {
        const rich = this.players.filter(o => o !== p).sort((a, b) => b.koku - a.koku)[0];
        if (rich) { const s = Math.min(3, rich.koku); rich.koku -= s; p.koku += s; out.push(`ruba ${s} koku a ${rich.name}`); } else out.push('nessuno da tradire');
        break;
      }
      case 'harvest': for (const i of this.owned(p)) this.terr[i].devastated = 0; out.push('le terre rifioriscono'); break;
    }
    out.push(...this.applyGains(p, c));
    this.recycle(id);
    this.addLog(`${p.name} ${c.type === 'tesoro' ? 'usa il tesoro' : 'gioca'} «${c.name}»: ${out.join(', ')}.`);
  }

  // ---------- scambi fra giocatori (in qualsiasi momento, senza azioni) ----------
  trade(token, a) {
    if (this.phase !== 'playing') fail('Gli scambi sono possibili solo durante la partita.');
    const p = this.player(token);
    this.offers ||= [];
    if (a.type === 'offer') {
      const to = this.players[a.to];
      if (!to || to === p) fail('Scegli un altro daimyo.');
      const give = [...new Set((a.give || []).map(Number))].filter(i => p.hand[i] != null).map(i => p.hand[i]);
      const giveKoku = Math.max(0, Math.floor(+a.giveKoku || 0)), askKoku = Math.max(0, Math.floor(+a.askKoku || 0));
      const ask = a.ask && CARDS[a.ask] ? a.ask : null;
      if (!give.length && !giveKoku) fail('Offri almeno una carta o dei koku.');
      if (giveKoku > p.koku) fail('Non hai abbastanza koku.');
      if (!ask && !askKoku && !a.gift) fail('Chiedi qualcosa in cambio (o segna lo scambio come dono).');
      this.offers = this.offers.filter(o => o.from !== p.token);
      this.offers.push({ id: Date.now() + Math.random(), from: p.token, to: to.token, give, giveKoku, askKoku, ask });
      this.addLog(`🤝 ${p.name} propone uno scambio a ${to.name}.`);
      if (to.ai) {
        const o = this.offers[this.offers.length - 1];
        const ok = aiAcceptsTrade(o) && (!o.ask || to.hand.includes(o.ask)) && to.koku >= o.askKoku;
        this.trade(to.token, { type: 'respond', id: o.id, accept: ok });
      }
    } else if (a.type === 'cancel') {
      this.offers = this.offers.filter(o => o.from !== p.token);
    } else if (a.type === 'respond') {
      const o = this.offers.find(x => x.id === a.id && x.to === p.token);
      if (!o) fail('Offerta non più valida.');
      this.offers = this.offers.filter(x => x !== o);
      const from = this.player(o.from);
      if (!a.accept) { this.addLog(`🤝 ${p.name} rifiuta lo scambio di ${from.name}.`); return; }
      // verifica che tutto sia ancora disponibile
      const fromHand = [...from.hand];
      for (const c of o.give) { const i = fromHand.indexOf(c); if (i < 0) fail(`${from.name} non ha più «${CARDS[c].name}».`); fromHand.splice(i, 1); }
      if (from.koku < o.giveKoku) fail(`${from.name} non ha più abbastanza koku.`);
      if (p.koku < o.askKoku) fail('Non hai abbastanza koku.');
      if (o.ask && !p.hand.includes(o.ask)) fail(`Non hai «${CARDS[o.ask].name}».`);
      from.hand = fromHand; p.hand.push(...o.give);
      from.koku -= o.giveKoku; p.koku += o.giveKoku;
      p.koku -= o.askKoku; from.koku += o.askKoku;
      if (o.ask) { p.hand.splice(p.hand.indexOf(o.ask), 1); from.hand.push(o.ask); }
      const what = [...o.give.map(c => `«${CARDS[c].name}»`), o.giveKoku ? `${o.giveKoku} koku` : ''].filter(Boolean).join(' e ');
      const back = [o.ask ? `«${CARDS[o.ask].name}»` : '', o.askKoku ? `${o.askKoku} koku` : ''].filter(Boolean).join(' e ') || 'nulla (dono)';
      this.addLog(`🤝 Scambio concluso: ${from.name} dà ${what} a ${p.name} in cambio di ${back}.`);
    } else fail('Operazione di scambio sconosciuta.');
  }

  // ---------- vista per il client ----------
  publicPlayer(p, me) {
    const own = this.owned(p);
    return {
      token: p.token === me ? p.token : undefined, id: this.players.indexOf(p), name: p.name, faction: p.faction, connected: p.connected,
      host: p.token === this.hostToken, me: p.token === me, ai: !!p.ai,
      koku: p.koku, res: this.res(p), prestige: p.prestige, ap: p.ap, territories: own.length, castles: own.filter(i => this.terr[i].castle).length,
      equip: p.equip, army: p.army, heroDown: p.heroDown || null, handCount: p.hand.length, hand: p.token === me ? p.hand : undefined, flags: p.token === me ? p.flags : undefined,
    };
  }
  view(me) {
    const meP = this.players.find(p => p.token === me);
    const idx = t => (t === 'ninja' ? 'ninja' : t ? this.players.findIndex(p => p.token === t) : null);
    const base = { code: this.code, tutorial: !!this.tutorial, difficulty: this.difficulty || 'normale', phase: this.phase, round: this.round, maxRounds: MAX_ROUNDS, shogunPrestige: SHOGUN_PRESTIGE,
      players: this.players.map(p => this.publicPlayer(p, me)), turn: this.turnIdx, log: this.log.slice(-60),
      winner: this.winner ? this.players.findIndex(p => p.token === this.winner) : null };
    if (this.phase === 'lobby') return base;
    const explored = meP ? meP.explored : new Set(HEX.map(h => h.id));
    base.territories = this.terr.map((t, i) => explored.has(i)
      ? { o: idx(t.owner), g: t.garrison, gt: this.garrisonType(i), gm: this.garrisonMix(i), c: t.castle ? 1 : 0, d: t.devastated }
      : { fog: 1 });
    base.pawns = this.pawns.filter(x => explored.has(x.hex) || x.owner === me)
      .map(x => ({ id: x.id, o: idx(x.owner), hex: x.hex, troops: x.troops, hero: x.hero, moved: x.moved, marched: x.owner === me ? !!x.marched : undefined, mp: x.owner === me ? this.mpOf(this.players.find(q => q.token === x.owner), x) : undefined, mpMax: x.owner === me ? this.moveRange(this.players.find(q => q.token === x.owner), x) : undefined }));
    // caserma dei castelli: costi di addestramento e di forgia per questo giocatore
    if (meP) base.barracks = { train: CASTLE_GARRISON, forge: CASTLE_CARDS, cost: Object.fromEntries(Object.entries(UNIT_COST).map(([u, c]) => [u, { cost: c.cost, train: this.trainCost(u), req: c.req || null, miss: this.unitReq(meP, u) }])), produced: meP.flags?.prod || [], castle: this.castleCost(meP), recruit: RECRUIT_COST, max: GARRISON_MAX, rate: Object.fromEntries(Object.entries(GARRISON).map(([k, v]) => [k, v.rate])) };
    base.yields = TERRAIN_YIELD; base.capitalYield = CAPITAL_YIELD;
    base.goods = Object.fromEntries(Object.keys(GOODS_BASE).map(k => [k, { base: GOODS_BASE[k], buy1: this.goodsQuote(k, 1, 'buy'), buy5: this.goodsQuote(k, 5, 'buy'), sell1: this.goodsQuote(k, 1, 'sell', meP), sell5: this.goodsQuote(k, 5, 'sell', meP) }]));
    // resoconti delle battaglie in cui il giocatore è coinvolto
    base.battles = (this.battles || []).filter(b => b.tokens.includes(me)).map(({ tokens, ...b }) => b);
    // domini dei clan: informazione pubblica, usata per l'alone colorato sulla mappa
    base.domains = this.terr.map((t, i) => (t.owner && t.owner !== 'ninja' ? [i, idx(t.owner)] : null)).filter(Boolean);
    base.offers = (this.offers || []).filter(o => o.from === me || o.to === me).map(o => ({ id: o.id, from: idx(o.from), to: idx(o.to), give: o.give, giveKoku: o.giveKoku, askKoku: o.askKoku, ask: o.ask }));
    if (meP && this.current() === meP) {
      base.pile = { deck: this.deck.length, discard: this.discard.length, recent: this.discard.slice(-15).reverse(), draw: this.drawCount(meP), drawText: meP.faction === 'asagiri' ? '1 carta a ogni turno, 2 nei round dispari' : '1 carta a ogni turno' };
      base.reach = Object.fromEntries(this.pawns.filter(x => x.owner === me && !x.moved).map(x => [x.id, this.reachable(meP, x)]));
      base.reachFree = Object.fromEntries(this.pawns.filter(x => x.owner === me && !x.moved).map(x => [x.id, this.reachFree(meP, x)]));
      base.submitCosts = Object.fromEntries(this.terr.map((t, i) => [i, t.owner === null && HEX[i].land && !HEX[i].capital ? this.submitCost(meP, i) : null]).filter(e => e[1] !== null && explored.has(+e[0])));
    }
    return base;
  }
}

module.exports = { Game, GameError, MAP, FACTIONS, CARDS };
