// Generazione della mappa: contorno stilizzato del Giappone + griglia esagonale.
// Ogni esagono che cade sulla terraferma diventa un territorio di gioco.

// Contorni (lon, lat) semplificati delle isole principali.
const ISLANDS = {
  Kyushu: [[129.6,33.3],[130.2,33.6],[130.9,34.0],[131.0,33.6],[131.7,33.3],[131.9,32.8],[131.6,32.3],[131.4,31.4],[130.7,31.0],[130.2,31.2],[130.3,31.7],[130.1,32.1],[130.6,32.6],[130.2,32.8],[129.8,32.7],[129.6,33.0]],
  Shikoku: [[132.0,33.3],[132.5,33.9],[133.2,34.0],[133.8,34.4],[134.5,34.2],[134.7,33.8],[134.2,33.3],[133.6,33.5],[133.2,33.4],[133.0,32.75],[132.5,32.9],[132.2,33.2]],
  Honshu: [[130.9,34.0],[131.4,34.5],[132.0,35.0],[132.7,35.5],[133.3,35.6],[134.3,35.6],[135.3,35.7],[135.8,35.5],[136.0,35.7],[136.1,36.2],[136.7,36.9],[136.8,37.3],[137.3,37.5],[137.0,36.8],[137.4,36.8],[138.2,37.1],[138.8,37.8],[139.4,38.2],[139.9,39.0],[140.0,39.6],[139.7,40.0],[140.0,40.6],[140.3,41.2],[140.6,40.9],[141.1,41.2],[141.4,41.4],[141.5,40.6],[141.9,39.9],[142.0,39.3],[141.6,38.5],[141.0,38.3],[140.9,37.8],[141.0,37.0],[140.6,36.4],[140.9,35.7],[140.3,35.1],[139.8,35.0],[139.9,35.5],[139.6,35.3],[139.1,35.2],[138.8,34.6],[138.4,34.6],[137.6,34.6],[137.0,34.7],[136.8,34.5],[136.9,34.3],[136.3,34.2],[135.8,33.5],[135.2,33.9],[135.1,34.3],[135.4,34.7],[134.6,34.8],[133.9,34.5],[133.0,34.3],[132.4,34.3],[132.0,33.9],[131.5,34.0]],
  Ezo: [[140.0,41.5],[140.4,41.6],[141.2,41.8],[140.9,42.5],[141.7,42.6],[143.2,41.9],[143.9,42.9],[145.6,43.3],[145.2,44.1],[144.3,44.0],[142.0,45.5],[141.6,45.3],[141.8,44.2],[141.3,43.2],[140.4,43.3],[140.2,42.8],[139.8,42.4],[140.0,41.9]],
  Sado: [[138.2,38.0],[138.5,38.3],[138.55,38.1],[138.3,37.8]],
};

