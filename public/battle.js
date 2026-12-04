// ---------- pannello della battaglia ----------
// Mostra un resoconto per ogni scontro che coinvolge il giocatore (anche quando è attaccato dall'IA).
(function () {
  const seen = new Set();
  let code = null, queue = [], open = false;
  const TERR_KJ = { pianura: '田', costa: '浜', colline: '丘', foresta: '森', montagna: '山' };
  const DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const sfx = n => window.sfx && window.sfx(n);

  window.battlesOnState = function (st) {
    if (!st || !st.battles || st.phase === 'lobby') { if (!st) code = null; return; }
    if (st.code !== code) { // primo caricamento della partita: le battaglie passate non si ripresentano
      code = st.code; seen.clear(); st.battles.forEach(b => seen.add(b.id)); return;
    }
    for (const b of st.battles) if (!seen.has(b.id)) { seen.add(b.id); queue.push(b); }
    if (!open) next();
  };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const meIdx = () => S.players.findIndex(p => p.me);
  const pl = i => (i == null ? null : S.players[i]);
  const fac = i => (pl(i) ? FACTIONS[pl(i).faction] : null);

  // ogni voce di forza diventa un gettone con un'icona; il nome completo è nel tooltip
  const ICON = l => /^(Truppe|Armata)/.test(l) ? '兵' : /^Eroe/.test(l) ? '英' : /^Guarnigione/.test(l) ? '守' : /^Guerrieri ombra/.test(l) ? '忍'
    : /^Castello/.test(l) ? '城' : /^Tattica/.test(l) ? '策' : /^Re delle Maree/.test(l) ? '波' : /^Furia/.test(l) ? '熊' : /^Il ferro/.test(l) ? '鉄' : '装';
  function tokens(ls) {
    if (!ls.length) return '<span class="bt-tok zero" title="Nessuna difesa"><i>無</i>0</span>';
    return ls.map(([l, v, ic]) => `<span class="bt-tok ${v ? '' : 'zero'} ${ic === '利' ? 'adv' : ic === '城' || ic === '壁' ? 'wall' : ''}" title="${esc(l)}: ${v > 0 ? '+' : ''}${v}"><i>${ic || ICON(l)}</i>${v}</span>`).join('');
  }
  function cardsTip(u) { return [...(u.army || []), ...(u.equip || [])].map(id => CARDS[id]?.name).filter(Boolean).join(', '); }
  function badge(i, hero, kind) {
    if (kind === 'ninja') return ['<div class="bt-mon" style="--clan:#222">忍</div>', '忍', '#3a3a3a'];
    if (kind === 'indip') return ['<div class="bt-mon" style="--clan:#6b6252">民</div>', '民', '#6b6252'];
    const f = fac(i);
    if (hero && window.heroArt) return [`<div class="bt-mon hero" style="--clan:${f.color}">${heroArt(pl(i).faction, f.color, f.mon)}</div>`, f.mon, f.color];
    return [`<div class="bt-mon" style="--clan:${f.color}">${f.mon}</div>`, f.mon, f.color];
  }
  function side(b, who) {
    const s = b[who], att = who === 'att';
    const kind = att ? 'clan' : s.kind, f = fac(s.idx);
    const units = att ? [{ hero: s.hero, army: s.army, equip: s.equip }] : s.units;
    const [mon, kj, color] = badge(s.idx, units.some(u => u.hero), kind);
    const name = att ? esc(pl(s.idx).name) : kind === 'ninja' ? 'Kage no Kuni' : kind === 'indip' ? 'Difensori locali' : esc(s.name);
    const heroU = units.find(u => u.hero);
    const unit = att ? esc(s.unit) : kind === 'clan' ? (heroU ? f.hero.name : 'guarnigione del clan') : kind === 'ninja' ? 'guerrieri ombra' : 'signori senza clan';
    const tip = units.map(cardsTip).filter(Boolean).join(', ');
    const won = att ? b.win : !b.win;
    return `<div class="bt-half ${who} ${won ? 'won' : 'lost'}" style="--clan:${color}" data-mon="${kj}">
      <div class="bt-id">${mon}<div><div class="bt-name">${name}</div><div class="bt-unit" ${tip ? `title="Al seguito: ${esc(tip)}"` : ''}>${unit}${tip ? ' · 🎴' + units.reduce((x, u) => x + u.army.length + u.equip.length, 0) : ''}</div></div></div>
      <div class="bt-tokens">${tokens(s.lines)}</div>
      <div class="bt-score"><span class="f" title="Forza">${s.total}</span><span class="plus">+</span><span class="die" data-final="${s.die}">🎲</span><span class="plus">=</span><span class="tot">${s.sum}</span></div>
      <div class="bt-fallen">${(s.fallen || []).length ? '✝ ' + s.fallen.map(esc).join(', ') : ''}</div>
    </div>`;
  }

  function outcome(b) {
    const m = meIdx(), iAtt = b.att.idx === m;
    if (iAtt) return b.win ? ['win', '勝', 'Vittoria!'] : ['lose', '敗', 'Respinto'];
    return b.win ? ['lose', '敗', 'Territorio perduto'] : ['win', '守', 'Difesa riuscita!'];
  }

  const tr = n => (n === 1 ? 'truppa' : 'truppe');
  function spoils(b) {
    const out = [], l = b.loot || {}, iAtt = b.att.idx === meIdx();
    const sp = (cls, kj, txt, tip) => out.push(`<span class="bt-sp ${cls}" title="${esc(tip)}"><i>${kj}</i>${txt}</span>`);
    const myLoss = iAtt ? b.attLoss : b.defLoss, theirLoss = iAtt ? b.defLoss : b.attLoss;
    sp('loss', '亡', `−${myLoss || 0}`, `Le tue perdite: ${myLoss || 0} ${tr(myLoss)}`);
    sp('', '敵', `−${theirLoss || 0}`, `Perdite del nemico: ${theirLoss || 0} ${tr(theirLoss)}`);
    if (b.win) {
      if (l.prestige) sp(iAtt ? 'gain' : 'loss', '誉', `${iAtt ? '+' : ''}${iAtt ? l.prestige : l.defPrestige || 0}`, iAtt ? `Prestigio guadagnato: +${l.prestige}` : `Prestigio perso: ${l.defPrestige || 0}`);
      if (l.territory) sp(iAtt ? 'gain' : 'loss', '地', esc(l.territory), iAtt ? 'Territorio conquistato' : 'Territorio perduto');
      if (l.kyoto) sp('gold', '京', 'Kyōto', 'La capitale imperiale cambia padrone');
      if (l.treasure && CARDS[l.treasure]) sp('gold', '宝', esc(CARDS[l.treasure].name), iAtt ? 'Bottino dei ninja: la carta entra nella tua mano' : 'Bottino dei ninja');
    }
    return out.join('');
  }

  function next() {
    const b = queue.shift();
    if (!b) { open = false; return; }
    open = true;
    const box = document.getElementById('battle');
    const [cls, kj, title] = outcome(b);
    const hasLoot = b.win && b.loot && (b.loot.treasure || b.loot.kyoto);
    const notes = (b.notes || []).map(esc).join(' ');
    box.innerHTML = `<div class="bt">
      <div class="bt-top"><span class="kj">合戦</span><b>${esc(b.hexName)}</b><span>${TERR_KJ[b.terrain] || ''} ${esc(b.terrain)}${b.capital ? ' · capitale' : ''} · round ${b.round}</span></div>
      <div class="bt-arena">${side(b, 'att')}
        <div class="bt-mid"><div class="bt-arrow">攻 ➜ 守</div><div class="bt-seal ${cls}" data-kj="${kj}">対</div><div class="bt-verdict ${cls}">${title}</div></div>
        ${side(b, 'def')}</div>
      <div class="bt-bottom"><div class="bt-spoils">${spoils(b)}${notes ? `<div class="bt-note">${notes}</div>` : ''}</div>
        ${queue.length ? `<small>+${queue.length}</small>` : ''}<button class="primary" id="btOk">${queue.length ? 'Avanti' : 'Continua'}</button></div>
    </div>`;
    box.classList.remove('hidden', 'done');
    const dice = [...box.querySelectorAll('.die')];
    let k = 0;
    const spin = setInterval(() => { dice.forEach(d => { d.textContent = DIE[1 + Math.floor(Math.random() * 6)]; }); if (++k % 3 === 0) sfx('dice'); }, 70);
    const reveal = () => {
      clearInterval(spin);
      dice.forEach(d => { d.textContent = DIE[d.dataset.final]; d.title = 'Dado: ' + d.dataset.final; });
      const seal = box.querySelector('.bt-seal'); seal.textContent = seal.dataset.kj;
      box.classList.add('done');
      sfx(cls === 'win' ? 'victory' : 'defeat');
      if (hasLoot) setTimeout(() => sfx('loot'), 900);
    };
    const t = setTimeout(reveal, 1300);
    box.querySelector('#btOk').onclick = () => { if (!box.classList.contains('done')) { clearTimeout(t); reveal(); return; } box.classList.add('hidden'); next(); };
  }
})();
