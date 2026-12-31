# Avenida da Liberdade to Parque da Ponte · 31 December 2026

Partial remake check. The site in `remake/world/manifest.json` is registered
in `remake/src/outdoors.ts`. The two avenue lamp heads publish to the
furniture light grid in `remake/src/scenery.ts`. The walking surface, hedge
and lamp blocks are streamed with the geometry. The separate bench and
decorative lamp draft lacked placement evidence and was left out.

## Original sources at 54735f4

- `src/world/sites/liberdade.js`: the original `u`/`t` frame, `xy`, `at` and axis. The current shared counterpart has the same frame.
- `src/streets/liberdade.js`: `lowerWalks`, `avenueLamp` and `setupLiberdade`; 19 hedge modules, 14 lamp candidates and the original forecourt approach.
- `src/streets/liberdadeBridge.js`: `paintApproaches` and `liberdadeBridge`, including approaches to roads 14946, 14944, 14942 and 14941.
- `src/world/sites/liberdadeBridge.js`: origin `(555.7,742.4)`, `end=26.45`, `west=-12.55`, `east=13.97`, the rise function and 11 span IDs `510031084, 298882886, 1317883992, 1325598222, 1455370655, 1455404424, 1455404426, 1457277290, 1457277291, 1457318219, 1457318220`.
- `src/world/sites/parque.js`, `src/landmarks/parks.js` and relevant church context for the existing coreto, chapel and lake features.

Current consumers and counterparts read included the shared Liberdade/bridge/park sites, `adapters/liberdade.mjs`, `sites/ponte.mjs`, `ponteGarden.mjs`, `ponteLake.mjs`, their tests, `src/outdoors.ts`, `scenery.ts`, `authoring.ts`, `placements.ts`, `models.ts`, `world.ts`, the scenery/planting compilers, navigation, render geometry/surfaces, and the site masonry/finish helpers.

The coreto, chapel, lake, shared bridge deck, carriageway and shared engine are unchanged. Kind-8 footways cannot receive the proposed authored kerb/pavement edits: `canEdge` requires width at least 3.8 m and `fitsPavement` accepts only kinds 2–4. The proposal therefore contains props only.

## Route, owner and road records

Walking endpoints are `(520.6,701.8)` → `(494.8,946.2)`. The router returns the configured main route in both directions. The alternate western coreto loop is also tested in both directions.

Owner: `(541.2,829.8)`, cell `5,8`. The complete new geometry fits the 3×3 neighbourhood at columns `4..6`, rows `7..9`, bounds X `384..576`, Z `672..960`. Final mesh bounds are X `476.659..563.660`, Z `683.245..947.497`.

### Primary walking records

All were `unassessed` when read with `tools/street-progress.mjs`.

| ID | Fingerprint | Width | Use in this phase |
|---:|---|---:|---|
| 14846 | `1d10c3cabd0fc21b` | 1.8 | Avenue approach; park-side edging only. |
| 14848 | `fcf28bd64d7fb43d` | 1.8 | Bridge footway; surface and edging deliberately untouched. |
| 14847 | `48d49c3b4f84d034` | 1.8 | Northern avenue transition; park-side edging only. |
| 16767 | `15fa2f8efb6b35d0` | 1.8 | Crossing approach; no new edging. |
| 16804 | `f9502139904fb365` | 1.8 | Crossing approach; no new edging. |
| 16669 | `c849b4ad742b57df` | 1.8 | Existing crossing/junction loop; no new edging. |
| 9603 | `3c1c3fe794418f10` | 1.5 | Park entrance path; flush edging. |
| 16770 | `cb7eff1530e5c0fb` | 1.8 | Existing kind-9 segment between 9603 and 16769, 2.417 m long. |
| 16769 | `3b59a161d179c7ab` | 1.5 | Continuation after 16770. |
| 9123 | `b21222f7795d85fa` | 1.5 | Main/alternate path fork. |
| 9122 | `55508ee388ab85d7` | 1.5 | Western loop connector. |
| 9121 | `2810270407decab8` | 1.5 | Southern approach. |
| 16771 | `a4bb68ba966f2ee8` | 1.5 | Coreto approach. |
| 7895 | `bc3279721ebf3696` | 1.5 | Coreto loop; openings retained. |
| 7894 | `e156293c10bacbde` | 1.5 | Alternate loop; new edging limited to vertices 12–16. |

### Named, crossing and clearance context

| ID | Fingerprint | Name / role |
|---:|---|---|
| 14944 | `9bfd42605960a982` | Avenida da Liberdade; driving context. |
| 8802 | `0f4f156e8a997e32` | Avenida da Liberdade; one-way bridge pair. |
| 6589 | `34284fa54867c80a` | Avenida da Liberdade; reverse one-way bridge pair. |
| 8801 | `ba565a87e25d2f2a` | Avenida da Liberdade; northern approach. |
| 14941 | `607156cb6d568119` | Largo São João da Ponte; driving endpoint. |
| 14942 | `8d69dd16f562dccf` | Largo São João da Ponte; bridge approach. |
| 14943 | `63d0d929fcf44f07` | Largo São João da Ponte; driving context. |
| 8800 | `deaf89434e363201` | Largo São João da Ponte; context only. |
| 15357 | `cda6c1cd61a8361f` | Largo São João da Ponte; context only. |
| 16662 | `c2c5ce2119eaeea5` | Avenida Doutor Francisco Pires Gonçalves; adjacent crossing context. |
| 14967 | `e4bd0ff6062d86ce` | Kind-8 footway used for lamp clearance. |
| 14939 | `d7811e0bfa4d9328` | Kind-7 cycle record used for lamp/cycle clearance. |
| 16857 | `3cec842d18928bdd` | Kind-7 cycle baseline comparison. |
| 16664 | `cfd94c43bb3176b1` | Kind-7 cycle baseline comparison. |

