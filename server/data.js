// Fazioni, eroi e carte. Tutti i clan e i personaggi sono di fantasia.

const FACTIONS = {
  kurogane: {
    name: 'Clan Kurogane', motto: 'Il ferro non si piega', color: '#7b8a99', mon: '鉄',
    home: [137.9, 36.3], // Shinano
    desc: 'Maestri forgiatori delle montagne. +1 difesa in ogni battaglia; +1 ferro e +1 pietra a ogni turno; i castelli costano un quarto in meno; l\'eroe guadagna +1 forza per ogni carta speciale indossata (massimo +3).',
    hero: { name: 'Tetsuo il Forgiatore', power: 2, slots: 6, desc: 'Ha 6 slot per carte speciali invece di 5.' },
  },
  hayabusa: {
    name: 'Clan Hayabusa', motto: 'Più veloci del vento', color: '#c0392b', mon: '隼',
    home: [139.4, 35.9], // Musashi
    desc: 'Cavalieri delle pianure del Kantō. Le armate muovono di 3 esagoni; ogni razzia frutta +2 koku.',
    hero: { name: 'Akane, Freccia del Vento', power: 2, move: 4, desc: 'Muove di 4 esagoni e ignora le imboscate durante l\'esplorazione.' },
  },
  shiranami: {
    name: 'Clan Shiranami', motto: 'Il mare è la nostra strada', color: '#1f6fb2', mon: '波',
    home: [132.6, 34.4], // Aki
    desc: 'Signori dei mari interni. In mare le loro armate muovono a metà costo, possono fermarsi sulle onde e sbarcare all\'attacco; razzie costiere +1 koku.',
    hero: { name: 'Ryūji, Re delle Maree', power: 2, coastBonus: 2, desc: '+2 forza quando combatte su o verso un esagono costiero.' },
  },
  kitsune: {
    name: 'Tempio Kitsune-in', motto: 'La fede apre ogni porta', color: '#e67e22', mon: '狐',
    home: [136.6, 36.4], // Kaga
    desc: 'Monaci guerrieri e abati politici. Sottomettere costa la metà e dà +1 prestigio aggiuntivo.',
    hero: { name: 'Abate Genshin', power: 3, desc: '+3 forza (invece di +2). Immune alle imboscate ninja.' },
  },
  asagiri: {
    name: 'Clan Asagiri', motto: 'Chi controlla il riso controlla gli uomini', color: '#8e44ad', mon: '霧',
    home: [130.5, 33.5], // Chikuzen
    desc: 'Mercanti e diplomatici del Kyūshū. +2 koku a ogni turno; nei round dispari pescano 2 carte invece di 1.',
    hero: { name: 'Dama Hanae, Tessitrice di Intrighi', power: 1, handLimit: 7, desc: 'Vende le merci ai 3/4 del prezzo invece che a metà; limite di mano 7.' },
  },
  onikuma: {
    name: 'Clan Onikuma', motto: 'Il nord non dimentica', color: '#27ae60', mon: '熊',
    home: [140.9, 39.8], // Rikuchū
    desc: 'Guerrieri brutali del Tōhoku. Reclutare dà 2 truppe invece di 1; le razzie non costano prestigio; +1 forza in attacco.',
    hero: { name: 'Gorō lo Spezzaossa', power: 4, desc: '+4 forza: il guerriero più temuto del Giappone.' },
  },
};

