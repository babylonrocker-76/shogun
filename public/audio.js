/* Musica ed effetti sonori generati in tempo reale con la Web Audio API: nessun file audio, nessuna licenza.
   Musica: brano zen generativo sulla scala giapponese «in» (miyako-bushi) con koto, shakuhachi, bordone e campana.
   Effetti: legati alle righe delle cronache (marcia, esplora, razzia, battaglia, …). */
(function () {
  const PREF_KEY = 'shogun-audio';
  const pref = Object.assign({ music: 0.45, sfx: 0.8, muted: false }, JSON.parse(localStorage.getItem(PREF_KEY) || '{}'));
  const savePref = () => localStorage.setItem(PREF_KEY, JSON.stringify(pref));
  let ctx = null, master, musicBus, sfxBus, reverb, noiseBuf, musicTimer = null;

  // ---------- motore ----------
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    buildGraph(new AC());
    applyVolumes();
    startMusic();
  }
  function buildGraph(c) {
    ctx = c;
    master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -10; limiter.ratio.value = 8; limiter.attack.value = 0.005; limiter.release.value = 0.2;
    master.connect(limiter); limiter.connect(ctx.destination);
    musicBus = ctx.createGain(); sfxBus = ctx.createGain();
    // riverbero generato: rumore che decade, come una sala di legno
    reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    reverb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.42;
    musicBus.connect(master); sfxBus.connect(master);
    musicBus.connect(reverb); sfxBus.connect(reverb); reverb.connect(wet); wet.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function applyVolumes() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(pref.muted ? 0 : 1, t, 0.05);
    musicBus.gain.setTargetAtTime(pref.music * 1.1, t, 0.2);
    sfxBus.gain.setTargetAtTime(pref.sfx, t, 0.05);
  }
  // il browser consente l'audio solo dopo un gesto dell'utente
  const unlock = () => { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);

  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function osc(type, f, t, dur, peak, out, a = 0.005, detune = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    env(g, t, a, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  }
  function noise(t, dur, peak, out, type = 'bandpass', f = 1200, q = 1, f2) {
    const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
    env(g, t, 0.01, peak, dur); s.connect(flt); flt.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
  }

  // ---------- strumenti ----------
  function koto(f, t, v = 0.25, out = musicBus) {
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(5000, t); flt.frequency.exponentialRampToValueAtTime(700, t + 1.4); flt.connect(out);
    const o1 = osc('triangle', f * 1.012, t, 2.2, v, flt); o1.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    osc('sine', f * 2, t, 1.2, v * 0.35, flt);
    osc('square', f * 3, t, 0.25, v * 0.04, flt);
    noise(t, 0.04, v * 0.3, flt, 'highpass', 3000);
  }
  function shakuhachi(f, t, dur, v = 0.12, out = musicBus) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.35);
    lfo.frequency.value = 4.8; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.7);
    lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.45); g.gain.setValueAtTime(v, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
    osc('sine', f * 2, t + 0.2, dur * 0.6, v * 0.12, out, 0.3);
    // soffio
    const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), ng = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; flt.type = 'bandpass'; flt.frequency.value = f * 2; flt.Q.value = 6;
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.25); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(flt); flt.connect(ng); ng.connect(out); s.start(t); s.stop(t + dur + 0.1);
  }
  function bell(f, t, v = 0.2, out = musicBus) {
    [[1, 1, 5], [2.76, .5, 3], [5.4, .3, 1.6], [8.9, .15, .8]].forEach(([r, a, d]) => osc('sine', f * r, t, d, v * a, out, 0.004));
  }
  function taiko(t, v = 0.6, f = 90, out = sfxBus) {
    const o = osc('sine', f, t, 0.55, v, out, 0.003); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.35);
    noise(t, 0.12, v * 0.5, out, 'lowpass', 500);
    osc('triangle', f * 1.6, t, 0.12, v * 0.2, out);
  }
  function wood(t, v = 0.35, f = 1100, out = sfxBus) { osc('sine', f, t, 0.09, v, out, 0.001); osc('triangle', f * 1.52, t, 0.05, v * 0.4, out, 0.001); noise(t, 0.02, v * 0.3, out, 'bandpass', 2500, 2); }
  function gong(t, v = 0.5, out = sfxBus) {
    [[1, 1, 6], [1.48, .6, 4.5], [2.1, .45, 3.5], [2.9, .3, 2.5], [3.7, .2, 1.8]].forEach(([r, a, d], i) => osc('sine', 82 * r, t, d, v * a, out, 0.01, i * 7));
    noise(t, 1.2, v * 0.2, out, 'bandpass', 600, 0.8, 200);
  }
  function chime(t, notes, v = 0.18, gap = 0.09, out = sfxBus) { notes.forEach((f, i) => bell(f, t + i * gap, v, out)); }
  function clash(t, v = 0.35) { noise(t, 0.3, v * 0.6, sfxBus, "bandpass", 3200, 1.5, 1500); osc('square', 1900, t, 0.25, v * 0.12, sfxBus, 0.001); osc('square', 2630, t, 0.2, v * 0.08, sfxBus, 0.001); }

  // ---------- musica generativa ----------
  // scala «in» su Re: Re, Mi♭, Sol, La, Si♭
  const SCALE = [0, 1, 5, 7, 8], ROOT = 146.83;
  const note = (deg, oct = 0) => ROOT * Math.pow(2, (SCALE[((deg % 5) + 5) % 5] + 12 * (oct + Math.floor(deg / 5))) / 12);
  let nextT = 0, pos = 4, phraseLeft = 0, lastShaku = 0, lastBell = 0, droneOn = false;
  function drone(t) {
    // bordone morbido di Re grave, rinnovato a ogni frase
    [ROOT / 2, ROOT / 2 * 1.5].forEach((f, i) => osc('sine', f, t, 9, 0.05 - i * 0.02, musicBus, 3, i ? 4 : -4));
  }
  function scheduleMusic(horizon) {
    if (!ctx || pref.muted || pref.music <= 0) { nextT = ctx ? ctx.currentTime + 0.5 : 0; return; }
    const now = ctx.currentTime;
    if (nextT < now) nextT = now + 0.2;
    while (nextT < (horizon || now + 1.5)) {
      const t = nextT;
      if (phraseLeft <= 0) {
        // pausa tra le frasi, a volte con la campana del tempio
        phraseLeft = 4 + Math.floor(Math.random() * 6);
        if (t - lastBell > 25 && Math.random() < 0.5) { bell(ROOT * 2, t, 0.09); lastBell = t; }
        drone(t);
        nextT = t + 2 + Math.random() * 2.5;
        continue;
      }
      pos += [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)];
      pos = Math.max(0, Math.min(11, pos));
      const v = 0.12 + Math.random() * 0.1;
      koto(note(pos, 0), t, v);
      if (Math.random() < 0.18) koto(note(pos + 2, 0), t + 0.11, v * 0.7); // piccolo arpeggio
      if (t - lastShaku > 14 && Math.random() < 0.25) { shakuhachi(note(pos + 5, 0), t + 0.4, 4 + Math.random() * 3); lastShaku = t; }
      phraseLeft--;
      nextT = t + [0.6, 0.9, 1.2, 1.2, 1.8][Math.floor(Math.random() * 5)];
    }
  }
  function startMusic() { if (!musicTimer) musicTimer = setInterval(() => scheduleMusic(), 400); }
  // anteprima registrabile (solo per i test): musica per «secs» secondi e alcuni effetti in sequenza
  window.__audioRender = async function (secs, effects = []) {
    const off = new OfflineAudioContext(2, 44100 * secs, 44100);
    buildGraph(off); master.gain.value = 1; musicBus.gain.value = pref.music * 1.1; sfxBus.gain.value = 0.8;
    nextT = 0.2; phraseLeft = 0; scheduleMusic(secs - 6);
    for (const [name, at] of effects) { sfxAt = at; SFX[name](1); }
    sfxAt = null;
    const buf = await off.startRendering();
    return [buf.getChannelData(0), buf.getChannelData(1)].map(a => Array.from(a, x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)));
  };

  // ---------- effetti ----------
  let sfxAt = null;
  const T = () => (sfxAt != null ? sfxAt : ctx.currentTime);
  const SFX = {
    move: v => { const t = T(); [0, .14, .3].forEach((d, i) => wood(t + d, v * (0.35 - i * .06), 520 + i * 40)); },
    explore: v => chime(T(), [note(10), note(12), note(14), note(16)], 0.12 * v),
    treasure: v => chime(T(), [note(12), note(14), note(16), note(17), note(19)], 0.16 * v, 0.07),
    ambush: v => { const t = T(); noise(t, 0.25, 0.3 * v, sfxBus, 'bandpass', 3000, 2, 900); clash(t + 0.12, 0.25 * v); },
    raid: v => { const t = T(); noise(t, 1.1, 0.35 * v, sfxBus, 'lowpass', 300, 1, 2600); clash(t + 0.25, 0.22 * v); },
    submit: v => { const t = T(); bell(note(5), t, 0.22 * v, sfxBus); koto(note(7), t + 0.25, 0.2 * v, sfxBus); },
    battle: v => { const t = T(); [0, .22, .44, .58, .72].forEach((d, i) => taiko(t + d, (0.45 + i * 0.05) * v, i % 2 ? 110 : 85)); clash(t + 0.85, 0.3 * v); },
    victory: v => { const t = T() + 0.05; taiko(t, 0.6 * v); chime(t + 0.1, [note(5), note(7), note(10)], 0.16 * v, 0.12); },
    defeat: v => { const t = T() + 0.05; taiko(t, 0.5 * v, 70); koto(note(1, -1), t + 0.2, 0.25 * v, sfxBus); koto(note(0, -1), t + 0.6, 0.22 * v, sfxBus); },
    dice: v => { const t = T(); wood(t, 0.12 * v, 1700 + Math.random() * 500); },
    loot: v => { const t = T(); for (let i = 0; i < 7; i++) osc('sine', 2200 + Math.random() * 1800, t + i * 0.06, 0.14, 0.07 * v, sfxBus, 0.001); chime(t + 0.35, [note(10), note(12), note(14), note(17), note(19), note(22)], 0.15 * v, 0.08); },
    recruit: v => { const t = T(); for (let i = 0; i < 8; i++) taiko(t + i * 0.07, (0.15 + i * 0.03) * v, 120); taiko(t + 0.6, 0.5 * v); },
    castle: v => { const t = T(); [0, .22, .44].forEach(d => wood(t + d, 0.4 * v, 700)); bell(note(0), t + 0.7, 0.2 * v, sfxBus); },
    card: v => { const t = T(); noise(t, 0.18, 0.18 * v, sfxBus, 'bandpass', 2500, 1.2, 6000); },
    equip: v => { const t = T(); noise(t, 0.12, 0.12 * v, sfxBus, 'highpass', 4000); osc('triangle', 1760, t + 0.05, 0.4, 0.06 * v, sfxBus, 0.002); },
    coins: v => { const t = T(); for (let i = 0; i < 5; i++) osc('sine', 2400 + Math.random() * 1600, t + i * 0.05 + Math.random() * 0.02, 0.12, 0.07 * v, sfxBus, 0.001); },
    trade: v => koto(note(7), T(), 0.2 * v, sfxBus),
    endturn: v => { const t = T(); wood(t, 0.45 * v, 1300); wood(t + 0.16, 0.45 * v, 1300); },
    yourturn: v => { const t = T(); bell(note(10), t, 0.16 * v, sfxBus); bell(note(12), t + 0.18, 0.12 * v, sfxBus); },
    shogun: v => { const t = T(); gong(t, 0.6 * v); chime(t + 0.8, [note(5), note(7), note(8), note(10), note(12), note(15)], 0.18 * v, 0.14); },
  };
  function play(name, v = 1) { if (!ctx || pref.muted || pref.sfx <= 0 || !SFX[name]) return; try { SFX[name](v); } catch (e) { console.warn(e); } }

  // riconosce gli eventi dalle righe delle cronache
  function sfxForLog(m) {
    if (m.includes('SHOGUN') || m.includes('diventa Shogun')) return ['shogun'];
    if (m.startsWith('⚔')) return ['battle']; // vittoria/sconfitta/bottino suonano dal pannello della battaglia
    if (m.startsWith('—')) return [];
    if (m.startsWith('⛓')) return ['ambush'];
    if (m.startsWith('☠')) return ['defeat'];
    if (m.startsWith('💰')) return ['coins'];
    if (m.includes(' marcia verso ')) return ['move'];
    if (m.includes(' esplora ')) return [m.includes('tesoro') ? 'treasure' : m.includes('imboscata ninja!') ? 'ambush' : 'explore'];
    if (m.includes(' razzia ')) return ['raid'];
    if (m.includes('ottiene la fedeltà')) return ['submit'];
    if (m.includes(' recluta ')) return ['recruit'];
    if (m.includes('erige un castello')) return ['castle'];
    if (m.includes("entra nell'esercito")) return ['recruit'];
    if (m.includes('si equipaggia')) return ['equip'];
    if (m.includes(' acquista ')) return ['coins'];
    if (m.includes(' gioca «') || m.includes('usa il tesoro')) return ['card'];
    if (m.includes(' scarta ') || m.includes(' congeda ') || m.includes(' toglie ')) return ['card'];
    if (m.startsWith('🤝')) return ['trade'];
    if (m.includes('termina il turno')) return ['endturn'];
    return [];
  }
  let lastT = null, wasMyTurn = false;
  window.audioOnState = function (st, mine) {
    if (!st || !st.log) { lastT = null; return; }
    const fresh = lastT == null ? [] : st.log.filter(l => l.t > lastT);
    if (st.log.length) lastT = st.log[st.log.length - 1].t;
    const myTurnNow = st.phase === 'playing' && mine;
    // le azioni dei rivali suonano più piano delle proprie
    const vol = wasMyTurn || myTurnNow ? 1 : 0.55;
    const names = fresh.flatMap(l => sfxForLog(l.msg));
    [...new Set(names)].slice(0, 3).forEach((n, i) => setTimeout(() => play(n, vol), i * 120));
    if (myTurnNow && !wasMyTurn && lastT != null && !names.includes('shogun')) setTimeout(() => play('yourturn'), 350);
    wasMyTurn = myTurnNow;
  };
  window.sfx = play;

  // ---------- comandi del volume ----------
  function ui() {
    const btn = document.querySelectorAll('.soundBtn');
    const icon = () => (pref.muted ? '🔇' : pref.music > 0 || pref.sfx > 0 ? '🔊' : '🔈');
    for (const b of btn) { b.textContent = icon(); b.title = 'Musica ed effetti sonori'; }
    const pop = document.getElementById('soundPop');
    pop.innerHTML = `<div class="sp-title">音 Suono</div>
      <label><span>Musica</span><input type="range" min="0" max="1" step="0.05" value="${pref.music}" data-k="music"></label>
      <label><span>Effetti</span><input type="range" min="0" max="1" step="0.05" value="${pref.sfx}" data-k="sfx"></label>
      <button class="sp-mute">${pref.muted ? '🔊 Riattiva l\'audio' : '🔇 Silenzia tutto'}</button>`;
    for (const r of pop.querySelectorAll('input')) r.oninput = () => { pref[r.dataset.k] = +r.value; pref.muted = false; savePref(); init(); applyVolumes(); for (const b of btn) b.textContent = icon(); if (r.dataset.k === 'sfx') play('equip'); };
    pop.querySelector('.sp-mute').onclick = e => { e.stopPropagation(); pref.muted = !pref.muted; savePref(); init(); applyVolumes(); ui(); };
  }
  document.addEventListener('DOMContentLoaded', () => {});
  window.addEventListener('load', () => {
    ui();
    const pop = document.getElementById('soundPop');
    for (const b of document.querySelectorAll('.soundBtn')) b.onclick = e => {
      e.stopPropagation(); init();
      const r = b.getBoundingClientRect();
      pop.style.top = (r.bottom + 8) + 'px'; pop.style.left = Math.max(10, Math.min(innerWidth - 250, r.right - 240)) + 'px';
      pop.classList.toggle('hidden');
    };
    pop.addEventListener('click', e => e.stopPropagation());
    addEventListener('click', () => pop.classList.add('hidden'));
  });
})();
