# Shōgun · L'ascesa dei Daimyo — Proposta di game design (v0.1)

Gioco da tavolo digitale originale, da 1 a 4 giocatori, ognuno nel proprio browser.
Ambientazione: Giappone del periodo Sengoku. Clan, eroi e carte sono di fantasia.

## Obiettivo
Diventare **Shōgun**: all'inizio del tuo turno devi controllare **Kyōto** e avere almeno **30 prestigio**.
Se nessuno ci riesce entro 25 round, vince il daimyo con più prestigio.

## Mappa
- Mappa realistica del Giappone generata da dati reali di rilievo e fondali marini (montagne, pianure, fosse oceaniche).
- **Tutta la mappa è coperta da esagoni** (circa 1.700): ~235 di terra giapponese (i territori), ~1.300 di mare, e il continente (Corea, Siberia) fuori dal gioco.
- Ogni territorio ha il nome di una provincia storica, una regione, un terreno ricavato dalla quota reale (pianura, costa, colline, foresta, montagna) e un valore in koku (1–3).
- Kyōto (京) è la capitale: 6 samurai di guarnigione, castello, valore 4. Non si può sottomettere, solo conquistare.
- **Mare**: tutti possono attraversarlo (1 movimento per esagono) ma solo gli Shiranami possono fermarsi in mare, muovendo a metà costo e attaccando le coste dalle navi. Le battaglie navali sono un'idea per il futuro.
- Nebbia di guerra: le terre inesplorate sono coperte da nuvole dorate; mare e continente sono sempre visibili.
- Zoomando compaiono i nomi delle province.

## Risorse
- **Koku** (riso/denaro): a ogni turno +1 per territorio, +1 per castello, +1 per pianura, −1 per territorio devastato.
- **Materiali**: legname 木, pietra 岩, ferro 鉄, oro 金, raccolti a ogni turno dai territori secondo il terreno (i devastati non producono):

| Terreno | Raccolto |
|---|---|
| Pianura | +1 koku (risaie) |
| Foresta | +2 legname |
| Colline | +2 pietra, +1 ferro |
| Montagna | +2 ferro, +1 oro |
| Costa | +1 oro, +1 legname |
| Kyōto | +2 oro in più |

  Si parte con 2 legname e 1 ferro. Esplorando si possono trovare depositi abbandonati (2-3 materiali del terreno). I materiali servono per castelli, reclutamento e caserma.

### Mercato delle merci
Nella scheda 市 Merci della barra laterale si comprano e vendono i materiali in koku, 1 o 5 alla volta, senza consumare azioni, solo nel proprio turno. Prezzi base: legname 2, pietra 3, ferro 4, oro 6. Ogni unità comprata alza il prezzo del 15% della base (fino a 3 volte la base); ogni unità venduta lo abbassa del 15% (fino a metà della base). Si vende a metà del prezzo corrente (ai 3/4 per gli Asagiri con Dama Hanae sul campo). A ogni round i prezzi tornano del 30% verso la base. I prezzi sono comuni a tutti i giocatori.

### Costi di produzione
| Cosa | Costo | Prerequisiti |
|---|---|---|
| Castello | 20 koku, 15 pietra, 12 legname, 6 oro, sempre uguale (−25% per i Kurogane) | tuo territorio |
| Recluta armata (+1 truppa) | 2 koku, 1 ferro | tuo castello |
| Milizia | 1 koku, 1 legname | — |
| Ashigaru | 2 koku, 1 legname, 1 ferro | — |
| Arcieri | 2 koku, 2 legname | — |
| Naginata | 3 koku, 1 legname, 2 ferro | — |
| Cavalleria leggera | 3 koku, 1 ferro, 1 oro | una pianura |
| Rōnin | 3 koku, 1 oro | — |
| Samurai | 4 koku, 2 ferro, 1 oro | prestigio 8 |
| Arcieri a cavallo | 4 koku, 2 legname, 1 ferro, 1 oro | una pianura, prestigio 8 |
| Samurai a cavallo | 5 koku, 2 ferro, 2 oro | una pianura, prestigio 15 |

