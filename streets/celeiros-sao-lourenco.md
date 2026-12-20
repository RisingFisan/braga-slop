# Avenida de São Lourenço (EN 14 north–central, Celeirós) · 2026-12-19

Audit and first improvement pass covering **16 packed road records** along
EN 14 in Celeirós, from the northern approach at (−2027.7, 3540.7) south
through roundabout 5349 (−1993.8, 3646.1), the 2+1 bridge over Rio Este
(−2044, 3822.8 to −2047.2, 3850.4) and S. Lourenço II bus stops
(−2086.1, 3994.6 / −2099.8, 3991.4) down to (−2173.5, 4190.3) just north of
the central Celeirós roundabout.

> This stylised reconstruction is unsuitable for navigation, cadastral use or
> survey measurement.

## Assigned road IDs

| ID | Fingerprint | Packed name | Kind / Width / Flags | Endpoints |
| --- | --- | --- | --- | --- |
| 8367 | `dd0e38f77454ad3c` | Avenida de São Lourenço | k=1 w=6.8 f=0 | (−2014.6, 3620.3) → (−2027.7, 3540.7) |
| 2148 | `50d998ce33c491e1` | Avenida de São Lourenço | k=1 w=3.6 f=1 | (−1991.3, 3646.5) → (−2014.6, 3620.3) |
| 2146 | `c20bcd37666d2ff2` | Avenida de São Lourenço | k=1 w=3.6 f=1 | (−2014.6, 3620.3) → (−2015.6, 3659.9) |
| 5349 | `1d709d6a1db7f243` | Avenida de São Lourenço | k=1 w=9.0 f=9 | (−1993.8, 3646.1) → (−1993.8, 3646.1) |
| 2147 | `7f8f88d441e4054a` | Avenida de São Lourenço | k=1 w=3.6 f=1 | (−2017.6, 3677.7) → (−2028.0, 3719.6) |
| 2149 | `4e711fca14a182a1` | Avenida de São Lourenço | k=1 w=3.6 f=1 | (−2028.0, 3719.6) → (−1993.2, 3696.2) |
| 3100 | `2bc92b7800fe6a7f` | Avenida de São Lourenço | k=1 w=6.8 f=0 | (−2042.1, 3806.9) → (−2028.0, 3719.6) |
| 13498 | `b6da8dae766dde9b` | Avenida de São Lourenço | k=1 w=9.9 f=0 | (−2044.0, 3822.8) → (−2042.1, 3806.9) |
| 8401 | `b8e81e250c866b1b` | Avenida de São Lourenço | k=1 w=9.9 f=0 | (−2047.2, 3850.4) → (−2044.0, 3822.8) |
| 13317 | `903b9667fcc9de7b` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2053.5, 3881.0) → (−2047.2, 3850.4) |
| 3102 | `2d38eca041de11c0` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2070.0, 3934.6) → (−2053.5, 3881.0) |
| 8398 | `59c747bb3766ac23` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2096.6, 4000.3) → (−2070.0, 3934.6) |
| 8397 | `5be884e42b2debb2` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2107.0, 4026.1) → (−2096.6, 4000.3) |
| 8396 | `7a138531d649f942` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2115.9, 4048.0) → (−2107.0, 4026.1) |
| 8395 | `11061aa082c26e06` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2145.4, 4121.2) → (−2115.9, 4048.0) |
| 8399 | `34bfa94c4a9d2d77` | Avenida São Lourenço | k=1 w=6.8 f=0 | (−2173.5, 4190.3) → (−2145.4, 4121.2) |

## Mapillary evidence

Existing thumbnails and metadata were reused from
`.cache/refs/celeiros-sao-lourenco/{north,roundabout,mid,stops,south}/` along
with four zoomed crops in `.cache/refs/celeiros-sao-lourenco/zoom-*.png`.
Recover candidates via `npm run refs -- --at <x,z> --radius 80 --kind any`.

