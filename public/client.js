/* Client del gioco: lobby, mappa SVG con pan/zoom, pannelli di gioco. */
const $ = s => document.querySelector(s);
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const html = (s) => { const d = document.createElement('div'); d.innerHTML = s.trim(); return d.firstChild; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const socket = io();
let MAP, FACTIONS, CARDS, S = null;
let selHex = null, selPawn = null, selOther = null;
const NINJA_COLOR = '#222';
const SIDE = 520;

// ---------- sessione ----------
const saved = JSON.parse(localStorage.getItem('shogun') || '{}');
$('#name').value = saved.name || '';
socket.on('connect', () => socket.emit('hello', { token: saved.token, code: saved.code }));
socket.on('session', ({ token }) => { saved.token = token; persist(); });
const persist = () => localStorage.setItem('shogun', JSON.stringify(saved));
socket.on('toast', toast);
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 3200); }

socket.on('static', d => { MAP = d.map; FACTIONS = d.factions; CARDS = d.cards; buildBoard(); renderHomeMons(); socket.emit('saves'); if (S) render(); });
function renderHomeMons() {
  $('#homeMons').innerHTML = Object.values(FACTIONS).map(f => `<span class="hm" style="--clan:${f.color}" title="${f.name}">${f.mon}</span>`).join('') + '<span class="hm ninja" title="Kage no Kuni, la nazione ninja">忍</span>';
}
// ritratto dell'eroe di ogni clan nella scelta delle fazioni
const HERO_ART = { kurogane: 'samurai', hayabusa: 'yabusame', shiranami: 'ronin', kitsune: 'sohei', asagiri: 'shinobi', onikuma: 'naginata' };
socket.on('rooms', rooms => {
  const ul = $('#rooms'); ul.innerHTML = '';
  if (!rooms.some(r => r.phase === 'lobby')) ul.innerHTML = '<li class="none"><i>Nessuna stanza aperta: creane una!</i></li>';
  for (const r of rooms.filter(r => r.phase === 'lobby').slice(0, 4)) {
    const li = html(`<li><span class="code">${r.code}</span><span class="rp">${r.players.map(esc).join(', ')}</span><span class="rs ${r.phase === 'lobby' ? 'open' : ''}">${r.phase === 'lobby' ? 'in attesa' : 'in corso'}</span></li>`);
    li.onclick = () => { $('#code').value = r.code; join(); };
    ul.appendChild(li);
  }
});
socket.on('state', st => {
  if (!st || (S && st.code !== S.code)) { render.fitted = false; renderGame.shownWin = false; }
  S = st;
  if (window.audioOnState) audioOnState(st, !!st && st.phase !== 'lobby' && st.turn === st.players.findIndex(p => p.me));
  saved.code = st ? st.code : null; persist();
  render();
  if (window.battlesOnState) battlesOnState(st);
});

// ---------- partite salvate ----------
const twoClick = (btn, label, fn) => {
  const reset = () => { delete btn.dataset.armed; btn.innerHTML = btn.dataset.old; btn.classList.remove('armed'); };
  if (btn.dataset.armed) { reset(); return fn(); }
  btn.dataset.old = btn.innerHTML; btn.dataset.armed = 1; btn.innerHTML = label; btn.classList.add('armed');
  setTimeout(() => { if (btn.dataset.armed) reset(); }, 3500);
};
socket.on('saves', list => {
  const ul = $('#saves'); ul.innerHTML = '';
  $('#savesBox').classList.toggle('hidden', !list.length);
  for (const sv of list) {
    const mine = sv.players.find(p => p.me), mf = FACTIONS?.[mine.faction];
    const others = sv.players.filter(p => !p.me && !p.ai).map(p => esc(p.name));
    const when = new Date(sv.savedAt).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const li = html(`<li class="save" title="Riprendi la partita">
      <span class="sm" style="--clan:${mf ? mf.color : '#555'}">${mf ? mf.mon : '?'}</span>
      <span class="rp"><b>${sv.tutorial ? 'Partita guidata' : mf ? mf.name : ''}</b> · round ${sv.round}${sv.live ? ' · <span class="live">in corso</span>' : ''}<br><small>${when}${others.length ? ' · con ' + others.join(', ') : ' · contro l\'IA'}</small></span>
      <button class="sv-del" title="Elimina il salvataggio">✕</button></li>`);
    li.onclick = () => socket.emit('resume', { code: sv.code });
    const del = li.querySelector('.sv-del');
    if (sv.live) del.remove();
    else del.onclick = e => { e.stopPropagation(); twoClick(del, 'Elimina?', () => socket.emit('deleteSave', { code: sv.code })); };
    ul.appendChild(li);
  }
});
$('#btnSave').onclick = () => twoClick($('#btnSave'), '💾 Confermi? La partita si chiude per tutti', () => socket.emit('saveExit'));

