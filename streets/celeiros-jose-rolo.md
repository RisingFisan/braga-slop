# Avenida Engenheiro José Rolo · 2026-12-19

Audit and refinement pass covering the 14 assigned road IDs of the divided
industrial/collector corridor in western Celeirós, from the SE loop near
Parque Industrial de Celeirós `(-2359.9, 4189.7)` across paired bridges
`5338`/`12599` `(-2533, 4037)`, through roundabout `5339`/`7105`
`(-2615, 3967)`, and northwest along `3699`/`12602` towards Aveleda
`(-3070.2, 3608.3)`. Adjacent continuation/connector records `7478`,
`12603`, and `12620` lie outside this 14-ID batch and remain open.

## Covered road IDs

| ID | Fingerprint | Kind / width / flags | Endpoints (game metres) |
| --- | --- | --- | --- |
| 7473 | `7b483c59cce140a4` | k=2 w=3.8 f=1 (one-way) | `(-2459.6, 4131.3) -> (-2359.9, 4189.7)` |
| 5346 | `c7125643976e3aa4` | k=2 w=3.8 f=1 (one-way) | `(-2359.9, 4189.7) -> (-2452.1, 4101.2)` |
| 5336 | `06483b96ea269be7` | k=2 w=5.6 f=0 (two-way) | `(-2452.1, 4101.2) -> (-2459.6, 4131.3)` |
| 12601 | `efb6fc1588a66927` | k=3 w=5.7 f=0 (two-way) | `(-2452.1, 4101.2) -> (-2452.6, 4098.3)` |
| 5347 | `f9b9388d2670e711` | k=3 w=3.9 f=1 (one-way) | `(-2452.6, 4098.3) -> (-2524.0, 4039.1)` |
| 12598 | `9012ac8cb0225f94` | k=3 w=3.9 f=1 (one-way) | `(-2524.5, 4050.4) -> (-2451.2, 4112.9)` |
| 5338 | `5d5a64f5eed19942` | k=3 w=3.9 f=3 (one-way bridge) | `(-2524.0, 4039.1) -> (-2541.4, 4024.9)` |
| 12599 | `c0f603ce9c1ddc5f` | k=3 w=3.9 f=3 (one-way bridge) | `(-2542.8, 4035.5) -> (-2524.5, 4050.4)` |
| 5335 | `f57e93e4375497ac` | k=3 w=3.9 f=1 (one-way) | `(-2541.4, 4024.9) -> (-2607.7, 3963.5)` |
| 12600 | `f50eb25972d98d95` | k=3 w=3.9 f=1 (one-way) | `(-2614.6, 3974.5) -> (-2542.8, 4035.5)` |
| 5339 | `398e033cd6864cbd` | k=2 w=4.5 f=9 (roundabout) | `(-2608.6, 3962.0) -> (-2620.4, 3971.8)` |
| 7105 | `317669c893428080` | k=2 w=4.5 f=9 (roundabout) | `(-2620.4, 3971.8) -> (-2607.7, 3963.5)` |
| 3699 | `50ab66832f3a2ec9` | k=2 w=3.8 f=1 (one-way) | `(-2618.9, 3960.5) -> (-3061.7, 3590.8)` |
| 12602 | `7dc637fe233ee161` | k=2 w=3.8 f=1 (one-way) | `(-3070.2, 3608.3) -> (-2622.3, 3967.5)` |

## Street evidence

- **2025 DGT orthophoto (top-down):** cached crops in
  `.cache/celeiros-jose-rolo-refs/` (`corridor.png`, `se.png`, `se-annot.png`,
  `bridges.png`, `zoom-bridge.png`, `roundabout.png`, `zoom-round.png`,
  `zoom-round-annot.png`, `ultra-round.png`, `mid.png`, `zoom-mid-annot.png`,
  `ultra-bay.png`, `nw.png`, `zoom-se-loop.png`). Verifies the dual
  carriageway layout, nine median grass-paver bays and planted gap noses,
  unmarked single-lane carriageways (including bridges `5338`/`12599`),
  transverse give-way dashes entering roundabout `5339`/`7105`, concrete kerb
  and bare soil/low-shrub centre island (no canopy tree), SE loop tree rows,
  stream-bank trees, and large solar-panelled industrial warehouse roofs.
- **Mapillary street-level search:** `.cache/refs/celeiros-jose-rolo/` (10
  subfolders including `bridges`, `northwest`, `southeast`, `corridor-mid`,
  `roundabout`, `roundabout-400`, `wide900`). Subfolders directly on the
  corridor (`bridges`, `northwest`, `southeast`) returned 0 images. The
  nearest frames (`roundabout/00.jpg` ID `934868337326562`,
  `corridor-mid/00.jpg` ID `1960597174104984`, `northwest-wide/00.jpg` ID
  `820984425499749`) are from **2016-06-04** and sit >= 50 m off-corridor on
  EN14 / adjacent approaches. In `wide900`, the nearest post-2020 frame is
  722.3 m away.
