// Partita guidata: una sequenza di passi che spiega le meccaniche evidenziando l'interfaccia.
// Ogni passo è informativo (pulsante «Avanti») oppure attende che il giocatore compia un'azione (done).
(() => {
  const myHero = () => S.pawns.find(p => p.o === myIdx() && p.hero);
  const fogCount = () => S.territories.filter((t, i) => t.fog && MAP.hexes[i].land).length;
  const handCards = type => [...document.querySelectorAll('#hand .card[data-cid], #actions .card[data-cid]')].filter(d => type(CARDS[d.dataset.cid]));
  const fogNear = hex => MAP.hexes[hex].adj.filter(n => MAP.hexes[n].land && S.territories[n].fog);
  const mineNear = hex => MAP.hexes[hex].adj.some(n => S.territories[n].o === myIdx());

  const STEPS = [
    { k: '道', title: 'Benvenuto, daimyo',
      text: () => `Guidi il <b>${FACTIONS[me().faction].name}</b>, i cavalieri del Kantō. Il Giappone è diviso tra sei clan e la nazione ninja nascosta tra i monti.<br><br>
        Per diventare <b>Shōgun</b> devi tenere <b>Kyōto 京</b> e avere almeno <b>${S.shogunPrestige} prestigio</b> all'inizio di un tuo turno.<br><br>
        Questa guida ti accompagna nel primo turno. Per tre round i clan rivali dell'IA resteranno tranquilli.` },
    { k: '地', title: 'La mappa', target: '#zoomCtl',
      text: `Usa la <b>rotella</b> per lo zoom e <b>trascina</b> per spostare la mappa. Con <b>⌂</b> torni alla vista intera.<br><br>
        Gli esagoni con l'alone colorato sono i domini dei clan. Quelli coperti di <b>nuvole</b> sono ancora inesplorati. <b>忍</b> indica un villaggio ninja.` },
    { k: '石', title: 'Il tuo clan', target: ['#meCard', '#topbar'],
      text: `Qui vedi i <b>koku</b> (riso e denaro), il <b>prestigio</b> verso lo Shōgunato e le <b>lanterne</b>: ogni turno hai <b>3 azioni</b>. Sotto ci sono i materiali: <b>木 legname</b>, <b>岩 pietra</b>, <b>鉄 ferro</b> e <b>金 oro</b>, con quanto ne raccogli a ogni turno.<br><br>
        Muovere, esplorare, razziare, sottomettere e conquistare costano 1 azione; spostarsi dentro le proprie terre no, consuma solo movimento. Giocare carte, produrre nel castello e comprare merci no.` },
    { k: '札', title: 'Le tue carte', target: ['#cardBar', '#handBox'], onEnter: () => { document.body.classList.remove('tray-closed'); setTab('market'); },
      text: `In alto c'è ciò che l'eroe porta con sé:<br>
        <b>兵 Esercito</b>: fino a 8 truppe al suo seguito.<br>
        <b>装 Speciali</b>: 5 slot per armi, armature e tesori da indossare.<br><br>
        Nella barra a destra c'è la tua <b>手 Mano</b>: truppe e armi da schierare e le <b>策 Azioni</b> rosse da giocare una volta.<br><br>
        All'inizio di ogni turno peschi una carta; altre si trovano esplorando o si forgiano nel castello. Passa il mouse su una carta per vederla in grande: un clic apre il menu, un <b>doppio clic</b> la gioca, la arruola o la equipaggia subito.` },
    { k: '兵', title: 'Arruola una truppa', task: true,
      target: () => handCards(c => c.type === 'truppa'),
      onEnter: b => { b.army = me().army.length },
      done: b => me().army.length > b.army,
      text: `Clicca la carta truppa <b>Fanteria leggera</b> nella mano a destra e scegli <b>«Arruola nell'esercito»</b>.<br><br>
        Le sue truppe si aggiungono all'eroe. Se l'eroe perde truppe in battaglia, le carte più deboli dell'esercito cadono.` },
    { k: '装', title: 'Equipaggia l\'eroe', task: true,
      target: () => handCards(c => c.type === 'equip' || c.equip),
      onEnter: b => { b.eq = me().equip.length },
      done: b => me().equip.length > b.eq,
      text: `Ora clicca la <b>katana 刀</b> e scegli <b>«Equipaggia all'eroe»</b>: occupa uno slot speciale e rende l'eroe più forte in battaglia.<br><br>
        Puoi sempre toglierla e rimetterla in mano.` },
    { k: '英', title: 'Seleziona il tuo eroe', task: true,
      onEnter: () => { const h = myHero(); if (h) centerOn(h.hex, 1.5); },
      mapTarget: () => { const h = myHero(); return h ? { pawn: h.id } : {}; },
      done: () => selPawn && selPawn === myHero()?.id,
      text: () => `Clicca sulla mappa la pedina dorata del tuo eroe, <b>${FACTIONS[me().faction].hero.name}</b>, che pulsa al centro del tuo dominio.<br><br>
        Una pedina selezionata si comanda dal pannello a destra.` },
    { k: '進', title: 'Marcia', task: true,
      mapTarget: () => {
        const h = myHero(); if (!h || !selPawn) return { pawn: h?.id };
        const reach = S.reach?.[h.id] || [];
        const good = reach.filter(r => fogNear(r).length);
        return { hexes: good.length ? good : reach };
      },
      done: () => myHero()?.moved || myHero()?.marched || (myHero()?.mp ?? 9) < (myHero()?.mpMax ?? 0),
      text: () => selPawn ? `Gli esagoni <b>tratteggiati in giallo</b> sono raggiungibili. Quelli che pulsano confinano con le nuvole.<br><br>
        Fai <b>clic destro</b> su uno di questi per marciare subito: il movimento del turno si può dividere in più spostamenti, e quelli nelle tue terre (bordo verde) sono gratis. In alternativa cliccalo con il sinistro e premi <b>進 Muovi</b> nel pannello a destra.`
        : `Prima riseleziona l'eroe cliccando la sua pedina.` },
    { k: '探', title: 'Esplora l\'ignoto', task: true,
      onEnter: b => { b.fog = fogCount(); },
      mapTarget: () => { const h = myHero(); return h ? { hexes: fogNear(h.hex) } : {}; },
      done: b => fogCount() < b.fog,
      text: () => {
        const h = myHero();
        if (h && !fogNear(h.hex).length) return `Non ci sono nuvole accanto all'eroe. Potrai esplorare nel prossimo turno: per ora salta questo passo.`;
        return `Fai <b>clic destro</b> su un esagono coperto di nuvole accanto all'eroe per esplorarlo, oppure selezionalo e premi <b>探 Esplora</b>.<br><br>
          Potresti trovare koku, carte o <b>tesori</b>, oppure cadere in un'imboscata ninja. Chi mappa una terra per primo guadagna +1 prestigio.`;
      } },
    { k: '従', title: 'Sottometti un territorio', task: true,
      onEnter: b => { b.t = me().territories; },
      mapTarget: () => {
        const h = myHero();
        const ok = Object.entries(S.submitCosts || {}).filter(([i, c]) => c <= me().koku && (mineNear(+i) || (h && (h.hex === +i || MAP.hexes[+i].adj.includes(h.hex))))).map(([i]) => +i);
        return { hexes: ok };
      },
      done: b => me().territories > b.t,
      text: `I territori <b>indipendenti</b> si possono comprare senza combattere. Clicca un esagono che pulsa, accanto alle tue terre o all'eroe, e premi <b>従 Sottometti</b>.<br><br>
        Costa koku (rendita × 2 + guarnigione) e dà +1 prestigio.` },
    { k: '市', title: 'Le merci', task: true, target: '#goods',
      onEnter: b => { setTab('goods'); b.k = me().koku; b.r = JSON.stringify(me().res); },
      done: b => me().koku !== b.k && JSON.stringify(me().res) !== b.r,
      text: `Nella scheda <b>市 Merci</b> a destra c'è il mercato dei materiali: legname, pietra, ferro e oro si comprano e si vendono in koku, senza spendere azioni. I prezzi salgono quando si compra e scendono quando si vende.<br><br>
        Prova a comprare o vendere un materiale. Servono per castelli, reclutamento e caserma. Poi torna alla scheda <b>手 Mano</b>.` },
    { k: '策', title: 'Le carte azione', task: true, target: () => handCards(c => c.type === 'tattica' || (c.type === 'tesoro' && !c.equip)),
      onEnter: b => { setTab('market'); b.n = handCards(c => c.type === 'tattica' || (c.type === 'tesoro' && !c.equip)).length; },
      done: b => handCards(c => c.type === 'tattica' || (c.type === 'tesoro' && !c.equip)).length < b.n,
      text: `Tattiche e tesori da usare sono le carte <b>策 Azioni</b> in fondo alla mano. Il <b>Tributo di riso 米</b> ti dà subito 4 koku.<br><br>
        Cliccalo e scegli <b>«Gioca»</b>. Ricorda: a fine turno puoi tenere al massimo 5 carte in mano.` },
    { k: '終', title: 'Fine del turno', task: true, target: '#btnEnd',
      done: () => !myTurn(),
      text: `Quando hai finito, premi <b>Fine turno</b>. I clan rivali giocheranno uno dopo l'altro: vedrai le loro mosse sulla mappa e nelle Cronache.` },
    { k: '巡', title: 'Un nuovo turno', wait: () => myTurn(),
      waitText: 'I clan rivali stanno giocando il loro turno…',
      text: `Tocca di nuovo a te. All'inizio del turno hai incassato <b>1 koku per territorio</b> (+1 per castello e per ogni pianura) e i materiali dei tuoi territori: le foreste danno legname, le colline pietra e ferro, le montagne ferro e oro, le coste oro e legname. Hai anche pescato una carta.<br><br>
        Ogni 6 territori guadagni anche +1 prestigio a turno.` },
    { k: '戦', title: 'Conquista e razzia', target: '#selBox', onEnter: () => setTab('sel'),
      text: `Con l'eroe accanto a un territorio puoi:<br>
        <b>戦 Conquista</b>: la tua forza (attacco 攻 delle carte truppa, eroe, armi e un dado) sfida la guarnigione e le armate che lo difendono, al meglio di 3 assalti (di 5 se c'è un castello). Ogni carta forte ▲ contro un tipo di truppa nemico dà +1, ogni carta debole ▼ toglie 1. Un castello dà +3 e +50% ai difensori, colline e foreste +1, montagne +2. Vincere dà almeno 2 prestigio. Attento all'eroe: se resta senza truppe e senza un tuo territorio vicino dove fuggire, può essere catturato (si libera con un riscatto in koku) o ucciso.<br>
        <b>焼 Razzia</b>: koku subito, ma −1 prestigio e il territorio resta devastato.<br><br>
        Clicca un esagono: il pannello a destra mostra quali azioni sono possibili. Con l'eroe selezionato, il <b>clic destro</b> su un territorio nemico adiacente attacca subito (Maiusc + clic destro apre tutte le azioni).` },
    { k: '城', title: 'Armate e castelli', target: '#selBox', onEnter: () => setTab('sel'),
      text: `Su un tuo territorio con castello 🏯 puoi <b>募 reclutare</b> una truppa per 2 koku e 1 ferro (nuova armata, massimo 4 pedine). Nella <b>営 caserma del castello</b> addestri truppe di guarnigione del tipo che preferisci (ashigaru, arcieri, samurai…) o forgi la carta truppa corrispondente, che va in mano: ognuna costa koku e materiali, e cavalleria e samurai richiedono pianure o prestigio. La produzione del castello non costa azioni, ma ogni castello produce una sola truppa per turno.<br><br>
        Su un tuo territorio senza castello puoi <b>城 costruirne</b> uno: serve un clan già sviluppato, perché il primo costa 10 koku, 8 pietra, 6 legname e 3 oro, e ogni castello in più costa il 50% in più del precedente. Il castello rende 1 koku in più, arriva con 2 ashigaru di guarnigione, dà +3 di mura e +50% ai difensori, e +1 prestigio.` },
    { k: '交', title: 'Scambi e diplomazia', target: '#playersBox', onEnter: () => document.body.classList.remove('rivals-closed'),
      text: `Qui vedi i daimyo rivali, con prestigio, koku e territori.<br><br>
        Con il pulsante <b>交</b> proponi uno scambio di carte e koku. È l'unico modo per ottenere i tesori leggendari di un altro clan. L'IA accetta solo se ci guadagna.` },
    { k: '記', title: 'Le cronache', target: '#tabs',
      text: `Nella scheda <b>記 Cronache</b> trovi tutto ciò che succede: battaglie, esplorazioni e scambi. Nelle partite con altri giocatori c'è anche la chat.` },
    { k: '将', title: 'La via dello Shōgun',
      onEnter: () => centerOn(MAP.kyoto, 1.2), mapTarget: () => ({ hexes: [MAP.kyoto] }),
      text: () => `Questa è <b>Kyōto 京</b>, difesa da un castello e da una guarnigione forte. Il prestigio si guadagna esplorando per primi, sottomettendo, conquistando e con alcuni tesori. Tenere Kyōto vale +1 prestigio a turno.<br><br>
        Con Kyōto e <b>${S.shogunPrestige} prestigio</b> all'inizio del tuo turno diventi Shōgun. Se dopo ${S.maxRounds} round nessuno ci riesce, vince il daimyo più prestigioso.<br><br>
        Dal quarto round i clan dell'IA fanno sul serio. Buona fortuna!`,
      last: true },
  ];

  const box = $('#tutor');
  let st = null; // { code, i, base }
  const key = () => 'shogun-tut-' + S.code;
  const save = () => localStorage.setItem(key(), JSON.stringify({ i: st.i, base: st.base }));
  const enter = i => {
    st.i = i; st.base = {};
    const s = STEPS[i];
    if (s && s.onEnter && (!s.wait || s.wait())) s.onEnter(st.base);
    st.entered = !s?.wait || s.wait();
    save();
  };
  const next = () => { if (st.i >= STEPS.length - 1) { st.i = STEPS.length; save(); clear(); box.classList.add('hidden'); return; } enter(st.i + 1); tutorUpdate(); };

  function clear() {
    for (const e of document.querySelectorAll('.tut-hl')) e.classList.remove('tut-hl');
    for (const e of document.querySelectorAll('.tut-hex')) e.classList.remove('tut-hex');
  }
  const val = v => (typeof v === 'function' ? v(st.base) : v);

  window.tutorUpdate = function () {
    if (!S || !S.tutorial || S.phase !== 'playing') { box.classList.add('hidden'); clear(); return; }
    if (!st || st.code !== S.code) {
      const old = JSON.parse(localStorage.getItem('shogun-tut-' + S.code) || 'null');
      st = { code: S.code, i: 0, base: {} };
      if (old) { st.i = old.i; st.base = old.base || {}; st.entered = true; } else enter(0);
    }
    clear();
    if (st.i >= STEPS.length) { box.classList.add('hidden'); return; }
    let s = STEPS[st.i];
    // passo in attesa del proprio turno
    if (s.wait && !s.wait()) return draw(s, true);
    if (s.wait && !st.entered) { if (s.onEnter) s.onEnter(st.base); st.entered = true; save(); }
    // passo completato dal giocatore: avanza da solo
    if (s.done && s.done(st.base)) { enter(st.i + 1); s = STEPS[st.i]; if (!s) { box.classList.add('hidden'); return; } if (s.wait && !s.wait()) return draw(s, true); }
    draw(s, false);
  };

  function draw(s, waiting) {
    const n = st.i + 1, tot = STEPS.length;
    box.innerHTML = `<div class="tu-head"><span class="tu-k">${s.k}</span><div><small>Partita guidata · ${n}/${tot}</small><h3>${s.title}</h3></div></div>
      <div class="tu-body">${waiting ? `<i>${s.waitText}</i>` : val(s.text)}</div>
      <div class="tu-bar"><div style="width:${(st.i / (tot - 1)) * 100}%"></div></div>
      <div class="tu-btns">
        <button class="tu-skip">Chiudi la guida</button>
        ${waiting ? '' : s.task ? '<button class="tu-next ghost">Salta questo passo</button>' : `<button class="tu-next primary">${s.last ? 'Inizia a governare' : 'Avanti'}</button>`}
      </div>`;
    box.classList.remove('hidden');
    box.querySelector('.tu-skip').onclick = e => { e.stopPropagation(); st.i = STEPS.length; save(); clear(); box.classList.add('hidden'); };
    const nb = box.querySelector('.tu-next');
    if (nb) nb.onclick = e => { e.stopPropagation(); next(); };
    if (waiting) return;
    // evidenziazioni
    const t = val(s.target);
    const list = !t ? [] : typeof t === 'string' ? [...document.querySelectorAll(t)] : Array.isArray(t) ? t.flatMap(x => (typeof x === 'string' ? [...document.querySelectorAll(x)] : [x])) : [t];
    for (const e of list) e.classList.add('tut-hl');
    if (s.mapTarget) {
      const m = s.mapTarget(st.base) || {};
      if (m.pawn != null) document.querySelector(`#pawnLayer .pawn[data-id="${m.pawn}"]`)?.classList.add('tut-hl');
      for (const h of m.hexes || []) hexEls[h]?.poly.classList.add('tut-hex');
    }
  }
})();