// Province storiche (posizione approssimativa) usate per dare nomi e regioni agli esagoni.
const PROVINCES = [
  ['Satsuma',130.4,31.6,'Kyūshū'],['Ōsumi',130.9,31.5,'Kyūshū'],['Hyūga',131.4,32.2,'Kyūshū'],['Higo',130.8,32.7,'Kyūshū'],
  ['Hizen',130.0,33.2,'Kyūshū'],['Chikugo',130.6,33.3,'Kyūshū'],['Chikuzen',130.5,33.6,'Kyūshū'],['Buzen',131.0,33.6,'Kyūshū'],['Bungo',131.5,33.2,'Kyūshū'],
  ['Iyo',132.8,33.7,'Shikoku'],['Tosa',133.4,33.5,'Shikoku'],['Sanuki',134.0,34.2,'Shikoku'],['Awa',134.4,33.9,'Shikoku'],
  ['Nagato',131.2,34.2,'Chūgoku'],['Suō',131.8,34.1,'Chūgoku'],['Aki',132.5,34.5,'Chūgoku'],['Iwami',132.2,34.8,'Chūgoku'],['Bingo',133.2,34.6,'Chūgoku'],
  ['Izumo',132.8,35.3,'Chūgoku'],['Hōki',133.6,35.4,'Chūgoku'],['Bitchū',133.6,34.8,'Chūgoku'],['Mimasaka',134.0,35.1,'Chūgoku'],['Bizen',134.1,34.7,'Chūgoku'],
  ['Harima',134.7,34.9,'Kinai'],['Inaba',134.2,35.4,'Chūgoku'],['Tajima',134.8,35.5,'Kinai'],['Tango',135.1,35.6,'Kinai'],['Tanba',135.3,35.2,'Kinai'],
  ['Settsu',135.4,34.7,'Kinai'],['Yamashiro',135.76,35.0,'Kinai'],['Yamato',135.8,34.5,'Kinai'],['Kii',135.5,33.9,'Kinai'],['Ōmi',136.1,35.2,'Kinai'],
  ['Iga',136.1,34.8,'Kinai'],['Ise',136.5,34.6,'Tōkai'],['Shima',136.8,34.3,'Tōkai'],['Wakasa',135.8,35.5,'Hokuriku'],['Echizen',136.2,35.9,'Hokuriku'],
  ['Mino',136.8,35.5,'Tōkai'],['Owari',136.9,35.2,'Tōkai'],['Mikawa',137.3,34.9,'Tōkai'],['Hida',137.2,36.1,'Tōsandō'],['Kaga',136.6,36.4,'Hokuriku'],
  ['Noto',136.8,37.0,'Hokuriku'],['Etchū',137.2,36.7,'Hokuriku'],['Echigo',138.8,37.5,'Hokuriku'],['Sado',138.4,38.0,'Hokuriku'],['Shinano',138.1,36.2,'Tōsandō'],
  ['Tōtōmi',137.8,34.8,'Tōkai'],['Suruga',138.4,35.1,'Tōkai'],['Kai',138.6,35.6,'Tōkai'],['Izu',138.9,34.9,'Tōkai'],['Sagami',139.3,35.4,'Kantō'],
  ['Musashi',139.6,35.9,'Kantō'],['Kōzuke',139.0,36.5,'Kantō'],['Shimotsuke',139.8,36.6,'Kantō'],['Hitachi',140.3,36.4,'Kantō'],['Shimōsa',140.1,35.8,'Kantō'],
  ['Kazusa',140.2,35.4,'Kantō'],['Iwaki',140.8,37.0,'Tōhoku'],['Iwashiro',140.1,37.5,'Tōhoku'],['Uzen',140.1,38.4,'Tōhoku'],['Rikuzen',140.9,38.4,'Tōhoku'],
  ['Ugo',140.3,39.6,'Tōhoku'],['Rikuchū',141.2,39.5,'Tōhoku'],['Mutsu',141.0,40.7,'Tōhoku'],['Matsumae',140.1,41.6,'Ezo'],['Oshima',140.5,42.0,'Ezo'],
  ['Ishikari',141.5,43.3,'Ezo'],['Hidaka',142.6,42.5,'Ezo'],['Tokachi',143.2,42.9,'Ezo'],['Kushiro',144.4,43.1,'Ezo'],['Nemuro',145.3,43.5,'Ezo'],
  ['Kitami',143.5,44.0,'Ezo'],['Teshio',142.0,44.7,'Ezo'],['Sorachi',142.0,43.6,'Ezo'],['Iburi',141.0,42.6,'Ezo'],
];

// Zone montuose (centro lon, lat, raggio in gradi) per assegnare il terreno.
const MOUNTAINS = [[137.6,36.1,0.9],[135.8,34.0,0.5],[133.6,33.7,0.4],[131.2,32.6,0.4],[140.5,39.0,0.6],[142.8,43.5,0.6],[139.3,36.9,0.4]];

