# Avenida Senhor da Paciência (EM 569) · 2026-12-19

Audit and first improvement pass covering the five EM 569 arterial road records
running east from the central Celeirós EN 14 roundabout to Avenida de São
Miguel (764) towards Esporões.

| ID | Fingerprint | Name | Spec | Endpoints | Length |
| --- | --- | --- | --- | --- | --- |
| 5982 | `d3fe186707c13f79` | EM 569 | k=2 w=3.6 f=1 (one-way exit) | (-2162.9, 4240.5) → (-2174.6, 4221.9) | 22.31 m |
| 9979 | `a2899bb948b3e576` | EM 569 | k=2 w=3.6 f=1 (one-way entry) | (-2179.4, 4233.0) → (-2162.9, 4240.5) | 18.16 m |
| 768 | `2f3fff735863c106` | Avenida Senhor da Paciência | k=2 w=6.8 f=0 | (-2162.9, 4240.5) → (-1706.8, 4507.9) | 530.59 m |
| 765 | `a5a096a61e4516d5` | Avenida Senhor da Paciência | k=2 w=6.8 f=2 (bridge, passage 47) | (-1706.8, 4507.9) → (-1617.3, 4522.6) | 90.70 m |
| 13153 | `52b64ac4c1c2f954` | Avenida Senhor da Paciência | k=2 w=6.8 f=0 | (-1317.3, 4493.8) → (-1617.3, 4522.6) | 321.18 m |

Reconstruction is stylised and unsuitable for navigation, cadastral use or
survey measurement.

## Street evidence

Existing cached Mapillary references in
`.cache/refs/celeiros-senhor-paciencia/` were inspected directly. No tokens
were printed or copied.

### Covered stretches

| Stretch | Provider & Date | Frame IDs | Heading / View | Evidence |
| --- | --- | --- | --- | --- |
| Slips 5982/9979 & west 768 (0–50 m) | Mapillary · 2019-07-13 | `331025045375152` (`slips/15.jpg`), `557426952045792` (`slips/16.jpg`), `377749233739797` (`slips/18.jpg`), `1187530155067816` (`slips/19.jpg`), `820546338820766` (`slips/20.jpg`), `1185757131944685` (`slips/21.jpg`), `256515686296272` (`slips/22.jpg`) | 91°–135° eastbound from roundabout | Slip kerb lines, no parking on slips, north verge guardrail east of 5982, dashed centre line on 768, 4-storey sage-green gable-roofed building `164710720` on south corner, 3-storey grey ribbed gable-roofed commercial block `164710192` on north corner, low grey concrete garden wall in front of `164710720` |
| Roundabout / west corner context | Mapillary · 2019-08-15 | `867590244115820` (`roundabout/03.jpg`), `163831249081107` (`roundabout/05.jpg`) | 203°–216° SW | Confirms `164710720` sage-green gable-roofed elevation and low front wall; note `roundabout/00.jpg`, `01.jpg`, `08.jpg` (`hdg` 9°–17°) actually face north along EN 14, not east along 768 |
| Bridge 765 underside & A 11 separation | Mapillary · 2024-06-02, 2024-08-15, 2024-08-28 | `bridge-sheet.jpg`, `under766/sheet.jpg`, `bridge/pano00-090.jpg`, `bridge/pano00-270.jpg` | A 11 beneath bridge | Concrete box-girder overpass spanning A 11 on chamfered rectangular concrete piers with sloped concrete abutment revetments, steel W-beam guardrails underneath, and metal mesh parapet fences above |

### Missing views needed from the user

Zero Mapillary candidates exist in `mid/`, `mid-w/`, `mid-west/`, `east/`, or
`east-end/` (`candidates.json` length 0). `east300/`, `mid300/`, and
`west-bridge/` are motorway frames taken **underneath** on A 11. Please supply
street-level photos or screenshots for:

1. **768 middle & east approach** (`-2010, 4335` to `-1707, 4508`, both directions and sides): façades, Largo José Maria da Silva (7454/7455), Rua do Paço (4206/7459), Rua Sub Carreira (13155), retaining walls, driveways, trees, parking and west bridge ramp.
2. **765 bridge deck** (`-1707, 4508` to `-1617, 4523`, both directions): deck surface, pedestrian footway width, parapet railings, lane paint and approach signage.
3. **13153 east arterial towards Esporões** (`-1617, 4523` to `-1317, 4494`, both directions and sides): Beco da Fonte (13159), Rua da Lagarteira (3759), unnamed junctions (6868, 6870, 6872), Avenida de São Miguel (764), steep east hill walls/kerbs, bus stops and houses.

## Changes implemented

Exclusive files:
- `src/world/sites/celeiros/senhorPaciencia.js` (shared constants, `road(r)`, `bounds(w)`, imports only from `src/core/math.js`)
- `src/streets/celeiros/senhorPaciencia.js` (`setup(w, sites)`)
- `tests/celeiros-senhor-paciencia.test.mjs`

