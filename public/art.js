/* Illustrazioni delle truppe in stile stampa giapponese (ukiyo-e semplificato):
   cielo a fasce, sole rosso o luna, montagne velate, figure a inchiostro con accenti vermigli e oro. */
(function () {
  const K = '#1d1a16', RED = '#b3140c', GOLD = '#c9a13b', STEEL = '#d5dde2', WHITE = '#f6eedb';

  // ---------- sfondi ----------
  function sky(id, top, bottom) {
    return `<defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
      <rect width="100" height="80" fill="url(#sky-${id})"/>`;
  }
  const mist = (y, x, w, c = GOLD, o = .45) => `<rect x="${x}" y="${y}" width="${w}" height="4.2" rx="2.1" fill="${c}" opacity="${o}"/>`;
  const hills = (c, o) => `<path d="M0 60 L14 50 L24 55 L40 40 L52 50 L60 46 L72 52 L86 44 L100 52 V80 H0Z" fill="${c}" opacity="${o}"/>`;
  const fuji = (c) => `<path d="M30 62 L52 30 Q56 27 60 30 L84 62Z" fill="${c}" opacity=".55"/><path d="M47 37 L52 30 Q56 27 60 30 L65 37 L61 35 L58 38 L55 35 L52 38 Z" fill="#fff" opacity=".85"/>`;
  const ground = (c = '#5d4b33', o = .35) => `<path d="M0 74 Q25 70 50 73 T100 72 V80 H0Z" fill="${c}" opacity="${o}"/>`;
  const sun = (x = 76, y = 20, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${RED}" opacity=".9"/>`;
  const moon = (x = 74, y = 18) => `<circle cx="${x}" cy="${y}" r="10" fill="#f3e6b5"/><circle cx="${x + 5}" cy="${y - 3}" r="9" fill="#1c2340" opacity=".35"/>`;
  const grass = () => [8, 20, 33, 61, 78, 91].map(x => `<path d="M${x} 76 q1 -5 3 -7 M${x + 2} 76 q0 -4 -2 -6" stroke="${K}" stroke-width=".6" fill="none" opacity=".5"/>`).join('');
  const BG = {
    day: id => sky(id, '#f4e3bd', '#efd4a6') + sun() + hills('#7f9aa3', .45) + mist(28, 4, 40) + mist(46, 56, 40) + ground() + grass(),
    dawn: id => sky(id, '#f6c79a', '#f2e2c2') + sun(70, 26, 13) + fuji('#6f8794') + mist(22, 50, 44) + mist(52, 0, 46) + ground(),
    battle: id => sky(id, '#e7a36b', '#f1d7a8') + sun(22, 18, 10) + hills('#7a4a36', .35) + mist(34, 48, 48, '#fff', .35) + ground('#4a2f1c', .45) + grass(),
    plain: id => sky(id, '#e9e0c4', '#d9caa0') + hills('#6c8a70', .35) + sun(80, 16, 9) + mist(30, 10, 50) + ground('#5d6b33', .35) + grass(),
    night: id => sky(id, '#141a33', '#2e3657') + moon() + `<path d="M0 62 L10 62 L10 54 L6 54 L14 48 L22 54 L18 54 L18 62 L34 62 L34 58 L28 58 L38 50 L48 58 L42 58 L42 62 L100 62 V80 H0Z" fill="#0b0e1c" opacity=".8"/>` + mist(30, 40, 50, '#c6cbe0', .18),
    castle: id => sky(id, '#1a1f3a', '#3a3358') + moon(22, 18) + `<g fill="#0b0e1c" opacity=".85"><rect x="58" y="44" width="30" height="18"/><path d="M54 46 L73 36 L92 46Z"/><rect x="63" y="30" width="20" height="8"/><path d="M60 32 L73 24 L86 32Z"/><path d="M66 24 L73 18 L80 24Z"/><path d="M50 62 L96 62 L100 80 L46 80Z"/></g>` + mist(52, 0, 50, '#c6cbe0', .15),
    mystic: id => sky(id, '#2a1f4a', '#6a4a7a') + `<circle cx="50" cy="30" r="22" fill="#f2e6ff" opacity=".12"/>` +
      `<path d="M8 30 q10 -8 20 0 t20 0 M52 18 q10 -8 20 0 t20 0 M30 52 q10 -6 20 0 t20 0" stroke="#e9dcff" stroke-width="1.4" fill="none" opacity=".45"/>` + hills('#1a1030', .6) + mist(40, 58, 36, '#e9dcff', .25),
  };

  // ---------- elementi della figura (posizione: centro x, base y=74) ----------
  const head = (x, y = 36) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${K}"/>`;
  const legs = x => `<path d="M${x - 7} 74 L${x - 4} 56 L${x + 4} 56 L${x + 7} 74 L${x + 2} 74 L${x} 64 L${x - 2} 74Z" fill="${K}"/>`;
  const torso = (x, c = K) => `<path d="M${x - 5} 56 L${x - 6} 42 Q${x} 39 ${x + 6} 42 L${x + 5} 56Z" fill="${c}"/>`;
  const skirt = (x, lace = RED) => `<path d="M${x - 7} 54 L${x + 7} 54 L${x + 8} 61 L${x - 8} 61Z" fill="${K}"/><path d="M${x - 7} 56.5 H${x + 7} M${x - 7.5} 59 H${x + 7.5}" stroke="${lace}" stroke-width=".7"/>`;
  const sode = (x, lace = RED) => `<path d="M${x - 6} 42 L${x - 11.5} 44 L${x - 10.5} 51.5 L${x - 5.5} 49.5Z M${x + 6} 42 L${x + 11.5} 44 L${x + 10.5} 51.5 L${x + 5.5} 49.5Z" fill="${K}"/><path d="M${x - 11} 46.5 L${x - 5.8} 45 M${x - 10.8} 49 L${x - 5.6} 47.5 M${x + 11} 46.5 L${x + 5.8} 45 M${x + 10.8} 49 L${x + 5.6} 47.5" stroke="${lace}" stroke-width=".7"/>`;
  const arm = (x1, y1, x2, y2, w = 2.4, c = K) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const jingasa = x => `<path d="M${x - 8.5} 35.5 L${x} 29.5 L${x + 8.5} 35.5 Q${x} 34 ${x - 8.5} 35.5Z" fill="${K}"/><circle cx="${x}" cy="32.6" r="1" fill="${GOLD}"/>`;
  const kabuto = (x, crest = GOLD) => `<path d="M${x - 4.6} 35.5 Q${x} 28 ${x + 4.6} 35.5Z" fill="${K}"/><path d="M${x - 4.6} 35 L${x - 7.5} 37.5 L${x - 4} 37.5Z M${x + 4.6} 35 L${x + 7.5} 37.5 L${x + 4} 37.5Z" fill="${K}"/>
    <path d="M${x - .8} 31 Q${x - 6} 25 ${x - 4} 20 M${x + .8} 31 Q${x + 6} 25 ${x + 4} 20" stroke="${crest}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="31.5" r="1.1" fill="${crest}"/>`;
  const hachimaki = x => `<path d="M${x - 3.5} 35 H${x + 3.5}" stroke="${WHITE}" stroke-width="1.2"/><path d="M${x - 3.5} 35 l-3 1.5 M${x - 3.5} 35 l-2.5 -1" stroke="${WHITE}" stroke-width=".8"/>`;
  const amigasa = x => `<path d="M${x - 11} 36 Q${x} 26 ${x + 11} 36 Q${x} 33.5 ${x - 11} 36Z" fill="#8a6a3a"/><path d="M${x - 8} 33.5 Q${x} 30 ${x + 8} 33.5" stroke="${K}" stroke-width=".5" fill="none"/>`;
  const hood = (x, eye = '#f3e6b5') => `<circle cx="${x}" cy="36" r="3.8" fill="${K}"/><rect x="${x - 2.6}" y="35" width="5.2" height="1.3" rx=".6" fill="${eye}"/><path d="M${x + 3} 34 l4 -1.5 l-1 2.5" fill="${K}"/>`;
  const cowl = x => `<circle cx="${x}" cy="36" r="3.4" fill="${K}"/><path d="M${x - 4.4} 39 Q${x - 5} 31 ${x} 31 Q${x + 5} 31 ${x + 4.4} 39 L${x + 2.6} 39 Q${x + 2.5} 34 ${x} 34 Q${x - 2.5} 34 ${x - 2.6} 39Z" fill="${WHITE}"/>`;
  const banner = (x, c = RED, mon = WHITE) => `<path d="M${x - 2} 46 L${x - 2} 12" stroke="${K}" stroke-width="1"/><path d="M${x - 2} 13 L${x - 13} 13 L${x - 13} 31 L${x - 2} 31Z" fill="${c}" stroke="${K}" stroke-width=".6"/><circle cx="${x - 7.5}" cy="22" r="3" fill="none" stroke="${mon}" stroke-width="1.1"/>`;
  const yari = (x, top = 12) => `<path d="M${x + 9} 76 L${x + 10.5} ${top}" stroke="#5a3d22" stroke-width="1.1"/><path d="M${x + 10.5} ${top - 7} L${x + 11.8} ${top} L${x + 9.4} ${top}Z" fill="${STEEL}" stroke="${K}" stroke-width=".4"/>`;
  const naginata = x => `<path d="M${x + 10} 76 L${x + 12} 22" stroke="#5a3d22" stroke-width="1.2"/><path d="M${x + 12} 23 Q${x + 18} 15 ${x + 14} 6 Q${x + 14.5} 15 ${x + 10.8} 22Z" fill="${STEEL}" stroke="${K}" stroke-width=".5"/><rect x="${x + 10.3}" y="21.5" width="3" height="1.6" fill="${GOLD}"/>`;
  const yumi = (x, dx = 9) => `<path d="M${x + dx} 12 Q${x + dx + 9} 34 ${x + dx} 72" stroke="${K}" stroke-width="1.5" fill="none"/><path d="M${x + dx} 12 L${x + dx} 72" stroke="${K}" stroke-width=".35"/>`;
  const katana = (x1, y1, x2, y2, bend = 3) => `<path d="M${x1} ${y1} Q${(x1 + x2) / 2 + bend} ${(y1 + y2) / 2 + bend} ${x2} ${y2}" stroke="${STEEL}" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M${x1} ${y1} l${(x1 - x2) * .18} ${(y1 - y2) * .18}" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>`;
  const quiver = x => `<path d="M${x - 5} 42 L${x - 10} 54" stroke="#6b3d1d" stroke-width="2.6" stroke-linecap="round"/><path d="M${x - 5} 42 l1 -4 M${x - 6} 43 l-0.5 -4.5 M${x - 7} 44 l-1.6 -4" stroke="${WHITE}" stroke-width=".7"/>`;

  // ---------- figure complete ----------
  const F = {
    militia: x => legs(x) + torso(x, '#3b3026') + arm(x - 5, 44, x + 8, 50) + head(x) + hachimaki(x) + `<path d="M${x + 8} 76 L${x + 10} 30" stroke="#5a3d22" stroke-width="1.1"/><path d="M${x + 10} 30 l-2 -6 M${x + 10} 30 l0 -7 M${x + 10} 30 l2 -6" stroke="${K}" stroke-width=".7"/>`,
    ashigaru: x => banner(x, '#2b4a7a') + legs(x) + torso(x) + skirt(x, GOLD) + yari(x) + arm(x - 5, 44, x + 9.5, 48) + arm(x + 5, 44, x + 9.6, 56) + head(x) + jingasa(x),
    naginata: x => legs(x) + skirt(x) + torso(x) + sode(x) + naginata(x) + arm(x - 5, 44, x + 11, 40) + arm(x + 5, 45, x + 10.6, 56) + head(x) + kabuto(x, '#c0c6ca'),
    archer: x => legs(x) + torso(x) + skirt(x) + quiver(x) + yumi(x) + arm(x + 4, 44, x + 11.5, 44) + arm(x - 4, 44, x + 4, 43, 2) + `<path d="M${x - 2} 43 L${x + 24} 43" stroke="${K}" stroke-width=".6"/><path d="M${x + 24} 43 l-2 -1 l0 2Z" fill="${K}"/>` + head(x) + jingasa(x),
    samurai: x => banner(x) + legs(x) + skirt(x) + torso(x) + sode(x) + katana(x + 6, 46, x + 18, 24, -3) + arm(x - 5, 44, x + 6.5, 46) + arm(x + 5, 44, x + 6.5, 47) + head(x) + kabuto(x),
    ronin: x => legs(x) + torso(x, '#4a4038') + `<path d="M${x - 6} 42 L${x - 10} 58 L${x - 4} 56Z M${x + 6} 42 L${x + 10} 58 L${x + 4} 56Z" fill="#4a4038"/>` + katana(x - 4, 52, x - 18, 64, 2) + `<path d="M${x - 3} 53 L${x + 12} 56" stroke="${K}" stroke-width="1.4"/>` + head(x) + amigasa(x),
    ninja: x => `<path d="M${x - 7} 74 L${x - 2} 58 L${x + 3} 58 L${x + 9} 72 L${x + 5} 74 L${x + 1} 64 L${x - 3} 74Z" fill="${K}"/>` + torso(x) + arm(x - 5, 44, x - 12, 52) + arm(x + 5, 44, x + 11, 38) + katana(x + 11, 38, x + 24, 30, -1) + head(x) + hood(x) +
      `<path d="M${x - 17} 52 l2 -2 l1 2.5 l2.5 -1 l-2 2 l2 2 l-2.5 -0.5 l-0.5 2.5 l-1 -2.5 l-2.5 1 l2 -2Z" fill="${STEEL}" stroke="${K}" stroke-width=".3"/>`,
    shinobi: x => `<path d="M${x - 6} 74 L${x - 3} 58 L${x + 3} 58 L${x + 6} 74 L${x + 2} 74 L${x} 65 L${x - 2} 74Z" fill="${K}"/>` + torso(x) + arm(x - 5, 44, x - 11, 48) + arm(x + 5, 44, x + 11, 46) +
      `<path d="M${x - 11} 48 q-4 -4 -1 -8" stroke="${STEEL}" stroke-width="1.4" fill="none"/><path d="M${x - 11} 48 l-1 6" stroke="#5a3d22" stroke-width="1.2"/>` +
      `<path d="M${x - 11.5} 54 Q${x} 66 ${x + 11} 46" stroke="${K}" stroke-width=".6" stroke-dasharray="1 .8" fill="none"/><circle cx="${x + 11.5}" cy="46" r="1.3" fill="${K}"/>` + head(x) + hood(x, '#ffb3a0'),
    sohei: x => `<path d="M${x - 9} 74 L${x - 5} 44 L${x + 5} 44 L${x + 9} 74Z" fill="${WHITE}" stroke="${K}" stroke-width=".6"/><path d="M${x - 5} 44 L${x + 4} 58" stroke="${K}" stroke-width="2"/>` + naginata(x) + arm(x - 5, 46, x + 11, 42, 2.6, WHITE) + head(x) + cowl(x),
    wujen: x => `<path d="M${x - 11} 74 Q${x - 8} 56 ${x - 5} 42 L${x + 5} 42 Q${x + 8} 56 ${x + 11} 74Z" fill="#3a2a5a"/><path d="M${x - 5} 44 L${x - 15} 58 L${x - 9} 60Z M${x + 5} 44 L${x + 15} 54 L${x + 10} 58Z" fill="#3a2a5a"/>
      <path d="M${x - 11} 74 Q${x - 8} 56 ${x - 5} 42 L${x + 5} 42 Q${x + 8} 56 ${x + 11} 74" stroke="${GOLD}" stroke-width=".6" fill="none"/>` +
      `<path d="M${x + 13} 76 L${x + 15} 16" stroke="#5a3d22" stroke-width="1.1"/><circle cx="${x + 15}" cy="14" r="3" fill="none" stroke="${GOLD}" stroke-width=".8"/><circle cx="${x + 12.5}" cy="17" r="1.1" fill="none" stroke="${GOLD}" stroke-width=".5"/><circle cx="${x + 17.5}" cy="17" r="1.1" fill="none" stroke="${GOLD}" stroke-width=".5"/>` +
      `<path d="M${x + 15} 20 l-1 6 h2.2 z M${x + 15.8} 20 l1.6 5.5 h1.4z" fill="${WHITE}" stroke="${RED}" stroke-width=".3"/>` + head(x) + `<path d="M${x - 3} 34 L${x + 1} 22 L${x + 3.2} 34Z" fill="${K}"/><path d="M${x - 2} 38 Q${x} 44 ${x + 2} 38" stroke="${WHITE}" stroke-width=".8" fill="none"/>` +
      [[x - 19, 40], [x - 14, 26], [x + 22, 36]].map(([fx, fy]) => `<path d="M${fx} ${fy} q-3 4 0 6 q3 -2 0 -6 q-1 -3 1.5 -5 q-3 1 -1.5 5" fill="#9fe6ff" opacity=".85"/><circle cx="${fx}" cy="${fy + 3}" r="4.5" fill="#9fe6ff" opacity=".18"/>`).join(''),
  };

  // cavallo (rivolto a destra) e cavaliere
  const horse = (dx = 0, c = K) => `<g transform="translate(${dx} 0)">
    <path d="M25 54 C17 56 15 65 18 72" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M24 56 C24 50 32 48 42 49 L58 49 C61 43 66 35 71 31 L74 28.5 L76 32.5 L82.5 38 C84.5 41 82 43.5 79 42.5 L73 41 C70 46 67 52 65 58 C64 63 60 66 54 66 L34 66 C27 66 23 62 24 56Z" fill="${c}"/>
    <path d="M60 64 L63.5 72 L62 80 M55.5 65 L54.5 73 L57 80 M31 64 L27.5 72 L30 80 M37 65 L38.5 73 L36 80" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M58 49 C62 43 66 36 71 31.5" stroke="${RED}" stroke-width="1" fill="none" opacity=".9"/>
    <path d="M40 50 L54 50 L53 58 L41 58Z" fill="${RED}" opacity=".85"/><path d="M41 58 L53 58" stroke="${GOLD}" stroke-width=".8"/>
    <path d="M73 41 L80 42 M66 40 L72 37" stroke="${GOLD}" stroke-width=".6"/></g>`;
  const rider = (x, y, kind) => {
    const hy = y - 19.5, t = `translate(0 ${hy - 36})`;
    const helm = kind === 'samurai' ? kabuto(x, GOLD) : kind === 'light' ? jingasa(x) : kabuto(x, '#c0c6ca');
    return `<path d="M${x - 1} ${y} L${x - 3} ${y + 9} L${x - 1} ${y + 13}" stroke="${K}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
      `<path d="M${x - 5} ${y} L${x - 6} ${y - 13} Q${x} ${y - 16} ${x + 6} ${y - 13} L${x + 5} ${y}Z" fill="${K}"/>` +
      (kind !== 'light' ? `<path d="M${x - 6} ${y - 13} L${x - 11} ${y - 11} L${x - 10} ${y - 4.5} L${x - 5.5} ${y - 6.5}Z" fill="${K}"/><path d="M${x - 10.5} ${y - 8.5} L${x - 5.8} ${y - 10}" stroke="${RED}" stroke-width=".7"/>` : '') +
      head(x, hy) + `<g transform="${t}">${helm}</g>`;
  };

  // ---------- composizioni per unità ----------
  const back = (svg, dx, s = .78, o = .38) => `<g transform="translate(${dx} ${74 * (1 - s)}) scale(${s})" opacity="${o}">${svg}</g>`;
  const UNITS = {
    milizia: ['plain', () => back(F.militia(70), 6) + back(F.militia(30), -2, .7, .3) + F.militia(46)],
    fanteria: ['day', () => back(F.ashigaru(72), 8) + back(F.ashigaru(26), 0, .74, .32) + F.ashigaru(46)],
    naginata: ['battle', () => back(F.naginata(74), 6) + F.naginata(44)],
    arcieri: ['dawn', () => back(F.archer(68), 8) + back(F.archer(22), 2, .72, .32) + F.archer(40)],
    cavleggera: ['plain', () => horse(-4) + rider(44, 48, 'light') + `<path d="M48 26 L49 12" stroke="#5a3d22" stroke-width="1"/><path d="M49 6 L50.3 12 L47.8 12Z" fill="${STEEL}"/>` + `<path d="M84 70 q4 -2 8 0 M86 74 q5 -2 10 0" stroke="${K}" stroke-width=".5" fill="none" opacity=".5"/>`],
    samurai: ['battle', () => back(F.samurai(74), 6) + F.samurai(44)],
    yabusame: ['dawn', () => horse(-4) + rider(44, 48, 'archer') + `<path d="M50 8 Q60 28 50 50" stroke="${K}" stroke-width="1.3" fill="none"/><path d="M50 8 L50 50" stroke="${K}" stroke-width=".3"/><path d="M42 28 L64 26" stroke="${K}" stroke-width=".6"/><path d="M64 26 l-2 -1.2 l.2 2.2Z" fill="${K}"/>` + `<circle cx="90" cy="30" r="5" fill="${WHITE}" stroke="${K}" stroke-width=".6"/><circle cx="90" cy="30" r="2.6" fill="none" stroke="${RED}" stroke-width="1.2"/>`],
    samcavallo: ['battle', () => horse(-4) + rider(44, 48, 'samurai') + `<path d="M40 30 L40 6" stroke="${K}" stroke-width="1"/><path d="M40 7 L29 7 L29 22 L40 22Z" fill="${RED}" stroke="${K}" stroke-width=".5"/><circle cx="34.5" cy="14.5" r="2.6" fill="none" stroke="${WHITE}" stroke-width="1"/>` + katana(48, 30, 62, 14, -2)],
    ronin: ['dawn', () => F.ronin(42) + `<path d="M70 76 q2 -10 8 -14 q-4 8 -3 14" fill="${K}" opacity=".5"/><path d="M74 76 q4 -14 12 -18 q-6 10 -6 18" fill="${K}" opacity=".35"/>`],
    ninja: ['night', () => back(F.ninja(76), 8, .7, .45) + F.ninja(40)],
    shinobi: ['castle', () => F.shinobi(36) + back(F.shinobi(70), 10, .6, .5)],
    wujen: ['mystic', () => F.wujen(46)],
    sohei: ['day', () => back(F.sohei(72), 6) + F.sohei(44)],
  };
  let n = 0;
  window.unitArt = function (unit) {
    const u = UNITS[unit]; if (!u) return '';
    const id = 'u' + (n++);
    return `<svg class="unit-art" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${BG[u[0]](id)}${u[1]()}
      <rect x="1" y="1" width="98" height="78" fill="none" stroke="${K}" stroke-width="1.2" opacity=".6"/></svg>`;
  };
})();
