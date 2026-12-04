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

  function chips(ids, cls) {
    return ids.map(id => { const c = CARDS[id]; return c ? `<span class="bt-chip ${cls}" title="${esc(c.name + (c.text ? ': ' + c.text : ''))}"><i>${c.kanji}</i>${esc(c.name)}</span>` : ''; }).join('');
  }
  function lines(ls) {
    return ls.map(([l, v]) => `<li><span>${esc(l)}</span><b>${v > 0 ? '+' : ''}${v}</b></li>`).join('') || '<li class="none"><span>Nessuna difesa</span><b>0</b></li>';
  }
  function portrait(i, hero, kind) {
    if (kind === 'ninja') return '<div class="bt-por mon" style="--clan:#222">忍</div>';
    if (kind === 'indip') return '<div class="bt-por mon" style="--clan:#6b6252">民</div>';
    const f = fac(i);
    if (hero && window.heroArt) return `<div class="bt-por hero" style="--clan:${f.color}">${heroArt(pl(i).faction, f.color, f.mon)}</div>`;
    return `<div class="bt-por mon" style="--clan:${f.color}">${f.mon}</div>`;
  }

  function side(b, who) {
    const s = b[who], att = who === 'att';
    const i = s.idx, f = fac(i), color = att || s.kind === 'clan' ? f?.color || '#6b6252' : s.kind === 'ninja' ? '#222' : '#6b6252';
    const title = att ? esc(pl(i).name) : s.kind === 'ninja' ? 'Kage no Kuni' : s.kind === 'indip' ? 'Difensori locali' : esc(s.name);
    const heroU = !att && s.units.find(u => u.hero);
    const sub = att ? esc(s.unit) : s.kind === 'clan' && f ? (heroU ? f.hero.name : title === f.name ? 'guarnigione del clan' : f.name) : s.kind === 'ninja' ? 'la nazione ninja' : 'signori senza clan';
    const units = att ? [{ hero: s.hero, army: s.army, equip: s.equip }] : s.units;
    const cards = units.map(u => chips(u.army, 'army') + chips(u.equip, 'equip')).join('');
    const fallen = (s.fallen || []).map(n => `<span class="bt-chip fallen">✝ ${esc(n)}</span>`).join('');
    return `<div class="bt-side ${who}" style="--clan:${color}">
      <div class="bt-role">${att ? '攻 Attacco' : '守 Difesa'}</div>
      ${portrait(att ? i : s.idx, att ? s.hero : units.some(u => u.hero), att ? 'clan' : s.kind)}
      <h3>${title}</h3><div class="bt-sub">${sub}</div>
      ${cards ? `<div class="bt-cards">${cards}</div>` : ''}
      <ul class="bt-lines">${lines(s.lines)}</ul>
      <div class="bt-total"><span>Forza</span><b>${s.total}</b></div>
      <div class="bt-roll"><span class="die" data-final="${s.die}">🎲</span><span class="sum">= <b>${s.sum}</b></span></div>
      ${fallen ? `<div class="bt-fallen">${fallen}</div>` : ''}
    </div>`;
  }

  function outcome(b) {
    const m = meIdx(), iAtt = b.att.idx === m;
    if (iAtt) return b.win ? ['win', '勝', 'Vittoria!', `${esc(b.hexName)} è tua.`] : ['lose', '敗', 'Sconfitta', 'L\'assalto è stato respinto.'];
    return b.win ? ['lose', '敗', 'Territorio perduto', `${esc(pl(b.att.idx).name)} conquista ${esc(b.hexName)}.`] : ['win', '守', 'Difesa riuscita!', `${esc(pl(b.att.idx).name)} è stato respinto.`];
  }

  const tr = n => (n === 1 ? 'truppa' : 'truppe');
  function spoils(b) {
    const out = [], l = b.loot || {}, iAtt = b.att.idx === meIdx();
    out.push(`<li class="loss">${iAtt ? 'Le tue perdite' : 'Perdite dell\'attaccante'}: <b>${b.attLoss || 0}</b> ${tr(b.attLoss)}</li>`);
    out.push(`<li class="loss">${iAtt ? 'Perdite del difensore' : 'Le tue perdite'}: <b>${b.defLoss || 0}</b> ${tr(b.defLoss)}</li>`);
    if (b.win) {
      if (l.prestige) out.push(`<li class="gain">誉 Prestigio per ${iAtt ? 'te' : 'l\'attaccante'}: <b>+${l.prestige}</b></li>`);
      if (l.territory) out.push(`<li class="gain">地 Territorio conquistato: <b>${esc(l.territory)}</b></li>`);
      if (l.defPrestige) out.push(`<li class="loss">誉 Prestigio del difensore: <b>${l.defPrestige}</b></li>`);
      if (l.kyoto) out.push('<li class="gain gold">京 La capitale imperiale cambia padrone!</li>');
      if (l.treasure && CARDS[l.treasure]) out.push(`<li class="gain gold">宝 Bottino dei ninja: <b>«${esc(CARDS[l.treasure].name)}»</b> ${iAtt ? 'entra nella tua mano' : ''}</li>`);
    }
    for (const n of b.notes || []) out.push(`<li class="note">${esc(n)}</li>`);
    return out.join('');
  }

  function next() {
    const b = queue.shift();
    if (!b) { open = false; return; }
    open = true;
    const box = document.getElementById('battle');
    const [cls, kj, title, sub] = outcome(b);
    const hasLoot = b.win && b.loot && (b.loot.treasure || b.loot.kyoto);
    box.innerHTML = `<div class="bt-box">
      <div class="bt-head"><span class="kj">合戦</span><div><h2>Battaglia di ${esc(b.hexName)}</h2><small>${TERR_KJ[b.terrain] || ''} ${esc(b.terrain)}${b.capital ? ' · capitale imperiale' : ''} · round ${b.round}</small></div></div>
      <div class="bt-field">${side(b, 'att')}<div class="bt-vs">対</div>${side(b, 'def')}</div>
      <div class="bt-result ${cls}"><span class="kj">${kj}</span><div><h2>${title}</h2><div>${sub}</div></div></div>
      <ul class="bt-spoils">${spoils(b)}</ul>
      <div class="bt-foot">${queue.length ? `<small>${queue.length === 1 ? "ancora 1 battaglia" : `altre ${queue.length} battaglie`} da vedere</small>` : ''}<button class="primary" id="btOk">Continua</button></div>
    </div>`;
    box.classList.remove('hidden', 'done');
    const dice = [...box.querySelectorAll('.die')];
    let k = 0;
    const spin = setInterval(() => { dice.forEach(d => { d.textContent = DIE[1 + Math.floor(Math.random() * 6)]; }); if (++k % 3 === 0) sfx('dice'); }, 70);
    const reveal = () => {
      clearInterval(spin);
      dice.forEach(d => { d.textContent = DIE[d.dataset.final]; d.title = 'Dado: ' + d.dataset.final; });
      box.classList.add('done');
      sfx(cls === 'win' ? 'victory' : 'defeat');
      if (hasLoot) setTimeout(() => sfx('loot'), 900);
    };
    const t = setTimeout(reveal, 1300);
    box.querySelector('#btOk').onclick = () => { if (!box.classList.contains('done')) { clearTimeout(t); reveal(); return; } box.classList.add('hidden'); next(); };
  }
})();