The existing road crossing at `(563.9,793.6)` remains open. Forward and reverse driving routes both resolve through the one-way bridge pair; neither carriageway nor bridge deck was edited.

## Evidence

### Fresh reference imagery

```sh
npm run refs -- --at 555.7,742.4 --radius 90 --kind any --limit 20
npm run refs -- --at 520,850 --radius 100 --kind any --limit 20
npm run refs -- --at 491.8,937.3 --radius 80 --kind any --limit 20
```

The queries reported 1,165 images (1,070 within 90 m), 1,461 (1,346 within 100 m), and 663 (628 within 80 m), respectively. Ignored artifacts are under `.cache/refs/`.

| Mapillary ID | Frame | Date | Game position | Heading | Evidence used |
|---|---:|---|---|---:|---|
| `2136447493973886` | 00 | 2026-03-21 | `(547.2,743.9)` | 337.7 | Open avenue, mosaic footway, red cycle tracks, carriageway and park edge. |
| `1364933661941435` | 09 | 2026-03-21 | `(557.1,764.9)` | 334.2 | Zebra and red cycle crossing; crossing kept open. |
| `4613074118912727` | 15 | 2026-03-21 | `(562.5,776.6)` | 334.0 | Avenue/park transition and lawn edge. |
| `1041383598802921` | 00 | 2026-03-21 | `(520.1,850.1)` | 266.7 | Park entrance metalwork, broad paths and planting. |
| `1083762810875042` | 08 | 2026-03-21 | `(533.2,851.7)` | 265.5 | Entrance path fork and open walking route. |
| `1630897298686608` | 16 | 2026-03-21 | `(510.4,823.7)` | 68.8 | Avenue edge, park boundary and existing street-light context. |
| `1815316519827937` | 00 | 2026-03-21 | `(461.6,882.1)` | 245.9 | Broad coreto-area paths, benches and traditional lamps; 62.7 m from query centre. |

These are vehicle-mounted panoramas with the bonnet visible. They support corridor-level layout only, not lettering, exact furniture dimensions or fine paving cutwork. No lettering was added. `.cache/refs/terrain-ponte` was not used because its query is outside this corridor.

## Implemented geometry and inferred details

1. The native road layer already supplies the surface on 16770. A first
   version drew a second patch on top, visible at the rounded joins.
   The final site follows the sides and leaves the painted surface and
   walk height to the streamed road.
2. **Edging:** avenue profile 0.055 m high × 0.14 m wide; park profile 0.022 m × 0.12 m. Both start 0.02 m outside the existing walking width, have no collision blocks and are tessellated at 0.5 m to follow sloping terrain. Explicit openings preserve the bridge, `(563.9,793.6)` crossing, junctions and coreto. Record 14848 receives no new surface or edging.
3. **Hedge:** all 19 original modules retain `t=766.8+i*2.138`, box dimensions `1.023 × 1.018 × 2.184` and the original avenue frame. **Inferred adjustment:** `u` is shifted 0.55 m outward to `u=-18.21-.03*(t-766)` because the unadjusted line reduces current footway clearance.
4. **Avenue standards:** only the two original candidates inside the owner neighbourhood are added, at `(541.269201454,683.817269986)` and `(562.709961373,732.177898907)`. The source's 8.314 m pole, upper arm/light, lower globe/bracket and base collision are retained. The other 12 candidates are outside this owner and remain future work.
6. **Final mesh:** 17,248 vertices, 26,076 indices and 21 collision blocks (19 hedges + two lamp bases). Finishes are plain, carved, ashlar, grass and metal.

### Hedge clearance measurements

Exact ring-to-road distances against record 14846:

| Module | Original ring gap | Shifted ring gap |
|---:|---:|---:|
| 0 | 1.0735 m | 1.6232 m |
| 1 | 1.2103 m | 1.7599 m |
| 2 | 1.3470 m | 1.8967 m |
| 3 | 1.4837 m | 2.0334 m |

The current engine radius is 0.36 m, requiring 1.26 m with the footway half-width. A conservative 0.56 m walking radius requires 1.46 m; the original first three modules fail that conservative threshold. The shifted line's minimum gap is 1.6232 m, so every module passes both thresholds and the actual `Walls` test.


## Combined checks

[The avenue](https://www.mapillary.com/app/?pKey=921839097653965) and
[park approach](https://www.mapillary.com/app/?pKey=1724334538643316)
on 21 March 2026 show the red cycle track, patterned footway, tree line
and paved park entrance. Nearby buildings and planting remain approximate.
The owner cell, paving, edge openings, collision, lamp grid and walking
surface are covered in `remake/test/liberdadePonte.test.mjs`.
The original GPS segment from Carandá passed within the restored lamp base.
Moving the bend east by 1 m kept the full line clear. The 1280 × 720 game
views are `phase3-avenue-final.png`, `phase3-park-after.png` and
`phase3-park-link.png` under `.cache/remake/`. The aerial view alone
cannot show the path joint under the canopy. No street approval changed.
