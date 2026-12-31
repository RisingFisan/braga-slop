# Braga railway station exteriors

Remake field notes, 29 December 2026. The view west from Rua Andrade Corvo
leads to Largo da Estação. The bus stop Rotunda Estação I remains an outdoor
destination. Both station buildings are closed exterior models. This pass
covers their envelopes and access clearance only. Street review remains open.

## Placement and integration

Use the two `station.exteriors` entries in [manifest.json](manifest.json).
The anchors and rotations come from the original
station (`54735f4:src/landmarks/modern.js`), checked against the imported
footprints. They are inferred, in game metres and radians. X points east,
Z south, Y up. Local +Z faces the street. For local coordinates `u,v`,
the horizontal offset is `(u cos a − v sin a, u sin a + v cos a)`.

| Building | Stable source way | x, z | Angle | Grid y at anchor | Snapshot row in this build |
| --- | --- | --- | --- | --- | --- |
| Glass headhouse facing Largo da Estação | 570465035 | −755.53, 123.82 | −2.786 | −26.623 | 8123 |
| Old passenger building west of the tracks | 267328255 | −802.4, 169.8 | 1.928 | −26.270 | 2595 |

Call [`station(site, grade(grid, site.x, site.z))`](../sites/station.mjs) once per
source host. The site carries `building`, `x`, `z` and `angle`. Use the source
way to replace that building's generic bake. Use the row only to deduplicate
packets within one import. Keep the original rings on the source record for
selection and the map. Publish the returned indexed `positions`, `colors`
and `indices` with `blocks` as the packet's walk collision. Each block contains
one flattened XZ ring. Both detailed meshes replace their corresponding
distant masses while resident.

The modern building has nine blocks, including the four free-standing
entrance piers. The space under the lintel leads to closed glazing. The
roof edge is about 24.55 m above the anchor. The 4.68 m radius steel sphere
is centred at local (0, 24.15, 4.65). The old station has three blocks, two
low wings and a taller central range. The floor is 0.17 m above its anchor.

## Inferred platform and approaches

The level flagstones run around both ends and project farther out beside
the taller central range on the car park side. All 35 closed doors have
an 11 cm sill above the paving. Seven lower granite treads descend to the
yard, each 30 cm deep with a 16 cm rise. The ground covers the lower steps
on the uphill sides. The building mesh and `platformFloor` use the same
rectangles. The outer step ends at local V −11.45 m, clear of the ballast.
The [terrain fit](../compiler/stationGrade.mjs) continues the concourse towards
the north entrance, easing back into the parking loop. The buffer ends
follow the first track's datum where the ground triangles also carry the
rear footway. These levels, stairs and edges are inferred for free roam.
They do not represent surveyed dimensions or a boarding route.

Use the [platform tests](../test/station-platform.test.mjs) to check the
compiled footways, both ends of each sill, the walk across the cell seam,
the stair returns and the clearance at all six buffers. For a walking
capture use (−789.06, 134.22) at 200.46°, pitch 10° for the north entrance,
(−787.21, 151.99) at 209°, pitch 5° along the platform and
(−807.60, 209.49) at 5°, pitch 6° for the south return.

## Reference evidence

