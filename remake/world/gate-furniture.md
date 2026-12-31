# Arco da Porta Nova · west forecourt

Remake study, 29 December 2026. Approach the arch from Campo das Hortas
along Rua Dom Diogo de Sousa. The blue house and its café tables are on the
left. A red hydrant stands just around the yellow corner on the right.
The granite seats flank the approach, leaving the crossing open.

## Evidence

Mapillary images were studied locally via the root `npm run refs` helper.
Headings below are the reported camera bearings, including the centre
heading of each panorama. No photos, lettering or construction equipment
are included in the model.

| Date | Frame IDs and headings | Visible evidence |
| --- | --- | --- |
| 21 Mar 2026 | 1054787423820395 · 312.2°, 1549742926275275 · 307.8°, 2147691049477200 · 291.6° | People sitting on separate stone cubes beside the crossing, a clear central approach and light open parasols by the blue house. The crowd hides part of the southern row. |
| 15 Feb 2025 | 1313579139975102 · 46°, 1249180019513264 · 35° | Raised pavement at the sides of the crossing, staggered cubes, light blue tubs and metal seats. |
| 15 Feb 2025 | 1179566430172961 · 282°, 1273506570425222 · 281° | Six cubes along the northern kerb, beside a large bin and a potted tree. |
| 15 Feb 2025 | 1147439283069440 · 302°, 1300816554498097 · 278° | Pale square planters on short legs, pruned trees, splayed silver chair frames, wood-toned seats and folded dark umbrellas. |
| 15 Feb 2025 | 486960337788744 · 118°, 1298140834826021 · 92° | Short red hydrant with side outlets at the west-facing foot of the yellow corner, near the first window. |
| 15 Feb 2025 | 9109629532462070 · 96°, 2268662223519920 · 94° | Two dark rectangular planters with greenery and a thin frame above the rim. |
| 15 Feb 2025 | 3602979873335620 · 280° | Temporary hoarding, crane and retail displays obscure the inner frontage. No permanent placement inferred there. |

## Inferred layout

On the 1024 px flat views the middle cube in frame 1313579139975102 is
about 45 px high and 45 px across its visible front. Seated people in the
newer panoramas give a second scale cue. Each model is 0.41 m square with
a level seat 0.445 m above the centre grade. Six form the northern line.
The other six approximate the returns and the southern group around the
mapped bin and footways. Their count and spacing remain uncertain.

In frame 1298140834826021 the hydrant spans about 67 px against a roughly
205 px opening behind it. The model is 0.74 m high. The outdoor furniture
uses the newer open shade and the clearer winter views of the frames and
pots. Four two-seat tables, two parasols, two olive-like trees and two
screen planters represent the visible groups. Species, dimensions, angles,
counts and positions are estimates. Umbrellas and tables can move over time.

The [manifest](manifest.json) stores `gateFurniture` sites in metres with
angles in radians. The [adapter](../sites/gateFurniture.mjs) samples the grade
under each solid. Each table, chair and stand has its own footprint.
The owner's cell publishes the mesh and collision together, including the
table setting that projects over the seam at X = −384 m.

## Checks and open work

The affected stretch is the west end of 21005, between the junction at
(−389.4, −22.9) and the arch at (−362, −26.8). The northern row is beside
Rua dos Biscaínhos (1441) and the end of path 17525. The southern group
faces Avenida São Miguel-o-Anjo (1954) beside paths 14342 and 13775.
Adjacent clearance checks include 17689, 14292, Rua Andrade Corvo (2540),
the passage (21004) and the east approach (6693).

Run `node --test remake/test/gateFurniture.test.mjs` after building.
The tests cover ground contact on a slope, full road widths, pedestrian
lanes, a 1 m clearance along the first centre and station legs, the
crossing camera, foliage clear of the canopies, and both cells after
eviction and return.

The offline before and after comparisons used 1600 × 900. For ground
views set `WALK=1`, `FIRST=1` and `ACTIVITY=off`. Append each row's options
to `npm --prefix remake run capture -- --size 1600x900` and direct the
output to a separate file under `.cache/remake/`.

| View | Capture options |
| --- | --- |
| West approach | `--at -390.5,-21.95 --heading 78 --pitch 3` |
| Return towards Campo das Hortas | `--at -369,-25.6 --heading 263 --pitch -5` |
| Both pavement edges | `--at -381,-23.6 --aerial 27` |
| Southern crossing towards the blue house | `--at -389.4,-19.2 --heading 46 --pitch 1` |
| Yellow corner | `--at -380.7,-24.1 --heading 118 --pitch -5` |
| Northern row | `--at -382.85,-26.1 --heading 282 --pitch -8` |
| Café furniture | `--at -378.5,-25.1 --heading 324 --pitch -7` |

The first crossing placement interfered with the southern camera. Moving
the nearest cube clear of the walking line restored that view. The northern
return was set back to clear the full width of the paving. The parasols
were narrowed to keep their skirts out of the central tree.

The 29 December offline check covered both WebGPU and the WebGL 2 fallback.
At 1280 × 720, a third-person run from (−389.4, −22.9) through the arch
to (−355.6, −27.65) and the first station leg both kept the full 3.65 m
camera distance. Both first-person returns stayed clear across the seam.
A separate 220-frame stress sample found no contact with the furniture in
2,269 position checks of 13 nearby actors. This is a short gameplay check.

The street audit remains open. A recent unobstructed view along the west
kerb from the Campo das Hortas crossing towards Rua dos Biscaínhos would
help confirm the southern count. A side view towards the yellow corner
would establish the current position of the two screen planters.
This stylised reconstruction is unsuitable for navigation or measurement.
