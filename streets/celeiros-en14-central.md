# EN 14 (Celeirós central stretch) · 2026-12-19

Audit and first improvement pass covering all 31 packed road records of **EN 14**
through central Celeirós, from the central EM 569 roundabout (`-2185, 4224`)
south past bus stops **S. Lourenço III (Cruzamento)** (`-2207, 4269`),
**S. Lourenço IV** (`-2329, 4570`, beside Avenida do Parque / Celeirós centre)
and **S. Lourenço V (Cruzamento)** (`-2413, 4770`) to the **Trezeste roundabout**
(`-2435, 4805`) and southern exit (`-2440, 4830.5`).

This reconstruction is stylised and is not suitable for navigation, cadastral
use or survey measurement.

## Covered road IDs (31)

- Central EM 569 roundabout & north mouth: `6831`, `3052`, `9939`, `9977`,
  `9940`, `9938`, `12504`, `9936`, `18211`, `9941`, `5343`, `9942`, `9943`
- S. Lourenço III split approach: `3053`, `5981`
- Two-lane undivided stretch (double solid centre): `8410`, `8411`, `6227`,
  `15759`, `8407`
- Three-lane 2+1 corridor (hatched closed lane on `8406`/`3055`, left-turn
  pocket on `8404`): `8406`, `8404`, `3055`
- Trezeste roundabout & southern exit: `8409`, `8408`, `18279`, `9944`,
  `18280`, `3051`, `9945`, `6718`

## Street evidence

Mapillary flat imagery dated **2019-08-15** cached under
`.cache/refs/celeiros-en14-central/` (all coordinates are game metres):

| Folder | Representative frames (game x, z · heading) | Observed features |
| --- | --- | --- |
| `central-roundabout` | `163831249081107` (-2186.2, 4226.0 · 202.9°), `145916337518579` (-2175.6, 4225.6 · 17.3°), `675149896617899` (-2178.4, 4231.3 · 31.3°), `785690355479637` (-2175.7, 4211.4 · 215.1°) | Roundabout zebra approaches, directional sign stack (Braga / A11 / Industrial / Desportivo / Piscina / Junta / Saúde / Alfândega / Garapoa), blue keep-right chevron signs, pharmacy corner billboard. |
| `s-lourenco-iii` | `2919168441743635` (-2203.4, 4272.2 · 24.2°), `2419412601524632` (-2208.7, 4284.5 · 22.9°), `276397824190204` (-2191.1, 4244.9 · 37.3°) | Double solid white centre approaching roundabout, curved kerb return and bus stop approach. |
| `mid-straight` | `138482401662267` (-2262.4, 4435.3 · 202°), `309956167241499` (-2257.8, 4423.8 · 201.2°), `2906364739580010` (-2264.1, 4414.5 · 23.2°), `1282386798823318` (-2268.1, 4449.4 · 202.5°) | Continuous double solid white centre lines and solid edge lines; southbound right-turn arrow and hatched side-road pocket by Rua da Gandra (`8413`). |
| `s-lourenco-iv` | `1840576446124265` (-2335.6, 4575.8 · 25.1°), `1354556018258772` (-2321.5, 4572.6 · 204.5°), `289901062767874` (-2339.9, 4585.4 · 23°), `5163222043698348` (-2349.3, 4607.6 · 23.1°) | West-side **S. Lourenço IV** shelter (dark curved roof, glazed back and north end, bench, unlettered rust-red ad kiosk); east-verge advance direction panel (`N 14` / `Braga` / `A 3-A 11` / `E.M. 569` `Aveleda` / `Figueiredo` / `300 m`); hatched left northbound lane on `8406`. |
| `trezeste-roundabout` | `942788419789044` (-2436.6, 4799.8 · 37.2°), `376376053756681` (-2441.7, 4807.7 · 28.7°), `886494965266177` (-2426.1, 4783.7 · 24.5°), `149616370513165` (-2421.4, 4773.4 · 24.3°) | Tall unmown grass bed on Trezeste island, blue keep-right chevron sign, hatched left northbound lane on `3055` leaving Trezeste northbound, white `Celeirós` town entrance board on a single central post in the east grass verge, granite house façade on the east approach. |

**Skipped / missing imagery:**
- `mid-south/` and `s-lourenco-v/` contain elevated A3/A11 motorway overpass
  panorama frames and a 2020-10-17 dashcam frame from the motorway deck. These
  do **not** show the EN 14 surface underneath and were skipped per
  [AGENTS.md](../AGENTS.md).
- Request from user (if available): ground-level views along EN 14 beneath the
  A3/A11 overpass (`8404` / north `3055`, around `-2368, 4669` to `-2412, 4770`),
  close-ups of the S. Lourenço V bus stop (`-2413, 4770`), and post-2019
  views of the central roundabout and Trezeste roundabout signs and buildings.

## Changes implemented

Shared geometry and colliders live in
[en14Central.js](../src/world/sites/celeiros/en14Central.js); rendering and
road markings live in
[en14Central.js](../src/streets/celeiros/en14Central.js):

1. **Lint & code cleanup:** Removed unused `shelterLocal` import, unused
   `pts` local in `hatchedLane`, and unused `road()` export from
   `src/streets/celeiros/en14Central.js`.