const myName = () => { const n = $('#name').value.trim() || 'Daimyo'; saved.name = n; persist(); return n; };
$('#btnCreate').onclick = () => socket.emit('create', { name: myName() });
$('#btnTutorial').onclick = () => socket.emit('tutorial', { name: myName() });
const join = () => socket.emit('join', { code: $('#code').value, name: myName() });
$('#btnJoin').onclick = join;
document.querySelector('.lh-code').onclick = () => { navigator.clipboard?.writeText(S?.code || ''); toast('Codice copiato: condividilo con gli altri daimyo.'); };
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
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id); $('#soundHome').style.display = id === 'game' ? 'none' : ''; }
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
  $('#lobbyPlayers').innerHTML = S.players.map(p => { const f = p.faction && FACTIONS[p.faction]; return `<span class="pchip" style="--clan:${f ? f.color : '#6b6252'}"><span class="pm">${f ? f.mon : '?'}</span><span><b>${esc(p.name)}</b>${p.me ? ' (tu)' : ''}${p.host ? ' <i title="Ha creato la stanza">主</i>' : ''}<br><small>${f ? f.name : 'sta scegliendo…'}</small></span></span>`; }).join('');
  const grid = $('#factionGrid'); grid.innerHTML = '';
  for (const [id, f] of Object.entries(FACTIONS)) {
    const owner = S.players.find(p => p.faction === id);
    const d = html(`<div class="faction ${owner?.me ? 'mine' : owner ? 'taken' : ''}" style="--clan:${f.color}">
      <div class="fa-art">${unitArt(HERO_ART[id])}<div class="fa-shade"></div>
        <div class="fa-mon">${f.mon}</div>
        ${owner ? `<div class="fa-owner">${owner.me ? '✔ Il tuo clan' : esc(owner.name)}</div>` : ''}
        <div class="fa-name"><h3>${f.name}</h3><div class="motto">«${f.motto}»</div></div>
      </div>
      <div class="fa-body">
        <p>${f.desc}</p>
        <div class="fa-hero"><span class="fh-k">英</span><div><b>${f.hero.name}</b><span class="pw">力 +${f.hero.power}</span><br><small>${f.hero.desc}</small></div></div>
      </div></div>`);
    d.onclick = () => socket.emit('faction', id);
    grid.appendChild(d);
  }
  const DIFF = { facile: ['易', 'Facile', 'I clan dell\'IA non attaccano i giocatori per 12 round, si espandono piano e non comprano carte'],
    normale: ['常', 'Normale', 'Tregua di 8 round, poi l\'IA attacca se è nettamente più forte'], difficile: ['難', 'Difficile', 'L\'IA attacca da subito e punta presto su Kyōto'] };
  const isHost = me()?.host;
  $('#diffSel').innerHTML = Object.entries(DIFF).map(([k, [kj, n, d]]) => `<button data-d="${k}" class="${S.difficulty === k ? 'on' : ''}" title="${d}" ${isHost ? '' : 'disabled'}><span>${kj}</span>${n}</button>`).join('');
  for (const b of document.querySelectorAll('#diffSel button')) b.onclick = () => socket.emit('difficulty', b.dataset.d);
  const host = me()?.host;
  $('#btnStart').disabled = !host || S.players.some(p => !p.faction);
  $('#btnStart').innerHTML = host ? '<span class="bk">戦</span>Inizia la partita' : 'In attesa di chi ha creato la stanza…';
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
    let glyph = null, castle = null;
    if (h.land) {
      glyph = el('text', { x: h.x, y: h.y + 3, class: 'glyph' }, labels);
      castle = el('use', { href: '#castleSym', x: h.x - 13, y: h.y - 34, width: 26, height: 30, class: 'castle' }, labels); castle.style.display = 'none';
    }
    return { poly, glyph, castle };
  });
  hl.onclick = e => { const id = e.target.dataset?.id; if (id != null && !dragMoved) onHexClick(+id); };
  hl.oncontextmenu = e => { const id = e.target.dataset?.id; if (id != null) { e.preventDefault(); e.stopPropagation(); onHexOrder(+id, e); } };
  hl.onmousemove = e => { const id = e.target.dataset?.id; if (id != null) hover(e, +id); };
  hl.onmouseleave = hoverOff;
}
function fitView() {
  const W = innerWidth, H = innerHeight;
  const k = Math.min((W - SIDE) / MAP.width, H / MAP.height) * 0.98;
  view = { k, x: (W - SIDE - MAP.width * k) / 2, y: (H - MAP.height * k) / 2 + 20 };
  applyView();
}
function applyView() {
  $('#viewport').setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
  $('#board').classList.toggle('zoomed', view.k > 1.3);
}
function centerOn(hexId, k) {
  const h = MAP.hexes[hexId], W = innerWidth - SIDE, H = innerHeight;
  view.k = k; view.x = W / 2 - h.x * k; view.y = (H + 170) / 2 - h.y * k; applyView();
}
function zoomAt(f, cx, cy) {
  const k = Math.min(6, Math.max(0.25, view.k * f)); f = k / view.k;
  view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.k = k; applyView();
}
// rotella = zoom, trascinamento = pan
const board = $('#board');
board.addEventListener('wheel', e => { e.preventDefault(); const r = board.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
let drag = null, dragMoved = false;
board.addEventListener('contextmenu', e => e.preventDefault());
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
for (const b of document.querySelectorAll('#zoomCtl button')) b.onclick = () => { const z = +b.dataset.z; if (!z) return fitView(); zoomAt(z, (innerWidth - SIDE) / 2, innerHeight / 2); };
addEventListener('resize', () => MAP && S?.phase === 'playing' && applyView());

function hover(e, id, pw) {
  const h = MAP.hexes[id], t = S?.territories?.[id]; if (!t) return;
  const box = $('#hover');
  let head = !h.land ? `<b>${h.name}</b> · ${h.terrain}` : t.fog ? `<b>Terra inesplorata</b>` : `<b>${h.name}</b> · ${h.terrain}${h.capital ? ' · capitale' : ''}<br>${ownerLabel(t.o)} · guarnigione ${t.g}${t.c ? ' · 🏯 castello' : ''}${t.d ? ' · devastato' : ''}`;
  const foes = S.pawns.filter(x => x.hex === id && x.o !== myIdx());
  if (pw || foes.length) head += (pw ? [pw] : foes).map(x => { const f = FACTIONS[S.players[x.o].faction]; return `<div class="hv-pawn"><i style="background:${f.color}">${f.mon}</i>${x.hero ? f.hero.name : 'Armata'} · ${esc(S.players[x.o].name)} · ${x.troops} truppe</div>`; }).join('');
  const pawn = S.pawns.find(p => p.id === selPawn), acts = hexActions(id, pawn), ok = acts.filter(a => a.ok), prim = ok.find(a => a.prim);
  box.innerHTML = head + (ok.length ? `<div class="hv-acts">${ok.map(a => `<div class="hv-act ${a.prim ? 'prim' : ''} ${a.k === '戦' ? 'atk' : ''}"><b>${a.k}</b>${a.label}${a.k === '進' && a.free ? ' · gratis' : ''}${a.prim ? '<span>右</span>' : ''}</div>`).join('')}</div>` : '');
  board.dataset.cur = prim ? (prim.k === '戦' ? 'atk' : prim.k === '探' ? 'exp' : 'mov') : '';
  // «muovi verso»: evidenzia l'esagono dove la pedina si fermerà
  for (const x of document.querySelectorAll('.hex.stop')) x.classList.remove('stop');
  if (prim?.stop != null) hexEls[prim.stop]?.poly.classList.add('stop');
  box.style.display = 'block'; box.style.left = (e.clientX + 14) + 'px'; box.style.top = (e.clientY + 14) + 'px';
  hoverPanel(id, acts, pawn);
}
// anteprima nella barra laterale: le azioni possibili sul punto sotto il cursore
let hoverHex = null;
function hoverPanel(id, acts, pawn) {
  const el2 = $('#hoverPrev'); if (!el2) return;
  const v = [S.round, S.turn, pawn?.id, pawn?.hex, pawn?.mp, me()?.ap, me()?.koku].join('|');
  if (id === hoverHex && el2.dataset.v === v && !el2.classList.contains('stale')) return;
  hoverHex = id; el2.dataset.v = v; el2.classList.remove('stale');
  const h = MAP.hexes[id], t = S.territories[id];
  const ok = acts.filter(a => a.ok), far = acts.filter(a => !a.ok && a.adj);
  const name = !h.land ? h.name : t.fog ? 'Terra inesplorata' : h.name;
  el2.innerHTML = `<div class="hp-title"><span>${ok.length ? '右' : '・'}</span>${name}</div>` +
    (ok.length ? `<div class="hp-acts">${ok.map(a => `<span class="hp-act ${a.prim ? 'prim' : ''}"><b>${a.k}</b>${a.label}<small>${a.free ? 'gratis' : a.sub}</small></span>`).join('')}</div>` : `<div class="hp-none">${pawn ? 'Nessuna azione possibile qui' : myTurn() ? 'Seleziona l\'eroe con il clic sinistro per vedere dove può andare' : 'Non è il tuo turno'}</div>`) +
    (far.length ? `<div class="hp-far">${far.map(a => a.k + ' ' + a.label).join(', ')}: porta l'eroe in un esagono adiacente</div>` : '');
  el2.classList.remove('hidden');
}
// all'uscita dalla mappa l'anteprima resta (attenuata) così la barra laterale non salta sotto il mouse
function hoverOff() { for (const x of document.querySelectorAll('.hex.stop')) x.classList.remove('stop'); $('#hover').style.display = 'none'; board.dataset.cur = ''; $('#hoverPrev')?.classList.add('stale'); }
const ownerLabel = o => o === 'ninja' ? 'Kage no Kuni (ninja)' : o == null ? 'Indipendente' : esc(S.players[o].name);

function renderMap() {
  const reach = new Set(selPawn && S.reach?.[selPawn] || []), reachFree = new Set(selPawn && S.reachFree?.[selPawn] || []);
  MAP.hexes.forEach((h, i) => {
    const t = S.territories[i], E = hexEls[i];
    let fill = 'none', op = 1;
    if (h.land) {
      if (t.fog) { fill = 'url(#kumo)'; op = 0.8; }
      else if (t.d) { fill = '#4a2a12'; op = 0.4; }
      else if (t.o != null) { fill = colorOf(t.o); op = t.o === 'ninja' ? 0.5 : 0.3; }
      else { fill = '#fff'; op = 0.04; }
    }
    E.poly.setAttribute('fill', fill); E.poly.setAttribute('fill-opacity', op);
    E.poly.classList.toggle('sel', selHex === i);
    E.poly.classList.toggle('reach', reach.has(i));
    E.poly.classList.toggle('reach-free', reachFree.has(i));
    if (!h.land) return;
    E.glyph.textContent = t.fog ? '' : h.capital ? '京' : t.o === 'ninja' ? '忍' : '';
    E.glyph.setAttribute('class', 'glyph' + (t.fog ? ' fog' : h.capital ? ' capital' : t.o === 'ninja' ? ' ninja' : ''));
    E.castle.style.display = !t.fog && t.c ? '' : 'none';

  });
  // alone colorato dei domini di ogni clan: solo lungo il contorno esterno, sfumato verso l'esterno
  const halo = $('#haloLayer'), cut = $('#haloCut'); halo.innerHTML = ''; cut.innerHTML = ''; const lines = $('#domLines'); lines.innerHTML = ''; const shadeG = el('g', {}, lines), bandG = el('g', {}, lines);
  const ownerOf = new Map(S.domains || []);
  const byOwner = {};
  for (const [h, o] of S.domains || []) (byOwner[o] ||= []).push(h);
  const R = MAP.R, vtx = (h, i, r = R) => { const a = Math.PI / 180 * (60 * i - 30); return [h.x + r * Math.cos(a), h.y + r * Math.sin(a)]; };
  // il bordo netto è spostato verso l'interno: dove due clan confinano si vedono due fasce affiancate, una per colore
  const BAND = 3.2;
  for (const [o, list] of Object.entries(byOwner)) {
    let d = '';
    // il bordo netto è ritagliato dentro i domini del clan: dove due clan confinano restano due fasce affiancate
    const clip = el('clipPath', { id: 'dom-clip-' + o }, lines);
    for (const id of list) {
      const h = MAP.hexes[id];
      el('polygon', { points: hexPoints(h.x, h.y, R + 0.6) }, cut);
      el('polygon', { points: hexPoints(h.x, h.y, R + 0.05) }, clip);
      // lato i (tra i vertici i e i+1) confina con l'esagono nella direzione 60*i gradi
      const side = Array(6).fill(null);
      for (const n of h.adj) { const m = MAP.hexes[n]; const ang = Math.atan2(m.y - h.y, m.x - h.x) * 180 / Math.PI; side[((Math.round(ang / 60) % 6) + 6) % 6] = n; }
      for (let i = 0; i < 6; i++) {
        if (side[i] != null && String(ownerOf.get(side[i])) === String(o)) continue;
        const [x1, y1] = vtx(h, i), [x2, y2] = vtx(h, i + 1);
        d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      }
    }
    const c = colorOf(+o);
    el('path', { d, stroke: c, 'stroke-width': 26, 'stroke-linecap': 'round', fill: 'none', opacity: 0.55, filter: 'url(#halo)' }, halo);
    el('path', { d, stroke: c, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none', opacity: 0.8 }, halo);
    el('path', { d, stroke: '#000a', 'stroke-width': BAND * 2 + 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'clip-path': `url(#dom-clip-${o})` }, shadeG);
    el('path', { d, stroke: c, 'stroke-width': BAND * 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'clip-path': `url(#dom-clip-${o})` }, bandG);
  }
  // pedine
  const pl = $('#pawnLayer'); pl.innerHTML = '';
  const byHex = {};
  for (const pw of S.pawns) (byHex[pw.hex] ||= []).push(pw);
  for (const [hex, list] of Object.entries(byHex)) list.forEach((pw, k) => {
    const h = MAP.hexes[hex], f = FACTIONS[S.players[pw.o].faction];
    const off = list.length > 1 ? (k - (list.length - 1) / 2) * 14 : 0;
    const g = el('g', { 'data-id': pw.id, class: 'pawn' + (selPawn === pw.id ? ' sel' : '') + (selOther === pw.id ? ' foe-sel' : '') + (pw.moved && pw.o === myIdx() && myTurn() ? ' moved' : ''), transform: `translate(${h.x + off},${h.y + 2})` }, pl);
    if (pw.hero) el('circle', { r: 14, fill: 'url(#gold)', stroke: '#5a4100', 'stroke-width': 1.5 }, g);
    el('circle', { r: pw.hero ? 11 : 9, fill: f.color, stroke: '#111', 'stroke-width': 1.5, class: 'body' }, g);
    const tx = el('text', { fill: '#fff', 'font-size': pw.hero ? 12 : 10 }, g); tx.textContent = f.mon;
    el('circle', { cx: 10, cy: 10, r: 6.5, fill: '#fffaf0', stroke: '#111' }, g);
    const n = el('text', { x: 10, y: 10.5, 'font-size': 8.5, 'font-weight': 'bold' }, g); n.textContent = pw.troops;
    const title = el('title', {}, g); title.textContent = (pw.hero ? f.hero.name : 'Armata') + ` di ${S.players[pw.o].name} · ${pw.troops} truppe`;
    g.addEventListener('click', e => { if (dragMoved) return; e.stopPropagation(); onPawnClick(pw); });
    g.addEventListener('mousemove', e => hover(e, pw.hex, pw));
    g.addEventListener('mouseleave', hoverOff);
    g.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (pw.o === myIdx() && !selPawn) return onPawnClick(pw); onHexOrder(pw.hex, e); });
  });
}

// clic sinistro = seleziona (esagono, pedina propria o altrui); clic destro = ordine alla pedina selezionata verso quel punto
function onHexClick(id) { selHex = id; selOther = null; closeMenu(); setTab('sel'); renderGame(); }
function onPawnClick(pw) {
  closeMenu();
  if (pw.o === myIdx()) { selPawn = selPawn === pw.id ? null : pw.id; selOther = null; }
  else selOther = selOther === pw.id ? null : pw.id;
  selHex = pw.hex; setTab('sel'); renderGame();
}
function onHexOrder(id, e) {
  closeMenu();
  const pawn = S.pawns.find(p => p.id === selPawn);
  const acts = hexActions(id, pawn), prim = acts.find(a => a.prim), ok = acts.filter(a => a.ok);
  // Maiusc + clic destro, o nessun ordine di pedina possibile: menu con tutte le azioni del punto
  if (prim && !e.shiftKey) { selHex = id; selOther = null; marker(prim.stop ?? id, prim.k); prim.fn(); return; }
  selHex = id; selOther = null; renderGame();
  if (!myTurn()) return toast('Non è il tuo turno.');
  if (!ok.length) return toast(pawn ? ((S.territories[id]?.o === myIdx() || pawn.hex === id ? acts.find(a => a.k === '進') : null) || acts.find(a => ['戦', '探', '進'].includes(a.k)))?.why || 'Nessuna azione possibile qui' : 'Seleziona prima una tua pedina con il clic sinistro, poi clic destro dove vuoi mandarla.');
  openMenuAt(e.clientX, e.clientY, MAP.hexes[id].land && !S.territories[id].fog ? MAP.hexes[id].name : 'Ordini', ok.map(a => [a.k, `${a.label} <small>${a.sub}</small>`, a.fn]));
}
// segnale d'ordine sulla mappa: un anello che si allarga sull'esagono bersaglio
function marker(id, k) {
  const h = MAP.hexes[id], g = el('g', { class: 'order-mark ' + (k === '戦' ? 'atk' : k === '探' ? 'exp' : 'mov'), transform: `translate(${h.x},${h.y})` }, $('#pawnLayer').parentNode);
  el('circle', { r: 16 }, g); setTimeout(() => g.remove(), 700);
}
// suggerimento sul cursore: cosa farebbe il clic destro
function orderHint(id) {
  const pawn = S?.pawns?.find(p => p.id === selPawn); if (!pawn || !myTurn()) return null;
  return hexActions(id, pawn).find(a => a.prim) || null;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest?.('input,textarea')) { selPawn = null; selOther = null; closeMenu(); if (S) renderGame(); } });

