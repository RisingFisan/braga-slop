# Avenida de Trezeste (EN 14 southern stretch) · 2026-12-19

Audit and first reconstruction pass for the EN 14 southern hill-climbing
stretch of **Avenida de Trezeste** in Celeirós, Braga.

## Covered road IDs and endpoints

All five packed road records run south → north in source coordinate order
(`kind=1`, `width=9.9 m`, `flags=0`, `lanes=3`, `forward=1`, `back=2`).
Celeirós's southern parish boundary crosses road `6226` around `z ≈ 5411.3`;
the full polyline of `6226` was inspected down to its southern junction with
road `8467` at `(-3075.5, 6219.5)`.

| ID | Fingerprint | Length | South endpoint | North endpoint | Checked extent |
| --- | --- | --- | --- | --- | --- |
| 8472 | `e8b29a7064e8e3b8` | 81.75 m | `(-2464.8, 4908.4)` | `(-2440.0, 4830.5)` | Full (0–81.75 m) |
| 8471 | `3c03db502a1af1c9` | 24.77 m | `(-2472.0, 4932.1)` | `(-2464.8, 4908.4)` | Full (0–24.77 m) |
| 8469 | `296271a349e6b2ca` | 46.45 m | `(-2483.5, 4977.1)` | `(-2472.0, 4932.1)` | Full (0–46.45 m) |
| 8470 | `5eecff185a9d2bef` | 237.11 m | `(-2539.1, 5207.6)` | `(-2483.5, 4977.1)` | Full (0–237.11 m) |
| 6226 | `326b6f2ab63187b6` | 1174.64 m | `(-3075.5, 6219.5)` | `(-2539.1, 5207.6)` | Full (0–1174.64 m) |

**Bus stop clarification.** Stops **Trezeste I (Marb)** (`1166` at
`(-2525.0, 4867.4)`, `1919` at `(-2506.8, 4872.8)`), **Trezeste II** (`1168`
at `(-2681.9, 5195.6)`, `1169` at `(-2670.6, 5203.1)`), and **Senhora Bons
Caminhos I (Alminhas)** (`1170`/`1171` near `(-3015, 5733)`) are **not** on
Avenida de Trezeste (EN 14). They sit on parallel **Avenida Senhora dos Bons
Caminhos** (road `1919` and connector `16587`) 70–340 m west. No bus stops
were found on the EN 14 carriageway in either the map data or the 2019 frames.

## Street evidence

All imagery is from Mapillary flat 4160×3120 (plus a few 3968×2976) passes
dated **2019-08-15** and **2019-02-24**, already cached under
`.cache/refs/celeiros-trezeste/`. To recover thumbnails from an empty cache,
run `npm run refs -- --at <x,z> --radius <r> --kind any` using each folder's
query centre below.

| Section | Query `(x, z)` / radius | Key frames inspected (date · heading) | Evidenced features |
| --- | --- | --- | --- |
| `north` (8472) | `(-2455, 4870)` · 80 m | `1407312189631537` (2019-08-15 · 17°), `233897421832589` (200°), `475028273776404` (200°), `1002094830531353` (197°), `156574116358655` (17°), `1120611831786332` (201°), `325355055851392` (192°), `481534259721489` (200°), plus `north-01..05-fullzoom.jpg` | 1 NB + 1 SB with wide white diagonal-hatched central median and cat's-eye studs; low concrete kerbs on both sides; pale concrete retaining wall tapering along east terrace with dark wheeled waste bin at south end; modern dark-charcoal/glass showroom above east wall (fascia lettering partially occluded/angled, so **no text authored**); west wire-mesh fence, utility poles with overhead cables, and west guardrail starting partway south; steep rock/earth cut bank near roundabout exit. |
| `upper-mid` (8471, 8469) | `(-2490, 4990)` · 80 m | `511405889894580` (2019-08-15 · 14°), `165078725466996` (194°), `747992819219028` (14°), `501915711224817` (196°), `sign-50.png`, `sign-blue-a.jpg`, `sign-blue-b.jpg` | Transition from hatched median and broken east edge line (showroom driveway opening) into 1 NB (east) + 2 SB climbing lanes (west) separated by double solid white. East side northbound: **50 km/h + Yield triangle + blank white distance plate** (plate text unreadable in zoom). West side southbound: blue climbing-lane split sign (`↓ \| ↑↗`). W-beam guardrails on both sides of 8469 and west of 8471. |
| `mid` & `lower-mid` (8470) | `(-2505, 5060)` / `(-2510, 5120)` · 80 m | `383516272902831` (2019-08-15 · 14°), `339268704342937` (193°), `186116003273240` (190°), `475096037061179` (192°), `175882391001276` (191°), `804840210428999` (11°) | Consistent 1 NB + 2 SB double-solid + dashed climbing-lane marking, no painted lane arrows. Galvanized W-beam guardrails with small rock-cut / layby gaps (temporary 2019 red/white barriers ignored). Advance roundabout diagram board on west edge (place names unreadable, so rendered as diagram only with no text). Pine/eucalyptus forested cutting slopes. |
| `trezeste2-300`, `south`, `boundary` (north 6226) | `(-2670, 5200)` / `(-2600, 5350)` / `(-2590, 5400)` | `2082486671891701` (2019-08-15 · 12°), `764874897535151` (196°), `739792280031860` (14°), `140598914773204` (12°), `1341549792882802` (193°), `boundary-03-left.jpg` | Same 1 NB + 2 SB cross-section continuing uphill past parish boundary (`z ≈ 5411`). Steep vegetated rock cuttings where guardrails break; no streetlamps beyond northern section; no sidewalks. |
| `6226-mid` & `6226-south` (south 6226) | `(-2700, 5780)` / `(-3020, 6160)` · 250 m | `515940222966118` (2019-08-15 · 214°), `1656801841187875` (38°), `113145887510218` (222°), `649382525925999` (40°), `3967750786657213` (222°) | Sweeping curves flanked by W-beam guardrails and dense pine/eucalyptus woodland all the way to the junction with road `8467` at `(-3075.5, 6219.5)`. |

