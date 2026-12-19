// Intelligenza artificiale dei clan non scelti dai giocatori.
// Ogni chiamata a aiStep compie UNA mossa (così i giocatori la vedono avvenire); ritorna false quando il turno è finito.
const { FACTIONS, CARDS } = require('./data');

function aiStep(g, p, HEX, MAP) {
  const tryAct = a => { try { g.act(p.token, a); return true; } catch (e) { if (e.name !== 'GameError') throw e; return false; } };
  const myPawns = () => g.pawns.filter(x => x.owner === p.token);
  const hero = myPawns().find(x => x.hero);
  const dist = (a, b) => { const A = HEX[a], B = HEX[b]; return (Math.abs(A.q - B.q) + Math.abs(A.r - B.r) + Math.abs(A.q + A.r - B.q - B.r)) / 2; };
  // nella partita guidata i clan IA restano tranquilli per i primi round, mentre il giocatore impara
  if (g.tutorial && g.round <= 3) return finish(g, p, tryAct);
  // livelli di difficoltà: tregua con i giocatori umani, margine richiesto per attaccare, quando puntare su Kyōto, quante truppe arruolare
  const D = { facile: { peace: 12, margin: 5, kyoto: 16, army: 3, buy: Infinity, conq: 1 }, normale: { peace: 8, margin: 4, kyoto: 14, army: 5, buy: 22, conq: 1 }, difficile: { peace: 0, margin: 3, kyoto: 11, army: 8, buy: 10, conq: 3 } }[g.difficulty || 'normale'];
  const isHuman = tok => tok && tok !== 'ninja' && g.players.some(x => x.token === tok && !x.ai);
  const canHit = tok => !isHuman(tok) || g.round > D.peace;
  const strength = pw => g.attackPower(p, pw, pw.hex) + (p.flags.ambush || 0);

  // eroe prigioniero: paga il riscatto appena può permetterselo
  if (p.heroDown?.state === 'prigioniero' && p.koku >= p.heroDown.ransom + 3 && tryAct({ type: 'ransom' })) return true;
  // 1) carte: arruola truppe sull'eroe, equipaggia, usa tattiche e tesori (senza azioni)
  for (let i = 0; i < p.hand.length; i++) {
    const c = CARDS[p.hand[i]];
    if (c.type === 'truppa' && hero && p.army.length < D.army) { if (tryAct({ type: 'play', idx: i })) return true; }
    else if ((c.type === 'equip' || c.equip) && p.equip.length < g.heroSlots(p)) { if (tryAct({ type: 'play', idx: i })) return true; }
    else if (c.type === 'tattica' || (c.type === 'tesoro' && !c.equip)) {
      if (c.effect === 'freeSubmit' && !g.terr.some((t, h) => t.owner === null && HEX[h].land && p.explored.has(h))) continue;
      if ((c.gAmbush && !c.gAp && !c.gKoku && !c.gPrestige && !c.gDraw) && p.ap < 1) continue;
      if (tryAct({ type: 'play', idx: i, pawnId: hero?.id })) return true;
    }
  }
  // produzione dei castelli (non costa azioni, una truppa per castello a turno): prima delle azioni, così non si perde
  const castles = g.owned(p).filter(h => g.terr[h].castle);
  const { UNIT_COST } = require('./data');
  const reserve = 6; // koku tenuti da parte per sottomettere e per gli imprevisti
  // sceglie il tipo migliore che può permettersi (dall'ultimo, il più forte), lasciando la riserva
  const best = list => [...list].reverse().find(u => !g.unitReq(p, u).length && g.canPay(p, Object.fromEntries(Object.entries(UNIT_COST[u].cost).map(([k, v]) => [k, k === 'koku' ? v + reserve : v]))));
  for (const h of castles) {
    if ((p.flags.prod || []).includes(h) || g.enemyPawnsAt(h, p.token).length) continue;
    // guarnigione dei castelli sguarniti
    if (g.terr[h].garrison < (g.difficulty === 'facile' ? 3 : 5)) { const u = best(['milizia', 'arcieri', 'fanteria', 'naginata', 'samurai']); if (u && tryAct({ type: 'train', hex: h, unit: u })) return true; }
    // carte truppa per l'esercito dell'eroe
    if (hero && p.army.length < D.army && p.koku >= 8 + (D.buy === Infinity ? 6 : 0)) {
      const u = best(['fanteria', 'arcieri', 'naginata', 'cavleggera', 'samurai', 'yabusame', 'samcavallo']);
      if (u && tryAct({ type: 'forge', hex: h, unit: u })) return true;
    }
    // truppe semplici: rinforzano la pedina nel castello o formano una nuova armata
    if (p.koku >= 10 + reserve && tryAct({ type: 'recruit', hex: h })) return true;
  }
  if (p.ap <= 0) return finish(g, p, tryAct);

  // 2) per ogni pedina: conquista vantaggiosa, sottomissione, esplorazione
  for (const pw of myPawns()) {
    const adj = HEX[pw.hex].adj.filter(h => HEX[h].land);
    // conquista se la forza attesa supera la difesa
    let best = null;
    for (const h of adj) {
      const t = g.terr[h];
      if (!p.explored.has(h) || t.owner === p.token) continue;
      const enemies = g.enemyPawnsAt(h, p.token);
      if (!canHit(t.owner) || enemies.some(e => !canHit(e.owner))) continue;
      if (HEX[h].capital && g.round < D.kyoto) continue;
      const calc = g.battleCalc(p, pw, h);
      const margin = calc.att - calc.def;
      const value = (HEX[h].capital ? 10 : 0) + HEX[h].value + (t.owner && t.owner !== 'ninja' ? 2 : 0) + (t.owner === 'ninja' ? 3 : 0);
      if (margin >= D.margin && (!best || value > best.value)) best = { h, value };
    }
    if (best && (p.flags.aiConq || 0) < D.conq && tryAct({ type: 'conquer', pawnId: pw.id, hex: best.h })) { p.flags.aiConq = (p.flags.aiConq || 0) + 1; return true; }
    // sottometti un vicino indipendente se ci sono koku
    const subs = adj.filter(h => g.terr[h].owner === null && p.explored.has(h) && !HEX[h].capital).sort((a, b) => HEX[b].value - HEX[a].value);
    if ((p.flags.aiConq || 0) < D.conq) for (const h of subs) if (p.koku >= g.submitCost(p, h) + 2 && tryAct({ type: 'submit', hex: h })) { p.flags.aiConq = (p.flags.aiConq || 0) + 1; return true; }
    // esplora
    const fog = adj.find(h => !p.explored.has(h));
    if (fog != null && tryAct({ type: 'explore', pawnId: pw.id, hex: fog })) return true;
  }
  // 3) mercato e castelli
  // mercato delle merci: vende i materiali in eccesso, compra ciò che manca per un castello se è ricco
  // castelli: al massimo 1 ogni 6 territori (minimo 1), e solo se c'è un territorio di valore dove costruirlo
  const castleCap = Math.max(1, Math.floor(g.owned(p).length / 6)), CB = g.castleCost(p);
  { const { GOODS_BASE } = require('./data'), r = g.res(p), CASTLE_BUILD = CB;
    for (const k of Object.keys(GOODS_BASE)) if (r[k] > 25 && tryAct({ type: 'goods', res: k, qty: 5, side: 'sell' })) return true;
    if (p.koku >= 30 && castles.length < castleCap) for (const k of Object.keys(GOODS_BASE)) { const need = (CASTLE_BUILD[k] || 0) - r[k]; if (need > 0 && g.goodsQuote(k, Math.min(5, need), 'buy') <= p.koku - CASTLE_BUILD.koku - 4) { if (tryAct({ type: 'goods', res: k, qty: Math.min(5, need), side: 'buy' })) return true; } } }
  if (castles.length < castleCap && g.canPay(p, CB)) { const h = g.owned(p).find(h => !g.terr[h].castle && HEX[h].value >= 2); if (h != null && tryAct({ type: 'castle', hex: h })) return true; }
  // 4) movimento: verso Kyōto se forte, altrimenti verso terre da prendere
  for (const pw of myPawns().filter(x => !x.moved)) {
    const reach = g.reachable(p, pw);
    if (!reach.length) continue;
    let target;
    if (g.round >= D.kyoto && (() => { const c = g.battleCalc(p, pw, MAP.kyoto); return c.att - c.def >= D.margin; })()) target = MAP.kyoto;
    else {
      let bd = Infinity;
      for (const h of HEX) {
        if (!h.land) continue;
        const t = g.terr[h.id];
        const interesting = !p.explored.has(h.id) || (t.owner === null && !h.capital) || (t.owner && t.owner !== p.token && t.owner !== 'ninja' && canHit(t.owner) && strength(pw) >= t.garrison * 2 + 4);
        if (!interesting) continue;
        const d = dist(pw.hex, h.id);
        if (d < bd && d > 0) { bd = d; target = h.id; }
      }
    }
    if (target == null) continue;
    const here = dist(pw.hex, target);
    const step = reach.reduce((b, h) => (dist(h, target) < dist(b, target) ? h : b), reach[0]);
    if (dist(step, target) < here && tryAct({ type: 'move', pawnId: pw.id, hex: step })) return true;
  }
  return finish(g, p, tryAct);
}

function finish(g, p, tryAct) {
  while (p.hand.length > g.handLimit(p)) tryAct({ type: 'discard', idx: 0 });
  tryAct({ type: 'end' });
  return false;
}

// Risposta automatica dell'IA a una proposta di scambio: accetta se ci guadagna.
function aiAcceptsTrade(offer) {
  const val = id => (CARDS[id].tier ? CARDS[id].tier * 4 : CARDS[id].cost || 2);
  const gain = offer.give.reduce((s, id) => s + val(id), 0) + offer.giveKoku;
  const loss = offer.askKoku + (offer.ask ? val(offer.ask) + 2 : 0);
  return gain >= loss;
}

module.exports = { aiStep, aiAcceptsTrade };
