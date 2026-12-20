# Avenida Ponte das Traves · 2026-12-19

Audit and targeted improvement of **Avenida Ponte das Traves** in northern
Celeirós, Braga. The corridor runs ~690 m north–south parallel to EN 14 from
the northern junction with Avenida Ponte das Trevas (13565, OSM typo) and
Rua Senhora do Carmo (5436) at (−2156.4, 3149.7) south past three pairs of
TUB bus stops (`Ponte das Traves I`, `II`, `III`) to its southern merge with
Avenida de São Lourenço (3100 / 13498) at (−2042.1, 3806.9).

Covered road IDs:

- `5440` · `d23607190162e0d0` · `Avenida Ponte das Traves` · k=3 w=5.7 f=0 · (−2156.4, 3149.7) → (−2050, 3799.4)
- `13648` · `6b30807ee55f8413` · `Avenida Ponte das Traves` · k=3 w=5.7 f=0 · (−2050, 3799.4) → (−2042.1, 3806.9)

## Street evidence

All cached directories in `.cache/refs/celeiros-ponte-das-traves/` were
inspected, plus live KartaView API queries along the northern and middle
corridor.

| Section | Coverage | Sources inspected |
| --- | --- | --- |
| North junction & Ponte das Traves I (`z ≈ 3127..3170`, stops `473`/`474`) | **No street-level view on 5440** | `ponte-i/` (Mapillary 2024-08-28, ~80 m east on EN 14); `scan-a/` (1 far frame); live KartaView API returned `0` photos within 60 m. |
| Mid-north (`z ≈ 3170..3460`) | **No street-level view on 5440** | `mid-north/` (Mapillary 2024-08-28, ~50 m east on EN 14); `scan-b/`, `scan-c/` (EN 14); `scan-d/` (`0` hits); live KartaView API returned `0` photos within 60 m. |
| Ponte das Traves II (`z ≈ 3460..3635`, stops `0475`/`476`, crossing `z=3527.2`) | **No street-level view on 5440** | `ponte-ii/` (`0` within 35 m); `scan-e/`, `scan-f/` (`0` hits); live KartaView API returned `0` photos within 60 m. |
| Ponte das Traves III (`z ≈ 3635..3721`, stops `477`/`478`) | **No street-level view on 5440** | `ponte-iii/`, `scan-g/` (Mapillary 2019-08-15 / 2024-08-28 on EN 14, 25–70 m east); live KartaView API returned `0` photos within 60 m. |
| Southern parallel stretch & merge (`z ≈ 3721..3806.9`, south end of `5440` and all of `13648`) | **Side/oblique view from Av. de São Lourenço** | KartaView `2051934601`, `2051934617` (2024-08-24 northbound), `2051916185`, `2051916201`, `2051916217` (2024-08-24 southbound), `1318778189` (2019-08-15), `1318474533` (2018-06-02); Mapillary `south-junction/` `00.jpg`–`07.jpg` (2019-08-15). |

**Missing imagery requested from the user:**
Street-level photos (both directions, both sides) are needed along **road 5440**
from the northern junction (−2156.4, 3149.7) to (−2050.8, 3721.3), specifically
covering:
1. Ponte das Traves I (stops `473`/`474` and crossing at −2154.9, 3141.0).
2. Mid-corridor residential frontages, walls, footways, and kerbs (`z ≈ 3170..3480`).
3. Ponte das Traves II (stops `0475`/`476`, crossing at −2143.4, 3527.2, Rua de Covas mouth).
4. Ponte das Traves III (stops `477`/`478`, pinch points at `z ≈ 3641` and `z ≈ 3683`, Travessa de São Lourenço mouth).
5. Head-on view north up `5440` from `13648` (−2050, 3799.4) to verify the white west-side house façades, stop sign face, and retaining walls beyond `z=3770`.

## Baseline capture findings

Nine baseline captures at 1280×720 in `.cache/capture/celeiros-ponte-das-traves/`
were inspected: `before-corridor-aerial.png`, `before-north-south.png`,
`before-mid-aerial.png`, `before-mid-south.png`, `before-ponte-ii-south.png`,
`before-ponte-iii-south.png`, `before-junction-aerial.png`,
`before-south-north.png`, and `before-south-south.png`.