// ---------- pannelli ----------
// ---------- pannelli ----------
// ---------- risorse ----------
const RES = { legna: ['木', 'Legname'], pietra: ['岩', 'Pietra'], ferro: ['鉄', 'Ferro'], oro: ['金', 'Oro'] };
const canPay = (m, cost) => Object.entries(cost || {}).every(([k, v]) => (k === 'koku' ? m.koku : (m.res || {})[k] || 0) >= v);
const costHTML = (cost, m) => Object.entries(cost || {}).map(([k, v]) => { const have = k === 'koku' ? m.koku : (m.res || {})[k] || 0; return `<span class="cst ${have >= v ? '' : 'no'} r-${k}" title="${k === 'koku' ? 'Koku' : RES[k][1]}: ${v} (ne hai ${have})"><i>${k === 'koku' ? '石' : RES[k][0]}</i>${v}</span>`; }).join('');
const costWhy = (cost, m) => 'Servono ' + Object.entries(cost).filter(([k, v]) => (k === 'koku' ? m.koku : (m.res || {})[k] || 0) < v).map(([k, v]) => `${v} ${k === 'koku' ? 'koku' : RES[k][1].toLowerCase()}`).join(', ');
function yieldOfHex(i) { const h = MAP.hexes[i], t = S.territories[i]; if (!t || t.d) return {}; const y = { ...(S.yields?.[h.terrain] || {}) }; if (h.capital) for (const [k, v] of Object.entries(S.capitalYield || {})) y[k] = (y[k] || 0) + v; return y; }
function myGather() { const g = {}; for (const [h, o] of S.domains || []) if (o === myIdx()) for (const [k, v] of Object.entries(yieldOfHex(h))) g[k] = (g[k] || 0) + v; return g; }
const TDEF = { montagna: 2, foresta: 1, colline: 1 };
const UNIT_OF = new Proxy({}, { get: (_, u) => CARDS && Object.keys(CARDS).find(k => CARDS[k].unit === u) });
const TERRAIN = { pianura: ['田', '#7a8f3c'], costa: ['浜', '#3f80ab'], colline: ['丘', '#8f7a3c'], foresta: ['森', '#2f5d2a'], montagna: ['山', '#6b5a4a'],
  'acque basse': ['波', '#3f80ab'], 'mare aperto': ['海', '#1b4d7c'], continente: ['外', '#444'] };
