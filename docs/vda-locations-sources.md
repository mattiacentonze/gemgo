# Valle d'Aosta Locations — Sources & Deduplication Log

- **Generated:** 2026-12-18
- **Total Valle d'Aosta locations:** 120 (25 existing preserved + 95 newly added: 60 attractions & 35 Alpine villages)
- **Duplicates merged:** 20
- **Bavaria locations preserved (hidden in public MVP):** 25

## Primary Sources & Licences

| Source | Licence | Purpose |
| --- | --- | --- |
| GemGo team-curated pilot dataset (2026-06-07) | Internal team curation | Original 25 `vda_001`–`vda_025` entries preserved with stable IDs |
| [Wikidata SPARQL API](https://query.wikidata.org/sparql) (`wdt:P131* wd:Q1222`) | CC0-1.0 | Verified coordinates, categories, English/Italian labels, QIDs & Wikipedia links |
| Wikipedia (en/it) linked from Wikidata | CC BY-SA 4.0 | Reference links for editorial verification |

## Scoring Transparency

> **Important:** No live crowd or occupancy data are fabricated.
> `popularity_score` for newly added entries is a deterministic proxy computed from Wikidata sitelink count (`0.22–0.90`).
> `hidden_gem_score = clamp(1.08 - popularity_score, 0.20, 0.95)`.
> `sustainability_score` is a category default (nature reserves and car-free villages scored highest).

## Deduplication & Merge Log

| Target ID | Target Name | Merged Wikidata Entity | QID | Distance (km) |
| --- | --- | --- | --- | --- |
| `vda_004` | Fenis Castle | Fénis Castle | [Q607126](https://www.wikidata.org/wiki/Q607126) | 0.63 |
| `vda_016` | Brusson | Brusson | [Q34871](https://www.wikidata.org/wiki/Q34871) | 1.07 |
| `vda_006` | Bard | Bard | [Q34805](https://www.wikidata.org/wiki/Q34805) | 0.99 |
| `vda_011` | Gressoney-Saint-Jean | Gressoney-Saint-Jean | [Q35082](https://www.wikidata.org/wiki/Q35082) | 0.96 |
| `vda_024` | Châtillon | Châtillon | [Q34966](https://www.wikidata.org/wiki/Q34966) | 0.53 |
| `vda_012` | Arvier | Arvier | [Q34759](https://www.wikidata.org/wiki/Q34759) | 1.95 |
| `vda_010` | Torgnon | Torgnon | [Q35504](https://www.wikidata.org/wiki/Q35504) | 1.52 |
| `vda_015` | Aymavilles | Aymavilles | [Q34791](https://www.wikidata.org/wiki/Q34791) | 2.29 |
| `vda_002` | Chamois | Chamois | [Q34924](https://www.wikidata.org/wiki/Q34924) | 0.76 |
| `vda_008` | Introd | Introd | [Q35093](https://www.wikidata.org/wiki/Q35093) | 0.44 |
| `vda_009` | Ollomont | Ollomont | [Q35248](https://www.wikidata.org/wiki/Q35248) | 1.8 |
| `vda_019` | Lillianes | Lillianes | [Q35192](https://www.wikidata.org/wiki/Q35192) | 2.21 |
| `vda_020` | Chambave | Chambave | [Q34908](https://www.wikidata.org/wiki/Q34908) | 2.98 |
| `vda_014` | Fontainemore | Fontainemore | [Q35049](https://www.wikidata.org/wiki/Q35049) | 2.56 |
| `vda_021` | Perloz | Perloz | [Q35264](https://www.wikidata.org/wiki/Q35264) | 6.28 |
| `vda_017` | Verrès | Verrès | [Q35550](https://www.wikidata.org/wiki/Q35550) | 0.36 |
| `vda_005` | Valpelline | Valpelline | [Q35520](https://www.wikidata.org/wiki/Q35520) | 1.07 |
| `vda_023` | Colle del Piccolo San Bernardo | Little St Bernard Pass | [Q1345705](https://www.wikidata.org/wiki/Q1345705) | 0.03 |
| `vda_003` | Lago Blu | Lac Bleu | [Q3661928](https://www.wikidata.org/wiki/Q3661928) | 0.76 |
| `vda_018` | La Salle | La Salle | [Q35184](https://www.wikidata.org/wiki/Q35184) | 5.25 |

## Complete Valle d'Aosta Catalogue

| ID | Name | Type | Lat | Lon | Primary Source | Wikidata | Wikipedia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `vda_001` | Cogne | Mountain village | 45.6087 | 7.3566 | GemGo team-curated pilot dataset (2026-06-07) | — | — |
| `vda_002` | Chamois | Car-free village | 45.8395 | 7.6209 | GemGo team-curated pilot dataset (2026-06-07) | [Q34924](https://www.wikidata.org/wiki/Q34924) | [Article](https://en.wikipedia.org/wiki/Chamois,_Aosta_Valley) |
| `vda_003` | Lago Blu | Lake | 45.9262 | 7.6268 | GemGo team-curated pilot dataset (2026-06-07) | [Q3661928](https://www.wikidata.org/wiki/Q3661928) | [Article](https://en.wikipedia.org/wiki/Blue_Lake_(Italy)) |
| `vda_004` | Fenis Castle | Castle | 45.7358 | 7.4969 | GemGo team-curated pilot dataset (2026-06-07) | [Q607126](https://www.wikidata.org/wiki/Q607126) | [Article](https://en.wikipedia.org/wiki/F%C3%A9nis_Castle) |
| `vda_005` | Valpelline | Hidden valley | 45.8252 | 7.3259 | GemGo team-curated pilot dataset (2026-06-07) | [Q35520](https://www.wikidata.org/wiki/Q35520) | [Article](https://en.wikipedia.org/wiki/Valpelline,_Aosta_Valley) |
| `vda_006` | Bard | Fortified village | 45.6081 | 7.7469 | GemGo team-curated pilot dataset (2026-06-07) | [Q34805](https://www.wikidata.org/wiki/Q34805) | [Article](https://en.wikipedia.org/wiki/Bard,_Aosta_Valley) |
| `vda_007` | Rhemes-Notre-Dame | Nature spot | 45.5691 | 7.1186 | GemGo team-curated pilot dataset (2026-06-07) | — | — |
| `vda_008` | Introd | Village | 45.6932 | 7.1842 | GemGo team-curated pilot dataset (2026-06-07) | [Q35093](https://www.wikidata.org/wiki/Q35093) | [Article](https://en.wikipedia.org/wiki/Introd) |
| `vda_009` | Ollomont | Hidden valley | 45.8341 | 7.3121 | GemGo team-curated pilot dataset (2026-06-07) | [Q35248](https://www.wikidata.org/wiki/Q35248) | [Article](https://en.wikipedia.org/wiki/Ollomont) |
| `vda_010` | Torgnon | Plateau village | 45.8141 | 7.5781 | GemGo team-curated pilot dataset (2026-06-07) | [Q35504](https://www.wikidata.org/wiki/Q35504) | [Article](https://en.wikipedia.org/wiki/Torgnon) |
| `vda_011` | Gressoney-Saint-Jean | Walser village | 45.7831 | 7.8291 | GemGo team-curated pilot dataset (2026-06-07) | [Q35082](https://www.wikidata.org/wiki/Q35082) | [Article](https://en.wikipedia.org/wiki/Gressoney-Saint-Jean) |
| `vda_012` | Arvier | Village | 45.6921 | 7.1471 | GemGo team-curated pilot dataset (2026-06-07) | [Q34759](https://www.wikidata.org/wiki/Q34759) | [Article](https://en.wikipedia.org/wiki/Arvier) |
| `vda_013` | Pont d'Aël | Archaeological site | 45.6121 | 7.2891 | GemGo team-curated pilot dataset (2026-06-07) | — | — |
| `vda_014` | Fontainemore | Hidden village | 45.6531 | 7.8341 | GemGo team-curated pilot dataset (2026-06-07) | [Q35049](https://www.wikidata.org/wiki/Q35049) | [Article](https://en.wikipedia.org/wiki/Fontainemore) |
| `vda_015` | Aymavilles | Village | 45.6811 | 7.2341 | GemGo team-curated pilot dataset (2026-06-07) | [Q34791](https://www.wikidata.org/wiki/Q34791) | [Article](https://en.wikipedia.org/wiki/Aymavilles) |
| `vda_016` | Brusson | Lake village | 45.7583 | 7.7401 | GemGo team-curated pilot dataset (2026-06-07) | [Q34871](https://www.wikidata.org/wiki/Q34871) | [Article](https://en.wikipedia.org/wiki/Brusson,_Aosta_Valley) |
| `vda_017` | Verrès | Historic village | 45.6641 | 7.6921 | GemGo team-curated pilot dataset (2026-06-07) | [Q35550](https://www.wikidata.org/wiki/Q35550) | [Article](https://en.wikipedia.org/wiki/Verr%C3%A8s) |
| `vda_018` | La Salle | Scenic route | 45.7081 | 7.0341 | GemGo team-curated pilot dataset (2026-06-07) | [Q35184](https://www.wikidata.org/wiki/Q35184) | [Article](https://en.wikipedia.org/wiki/La_Salle,_Aosta_Valley) |
| `vda_019` | Lillianes | Hidden village | 45.6531 | 7.8471 | GemGo team-curated pilot dataset (2026-06-07) | [Q35192](https://www.wikidata.org/wiki/Q35192) | [Article](https://en.wikipedia.org/wiki/Lillianes) |
| `vda_020` | Chambave | Wine village | 45.7311 | 7.5831 | GemGo team-curated pilot dataset (2026-06-07) | [Q34908](https://www.wikidata.org/wiki/Q34908) | [Article](https://en.wikipedia.org/wiki/Chambave) |
| `vda_021` | Perloz | Nature spot | 45.6731 | 7.8121 | GemGo team-curated pilot dataset (2026-06-07) | [Q35264](https://www.wikidata.org/wiki/Q35264) | [Article](https://en.wikipedia.org/wiki/Perloz) |
| `vda_022` | Saint-Martin-de-Corléans | Archaeological site | 45.7291 | 7.3021 | GemGo team-curated pilot dataset (2026-06-07) | — | — |
| `vda_023` | Colle del Piccolo San Bernardo | Mountain pass | 45.6801 | 6.8841 | GemGo team-curated pilot dataset (2026-06-07) | [Q1345705](https://www.wikidata.org/wiki/Q1345705) | [Article](https://en.wikipedia.org/wiki/Little_St_Bernard_Pass) |
| `vda_024` | Châtillon | Village | 45.7471 | 7.6221 | GemGo team-curated pilot dataset (2026-06-07) | [Q34966](https://www.wikidata.org/wiki/Q34966) | [Article](https://en.wikipedia.org/wiki/Ch%C3%A2tillon,_Aosta_Valley) |
| `vda_025` | Sanctuary of Machaby | Religious heritage | 45.6411 | 7.7241 | GemGo team-curated pilot dataset (2026-06-07) | — | — |
| `vda_026` | Great St Bernard Pass | Mountain pass | 45.8691 | 7.1704 | Wikidata SPARQL (CC0-1.0) | [Q623424](https://www.wikidata.org/wiki/Q623424) | [Article](https://en.wikipedia.org/wiki/Great_St_Bernard_Pass) |
| `vda_027` | Gran Paradiso National Park | Nature reserve | 45.5028 | 7.31 | Wikidata SPARQL (CC0-1.0) | [Q847690](https://www.wikidata.org/wiki/Q847690) | [Article](https://en.wikipedia.org/wiki/Gran_Paradiso_National_Park) |
| `vda_028` | Fort Bard | Castle | 45.6082 | 7.7446 | Wikidata SPARQL (CC0-1.0) | [Q2255867](https://www.wikidata.org/wiki/Q2255867) | [Article](https://en.wikipedia.org/wiki/Fort_Bard) |
| `vda_029` | Verrès Castle | Castle | 45.6698 | 7.6956 | Wikidata SPARQL (CC0-1.0) | [Q937190](https://www.wikidata.org/wiki/Q937190) | [Article](https://en.wikipedia.org/wiki/Verr%C3%A8s_Castle) |
| `vda_030` | Aosta Cathedral | Religious heritage | 45.7383 | 7.3177 | Wikidata SPARQL (CC0-1.0) | [Q978797](https://www.wikidata.org/wiki/Q978797) | [Article](https://en.wikipedia.org/wiki/Aosta_Cathedral) |
| `vda_031` | Saint-Pierre Castle | Castle | 45.7103 | 7.2272 | Wikidata SPARQL (CC0-1.0) | [Q2970574](https://www.wikidata.org/wiki/Q2970574) | [Article](https://en.wikipedia.org/wiki/Saint-Pierre_Castle) |
| `vda_032` | Savoy Castle | Castle | 45.7641 | 7.8267 | Wikidata SPARQL (CC0-1.0) | [Q112485](https://www.wikidata.org/wiki/Q112485) | [Article](https://en.wikipedia.org/wiki/Savoy_Castle,_Gressoney-Saint-Jean) |
| `vda_033` | Nivolet Pass | Mountain pass | 45.4803 | 7.1421 | Wikidata SPARQL (CC0-1.0) | [Q1061556](https://www.wikidata.org/wiki/Q1061556) | [Article](https://en.wikipedia.org/wiki/Nivolet_Pass) |
| `vda_034` | Issogne Castle | Castle | 45.6544 | 7.6855 | Wikidata SPARQL (CC0-1.0) | [Q1147746](https://www.wikidata.org/wiki/Q1147746) | [Article](https://en.wikipedia.org/wiki/Issogne_Castle) |
| `vda_035` | Ussel Castle | Castle | 45.7416 | 7.6284 | Wikidata SPARQL (CC0-1.0) | [Q2968346](https://www.wikidata.org/wiki/Q2968346) | [Article](https://en.wikipedia.org/wiki/Ussel_Castle) |
| `vda_036` | Castello di Introd | Castle | 45.6913 | 7.1864 | Wikidata SPARQL (CC0-1.0) | [Q3662635](https://www.wikidata.org/wiki/Q3662635) | [Article](https://en.wikipedia.org/wiki/Introd_Castle) |
| `vda_037` | Aymavilles Castle | Castle | 45.7024 | 7.2482 | Wikidata SPARQL (CC0-1.0) | [Q2968191](https://www.wikidata.org/wiki/Q2968191) | [Article](https://en.wikipedia.org/wiki/Aymavilles_Castle) |
| `vda_038` | Cly Castle | Castle | 45.7492 | 7.5604 | Wikidata SPARQL (CC0-1.0) | [Q2969002](https://www.wikidata.org/wiki/Q2969002) | [Article](https://en.wikipedia.org/wiki/Cly_Castle) |
| `vda_039` | Sarre Royal Castle | Castle | 45.7128 | 7.2524 | Wikidata SPARQL (CC0-1.0) | [Q3662883](https://www.wikidata.org/wiki/Q3662883) | [Article](https://en.wikipedia.org/wiki/Sarre_Castle) |
| `vda_040` | Great St Bernard Lake | Lake | 45.8686 | 7.1672 | Wikidata SPARQL (CC0-1.0) | [Q5600028](https://www.wikidata.org/wiki/Q5600028) | [Article](https://en.wikipedia.org/wiki/Great_St_Bernard_Lake) |
| `vda_041` | Sarriod de la Tour Castle | Castle | 45.7061 | 7.2252 | Wikidata SPARQL (CC0-1.0) | [Q2967998](https://www.wikidata.org/wiki/Q2967998) | [Article](https://en.wikipedia.org/wiki/Sarriod_de_la_Tour_Castle) |
| `vda_042` | Châtel-Argent | Castle | 45.7021 | 7.2112 | Wikidata SPARQL (CC0-1.0) | [Q2971958](https://www.wikidata.org/wiki/Q2971958) | [Article](https://en.wikipedia.org/wiki/Ch%C3%A2tel-Argent) |
| `vda_043` | Colle Del Lys | Mountain pass | 45.9187 | 7.8604 | Wikidata SPARQL (CC0-1.0) | [Q2982291](https://www.wikidata.org/wiki/Q2982291) | [Article](https://en.wikipedia.org/wiki/Lysjoch) |
| `vda_044` | Châtelard Castle | Castle | 45.7564 | 7.0608 | Wikidata SPARQL (CC0-1.0) | [Q691192](https://www.wikidata.org/wiki/Q691192) | [Article](https://en.wikipedia.org/wiki/Ch%C3%A2telard_Castle,_Aosta_Valley) |
| `vda_045` | MegaMuseo | Archaeological site | 45.7351 | 7.2983 | Wikidata SPARQL (CC0-1.0) | [Q1651532](https://www.wikidata.org/wiki/Q1651532) | [Article](https://en.wikipedia.org/wiki/Saint-Martin-de-Corl%C3%A9ans_Megalithic_Area) |
| `vda_046` | Col de Joux | Mountain pass | 45.7542 | 7.7056 | Wikidata SPARQL (CC0-1.0) | [Q2583852](https://www.wikidata.org/wiki/Q2583852) | [Article](https://it.wikipedia.org/wiki/Col_de_Joux) |
| `vda_047` | Arnad Lower Castle | Castle | 45.6401 | 7.7293 | Wikidata SPARQL (CC0-1.0) | [Q3662978](https://www.wikidata.org/wiki/Q3662978) | [Article](https://it.wikipedia.org/wiki/Castello_inferiore_di_Arnad) |
| `vda_048` | Graines Castle | Castle | 45.7383 | 7.7543 | Wikidata SPARQL (CC0-1.0) | [Q786152](https://www.wikidata.org/wiki/Q786152) | [Article](https://en.wikipedia.org/wiki/Graines_Castle) |
| `vda_049` | Cromlech of Little St Bernard Pass | Archaeological site | 45.6804 | 6.8839 | Wikidata SPARQL (CC0-1.0) | [Q3003706](https://www.wikidata.org/wiki/Q3003706) | [Article](https://it.wikipedia.org/wiki/Cromlech_del_Piccolo_San_Bernardo) |
| `vda_050` | Verney Lake | Lake | 45.6882 | 6.8824 | Wikidata SPARQL (CC0-1.0) | [Q3661939](https://www.wikidata.org/wiki/Q3661939) | [Article](https://en.wikipedia.org/wiki/Verney_Lake) |
| `vda_051` | Lillaz waterfalls | Nature spot | 45.5943 | 7.3972 | Wikidata SPARQL (CC0-1.0) | [Q36989690](https://www.wikidata.org/wiki/Q36989690) | [Article](https://en.wikipedia.org/wiki/Lillaz_Falls) |
| `vda_052` | Isollaz Waterfall | Nature spot | 45.6846 | 7.7113 | Wikidata SPARQL (CC0-1.0) | [Q68663076](https://www.wikidata.org/wiki/Q68663076) | [Article](https://en.wikipedia.org/wiki/Isollaz_Falls) |
| `vda_053` | Lake Pellaud | Lake | 45.5577 | 7.1133 | Wikidata SPARQL (CC0-1.0) | [Q20537809](https://www.wikidata.org/wiki/Q20537809) | [Article](https://en.wikipedia.org/wiki/Lake_Pellaud) |
| `vda_054` | Lake Place-Moulin | Lake | 45.8981 | 7.4936 | Wikidata SPARQL (CC0-1.0) | [Q2097847](https://www.wikidata.org/wiki/Q2097847) | [Article](https://it.wikipedia.org/wiki/Lago_di_Place-Moulin) |
| `vda_055` | Jocteau Castle | Castle | 45.7415 | 7.3376 | Wikidata SPARQL (CC0-1.0) | [Q2503017](https://www.wikidata.org/wiki/Q2503017) | [Article](https://it.wikipedia.org/wiki/Castello_Jocteau) |
| `vda_056` | Colle San Carlo | Mountain pass | 45.7423 | 6.9919 | Wikidata SPARQL (CC0-1.0) | [Q2691729](https://www.wikidata.org/wiki/Q2691729) | [Article](https://it.wikipedia.org/wiki/Colle_San_Carlo) |
| `vda_057` | Avise Castle | Castle | 45.7089 | 7.1401 | Wikidata SPARQL (CC0-1.0) | [Q2968186](https://www.wikidata.org/wiki/Q2968186) | [Article](https://it.wikipedia.org/wiki/Castello_di_Avise) |
| `vda_058` | Bramafam Tower | Castle | 45.734 | 7.3187 | Wikidata SPARQL (CC0-1.0) | [Q2968654](https://www.wikidata.org/wiki/Q2968654) | [Article](https://it.wikipedia.org/wiki/Castello_di_Bramafam) |
| `vda_059` | La Mothe Castle | Castle | 45.7026 | 7.1681 | Wikidata SPARQL (CC0-1.0) | [Q3662644](https://www.wikidata.org/wiki/Q3662644) | [Article](https://it.wikipedia.org/wiki/Castello_di_La_Mothe) |
| `vda_060` | Nus Castle | Castle | 45.7449 | 7.462 | Wikidata SPARQL (CC0-1.0) | [Q3662767](https://www.wikidata.org/wiki/Q3662767) | [Article](https://it.wikipedia.org/wiki/Castello_di_Nus) |
| `vda_061` | Maison de Mosse | Cultural experience | 45.7058 | 7.1261 | Wikidata SPARQL (CC0-1.0) | [Q12912417](https://www.wikidata.org/wiki/Q12912417) | [Article](https://it.wikipedia.org/wiki/Maison_de_Mosse) |
| `vda_062` | Fenêtre de Champorcher | Mountain pass | 45.5994 | 7.4982 | Wikidata SPARQL (CC0-1.0) | [Q3068431](https://www.wikidata.org/wiki/Q3068431) | [Article](https://en.wikipedia.org/wiki/Fen%C3%AAtre_de_Champorcher) |
| `vda_063` | Cignana Lake | Lake | 45.9311 | 7.5894 | Wikidata SPARQL (CC0-1.0) | [Q3215568](https://www.wikidata.org/wiki/Q3215568) | [Article](https://en.wikipedia.org/wiki/Lake_Cignana) |
| `vda_064` | Roman Theatre of Aosta | Archaeological site | 45.7384 | 7.3223 | Wikidata SPARQL (CC0-1.0) | [Q3527911](https://www.wikidata.org/wiki/Q3527911) | [Article](https://en.wikipedia.org/wiki/Roman_Theatre,_Aosta) |
| `vda_065` | Duke of the Abruzzi Alpine Museum | Cultural experience | 45.7918 | 6.9726 | Wikidata SPARQL (CC0-1.0) | [Q55354262](https://www.wikidata.org/wiki/Q55354262) | [Article](https://it.wikipedia.org/wiki/Museo_alpino_Duca_degli_Abruzzi) |
| `vda_066` | Gabiet lake | Lake | 45.8484 | 7.8477 | Wikidata SPARQL (CC0-1.0) | [Q3825697](https://www.wikidata.org/wiki/Q3825697) | [Article](https://it.wikipedia.org/wiki/Lago_Gabiet) |
| `vda_067` | Loz lake | Lake | 45.8904 | 7.6301 | Wikidata SPARQL (CC0-1.0) | [Q3825971](https://www.wikidata.org/wiki/Q3825971) | [Article](https://it.wikipedia.org/wiki/Lago_di_Loz) |
| `vda_068` | Roman Villa Consolata | Archaeological site | 45.7437 | 7.3194 | Wikidata SPARQL (CC0-1.0) | [Q4012803](https://www.wikidata.org/wiki/Q4012803) | [Article](https://it.wikipedia.org/wiki/Villa_romana_della_Consolata) |
| `vda_069` | Parc animalier d'Introd | Cultural experience | 45.69 | 7.1876 | Wikidata SPARQL (CC0-1.0) | [Q14271436](https://www.wikidata.org/wiki/Q14271436) | [Article](https://it.wikipedia.org/wiki/Parc_animalier_d%27Introd) |
| `vda_070` | Cryptoporticus | Archaeological site | 45.7379 | 7.3173 | Wikidata SPARQL (CC0-1.0) | [Q3005966](https://www.wikidata.org/wiki/Q3005966) | [Article](https://it.wikipedia.org/wiki/Criptoportico_forense) |
| `vda_071` | Museo Archeologico Regionale | Cultural experience | 45.7386 | 7.3161 | Wikidata SPARQL (CC0-1.0) | [Q3329493](https://www.wikidata.org/wiki/Q3329493) | [Article](https://it.wikipedia.org/wiki/Museo_archeologico_regionale_della_Valle_d%27Aosta) |
| `vda_072` | Museo dell'Artigianato Valdostano di tradizione | Cultural experience | 45.7374 | 7.4875 | Wikidata SPARQL (CC0-1.0) | [Q3329813](https://www.wikidata.org/wiki/Q3329813) | [Article](https://it.wikipedia.org/wiki/Museo_dell%27artigianato_valdostano_di_tradizione) |
| `vda_073` | Passo Zube | Mountain pass | 45.8605 | 7.8748 | Wikidata SPARQL (CC0-1.0) | [Q33169029](https://www.wikidata.org/wiki/Q33169029) | [Article](https://it.wikipedia.org/wiki/Passo_Zube) |
| `vda_074` | Riserva naturale Lago di Lolair | Nature reserve | 45.6947 | 7.1361 | Wikidata SPARQL (CC0-1.0) | [Q47463201](https://www.wikidata.org/wiki/Q47463201) | [Article](https://it.wikipedia.org/wiki/Riserva_naturale_Lolair) |
| `vda_075` | Museo della vite e del vino | Cultural experience | 45.6033 | 7.7672 | Wikidata SPARQL (CC0-1.0) | [Q55354264](https://www.wikidata.org/wiki/Q55354264) | [Article](https://it.wikipedia.org/wiki/Museo_della_vite_e_del_vino_(Donnas)) |
| `vda_076` | Barma Lake | Lake | 45.6429 | 7.9301 | Wikidata SPARQL (CC0-1.0) | [Q85628542](https://www.wikidata.org/wiki/Q85628542) | [Article](https://en.wikipedia.org/wiki/Barma_Lake) |
| `vda_077` | Riserva naturale Côte de Gargantua | Nature reserve | 45.7182 | 7.2938 | Wikidata SPARQL (CC0-1.0) | [Q107306641](https://www.wikidata.org/wiki/Q107306641) | [Article](https://it.wikipedia.org/wiki/Riserva_naturale_C%C3%B4te_de_Gargantua) |
| `vda_078` | Gover lake | Lake | 45.7771 | 7.8227 | Wikidata SPARQL (CC0-1.0) | [Q122148985](https://www.wikidata.org/wiki/Q122148985) | [Article](https://it.wikipedia.org/wiki/Lago_Gover) |
| `vda_079` | Colle di Bardoney | Mountain pass | 45.5477 | 7.4288 | Wikidata SPARQL (CC0-1.0) | [Q123171302](https://www.wikidata.org/wiki/Q123171302) | [Article](https://it.wikipedia.org/wiki/Colle_di_Bardoney) |
| `vda_080` | Lago Charey | Lake | 45.82 | 7.6335 | Wikidata SPARQL (CC0-1.0) | [Q127405822](https://www.wikidata.org/wiki/Q127405822) | [Article](https://en.wikipedia.org/wiki/Lake_Charey) |
| `vda_081` | Chécrouit Lake | Lake | 45.7834 | 6.919 | Wikidata SPARQL (CC0-1.0) | [Q137203747](https://www.wikidata.org/wiki/Q137203747) | [Article](https://it.wikipedia.org/wiki/Lago_Ch%C3%A9crouit) |
| `vda_082` | Colle Bettaforca | Mountain pass | 45.8686 | 7.7808 | Wikidata SPARQL (CC0-1.0) | [Q2982253](https://www.wikidata.org/wiki/Q2982253) | [Article](https://it.wikipedia.org/wiki/Colle_Bettaforca) |
| `vda_083` | Colle Carrel | Mountain pass | 45.6842 | 7.367 | Wikidata SPARQL (CC0-1.0) | [Q3682728](https://www.wikidata.org/wiki/Q3682728) | [Article](https://it.wikipedia.org/wiki/Colle_Carrel) |
| `vda_084` | Archéoparc | Archaeological site | 45.6059 | 7.7475 | Wikidata SPARQL (CC0-1.0) | [Q3760818](https://www.wikidata.org/wiki/Q3760818) | [Article](https://it.wikipedia.org/wiki/Geosito_archeologico_di_Bard) |
| `vda_085` | Lago Blu (Ayas) | Lake | 45.8911 | 7.7436 | Wikidata SPARQL (CC0-1.0) | [Q111918357](https://www.wikidata.org/wiki/Q111918357) | [Article](https://it.wikipedia.org/wiki/Lago_Blu_(Ayas)) |
| `vda_086` | Aosta | Village | 45.7372 | 7.3206 | Wikidata SPARQL (CC0-1.0) | [Q3367](https://www.wikidata.org/wiki/Q3367) | [Article](https://en.wikipedia.org/wiki/Aosta) |
| `vda_087` | Courmayeur | Mountain village | 45.7833 | 6.9667 | Wikidata SPARQL (CC0-1.0) | [Q34993](https://www.wikidata.org/wiki/Q34993) | [Article](https://en.wikipedia.org/wiki/Courmayeur) |
| `vda_088` | La Thuile | Mountain village | 45.716 | 6.95 | Wikidata SPARQL (CC0-1.0) | [Q35188](https://www.wikidata.org/wiki/Q35188) | [Article](https://en.wikipedia.org/wiki/La_Thuile,_Aosta_Valley) |
| `vda_089` | Antey-Saint-André | Village | 45.8 | 7.6 | Wikidata SPARQL (CC0-1.0) | [Q34748](https://www.wikidata.org/wiki/Q34748) | [Article](https://en.wikipedia.org/wiki/Antey-Saint-Andr%C3%A9) |
| `vda_090` | Fénis | Village | 45.736 | 7.4944 | Wikidata SPARQL (CC0-1.0) | [Q35039](https://www.wikidata.org/wiki/Q35039) | [Article](https://en.wikipedia.org/wiki/F%C3%A9nis) |
| `vda_091` | Étroubles | Village | 45.8215 | 7.2304 | Wikidata SPARQL (CC0-1.0) | [Q35036](https://www.wikidata.org/wiki/Q35036) | [Article](https://en.wikipedia.org/wiki/%C3%89troubles) |
| `vda_092` | Saint-Pierre | Village | 45.71 | 7.226 | Wikidata SPARQL (CC0-1.0) | [Q35418](https://www.wikidata.org/wiki/Q35418) | [Article](https://en.wikipedia.org/wiki/Saint-Pierre,_Aosta_Valley) |
| `vda_093` | Pontboset | Village | 45.6076 | 7.6864 | Wikidata SPARQL (CC0-1.0) | [Q35283](https://www.wikidata.org/wiki/Q35283) | [Article](https://en.wikipedia.org/wiki/Pontboset) |
| `vda_094` | Avise | Village | 45.7087 | 7.1405 | Wikidata SPARQL (CC0-1.0) | [Q34758](https://www.wikidata.org/wiki/Q34758) | [Article](https://en.wikipedia.org/wiki/Avise) |
| `vda_095` | Nus | Wine village | 45.8072 | 7.4879 | Wikidata SPARQL (CC0-1.0) | [Q35231](https://www.wikidata.org/wiki/Q35231) | [Article](https://en.wikipedia.org/wiki/Nus,_Aosta_Valley) |
| `vda_096` | Saint-Oyen | Village | 45.8167 | 7.2167 | Wikidata SPARQL (CC0-1.0) | [Q35411](https://www.wikidata.org/wiki/Q35411) | [Article](https://en.wikipedia.org/wiki/Saint-Oyen,_Aosta_Valley) |
| `vda_097` | Arnad | Wine village | 45.6443 | 7.7222 | Wikidata SPARQL (CC0-1.0) | [Q34760](https://www.wikidata.org/wiki/Q34760) | [Article](https://en.wikipedia.org/wiki/Arnad) |
| `vda_098` | Hône | Village | 45.6167 | 7.7333 | Wikidata SPARQL (CC0-1.0) | [Q35090](https://www.wikidata.org/wiki/Q35090) | [Article](https://en.wikipedia.org/wiki/H%C3%B4ne) |
| `vda_099` | Gressan | Village | 45.7167 | 7.2833 | Wikidata SPARQL (CC0-1.0) | [Q35070](https://www.wikidata.org/wiki/Q35070) | [Article](https://en.wikipedia.org/wiki/Gressan) |
| `vda_100` | Gressoney-La-Trinité | Walser village | 45.8333 | 7.8333 | Wikidata SPARQL (CC0-1.0) | [Q35077](https://www.wikidata.org/wiki/Q35077) | [Article](https://en.wikipedia.org/wiki/Gressoney-La-Trinit%C3%A9) |
| `vda_101` | Champorcher | Mountain village | 45.6167 | 7.6167 | Wikidata SPARQL (CC0-1.0) | [Q34947](https://www.wikidata.org/wiki/Q34947) | [Article](https://en.wikipedia.org/wiki/Champorcher) |
| `vda_102` | Saint-Vincent | Village | 45.75 | 7.65 | Wikidata SPARQL (CC0-1.0) | [Q35436](https://www.wikidata.org/wiki/Q35436) | [Article](https://en.wikipedia.org/wiki/Saint-Vincent,_Aosta_Valley) |
| `vda_103` | Donnas | Wine village | 45.6 | 7.7667 | Wikidata SPARQL (CC0-1.0) | [Q34998](https://www.wikidata.org/wiki/Q34998) | [Article](https://en.wikipedia.org/wiki/Donnas) |
| `vda_104` | Doues | Village | 45.8167 | 7.3 | Wikidata SPARQL (CC0-1.0) | [Q35002](https://www.wikidata.org/wiki/Q35002) | [Article](https://en.wikipedia.org/wiki/Doues) |
| `vda_105` | Pollein | Village | 45.728 | 7.357 | Wikidata SPARQL (CC0-1.0) | [Q35275](https://www.wikidata.org/wiki/Q35275) | [Article](https://en.wikipedia.org/wiki/Pollein) |
| `vda_106` | Gignod | Village | 45.7833 | 7.3 | Wikidata SPARQL (CC0-1.0) | [Q35060](https://www.wikidata.org/wiki/Q35060) | [Article](https://en.wikipedia.org/wiki/Gignod) |
| `vda_107` | Charvensod | Village | 45.7167 | 7.3167 | Wikidata SPARQL (CC0-1.0) | [Q34962](https://www.wikidata.org/wiki/Q34962) | [Article](https://en.wikipedia.org/wiki/Charvensod) |
| `vda_108` | Issime | Walser village | 45.6833 | 7.85 | Wikidata SPARQL (CC0-1.0) | [Q35097](https://www.wikidata.org/wiki/Q35097) | [Article](https://en.wikipedia.org/wiki/Issime) |
| `vda_109` | Jovençan | Village | 45.7156 | 7.2736 | Wikidata SPARQL (CC0-1.0) | [Q35116](https://www.wikidata.org/wiki/Q35116) | [Article](https://en.wikipedia.org/wiki/Joven%C3%A7an) |
| `vda_110` | Morgex | Village | 45.75 | 7.0333 | Wikidata SPARQL (CC0-1.0) | [Q35226](https://www.wikidata.org/wiki/Q35226) | [Article](https://en.wikipedia.org/wiki/Morgex) |
| `vda_111` | Saint-Nicolas | Village | 45.7167 | 7.1667 | Wikidata SPARQL (CC0-1.0) | [Q35404](https://www.wikidata.org/wiki/Q35404) | [Article](https://en.wikipedia.org/wiki/Saint-Nicolas,_Aosta_Valley) |
| `vda_112` | Émarèse | Village | 45.7167 | 7.7 | Wikidata SPARQL (CC0-1.0) | [Q35033](https://www.wikidata.org/wiki/Q35033) | [Article](https://en.wikipedia.org/wiki/%C3%89mar%C3%A8se) |
| `vda_113` | Oyace | Mountain village | 45.85 | 7.3833 | Wikidata SPARQL (CC0-1.0) | [Q35252](https://www.wikidata.org/wiki/Q35252) | [Article](https://en.wikipedia.org/wiki/Oyace) |
| `vda_114` | Pont-Saint-Martin | Village | 45.6 | 7.8 | Wikidata SPARQL (CC0-1.0) | [Q35279](https://www.wikidata.org/wiki/Q35279) | [Article](https://en.wikipedia.org/wiki/Pont-Saint-Martin,_Aosta_Valley) |
| `vda_115` | Pré-Saint-Didier | Village | 45.7639 | 6.9858 | Wikidata SPARQL (CC0-1.0) | [Q35295](https://www.wikidata.org/wiki/Q35295) | [Article](https://en.wikipedia.org/wiki/Pr%C3%A9-Saint-Didier) |
| `vda_116` | Saint-Denis | Village | 45.75 | 7.55 | Wikidata SPARQL (CC0-1.0) | [Q35352](https://www.wikidata.org/wiki/Q35352) | [Article](https://en.wikipedia.org/wiki/Saint-Denis,_Aosta_Valley) |
| `vda_117` | Montjovet | Village | 45.7 | 7.6833 | Wikidata SPARQL (CC0-1.0) | [Q35220](https://www.wikidata.org/wiki/Q35220) | [Article](https://en.wikipedia.org/wiki/Montjovet) |
| `vda_118` | Champdepraz | Village | 45.6833 | 7.65 | Wikidata SPARQL (CC0-1.0) | [Q34927](https://www.wikidata.org/wiki/Q34927) | [Article](https://en.wikipedia.org/wiki/Champdepraz) |
| `vda_119` | Issogne | Village | 45.65 | 7.6833 | Wikidata SPARQL (CC0-1.0) | [Q35113](https://www.wikidata.org/wiki/Q35113) | [Article](https://en.wikipedia.org/wiki/Issogne) |
| `vda_120` | Pontey | Village | 45.7333 | 7.5833 | Wikidata SPARQL (CC0-1.0) | [Q35293](https://www.wikidata.org/wiki/Q35293) | [Article](https://en.wikipedia.org/wiki/Pontey) |
