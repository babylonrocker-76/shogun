/* Disegno delle carte, condiviso fra gioco e compendio. */
const TYPE = { equip: ['装', 'Arsenale'], truppa: ['兵', 'Truppa'], tattica: ['策', 'Tattica'], tesoro: ['宝', 'Tesoro'] };
const TIER = { 1: ['並', 'comune'], 2: ['稀', 'raro'], 3: ['伝', 'leggendario'] };
function cardHTML(id, c, opts = {}) {
  const [tk, tn] = TYPE[c.type];
  const st = [];
  if (c.troops) st.push(`兵 +${c.troops}`);
  if (c.power) st.push(`⚔ +${c.power}`); if (c.defense) st.push(`🛡 +${c.defense}`); if (c.move) st.push(`🐎 +${c.move}`);
  if (c.glory) st.push(`⭐ conquista`); if (c.gKoku) st.push(`石 +${c.gKoku}`); if (c.gPrestige) st.push(`⭐ +${c.gPrestige}`);
  if (c.gAp) st.push(`灯 +${c.gAp}`); if (c.gDraw) st.push(`🎴 +${c.gDraw}`); if (c.gAmbush) st.push(`⚔ +${c.gAmbush} att.`);
  const tier = c.tier ? TIER[c.tier] : null;
  const label = c.type === 'tesoro' ? `Tesoro ${tier[1]}`.replace('Tesoro leggendario', 'Leggendario') : tn;
  const art = c.unit && window.unitArt ? unitArt(c.unit)
    : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#1d1a16" stroke-width="7" stroke-linecap="round" stroke-dasharray="215 60" transform="rotate(-70 50 50)" opacity=".85"/><circle cx="51" cy="49" r="37" fill="none" stroke="#1d1a16" stroke-width="2" stroke-dasharray="120 140" transform="rotate(30 50 50)" opacity=".4"/></svg><span class="kj ${c.kanji.length > 1 ? 'long' : ''}">${c.kanji}</span>`;
  return `<div class="card t-${c.type} ${c.unit ? 'has-art' : ''} ${tier ? 'tier' + c.tier : ''}" data-id="${id}">
    ${opts.price != null ? `<span class="price ${opts.afford ? '' : 'no'}">${opts.price}</span>` : ''}
    <div class="face">
      <div class="ribbon"><span>${label}</span><span class="tk">${tier ? tier[0] : tk}</span></div>
      <div class="art">${art}<span class="seal">${c.unit ? c.kanji : tk}</span></div>
      <div class="nm">${c.name}</div>
      ${st.length ? `<div class="stats">${st.map(s => `<span class="st">${s}</span>`).join('')}</div>` : ''}
      <div class="tx">${c.text}</div>
      <div class="fl">«${c.flavor}»</div>
    </div>
    ${opts.buttons ? `<div class="cbar">${opts.buttons}</div>` : ''}
  </div>`;
}