let tab = 'market', lastLogLen = 0;
$('#trayToggle').onclick = () => { document.body.classList.toggle('tray-closed'); $('#trayToggle').textContent = document.body.classList.contains('tray-closed') ? '▾' : '▴'; };
$('#rivalsToggle').onclick = () => { saved.rivals = !document.body.classList.toggle('rivals-closed'); persist(); };
// su schermi bassi i rivali partono chiusi, a meno che il giocatore li abbia aperti
if (saved.rivals === false || (saved.rivals == null && innerHeight < 900)) document.body.classList.add('rivals-closed');
for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => setTab(b.dataset.tab);
function setTab(t) {
  tab = t;
  for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('active', b.dataset.tab === t);
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('hidden', p.id !== 'pane-' + t);
  if (t === 'log') { $('#logDot').textContent = ''; lastLogLen = S?.log.length || 0; }
  if (t === 'market') $('#handDot').textContent = '';
}
const monEl = (f, extra = '') => `<span class="mon" style="--clan:${f.color}" ${extra}>${f.mon}</span>`;

function renderGame() {
  if (selPawn && !S.pawns.some(p => p.id === selPawn && p.o === myIdx())) selPawn = null;
  if (selOther && !S.pawns.some(p => p.id === selOther)) selOther = null;
  renderMap();
  const cur = S.players[S.turn], m = me(), mf = FACTIONS[m.faction];
  $('#turnInfo').innerHTML = S.phase === 'ended' ? 'Partita conclusa' : `Round <b>${S.round}</b>/${S.maxRounds} · ${myTurn() ? '<b style="color:#ffd76a">È il tuo turno</b>' : `turno di <b style="color:${FACTIONS[cur.faction].color};background:#efe3c8;padding:0 6px;border-radius:3px">${esc(cur.name)}</b>`}`;
  $('#myRes').innerHTML = '';
  $('#btnEnd').disabled = !myTurn();
  $('#btnSave').style.display = S.phase === 'playing' ? '' : 'none';

  // il mio clan
  const lant = Array.from({ length: Math.max(3, m.ap) }, (_, i) => `<span class="lantern ${myTurn() && i < m.ap ? 'on' : ''}"></span>`).join('');
  const pct = Math.min(100, m.prestige / S.shogunPrestige * 100);
  $('#meCard').style.setProperty('--clan', mf.color);
  $('#meCard').innerHTML = `<div class="me-head">${monEl(mf)}<div><h3>${esc(m.name)}</h3><div class="sub2">${mf.name} · «${mf.motto}»</div><div class="hero-name">英 ${mf.hero.name}</div></div></div>
    <div class="res">
      <div class="coin" title="Koku: riso e denaro"><i>石</i>${m.koku}<small>koku</small></div>
      <div title="Con ${S.shogunPrestige} prestigio e Kyōto diventi Shōgun"><div class="prest">Prestigio <b style="color:var(--txt)">${m.prestige}</b> / ${S.shogunPrestige} per lo Shōgunato</div><div class="bar"><div style="width:${pct}%"></div></div></div>
      <div class="lanterns" title="Azioni rimaste in questo turno">${lant}</div>
    </div>
    <div class="mats">${(() => { const g = myGather(); return Object.entries(RES).map(([k, [kj, nm]]) => `<span class="mat r-${k}" title="${nm}: ${(m.res || {})[k] || 0} (+${g[k] || 0} a turno dai tuoi territori)"><i>${kj}</i><b>${(m.res || {})[k] || 0}</b><small>+${g[k] || 0}</small></span>`).join(''); })()}</div>`;

  // rivali
  $('#playersBox').innerHTML = S.players.filter(p => !p.me || S.players.length === 1).map(p => { const f = FACTIONS[p.faction]; const i = S.players.indexOf(p); return `<div class="pl ${i === S.turn ? 'turn' : ''} ${p.connected ? '' : 'off'}" style="--clan:${f.color}">
    ${monEl(f)}<div class="who"><b>${esc(p.name)}</b>${p.me ? ' (tu)' : ''}${p.ai ? ' <span class="aiTag" title="Clan guidato dall\'IA">IA</span>' : ''}${p.heroDown ? ` <span class="downTag" title="${p.heroDown.state === 'prigioniero' ? 'Eroe prigioniero di ' + esc(p.heroDown.by) : 'Eroe caduto'}">${p.heroDown.state === 'prigioniero' ? '囚' : '弔'}</span>` : ''}${i === S.turn ? ' <span class="turnTag">◆ AL COMANDO</span>' : ''}<br><small>${p.ai ? f.hero.name : f.name}${p.connected ? '' : ' · disconnesso'}</small></div>
    ${!p.me && S.phase === 'playing' ? `<button class="tradeBtn" data-p="${i}" title="Proponi uno scambio">交</button>` : ''}<div class="stats"><span title="Prestigio">⭐${p.prestige}</span><span title="Koku">石${p.koku}</span><span title="Territori">🗾${p.territories}</span><span title="Carte in mano">🎴${p.handCount}</span></div></div>`; }).join('');
  $('#playersBox').style.display = S.players.length > 1 ? '' : 'none';
  for (const b of document.querySelectorAll('.tradeBtn')) b.onclick = () => openTrade(+b.dataset.p);
  renderOffers();

  renderSelection();
  renderCards();
  // cronache
  // dal più recente (in cima) al più vecchio
  $('#log').innerHTML = [...S.log].reverse().map(l => {
    const cls = l.msg.startsWith('—') ? 'turnline' : l.msg.startsWith('⚔') ? 'battle' : l.msg.startsWith('💬') ? 'chatline' : l.msg.includes('SHOGUN') || l.msg.includes('Shogun!') ? 'shogun' : '';
    return `<div class="${cls}">${esc(l.msg.replace(/^— /, ''))}</div>`;
  }).join('');
  if (tab === 'log') lastLogLen = S.log.length;
  else { const n = S.log.length - lastLogLen; $('#logDot').textContent = n > 0 ? Math.min(n, 99) : ''; }

  if (typeof tutorUpdate === 'function') tutorUpdate();
  const w = $('#winner');
  if (S.phase === 'ended' && S.winner != null) {
    const p = S.players[S.winner];
    w.innerHTML = `<div class="big">将軍</div><div><b>${esc(p.name)}</b> del ${FACTIONS[p.faction].name}<br>è il nuovo Shōgun del Giappone!</div><button onclick="document.getElementById('winner').classList.add('hidden')">Chiudi</button>`;
    if (!renderGame.shownWin) { w.classList.remove('hidden'); renderGame.shownWin = true; }
  }
}

