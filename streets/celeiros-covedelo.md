# Avenida do Covedêlo (EM 569, Celeirós) · 2026-12-19

Covers all ten packed road IDs of **Avenida do Covedêlo** (930.04 m total),
running west-north-west from the central Celeirós EN 14 roundabout
`(−2212.5, 4205.4)` across bridge `3965` to Rua Senhora da Graça
`(−2916.8, 3616.7)` on the Aveleda border.

| ID | Fingerprint | Kind / Width / Flags | Station (m) | Length (m) | Endpoints |
| --- | --- | --- | --- | --- | --- |
| 9937 | `27bd1fe5fc3de54b` | k=2, w=6.8, f=0 | 0.0–8.6 | 8.61 | (−2219.2, 4200.0) → (−2212.5, 4205.4) |
| 13499 | `ac53fd202689b3d9` | k=2, w=6.8, f=0 | 8.6–138.1 | 129.45 | (−2324.9, 4125.3) → (−2219.2, 4200.0) |
| 13500 | `aeba7aeda3a4fc50` | k=2, w=6.8, f=0 | 138.1–199.1 | 61.08 | (−2375.1, 4090.5) → (−2324.9, 4125.3) |
| 3966 | `a1baef18caafd763` | k=2, w=6.8, f=0 | 199.1–340.8 | 141.66 | (−2461.3, 3980.0) → (−2375.1, 4090.5) |
| 15806 | `e4feab26d2cf6340` | k=2, w=6.8, f=0 | 340.8–374.2 | 33.44 | (−2488.1, 3960.0) → (−2461.3, 3980.0) |
| 3965 | `497718d13e18c727` | k=2, w=6.6, f=2 (bridge) | 374.2–388.1 | 13.90 | (−2499.4, 3951.9) → (−2488.1, 3960.0) |
| 16548 | `3361e8e875c1f174` | k=2, w=6.8, f=0 | 388.1–431.7 | 43.55 | (−2534.7, 3926.4) → (−2499.4, 3951.9) |
| 5337 | `960bd51d5a60b195` | k=2, w=6.8, f=0 | 431.7–464.2 | 32.57 | (−2558.2, 3903.9) → (−2534.7, 3926.4) |
| 5441 | `cba2fd9dadf5ce4d` | k=2, w=6.6, f=0 | 464.2–725.4 | 261.19 | (−2742.9, 3720.1) → (−2558.2, 3903.9) |
| 1052 | `daec0d29ab6620f6` | k=2, w=6.6, f=0 | 725.4–930.0 | 204.60 | (−2916.8, 3616.7) → (−2742.9, 3720.1) |

## Street evidence

All corridor imagery cached in `.cache/refs/celeiros-covedelo/` is Mapillary
flat imagery from **4 June 2016** (westbound only, headings 289°–323°), plus
two roundabout frames from **2 June 2018**. Recover via `npm run refs --` at
the target coordinates listed below; never store tokens or photos in git.

| Road ID | Frames inspected | Date / Bearing | Evidence & limits |
| --- | --- | --- | --- |
| 9937 | `east/00.jpg` (`296944328684487`), `east/01.jpg` (`2804617843120975`) | 2018-06-02 · 215°–217° (oblique) | Roundabout exit throat seen across EN 14 roundabout (~84 m). No direct close-up or eastbound frame. |
| 13499 | None (`eastmid/candidates.json` empty) | — | **Missing**: zero street-level frames. Generic markings retained. |
| 13500 | None | — | **Missing**: zero street-level frames. `centreOnly` paint inferred from 15806–1052. |
| 3966 | None (`bridge/03.jpg` `297824058468990` looks north up Rua da Cachada) | — | **Missing**: zero frames along carriageway. `centreOnly` paint inferred from 15806–1052. |
| 15806 | `bridge/01.jpg` (`1466263897056812`), `bridge/03.jpg` (`297824058468990`) | 2016-06-04 · 308° / 357° | Westbound approach to bridge 3965, centre dashes only, no continuous edge lines, concrete posts & railings. Eastbound missing. |
| 3965 | `bridge/00.jpg` (`1960597174104984`), `bridge/00-right.png`, `bridge/01-left.png` | 2016-06-04 · 298° | Steel X-braced parapet panels between heavy concrete end posts, narrow footway, centre dashes only. Eastbound missing. |
| 16548 | `bridge/02.jpg` (`1367194003659539`), `bridge/04.jpg` (`138099461564346`) | 2016-06-04 · 303°–305° | Westbound exit from bridge, centre dashes only. Eastbound missing. |
| 5337 | `bridge/05.jpg` (`1140006876462688`), `bridge/06.jpg` (`934868337326562`), `bridge/06-signs.png`, `bridge/05-pylon.png` | 2016-06-04 · 300°–306° | NE retaining wall + clipped hedge, `A 11` blue right-arrow sign with convex mirror above and two untexted direction plates below, centre dashes only. Eastbound missing. |
| 5441 | `bridgewest/00–09`, `west/00–07`, `west/05-30.png`, `west/05-right.png`, `west/07-right.png` | 2016-06-04 · 299°–324° | SW sponsor pylon (untexted colour bands, illegible 2016 print), NE retaining wall transitioning hedge → white rail → chain-link, SW low stone wall + iron fence, two palms, blue `30` end-of-zone-30 sign (diagonal slash bottom-left → top-right) before Rua São Judas Tadeu, centre dashes only. Eastbound missing. |
| 1052 | `westmid/00`, `farwest/00–05` (`244567614085680`, `291066625905294`, `822370498361976`, `500137584368578`, `756815988352638`, `753136365565760`, `820984425499749`) | 2016-06-04 · 289°–307° | NE low rubble granite field wall, SW plinth and low stone/iron wall runs, field trees, centre dashes only. Eastbound missing. `Aveleda` boundary plate visible on `farwest/02.jpg` left side not yet modelled. |

