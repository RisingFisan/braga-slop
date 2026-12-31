# Phase 3 · Gualtar–Bom Jesus–Sameiro evidence check, 31 December 2026

Targeted remake-only check of the `hills` exploration route and the two recent
sanctuary decisions. This evidence review is separate from the route and ledger updates.
Original-game approvals are unchanged. All alignments below are inferred game
geometry, unsuitable for navigation, cadastral use or survey measurement.

## Findings

- **Keep the Terreiro das Chagas fingerposts reverted for now.** No fingerpost
  or signpost record was found in the archived sanctuary/hill sources or the
  current eastern remake records. The inspected road-level references and the
  single uphill game view show no fingerpost, but they do not provide a complete
  pedestrian-level inventory of the terrace. An official 2024 journal confirms
  newer interpretive signage at strategic sanctuary points, so this is not proof
  of absence.
- **The Sameiro upper-landing alignment fix is numerically effective.** The old
  line reached a measured 0.56298 m support change at 5 cm sampling, above the
  viewer's 0.55 m limit. The current line's worst measured change over the same
  final approach was 0.05822 m at 1 cm sampling.
- **The regression now detects the previous collision.** A 20 cm stride
  measured just 0.51078 m on the old segment. The test samples at most
  5 cm apart, checks the old cut as a failing control and checks the new
  approach in both directions. All six navigation tests passed.
- The prior [phase3-walks.md](phase3-walks.md) reports the corrected Sameiro
  route walked in both directions. This pass independently checked the numbers
  and focused tests, but did not rerun that browser walk.

## Original and remake records checked

| Subject | Original record at `54735f4` | Current record and consumers checked |
| --- | --- | --- |
| Gualtar campus | `src/landmarks/university.js`: `campus()` at `(2232.23,-991.46)`, angle `-0.04`; Portaria Sul at `(2219,-1016)`, angle `-0.422`; registration at `(2233,-991)` | `remake/world/manifest.json:139` retains the campus/gate anchors and replacement seed `3121703503`; `remake/sites/gualtar.mjs:114-156` builds the sign, gate, barriers and flags; `remake/test/gualtar.test.mjs` checks hosts, elevations and the clear gate lane |
| INL | `src/landmarks/rodovia.js`: `lab=179323275`; connector/service ID `833275198`; curved laboratory and connector builders | `remake/world/manifest.json:144` keeps building `179323275`, replacement `833275198` and the connector ring; `remake/sites/gualtar.mjs:258-325` consumes them |
| Funicular | `src/world/sites/incline.js`: `INCLINE={x:3682.15,z:-520.05,length:hypot(247.75,25.05),rise:116,base:97.86}`; start `(3671.54,-518.85)`, end `(3932.23,-539.28)`; `src/landmarks/funicular.js` supplies the three sections and cars | The same constants remain in `remake/shared/world/sites/incline.js`, exposed through `remake/adapters/incline.mjs`; `remake/sites/elevador.mjs:12-39` derives boarding, aprons and `stationFloor`; `remake/src/outdoors.ts` registers the three owners |
| Bom Jesus and Escadário | `src/landmarks/sanctuaries.js`: Bom Jesus `(3983.8,-523.1)`, angle `1.422`; Escadário origin `(3858,-504)`, angle `1.4222`; Sameiro `(4601.4,905.3)`, angle `1.744`; removed building IDs `146373021` and `146227475`. `src/world/sites/hills.js` defines `HILL_ANGLE=1.4222` and the hill-local transforms | `remake/world/manifest.json:335,351,353` keeps Bom Jesus building `146373021`, the Escadário approach and Sameiro building `146227475`; `remake/sites/sanctuaryApproach.mjs`, `escadaria.mjs`, `bom.mjs` and `sameiro.mjs` are the counterparts |
| Original destination pins | `src/world/places.js`: Bom `(3947,-517)` looking at `(3984,-523)`; stairs `(3847,-502.4)` looking at `(3917,-512)`; funicular `(3671.54,-518.85)`; Sameiro `(4565,924)` looking at `(4609,906)`; INL `(2066.4,-510.8)` looking at `(2136.6,-550.4)` | Current `centre.sights` uses inferred gameplay endpoints, not these original pins verbatim. `remake/src/navigation.ts:35-44` anchors each sight at the final walk point and derives its facing from `lookAt` |

The current route is `explorationRoutes.hills` at
`remake/world/manifest.json:526`:
`campus → inl → elevador → escadaria → bom → sameiro`.
`remake/src/exploration.ts` resolves the stops and `remake/src/navigation.ts`
computes each leg. Computed outbound graph lengths were:

| Leg | Graph length | Specific check |
| --- | ---: | --- |
| campus → INL | 659.2 m | Connects the current explicit-turn approaches |
| INL → lower funicular | 2,476.6 m | Long eastern approach; not a continuous visual audit |
| lower funicular → Escadário pin | 354.6 m | Ends at the circular court `(3796.673,-494.819)` |
| Escadário → Bom Jesus | 305.5 m | Includes Terreiro `(3858,-504)` and the stair summit `(3931.185,-514.956)` |
| Bom Jesus → Sameiro | 1,836.6 m | Includes the corrected crossing `(4579,896) → (4579,905)` and ends at `(4564.41,925.22)` |

These are `directions()` graph results, not new pedestrian traversals. The
reverse legs also resolve. `remake/tools/walk-routes.mjs hills` is the existing
real-control browser check; it was not run in this read-only pass.

## Sameiro upper landing: measured evidence

The working manifest replaces the single `HEAD` waypoint `[4574,899]` with
`[4579,896]` and `[4579,905]` between `[4582,887]` and `[4566,925]`; see
`remake/world/manifest.json:609`. The prior note identifies the old failure near
`(4575.65,896.55)`.

I sampled `sameiroFloor(x,z) ?? grade(grid,x,z)` using the actual compiled grid
from `importCity().metadata.grid`. Values below are the worst measured adjacent
sample changes over the final six waypoints at each spacing; they are sampling
results, not a claim about an unsampled continuous supremum.

| Alignment | 20 cm samples | 5 cm samples | 1 cm samples |
| --- | ---: | ---: | ---: |
| `HEAD` final approach | 0.51078 m | **0.56298 m** | 0.56168 m |
| Current final approach | 0.08203 m | 0.05791 m | 0.05822 m |

The old 5 cm maximum occurred at approximately `(4575.6332,896.5502)`, hill-local
`(s=171.2474,t=-3.5550)`, where the line crossed the stair side. On the current
crossing `(4579,896) → (4579,905)`, 0.1 m sampling found 73 samples supported by
`sameiroFloor`, from `(4579,897.2)` at `387.27435 m` through `(4579,904.4)` at
`387.33051 m`; local transverse coordinates ran from `t=-3.5148` to `t=3.5702`.

The support path is shared rather than a collision-only patch:

`compiler/districtTerrain.mjs` → `fitSameiro()` → compiled grid;
`src/world/ground.ts:20-24` → `sameiroFloor()` for non-driving upper support →
`src/viewer.ts` `pavementFloor()` / `walkFloor()` and ambient `footpath()`.
`src/outdoors.ts:46-52` registers the three mesh owners `45,8`, `46,9`, `47,9`.
`compiler/import-city.mjs:85-88` retires the matching imported path surfaces in
`sameiroPaths` so the bespoke walking surface is not duplicated.

`remake/test/sameiroSteps.test.mjs` separately sweeps the stair centreline in
both directions and checks every section edge, tread and terrain clearance.
`remake/test/navigation.test.mjs` now covers the old and current alignments.

## Visual evidence inspected

Headings below are the provider's image-centre compass bearings. `toward` is the
bearing from the camera to the queried feature; it is included to remove ambiguity.
Cache timestamps for game captures are UTC file modification times, not surveyed
photo dates.