// percorso più breve verso un punto lontano con le stesse regole del server; restituisce l'ultimo esagono raggiungibile in questo turno
function stopToward(pawn, dest) {
  const myI = myIdx(), pirate = S.players[myI].faction === 'shiranami';
  const cost = id => { const h = MAP.hexes[id], t = S.territories[id]; if (!t || h.foreign || t.fog || S.pawns.some(x => x.hex === id && x.o !== myI)) return null; if (h.sea) return pirate ? 0.5 : 1; return t.o == null || t.o === myI ? 1 : null; };
  // un bersaglio nemico o occupato non si attraversa: si marcia fino a portarsi accanto
  const dt = S.territories[dest]; if (!dt || MAP.hexes[dest].foreign || dt.fog || !(MAP.hexes[dest].land || pirate)) return null;
  const c0 = cost; const costD = id => id === dest ? 1 : c0(id);
  const best = new Map([[pawn.hex, 0]]), prev = new Map(), open = [[0, pawn.hex]];
  while (open.length) { open.sort((a, b) => a[0] - b[0]); const [c, id] = open.shift(); if (id === dest) break; if (c > best.get(id)) continue;
    for (const n of MAP.hexes[id].adj) { const k = costD(n); if (k == null) continue; const nc = c + k; if (!best.has(n) || nc < best.get(n)) { best.set(n, nc); prev.set(n, id); open.push([nc, n]); } } }
  if (!prev.has(dest)) return null;
  const path = []; for (let x = dest; x !== pawn.hex; x = prev.get(x)) path.unshift(x);
  const reach = new Set(S.reach?.[pawn.id] || []);
  let stop = null; for (const x of path) if (reach.has(x)) stop = x;
  return stop;
}
// azioni possibili su un esagono con la pedina selezionata; prim = azione del clic destro
function hexActions(id, pawn) {
  const h = MAP.hexes[id], t = S.territories[id], m = me(), myI = myIdx(), out = [];
  if (!t || !myTurn() || h.foreign) return out;
  const noAp = m.ap < 1, apWhy = 'Non hai più azioni in questo turno';
  const add = (k, label, sub, fn, ok, why) => out.push({ k, label, sub, fn, ok: !!ok, why: !ok && noAp ? apWhy : why });
  if (pawn) {
    const near = pawn.hex === id || h.adj.includes(pawn.hex);
    const canMove = (S.reach?.[pawn.id] || []).includes(id);
    if (h.land) {
      const hostile = !t.fog && (t.o !== myI || S.pawns.some(x => x.hex === id && x.o !== myI));
      add('戦', 'Conquista', 'battaglia', () => act('conquer', { pawnId: pawn.id, hex: id }), hostile && pawn.hex !== id && h.adj.includes(pawn.hex) && !noAp, !hostile ? 'Serve un territorio nemico o indipendente' : 'La pedina deve essere in un esagono adiacente');
      if (hostile && !near) out.at(-1).adj = true;
      add('探', 'Esplora', '1 azione', () => act('explore', { pawnId: pawn.id, hex: id }), near && t.fog && !noAp, !t.fog ? 'Già esplorato' : 'La pedina deve essere adiacente');
      if (t.fog && !near) out.at(-1).adj = true;
    }
    const free = (S.reachFree?.[pawn.id] || []).includes(id);
    // destinazione oltre la portata: si marcia verso il punto fin dove arriva il movimento del turno
    const stop = !canMove && pawn.hex !== id && !pawn.moved ? stopToward(pawn, id) : null;
    if (stop != null) {
      const sf = (S.reachFree?.[pawn.id] || []).includes(stop);
      add('進', 'Muovi verso', `fino a ${MAP.hexes[stop].name}${sf ? ' · gratis' : ''}`, () => act('move', { pawnId: pawn.id, hex: stop }), sf || !noAp, apWhy);
      out.at(-1).free = sf; out.at(-1).stop = stop;
    } else add('進', 'Muovi', free ? 'nelle tue terre · gratis' : '1 azione', () => act('move', { pawnId: pawn.id, hex: id }), canMove && (free || !noAp), pawn.moved ? 'La pedina ha esaurito il movimento di questo turno' : pawn.marched && !canMove ? 'La pedina ha già marciato fuori dalle tue terre: ora può solo spostarsi dentro i tuoi territori' : canMove ? apWhy : t.fog ? 'Terra inesplorata: esplorala prima' : t.o != null && t.o !== myI ? 'Territorio altrui: per entrarci devi conquistarlo' : S.pawns.some(x => x.hex === id && x.o !== myI) ? 'C\'è una pedina nemica' : 'Troppo lontano per il movimento rimasto (gli esagoni raggiungibili sono tratteggiati in giallo)');
    if (stop == null) out.at(-1).free = free;
    if (h.land) { add('焼', 'Razzia', `+${h.value * 2} koku · −1 ⭐`, () => act('raid', { pawnId: pawn.id, hex: id }), near && !t.fog && t.o !== myI && t.o !== 'ninja' && !t.d && !noAp, 'Serve un territorio altrui o indipendente, adiacente e non devastato'); if (!near && !t.fog && t.o !== myI && t.o !== 'ninja' && !t.d) out.at(-1).adj = true; }
  }
  if (h.land && !t.fog && t.o == null && !h.capital) {
    const cost = S.submitCosts?.[id];
    add('従', 'Sottometti', `${cost} koku`, () => act('submit', { hex: id }), cost != null && m.koku >= cost && !noAp, m.koku < cost ? `Servono ${cost} koku` : 'Deve confinare con le tue terre o una tua armata');
  }
  if (h.land && !t.fog && t.o === myI) {
    const B = S.barracks || {};
    const done = (B.produced || []).includes(id);
    if (t.c) add('募', 'Recluta', costHTML(B.recruit, m), () => act('recruit', { hex: id }), canPay(m, B.recruit) && !done, done ? 'Questo castello ha già prodotto una truppa in questo turno' : costWhy(B.recruit, m));
    else add('城', 'Castello', costHTML(B.castle, m), () => act('castle', { hex: id }), canPay(m, B.castle) && !noAp, noAp ? apWhy : costWhy(B.castle, m));
  }
  // il clic destro esegue subito la prima azione «di pedina» disponibile (conquista, esplora, muovi)
  const p = pawn && out.find(a => a.ok && ['戦', '探', '進'].includes(a.k)); if (p) p.prim = true;
  return out;
}