const R = 25; // raggio dell'esagono in pixel
const LON0 = 129.0, LAT0 = 45.9, KX = 100 * Math.cos(36 * Math.PI / 180), KY = 100;
const project = (lon, lat) => [(lon - LON0) * KX + 40, (LAT0 - lat) * KY + 40];
const unproject = (x, y) => [(x - 40) / KX + LON0, LAT0 - (y - 40) / KY];

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// piccolo hash deterministico per variare il terreno
function hash(a, b) { let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

function buildMap() {
  const islands = Object.fromEntries(Object.entries(ISLANDS).map(([k, pts]) => [k, pts.map(p => project(p[0], p[1]))]));
  const polys = Object.values(islands);
  const isLand = (x, y) => polys.some(p => pointInPoly(x, y, p));
  const W = (146.5 - LON0) * KX + 80, H = (LAT0 - 30.6) * KY + 80;
  const w = Math.sqrt(3) * R;
  const hexes = [];
  const byKey = new Map();
  for (let r = 0; r * 1.5 * R < H; r++) {
    for (let q = -Math.ceil(r / 2) - 1; ; q++) {
      const x = w * (q + r / 2), y = 1.5 * R * r;
      if (x > W) break;
      if (x < -w) continue;
      let hits = isLand(x, y) ? 2 : 0;
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 180 * (60 * k - 30);
        if (isLand(x + 0.6 * R * Math.cos(a), y + 0.6 * R * Math.sin(a))) hits++;
      }
      if (hits < 4) continue;
      const id = hexes.length;
      const h = { id, q, r, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
      hexes.push(h); byKey.set(q + ',' + r, h);
    }
  }
  const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  for (const h of hexes) {
    h.adj = DIRS.map(([dq, dr]) => byKey.get((h.q + dq) + ',' + (h.r + dr))).filter(Boolean).map(n => n.id);
    h.coastal = h.adj.length < 6;
    const [lon, lat] = unproject(h.x, h.y);
    let best = null, bd = Infinity;
    for (const p of PROVINCES) { const d = (p[1] - lon) ** 2 + (p[2] - lat) ** 2; if (d < bd) { bd = d; best = p; } }
    h.province = best[0]; h.region = best[3];
    const mt = MOUNTAINS.some(([mx, my, mr]) => (mx - lon) ** 2 + (my - lat) ** 2 < mr * mr);
    const rnd = hash(h.q + 100, h.r + 100);
    h.terrain = mt ? (rnd < 0.75 ? 'montagna' : 'foresta') : h.coastal ? (rnd < 0.6 ? 'costa' : 'pianura') : rnd < 0.45 ? 'pianura' : rnd < 0.8 ? 'foresta' : 'colline';
    h.value = h.terrain === 'pianura' ? 3 : h.terrain === 'costa' || h.terrain === 'colline' ? 2 : 1;
  }
  // Nomi unici: provincia + numero romano se ci sono più esagoni nella stessa provincia
  const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const count = {};
  for (const h of hexes) { count[h.province] = (count[h.province] || 0) + 1; h.name = h.province + (count[h.province] > 0 ? ' ' + ROMAN[count[h.province] - 1] : ''); }
  for (const h of hexes) if (count[h.province] === 1) h.name = h.province;

  // Stretti: collega le componenti disconnesse con l'esagono più vicino (traversata via mare)
  const straits = [];
  const comp = new Array(hexes.length).fill(-1);
  let nc = 0;
  for (const h of hexes) {
    if (comp[h.id] >= 0) continue;
    const st = [h.id]; comp[h.id] = nc;
    while (st.length) { const c = st.pop(); for (const n of hexes[c].adj) if (comp[n] < 0) { comp[n] = nc; st.push(n); } }
    nc++;
  }
  const sizes = Array.from({ length: nc }, (_, i) => comp.filter(c => c === i).length);
  const main = sizes.indexOf(Math.max(...sizes));
  const joined = new Set([main]);
  while (joined.size < nc) {
    let best = null;
    for (const a of hexes) if (joined.has(comp[a.id])) for (const b of hexes) if (!joined.has(comp[b.id])) {
      const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
      if (!best || d < best.d) best = { a, b, d };
    }
    best.a.adj.push(best.b.id); best.b.adj.push(best.a.id);
    straits.push([best.a.id, best.b.id]);
    joined.add(comp[best.b.id]);
  }
  // Kyoto (Yamashiro) è la capitale imperiale
  const [kx, ky] = project(135.76, 35.0);
  let kyoto = hexes[0];
  for (const h of hexes) if ((h.x - kx) ** 2 + (h.y - ky) ** 2 < (kyoto.x - kx) ** 2 + (kyoto.y - ky) ** 2) kyoto = h;
  kyoto.name = 'Kyōto'; kyoto.capital = true; kyoto.terrain = 'pianura'; kyoto.value = 4;

  const nearest = (lon, lat) => { const [px, py] = project(lon, lat); let b = hexes[0]; for (const h of hexes) if ((h.x - px) ** 2 + (h.y - py) ** 2 < (b.x - px) ** 2 + (b.y - py) ** 2) b = h; return b.id; };
  return { R, width: Math.round(W), height: Math.round(H), hexes, straits, kyoto: kyoto.id, nearest,
    outlines: Object.fromEntries(Object.entries(islands).map(([k, p]) => [k, p.map(([x, y]) => [Math.round(x), Math.round(y)])])) };
}

module.exports = { buildMap };
