# Bilanciamento dei clan: simulazioni

Simulatore: `node tools/simula.js [partite] [facile|normale|difficile]` fa giocare partite intere fra i 6 clan guidati dall'IA (circa 10 partite al secondo).
Con `MESCOLA=1` le capitali vengono assegnate a caso ai clan a ogni partita: così si separa il peso delle **abilità** da quello della **posizione di partenza**.
Il simulatore stampa vittorie per clan (e quante a Kyōto), prestigio, territori, castelli, koku e materiali a fine partita, le fonti del prestigio, le azioni usate e l'andamento ai round 5, 10 e 15.

## Risultati (dicembre 2026, 1.200 partite per riga, vittorie per clan; equilibrio = 16,7%)

| | Kurogane | Hayabusa | Shiranami | Kitsune | Asagiri | Onikuma |
|---|---|---|---|---|---|---|
| Abilità sole (capitali a caso), prima | 13,4% | 13,5% | 16,3% | 14,7% | **26,8%** | 15,3% |
| Abilità sole, dopo le modifiche, difficile | 15,8% | 15,8% | 16,2% | 18,0% | 18,3% | 15,8% |
| Abilità sole, dopo le modifiche, normale | 19,2% | 18,4% | 15,1% | 16,6% | 14,3% | 16,5% |
| Capitali vere, prima, difficile | 14,6% | 10,6% | 23,5% | 10,3% | **33,1%** | 8,0% |
| Capitali vere, prima, normale | **31,6%** | 5,8% | **30,9%** | 15,8% | 14,1% | **1,9%** |
| Capitali vere, dopo, difficile | 13,9% | 14,8% | **27,4%** | 14,2% | 17,1% | 12,7% |
| Capitali vere, dopo, normale | **30,8%** | 8,1% | **35,5%** | 13,8% | 10,1% | **1,7%** |

Vittorie per capitale di partenza (capitali a caso, normale): Aki 41,9%, Shinano 25,1%, Kaga 16,4%, Chikugo 8,1%, Musashi 6,8%, Rikuchū 1,7%.
Distanza da Kyōto in esagoni: Kaga 4, Shinano 6, Aki 7, Musashi 9, Chikugo 13, Rikuchū 18.

## Cosa dicono
- **Le abilità ora sono in equilibrio.** L'unica fuori scala era quella degli Asagiri: pescare 2 carte a ogni turno dà molte più truppe e tattiche (quasi il doppio delle vittorie). Ora pescano 2 carte solo nei round dispari.
- **La posizione conta più di tutto.** A Normale il 65% delle partite finisce con la presa di Kyōto, e chi parte vicino a Kyōto vince. Aki (Shiranami) è la partenza migliore: vicina a Kyōto e con una vasta zona libera e facile (Chūgoku e Shikoku: 10 pianure, 15 foreste, una sola montagna). Rikuchū (Onikuma) è a 18 esagoni da Kyōto.
- **Le risorse dei territori contano poco.** I Kurogane (tutte montagne) accumulano ferro e oro, gli Asagiri legname: il mercato assorbe le eccedenze (l'IA vende 30-80 volte a partita) e a fine partita tutti hanno materiali e koku in avanzo. Le differenze di terreno pesano sulla velocità di espansione nei primi round (le montagne hanno guarnigioni più forti: Kurogane e Kitsune hanno 7 territori al round 5, gli altri 12-15), non sulle vittorie.
- **Il prestigio è abbondante.** I clan arrivano a 30 prestigio verso il round 5 (a Difficile), quindi la soglia dello Shōgun pesa poco: decide quasi sempre Kyōto.

## Modifiche
- Castello a costo fisso e alto: 20 koku, 15 pietra, 12 legname, 6 oro (Kurogane −25%), niente più aumento per ogni castello.
- Asagiri: 2 carte pescate solo nei round dispari.
- IA: usa la produzione dei castelli (recluta, addestra, forgia) anche quando ha finito le azioni; prima non lo faceva quasi mai e accumulava centinaia di koku.