| Place | Source, date, camera and viewing direction | Confirmed visible fact and limit |
| --- | --- | --- |
| Gualtar approach | Mapillary **753305813444297**, flat, **2024-03-24**, camera `(2258.9,-925.9)`, heading **243.1°**, toward campus **337.8°**; [08.jpg](../.cache/refs/refs-2232--991-r100/08.jpg) | Shows the roundabout/road, grass verge, lamp and a distant large building. It does not show Portaria Sul or the campus sign at pedestrian range. |
| INL approach | Mapillary **1266226515546961**, pano, **2026-03-21**, camera `(2113,-606.2)`, centre **244.8°**, toward INL **156.2°**; [00.jpg](../.cache/refs/refs-2141--543-r100/00.jpg) | Shows a palisade fence, flags, a shared path and the road. It does not establish the curved glass entrance or connector details. |
| Terreiro/portal, near view | Mapillary **4441125412573047**, flat, **2019-06-20**, camera `(3854.6,-499.9)`, heading **203.3°**, toward Terreiro **39.5°**; [00.jpg](../.cache/refs/terreiro-flat-all/00.jpg) | Shows rough arch voussoirs, a plain light cheek, black/yellow hazard panels, the chapel roof and serpent column above the wall. No fingerpost is visible in this road-level frame; the terrace itself is not inventoried. |
| Terreiro/portal, opposite approach | Mapillary **3960366907365390**, flat, **2019-06-20**, camera `(3861.4,-510.9)`, heading **212.0°**, toward Terreiro **206.2°**; [01.jpg](../.cache/refs/terreiro-flat-all/01.jpg) | Shows the other road approach, arch, plain cheeks, hazard panels and serpent column. Again, no terrace-level sign inventory is available. |
| Terreiro/portal, newer pano | Mapillary **1254449765777280**, pano, **2024-12-08**, camera `(3839.2,-512)`, centre **203.9°**, toward Terreiro **113.1°**; [00.jpg](../.cache/refs/refs-3858--504-r100/00.jpg) | Shows the portal, plain rendered walls, chapel mass, road bollards and hazard markers. It is vehicle-mounted and below the terrace, so it cannot settle fingerpost presence on the upper paving. |
| Terreiro uphill game view | Remake capture [bom-virtudes-before.png](../.cache/remake/east3/bom-virtudes-before.png), cache timestamp **2026-12-31T15:22:12.063Z**; camera `(3845.14,-502.08)`, heading **81.49°**, pitch **13°** from `remake/tools/capture-options.mjs:41` | Shows the central fountain, white zigzag parapets, statues and planting. No fingerpost is visible in this single uphill “before” frame; it is not a current both-direction approval. |
| Sameiro repaired crossing, nearest returned reference | Mapillary **1069717898233079**, pano, **2024-11-17**, camera `(4688.7,847.9)`, centre **161.9°**, toward crossing **244.7°**, **121.2 m** away; [00.jpg](../.cache/refs/refs-4579-900-r140/00.jpg) | Shows the road, trees and distant sanctuary buildings. It does not resolve the upper stair edge, crossing support or furniture. The exact-crossing query returned **0 images within 80 m**. |

Also inspected: [phase3-sameiro-crossing.png](../.cache/remake/phase3-sameiro-crossing.png)
(cache timestamp `2026-12-31T15:33:04.566Z`) is an aerial layout view with no
recorded heading; it cannot establish foot height. [axis-sight-sameiro.png](../.cache/remake/axis-sight-sameiro.png)
and [axis-sight-escadaria.png](../.cache/remake/axis-sight-escadaria.png) are
third-person arrival views cached at `2026-12-31T15:48:36.697Z` and
`2026-12-31T15:48:35.500Z`; their exact camera metadata was not recorded, so they
are not used here as directional proof.

### Public-web follow-up