- **Missing views requested from user:** street-level photos (either
  direction) directly on Avenida Engenheiro José Rolo covering:
  1. SE loop and fork (`7473`, `5346`, `5336`, `12601`): signage, kerbs,
     `STOP` marking, verge walls/fences, and adjacent factory façades.
  2. Paired bridges (`5338`, `12599`) and approaches (`5347`, `12598`,
     `5335`, `12600`): parapet style/material, deck edge, railings, and
     stream-bank walls.
  3. Roundabout (`5339`, `7105`): central island planting, kerb profile,
     give-way/crossing paint, and corner façades.
  4. Industrial corridor NW towards Aveleda (`3699`, `12602`): warehouse
     elevations, cladding colours, roller doors, perimeter fences, gates,
     and any street signs (no lettering authored without clear references).

Because street-level imagery along the corridor itself is unavailable, the
**visual** track is marked `blocked` pending those views. Warehouse façades,
kerb profiles, lighting, and paver rib geometry are inferred from the 2025
orthophoto and kept free of invented text.

## Visual findings and fixes

Baseline captures in `.cache/capture/celeiros-jose-rolo/` (`before-se.png`,
`before-se-air.png`, `before-se-air150.png`, `before-bridge.png`,
`before-bridge-air.png`, `before-mid-air.png`, `before-roundabout-air.png`,
`before-nw.png`) confirmed the layout and exposed the following defects:

1. **Floating/sinking median paver ribs (`src/streets/celeiros/joseRolo.js`):**
   Measured rib-to-base offsets across the 9 `medianBays` ranged from
   `-0.033 m` (ribs buried beneath the base triangle on `1148024232`) to
   `+0.091 m` (ribs floating 8.1 cm above unpaved ring corners on
   `1148026209`, and `+0.051..+0.075 m` on `1148026210`). Fixed by adding
   `bayFloor(w, x, z) = Math.max(w.floor(x, z, null), w.height(x, z) + .049)`,
   2-level uniform `1 -> 4` triangle subdivision on `paverBase` (no
   T-junctions), and exact barycentric sampling (`makeBaseSampler`) so ribs
   sit strictly `+0.010 m` proud of the base plane everywhere and kerbs sit
   level around each perimeter.
2. **Unverified centre dashes on single-lane carriageways
   (`src/streets/celeiros/joseRolo.js`):** Removed the fabricated dashed white
   centreline from the 10 single-lane `ONE_WAY` ways (including bridges
   `5338`/`12599`), which is absent in the 2025 orthophoto (`se.png`,
   `bridges.png`, `zoom-mid-annot.png`, `nw.png`). Kept the verified
   transverse give-way dashed lines entering roundabout `5339`/`7105` on
   `5335` and `12602`.
3. **Tree 18 clearance (`src/world/sites/celeiros/joseRolo.js`):** Nudged
   tree 18 from `(-2378.7, 4179.1)` to `(-2379.4, 4178.5)`, increasing edge
   clearance to road `7472` from `0.45 m` to `1.05 m` and to `7473` from
   `1.66 m` to `1.79 m`. All 28 trees stay clear of roads, paving, buildings,
   and water.
4. **Sibling block guard (`src/streets/celeiros/joseRolo.js`):** Added
   `|| h.block` in `styleSheds` so custom building models from neighbouring
   streets are never overwritten.
5. **Roundabout centre island:** Verified `roundaboutGrass` (`kind = 8`
   flowerbed) suppresses the automatic broadleaf tree that appeared in
   `before-roundabout-air.png`, and `roundaboutIsland` (`radius = 4.66 m`)
   stays inside the inner edge of `5339` (`>= 5.22 m`) and `7105`
   (`>= 5.09 m`).
6. **Lettering:** Zero new text/signage added.

Remaining visual items (open while `visual` is `blocked`): confirm warehouse
façades/gates, bridge parapets, perimeter walls, and any street signs from
street-level photos; confirm diagonal diamond vs orthogonal grass-paver grid
in `ultra-bay.png`; check pedestrian crossings on `3699`/`12602` immediately
NW of roundabout `5339`/`7105` (visible as two red crossing markers in
`zoom-round-annot.png`).

## Behaviour

`tests/celeiros-jose-rolo.test.mjs` covers all 14 road IDs, roundabout area
kind and kerb clearance, 28 tree clearances, 9 median bays and 19 planted
gaps within compact `127 m` site caps, the `+0.010 m` rib-to-base height
invariant, absence of fabricated single-lane centrelines with retained
roundabout give-way lines, all 4 LODs of styled warehouses, centreline
collision/water checks at `<= 0.5 m` steps, `router.route` checks (foot both
ways, car in permitted directions), and simulated `moveCar` crossings on both
paired bridges `5338` and `12599`.

## Post-build capture commands (for coordinator)

Run after `npm run build`:

```sh
npm run capture -- --at -2390,4168 --heading 305 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-se.png
npm run capture -- --at -2410,4148 --aerial 130 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-se-air.png
npm run capture -- --at -2518,4045 --heading 310 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-bridge.png
npm run capture -- --at -2533,4037 --aerial 90 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-bridge-air.png
npm run capture -- --at -2615,3967 --aerial 85 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-roundabout-air.png
npm run capture -- --at -2790,3820 --aerial 120 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-mid-air.png
npm run capture -- --at -2720,3880 --heading 310 --size 1280x720 --out .cache/capture/celeiros-jose-rolo/after-nw.png
```
