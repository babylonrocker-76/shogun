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
  // ---------- ritratti degli eroi (formato verticale 100×140) ----------
  const rays = (cx, cy, c, o) => { let r = ''; for (let i = 0; i < 24; i += 2) { const a1 = (i * 15 - 3.5) * Math.PI / 180, a2 = (i * 15 + 3.5) * Math.PI / 180;
    r += `M${cx} ${cy} L${(cx + 120 * Math.cos(a1)).toFixed(1)} ${(cy + 120 * Math.sin(a1)).toFixed(1)} L${(cx + 120 * Math.cos(a2)).toFixed(1)} ${(cy + 120 * Math.sin(a2)).toFixed(1)}Z`; }
    return `<path d="${r}" fill="${c}" opacity="${o}"/>`; };
  const cloud = (x, y, w, c = GOLD, o = .55) => `<g fill="${c}" opacity="${o}"><rect x="${x}" y="${y}" width="${w}" height="5" rx="2.5"/><circle cx="${x + w * .3}" cy="${y}" r="3.6"/><circle cx="${x + w * .55}" cy="${y - 1}" r="4.6"/><circle cx="${x + w * .78}" cy="${y + .5}" r="3"/></g>`;
  const nobori = (x, c, mon, flip) => `<path d="M${x} 140 L${x} 14" stroke="${K}" stroke-width="1.2"/><circle cx="${x}" cy="13" r="1.3" fill="${GOLD}"/>
    <path d="M${x} 17 H${flip ? x - 12 : x + 12}" stroke="${K}" stroke-width="1"/>
    <path d="M${x} 17 L${flip ? x - 12 : x + 12} 17 L${flip ? x - 12 : x + 12} 66 L${x} 66Z" fill="${c}" stroke="${K}" stroke-width=".6"/>
    <path d="M${x} 21 L${flip ? x - 12 : x + 12} 21" stroke="${GOLD}" stroke-width=".7"/>
    <text x="${flip ? x - 6 : x + 6}" y="45" font-size="9" fill="#fff" text-anchor="middle" font-family="Yuji Syuku, serif" writing-mode="tb">${mon}</text>`;
  const big = (svg, s = 1.85, x = 50, y = 132) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-50 -74)">${svg}</g>`;
  const waves = (y, c1, c2) => [0, 1, 2].map(k => { const yy = y + k * 7; let d = `M-5 ${yy + 8}`; for (let x = -5; x < 105; x += 14) d += ` Q${x + 4} ${yy - 4} ${x + 9} ${yy + 2} Q${x + 7} ${yy + 6} ${x + 14} ${yy + 8}`;
    return `<path d="${d} L105 150 L-5 150Z" fill="${k % 2 ? c2 : c1}" stroke="${WHITE}" stroke-width=".7"/>`; }).join('');
  const flame = (fx, fy, s = 1) => `<g transform="translate(${fx} ${fy}) scale(${s})"><circle r="6" fill="#9fe6ff" opacity=".2"/><path d="M0 4 q-4 -3 -1 -8 q1 3 2 2 q0 -4 3 -6 q-1 5 1 7 q2 3 -1 5Z" fill="#c8f3ff" opacity=".9"/></g>`;
  const HERO_FIG = {
    // Tetsuo il Forgiatore: samurai d'acciaio con il martello da forgia e scintille
    kurogane: x => legs(x) + skirt(x, GOLD) + torso(x, '#2c3138') + sode(x, GOLD) +
      `<path d="M${x + 7} 60 L${x + 15} 22" stroke="#5a3d22" stroke-width="1.6" stroke-linecap="round"/><path d="M${x + 9.5} 18 L${x + 20.5} 21 L${x + 19} 27 L${x + 8} 24Z" fill="#59636e" stroke="${K}" stroke-width=".6"/><path d="M${x + 10} 19.5 L${x + 20} 22.3" stroke="${STEEL}" stroke-width=".5"/>` +
      arm(x - 5, 44, x + 9, 50) + arm(x + 5, 44, x + 10, 45) + head(x) + kabuto(x, STEEL) +
      [[x + 22, 30], [x + 25, 26], [x + 19, 33], [x + 27, 31], [x + 23, 22]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r=".7" fill="#ffd76a"/>`).join(''),
    // Ryūji, Re delle Maree: katana levata al cielo
    shiranami: x => legs(x) + skirt(x, '#9fd3ff') + torso(x) + sode(x, '#9fd3ff') + katana(x + 5, 42, x + 14, 14, 2) + arm(x - 5, 44, x - 11, 52) + arm(x + 5, 43, x + 5.5, 41) + head(x) + kabuto(x, GOLD) +
      `<path d="M${x - 6} 42 Q${x - 16} 52 ${x - 14} 70 L${x - 9} 66 Q${x - 11} 54 ${x - 5} 46Z" fill="#14324f"/>`,
    // Abate Genshin: monaco guerriero tra i fuochi delle volpi
    kitsune: x => F.sohei(x) + flame(x - 16, 34) + flame(x - 20, 50, .8) + flame(x + 22, 30, .9) + flame(x + 18, 56, .7),
    // Dama Hanae: dama di corte con ventaglio e kanzashi
    asagiri: x => `<path d="M${x - 11} 74 Q${x - 8} 58 ${x - 6} 44 Q${x} 40.5 ${x + 6} 44 Q${x + 8} 58 ${x + 11} 74Z" fill="#3a1d4a"/>
      <path d="M${x - 11} 74 Q${x - 8} 58 ${x - 6} 44" stroke="${GOLD}" stroke-width=".6" fill="none"/><path d="M${x + 11} 74 Q${x + 8} 58 ${x + 6} 44" stroke="${GOLD}" stroke-width=".6" fill="none"/>
      <path d="M${x - 6} 44 L${x - 15} 50 L${x - 14} 66 L${x - 7} 60Z" fill="#4b2560" stroke="${GOLD}" stroke-width=".4"/>
      <path d="M${x + 6} 44 L${x + 13} 41 L${x + 15} 52 L${x + 7} 54Z" fill="#4b2560" stroke="${GOLD}" stroke-width=".4"/>
      <rect x="${x - 6.5}" y="51" width="13" height="4.5" fill="${GOLD}"/><path d="M${x - 6.5} 53.2 H${x + 6.5}" stroke="${RED}" stroke-width=".8"/>
      <path d="M${x - 3} 42 L${x} 47 L${x + 3} 42" stroke="${WHITE}" stroke-width=".8" fill="none"/>
      <path d="M${x + 13} 41 L${x + 4} 27 A16 16 0 0 1 ${x + 22} 30Z" fill="${WHITE}" stroke="${K}" stroke-width=".5"/>
      <circle cx="${x + 12}" cy="32" r="2.6" fill="${RED}"/>
      <path d="M${x + 13} 41 L${x + 7} 28.3 M${x + 13} 41 L${x + 11} 27.2 M${x + 13} 41 L${x + 15.5} 27.4 M${x + 13} 41 L${x + 19.5} 28.6" stroke="${K}" stroke-width=".25"/>` +
      head(x) + `<circle cx="${x}" cy="31" r="3.4" fill="${K}"/><path d="M${x - 3.6} 33 Q${x - 6} 37 ${x - 4} 40 M${x + 3.6} 33 Q${x + 6} 37 ${x + 4} 40" stroke="${K}" stroke-width="1.4" fill="none"/>
      <path d="M${x - 6} 30 L${x + 6} 28" stroke="${GOLD}" stroke-width=".7"/><circle cx="${x - 6}" cy="30" r=".9" fill="${RED}"/><circle cx="${x + 6}" cy="28" r=".9" fill="${RED}"/>
      <path d="M${x + 5} 28.5 l2 3 M${x + 5.6} 28.4 l1 3.6" stroke="${GOLD}" stroke-width=".4"/>`,
    // Gorō lo Spezzaossa: colosso con maschera da oni, pelliccia d'orso e kanabō
    onikuma: x => `<path d="M${x - 9} 74 L${x - 5} 55 L${x + 5} 55 L${x + 9} 74 L${x + 3} 74 L${x} 64 L${x - 3} 74Z" fill="${K}"/>
      <path d="M${x - 9} 42 L${x - 13} 60 L${x - 9} 58 L${x - 10} 64 L${x - 5} 58 L${x + 5} 58 L${x + 10} 64 L${x + 9} 58 L${x + 13} 60 L${x + 9} 42 Q${x} 38 ${x - 9} 42Z" fill="#3a2414"/>
      <path d="M${x - 7} 56 L${x - 8} 42 Q${x} 39 ${x + 8} 42 L${x + 7} 56Z" fill="${K}"/>` + skirt(x, GOLD) +
      `<path d="M${x + 9} 46 L${x + 19} 14" stroke="#2a1a10" stroke-width="3.6" stroke-linecap="round"/>` +
      [[x + 17.6, 18], [x + 16.5, 22], [x + 15.4, 26], [x + 18.6, 16]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r=".7" fill="${GOLD}"/>`).join('') +
      arm(x - 7, 44, x - 13, 54, 3.2) + arm(x + 7, 44, x + 10, 46, 3.2) +
      `<circle cx="${x}" cy="35.5" r="4.2" fill="#a8261c" stroke="${K}" stroke-width=".6"/><path d="M${x - 3} 32 Q${x - 7} 28 ${x - 6} 24 M${x + 3} 32 Q${x + 7} 28 ${x + 6} 24" stroke="${GOLD}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path d="M${x - 2.4} 34.6 l1.6 -.6 M${x + 2.4} 34.6 l-1.6 -.6" stroke="#ffd76a" stroke-width=".8"/><path d="M${x - 2} 37.6 Q${x} 39 ${x + 2} 37.6" stroke="${WHITE}" stroke-width=".7" fill="none"/>`,
  };
  const HERO_SCENE = {
    kurogane: ['#3a4250', '#a7b1bb', '#e9e2d0', s => s + `<path d="M0 104 L16 86 L28 96 L44 74 L60 92 L72 82 L100 100 V140 H0Z" fill="#2b313a" opacity=".55"/>`],
    hayabusa: ['#f2a46b', '#f6dcb0', '#ffe9c7', s => s + `<path d="M0 112 Q30 104 60 110 T100 106 V140 H0Z" fill="#6b4a2a" opacity=".35"/>`],
    shiranami: ['#0f2c4d', '#3d7fb0', '#d8ecf7', s => s],
    kitsune: ['#2a1630', '#8a4a3a', '#ffd9a8', s => s + `<g fill="${RED}" opacity=".75"><rect x="18" y="78" width="64" height="4"/><rect x="14" y="74" width="72" height="3.5" rx="1.5"/><rect x="26" y="82" width="4" height="40"/><rect x="70" y="82" width="4" height="40"/><rect x="22" y="88" width="56" height="2.6"/></g>`],
    asagiri: ['#1d1236', '#6a4a8a', '#f3e6ff', s => s + `<circle cx="72" cy="34" r="9" fill="#f6ecd0" opacity=".9"/>`],
    onikuma: ['#2a0f0c', '#7a2a18', '#ffcf8a', s => s + `<path d="M0 108 L20 92 L34 100 L52 84 L70 98 L86 90 L100 102 V140 H0Z" fill="#1b0b08" opacity=".6"/>`],
  };
  window.heroArt = function (faction, color, mon) {
    const sc = HERO_SCENE[faction], fig = HERO_FIG[faction];
    if (!sc) return '';
    const id = 'h' + (n++);
    let body = `<defs><linearGradient id="hs-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sc[0]}"/><stop offset=".75" stop-color="${sc[1]}"/></linearGradient>
      <radialGradient id="hg-${id}"><stop offset="0" stop-color="${sc[2]}" stop-opacity=".95"/><stop offset=".55" stop-color="${sc[2]}" stop-opacity=".35"/><stop offset="1" stop-color="${sc[2]}" stop-opacity="0"/></radialGradient></defs>
      <rect width="100" height="140" fill="url(#hs-${id})"/>` + rays(50, 62, GOLD, .16) +
      `<circle cx="50" cy="62" r="44" fill="url(#hg-${id})"/><circle cx="50" cy="60" r="27" fill="${RED}" opacity=".88"/><circle cx="50" cy="60" r="29.5" fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".8"/>`;
    body = sc[3](body) + cloud(4, 30, 30) + cloud(64, 46, 32) + cloud(8, 96, 26, GOLD, .4);
    body += nobori(9, color, mon, false) + nobori(91, color, mon, true);
    if (faction === 'hayabusa') body += big(horse(-4) + rider(44, 48, 'archer') + `<path d="M50 8 Q60 28 50 50" stroke="${K}" stroke-width="1.3" fill="none"/><path d="M50 8 L50 50" stroke="${K}" stroke-width=".3"/><path d="M42 28 L66 26" stroke="${K}" stroke-width=".6"/><path d="M66 26 l-2 -1.2 l.2 2.2Z" fill="${K}"/>`, 1.4, 54, 126);
    else body += big(fig(50));
    if (faction === 'shiranami') body += waves(118, '#1b5d8f', '#14456b');
    else body += `<path d="M0 132 Q50 126 100 132 V140 H0Z" fill="${K}" opacity=".55"/>`;
    return `<svg class="hero-art" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  };

  let n = 0;
  window.unitArt = function (unit) {
    const u = UNITS[unit]; if (!u) return '';
    const id = 'u' + (n++);
    return `<svg class="unit-art" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${BG[u[0]](id)}${u[1]()}
      <rect x="1" y="1" width="98" height="78" fill="none" stroke="${K}" stroke-width="1.2" opacity=".6"/></svg>`;
  };
})();