- The northern 600 m renders bare grass right up to the asphalt edges with no kerbs or paved footways, generic white dashed centre lines, and bus stops `0475`/`476`/`477`/`478` on grass (with `476` raw point inside asphalt, sign pole already shifted clear to `−2140.3, 3514.8`). No un-evidenced footways, walls, gates, or houses were fabricated north of `z=3721.3`.
- At the southern merge (`13648` + `5440` south of `z=3721.3`), KartaView `2051934601` (2024-08-24) shows:
  1. **No painted centre dashes** inside Avenida Ponte das Traves at the junction approach (the game previously painted generic white dashes all the way down `5440` and `13648`).
  2. A **raised granite-kerbed separator island** with earth/dry-grass bed separating `5440`/`13648` from Av. de São Lourenço (`3100`). Previously bare grass.
  3. A **tall narrow cypress tree** rising behind the island nose (visible in both 2019 Mapillary `1011218749623946` and 2024 KartaView `2051934601`).
  4. A **circular C15 no-parking sign** (blue disc, red border, single red diagonal slash — no lettering) at the southern island nose facing SSE.
  5. A **low weathered grey utility pillar/cabinet** (no lettering) and northern **low concrete/stone retaining wall** along the island.
  6. A **dashed white give-way/edge line** crossing the mouth of `13648` where it joins Av. de São Lourenço.
  7. An **OSM `highway=stop` node** at (−2050.2, 3790.3) on `5440`.
- All adjacent buildings along `z=3750..3815` have `id === 0` in the packed snapshot (`city.json.gz`), so no `installBlock` façade overrides can target them without modifying packed data.

## Changes implemented

- [ponteDasTraves.js](file:///C:/Users/RisingFisan/Documents/braga-slop/src/world/sites/celeiros/ponteDasTraves.js):
  - Exports `trees`, `parking`, `tables`, `road(r)`, `bounds(w)` and shared geometry constants (imports only from `src/core/math.js`).
  - Sets `noParking = true` on road `13648` (evidenced by the C15 sign at its mouth).
  - Adds exact `w.solid(...)` footprints for the C15 sign post, utility cabinet, cypress trunk, and northern island retaining wall.
- [ponteDasTraves.js](file:///C:/Users/RisingFisan/Documents/braga-slop/src/streets/celeiros/ponteDasTraves.js):
  - Exports `setup(w, sites)`.
  - Preserves standard `divider` north of `z=3721.3` (unverified stretch), omits centre dashes on `5440`'s evidenced southern approach (`z >= 3721.3`) and on `13648`, preserves the southbound **stop bar** at (−2050.2, 3790.3), and adds the short white dashed edge/give-way line across `13648`'s mouth.
  - Renders the terrain-following granite-kerbed separator island, compacted earth bed, low stone retaining wall, C15 no-parking disc (no text), low grey utility cabinet (no text), and tall narrow Mediterranean cypress (`conifer`).
  - Island polygon stays strictly inside the unpaved gap between `5440`'s east pedestrian lane and `3100`'s west pavement edge.

## Behaviour & uncertainties

- **Verified by tests** (`tests/celeiros-ponte-das-traves.test.mjs`):
  - Road identities, `13648.noParking = true`, and presence of all 6 stop refs (`473`, `474`, `0475`, `476`, `477`, `478`).
  - Separator island vertices never touch `ASPHALT` or `PAVEMENT`; `islandSign`, `islandCabinet`, `islandCypress`, and `islandWalls` have matching solids; site renders finite, non-empty geometry.
  - Lane markings keep north dashes, omit south dashes, draw the southbound stop bar in the west lane, and draw the dashed give-way edge on `13648`.
  - Both lanes (`u = ±1.4`, radius `1.03`) stay obstacle-free across all of `5440` and `13648` with `< 0.06 m` floor step per `0.5 m`.
  - Simulated `moveCar` passes `5440` south (`z=3740..3792`) and `13648` in both directions with no stalls.
  - `router.route` passes `obstruction === null` on foot and by car in both directions for `5440`, `13648`, `13565`, `5436`, `6634`, `6635`, `13564`, `6627`, `20538`, `3100`, and `13498`.
- **Known pinches / open items:**
  - Unmapped building corners encroach within `3.4–4.2 m` of `5440`'s centreline at `z ≈ 3652..3655` (east), `z ≈ 3681..3688` (east), and `z ≈ 3774..3794` (west). Cars stay completely clear (`±1.4 m`), but pedestrian clearances are tight near those walls.
  - Bus stop `476` raw node lies on asphalt (`-2142.0, 3514.9`), with its rendered sign pole placed clear to the east (`-2140.3, 3514.8`). Bus boarding behaviour and mixed traffic at the southern merge remain to be observed in-game.
  - Exact island curb dimensions, retaining wall height, utility cabinet proportions, and `z=3721..3770` road edge wear are estimated from oblique 2024 KartaView frames.
  - No lettering was added anywhere.

## Post-build capture commands

```sh
npm run capture -- --at -2041,3805 --heading 352 --size 1280x720 --out .cache/capture/celeiros-ponte-das-traves/after-south-north.png
npm run capture -- --at -2046,3768 --heading 175 --size 1280x720 --out .cache/capture/celeiros-ponte-das-traves/after-south-south.png
npm run capture -- --at -2045,3786 --aerial 65 --size 1280x720 --out .cache/capture/celeiros-ponte-das-traves/after-junction-aerial.png
npm run capture -- --at -2050,3783 --heading 180 --size 1280x720 --out .cache/capture/celeiros-ponte-das-traves/after-stop-south.png
```