// Tipi di carta: equip (si equipaggia all'eroe), seguace (truppe), tattica (effetto immediato), tesoro (solo da esplorazione)
// Tipi di carta:
//   equip   – si equipaggia all'eroe (slot limitati)
//   truppa  – si arruola su una pedina: aggiunge truppe e a volte un effetto speciale
//   tattica – effetto immediato
//   tesoro  – comune (acquistabile), raro o leggendario (solo trovati esplorando, conquistando i ninja o scambiati)
// Campi effetto generici: gKoku, gPrestige, gDraw, gAp, gAmbush (forza extra al prossimo attacco del turno)
// Campi equipaggiamento: power, defense, move, glory (prestigio a ogni conquista dell'eroe)
// "copies" = copie nel mazzo/mercato; 0 = carta che non si può comprare.
const CARDS = {
  // ---- Arsenale (equipaggiamento) ----
  katana:     { name: 'Katana forgiata a pieghe', type: 'equip', kanji: '刀', flavor: 'Cinquanta volte ripiegata, cinquanta volte temprata.', cost: 3, copies: 3, power: 1, text: '' },
  nodachi:    { name: 'Nodachi del Monte Kurama', type: 'equip', kanji: '太刀', flavor: 'Una lama lunga quanto un uomo, benedetta dai tengu del monte.', cost: 5, copies: 2, power: 2, text: '' },
  yumi:       { name: 'Yumi lungo di bambù', type: 'equip', kanji: '弓', flavor: 'La via dell\'arco è la via del guerriero.', cost: 2, copies: 3, power: 1, text: '' },
  teppo:      { name: 'Archibugi teppō', type: 'equip', kanji: '銃', flavor: 'Il tuono dei barbari del sud, ora nelle mani dei daimyo.', cost: 6, copies: 2, power: 2, defense: 1, text: '' },
  oyoroi:     { name: 'Armatura ō-yoroi', type: 'equip', kanji: '鎧', flavor: 'Lacca, seta e ferro: una fortezza che cammina.', cost: 4, copies: 2, defense: 2, text: '' },
  menpo:      { name: 'Maschera menpō del demone', type: 'equip', kanji: '面', flavor: 'Il nemico vede un demone, non un uomo.', cost: 5, copies: 2, power: 1, defense: 1, text: '' },
  cavallo:    { name: 'Destriero di Kiso', type: 'equip', kanji: '馬', flavor: 'Dalle valli di Kiso, i destrieri più veloci del regno.', cost: 4, copies: 2, move: 1, text: '' },
  sashimono:  { name: 'Stendardo sashimono', type: 'equip', kanji: '旗', flavor: 'Lo stendardo sulla schiena dice a tutti chi ha vinto.', cost: 3, copies: 2, glory: 1, text: '' },

  // ---- Truppe ----
  milizia:    { name: 'Milizia contadina', type: 'truppa', unit: 'milizia', kanji: '民', cost: 1, copies: 4, troops: 1, atk: 1, def: 2, strong: ['shinobi'], text: '', flavor: 'Falci e forconi: il riso si difende con ciò che si ha.' },
  fanteria:   { name: 'Fanteria leggera ashigaru', type: 'truppa', unit: 'fanteria', kanji: '槍', cost: 3, copies: 4, troops: 2, atk: 2, def: 3, strong: ['cavleggera', 'samcavallo'], text: '', flavor: 'Una selva di lance sotto i cappelli di ferro.' },
  naginata:   { name: 'Fanteria pesante con naginata', type: 'truppa', unit: 'naginata', kanji: '薙', cost: 5, copies: 3, troops: 3, atk: 4, def: 3, strong: ['cavleggera', 'samcavallo', 'yabusame'], text: '', flavor: 'La lama ricurva falcia cavalli e cavalieri.' },
  arcieri:    { name: 'Arcieri', type: 'truppa', unit: 'arcieri', kanji: '矢', cost: 4, copies: 3, troops: 2, atk: 2, def: 4, strong: ['fanteria', 'naginata', 'samurai'], gAmbush: 2, text: '', flavor: 'Il cielo si oscura prima della carica.' },
  cavleggera: { name: 'Cavalleria leggera', type: 'truppa', unit: 'cavleggera', kanji: '騎', cost: 5, copies: 3, troops: 2, atk: 4, def: 1, strong: ['arcieri', 'milizia'], ready: true, text: '', flavor: 'Arrivano con il vento, ripartono con la polvere.' },
  samurai:    { name: 'Samurai', type: 'truppa', unit: 'samurai', kanji: '侍', cost: 7, copies: 3, troops: 4, atk: 5, def: 5, strong: ['milizia', 'fanteria', 'ronin'], text: '', flavor: 'Servire. Combattere. Morire senza rimpianti.' },
  yabusame:   { name: 'Arcieri a cavallo', type: 'truppa', unit: 'yabusame', kanji: '鏑', cost: 8, copies: 2, troops: 3, atk: 5, def: 2, strong: ['arcieri', 'samurai'], ready: true, gAmbush: 2, text: '', flavor: 'Tre bersagli, tre frecce, un solo galoppo.' },
  samcavallo: { name: 'Samurai a cavallo', type: 'truppa', unit: 'samcavallo', kanji: '武', cost: 10, copies: 2, troops: 5, atk: 7, def: 4, strong: ['arcieri', 'milizia', 'ronin'], ready: true, text: '', flavor: 'Quando la terra trema, i ponti si svuotano.' },
  ronin:      { name: 'Rōnin errante', type: 'truppa', unit: 'ronin', kanji: '浪', cost: 4, copies: 3, troops: 3, atk: 4, def: 2, strong: ['milizia', 'sohei'], text: '', flavor: 'Senza padrone, ma non senza prezzo.' },
  ninja:      { name: 'Ninja', type: 'truppa', unit: 'ninja', kanji: '忍', cost: 4, copies: 2, troops: 1, atk: 2, def: 1, strong: ['arcieri', 'wujen'], scout1: true, text: '', flavor: 'Ciò che non si vede non si può fermare.' },
  shinobi:    { name: 'Shinobi sabotatori', type: 'truppa', unit: 'shinobi', kanji: '影', cost: 5, copies: 2, troops: 1, atk: 2, def: 1, strong: ['arcieri', 'wujen'], sabotage: 2, text: '', flavor: 'Il castello cade da dentro, prima che da fuori.' },
  wujen:      { name: 'Wu jen, il mago', type: 'truppa', unit: 'wujen', kanji: '術', cost: 8, copies: 1, troops: 1, atk: 3, def: 3, strong: ['samurai', 'samcavallo'], gPrestige: 2, gAmbush: 3, text: '', flavor: 'Parla con le volpi e comanda al fulmine.' },
  sohei:      { name: 'Monaci guerrieri sōhei', type: 'truppa', unit: 'sohei', kanji: '僧', cost: 4, copies: 2, troops: 2, atk: 3, def: 3, strong: ['wujen', 'ninja', 'shinobi'], gPrestige: 1, text: '', flavor: 'Pregano all\'alba, combattono al tramonto.' },

  // ---- Tattiche ----
  marcia:     { name: 'Marcia forzata', type: 'tattica', kanji: '進', cost: 3, copies: 3, gAp: 1, text: '', flavor: 'Si marcia di notte e si combatte all\'alba.' },
  cha:        { name: 'Cerimonia del tè', type: 'tattica', kanji: '茶', cost: 4, copies: 2, gPrestige: 2, text: '', flavor: 'Nel silenzio della sala da tè si decidono le guerre.' },
  tributo:    { name: 'Tributo di riso', type: 'tattica', kanji: '米', cost: 2, copies: 3, gKoku: 4, text: '', flavor: 'Il riso è oro: chi lo possiede comanda.' },
  matrimonio: { name: 'Matrimonio politico', type: 'tattica', kanji: '婚', cost: 5, copies: 2, effect: 'freeSubmit', text: 'La prossima sottomissione di questo turno è gratuita.', flavor: 'Un\'alleanza di sangue vale più di mille spade.' },
  imboscata:  { name: 'Imboscata notturna', type: 'tattica', kanji: '伏', cost: 3, copies: 3, gAmbush: 3, text: '', flavor: 'Il bambù nasconde mille lance.' },
  spia:       { name: 'Rete di spie', type: 'tattica', kanji: '密', cost: 2, copies: 2, effect: 'scout', text: 'Esplora gratis gli esagoni a distanza 2 da tutte le tue pedine.', flavor: 'Mercanti, monaci, cortigiane: tutti parlano.' },
  tradimento: { name: 'Tradimento', type: 'tattica', kanji: '裏', cost: 4, copies: 2, effect: 'steal', text: 'Ruba 3 koku al daimyo più ricco.', flavor: 'Il pugnale più pericoloso è quello dell\'amico.' },
  raccolto:   { name: 'Festa del raccolto', type: 'tattica', kanji: '祭', cost: 2, copies: 2, effect: 'harvest', gKoku: 2, text: 'I tuoi territori razziati si riprendono; +2 koku.', flavor: 'Tamburi, sake e lanterne: il popolo dimentica la guerra.' },

  // ---- Tesori comuni (si trovano e si comprano) ----
  incenso:    { name: 'Incenso di sandalo', type: 'tesoro', tier: 1, kanji: '香', cost: 3, copies: 2, gDraw: 2, text: '', flavor: 'Il fumo sale e porta consiglio.' },
  raku:       { name: 'Ciotola raku del maestro', type: 'tesoro', tier: 1, kanji: '器', cost: 4, copies: 2, gKoku: 3, gPrestige: 1, text: '', flavor: 'Imperfetta, e per questo inestimabile.' },
  gunbai:     { name: 'Ventaglio da guerra gunbai', type: 'tesoro', tier: 1, equip: true, kanji: '軍', cost: 4, copies: 1, power: 1, defense: 1, text: '', flavor: 'Con un gesto del ventaglio, l\'esercito avanza.' },
  omamori:    { name: 'Amuleto omamori', type: 'tesoro', tier: 1, equip: true, kanji: '守', cost: 3, copies: 2, defense: 1, text: '', flavor: 'Cucito dalle sacerdotesse del santuario di Ise.' },
  haiku:      { name: 'Rotolo di poesie', type: 'tesoro', tier: 1, kanji: '詩', cost: 4, copies: 2, gPrestige: 2, text: '', flavor: 'Il daimyo che scrive versi è temuto due volte.' },
  perle:      { name: 'Perle delle pescatrici', type: 'tesoro', tier: 1, kanji: '珠', cost: 5, copies: 2, gKoku: 6, text: '', flavor: 'Strappate al mare dalle ama, le donne del mare.' },

  // ---- Tesori rari (solo trovati o scambiati) ----
  specchio:   { name: 'Specchio di bronzo sacro', type: 'tesoro', tier: 2, kanji: '鏡', cost: 0, copies: 0, gPrestige: 3, text: '', flavor: 'Riflette la volontà degli dèi.' },
  pergamena:  { name: 'Pergamena di strategia', type: 'tesoro', tier: 2, kanji: '巻', cost: 0, copies: 0, gDraw: 3, gAp: 1, text: '', flavor: 'Strategie dimenticate di un antico generale.' },
  oro:        { name: 'Oro sepolto', type: 'tesoro', tier: 2, kanji: '金', cost: 0, copies: 0, gKoku: 8, text: '', flavor: 'Sepolto da un daimyo caduto, ritrovato da te.' },
  kabuto:     { name: 'Elmo del drago', type: 'tesoro', tier: 2, equip: true, kanji: '兜', cost: 0, copies: 0, power: 1, defense: 2, text: '', flavor: 'Le corna dorate brillano sopra la mischia.' },
  mappa:      { name: 'Mappa dei passi segreti', type: 'tesoro', tier: 2, equip: true, kanji: '図', cost: 0, copies: 0, move: 2, text: '', flavor: 'Sentieri che nessun esercito conosce.' },
  taiko:      { name: 'Tamburo taiko di guerra', type: 'tesoro', tier: 2, kanji: '鼓', cost: 0, copies: 0, gAmbush: 4, gAp: 1, text: '', flavor: 'Il cuore dell\'esercito batte all\'unisono.' },
  // I due maestri: equipaggiati all'eroe, forgiano capolavori (tier 4) che non si trovano in nessun altro modo
  mspade:     { name: 'Maestro di spade', type: 'tesoro', tier: 2, equip: true, master: 'arma', kanji: '師', cost: 0, copies: 0, power: 1, text: 'Forgia armi capolavoro.', rule: 'Quando lo equipaggi per la prima volta forgia subito un\'arma capolavoro; poi ogni esplorazione dell\'eroe ha 1 probabilità su 3 di fartene trovare un\'altra.', flavor: 'Tre generazioni di lame.' },
  marmaiolo:  { name: 'Maestro armaiolo', type: 'tesoro', tier: 2, equip: true, master: 'armatura', kanji: '匠', cost: 0, copies: 0, defense: 1, text: 'Forgia armature capolavoro.', rule: 'Quando lo equipaggi per la prima volta forgia subito un\'armatura capolavoro; poi ogni esplorazione dell\'eroe ha 1 probabilità su 3 di fartene trovare un\'altra.', flavor: 'Ogni piastra cucita a mano.' },
  sigillo:    { name: 'Sigillo d\'oro del reggente', type: 'tesoro', tier: 2, kanji: '印', cost: 0, copies: 0, gPrestige: 4, text: '', flavor: 'Chi lo imprime parla con la voce della corte.' },

  // ---- Tesori leggendari (solo trovati o scambiati) ----
  serpente:   { name: 'Lama del Serpente a Otto Teste', type: 'tesoro', tier: 3, equip: true, kanji: '剣', cost: 0, copies: 0, power: 4, glory: 1, text: '', flavor: 'Estratta dalla coda di un mostro, forgiata dagli dèi.' },
  drago:      { name: 'Armatura del Drago Nero', type: 'tesoro', tier: 3, equip: true, kanji: '龍', cost: 0, copies: 0, power: 1, defense: 4, text: '', flavor: 'Nessuna freccia ha mai trovato una fessura.' },
  maree:      { name: 'Gioiello delle Maree', type: 'tesoro', tier: 3, kanji: '潮', cost: 0, copies: 0, gAp: 2, gKoku: 3, text: '', flavor: 'Alza il mare, abbassa il mare: il tempo obbedisce.' },
  magatama:   { name: 'Magatama di giada imperiale', type: 'tesoro', tier: 3, kanji: '玉', cost: 0, copies: 0, gPrestige: 6, text: '', flavor: 'Una virgola di giada che pesa quanto un trono.' },
  venti:      { name: 'Rotolo degli Otto Venti', type: 'tesoro', tier: 3, kanji: '風', cost: 0, copies: 0, gAmbush: 6, gDraw: 1, text: '', flavor: 'Chi conosce i venti non perde battaglie.' },
  kirin:      { name: 'Kirin d\'avorio', type: 'tesoro', tier: 3, equip: true, kanji: '麒', cost: 0, copies: 0, move: 2, glory: 1, power: 1, text: '', flavor: 'Appare solo quando un grande signore sta per nascere.' },
  ryujin:     { name: 'Forziere del Re Drago', type: 'tesoro', tier: 3, kanji: '宝', cost: 0, copies: 0, gKoku: 15, text: '', flavor: 'Dal palazzo sotto il mare, oro che non conosce ruggine.' },

  // ---- Capolavori (tier 4): solo dai maestri. Armi dal Maestro di spade, armature dal Maestro armaiolo ----
  amanokawa:  { name: 'Katana del Fiume Celeste', type: 'tesoro', tier: 4, equip: true, forge: 'arma', kanji: '天', cost: 0, copies: 0, power: 3, text: '', flavor: 'Il filo è così sottile che taglia la luce delle stelle.' },
  daisho:     { name: 'Daishō del maestro', type: 'tesoro', tier: 4, equip: true, forge: 'arma', kanji: '双', cost: 0, copies: 0, power: 2, glory: 1, text: '', flavor: 'Lama lunga e lama corta: l\'onore e la vita del samurai.' },
  jumonji:    { name: 'Lancia a croce jūmonji', type: 'tesoro', tier: 4, equip: true, forge: 'arma', kanji: '戟', cost: 0, copies: 0, power: 2, defense: 1, text: '', flavor: 'Aggancia, para e trafigge: tre colpi in uno.' },
  nagamaki:   { name: 'Nagamaki del Tuono', type: 'tesoro', tier: 4, equip: true, forge: 'arma', kanji: '雷', cost: 0, copies: 0, power: 2, move: 1, text: '', flavor: 'Più veloce del lampo che le ha dato il nome.' },
  tachi:      { name: 'Tachi del Cielo d\'Autunno', type: 'tesoro', tier: 4, equip: true, forge: 'arma', kanji: '秋', cost: 0, copies: 0, power: 4, text: '', flavor: 'Forgiata in una sola notte, sotto la luna del raccolto.' },
  gusoku:     { name: 'Armatura tōsei-gusoku', type: 'tesoro', tier: 4, equip: true, forge: 'armatura', kanji: '具', cost: 0, copies: 0, defense: 3, text: '', flavor: 'Piastre d\'acciaio a prova di archibugio.' },
  urushi:     { name: 'Corazza di lacca nera', type: 'tesoro', tier: 4, equip: true, forge: 'armatura', kanji: '漆', cost: 0, copies: 0, defense: 3, power: 1, text: '', flavor: 'Nera come la notte, dura come la roccia.' },
  tsuki:      { name: 'Kabuto della Mezzaluna', type: 'tesoro', tier: 4, equip: true, forge: 'armatura', kanji: '月', cost: 0, copies: 0, defense: 2, glory: 1, text: '', flavor: 'Sul campo tutti cercano con lo sguardo la mezzaluna d\'oro.' },
  kote:       { name: 'Kote d\'acciaio intarsiati', type: 'tesoro', tier: 4, equip: true, forge: 'armatura', kanji: '籠', cost: 0, copies: 0, defense: 1, power: 1, text: '', flavor: 'Braccia protette, mani libere per la spada.' },
  haidate:    { name: 'Schinieri leggeri haidate', type: 'tesoro', tier: 4, equip: true, forge: 'armatura', kanji: '脛', cost: 0, copies: 0, defense: 2, move: 1, text: '', flavor: 'Proteggono le gambe senza rallentare la marcia.' },
};
const TREASURES = {
  1: Object.keys(CARDS).filter(k => CARDS[k].tier === 1),
  2: Object.keys(CARDS).filter(k => CARDS[k].tier === 2),
  3: Object.keys(CARDS).filter(k => CARDS[k].tier === 3),
};
// Estrae un tesoro: 60% comune, 30% raro, 10% leggendario (bonus spinge verso i più rari)
function randomTreasure(bonus = 0) {
  const r = Math.random() + bonus;
  const tier = r > 0.9 ? 3 : r > 0.6 ? 2 : 1;
  const list = TREASURES[tier];
  return list[Math.floor(Math.random() * list.length)];
}

