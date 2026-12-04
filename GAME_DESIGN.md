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
- Kyōto (京) è la capitale: guarnigione 6, castello, valore 4. Non si può sottomettere, solo conquistare.
- **Mare**: tutti possono attraversarlo (1 movimento per esagono) ma solo gli Shiranami possono fermarsi in mare, muovendo a metà costo e attaccando le coste dalle navi. Le battaglie navali sono un'idea per il futuro.
- Nebbia di guerra: le terre inesplorate sono coperte da nuvole dorate; mare e continente sono sempre visibili.
- Zoomando compaiono i nomi delle province.

## Risorse
- **Koku** (riso/denaro): a ogni turno +1 per territorio, +1 per castello, −1 per territorio devastato.
- **Prestigio**: si ottiene esplorando per primi, sottomettendo, conquistando e con alcune carte; si perde razziando.
  Bonus a ogni turno: +1 ogni 6 territori, +1 se controlli Kyōto.

## Turno
1. Rendita di koku e prestigio, pesca 1 carta.
2. **3 azioni** fra: Muovi, Esplora, Razzia, Sottometti, Conquista, Recluta, Costruisci castello.
3. Comprare, giocare, equipaggiare e scartare carte non costa azioni.
4. A fine turno puoi tenere al massimo 5 carte (7 per gli Asagiri).

## Azioni sui territori
| Azione | Requisiti | Effetto |
|---|---|---|
| Muovi | territori esplorati, liberi, tuoi o indipendenti | 2 esagoni (3 Hayabusa), una volta per pedina |
| Esplora | esagono adiacente alla pedina | rivela; evento: tesoro, koku, carta, imboscata ninja; +1 prestigio al primo esploratore |
| Razzia | adiacente, non tuo, non difeso da armate | koku = valore×2; −1 prestigio; territorio devastato per 2 round |
| Sottometti | indipendente, confinante con te | paghi valore×2 + guarnigione; +1 prestigio |
| Conquista | adiacente alla pedina | forza + d6 contro guarnigione + castello (+2) + armate + d6; vittoria = +2 prestigio (+1 se nemico, +3 Kyōto) |
| Recluta | tuo territorio con castello, 3 koku | +2 truppe (o nuova armata, max 4 pedine) |
| Castello | tuo territorio, 6 koku | +2 difesa, punto di reclutamento, +1 prestigio |

## Le 6 fazioni
| Clan | Mon | Base | Abilità | Eroe |
|---|---|---|---|---|
| Kurogane | 鉄 | Shinano | +1 difesa; equipaggiamenti −2 koku | Tetsuo il Forgiatore: 4 slot equipaggiamento |
| Hayabusa | 隼 | Musashi | movimento 3; razzie +2 koku | Akane, Freccia del Vento: movimento 4, immune alle imboscate |
| Shiranami | 波 | Aki | in mare muovono a metà costo, si fermano e attaccano dal mare; razzie costiere +1 | Ryūji, Re delle Maree: +2 forza sulle coste |
| Kitsune-in | 狐 | Kaga | sottomettere costa metà, +1 prestigio extra | Abate Genshin: +3 forza, immune ai ninja |
| Asagiri | 霧 | Chikuzen | +2 koku/turno, pesca 2 carte | Dama Hanae: carte −1 koku, mano 7 |
| Onikuma | 熊 | Rikuchū | reclutamento 3 truppe; razzie senza disonore; +1 forza | Gorō lo Spezzaossa: +4 forza |

L'eroe non muore mai: se sconfitto ripiega senza truppe su un castello del suo clan.

## Kage no Kuni, la nazione ninja (provvisorio)
Sette villaggi nascosti tra le montagne (忍), senza padroni. Guarnigione 5, non si possono sottomettere né razziare.
Esplorare vicino a loro rischia imboscate. Chi conquista un villaggio ottiene una carta Spia shinobi.
**Le regole complete sono da definire insieme** (es. ninja ingaggiabili come mercenari, assassinii, missioni).

## Carte
- **Equipaggiamento** (all'eroe, 3 slot): katana, nodachi, yumi, archibugi teppō, armatura ō-yoroi, menpō, destriero di Kiso, sashimono.
- **Seguaci** (truppe): ashigaru, rōnin, monaci sōhei.
- **Tattiche** (effetto immediato): marcia forzata, cerimonia del tè, tributo di riso, matrimonio politico, imboscata notturna, spia shinobi, tradimento, festa del raccolto.
- **Tesori** (solo esplorando): specchio sacro, antica pergamena, oro sepolto, ventaglio gunbai.
Si ottengono pescando a inizio turno, acquistando al Mercato di Sakai (3 carte scoperte), trovandole esplorando. Si possono scartare per 1 koku.

## Prossimi passi proposti
Regole ninja complete, diplomazia e alleanze fra giocatori, eventi stagionali (tifoni, carestie), bilanciamento dei numeri dopo le prime partite, grafica delle carte, suoni.