| Folder & target | Date | Inspected frame IDs & heading | Evidence observed |
| --- | --- | --- | --- |
| `north` (−2020, 3590) | 2024-08-28 | `874024180821599` (173.3°), `1315222802792261` (172.4°), `928524762650381` (175.4°) | Asymmetric centreline (solid southbound / dashed northbound), solid white edges, west rock outcrop with ivy/hedge and low walls, east sett aprons and dark slat fences. |
| `roundabout` (−1994, 3646) | 2024-08-28 | `1293963765320619` (179.1°), `514796214477888` (180.9°), `2426144417577704` (175.2°) | Wide zebra across both north slips, white chevron splitter island, blue keep-right disc on black/yellow striped post, southbound yield bar, grass island with perimeter trees. |
| `mid` (−2045, 3830) | 2019-08-15 | `1171071536705299` (8.0°), `777239706312760` (190.3°), `371344110976053` (189.0°), `1011218749623946` (8.1°), `523930218616314` (187.0°), `933766814073725` (11.5°) | 2+1 deck (1 NB, 2 SB) with double solid centreline and dashed SB divider; yellow vertical-bar bridge parapets and galvanized W-beam guardrails on both sides; south-end zebra; east-side `40` + yield sign north of bridge; east deciduous tree row and west conifer pair on `3100`. |
| `stops` (−2093, 3995) | 2019-08-15 | `232247165335958` (21.0°), `313593180124049` (204.7°), `1310761795992794` (204.8°), `493835938698802` (20.5°), `765131857529300` (20.6°), `303551104562675` (203.7°) | Double solid white centreline (double-dashed across crossing), dashed edge lines at lay-bys; iconic curved white concrete S. Lourenço II shelter (`0480`) with circular side portholes, integrated bench, crest emblem and litter bin; yellow billboard north of shelter; tall west-side stone retaining wall with wire fence south of Rua do Outeiro; rear slatted directional board east of `8397`. |
| `south` (−2145, 4120) | 2019-08-15 | `298928261910145` (21.7°), `810762599856556` (199.2°), `914324619151308` (23.8°), `772997353400893` (200.2°), `421251739044056` (200.1°) | Double solid white centreline, dashed white edge lines along both parking/shop bays, leafy west-side verge trees, tall Araucaria/Norfolk pine on east side, `JAS` and `RESTAURANTE` vertical pylons. |

### Zoomed signage checks (no invented copy)

- `zoom-stops-billboard.png`: `"ANUNCIE"` / `"AQUI"` clearly legible on yellow; upper brand line, phone number and URL are blurry and omitted.
- `zoom-south-jas.png`: `"JAS"` clearly legible inside green framed box; subtitle, phone and website are blurry and omitted.
- `zoom-south-restaurante.png`: vertical `"RESTAURANTE"` clearly legible beside red trim; top red logo wordmark is blurry and omitted.
- `zoom-south-leve.png`: `"LEVE 2 PAGUE 1"` is mounted on a parked car's roof box (not fixed street furniture), so omitted.
- S. Lourenço II crest inside shelter `0480` and rear slatted directional board east of `8397`: no legible wording, modelled without text.

## Baseline captures inspected

Reviewed existing 1280×720 baseline shots in `.cache/capture/celeiros-sao-lourenco/`:

- `before-roundabout-aerial.png`, `before-ref-roundabout.png`, `before-roundabout-north.png`: empty green nose between `2148`/`2146`, missing chevron hatching and keep-right bollard; generic dashed centreline on `8367`.
- `before-bridge-aerial.png`, `before-bridge-close.png`, `before-bridge-on.png`, `before-ref-bridge-n.png`: Rio Este cut (`8400`/`9311`) exposes an unguarded drop right beside the `8401` deck edge; yellow bridge parapets and galvanized W-beam guardrails were completely missing; `40` + yield and pedestrian warning triangle missing.
- `before-stops-aerial.png`, `before-stops-close.png`, `before-stops-south.png`, `before-ref-stops-n.png`: generic dark-grey shelter box at S. Lourenço II (`0480`) instead of the curved white concrete porthole shell; generic dashed centreline; missing billboard, blank slatted directional board and west retaining wall with wire fence.
- `before-south-aerial.png`, `before-ref-south-n.png`: generic single dashed centreline across `8395`/`8399`, missing dashed side-bay edge lines, missing `JAS`/`RESTAURANTE` pylons, west verge trees and east Araucaria.
- `before-north-south.png`, `before-north-north.png`: generic dashed centreline on `8367`, missing west rock outcrop/hedge bank.

## Implemented improvements

Shared pure world layout in [`src/world/sites/celeiros/saoLourenco.js`](../src/world/sites/celeiros/saoLourenco.js)
and rendering in [`src/streets/celeiros/saoLourenco.js`](../src/streets/celeiros/saoLourenco.js):

1. **Surveyed lane markings** across all 11 main carriageways (`8367`, `3100`, `13498`, `8401`, `13317`, `3102`, `8398`, `8397`, `8396`, `8395`, `8399`):
   - `8367`: solid southbound (−u) + dashed northbound (+u) centreline, solid edges, and southbound yield bar before the roundabout zebra.
   - `13498`/`8401`: double solid centreline separating 1 northbound (+u) and 2 southbound (−u) lanes, dashed southbound divider, solid edges.
   - `3100`/`13317`: double solid centreline and solid edges.
   - `3102`/`8398`/`8396`/`8395`/`8399`: double solid centreline and dashed lay-by edge lines; `8397` double-dashed across the crossing/junction.
