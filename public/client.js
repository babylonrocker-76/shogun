/* Client del gioco: lobby, mappa SVG con pan/zoom, pannelli di gioco. */
const $ = s => document.querySelector(s);
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const html = (s) => { const d = document.createElement('div'); d.innerHTML = s.trim(); return d.firstChild; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const socket = io();
let MAP, FACTIONS, CARDS, S = null;
let selHex = null, selPawn = null;
const NINJA_COLOR = '#222';

// ---------- sessione ----------
const saved = JSON.parse(localStorage.getItem('shogun') || '{}');
$('#name').value = saved.name || '';
socket.on('connect', () => socket.emit('hello', { token: saved.token, code: saved.code }));
socket.on('session', ({ token }) => { saved.token = token; persist(); });
const persist = () => localStorage.setItem('shogun', JSON.stringify(saved));
socket.on('toast', toast);
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 3200); }

socket.on('static', d => { MAP = d.map; FACTIONS = d.factions; CARDS = d.cards; buildBoard(); if (S) render(); });
socket.on('rooms', rooms => {
  const ul = $('#rooms'); ul.innerHTML = '';
  if (!rooms.length) ul.innerHTML = '<li style="cursor:default"><i>Nessuna stanza: creane una!</i></li>';
  for (const r of rooms) {
    const li = html(`<li><span class="code">${r.code}</span> ${r.phase === 'lobby' ? 'in attesa' : 'in corso'} · ${r.players.map(esc).join(', ')}</li>`);
    li.onclick = () => { $('#code').value = r.code; join(); };
    ul.appendChild(li);
  }
});
socket.on('state', st => {
  S = st;
  saved.code = st ? st.code : null; persist();
  render();
});

const myName = () => { const n = $('#name').value.trim() || 'Daimyo'; saved.name = n; persist(); return n; };
$('#btnCreate').onclick = () => socket.emit('create', { name: myName() });
const join = () => socket.emit('join', { code: $('#code').value, name: myName() });
$('#btnJoin').onclick = join;
$('#btnLeave').onclick = () => socket.emit('leave');
$('#btnStart').onclick = () => socket.emit('start');
$('#btnEnd').onclick = () => act('end');
$('#chat').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.value.trim()) { socket.emit('chat', e.target.value); e.target.value = ''; } });
const act = (type, extra = {}) => socket.emit('act', { type, ...extra });

const me = () => S?.players.find(p => p.me);
const myIdx = () => S?.players.findIndex(p => p.me);
const myTurn = () => S && S.phase === 'playing' && S.turn === myIdx();
const colorOf = o => (o === 'ninja' ? NINJA_COLOR : o == null ? null : FACTIONS[S.players[o].faction].color);

// ---------- render generale ----------
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id); }
function render() {
  if (!MAP) return;
  if (!S) return show('home');
  if (S.phase === 'lobby') { show('lobby'); return renderLobby(); }
  show('game');
  if (!render.fitted) { const hero = S.pawns.find(p => p.o === myIdx() && p.hero); hero ? centerOn(hero.hex, 1.1) : fitView(); render.fitted = true; }
  renderGame();
}

function renderLobby() {
  $('#lobbyCode').textContent = S.code;
  $('#lobbyPlayers').innerHTML = S.players.map(p => `<span class="pchip" style="border-color:${p.faction ? FACTIONS[p.faction].color : '#999'}">${p.host ? '👑 ' : ''}${esc(p.name)}${p.me ? ' (tu)' : ''} · ${p.faction ? FACTIONS[p.faction].name : '<i>sceglie…</i>'}</span>`).join('');
  const grid = $('#factionGrid'); grid.innerHTML = '';
  for (const [id, f] of Object.entries(FACTIONS)) {
    const owner = S.players.find(p => p.faction === id);
    const d = html(`<div class="faction ${owner?.me ? 'mine' : owner ? 'taken' : ''}">
      ${owner ? `<span class="owner">${esc(owner.name)}</span>` : ''}
      <div class="mon" style="background:${f.color}">${f.mon}</div><h3>${f.name}</h3><div class="motto">«${f.motto}»</div>
      <p>${f.desc}</p><p class="hero"><b>Eroe: ${f.hero.name}</b> (forza +${f.hero.power}). ${f.hero.desc}</p></div>`);
    d.onclick = () => socket.emit('faction', id);
    grid.appendChild(d);
  }
  const host = me()?.host;
  $('#btnStart').disabled = !host || S.players.some(p => !p.faction);
  $('#btnStart').textContent = host ? 'Inizia la partita' : 'In attesa dell\'host…';
}