function renderSelection() {
  const box = $('#selBox'); box.innerHTML = '';
  const pawn = S.pawns.find(p => p.id === selPawn);
  const mine = myTurn(), myI = myIdx(), m = me();
  if (pawn) {
    const f = FACTIONS[S.players[pawn.o].faction];
    const tag = html(`<div class="pawn-tag">${monEl(f)}<div><b>${pawn.hero ? f.hero.name : 'Armata'}</b><br><small style="color:var(--dim)">${pawn.troops} truppe · ${pawn.moved ? 'movimento esaurito' : `movimento ${pawn.mp ?? '?'}/${pawn.mpMax ?? '?'}${pawn.marched ? ' · solo nelle tue terre' : ''}`}</small></div><button title="Deseleziona">✕</button></div>`);
    tag.querySelector('button').onclick = () => { selPawn = null; renderGame(); };
    box.appendChild(tag);
  }
  const other = S.pawns.find(p => p.id === selOther);
  if (other) {
    const f = FACTIONS[S.players[other.o].faction];
    const tag = html(`<div class="pawn-tag foe">${monEl(f)}<div><b>${other.hero ? f.hero.name : 'Armata'}</b> <small style="color:var(--dim)">· ${esc(S.players[other.o].name)}</small><br><small style="color:var(--dim)">${other.troops} truppe</small></div><button title="Deseleziona">✕</button></div>`);
    tag.querySelector('button').onclick = () => { selOther = null; renderGame(); };
    box.appendChild(tag);
  }
  if (selHex == null) {
    box.appendChild(html(`<div class="empty-sel"><span class="big">地</span><span>Clic sinistro seleziona una pedina o un esagono. Con una tua pedina selezionata, clic destro su un punto per muoverla, esplorare o attaccare (Maiusc + clic destro = tutte le azioni).<br>Rotella = zoom · trascina = sposta la mappa · Esc = deseleziona.</span></div>`));
    return;
  }
  const h = MAP.hexes[selHex], t = S.territories[selHex];
  const [tk, tc] = t.fog && h.land ? ['雲', '#9c7a35'] : h.capital ? ['京', '#a8261c'] : t.o === 'ninja' ? ['忍', '#222'] : TERRAIN[h.terrain] || ['?', '#555'];
  let body;
  if (!h.land) body = `<div class="hint">${h.foreign ? 'Terre straniere, fuori dal gioco.' : 'Tutti possono attraversare il mare; solo gli Shiranami possono fermarsi e attaccare dalle navi.'}</div>`;
  else if (t.fog) body = `<div class="hint">Terre avvolte dalle nuvole. Portaci accanto una pedina ed esplorale: potresti trovare tesori… o ninja.</div>`;
  else {
    const oc = colorOf(t.o);
    body = `<div class="chips">
      <span class="chip"><span class="dot" style="background:${oc || 'transparent'};border:1px solid #0005"></span>${ownerLabel(t.o)}</span>
      <span class="chip" title="Raccolto a ogni turno per chi lo possiede">${Object.entries((y => ({ ...y, koku: 1 + (y.koku || 0) }))(yieldOfHex(selHex))).map(([k, v]) => `${k === 'koku' ? '石' : RES[k][0]} +${v}`).join(' · ')}</span>
      ${t.g ? Object.entries(t.gm || { [t.gt]: t.g }).map(([u, n]) => `<span class="chip" title="Guarnigione: tipo di truppa e numero">${CARDS[UNIT_OF[u]]?.kanji || '兵'} ${t.o === 'ninja' ? 'guerrieri ombra' : CARDS[UNIT_OF[u]]?.name || 'guarnigione'} ×${n}</span>`).join('') : '<span class="chip">兵 nessuna guarnigione</span>'}
      ${t.c ? '<span class="chip" title="+3 mura e +50% alla forza delle truppe che lo difendono">🏯 castello</span>' : ''}${TDEF[h.terrain] ? `<span class="chip" title="Difesa del terreno">地 ${h.terrain} +${TDEF[h.terrain]}</span>` : ''}${h.coastal ? '<span class="chip">⚓ costiero</span>' : ''}
      ${t.d ? `<span class="chip warn">🔥 devastato (${t.d})</span>` : ''}</div>`;
  }
  const title = !h.land ? h.name : t.fog ? 'Terra inesplorata' : h.name;
  const sub = !h.land ? h.terrain : t.fog ? '???' : `${h.region} · ${h.terrain}${h.capital ? ' · capitale imperiale' : ''}`;
  box.appendChild(html(`<div class="scroll-card"><div class="terr-head"><span class="terr-icon" style="--tcol:${tc}">${tk}</span><div><h3>${title}</h3><small>${sub}</small></div></div>${body}</div>`));
  if (!mine || h.foreign) return;

  const grid = document.createElement('div'); grid.className = 'actgrid';
  const noAp = m.ap < 1;
  for (const a of hexActions(selHex, pawn)) {
    const b = html(`<button class="act${a.prim ? ' prim' : ''}"><span class="ai">${a.k}</span>${a.label}<small>${a.sub}</small></button>`);
    b.disabled = !a.ok; b.title = a.ok ? (a.prim ? 'Azione del clic destro sulla mappa' : '') : a.why; b.onclick = a.fn; grid.appendChild(b);
  }
  if (grid.children.length) { box.appendChild(grid); requestAnimationFrame(() => grid.scrollIntoView({ block: 'nearest' })); }
  // caserma: nel proprio castello si addestrano truppe di guarnigione e si forgiano carte truppa
  if (h.land && !t.fog && t.o === myI && t.c && S.barracks) box.appendChild(barracksEl(t, m, noAp));
  else if (!pawn && h.land) box.appendChild(html('<div class="hint" style="color:var(--dim)">Seleziona una tua pedina per esplorare, muovere, razziare o conquistare.</div>'));
}

function barracksEl(t, m, noAp) {
  const B = S.barracks, besieged = S.pawns.some(x => x.hex === selHex && x.o !== myIdx()), done = (B.produced || []).includes(selHex);
  const units = [...new Set([...B.forge, ...B.train])];
  const box = html(`<div class="barracks"><div class="bk-head"><span class="bk-k">営</span><div><b>Caserma del castello</b><small>${done ? '<span class="bk-done">✓ ha già prodotto in questo turno</span>' : '1 truppa per turno · senza azioni'} · guarnigione ${t.g}/${B.max}</small></div></div></div>`);
  for (const u of units) {
    const id = UNIT_OF[u], c = CARDS[id], info = B.cost[u]; if (!c || !info) continue;
    const ok = canPay(m, info.cost), miss = info.miss || [];
    const why = besieged ? 'Il castello è assediato' : done ? 'Il castello ha già prodotto una truppa in questo turno: riprova al prossimo' : miss.length ? miss.join(', ') : !ok ? costWhy(info.cost, m) : '';
    const whyT = besieged || done || miss.length ? why : !canPay(m, info.train) ? costWhy(info.train, m) : '';
    const row = html(`<div class="bk-row ${miss.length ? 'locked' : ''}"><span class="bk-kj">${c.kanji}</span><div class="bk-mid"><span class="bk-nm">${UNIT_SHORT[u] || c.name} <small>${icon('atk')}攻${c.atk} ${icon('def')}防${c.def}</small></span><span class="bk-cost">${costHTML(info.cost, m)}${miss.length ? `<em>🔒 ${miss.join(', ')}</em>` : ''}</span></div></div>`);
    const go = !why;
    const mk = (label, title, enabled, fn, w = why) => { const b = html(`<button class="bk-btn" title="${title}">${label}</button>`); b.disabled = !enabled; if (!enabled) b.title = w || title; b.onclick = fn; return b; };
    const btns = html('<div class="bk-btns"></div>');
    if (B.train.includes(u)) btns.appendChild(mk(`守 +1`, `Aggiunge 1 ${c.name} alla guarnigione (forza +${B.rate[u] || 1}). Costo: ${Object.entries(info.train).map(([k, v]) => `${v} ${k === 'koku' ? 'koku' : RES[k][1].toLowerCase()}`).join(', ')}`, !whyT && t.g < B.max, () => act('train', { hex: selHex, unit: u }), whyT || 'Guarnigione al completo'));
    btns.appendChild(mk('札 Carta', 'Crea la carta truppa e la mette in mano', go, () => act('forge', { hex: selHex, unit: u })));
    row.appendChild(btns);
    row.addEventListener('mouseenter', () => showPreview(id, row)); row.addEventListener('mouseleave', hidePreview);
    box.appendChild(row);
  }
  return box;
}

function cardEl(id, opts = {}) {
  const d = html(cardHTML(id, CARDS[id], opts));
  if (!opts.noPreview) { d.addEventListener('mouseenter', () => showPreview(id, d)); d.addEventListener('mouseleave', hidePreview); }
  return d;
}
function showPreview(id, src, node) {
  const p = $('#cardPreview'); p.innerHTML = ''; p.appendChild(node || cardEl(id, { noPreview: true }));
  const r = src.getBoundingClientRect();
  p.style.display = 'block';
  if (src.closest('#cardBar')) { p.style.right = 'auto'; p.style.left = Math.max(10, Math.min(innerWidth - SIDE - 250, r.left + r.width / 2 - 115)) + 'px'; p.style.top = (r.bottom + 10) + 'px'; }
  else { p.style.left = 'auto'; p.style.right = ''; p.style.top = Math.max(10, Math.min(innerHeight - 390, r.top - 100)) + 'px'; }
}
function hidePreview() { $('#cardPreview').style.display = 'none'; }

