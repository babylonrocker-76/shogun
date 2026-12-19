/* Disegno delle carte, condiviso fra gioco e compendio. */
const TYPE = { equip: ['装', 'Arsenale'], truppa: ['兵', 'Truppa'], tattica: ['策', 'Tattica'], tesoro: ['宝', 'Tesoro'] };
const TIER = { 1: ['並', 'comune'], 2: ['稀', 'raro'], 3: ['伝', 'leggendario'], 4: ['匠', 'capolavoro'] };
// icone leggibili accanto ai kanji: SVG semplici, colorati per significato
const ICON_PATHS = {
  atk: '<path d="M5 3l11 11M3 5l2-2M14 16l2-2 3 3-2 2zM19 3L8 14M21 5l-2-2M10 16l-2-2-3 3 2 2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  def: '<path d="M12 2.5l8 3v6c0 5.2-3.6 8.8-8 10.5-4.4-1.7-8-5.3-8-10.5v-6z" fill="currentColor"/><path d="M12 6v12" stroke="#0006" stroke-width="1.6"/>',
  troops: '<circle cx="8.5" cy="7.5" r="3.3" fill="currentColor"/><path d="M2.5 20c0-3.8 2.7-6.5 6-6.5s6 2.7 6 6.5z" fill="currentColor"/><circle cx="16.8" cy="8.5" r="2.7" fill="currentColor" opacity=".75"/><path d="M15.5 13.6c3.6-.4 6.2 2.3 6.2 6.4h-5.4" fill="currentColor" opacity=".75"/>',
  power: '<path d="M14.5 3H21v6.5L10.5 20 8 17.5 4.5 21 3 19.5 6.5 16 4 13.5z" fill="currentColor"/>',
  move: '<path d="M3 12h13M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 7h5M3 17h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/>',
  star: '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z" fill="currentColor"/>',
  koku: '<circle cx="12" cy="12" r="9" fill="currentColor"/><rect x="9.3" y="9.3" width="5.4" height="5.4" fill="#2a2018"/>',
  ap: '<path d="M9 2h6M8 4h8l1 3v10l-1 3H8l-1-3V7z" fill="currentColor"/><path d="M7 10h10M7 14h10" stroke="#2a2018" stroke-width="1.2"/>',
  draw: '<rect x="3" y="6" width="11" height="15" rx="2" fill="currentColor" opacity=".6"/><rect x="9" y="3" width="11" height="15" rx="2" fill="currentColor"/>',
  fire: '<path d="M12 2c1 4 5 5.5 5 11a5 5 0 01-10 0c0-2.5 1.2-4 2.2-5 .2 2 1.3 3 2.3 3-1-3 .5-6.5.5-9z" fill="currentColor"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="currentColor"/><circle cx="12" cy="12" r="3.2" fill="#2a2018"/>',
  again: '<path d="M20 12a8 8 0 11-2.4-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  bolt: '<path d="M13.5 2L4 14h7l-1.5 8L20 10h-7z" fill="currentColor"/>',
  up: '<path d="M12 4l8 10h-5v6H9v-6H4z" fill="currentColor"/>',
  down: '<path d="M12 20l8-10h-5V4H9v6H4z" fill="currentColor"/>',
  slots: '<rect x="3" y="4" width="7" height="7" rx="1.5" fill="currentColor"/><rect x="14" y="4" width="7" height="7" rx="1.5" fill="currentColor"/><rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor"/><rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor" opacity=".5"/>',
};
const icon = (k, title) => `<svg class="ic ic-${k}" viewBox="0 0 24 24" aria-hidden="true">${title ? `<title>${title}</title>` : ''}${ICON_PATHS[k]}</svg>`;
// chip di statistica: icona + kanji piccolo + valore
const stat = (k, kj, v) => `${icon(k)}${kj ? `<i class="skj">${kj}</i>` : ''}<b>${v}</b>`;
// statistiche della carta: [html, spiegazione]
// nomi brevi dei tipi di truppa, per forze e debolezze
const UNIT_SHORT = { milizia: 'Milizia', fanteria: 'Ashigaru', naginata: 'Naginata', arcieri: 'Arcieri', cavleggera: 'Cav. leggera', samurai: 'Samurai', yabusame: 'Arcieri a cavallo', samcavallo: 'Samurai a cavallo', ronin: 'Rōnin', ninja: 'Ninja', shinobi: 'Shinobi', wujen: 'Wu jen', sohei: 'Sōhei' };
const UNIT_KJ = { milizia: '民', fanteria: '槍', naginata: '薙', arcieri: '矢', cavleggera: '騎', samurai: '侍', yabusame: '鏑', samcavallo: '武', ronin: '浪', ninja: '忍', shinobi: '影', wujen: '術', sohei: '僧' };
function matchupHTML(c) {
  if (!c.unit) return '';
  const k = (list, cls) => list.map(u => `<b class="${cls}" title="${UNIT_SHORT[u]}">${UNIT_KJ[u]}</b>`).join('');
  const s = c.strong || [], w = c.weak || [];
  return `<div class="mu" title="${s.length ? 'Forte contro: ' + s.map(u => UNIT_SHORT[u]).join(', ') + ' (+1 forza). ' : ''}${w.length ? 'Debole contro: ' + w.map(u => UNIT_SHORT[u]).join(', ') + ' (−1 forza).' : ''}">${s.length ? `<span class="mu-s">${icon('up')}${k(s, 's')}</span>` : ''}${w.length ? `<span class="mu-w">${icon('down')}${k(w, 'w')}</span>` : ''}</div>`;
}
function cardStats(c) {
  const st = [];
  if (c.troops) st.push([stat('troops', '兵', c.troops), `Truppe: +${c.troops} truppe alla pedina`]);
  if (c.atk) st.push([stat('atk', '攻', c.atk), `Attacco ${c.atk}: forza quando l'eroe attacca`]);
  if (c.def) st.push([stat('def', '防', c.def), `Difesa ${c.def}: forza quando l'eroe è attaccato`]);
  if (c.power) st.push([stat('power', '', '+' + c.power), `Forza: +${c.power} all'eroe in battaglia`]);
  if (c.defense) st.push([stat('def', '', '+' + c.defense), `Difesa: +${c.defense} all'eroe quando è attaccato`]);
  if (c.move) st.push([stat('move', '', '+' + c.move), `Movimento: +${c.move} esagoni all'eroe`]);
  if (c.glory) st.push([stat('star', '', '+' + c.glory), `Gloria: +${c.glory} prestigio a ogni conquista dell'eroe`]);
  if (c.ready) st.push([stat('again', '', ''), 'Di nuovo in marcia: la pedina può muovere di nuovo']);
  if (c.scout1) st.push([stat('eye', '', 2), 'Esploratori: esplora gli esagoni a distanza 2 dalla pedina']);
  if (c.sabotage) st.push([stat('fire', '', '−' + c.sabotage), `Sabotaggio: −${c.sabotage} guarnigione ai territori altrui adiacenti`]);
  if (c.gKoku) st.push([stat('koku', '石', '+' + c.gKoku), `Koku: +${c.gKoku}`]);
  if (c.gPrestige) st.push([stat('star', '', '+' + c.gPrestige), `Prestigio: +${c.gPrestige}`]);
  if (c.gAp) st.push([stat('ap', '灯', '+' + c.gAp), `Azioni: +${c.gAp} in questo turno`]);
  if (c.gDraw) st.push([stat('draw', '', '+' + c.gDraw), `Carte: pesca ${c.gDraw} carte`]);
  if (c.gAmbush) st.push([stat('bolt', '', '+' + c.gAmbush), `Imboscata: +${c.gAmbush} forza al prossimo attacco del turno`]);
  return st;
}
function cardHTML(id, c, opts = {}) {
  const [tk, tn] = TYPE[c.type];
  const tier = c.tier ? TIER[c.tier] : null;
  const all = cardStats(c);
  // carte truppa: truppe, attacco e difesa in una fascia sotto l'illustrazione; gli altri bonus sotto il nome
  const nCore = c.unit ? [c.troops, c.atk, c.def].filter(Boolean).length : 0;
  const core = all.slice(0, nCore), st = all.slice(nCore);
  const art = c.unit && window.unitArt ? unitArt(c.unit)
    : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#1d1a16" stroke-width="7" stroke-linecap="round" stroke-dasharray="215 60" transform="rotate(-70 50 50)" opacity=".85"/><circle cx="51" cy="49" r="37" fill="none" stroke="#1d1a16" stroke-width="2" stroke-dasharray="120 140" transform="rotate(30 50 50)" opacity=".4"/></svg><span class="kj ${c.kanji.length > 1 ? 'long' : ''}">${c.kanji}</span>`;
  const badgeTitle = c.tier === 4 ? `Capolavoro forgiato dal ${c.forge === 'arma' ? 'Maestro di spade' : 'Maestro armaiolo'}` : tier ? `Tesoro ${tier[1]}${c.equip ? ' da equipaggiare' : ''}` : tn;
  return `<div class="card t-${c.type} ${c.unit ? 'has-art' : ''} ${tier ? 'tier' + c.tier : ''}" data-id="${id}">
    ${opts.price != null ? `<span class="price ${opts.afford ? '' : 'no'}">${opts.price}</span>` : ''}
    <span class="badge" title="${badgeTitle}">${tier ? tier[0] : tk}</span>${c.equip ? '<span class="badge2" title="Si equipaggia all\'eroe">装</span>' : ''}
    <div class="face">
      <div class="art">${art}${c.unit ? `<span class="seal">${c.kanji}</span>` : ''}</div>
      ${core.length ? `<div class="core">${core.map(([t, d]) => `<span class="st" title="${d}">${t}</span>`).join('')}</div>` : ''}
      <div class="nm">${c.name}</div>
      ${st.length ? `<div class="stats">${st.map(([t, d]) => `<span class="st" title="${d}">${t}</span>`).join('')}</div>` : ''}
      ${matchupHTML(c)}
      ${c.text ? `<div class="tx"${c.rule ? ` title="${c.rule.replace(/"/g, '&quot;')}"` : ''}>${c.text}</div>` : ''}
      ${c.flavor ? `<div class="fl" title="${c.flavor.replace(/"/g, '&quot;')}">«${c.flavor}»</div>` : ''}
    </div>
    ${opts.buttons ? `<div class="cbar">${opts.buttons}</div>` : ''}
  </div>`;
}

// Carta dell'eroe: ritratto maestoso, cornice d'oro e laccatura nera.
// st = { troops, power, move, slots } (valori attuali in partita, facoltativi)
function heroCardHTML(fid, f, st = {}) {
  const h = f.hero;
  const chips = [
    [stat('power', '', st.power ?? h.power), `Forza dell'eroe in battaglia${st.power != null ? ' (con le armi)' : ''}`],
    st.troops != null ? [stat('troops', '兵', st.troops), 'Truppe al seguito dell\'eroe'] : null,
    [stat('move', '', st.move ?? h.move ?? (fid === 'hayabusa' ? 3 : 2)), 'Esagoni di movimento'],
    [stat('slots', '装', h.slots || 5), 'Slot per carte speciali'],
  ].filter(Boolean);
  return `<div class="card hero-card" data-hero="${fid}" style="--clan:${f.color}">
    <span class="badge hero-badge" title="Eroe del ${f.name}">英</span>
    <div class="face">
      <div class="art">${window.heroArt ? heroArt(fid, f.color, f.mon) : ''}<span class="hero-mon">${f.mon}</span></div>
      <div class="nm">${h.name}</div>
      <div class="hclan">${f.name}</div>
      <div class="stats">${chips.map(([t, d]) => `<span class="st" title="${d}">${t}</span>`).join('')}</div>
      <div class="tx">${h.desc}</div>
    </div>
  </div>`;
}