- The [official Bom Jesus journal, 1 October 2024, PDF page 7](https://bomjesus.pt/wp-content/uploads/2024/10/Jornal-Bom-Jesus-Out-24_net.pdf)
  ([local study copy](../.cache/refs/web/bom-journal-2024-10.pdf)) says the new
  interpretive signage uses QR codes and is installed at strategic points near
  the basilica entrance and in other relevant sanctuary spaces. The extracted
  text does not name **Terreiro das Chagas**. It confirms that signage exists,
  but does not establish a fingerpost at this terrace or justify restoring one.
- Wikimedia file **Braga, Escadaria do Bom Jesus (6241163469).jpg**, by Arian
  Zwegers, **30 May 2008 19:14 EXIF**, was opened and inspected at 1280×960:
  [public file page](https://commons.wikimedia.org/wiki/File:Braga,_Escadaria_do_Bom_Jesus_(6241163469).jpg),
  [local study image](../.cache/refs/web/bom-6241163469.jpg). Its composition
  looks uphill along the straight flight towards the zigzag, but exact camera
  coordinates and heading are unavailable, so that direction is inferred. It
  shows the serpent columns, white parapets and chapels; no fingerpost is
  visible at this distance, which still is not a terrace inventory.
- Wikimedia file **Escadórios Bom Jesus do Monte Braga 04.jpg**, by GualdimG,
  **19 June 2014 17:13:30**, was also inspected: [public file page](https://commons.wikimedia.org/wiki/File:Escad%C3%B3rios_Bom_Jesus_do_Monte_Braga_04.jpg),
  [local study image](../.cache/refs/web/bom-escadorios-04.jpg). It shows a
  terrace, equestrian statue and gardens, but its exact camera location and
  direction were not established; it is not used as Terreiro evidence.
- The Braga TV signage article blocked automated reading. The tourism portal
  returned a verification page and the Dreamstime Sameiro image download failed.
  No Sameiro public-web photograph was verified, and search snippets were not
  treated as visual evidence.

## Missing views needed

1. **Terreiro das Chagas terrace:** pedestrian views at `(3858,-504)` facing
   **81.49°** uphill into the first zigzag and **261.49°** downhill along the
   straight approach. Add side views toward the two chapel platforms
   (**171.49°** and **351.49°**) if they are needed to settle furniture. These
   views must show the upper paving and any sign bases, not only the road portal.
2. **Sameiro corrected crossing:** at `(4579,896)` face **180°** toward
   `(4579,905)`; at `(4579,905)` face **0°** back. Include the stair edge and the
   support transition around `(4579,897.2)–(4579,904.4)`. An east-facing side
   view from about `(4567,900)`, heading **90°**, would show the old failure area
   near `(4575.65,896.55)` and the new crossing in profile.
3. **Route endpoints:** Portaria Sul at `(2219,-1016)` facing the campus sign
   about **151.7°**, with the reverse view; INL from `(2126,-518)` facing its
   entrance about **31.0°**, with the reverse view. Current cached frames do not
   cover these thresholds closely enough for visual approval.

## Snapshot IDs and ledger state

The following are the key records inspected, not a claim that every polyline on
the 5.6 km route has been audited. “Nearest” is a spatial association only.

| Feature | Snapshot road IDs and records | State on 2026-12-31 |
| --- | --- | --- |
| Campus pin/gate | **1824** kind 4, 4.4 m, nearest to campus pin at 8.27 m; **7857** kind 4, 4.4 m, nearest to gate at 10.25 m | Both `unassessed` / `unassessed` |
| INL pin/building | **4262** kind 4, 4.4 m, nearest to pin at 7.83 m; **4259** kind 4, 4.4 m, nearest to building at 7.12 m | Both `unassessed` / `unassessed` |
| Lower funicular | **15914** unnamed kind 8, 1.8 m, `(3672.9,-519.2) → (3680.4,-519.8)` | `unassessed` / `unassessed` |
| Estrada portal | **13270** `Estrada de Bom Jesus`, kind 1, 6.8 m; 2.92 m from the 2024 pano camera | `unassessed` / `unassessed` |
| Terreiro footways | **16271**, **16272**, **15036**, **15044**, `Escadórios do Bom Jesus`, kind 8, 1.8 m | All `unassessed` / `unassessed` |
| Bom summit/pin | **11443** kind 9 and **15062** kind 8 at the summit; **7701** unnamed kind 8 at the church pin | All `unassessed` / `unassessed` |
| Corrected Sameiro crossing | **10201** kind 6, 5.8 m, `(4577.7,900.3) → (4591.7,903)`; **10202** kind 9, 1.8 m, `(4574.1,899.7) → (4577.7,900.3)`; **20655** kind 8, 1.8 m through `(4574.1,899.7)` | All `visual=queued`, `behaviour=active`; notes cite [phase3-walks.md](phase3-walks.md) |
| Older front/final pin | **10205** kind 6 and **10206** kind 9 near `(4560.8,897.3)`; **20642** kind 8 near `(4564.41,925.22)` | All `unassessed` / `unassessed` |

No record was marked `review` or `done` by this pass.

## Checks run

- `node tools/street-progress.mjs`, plus filtered reports for the named roads and
  every key ID above.
- `node --test --test-concurrency=1 remake/test/sameiroSteps.test.mjs remake/test/sameiro.test.mjs remake/test/escadaria.test.mjs remake/test/exploration-routes.test.mjs` — **17/17 passed**.
- `node --test --test-concurrency=1 remake/test/navigation.test.mjs` — **6/6 passed**.
- `node --test --test-concurrency=1 remake/test/stairWalking.test.mjs remake/test/sanctuary.test.mjs remake/test/sanctuary-verge.test.mjs` — **19/19 passed**.
- `node --test --test-concurrency=1 remake/test/gualtar.test.mjs remake/test/bom.test.mjs remake/test/elevador.test.mjs` — **23/23 passed**.
- Independent `HEAD`-versus-working-manifest grade sampling and outbound/reverse
  `directions()` traces as detailed above.
- `npm run refs` queries at Gualtar, INL, Terreiro, Bom Jesus, Sameiro and the
  exact corrected crossing; thumbnails and `candidates.json` were refreshed only
  in ignored `.cache/refs/`.
- Public-web follow-up found and inspected the official 2024 signage journal and
  two dated Wikimedia stair images. Blocked or failed lookups are recorded above;
  no search snippet was used as visual proof.

The integrated browser check walked every leg in both directions
after the landing adjustment. See [the route notes](phase3-walks.md).
Ledger states above describe the initial inspection. The remake entries
now record the route check separately from visual approval. No fingerposts
were added. Check additional pedestrian-level sources online before
requesting missing angles.

## Remaining visual evidence

The cache, Mapillary and public web searches did not establish the entire
Terreiro signage inventory or exact heights at the Sameiro upper landing.
The useful views are the two directions along the terrace at (3858,-504),
81.49° and 261.49°, and the landing from (4579,896) facing south and
(4579,905) facing north. No lettering or fingerposts were inferred.
The [route evidence](phase3-walks.md) records the integrated uphill and
downhill browser walks. Leave visual approval open.