### Missing views requested from the user
1. **13499, 13500, 3966** (EN 14 roundabout approach to Rua da Cachada): both westbound and eastbound street-level photos showing road markings, kerbs, walls, signage and building frontages.
2. **9937** (EN 14 roundabout mouth): close-up eastbound and westbound views of lane markings and kerbs.
3. **15806, 3965, 16548, 5337, 5441, 1052**: eastbound (reverse) views and any imagery newer than June 2016 (plus zoomed views of the municipal sponsor pylon at `s=471` and the two small plates below `A 11` if lettering is desired).

## Audit findings and fixes

Files modified / added:
- `src/world/sites/celeiros/covedelo.js`
- `src/streets/celeiros/covedelo.js`
- `tests/celeiros-covedelo.test.mjs`

Issues found during audit and fixed:
1. **Bridge `3965` X-bracing sagged into creek (`routeHeight` bug).** `routeHeight()` destructured `{ax, az, bx, bz, len}` from `route.segments`, which actually expose `{a, b, len}` with `a.x, a.z, b.x, b.z`. That evaluated `t = NaN` and fell back to `w.height(x, z) + 0.04`, dropping mid-span X-brace beams by up to **0.29 m** below the bridge deck. Fixed to interpolate `a.h → b.h` using `a.x/a.z` and `b.x/b.z`, with brace span matched to the generic parapet (`0.46–1.04 m`).
2. **Invisible Zone 30 sign collider (`signs.zone30.s` missing).** `drawZone30` was gated by `signs.zone30.s >= from && signs.zone30.s < to`, but `signs.zone30` had no `s` property (`undefined`), so the pole collider existed at `(−2611.43, 3835.08)` with zero rendered geometry. Added `s` to `a11` (`458`), `pylon` (`471`), and `zone30` (`551`), plus a regression test verifying `drawZone30` emits vertices at the sign coordinates.
3. **Inverted end-of-zone-30 slash direction.** `drawZone30` drew its red slash from top-left `(−0.27, 2.47)` to bottom-middle `(0.07, 1.97)`. Corrected to Portuguese end-of-zone-30 orientation (and `west/05.jpg`): bottom-left `(−0.23, 1.99)` to top-right `(0.23, 2.45)`.
4. **Bridge end pillars tightened for pedestrian clearance & cleanup.** Adjusted `covedeloBridge` from `pillarOffset: 4.7, pillarSize: 0.56` to `pillarOffset: 4.75, pillarSize: 0.52` (inner face `4.49 m`, keeping `traffic.js` walk lane at `hw + 0.617 = 4.017 m` clear by `> 0.31 m` player radius) and removed unused variable `t` in `bridgePillars`.
5. **A11 convex junction mirror.** Added the untexted convex traffic mirror mounted above the `A 11` plate visible in `bridge/06-signs.png`.

No invented lettering: only clearly legible `A11` and `30` appear. The sponsor
pylon and the two lower plates beneath `A11` remain untexted colour blocks.

## Baseline captures

Pre-change baseline captures in `.cache/capture/celeiros-covedelo/`:
`before-air.png`, `before-bridge-air.png`, `before-bridge-e.png`,
`before-bridge-w.png`, `before-east-e.png`, `before-east-w.png`,
`before-mid-e.png`, `before-mid-w.png`, `before-west-e.png`,
`before-west-w.png`, `before-farwest-e.png`, `before-farwest-w.png`.

Post-build captures are pending the coordinator's single `npm run build` pass.
Recommended validation commands (1280×720):

```sh
npm run capture -- --at -2494,3956 --aerial 45 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-bridge-air.png
npm run capture -- --at -2476,3969 --heading 234 --pitch -2 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-bridge-w.png
npm run capture -- --at -2512,3943 --heading 54 --pitch -2 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-bridge-e.png
npm run capture -- --at -2542,3913 --heading 228 --pitch 2 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-a11-pylon.png
npm run capture -- --at -2602,3844 --heading 223 --pitch 2 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-zone30.png
npm run capture -- --at -2638,3807 --heading 226 --pitch -2 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-west-w.png
npm run capture -- --at -2820,3678 --heading 248 --pitch -2 --size 1280x720 --out .cache/capture/celeiros-covedelo/after-farwest-w.png
```

## Behaviour & verification

`node --test tests/celeiros-covedelo.test.mjs` verifies:
- exact corridor vertex match to all 10 packed roads (`930.04 m`);
- walls, signs and palms clear of real buildings, paving, non-covedelo roads and all six named junction openings;
- all five sites render finite geometry within the 127 m compact radius cap, including `drawZone30` output;
- bridge `3965` mid-span X-braces follow `route.segments` deck height (not terrain) and pillars clear `traffic.js` walk lanes;
- `centreOnly` markings emit centre dashes only (`0xd9d4c7`) without solid edge lines;
- every 1 m sample along the full 930 m corridor keeps car lanes (`±1.65 m`) and paved `traffic.js` walk lanes (`hw + 0.617 m`) clear;
- simulated `moveCar` drives across bridge `3965` at ~6 m/s in both directions and endpoint routing passes foot and car checks across all 10 road IDs in both directions (`obstruction(..., 0.28) === null`).

Open behaviour items: mixed traffic observation at junctions and on bridge
`3965`, bus clearance (if a route serves this corridor), and in-game post-build
visual verification. All 10 IDs remain unapproved (`visual` in `active` or
`blocked`, `behaviour` in `review`, no `userApproval`).