## Baseline findings & changes implemented

Baseline captures inspected in `.cache/capture/celeiros-trezeste/`
(`roundabout-before.png`, `north-before.png`, `north-before-n.png`,
`mid-before-s.png`, `trezeste2-before-s.png`, `south-before-s.png`,
`aerial-before.png`, `midair-before.png`, `upper-air-before.png`).

Issues found in baseline:
- Generic evenly-spaced deciduous avenue trees lined both edges of roads
  `8472`–`8470` (`sides=0`), blocking `±5.5 m` shoulders and hiding the highway
  profile.
- Road `8472` drew 3-lane double-solid + dashed paint straight to the
  roundabout instead of the real 1+1 diagonal-hatched median.
- Generic `backTurns` arrows appeared on climbing lanes where no arrows are
  painted in real life.
- Missing concrete retaining wall, dark waste bin, low kerbs, wire-mesh fence,
  utility poles/overhead cables, W-beam guardrails, **50 / Yield** sign, blue
  **climbing-lane split** sign, advance roundabout diagram board, and dark-glass
  showroom façade treatment.
- Bare green embankment grass instead of pine/eucalyptus cutting woodland.

Changes implemented in exclusive files only:
- `src/world/sites/celeiros/trezeste.js` — shared polyline geometry,
  `road(r)` suppressing generic avenue trees (`plantedSide = () => false`,
  `noParking = true`), and `bounds(w)` registering compact colliders for the
  retaining wall, waste bin, poles, signs, and guardrails outside the 9.9 m
  carriageway (`±5.45 m` / `±5.60 m` / `±5.65 m`).
- `src/streets/celeiros/trezeste.js` — exact `laneMarkings` (hatched median on
  8472, driveway/split transition on 8471, arrow-free 1 NB + 2 SB on
  8469/8470/6226), compact chained `sites` (radius ≤ 125 m so compact preset
  loads every chunk), retaining wall, low kerbs on 8472, wheeled waste bin,
  wire-mesh fence + utility poles + catenary cables, 50/Yield sign with blank
  distance plate, blue `↓ | ↑↗` climbing-lane split sign, roundabout advance
  diagram board, W-beam guardrails with evidenced gaps, conifer woodland
  backdrop, and modern dark-glass showroom styling for `164711444` and
  `164711445` (no invented lettering).
- `tests/celeiros-trezeste.test.mjs` — regression invariants covering road
  polylines, tree suppression, compact site radius & finite geometry, collision
  clearance, lane markings across streaming tiles, building detail levels,
  bidirectional car traversal on 8472 and 8469, endpoint routing across all 5
  road IDs, and bus-stop verification.

## Post-build capture commands for coordinator

Run after `npm run build` at 1280×720:

```sh
npm run capture -- --at -2443,4842 --heading 198 --size 1280x720 --out .cache/capture/celeiros-trezeste/north-after.png
npm run capture -- --at -2462,4898 --heading 18 --size 1280x720 --out .cache/capture/celeiros-trezeste/north-after-n.png
npm run capture -- --at -2466,4918 --heading 196 --size 1280x720 --out .cache/capture/celeiros-trezeste/split-after-s.png
npm run capture -- --at -2481,4966 --heading 15 --size 1280x720 --out .cache/capture/celeiros-trezeste/sign50-after-n.png
npm run capture -- --at -2498,5040 --heading 193 --size 1280x720 --out .cache/capture/celeiros-trezeste/mid-after-s.png
npm run capture -- --at -2586,5411 --heading 193 --size 1280x720 --out .cache/capture/celeiros-trezeste/boundary-after-s.png
npm run capture -- --at -3040,6180 --heading 222 --size 1280x720 --out .cache/capture/celeiros-trezeste/south-after-s.png
npm run capture -- --at -2458,4890 --aerial 130 --size 1280x720 --out .cache/capture/celeiros-trezeste/aerial-after.png
```

## Remaining uncertainties & missing views requested

- **Imagery age:** Mapillary refs are from **2019-02-24 / 2019-08-15**; no
  2024–2026 pass is cached on this stretch. Updated street-level photos (north
  and south directions) are requested to confirm whether the 2019 layby
  barriers, markings, guardrail ends, or signage have changed.
- **Signage / fascia lettering:** A clear straight-on view of the **east
  showroom fascia** above the retaining wall on `8472`, the **small distance
  plate** under the northbound 50/Yield sign on `8471`, and the **roundabout
  advance direction board** on `8470` west are needed if exact wording is to
  be authored.
- **Cutting rock faces:** The game terrain slopes more gently than the real
  granite rock cuttings along `8470` and `6226`; vertical rock outcrops are
  not yet modelled to avoid floating boxes from aerial angles.
- **Streetlamps:** Generic streetlamps generated by `addresses.js` still run
  along `6226` beyond `z ≈ 5300` where the 2019 photos show an unlit forest
  cutting.
- **Post-build visual validation:** Pending coordinator build and capture
  comparison (`review` state — NOT `done` and no `userApproval`).
