// Fazioni, eroi e carte. Tutti i clan e i personaggi sono di fantasia.

const FACTIONS = {
  kurogane: {
    name: 'Clan Kurogane', motto: 'Il ferro non si piega', color: '#7b8a99', mon: '鉄',
    home: [137.9, 36.3], // Shinano
    desc: 'Maestri forgiatori delle montagne. +1 difesa in ogni battaglia; le carte Equipaggiamento costano 2 koku in meno.',
    hero: { name: 'Tetsuo il Forgiatore', power: 2, slots: 4, desc: 'Può equipaggiare 4 carte invece di 3.' },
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
    desc: 'Mercanti e diplomatici del Kyūshū. +2 koku a ogni turno e pescano 2 carte invece di 1.',
    hero: { name: 'Dama Hanae, Tessitrice di Intrighi', power: 1, handLimit: 7, desc: 'Le carte del mercato costano 1 koku in meno; limite di mano 7.' },
  },
  onikuma: {
    name: 'Clan Onikuma', motto: 'Il nord non dimentica', color: '#27ae60', mon: '熊',
    home: [140.9, 39.8], // Rikuchū
    desc: 'Guerrieri brutali del Tōhoku. Reclutare dà 3 truppe invece di 2; le razzie non costano prestigio; +1 forza in attacco.',
    hero: { name: 'Gorō lo Spezzaossa', power: 4, desc: '+4 forza: il guerriero più temuto del Giappone.' },
  },
};

// Tipi di carta: equip (si equipaggia all'eroe), seguace (truppe), tattica (effetto immediato), tesoro (solo da esplorazione)
const CARDS = {
  katana:     { name: 'Katana forgiata a pieghe', type: 'equip', cost: 3, copies: 3, power: 1, text: '+1 forza all\'eroe.' },
  nodachi:    { name: 'Nodachi del Monte Kurama', type: 'equip', cost: 5, copies: 2, power: 2, text: '+2 forza all\'eroe.' },
  yumi:       { name: 'Yumi lungo di bambù', type: 'equip', cost: 2, copies: 3, power: 1, text: '+1 forza all\'eroe.' },
  teppo:      { name: 'Archibugi teppō', type: 'equip', cost: 6, copies: 2, power: 2, defense: 1, text: '+2 forza, +1 difesa.' },
  oyoroi:     { name: 'Armatura ō-yoroi', type: 'equip', cost: 4, copies: 2, defense: 2, text: '+2 difesa quando l\'eroe viene attaccato.' },
  menpo:      { name: 'Maschera menpō del demone', type: 'equip', cost: 5, copies: 2, power: 1, defense: 1, text: '+1 forza, +1 difesa.' },
  cavallo:    { name: 'Destriero di Kiso', type: 'equip', cost: 4, copies: 2, move: 1, text: '+1 movimento all\'eroe.' },
  sashimono:  { name: 'Stendardo sashimono', type: 'equip', cost: 3, copies: 2, glory: 1, text: '+1 prestigio ogni volta che l\'eroe conquista.' },
  ashigaru:   { name: 'Ashigaru con yari', type: 'seguace', cost: 3, copies: 4, troops: 2, text: 'Aggiungi 2 truppe a una tua armata.' },
  ronin:      { name: 'Rōnin errante', type: 'seguace', cost: 4, copies: 3, troops: 3, text: 'Aggiungi 3 truppe a una tua armata.' },
  sohei:      { name: 'Monaci guerrieri sōhei', type: 'seguace', cost: 4, copies: 2, troops: 2, prestige: 1, text: 'Aggiungi 2 truppe a una tua armata e guadagni 1 prestigio.' },
  marcia:     { name: 'Marcia forzata', type: 'tattica', cost: 3, copies: 3, effect: 'ap', text: '+1 azione in questo turno.' },
  cha:        { name: 'Cerimonia del tè', type: 'tattica', cost: 4, copies: 2, effect: 'prestige2', text: '+2 prestigio.' },
  tributo:    { name: 'Tributo di riso', type: 'tattica', cost: 2, copies: 3, effect: 'koku4', text: '+4 koku.' },
  matrimonio: { name: 'Matrimonio politico', type: 'tattica', cost: 5, copies: 2, effect: 'freeSubmit', text: 'La prossima sottomissione di questo turno è gratuita.' },
  imboscata:  { name: 'Imboscata notturna', type: 'tattica', cost: 3, copies: 3, effect: 'ambush', text: '+3 forza nel tuo prossimo attacco di questo turno.' },
  spia:       { name: 'Spia shinobi', type: 'tattica', cost: 2, copies: 2, effect: 'scout', text: 'Esplora gratis tutti gli esagoni a distanza 2 dalle tue armate (senza eventi).' },
  tradimento: { name: 'Tradimento', type: 'tattica', cost: 4, copies: 2, effect: 'steal', text: 'Ruba 3 koku al daimyo più ricco.' },
  raccolto:   { name: 'Festa del raccolto', type: 'tattica', cost: 2, copies: 2, effect: 'harvest', text: 'I tuoi territori razziati si riprendono; +2 koku.' },
  specchio:   { name: 'Specchio sacro', type: 'tesoro', cost: 0, copies: 0, effect: 'prestige3', text: 'Reliquia: +3 prestigio.' },
  pergamena:  { name: 'Antica pergamena', type: 'tesoro', cost: 0, copies: 0, effect: 'draw2', text: 'Pesca 2 carte.' },
  oro:        { name: 'Oro sepolto', type: 'tesoro', cost: 0, copies: 0, effect: 'koku6', text: '+6 koku.' },
  gunbai:     { name: 'Ventaglio da guerra gunbai', type: 'equip', cost: 0, copies: 0, power: 1, defense: 1, treasure: true, text: 'Tesoro: +1 forza, +1 difesa.' },
};
const TREASURES = ['specchio', 'pergamena', 'oro', 'gunbai'];

module.exports = { FACTIONS, CARDS, TREASURES };