const isAction = c => c.type === 'tattica' || (c.type === 'tesoro' && !c.equip);
function slotEl(kanji, title) { return html(`<div class="slot mini" title="${title}">${kanji}</div>`); }
function renderCards() {
  hidePreview(); closeMenu();
  const m = me(), mine = myTurn(), mf = FACTIONS[m.faction];
  const limit = mf.hero.handLimit || 5;
  const hand = $('#hand'), acts = $('#actions'), army = $('#army'), eq = $('#equip');
  hand.innerHTML = ''; acts.innerHTML = ''; army.innerHTML = ''; eq.innerHTML = '';
  $('#handCount').textContent = `${m.hand.length}/${limit}`;
  $('#handCount').classList.toggle('over', m.hand.length > limit);
  $('#handCount').title = m.hand.length > limit ? `Troppe carte: scartane fino a ${limit} prima di finire il turno` : `Carte in mano (massimo ${limit} a fine turno)`;
  (m.hand || []).forEach((id, idx) => {
    const c = CARDS[id];
    const d = cardEl(id); d.dataset.cid = id;
    const opts = [];
    if (c.type === 'truppa') opts.push(['兵', 'Arruola nell\'esercito', () => act('play', { idx })]);
    else if (c.type === 'equip' || c.equip) opts.push(['装', 'Equipaggia all\'eroe', () => act('play', { idx })]);
    else opts.push(['策', c.type === 'tesoro' ? 'Usa il tesoro' : 'Gioca', () => act('play', { idx, pawnId: selPawn })]);
    opts.push(['捨', 'Scarta (+1 koku)', () => act('discard', { idx })]);
    d.onclick = e => { e.stopPropagation(); mine ? openMenu(d, c, opts) : toast('Puoi usare le carte solo nel tuo turno.'); };
    // doppio clic: gioca, arruola o equipaggia subito (la prima voce del menu)
    d.ondblclick = e => { e.stopPropagation(); closeMenu(); if (mine) opts[0][2](); };
    d.title = mine ? 'Clic: menu · doppio clic: ' + opts[0][1].toLowerCase() : '';
    (isAction(c) ? acts : hand).appendChild(d);
  });
  // mano nella barra laterale: 5 carte per riga; oltre il limite la riga si stringe
  const nC = hand.children.length + acts.children.length;
  $('#handEmpty').style.display = nC ? 'none' : '';
  $('#handDot').textContent = tab !== 'market' && nC ? nC : '';
  $('#handRow').classList.toggle('many', nC > 5);
  // carta dell'eroe, prima a sinistra
  const hs = $('#heroSlot'); hs.innerHTML = '';
  const heroPawn = S.pawns.find(p => p.o === myIdx() && p.hero);
  const eqSum = k => m.equip.reduce((t, id) => t + (CARDS[id][k] || 0), 0);
  const hst = { troops: heroPawn ? heroPawn.troops : 0, power: mf.hero.power + eqSum('power'), move: (mf.hero.move || (m.faction === 'hayabusa' ? 3 : 2)) + eqSum('move') };
  const hc = html(heroCardHTML(m.faction, mf, hst));
  hc.addEventListener('mouseenter', () => showPreview(null, hc, html(heroCardHTML(m.faction, mf, hst))));
  hc.addEventListener('mouseleave', hidePreview);
  hc.onclick = e => { e.stopPropagation(); if (heroPawn) { selPawn = heroPawn.id; selHex = heroPawn.hex; centerOn(heroPawn.hex, Math.max(view.k, 1.2)); renderGame(); } };
  hc.title = 'Clicca per selezionare l\'eroe sulla mappa';
  hs.appendChild(hc);
  // eroe prigioniero o caduto: sigillo sulla carta e, se prigioniero, pulsante del riscatto
  const hd = m.heroDown;
  hs.classList.toggle('down', !!hd);
  if (hd) {
    hc.title = hd.state === 'prigioniero' ? `Prigioniero di ${hd.by}` : `Caduto per mano di ${hd.by}`;
    const ov = html(`<div class="hero-down ${hd.state}"><span class="hd-k">${hd.state === 'prigioniero' ? '囚' : '弔'}</span><b>${hd.state === 'prigioniero' ? 'Prigioniero' : 'Caduto'}</b><small>${hd.state === 'prigioniero' ? `di ${esc(hd.by)} · evade tra ${hd.turns} turni` : `un erede arriva tra ${hd.turns} turni`}</small></div>`);
    if (hd.state === 'prigioniero') {
      const b = html(`<button class="primary hd-pay">💰 Riscatto ${hd.ransom}石</button>`);
      b.disabled = !myTurn() || m.koku < hd.ransom; b.title = !myTurn() ? 'Puoi pagare nel tuo turno' : m.koku < hd.ransom ? `Servono ${hd.ransom} koku` : 'Paga il riscatto: l\'eroe torna subito libero (non costa azioni)';
      b.onclick = e => { e.stopPropagation(); act('ransom'); };
      ov.appendChild(b);
    }
    hs.appendChild(ov);
  }
  const armyN = 8;
  for (let i = 0; i < armyN; i++) {
    const id = (m.army || [])[i];
    if (!id) { army.appendChild(slotEl('兵', 'Slot truppa libero: arruola una carta 兵 dalla mano')); continue; }
    const d = cardEl(id);
    d.onclick = e => { e.stopPropagation(); if (mine) openMenu(d, CARDS[id], [['帰', 'Congeda (torna in mano, −' + CARDS[id].troops + ' truppe)', () => act('disband', { idx: i })]]); };
    army.appendChild(d);
  }
  const tot = (m.army || []).reduce((s, id) => s + CARDS[id].troops, 0);
  $('#armyCount').innerHTML = `<small>${(m.army || []).length}/8 · 兵 ${tot}</small>`;
  const slots = mf.hero.slots || 5;
  for (let i = 0; i < slots; i++) {
    const id = m.equip[i];
    if (!id) { eq.appendChild(slotEl('装', 'Slot speciale libero: equipaggia un\'arma, un\'armatura o un tesoro')); continue; }
    const d = cardEl(id);
    d.onclick = e => { e.stopPropagation(); if (mine) openMenu(d, CARDS[id], [['帰', 'Togli (torna in mano)', () => act('unequip', { idx: i })]]); };
    eq.appendChild(d);
  }
  $('#equipCount').innerHTML = `<small>${m.equip.length}/${slots}</small>`;
  // mercato delle merci: compra e vendi materiali in koku (non consuma azioni)
  renderGoods(m, mine);
  renderPiles();
}
// mazzo di pesca e cimitero delle carte scartate
let graveOpen = false;
function renderPiles() {
  const box = $('#piles'), P = S.pile; if (!P) { box.innerHTML = ''; return; }
  const top = P.recent[0];
  box.innerHTML = `<div class="sec-sub">札 Carte <small>· peschi ${P.draw} ${P.draw > 1 ? 'carte' : 'carta'} a ogni turno · il mazzo si rimescola dal cimitero quando finisce</small></div>
    <div class="pile-row">
      <div class="pile deck" title="Mazzo di pesca: ${P.deck} carte"><div class="pile-stack">${'<i></i>'.repeat(Math.min(4, Math.ceil(P.deck / 12)))}<div class="card-back"><span>将</span></div></div><div class="pile-lbl"><b>山</b> Mazzo <em>${P.deck}</em></div></div>
      <div class="pile grave ${graveOpen ? 'open' : ''}" title="Cimitero: carte giocate e scartate (clic per vederle)"><div class="pile-stack">${P.discard ? '<i></i>'.repeat(Math.min(4, Math.ceil(P.discard / 12))) : ''}<div class="pile-top"></div></div><div class="pile-lbl"><b>墓</b> Cimitero <em>${P.discard}</em></div></div>
      <div class="pile-note">Le carte giocate o scartate finiscono nel cimitero. I tesori rari e leggendari, una volta usati, escono dal gioco.</div>
    </div>
    <div class="grave-list ${graveOpen ? '' : 'hidden'}"><small>Ultime carte nel cimitero, dalla più recente</small><div class="gl-row"></div></div>`;
  const slot = box.querySelector('.pile-top');
  if (top) slot.appendChild(cardEl(top)); else slot.innerHTML = '<div class="card-empty">墓</div>';
  const row = box.querySelector('.gl-row');
  for (const id of P.recent) row.appendChild(cardEl(id));
  box.querySelector('.grave').onclick = e => { e.stopPropagation(); graveOpen = !graveOpen; renderPiles(); };
}
let goodsQty = 1;
function renderGoods(m, mine) {
  const box = $('#goods'); if (!S.goods) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="sec-sub">市 Merci <small>· in koku, senza azioni · comprare alza i prezzi, vendere li abbassa</small>
    <span class="gq">${[1, 5].map(q => `<button data-q="${q}" class="${goodsQty === q ? 'on' : ''}">×${q}</button>`).join('')}</span></div>`;
  for (const b of box.querySelectorAll('.gq button')) b.onclick = e => { e.stopPropagation(); goodsQty = +b.dataset.q; renderGoods(m, mine); };
  for (const [k, [kj, nm]] of Object.entries(RES)) {
    const g = S.goods[k], have = (m.res || {})[k] || 0;
    const buy = goodsQty === 5 ? g.buy5 : g.buy1, sell = goodsQty === 5 ? g.sell5 : g.sell1;
    const trend = g.buy1 > g.base ? '<b class="up" title="Più caro del solito">▲</b>' : g.buy1 < g.base ? '<b class="dn" title="Più economico del solito">▼</b>' : '';
    const row = html(`<div class="good r-${k}"><i>${kj}</i><div class="gn"><b>${nm}</b><small>ne hai ${have} · prezzo ${g.buy1}石 ${trend}</small></div></div>`);
    const mk = (cls, label, ok, why, fn) => { const b = html(`<button class="${cls}">${label}</button>`); b.disabled = !ok; b.title = ok ? '' : why; b.onclick = e => { e.stopPropagation(); fn(); }; return b; };
    row.appendChild(mk('gs', `Vendi ${goodsQty} <em>+${sell}石</em>`, mine && have >= goodsQty, !mine ? 'Puoi commerciare nel tuo turno' : `Hai solo ${have} ${nm.toLowerCase()}`, () => act('goods', { res: k, qty: goodsQty, side: 'sell' })));
    row.appendChild(mk('gb', `Compra ${goodsQty} <em>−${buy}石</em>`, mine && m.koku >= buy, !mine ? 'Puoi commerciare nel tuo turno' : `Servono ${buy} koku`, () => act('goods', { res: k, qty: goodsQty, side: 'buy' })));
    box.appendChild(row);
  }
}
function openMenu(anchor, c, opts) {
  hidePreview();
  for (const x of document.querySelectorAll('.menu-open')) x.classList.remove('menu-open');
  anchor.classList.add('menu-open');
  const menu = $('#cardMenu'); menu.innerHTML = `<div class="cm-title">${c.name}</div>`;
  for (const [k, label, fn] of opts) {
    const b = html(`<button><span>${k}</span>${label}</button>`);
    b.onclick = e => { e.stopPropagation(); closeMenu(); fn(); };
    menu.appendChild(b);
  }
  const r = anchor.getBoundingClientRect();
  menu.classList.remove('hidden');
  // il menu resta sempre dentro lo schermo
  const mh = menu.offsetHeight, mw = menu.offsetWidth;
  if (anchor.closest('#side')) { menu.style.left = Math.max(10, r.left - mw - 10) + 'px'; menu.style.top = Math.max(10, Math.min(innerHeight - mh - 10, r.top)) + 'px'; }
  else { menu.style.left = Math.max(10, Math.min(innerWidth - SIDE - mw - 10, r.left)) + 'px'; menu.style.top = Math.min(innerHeight - mh - 10, r.bottom + 8) + 'px'; }
}
function openMenuAt(x, y, title, opts) {
  hidePreview();
  const menu = $('#cardMenu'); menu.innerHTML = `<div class="cm-title">${title}</div>`;
  for (const [k, label, fn] of opts) { const b = html(`<button><span>${k}</span>${label}</button>`); b.onclick = e => { e.stopPropagation(); closeMenu(); fn(); }; menu.appendChild(b); }
  menu.classList.remove('hidden');
  menu.style.left = Math.max(10, Math.min(innerWidth - menu.offsetWidth - 10, x + 6)) + 'px'; menu.style.top = Math.max(10, Math.min(innerHeight - menu.offsetHeight - 10, y + 6)) + 'px';
}
function closeMenu() { $('#cardMenu').classList.add('hidden'); for (const x of document.querySelectorAll('.menu-open')) x.classList.remove('menu-open'); }
addEventListener('click', closeMenu);

// ---------- scambi ----------
const tradeSel = new Set();
function openTrade(to) {
  tradeSel.clear();
  const m = me(), o = S.players[to], f = FACTIONS[o.faction];
  const modal = $('#tradeModal');
  const catalog = Object.entries(CARDS).sort((a, b) => a[1].name.localeCompare(b[1].name));
  modal.innerHTML = `<div class="tm-box"><h3>交 Scambio con ${monEl(f)} ${esc(o.name)}</h3>
    <div class="sec-title">Offri: scegli le carte dalla tua mano</div>
    <div class="cards tm-hand"></div>
    <div class="tm-row"><label>Koku che offri <input type="number" id="tmGive" min="0" max="${m.koku}" value="0"></label>
      <label>Koku che chiedi <input type="number" id="tmAskK" min="0" value="0"></label></div>
    <label class="tm-full">Carta che chiedi in cambio (se ce l'ha)
      <select id="tmAsk"><option value="">— nessuna —</option>${catalog.map(([k, c]) => `<option value="${k}">${c.name}${c.tier ? ' · ' + TIER[c.tier][1] : ''}</option>`).join('')}</select></label>
    <label class="tm-check"><input type="checkbox" id="tmGift"> È un dono: non chiedo nulla</label>
    <div class="tm-actions"><button class="cbtn sec" id="tmClose">Annulla</button><button class="cbtn" id="tmSend">Proponi scambio</button></div></div>`;
  const hand = modal.querySelector('.tm-hand');
  if (!m.hand.length) hand.innerHTML = '<div class="none">Nessuna carta in mano.</div>';
  m.hand.forEach((id, idx) => {
    const d = cardEl(id, { noPreview: true });
    d.onclick = () => { tradeSel.has(idx) ? tradeSel.delete(idx) : tradeSel.add(idx); d.classList.toggle('picked', tradeSel.has(idx)); };
    hand.appendChild(d);
  });
  modal.classList.remove('hidden');
  $('#tmClose').onclick = () => modal.classList.add('hidden');
  $('#tmSend').onclick = () => {
    socket.emit('trade', { type: 'offer', to, give: [...tradeSel], giveKoku: +$('#tmGive').value, askKoku: +$('#tmAskK').value, ask: $('#tmAsk').value || null, gift: $('#tmGift').checked });
    modal.classList.add('hidden');
  };
}
function offerText(o) {
  const give = o.give.map(id => `«${CARDS[id].name}»`).concat(o.giveKoku ? [`${o.giveKoku} koku`] : []).join(', ') || 'nulla';
  const ask = [o.ask ? `«${CARDS[o.ask].name}»` : '', o.askKoku ? `${o.askKoku} koku` : ''].filter(Boolean).join(' e ') || 'nulla (è un dono)';
  return { give, ask };
}
function renderOffers() {
  const box = $('#offersBox'); box.innerHTML = '';
  for (const o of S.offers || []) {
    const { give, ask } = offerText(o);
    if (o.to === myIdx()) {
      const from = S.players[o.from];
      const d = html(`<div class="offer in"><div class="of-title">交 ${esc(from.name)} ti propone uno scambio</div>
        <div class="of-cards cards"></div><div class="of-line">Ti dà: <b>${give}</b><br>Chiede: <b>${ask}</b></div>
        <div class="of-act"><button class="cbtn sec no">Rifiuta</button><button class="cbtn yes">Accetta</button></div></div>`);
      const cc = d.querySelector('.of-cards'); o.give.forEach(id => cc.appendChild(cardEl(id)));
      d.querySelector('.yes').onclick = () => socket.emit('trade', { type: 'respond', id: o.id, accept: true });
      d.querySelector('.no').onclick = () => socket.emit('trade', { type: 'respond', id: o.id, accept: false });
      box.appendChild(d);
    } else {
      const d = html(`<div class="offer out">Proposta inviata a <b>${esc(S.players[o.to].name)}</b>: dai ${give}, chiedi ${ask}. <button class="cbtn sec">Ritira</button></div>`);
      d.querySelector('button').onclick = () => socket.emit('trade', { type: 'cancel' });
      box.appendChild(d);
    }
  }
}