2. **Double-centre, 2+1 & hatched lane markings:**
   - Kept double solid white centre + edge lines on `8410`, `8411`, `6227`,
     `15759`, `8407`.
   - Moved `3055` from `threeLane` into `hatchedLanes` alongside `8406`: both
     packed ways have `turns=none|through` and 2019 frames (`s-lourenco-iv`
     `crop-00`/`crop-02`/`crop-07`, `trezeste-roundabout` `04`/`06`) show the
     closed left northbound lane hatched with diagonal white bars. Kept `8404`
     as `threeLane` for its open `left|through` turn lane into Avenida do
     Parque (`6547`).
   - Removed the redundant overlapping solid line (`-1.43`) inside
     `hatchedLane` so the double centre (`-1.765`, `-1.535`) and hatch edge
     (`1.39`) frame the bars cleanly.
3. **S. Lourenço IV bus shelter (`shelter`):** Shifted `+1.0 m` north along
   local `+u` (`centreU: -0.45`, matching `solids` and `pad`) so the
   advertising kiosk clears the mapped tree at `(-2336.4, 4567.1)` by `1.20 m`
   (previously `0.20 m`) and the stop flag at `(-2334.39, 4563.79)` by `1.20 m`
   (previously `0.38 m`). Keeps zero text on the rust-red ad kiosk because
   poster copy is illegible in `shelter-00.jpg`.
4. **Advance direction sign (`advanceSign`):** Moved from `(-2321.90, 4570.50)`
   onto the east grass verge at `(-2322.70, 4569.75)` so the entire 1.72 m
   board clears `PAVEMENT`, `CHANNEL`, and `ASPHALT` (previously straddled the
   sidewalk). Changed ground-level colliders to the twin posts only
   (`u = -0.52, +0.52`). Updated shield text spacing to `'A 3-A 11'` to match
   `s-lourenco-iv/sign-02.jpg`. Every word is verified from zoomed 2019
   imagery.
5. **Town entrance board (`townSign`):** Moved from `(-2402.40, 4762.30)` onto
   the east grass verge at `(-2401.20, 4761.72)` (`1.20 m` clear of the `3055`
   kerb and `3.49 m` from the lamp at `(-2403.35, 4764.47)`) so the board no
   longer overhangs the carriageway or kerb channel. Switched to a **single
   central post** in both rendering and `bounds(w)` to match
   `trezeste-roundabout/zoom-06-signs.jpg`.
6. **Trezeste roundabout island (`trezesteIsland`):** Retained tall unmown
   grass/weed clumps strictly inside the mapped `kind=3` island area.

## Baseline captures inspected

Existing 1280×720 baseline captures in `.cache/capture/celeiros-en14-central/`:
`before-central-air.png`, `before-central-south.png`, `before-mid-south.png`,
`before-sloiv-south.png`, `before-bridge-north.png`, `before-bridge-air.png`,
`before-trez-north.png`, `before-trezeste-south.png`,
`before-trezeste-air.png`.

Post-build capture commands for coordinator visual validation:

```sh
npm run capture -- --at -2185,4224 --aerial 95 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-central-air.png
npm run capture -- --at -2196,4236 --heading 202 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-central-south.png
npm run capture -- --at -2260,4418 --heading 202 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-mid-south.png
npm run capture -- --at -2339,4585 --heading 23 --pitch 2 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-sloiv-north.png
npm run capture -- --at -2324,4562 --heading 202 --pitch -2 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-sloiv-south.png
npm run capture -- --at -2421,4773 --heading 24 --pitch 1 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-trez-north.png
npm run capture -- --at -2435,4805 --aerial 80 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-trezeste-air.png
npm run capture -- --at -2436,4792 --heading 198 --pitch -3 --size 1280x720 --out .cache/capture/celeiros-en14-central/after-trezeste-south.png
```

## Verification

- `node --test tests/celeiros-en14-central.test.mjs tests/architecture.test.mjs`
  passed all 10 tests:
  - 31 assigned road IDs present and named `EN 14`; all 4 sites produce finite
    geometry and UVs.
  - Double-centre (`8410..8407`), 2+1 (`8404`), and hatched (`8406`, `3055`)
    markings emit valid quads across tile boundaries.
  - `shelter` solids match layout, clear carriageway (`> 4 m`), tree
    (`>= 1.0 m`), and stop flag (`>= 1.0 m`), with front pad passable.
  - `advanceSign` and `townSign` sit on un-paved grass verges (`typeAt === -1`)
    clear of roads, kerbs, pavements, and the lamp post, with post colliders.
  - `trezesteIsland` foliage never spills onto asphalt or channel cells.
  - All 31 road IDs pass `router.route` and `obstruction` checks in every
    permitted direction (foot both ways; car forward on one-way, both ways on
    two-way).
  - Simulated `MODELS[0]` vehicle drives cleanly along `8406`, `8404`, and `3055`
    in both directions at 6 m/s.
- `npm run lint`: zero issues in any `en14Central` file.

## Remaining work & open uncertainties

- Post-build visual inspection of all 8 `after-*.png` views above.
- Central roundabout directional sign stacks, keep-right chevrons, and
  pharmacy corner billboard (`6831..9943`).
- S. Lourenço III / V shelters and split-approach double centre treatment
  (`3053`, `5981`, north end of `3055`).
- Ground-level imagery beneath the A3/A11 overpass (`8404`, north `3055`) and
  post-2019 checks for signage/building changes along the corridor.
- Individual residential/commercial façades, walls, and the Rua da Gandra
  (`8413`) hatched side pocket along `8410..6227`.
- Trezeste roundabout chevron/keep-right signs and east granite house façade.
- All tracks remain `active` or `review` pending post-build captures and
  explicit user approval.
