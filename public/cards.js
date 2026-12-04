/* Disegno delle carte, condiviso fra gioco e compendio. */
const TYPE = { equip: ['装', 'Arsenale'], truppa: ['兵', 'Truppa'], tattica: ['策', 'Tattica'], tesoro: ['宝', 'Tesoro'] };
const TIER = { 1: ['並', 'comune'], 2: ['稀', 'raro'], 3: ['伝', 'leggendario'] };
// icone delle statistiche: [testo, spiegazione]
// nomi brevi dei tipi di truppa, per forze e debolezze
const UNIT_SHORT = { milizia: 'Milizia', fanteria: 'Ashigaru', naginata: 'Naginata', arcieri: 'Arcieri', cavleggera: 'Cav. leggera', samurai: 'Samurai', yabusame: 'Arcieri a cavallo', samcavallo: 'Samurai a cavallo', ronin: 'Rōnin', ninja: 'Ninja', shinobi: 'Shinobi', wujen: 'Wu jen', sohei: 'Sōhei' };
const UNIT_KJ = { milizia: '民', fanteria: '槍', naginata: '薙', arcieri: '矢', cavleggera: '騎', samurai: '侍', yabusame: '鏑', samcavallo: '武', ronin: '浪', ninja: '忍', shinobi: '影', wujen: '術', sohei: '僧' };
function matchupHTML(c) {
  if (!c.unit) return '';
  const k = (list, cls) => list.map(u => `<b class="${cls}" title="${UNIT_SHORT[u]}">${UNIT_KJ[u]}</b>`).join('');
  const s = c.strong || [], w = c.weak || [];
  return `<div class="mu" title="${s.length ? 'Forte contro: ' + s.map(u => UNIT_SHORT[u]).join(', ') + ' (+2 forza). ' : ''}${w.length ? 'Debole contro: ' + w.map(u => UNIT_SHORT[u]).join(', ') + ' (il nemico prende +2).' : ''}">${s.length ? `<span class="mu-s">▲${k(s, 's')}</span>` : ''}${w.length ? `<span class="mu-w">▼${k(w, 'w')}</span>` : ''}</div>`;
}
function cardStats(c) {
  const st = [];
  if (c.troops) st.push([`兵 ${c.troops}`, `+${c.troops} truppe alla pedina`]);
  if (c.atk) st.push([`攻 ${c.atk}`, `Attacco ${c.atk}: forza quando l'eroe attacca`]);
  if (c.def) st.push([`防 ${c.def}`, `Difesa ${c.def}: forza quando l'eroe è attaccato`]);
  if (c.power) st.push([`⚔ ${c.power}`, `+${c.power} forza all'eroe`]);
  if (c.defense) st.push([`🛡 ${c.defense}`, `+${c.defense} difesa all'eroe`]);
  if (c.move) st.push([`🐎 ${c.move}`, `+${c.move} movimento all'eroe`]);
  if (c.glory) st.push([`⭐⚔`, `+${c.glory} prestigio a ogni conquista dell'eroe`]);
  if (c.ready) st.push([`⟳`, 'la pedina può muovere di nuovo']);
  if (c.scout1) st.push([`👁 2`, 'esplora gli esagoni a distanza 2 dalla pedina']);
  if (c.sabotage) st.push([`🔥 −${c.sabotage}`, `−${c.sabotage} guarnigione ai territori altrui adiacenti`]);
  if (c.gKoku) st.push([`石 ${c.gKoku}`, `+${c.gKoku} koku`]);
  if (c.gPrestige) st.push([`⭐ ${c.gPrestige}`, `+${c.gPrestige} prestigio`]);
  if (c.gAp) st.push([`灯 ${c.gAp}`, `+${c.gAp} azioni in questo turno`]);
  if (c.gDraw) st.push([`🎴 ${c.gDraw}`, `pesca ${c.gDraw} carte`]);
  if (c.gAmbush) st.push([`⚔↗ ${c.gAmbush}`, `+${c.gAmbush} forza al prossimo attacco del turno`]);
  return st;
}
function cardHTML(id, c, opts = {}) {
  const [tk, tn] = TYPE[c.type];
  const tier = c.tier ? TIER[c.tier] : null;
  const st = cardStats(c);
  const art = c.unit && window.unitArt ? unitArt(c.unit)
    : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#1d1a16" stroke-width="7" stroke-linecap="round" stroke-dasharray="215 60" transform="rotate(-70 50 50)" opacity=".85"/><circle cx="51" cy="49" r="37" fill="none" stroke="#1d1a16" stroke-width="2" stroke-dasharray="120 140" transform="rotate(30 50 50)" opacity=".4"/></svg><span class="kj ${c.kanji.length > 1 ? 'long' : ''}">${c.kanji}</span>`;
  const badgeTitle = tier ? `Tesoro ${tier[1]}${c.equip ? ' da equipaggiare' : ''}` : tn;
  return `<div class="card t-${c.type} ${c.unit ? 'has-art' : ''} ${tier ? 'tier' + c.tier : ''}" data-id="${id}">
    ${opts.price != null ? `<span class="price ${opts.afford ? '' : 'no'}">${opts.price}</span>` : ''}
    <span class="badge" title="${badgeTitle}">${tier ? tier[0] : tk}</span>${c.equip ? '<span class="badge2" title="Si equipaggia all\'eroe">装</span>' : ''}
    <div class="face">
      <div class="art">${art}${c.unit ? `<span class="seal">${c.kanji}</span>` : ''}</div>
      <div class="nm">${c.name}</div>
      ${st.length ? `<div class="stats">${st.map(([t, d]) => `<span class="st" title="${d}">${t}</span>`).join('')}</div>` : ''}
      ${matchupHTML(c)}
      ${c.text ? `<div class="tx">${c.text}</div>` : ''}
      <div class="fl">«${c.flavor}»</div>
    </div>
    ${opts.buttons ? `<div class="cbar">${opts.buttons}</div>` : ''}
  </div>`;
}

// Carta dell'eroe: ritratto maestoso, cornice d'oro e laccatura nera.
// st = { troops, power, move, slots } (valori attuali in partita, facoltativi)
function heroCardHTML(fid, f, st = {}) {
  const h = f.hero;
  const chips = [
    [`⚔ ${st.power ?? h.power}`, `Forza dell'eroe in battaglia${st.power != null ? ' (con le armi)' : ''}`],
    st.troops != null ? [`兵 ${st.troops}`, 'Truppe al seguito dell\'eroe'] : null,
    [`🐎 ${st.move ?? h.move ?? (fid === 'hayabusa' ? 3 : 2)}`, 'Esagoni di movimento'],
    [`装 ${h.slots || 5}`, 'Slot per carte speciali'],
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