// ---------- mappa ----------
let hexEls = [], view = { x: 0, y: 0, k: 1 };
function hexPoints(x, y, r) { const pts = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); pts.push((x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1)); } return pts.join(' '); }
function buildBoard() {
  const land = $('#landLayer'); land.innerHTML = '';
  el('image', { href: MAP.image, x: 0, y: 0, width: MAP.width, height: MAP.height, preserveAspectRatio: 'none' }, land);
  const hl = $('#hexLayer'); hl.innerHTML = '';
  const labels = $('#labelLayer'); labels.innerHTML = '';
  hexEls = MAP.hexes.map(h => {
    const poly = el('polygon', { points: hexPoints(h.x, h.y, MAP.R), class: 'hex ' + (h.foreign ? 'foreign' : h.sea ? 'sea' : 'land'), 'data-id': h.id }, hl);
    let glyph = null, castle = null, name = null;
    if (h.land) {
      glyph = el('text', { x: h.x, y: h.y + 3, class: 'glyph' }, labels);
      castle = el('text', { x: h.x, y: h.y - 12, class: 'castle' }, labels);
      name = el('text', { x: h.x, y: h.y + 16, class: 'hexname' }, labels); name.textContent = h.name;
    }
    return { poly, glyph, castle, name };
  });
  hl.onclick = e => { const id = e.target.dataset?.id; if (id != null && !dragMoved) onHexClick(+id); };
  hl.onmousemove = e => { const id = e.target.dataset?.id; if (id != null) hover(e, +id); };
  hl.onmouseleave = () => $('#hover').style.display = 'none';
}
function fitView() {
  const W = innerWidth, H = innerHeight;
  const k = Math.min((W - 360) / MAP.width, H / MAP.height) * 0.98;
  view = { k, x: (W - 360 - MAP.width * k) / 2, y: (H - MAP.height * k) / 2 + 20 };
  applyView();
}
function applyView() {
  $('#viewport').setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
  $('#board').classList.toggle('zoomed', view.k > 1.3);
}
function centerOn(hexId, k) {
  const h = MAP.hexes[hexId], W = innerWidth - 360, H = innerHeight;
  view.k = k; view.x = W / 2 - h.x * k; view.y = H / 2 - h.y * k; applyView();
}
function zoomAt(f, cx, cy) {
  const k = Math.min(6, Math.max(0.25, view.k * f)); f = k / view.k;
  view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.k = k; applyView();
}
// rotella = zoom, trascinamento = pan
const board = $('#board');
board.addEventListener('wheel', e => { e.preventDefault(); const r = board.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
let drag = null, dragMoved = false;
board.addEventListener('mousedown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; dragMoved = false; });
addEventListener('mousemove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) { dragMoved = true; board.classList.add('dragging'); }
  if (dragMoved) { view.x = drag.vx + dx; view.y = drag.vy + dy; applyView(); }
});
addEventListener('mouseup', () => { drag = null; board.classList.remove('dragging'); setTimeout(() => dragMoved = false, 0); });
// touch: un dito trascina, due dita zoom
let touch = null;
board.addEventListener('touchstart', e => { const t = [...e.touches]; touch = { t, view: { ...view } }; dragMoved = false; }, { passive: true });
board.addEventListener('touchmove', e => {
  if (!touch) return; e.preventDefault();
  const t = [...e.touches];
  if (t.length === 1 && touch.t.length === 1) { const dx = t[0].clientX - touch.t[0].clientX, dy = t[0].clientY - touch.t[0].clientY; if (Math.abs(dx) + Math.abs(dy) > 6) dragMoved = true; view.x = touch.view.x + dx; view.y = touch.view.y + dy; applyView(); }
  else if (t.length === 2 && touch.t.length === 2) {
    const d = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const f = d(t[0], t[1]) / d(touch.t[0], touch.t[1]); const cx = (t[0].clientX + t[1].clientX) / 2, cy = (t[0].clientY + t[1].clientY) / 2;
    view = { ...touch.view }; zoomAt(f, cx, cy); dragMoved = true;
  }
}, { passive: false });
board.addEventListener('touchend', () => { touch = null; });
for (const b of document.querySelectorAll('#zoomCtl button')) b.onclick = () => { const z = +b.dataset.z; if (!z) return fitView(); zoomAt(z, (innerWidth - 360) / 2, innerHeight / 2); };
addEventListener('resize', () => MAP && S?.phase === 'playing' && applyView());

function hover(e, id) {
  const h = MAP.hexes[id], t = S?.territories?.[id]; if (!t) return;
  const box = $('#hover');
  box.innerHTML = !h.land ? `<b>${h.name}</b> · ${h.terrain}` : t.fog ? `<b>Terra inesplorata</b>` : `<b>${h.name}</b> · ${h.terrain}${h.capital ? ' · capitale' : ''}<br>${ownerLabel(t.o)} · guarnigione ${t.g}${t.c ? ' · 🏯' : ''}${t.d ? ' · devastato' : ''}`;
  box.style.display = 'block'; box.style.left = (e.clientX + 14) + 'px'; box.style.top = (e.clientY + 14) + 'px';
}
const ownerLabel = o => o === 'ninja' ? 'Kage no Kuni (ninja)' : o == null ? 'Indipendente' : esc(S.players[o].name);

function renderMap() {
  const reach = new Set(selPawn && S.reach?.[selPawn] || []);
  MAP.hexes.forEach((h, i) => {
    const t = S.territories[i], E = hexEls[i];
    let fill = 'none', op = 1;
    if (h.land) {
      if (t.fog) { fill = 'url(#kumo)'; op = 1; }
      else if (t.d) { fill = '#4a2a12'; op = 0.5; }
      else if (t.o != null) { fill = colorOf(t.o); op = t.o === 'ninja' ? 0.62 : 0.4; }
      else { fill = '#fff'; op = 0.04; }
    }
    E.poly.setAttribute('fill', fill); E.poly.setAttribute('fill-opacity', op);
    E.poly.classList.toggle('sel', selHex === i);
    E.poly.classList.toggle('reach', reach.has(i));
    E.poly.classList.toggle('owned', h.land && !t.fog && t.o != null && t.o !== 'ninja');
    if (E.poly.classList.contains('owned')) E.poly.style.stroke = colorOf(t.o); else E.poly.style.stroke = '';
    if (!h.land) return;
    E.glyph.textContent = t.fog ? '' : h.capital ? '京' : t.o === 'ninja' ? '忍' : '';
    E.glyph.setAttribute('class', 'glyph' + (t.fog ? ' fog' : h.capital ? ' capital' : t.o === 'ninja' ? ' ninja' : ''));
    E.castle.textContent = !t.fog && t.c ? '🏯' : '';
    E.name.style.display = t.fog ? 'none' : '';
  });
  // pedine
  const pl = $('#pawnLayer'); pl.innerHTML = '';
  const byHex = {};
  for (const pw of S.pawns) (byHex[pw.hex] ||= []).push(pw);
  for (const [hex, list] of Object.entries(byHex)) list.forEach((pw, k) => {
    const h = MAP.hexes[hex], f = FACTIONS[S.players[pw.o].faction];
    const off = list.length > 1 ? (k - (list.length - 1) / 2) * 14 : 0;
    const g = el('g', { class: 'pawn' + (selPawn === pw.id ? ' sel' : '') + (pw.moved && pw.o === myIdx() && myTurn() ? ' moved' : ''), transform: `translate(${h.x + off},${h.y + 2})` }, pl);
    if (pw.hero) el('circle', { r: 14, fill: 'url(#gold)', stroke: '#5a4100', 'stroke-width': 1.5 }, g);
    el('circle', { r: pw.hero ? 11 : 9, fill: f.color, stroke: '#111', 'stroke-width': 1.5, class: 'body' }, g);
    const tx = el('text', { fill: '#fff', 'font-size': pw.hero ? 12 : 10 }, g); tx.textContent = f.mon;
    el('circle', { cx: 10, cy: 10, r: 6.5, fill: '#fffaf0', stroke: '#111' }, g);
    const n = el('text', { x: 10, y: 10.5, 'font-size': 8.5, 'font-weight': 'bold' }, g); n.textContent = pw.troops;
    const title = el('title', {}, g); title.textContent = (pw.hero ? f.hero.name : 'Armata') + ` di ${S.players[pw.o].name} · ${pw.troops} truppe`;
    g.addEventListener('click', e => { if (dragMoved) return; e.stopPropagation(); onPawnClick(pw); });
  });
}

function onHexClick(id) {
  // con una pedina selezionata, un secondo click su un esagono raggiungibile già selezionato = muovi
  if (selPawn && selHex === id && myTurn() && (S.reach?.[selPawn] || []).includes(id)) return act('move', { pawnId: selPawn, hex: id });
  selHex = id; renderGame();
}
function onPawnClick(pw) {
  if (pw.o === myIdx()) { selPawn = selPawn === pw.id ? null : pw.id; selHex = pw.hex; }
  else selHex = pw.hex;
  renderGame();
}

// ---------- pannelli ----------
function renderGame() {
  if (selPawn && !S.pawns.some(p => p.id === selPawn && p.o === myIdx())) selPawn = null;
  renderMap();
  const cur = S.players[S.turn], m = me();
  $('#turnInfo').innerHTML = S.phase === 'ended' ? 'Partita conclusa' : `Round ${S.round}/${S.maxRounds} · turno di <b style="color:${FACTIONS[cur.faction].color};background:#f1e6cc;padding:0 5px;border-radius:2px">${esc(cur.name)}</b>${myTurn() ? ` · azioni rimaste: <b>${m.ap}</b>` : ''}`;
  $('#myRes').innerHTML = m ? `💰 ${m.koku} koku · ⭐ ${m.prestige}/${S.shogunPrestige} prestigio · 🃏 ${m.hand.length}` : '';
  $('#btnEnd').disabled = !myTurn();

  $('#playersBox').innerHTML = S.players.map((p, i) => { const f = FACTIONS[p.faction]; return `<div class="pl ${i === S.turn ? 'turn' : ''} ${p.connected ? '' : 'off'}">
    <span class="dot" style="background:${f.color}">${f.mon}</span><div><b>${esc(p.name)}</b>${p.me ? ' (tu)' : ''}<br><small>${f.name}</small></div>
    <div class="stats">⭐ ${p.prestige} · 💰 ${p.koku}<br>🗾 ${p.territories} · 🏯 ${p.castles} · 🃏 ${p.handCount}</div></div>`; }).join('');

  renderSelection();
  renderCards();
  const log = $('#log'); const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 30;
  log.innerHTML = S.log.map(l => `<div>${esc(l.msg)}</div>`).join('');
  if (atBottom || !renderGame.once) { log.scrollTop = log.scrollHeight; renderGame.once = true; }

  const w = $('#winner');
  if (S.phase === 'ended' && S.winner != null) {
    const p = S.players[S.winner];
    w.innerHTML = `<div class="big">将軍</div><div><b>${esc(p.name)}</b> del ${FACTIONS[p.faction].name}<br>è il nuovo Shōgun del Giappone!</div><button onclick="document.getElementById('winner').classList.add('hidden')">Chiudi</button>`;
    if (!renderGame.shownWin) { w.classList.remove('hidden'); renderGame.shownWin = true; }
  }
}

function renderSelection() {
  const box = $('#selBox'); box.innerHTML = '';
  const pawn = S.pawns.find(p => p.id === selPawn);
  const mine = myTurn();
  if (pawn) {
    const f = FACTIONS[S.players[pawn.o].faction];
    box.appendChild(html(`<div><h4>Pedina selezionata</h4><b>${pawn.hero ? f.hero.name : 'Armata'}</b> · ${pawn.troops} truppe${pawn.moved ? ' · già mossa' : ''}<br><small>Clicca un esagono per agire con questa pedina.</small></div>`));
  }
  if (selHex == null) { box.appendChild(html(`<div><h4>Territorio</h4><i>Clicca un esagono o una tua pedina. Rotella per lo zoom, trascina per muovere la mappa.</i></div>`)); return; }
  const h = MAP.hexes[selHex], t = S.territories[selHex];
  const info = !h.land ? `<b>${h.name}</b><br>${h.foreign ? 'Terre straniere: fuori dal gioco.' : `Mare (${h.terrain}). Tutti possono attraversarlo; solo gli Shiranami possono fermarsi qui.`}` : t.fog ? `<b>Terra inesplorata</b><br><small>Esplorala con una pedina adiacente.</small>`
    : `<b>${h.name}</b> <small>(${h.region})</small><br>Terreno: ${h.terrain} · valore ${h.value} koku${h.coastal ? ' · costiero' : ''}<br>Signore: ${ownerLabel(t.o)} · guarnigione ${t.g}${t.c ? ' · castello 🏯' : ''}${t.d ? ` · <b>devastato</b> (${t.d})` : ''}`;
  box.appendChild(html(`<div><h4>Territorio</h4>${info}</div>`));
  if (!mine || h.foreign) return;
  const acts = document.createElement('div'); acts.className = 'actions';
  const btn = (label, fn, enabled, title = '') => { const b = document.createElement('button'); b.textContent = label; b.disabled = !enabled; b.title = title; b.onclick = fn; acts.appendChild(b); };
  const near = pawn && (pawn.hex === selHex || h.adj.includes(pawn.hex));
  const myI = myIdx();
  if (pawn) {
    btn('🚶 Muovi qui', () => { act('move', { pawnId: pawn.id, hex: selHex }); }, (S.reach?.[pawn.id] || []).includes(selHex));
    if (h.land) btn('🔍 Esplora', () => act('explore', { pawnId: pawn.id, hex: selHex }), near && t.fog);
    if (h.land) btn('🔥 Razzia', () => act('raid', { pawnId: pawn.id, hex: selHex }), near && !t.fog && t.o !== myI && t.o !== 'ninja' && !t.d, 'Saccheggia: koku subito, ma -1 prestigio e territorio devastato');
    if (h.land) btn('⚔ Conquista', () => act('conquer', { pawnId: pawn.id, hex: selHex }), !t.fog && pawn.hex !== selHex && h.adj.includes(pawn.hex) && (t.o !== myI || S.pawns.some(x => x.hex === selHex && x.o !== myI)));
  }
  if (h.land && !t.fog && t.o == null && !h.capital) {
    const cost = S.submitCosts?.[selHex];
    btn(`🤝 Sottometti (${cost} koku)`, () => act('submit', { hex: selHex }), cost != null && me().koku >= cost, 'Ottieni il territorio pagando un tributo');
  }
  if (h.land && !t.fog && t.o === myI) {
    if (t.c) btn('🪖 Recluta (3 koku)', () => act('recruit', { hex: selHex }), me().koku >= 3);
    else btn('🏯 Costruisci castello (6 koku)', () => act('castle', { hex: selHex }), me().koku >= 6);
  }
  if (!pawn && !acts.children.length) acts.appendChild(html('<small><i>Seleziona una tua pedina per esplorare, muovere, razziare o conquistare.</i></small>'));
  box.appendChild(acts);
}

function cardEl(id, extra = '') {
  const c = CARDS[id];
  return html(`<div class="card ${c.type}"><span class="ty ${c.type}">${c.type}</span><b>${c.name}</b><span>${c.text}</span>${extra}</div>`);
}
function renderCards() {
  const m = me(), mine = myTurn();
  const hand = $('#hand'); hand.innerHTML = '';
  (m.hand || []).forEach((id, idx) => {
    const c = CARDS[id];
    const label = c.type === 'equip' ? 'Equipaggia' : c.type === 'seguace' ? 'Arruola' : 'Gioca';
    const d = cardEl(id, mine ? `<div class="cardmenu"><button class="play">${label}</button><button class="disc" title="Scarta per 1 koku">Scarta</button></div>` : '');
    if (mine) {
      d.querySelector('.play').onclick = () => {
        if (c.type === 'seguace' && !selPawn) return toast('Seleziona prima la pedina a cui aggiungere le truppe.');
        act('play', { idx, pawnId: selPawn });
      };
      d.querySelector('.disc').onclick = () => act('discard', { idx });
    }
    hand.appendChild(d);
  });
  if (!m.hand?.length) hand.innerHTML = '<small><i>Nessuna carta.</i></small>';
  const eq = $('#equip'); eq.innerHTML = '';
  m.equip.forEach((id, idx) => {
    const d = cardEl(id, mine ? '<div class="cardmenu"><button>Rimuovi</button></div>' : '');
    if (mine) d.querySelector('button').onclick = () => act('unequip', { idx });
    eq.appendChild(d);
  });
  if (!m.equip.length) eq.innerHTML = `<small><i>Slot liberi: ${FACTIONS[m.faction].hero.slots || 3}</i></small>`;
  const mk = $('#market'); mk.innerHTML = '';
  S.market.forEach((id, idx) => {
    const cost = S.cardCosts ? S.cardCosts[idx] : CARDS[id].cost;
    const d = cardEl(id, `<span class="cost">💰 ${cost}</span>${mine ? '<div class="cardmenu"><button>Acquista</button></div>' : ''}`);
    if (mine) { const b = d.querySelector('button'); b.disabled = m.koku < cost; b.onclick = () => act('buy', { idx }); }
    mk.appendChild(d);
  });
}
