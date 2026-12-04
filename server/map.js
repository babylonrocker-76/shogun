// Mappa di gioco: esagoni generati da tools/build_map.py su dati reali di rilievo e batimetria.
// Tutta la mappa è coperta da esagoni: terra giapponese (territori), mare (navigabile) e continente (fuori gioco).
const DATA = require('./mapdata.json');

// Province storiche (posizione approssimativa) usate per dare nomi e regioni agli esagoni di terra.
const PROVINCES = [
  ['Satsuma',130.4,31.6,'Kyūshū'],['Ōsumi',130.9,31.5,'Kyūshū'],['Hyūga',131.4,32.2,'Kyūshū'],['Higo',130.8,32.7,'Kyūshū'],
  ['Hizen',130.0,33.2,'Kyūshū'],['Chikugo',130.6,33.3,'Kyūshū'],['Chikuzen',130.5,33.6,'Kyūshū'],['Buzen',131.0,33.6,'Kyūshū'],['Bungo',131.5,33.2,'Kyūshū'],
  ['Tsushima',129.3,34.4,'Kyūshū'],['Iki',129.7,33.8,'Kyūshū'],['Tanegashima',130.95,30.6,'Kyūshū'],
  ['Iyo',132.8,33.7,'Shikoku'],['Tosa',133.4,33.5,'Shikoku'],['Sanuki',134.0,34.2,'Shikoku'],['Awa',134.4,33.9,'Shikoku'],['Awaji',134.85,34.4,'Kinai'],
  ['Nagato',131.2,34.2,'Chūgoku'],['Suō',131.8,34.1,'Chūgoku'],['Aki',132.5,34.5,'Chūgoku'],['Iwami',132.2,34.8,'Chūgoku'],['Bingo',133.2,34.6,'Chūgoku'],
  ['Izumo',132.8,35.3,'Chūgoku'],['Hōki',133.6,35.4,'Chūgoku'],['Bitchū',133.6,34.8,'Chūgoku'],['Mimasaka',134.0,35.1,'Chūgoku'],['Bizen',134.1,34.7,'Chūgoku'],
  ['Oki',133.2,36.2,'Chūgoku'],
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
  ['Kitami',143.5,44.0,'Ezo'],['Teshio',142.0,44.7,'Ezo'],['Sorachi',142.0,43.6,'Ezo'],['Iburi',141.0,42.6,'Ezo'],['Shiribeshi',140.6,43.0,'Ezo'],
];

const SEAS = [
  ['Mar del Giappone',134.5,39.5],['Mar del Giappone',137.5,41.5],['Mar del Giappone',131.5,37.0],['Oceano Pacifico',143.5,36.0],['Oceano Pacifico',140.5,32.0],
  ['Oceano Pacifico',145.0,40.5],['Mare Interno di Seto',133.0,34.15],['Mar Cinese Orientale',129.0,31.0],['Stretto di Tsushima',129.6,34.0],
  ['Baia di Edo',139.8,35.4],['Stretto di Tsugaru',140.6,41.45],['Mare di Okhotsk',144.5,45.0],['Golfo di Wakasa',135.7,35.75],['Mar di Kumano',136.4,33.6],
  ['Baia di Suruga',138.6,34.85],['Golfo di Ishikari',141.1,43.5],['Baia di Mutsu',140.9,41.0],['Mare di Hyūga',132.0,31.8],['Golfo di Tosa',133.6,33.0],
  ['Canale di Kii',135.0,33.8],['Baia di Ise',136.75,34.8],['Baia di Uchiura',140.6,42.3],['Stretto di Kanmon',130.95,33.95],['Mar d\'Ariake',130.3,33.0],
];

const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const near = (list, lon, lat) => { let best = null, bd = Infinity; for (const p of list) { const d = (p[1] - lon) ** 2 + (p[2] - lat) ** 2; if (d < bd) { bd = d; best = p; } } return best; };

function buildMap() {
  const hexes = DATA.hexes.map((h, id) => ({ id, q: h.q, r: h.r, x: h.x, y: h.y, lon: h.lon, lat: h.lat, elev: h.elev,
    land: h.land && !h.foreign, sea: !h.land, foreign: !!h.foreign }));
  const byKey = new Map(hexes.map(h => [h.q + ',' + h.r, h]));
  for (const h of hexes) h.adj = DIRS.map(([dq, dr]) => byKey.get((h.q + dq) + ',' + (h.r + dr))).filter(Boolean).filter(n => !n.foreign).map(n => n.id);
  for (const h of hexes) {
    if (h.foreign) { h.name = h.lat > 41 ? 'Terre del continente' : 'Regno di Chōsen'; h.terrain = 'continente'; h.value = 0; h.adj = []; continue; }
    if (h.sea) { h.name = near(SEAS, h.lon, h.lat)[0]; h.terrain = h.elev > -200 ? 'acque basse' : 'mare aperto'; h.value = 0; continue; }
    h.coastal = h.adj.some(n => hexes[n].sea);
    const p = near(PROVINCES, h.lon, h.lat);
    h.province = p[0]; h.region = p[3];
    const rnd = hash(h.q + 100, h.r + 100);
    h.terrain = h.elev > 650 ? 'montagna' : h.elev > 280 ? (rnd < 0.55 ? 'foresta' : 'colline') : h.coastal && rnd < 0.55 ? 'costa' : h.elev > 120 && rnd < 0.4 ? 'foresta' : 'pianura';
    h.value = h.terrain === 'pianura' ? 3 : h.terrain === 'costa' || h.terrain === 'colline' ? 2 : 1;
  }
  // Nomi unici per gli esagoni di terra: provincia + numero romano se la provincia ha più esagoni
  const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV'];
  const count = {}, total = {};
  for (const h of hexes) if (h.land) total[h.province] = (total[h.province] || 0) + 1;
  for (const h of hexes) if (h.land) { count[h.province] = (count[h.province] || 0) + 1; h.name = total[h.province] > 1 ? `${h.province} ${ROMAN[count[h.province] - 1] || count[h.province]}` : h.province; }

  const nearest = (lon, lat) => { let b = null; for (const h of hexes) if (h.land && (!b || (h.lon - lon) ** 2 + (h.lat - lat) ** 2 < (b.lon - lon) ** 2 + (b.lat - lat) ** 2)) b = h; return b.id; };
  const kyoto = hexes[nearest(135.76, 35.0)];
  Object.assign(kyoto, { name: 'Kyōto', capital: true, terrain: 'pianura', value: 4 });
  return { R: DATA.R, width: DATA.width, height: DATA.height, image: DATA.image, hexes, kyoto: kyoto.id, nearest };
}

module.exports = { buildMap };