| Change | Evidence | Notes |
| --- | --- | --- |
| Solid white kerb edge lines on slip links `5982` and `9979` while preserving lane arrows via `divider()` | `slips/15.jpg`, `16.jpg`, `19.jpg` | `parallelLines` at `±(w/2 - 0.22)`; `noParking = true` on `5982`, `9979`, and bridge `765` |
| Building `164710720` (south-west corner of 768) replaced via `installBlock` | `slips/15.jpg`, `16.jpg`, `18.jpg`, `19.jpg`, `roundabout/03.jpg`, `05.jpg` | 4-storey sage-green stucco (`0x8f9f97`), cream horizontal bands, gable roof (`angle: 0.546`, `pitch: 2.1`, `height: 12.03 m`, down from generic 6-storey 18.6 m flat-roof glass box), blue commercial ground fascia (`0x28568e`); no obscured text invented |
| Building `164710192` (north-west corner of 768) replaced via `installBlock` | `slips/15.jpg`, `20.jpg`, `21.jpg`, `22.jpg` | 3-storey pale grey ribbed stone/tile (`0xc7c3b8`), dark marble podium (`0x6f7376`), gable roof (`angle: -0.981`, `pitch: 1.95`, `height: 9.56 m`), bold red projecting overhang fascia (`0xb3382c`) and green lintel band (`0x7fb075`) on face 4; no truncated text invented |
| Low grey concrete garden wall (`s = 3..28 m`, `off = +6.4 m`, `h = 0.88 m`) with square piers along south frontage of `164710720` | `slips/18.jpg`, `19.jpg` | Placed on grass (`pv=-1`), solid bounds match rendered geometry, keeps south pavement (`+3.4..+5.4 m`) clear |
| Metal pedestrian guardrail (`s = 8..22 m`, `off = -6.0 m`, `h = 0.92 m`) on north verge east of slip `5982` | `slips/15.jpg`, `16.jpg` | Placed on grass (`pv=-1`), solid bounds match rendered geometry, keeps north pavement (`-3.4..-5.4 m`) clear |

No new lettering was authored (the `NOVO BANCO` right bay and `HORA SEGURA`
fascia are partially truncated/obscured in the 2019 references).

## Baseline findings & open defects

1. **Building encroachment on `768` seg 6 north pavement**: unnamed 1-storey building (`id=0`, `[-1970.1, 4351.0]`) overlaps outer north pavement `u = 4.0..5.2 m` (`[-1976.1, 4352.6]` to `[-1970.4, 4354.8]`, 21 sample hits). Data/world footprint issue — left untouched outside exclusive files.
2. **Building encroachment on `13153` seg 1–2 north pavement**: unnamed 2-storey building (`id=0`, `[-1352.3, 4501.9]`) overlaps outer north pavement `u = 4.3..5.2 m` (`[-1345.0, 4502.2]` to `[-1352.7, 4508.5]`, 33 sample hits). Data/world footprint issue — left untouched outside exclusive files.
3. **Steep grade & baseline kerb-riding vehicles on `13153`**: segments 0–5 climb at **16.3%–18.8%** (`h = -30.27 m` at bridge → `+0.42 m` at Avenida de São Miguel `764`). Baseline capture `base-east.png` near Rua da Lagarteira (`3759`, `-1462.4, 4547.1`) shows two vehicles mounting the kerb; needs post-build check of traffic spawning/junction geometry.
4. **Shared bridge pier style & grass z-fighting on `765` / A 11**: passage `47` clears all four A 11 carriageways/ramps (`766` 5.78 m, `767` 5.69 m, `31` 5.81 m, `32` 5.73 m), with ramps extending 54 m west into `768` and 9.6 m east into `13153`. Shared bridge renderer uses round stone piers instead of chamfered rectangular concrete piers; aerial capture `base-bridge-aerial.png` shows grass poking/z-fighting through A 11 asphalt at altitude.
5. **Unmodeled mid/east stretches**: awaiting user imagery for `768` east of `s = 50 m`, `765` deck top, and all of `13153`.

## Behaviour & automated checks

- `node --test tests/celeiros-senhor-paciencia.test.mjs tests/architecture.test.mjs`: **10/10 pass**.
  - Verified `noParking` on `5982`, `9979`, `765` and zero parking bays on slips.
  - Verified solid white kerb edge lines draw on both sides of `5982` and `9979` using real `w.paving.cell()` data across tile boundaries.
  - Verified `164710720` (4 floors, pitched roof, `12.03 m`) and `164710192` (3 floors, pitched roof, `9.56 m`) collider height sync and finite meshes across LOD 0–3.
  - Verified all wall/guardrail segments are solid, sit off pavement (`pv=-1`), and leave both lanes (`ASPHALT`) and both pavements (`PAVEMENT`) clear along `768` seg 0 (`d = 4..46 m`).
  - Verified bridge `765` (passage `47`) deck clearance `>= 5.5 m` over A 11 roads `766`, `767`, `31`, `32` and zero deck obstructions.
  - Verified foot and car routing (`router.route`) in every permitted direction across all 5 IDs and full west↔east corridor (`-2162.9, 4240.5` ↔ `-1317.3, 4493.8`).
  - Verified `moveCar` physics traversal in both directions along west `768` (`6 m/s`), bridge `765` on passage `47` (`8 m/s`), and `13153` straight pt 9→10 (`8 m/s`) without stalling.
- `npm run lint`: **pass** (checked 419 modules, no new unused imports).

## Post-build capture commands

Run after coordinator `npm run build`:

```sh
npm run capture -- --at -2166,4238 --heading 122 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-west-east.png
npm run capture -- --at -2126,4263 --heading 302 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-west-west.png
npm run capture -- --at -2164,4244 --aerial 95 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-slips-aerial.png
npm run capture -- --at -2175,4229 --heading 118 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-slips-entry.png
npm run capture -- --at -1662,4515 --aerial 130 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-bridge-aerial.png
npm run capture -- --at -1706,4508 --heading 99 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-bridge-east.png
npm run capture -- --at -1462,4547 --heading 99 --size 1280x720 --out .cache/capture/celeiros-senhor-paciencia/final-east-lagarteira.png
```