Nella caserma il costo indicato è quello della carta truppa in mano; 1 truppa di guarnigione (solo milizia, ashigaru, arcieri, naginata, samurai) costa la metà, arrotondata per eccesso.

**Produzione del castello**: reclutare, addestrare la guarnigione e forgiare carte truppa non costano azioni, ma ogni castello produce al massimo **una truppa per turno** del giocatore (una sola fra recluta, addestra e forgia).
- **Prestigio**: si ottiene esplorando per primi, sottomettendo, conquistando e con alcune carte; si perde razziando.
  Bonus a ogni turno: +1 ogni 6 territori, +1 se controlli Kyōto.

## Turno
1. Rendita di koku e prestigio, pesca 1 carta.
2. **3 azioni** fra: Muovi (gratis se resta nelle proprie terre), Esplora, Razzia, Sottometti, Conquista, Costruisci castello. La produzione del castello (recluta, addestra, forgia) non costa azioni: 1 truppa per castello a turno.
3. Giocare, equipaggiare e scartare carte, comprare e vendere merci non costa azioni.
4. A fine turno puoi tenere al massimo 5 carte (7 per gli Asagiri).

## Azioni sui territori
| Azione | Requisiti | Effetto |
|---|---|---|
| Muovi | territori esplorati, liberi, tuoi o indipendenti | 2 punti movimento per turno (3 Hayabusa), divisibili in più spostamenti. Uno spostamento tutto dentro i propri territori non costa azioni. Una marcia fuori dalle proprie terre (o una conquista, che costa 1 movimento) chiude il movimento esterno: col movimento rimasto ci si sposta solo nelle proprie terre |
| Esplora | esagono adiacente alla pedina | rivela; evento: tesoro, koku, carta, imboscata ninja; +1 prestigio al primo esploratore |
| Razzia | adiacente, non tuo, non difeso da armate | koku = valore×2; −1 prestigio; territorio devastato per 2 round |
| Sottometti | indipendente, confinante con te | paghi valore×2 + guarnigione; +1 prestigio |
| Conquista | adiacente alla pedina | al meglio di 3 assalti (5 se c'è un castello): attacco + d6 contro difesa + d6 (vedi «Battaglie»); vittoria = +2 prestigio (+1 se nemico, +3 Kyōto) |
| Recluta (senza azioni) | tuo territorio con castello, 2 koku e 1 ferro; 1 produzione per castello a turno | +1 truppa (o nuova armata, max 4 pedine) |
| Castello | tuo territorio, 20 koku + 15 pietra + 12 legname + 6 oro (costo fisso) | +3 mura e +50% ai difensori, guarnigione di 2 ashigaru, punto di reclutamento, +1 koku a turno, +1 prestigio |
| Addestra guarnigione (senza azioni) | tuo castello non assediato; 1 produzione per castello a turno | +1 truppa di guarnigione del tipo scelto (metà del costo della carta); massimo 10 truppe |
| Forgia carta truppa | tuo castello non assediato | la carta truppa scelta entra in mano (costi in «Costi di produzione»): milizia, ashigaru, naginata, arcieri, cavalleria leggera, samurai, arcieri a cavallo, samurai a cavallo, rōnin |

## Comandi sulla mappa
- **Clic sinistro**: seleziona l'eroe o un'armata, un territorio, un castello o una pedina rivale. Esc deseleziona.
- **Passaggio del mouse** su un territorio, un castello o una pedina: vicino al cursore e nella barra laterale compaiono le azioni possibili lì con la pedina selezionata.
- **A distanza** si può solo muoversi verso il punto (la pedina marcia lungo il percorso più breve fin dove arriva il movimento del turno; l'esagono d'arrivo si illumina) e sottomettere i territori indipendenti. Esplorare, razziare e conquistare richiedono che la pedina sia in un esagono adiacente.
- **Clic destro**: esegue l'azione principale (conquista, esplora, muovi o muovi verso). Maiusc + clic destro apre il menu con tutte le azioni del punto.

## Clan guidati dall'IA
All'inizio della partita entrano in gioco anche tutti i clan non scelti dai giocatori, ciascuno con la sua capitale e 3 territori (capitale + 2 vicini), guidati dall'IA.
L'IA segue le stesse regole: esplora, sottomette, conquista quando è in vantaggio, gioca le carte, recluta, e marcia su Kyōto quando è abbastanza forte (dal round che dipende dalla difficoltà). Può vincere e diventare Shōgun.
Accetta gli scambi solo se ci guadagna.

### Livelli di difficoltà (scelti nella stanza da chi l'ha creata)
| | Facile (predefinito) | Normale | Difficile |
|---|---|---|---|
| Azioni per turno dell'IA | 2 | 3 | 3 |
| Prestigio guadagnato dall'IA | ×0,5 | ×0,6 | pieno |
| Tregua: niente attacchi ai giocatori umani fino al round | 12 | 8 | nessuna |
| Marcia su Kyōto dal round | 16 | 14 | 11 |
| Vantaggio minimo per attaccare | +5 | +4 | +3 |
| Armate massime / conquiste per turno | 3 / 1 | 5 / 1 | 8 / 3 |

## Battaglie
**Attacco** = per ogni carta truppa dell'eroe il suo valore 攻 + 1 per ogni truppa senza carta (armate senza eroe: 1 per truppa) + potere dell'eroe + armi + poteri di clan e tattiche.
**Difesa** = guarnigione (numero + bonus del tipo) + valore 防 delle carte truppa degli eroi in difesa + truppe senza carta + eroe ed equipaggiamento (difesa e forza) + castello + terreno.

| Tipo | 兵 | 攻 | 防 | ▲ Forte contro | ▼ Debole contro |
|---|---|---|---|---|---|
| Milizia contadina | 1 | 1 | 2 | Shinobi | Cav. leggera, Samurai, Samurai a cavallo, Rōnin |
| Fanteria leggera ashigaru | 2 | 2 | 3 | Cav. leggera, Samurai a cavallo | Arcieri, Samurai |
| Fanteria pesante con naginata | 3 | 4 | 3 | Cav. leggera, Samurai a cavallo, Arcieri a cavallo | Arcieri |
| Arcieri | 2 | 2 | 4 | Ashigaru, Naginata, Samurai | Cav. leggera, Arcieri a cavallo, Samurai a cavallo, Ninja, Shinobi |
| Cavalleria leggera | 2 | 4 | 1 | Arcieri, Milizia | Ashigaru, Naginata |
| Samurai | 4 | 5 | 5 | Milizia, Ashigaru, Rōnin | Arcieri, Arcieri a cavallo, Wu jen |
| Arcieri a cavallo | 3 | 5 | 2 | Arcieri, Samurai | Naginata |
| Samurai a cavallo | 5 | 7 | 4 | Arcieri, Milizia, Rōnin | Ashigaru, Naginata, Wu jen |
| Rōnin errante | 3 | 4 | 2 | Milizia, Sōhei | Samurai, Samurai a cavallo |
| Ninja | 1 | 2 | 1 | Arcieri, Wu jen | Sōhei |
| Shinobi sabotatori | 1 | 2 | 1 | Arcieri, Wu jen | Milizia, Sōhei |
| Wu jen, il mago | 1 | 3 | 3 | Samurai, Samurai a cavallo | Ninja, Shinobi, Sōhei |
| Monaci guerrieri sōhei | 2 | 3 | 3 | Wu jen, Ninja, Shinobi | Rōnin |

- **Al meglio di 3 assalti**: in ogni assalto ciascuna parte tira un d6 e lo somma alla propria forza; vince l'assalto chi ha il totale più alto (il pareggio va al difensore). Vince la battaglia chi si aggiudica 2 assalti.
- **Assedio (castello)**: contro un territorio con castello la battaglia è **al meglio di 5 assedi**: vince chi se ne aggiudica 3.
- **Esiti**: se l'attaccante vince perde 1 truppa per ogni assalto perso (2-0 o 3-0 = nessuna perdita; 2-1 = 1; 3-2 = 2). Se perde, perde 1 truppa per ogni assalto che gli mancava per vincere (0-2 = 2, 1-2 = 1; col castello 0-3 = 3, 1-3 = 2, 2-3 = 1), +1 se la difesa supera l'attacco di 5 o più. Il difensore perde 1 truppa per ogni assalto perso.
- **Vantaggi e svantaggi**: ogni carta forte ▲ contro almeno un tipo schierato dal nemico (carte dell'eroe avversario o tipo della guarnigione) dà **+1** alla sua parte; ogni carta debole ▼ contro un tipo nemico toglie **−1** alla sua parte. Vale per entrambe le parti.
- **Castello**: +3 di mura e +50% (arrotondato per eccesso) alla forza di guarnigione e truppe in difesa. La cavalleria non ha vantaggi contro un castello e non rende deboli i difensori del castello.
- **Terreno**: colline e foreste +1 alla difesa, montagne +2.
- **Guarnigioni**: possono mescolare più tipi di truppa; ogni tipo vale una forza per truppa (arrotondata per eccesso): milizia 1, ashigaru/arcieri/naginata/rōnin/ninja 1,5, sōhei e samurai 2. Nelle perdite cadono prima le truppe più deboli. Si rinforzano nella caserma del castello.
- **Guarnigioni indipendenti**: 2-4 truppe secondo il valore del territorio (+1 in montagna), di un tipo che dipende dal terreno. Pianure: milizia o ashigaru; coste: milizia, rōnin o arcieri; colline: ashigaru, arcieri o samurai; foreste: arcieri, rōnin o sōhei; montagne: sōhei, arcieri o samurai. Ninja: guerrieri ombra (+2).
- Il tipo di guarnigione si vede nel riquadro del territorio dopo averlo esplorato. Esempio: eroe iniziale (3 truppe + eroe 2 = attacco 5) contro una guarnigione mediana (difesa 6): servono truppe prima di attaccare.

## Pannello della battaglia
Ogni conquista produce un resoconto mostrato in un pop-up a tutti i giocatori coinvolti (attaccante e difensore, anche quando attacca l'IA): le due parti con colori e mon del clan, eroe, carte dell'esercito e speciali, la forza voce per voce (truppe, eroe, equipaggiamento, poteri di fazione, tattiche, guarnigione, castello), il lancio dei dadi animato, l'esito dal punto di vista del giocatore (Vittoria, Sconfitta, Difesa riuscita, Territorio perduto), perdite, carte cadute e bottino (prestigio, territorio, prestigio tolto al difensore, tesoro dei ninja, Kyōto). Suoni: tamburi all'avvio, fanfara di vittoria o lamento di sconfitta all'esito, monete e campanelli per il bottino. Sulla mappa ogni clan ha un alone colorato leggero sui propri domini.

## Partita guidata (tutorial)
Dalla schermata iniziale si avvia una partita in solitario con il Clan Hayabusa contro i 5 clan dell'IA. Il giocatore muove per primo con una mano preparata (Fanteria leggera, Katana, Tributo di riso) e 15 koku. Per i primi 3 round i clan IA non agiscono, poi giocano normalmente. Un riquadro guida spiega 19 passi: mappa e controlli, risorse e azioni, pannello carte, arruolare, equipaggiare, selezionare l'eroe, marciare, esplorare, sottomettere, merci, carte azione, fine turno, rendita, conquista e razzia, armate e castelli, scambi, cronache, prestigio e vittoria. I passi pratici avanzano da soli quando l'azione è compiuta e si possono saltare; la guida si può chiudere in ogni momento e riprende dopo un ricaricamento della pagina. Le partite tutorial non compaiono tra le stanze aperte.

## Salvataggi
Ogni partita viene salvata automaticamente su disco dopo ogni mossa (al massimo una volta ogni 2 secondi). «Salva ed esci» salva subito e chiude la partita per tutti i giocatori. Nella schermata iniziale, «Partite salvate» mostra le partite in cui il giocatore è presente (riconosciuto dal browser) e le riprende: il primo che rientra ricarica la partita, gli altri si uniscono ai propri clan. Se tocca a un clan dell'IA, riprende a giocare subito. Una partita conclusa cancella il proprio salvataggio.

## Le 6 fazioni
| Clan | Mon | Base | Abilità | Eroe |
|---|---|---|---|---|
| Kurogane | 鉄 | Shinano | +1 difesa; +1 ferro e +1 pietra a ogni turno; castelli −25% | Tetsuo il Forgiatore: 6 slot speciali e +1 forza per ogni carta speciale indossata (max +3) |
| Hayabusa | 隼 | Musashi | movimento 3; razzie +2 koku | Akane, Freccia del Vento: movimento 4, immune alle imboscate |
| Shiranami | 波 | Aki | in mare muovono a metà costo, si fermano e attaccano dal mare; razzie costiere +1 | Ryūji, Re delle Maree: +2 forza sulle coste |
| Kitsune-in | 狐 | Kaga | sottomettere costa metà, +1 prestigio extra | Abate Genshin: +3 forza, immune ai ninja |
| Asagiri | 霧 | Chikuzen | +2 koku/turno, pesca 2 carte nei round dispari | Dama Hanae: vende le merci ai 3/4 del prezzo, mano 7 |
| Onikuma | 熊 | Rikuchū | reclutamento 2 truppe; razzie senza disonore; +1 forza | Gorō lo Spezzaossa: +4 forza |

L'eroe sconfitto e rimasto senza truppe fugge in un territorio del proprio clan confinante e libero da nemici (preferendo un castello; l'attaccante può anche restare dov'è se il territorio è suo). Se non ha via di fuga, un dado decide il suo destino:
- **1-3 catturato**: chi lo ha sconfitto guadagna +2 prestigio. Il proprietario può liberarlo in qualsiasi momento del proprio turno pagando un **riscatto in koku** (6 + 1 ogni 3 round + 1 ogni 10 prestigio, senza consumare azioni), che va al clan che lo tiene prigioniero; l'eroe torna subito nella capitale o in un castello. Se nessuno paga, evade da solo dopo 5 turni.
- **4-6 ucciso**: chi lo ha sconfitto guadagna +4 prestigio e prende in mano il miglior equipaggiamento dell'eroe; il resto dell'equipaggiamento e le carte dell'esercito vanno perduti e il clan perde 3 prestigio. Dopo 3 turni un erede prende il comando nella capitale o in un castello, senza truppe.
Senza eroe non si arruolano carte truppa.

## Kage no Kuni, la nazione ninja (provvisorio)
Sette villaggi nascosti tra le montagne (忍), senza padroni. Guarnigione 5, non si possono sottomettere né razziare.
Esplorare vicino a loro rischia imboscate. Chi conquista un villaggio ottiene una carta Spia shinobi.
**Le regole complete sono da definire insieme** (es. ninja ingaggiabili come mercenari, assassinii, missioni).

## Carte (49 in totale, tutte visibili nel Compendio: http://localhost:3000/carte.html)
Non c'è un mercato delle carte. Si ottengono **pescando dal mazzo** a inizio turno (1 carta; 2 per gli Asagiri nei round dispari), esplorando, conquistando i villaggi ninja, **forgiando** le carte truppa nel castello e **scambiandole con gli altri daimyo**. Scartare una carta dà 1 koku.

**Mazzo e cimitero**: le carte giocate, congedate o scartate finiscono nel **cimitero**; quando il mazzo finisce, il cimitero viene rimescolato e diventa il nuovo mazzo. I tesori rari e leggendari non sono nel mazzo e, una volta usati, escono dal gioco. Nella scheda 手 Mano della barra laterale si vedono la mano (5 carte per riga), il mazzo con le carte rimaste e il cimitero, che si apre con un clic per vedere le ultime carte scartate.

- **Truppe (13)**, con illustrazione in stile stampa giapponese; si arruolano negli 8 slot dell'esercito dell'eroe:
  milizia (+1), fanteria leggera ashigaru (+2), fanteria pesante con naginata (+3), arcieri (+2, +2 al prossimo attacco),
  cavalleria leggera (+2, la pedina rimuove), samurai (+4), arcieri a cavallo (+3, rimuove, +2 attacco), samurai a cavallo (+5, rimuove),
  ninja (+1, esplora entro 2), rōnin (+3), shinobi (+1, −2 guarnigione ai vicini), wu jen il mago (+1, +2 prestigio, +3 attacco), monaci sōhei (+2, +1 prestigio).
- **Esercito dell'eroe: 8 slot truppa.** Le carte truppa si arruolano nell'esercito dell'eroe e restano visibili negli slot: aggiungono le loro truppe all'eroe. Se l'eroe perde truppe in battaglia, le carte più deboli «cadono» e vanno negli scarti. Una truppa si può congedare (torna in mano, l'eroe perde le sue truppe).
- **5 slot speciali** (6 per i Kurogane): armi, armature, cavalli e tesori equipaggiabili.
- **Carte azione** (tattiche e tesori da usare) stanno in una zona a parte del pannello.
- **Arsenale (8)**: si equipaggia negli slot speciali dell'eroe.
- **Tattiche (8)**: effetto immediato.
- **Tesori (22)** in tre livelli:
  - 並 **comuni (6)**: sono nel mazzo e si pescano;
  - 稀 **rari (9, compresi i due maestri)** e 伝 **leggendari (7)**: non sono nel mazzo, si trovano esplorando (60% comune, 30% raro, 10% leggendario), conquistando i villaggi ninja (più probabilità di leggendari) o si ottengono **scambiando**.
  I tesori rari e leggendari usati escono dal gioco.
- **Maestri (2, fra i tesori rari)**: il **Maestro di spade** 師 (+1 forza) e il **Maestro armaiolo** 匠 (+1 difesa) si equipaggiano all'eroe e occupano uno slot speciale. La prima volta che un daimyo ne equipaggia uno, il maestro forgia subito un **capolavoro**; poi ogni esplorazione dell'eroe ha 1 probabilità su 3 (per ogni maestro equipaggiato) di farne trovare un altro.
- **Capolavori 匠 (10)**: armi e armature speciali che si ottengono solo dai maestri (o scambiandole). Il maestro forgia prima quelli che nessuno possiede ancora.
  - Armi (Maestro di spade): Katana del Fiume Celeste (+3 forza), Tachi del Cielo d'Autunno (+4 forza), Daishō del maestro (+2 forza, +1 gloria), Lancia a croce jūmonji (+2 forza, +1 difesa), Nagamaki del Tuono (+2 forza, +1 movimento).
  - Armature (Maestro armaiolo): Armatura tōsei-gusoku (+3 difesa), Corazza di lacca nera (+3 difesa, +1 forza), Kabuto della Mezzaluna (+2 difesa, +1 gloria), Kote d'acciaio intarsiati (+1 difesa, +1 forza), Schinieri leggeri haidate (+2 difesa, +1 movimento).

## Scambi
In qualsiasi momento della partita, anche fuori dal proprio turno e senza spendere azioni: si offrono carte della mano e/o koku a un altro daimyo, chiedendo koku e/o una carta precisa (o facendo un dono). Il destinatario accetta o rifiuta.

## Bilanciamento
Simulazioni fra clan dell'IA con `npm run simula` (vedi [docs/bilanciamento.md](docs/bilanciamento.md)): le abilità dei clan sono in equilibrio, mentre la distanza della capitale da Kyōto pesa ancora molto.

## Prossimi passi proposti
Regole ninja complete, diplomazia e alleanze fra giocatori, eventi stagionali (tifoni, carestie), bilanciamento dei numeri dopo le prime partite, grafica delle carte, suoni.