// I maestri forgiano un capolavoro del proprio tipo, preferendo quelli che nessuno possiede ancora
const MASTERWORKS = { arma: Object.keys(CARDS).filter(k => CARDS[k].forge === 'arma'), armatura: Object.keys(CARDS).filter(k => CARDS[k].forge === 'armatura') };
const MASTER_FIND = 1 / 3; // probabilità di trovare un capolavoro a ogni esplorazione dell'eroe, per ogni maestro equipaggiato
function randomMasterwork(kind, taken = []) {
  const all = MASTERWORKS[kind], free = all.filter(k => !taken.includes(k));
  const list = free.length ? free : all;
  return list[Math.floor(Math.random() * list.length)];
}

// ---- Tipi di truppa: forze e debolezze ----
// «strong» elenca i tipi contro cui una carta ha il vantaggio; le debolezze si ricavano al contrario.
const UNIT_CARD = {};
for (const [id, c] of Object.entries(CARDS)) if (c.unit) UNIT_CARD[c.unit] = id;
for (const c of Object.values(CARDS)) if (c.unit) c.weak = Object.values(CARDS).filter(o => o.unit && (o.strong || []).includes(c.unit)).map(o => o.unit);
const CAVALRY = ['cavleggera', 'yabusame', 'samcavallo'];
const UNIT_SHORT = { milizia: 'Milizia', fanteria: 'Ashigaru', naginata: 'Naginata', arcieri: 'Arcieri', cavleggera: 'Cav. leggera', samurai: 'Samurai', yabusame: 'Arcieri a cavallo', samcavallo: 'Samurai a cavallo', ronin: 'Rōnin', ninja: 'Ninja', shinobi: 'Shinobi', wujen: 'Wu jen', sohei: 'Sōhei' };
const MATCHUP_BONUS = 1;   // +1 a ogni carta forte contro un tipo nemico, −1 a ogni carta debole
// Guarnigioni: forza per ogni truppa secondo il tipo (le mura e il terreno si aggiungono a parte)
const GARRISON = {
  milizia: { rate: 1 }, fanteria: { rate: 1.5 }, arcieri: { rate: 1.5 }, naginata: { rate: 1.5 }, ronin: { rate: 1.5 },
  sohei: { rate: 2 }, samurai: { rate: 2 }, ninja: { rate: 1.5 },
};
// ---- Risorse ----
// koku (riso e denaro) più quattro materiali raccolti dai territori a ogni turno, secondo il terreno
const RESOURCES = { legna: ['木', 'Legname'], pietra: ['岩', 'Pietra'], ferro: ['鉄', 'Ferro'], oro: ['金', 'Oro'] };
const TERRAIN_YIELD = {
  pianura: { koku: 1 },               // risaie: un koku in più
  foresta: { legna: 2 },
  colline: { pietra: 2, ferro: 1 },   // cave
  montagna: { ferro: 2, oro: 1 },     // miniere
  costa: { oro: 1, legna: 1 },        // commerci e cantieri navali
};
const CAPITAL_YIELD = { oro: 2 };    // Kyōto: tributi della corte
// mercato delle merci: prezzo base in koku; comprare alza il prezzo, vendere lo abbassa, poi a ogni round torna verso la base
const GOODS_BASE = { legna: 2, pietra: 3, ferro: 4, oro: 6 };
const START_RES = { legna: 2, pietra: 0, ferro: 1, oro: 0 };
const CASTLE_BUILD = { koku: 20, pietra: 15, legna: 12, oro: 6 }; // costo fisso e alto: alla portata solo di un clan ben avviato
// reclutare nel castello: 1 truppa (2 Onikuma) in una nuova armata o in quella presente
const RECRUIT_COST = { koku: 2, ferro: 1 };
// Caserma del castello: costo di una carta truppa di ogni tipo (1 truppa di guarnigione costa la metà, arrotondata per eccesso) e prerequisiti
const UNIT_COST = {
  milizia:    { cost: { koku: 1, legna: 1 } },
  fanteria:   { cost: { koku: 2, legna: 1, ferro: 1 } },
  arcieri:    { cost: { koku: 2, legna: 2 } },
  naginata:   { cost: { koku: 3, legna: 1, ferro: 2 } },
  cavleggera: { cost: { koku: 3, ferro: 1, oro: 1 }, req: { pianura: 1 } },
  ronin:      { cost: { koku: 3, oro: 1 } },
  samurai:    { cost: { koku: 4, ferro: 2, oro: 1 }, req: { prestige: 8 } },
  yabusame:   { cost: { koku: 4, legna: 2, ferro: 1, oro: 1 }, req: { pianura: 1, prestige: 8 } },
  samcavallo: { cost: { koku: 5, ferro: 2, oro: 2 }, req: { pianura: 1, prestige: 15 } },
};
const CASTLE_GARRISON = ['milizia', 'fanteria', 'arcieri', 'naginata', 'samurai'];
const CASTLE_CARDS = ['milizia', 'fanteria', 'naginata', 'arcieri', 'cavleggera', 'samurai', 'yabusame', 'samcavallo', 'ronin'];
const GARRISON_MAX = 10;
const GARRISON_BY_TERRAIN = {
  pianura: ['milizia', 'fanteria', 'fanteria'], costa: ['milizia', 'ronin', 'arcieri'], colline: ['fanteria', 'arcieri', 'samurai'],
  foresta: ['arcieri', 'ronin', 'sohei'], montagna: ['sohei', 'arcieri', 'samurai'],
};
const TERRAIN_DEF = { montagna: 2, foresta: 1, colline: 1 };
const CASTLE = { walls: 3, shelter: 0.5 }; // +3 mura, +50% alla forza delle truppe al riparo

module.exports = { FACTIONS, CARDS, TREASURES, randomTreasure, MASTERWORKS, MASTER_FIND, randomMasterwork, UNIT_SHORT, UNIT_CARD, CAVALRY, MATCHUP_BONUS, GARRISON, GARRISON_BY_TERRAIN, TERRAIN_DEF, CASTLE, CASTLE_GARRISON, CASTLE_CARDS, GARRISON_MAX, RESOURCES, TERRAIN_YIELD, CAPITAL_YIELD, START_RES, CASTLE_BUILD, RECRUIT_COST, UNIT_COST, GOODS_BASE };
