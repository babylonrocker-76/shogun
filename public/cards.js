/* Disegno delle carte, condiviso fra gioco e compendio. */
const TYPE = { equip: ['装', 'Arsenale'], truppa: ['兵', 'Truppa'], tattica: ['策', 'Tattica'], tesoro: ['宝', 'Tesoro'] };
const TIER = { 1: ['並', 'comune'], 2: ['稀', 'raro'], 3: ['伝', 'leggendario'] };
// icone delle statistiche: [testo, spiegazione]
function cardStats(c) {
  const st = [];
  if (c.troops) st.push([`兵 ${c.troops}`, `+${c.troops} truppe alla pedina`]);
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
      ${c.text ? `<div class="tx">${c.text}</div>` : ''}
      <div class="fl">«${c.flavor}»</div>
    </div>
    ${opts.buttons ? `<div class="cbar">${opts.buttons}</div>` : ''}
  </div>`;
}