2. **Roundabout 5349 north splitter island**: painted white chevron hatching across the asphalt nose between `2148` and `2146`, plus blue keep-right arrow sign on black/yellow striped bollard post (solid collider).
3. **Bridge over Rio Este (`8401`/`13498`)**: yellow vertical-bar steel parapets with deep concrete plinths over the river cut (`u = ±6.28`) and galvanized W-beam steel guardrails (`u = ±5.14`) along both sides, keeping all 3 lanes, both footways (`u = ±5.72`) and the south-end zebra clear; east-side `40` + yield sign north of bridge and pedestrian warning triangle south of bridge.
4. **North approach (`8367`)**: west-side granite rock outcrop/bank capped with hedge/shrubbery, set back clear of carriageway and parking.
5. **S. Lourenço II (`ref: 0480`)**: suppressed generic dark-grey shelter/bench/bin in `bounds(w)` before `addresses(w)` runs (retaining stop pole/flag and bus boarding); replaced with curved white concrete arched shell shelter, circular porthole windows with collars, integrated bench, unlettered blue crest emblem, side litter bin and paved pad connecting to the east footway.
6. **S. Lourenço II corridor details**: east-side `"ANUNCIE AQUI"` yellow billboard (no blurry phone/url), east-side blank slatted twin-post directional board south of Rua do Outeiro zebra, and west-side tall stone retaining wall with galvanized wire top fence starting clear of Rua do Outeiro.
7. **South stretch (`8395`/`8399`)**: west-side `"JAS"` vertical monolith sign (no blurry small print), east-side vertical `"RESTAURANTE"` pylon sign (unlettered red emblem crown), 12 verified unpaved-verge street trees (5 east deciduous + 2 west conifers on `3100`, 5 west deciduous on `8395`/`8399`), and east-side tall Araucaria/Norfolk pine at (−2144.0, 4142.9).

## Behaviour verification

Run via `node --test tests/celeiros-sao-lourenco.test.mjs tests/architecture.test.mjs` and `npm run lint`:

| Check | Result |
| --- | --- |
| Foot & car routing + obstruction across all 16 road IDs (respecting `flags & 1` one-ways on `2146`, `2147`, `2148`, `2149`, `5349`) | Pass |
| Bridge `8401`/`13498` 3-lane asphalt clearance, solid parapets & guardrails, clear footways between guardrail and parapet | Pass |
| Simulated car (`MODELS[0]`, 6 m/s, 150 ticks) traversing `8401`+`13498` northbound (+3.3), southbound inner (−1.65) and southbound outer (−3.3) | Pass (>10 m each) |
| S. Lourenço II (`0480`) generic shelter suppressed (`bus.shelter === false`), pole kept, custom shell/bench/bin solid, front & east footway clear | Pass |
| Lane markings render cleanly across tile boundaries with finite coordinates on all 11 painted carriageways | Pass |
| All signs, walls, banks have matching colliders; all 12 trees + Araucaria sit on unpaved ground out of water; all 8 sites emit finite geometry | Pass |
| Architecture import-graph & pure-world tests (`tests/architecture.test.mjs`) | Pass (3/3) |
| Lint (`npm run lint`) | Pass (419 modules, 0 unused imports) |

## Post-build capture commands for coordinator

After `npm run build`, validate at 1280×720:

```sh
npm run capture -- --at -2016,3608 --heading 174 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-north-south.png
npm run capture -- --at -2013,3622 --heading 180 --pitch -8 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-splitter-south.png
npm run capture -- --at -1996,3654 --aerial 85 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-roundabout-aerial.png
npm run capture -- --at -2045,3832 --aerial 70 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-bridge-aerial.png
npm run capture -- --at -2048,3855 --heading 7 --pitch -4 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-bridge-north.png
npm run capture -- --at -2043,3807 --heading 187 --pitch -4 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-bridge-south.png
npm run capture -- --at -2091,4004 --heading 22 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-stops-north.png
npm run capture -- --at -2093,3995 --aerial 65 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-stops-aerial.png
npm run capture -- --at -2102,4008 --heading 202 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-stops-south.png
npm run capture -- --at -2146,4122 --heading 22 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-south-north.png
npm run capture -- --at -2120,4055 --heading 202 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-south-south.png
npm run capture -- --at -2135,4095 --aerial 95 --size 1280x720 --out .cache/capture/celeiros-sao-lourenco/after-south-aerial.png
```

## Gaps and missing imagery needed from the user

1. **No post-build visual captures yet** (deferred to coordinator build step).
2. **Latest imagery south of roundabout 5349 is from 2019-08-15** (no 2024+ Mapillary panos or flat passes cached for `mid`, `stops`, or `south`).
3. **South slip lanes `2147` and `2149`** lack direct close-up reference views in the existing cache; please supply ground-level photos looking south through the roundabout exit and north from the `3100` approach.
4. **Northbound views of `8367` and `5349`** are not among the 2024-08-28 flat shots inspected (`north/` and `roundabout/` face southbound).
5. **Front face of the twin-post directional sign** east of `8397` (south of Rua do Outeiro zebra): only the slatted rear is visible in `stops/01, 03, 07`; a northbound close-up would allow verified destination lettering.
6. **West-side S. Lourenço II stop flag (`0479`) and adjacent driveway kerbs** need a closer 2024+ side view.
7. **Individual building façade details** (including apartment block `443414998`, east commercial row on `8395`/`8399`, and roundabout-side structures) remain procedural until dedicated façade photos are reviewed.
8. **Adjacent street note:** during initial test runs a sibling edit briefly broke `src/world/sites/celeiros/ponteDasTraves.js` import depth (`../../core/math.js`); it had resolved by the final green test and lint run.