[IP Património](https://www.ippatrimonio.pt/pt-pt/node/4232) identifies the
retained old building and the metal sphere above the new façade. Mapillary
frames below give the visual evidence. Headings are the supplied camera
headings in degrees. A second angle after a slash gives a selected viewing
bearing within a panorama. Panorama headings can drift relative to the map.

| Captured | Mapillary ID and angles | Observed detail |
| --- | --- | --- |
| 2026-03-21 | [37930446546570537](https://www.mapillary.com/app/?pKey=37930446546570537) 281.9 / 250, [2149880375571432](https://www.mapillary.com/app/?pKey=2149880375571432) 263.9 / 258 | Four concrete piers, wider outer pair, dark glazed entry, pale lintel and raised light capitals **ESTAÇÃO DE BRAGA** along its projecting top edge. The name is reflected in the glass behind it. |
| 2026-03-21 | [1342275810999840](https://www.mapillary.com/app/?pKey=1342275810999840) 308.5 / 289, [1781926936465010](https://www.mapillary.com/app/?pKey=1781926936465010) 265.3 / 285, [942357041524607](https://www.mapillary.com/app/?pKey=942357041524607) 252.2 / 239 | Roof-height open metal sphere with projecting hoops, panel joints and grouped dark vertical fins. Two cantilevered slabs frame a glazed band above the dark ground-floor wings on the Rua do Caires approach. |
| 2026-04-11 | [1335565061734656](https://www.mapillary.com/app/?pKey=1335565061734656) 176.1 / 212, 278 and 282 | West exit and glass canopy. Opposite it, the old building's north end has a hipped terracotta roof, stone trim, two arched windows flanking one door and a small dark-on-white **BRAGA** plaque centred above the door. |
| 2026-03-21 | [2126851355383184](https://www.mapillary.com/app/?pKey=2126851355383184) 173.9 / 266, [1547640159754897](https://www.mapillary.com/app/?pKey=1547640159754897) 199 | Views along the platform face show white three-part timber leaves, divided fanlights, rounded stone surrounds and the blue-and-white tile band. |
| 2026-03-21 | [2013973622580928](https://www.mapillary.com/app/?pKey=2013973622580928) 196.7 / 254, [1367994722150222](https://www.mapillary.com/app/?pKey=1367994722150222) 199.1 / 296 | Central cornice, upper rectangular windows and shallow iron guards. The platform clock, plaques and wayfinding remain outside this exterior pass. |
| 2020-07-18 | [217999629830585](https://www.mapillary.com/app/?pKey=217999629830585) 210.9 | Earlier street-level check of the entrance and pier spacing. The March 2026 views take precedence for the current façade. |

To check the lettering at full resolution, use bearing 250°, pitch 39° and
59° field of view on 37930446546570537. Cross-check at 258°, 31° and 50°
on 2149880375571432. The old name tile is visible at 282°, −4° and 62°
on 1335565061734656. Only those two names appear on the meshes.

For local study, run the root helper with each target below. Keep all
photos and extracts in ignored `.cache/refs/accuracy-station/`. Match the IDs
above in each `candidates.json` because download order can change.

```sh
npm run refs -- --at -747,95 --radius 19 --kind pano --limit 8 --out .cache/refs/accuracy-station/roundabout
npm run refs -- --at -728,126 --radius 19 --kind pano --limit 5 --out .cache/refs/accuracy-station/east
npm run refs -- --at -811,160 --radius 65 --kind any --limit 8 --out .cache/refs/accuracy-station/historic
npm run refs -- --at -789,173 --radius 16 --kind pano --limit 9 --out .cache/refs/accuracy-station/platform
npm run refs -- --at -790,147 --radius 10 --kind pano --limit 8 --out .cache/refs/accuracy-station/north
npm run refs -- --at -755,82 --radius 19 --kind any --limit 6 --out .cache/refs/accuracy-station/largo
```

## Clearance and review

The [focused tests](../test/station-exterior.test.mjs) sweep the following
snapshot polylines in both directions with half the mapped width as the
collision radius. These are geometric clearance checks against the station
solids. They confer no access rights, lane directions or street approval.

| Extent | Snapshot road IDs |
| --- | --- |
| Largo da Estação frontage from (−759.3, 94.9) to (−740.5, 102.3), fingerprint `ba2997ea0392f02d`, and east continuation | 5327, 13579 |
| Rua Nova da Estação, Rua do Caires and parking access | 9412, 139, 9408, 9409 |
| Modern entrance spur, approach from the bus stop, lateral paths and forecourt | 15984, 15985, 17624, 17625, 13994, 21018 |
| Eastern footway and connections | 13993, 16042, 17628 |
| Rear footway, link toward the old building and car park perimeter | 8753, 15986, 21017 |

The initial right inner pier clipped the diagonal from (−761.5, 105.8) to
(−754.7, 121.2) on 15985. Moving the pier line inward leaves about 0.95 m
from the centreline at its closest point. The 1.8 m paths pass both behind
and between the piers. Tests also compare eye-level mesh hits with collision,
check the foundation against terrain, verify worker transfer and rebaking,
and sweep the existing station walk and outbound drive.

Run from the root after the shared build.

```sh
node --test --test-concurrency=1 remake/test/station-*.test.mjs remake/test/railway.test.mjs remake/test/cellBaker.test.mjs
```

The integrated offline captures below are in `.cache/remake/`, named
`accuracy-station-after-<view>.png`. The matching `before` series for
front, stop, west and aerial shows the generic apartment façades. Use
`WALK=1`, `FIRST=1` and `ACTIVITY=off` for the street cameras with
`npm --prefix remake run capture -- --at <x,z> --heading <deg> --pitch <deg>`.

| View | Position | Heading, pitch | Resolution and backend |
| --- | --- | --- | --- |
| front | −747, 95 | 198°, 16° | 1280 × 720 WebGPU |
| stop | −766.9, 100.8 | 155°, 20° | 1280 × 720 WebGPU |
| largo | −742.7, 89.5 | 200.4°, 18° | 1600 × 900 WebGPU |
| caires | −731.4, 122.4 | 262°, 25° | 1600 × 900 WebGL 2 |
| end | −791, 126 | 185°, 11° | 1280 × 720 WebGPU |
| platform | −780, 172 | 276°, 11° | 1600 × 900 WebGPU |
| west | −829, 158 | 110°, 10° | 1600 × 900 WebGPU |
| aerial | −778, 156 | `--aerial 86` | 1280 × 720 WebGPU |

These in-game views predate the final globe adjustment, lighter door
frames, grey lower wings and horizontal courses on the old base. The wider `largo`
view showed the lower ribs overlapping the station name. Restoring the
original radius and moving the globe forward on brackets separates the two
by about 1° in the computed view. A regression test checks their projected
separation. Recheck `largo` and `stop` on the next integrated build.

## Next evidence needed

Start beside the parking loop on 9409 at (−802.3, 129.9), looking south
along the old building. Obtain a current broadside view from the car park
looking east or southeast at the west façade, including the south return,
upper openings and ground levels. The Circular Norte street cameras see
the retaining wall or tunnel, and the platform views cover the other side.
Also obtain an end-on or overhead view of the platform roof and its
connection to both buildings before modelling the wider rail site.

The long west elevation repeats the platform architecture by inference.
Bay counts, metalwork, colours, tile repeat, glazing, dimensions, supports
and rear treatments are stylised. Small lettering, flags, adverts, trains,
track structures and a station interior are omitted. No street or original
game approval is implied. Unsuitable for navigation or survey measurement.
