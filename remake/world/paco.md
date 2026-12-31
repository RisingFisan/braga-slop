# Largo do Paço from Rua do Souto

Remake study, 29 December 2026. Street review and owner approval remain
open. The reconstruction is stylised and unsuitable for navigation,
cadastral use or survey measurement.

## Extent and placement

Approach from Rua Dom Diogo de Sousa, past the junction with Rua Nossa
Senhora do Leite. The court opens on the left as Rua do Souto runs east.
There is no separately named Largo do Paço road in this snapshot.

| Rua do Souto road | Fingerprint | Extent in snapshot metres |
| --- | --- | --- |
| 307 | `362cbddf1caa6336` | (-134.3, -57.2) to (-33.6, -72.3). The court is beside the section from (-128.6, -58.2) through (-109.8, -61.2) to (-90.9, -64.1). |
| 16753 | `d3ccfd1c262a03be` | Short spur from (-109.8, -61.2) to (-110.4, -64.5) on the court boundary. |

Roads 9975 and 330 meet 307 at its west end. Their frontages and junction
are outside this study. No roads, access flags or original saves changed.

The [manifest](manifest.json) keeps the large U-shaped building 20123877
as the host. Its three inward edges run from the western entrance corner
(-128.5, -61.9) through (-132.9, -93.1) and (-97.7, -103.1) to the eastern
entrance corner (-91.6, -67.2). The [courtyard helper](../src/pacoFront.ts)
matches these endpoints in either direction. The ordinary baker keeps the
court roof, elevations and collision. The reviewed treatment
retains the 10.03 m height and uses two storeys.

On the Praça do Município side, the snapshot repeats thirteen edges of
the Braganças wing (1469195533) in the larger palace. The importer matches
that chain against the `episcopal` ring and closes the retained palace
along the wing's first edge. The original ground sampling bounds still
set the height of the court and Jardim de Santa Bárbara façades. The
separate wing supplies the west-facing doors, windows, collision and map
outline. The hip dimensions and distant roof shapes are inferred.

The [fountain and west gallery](../sites/paco.mjs) stream from cell `-2,-1`.
The fountain uses the kind 8 snapshot point (-112.4, -78.8), 0.45 m from
the original `palace()` placement in [squares.js](../../src/landmarks/squares.js).
The local negative Z axis follows the 31.51 m west wall. The rotation is
−0.1401017244 radians. In this frame the end of 16753 is within 2 cm of
the fountain axis. Mapillary camera locations were used to find views,
with the snapshot point and walls taking precedence for placement.

## Evidence

Mapillary flat frames. Headings are the reported camera bearings in degrees
clockwise from north. The first seven frames are from 15 February 2025 in
`.cache/refs/accuracy-souto-paco/`. The last two are from 3 September 2015
in `.cache/refs/accuracy-paco-east-look/`. Images stay in ignored local
storage for study only.

| File | Frame | Bearing | Detail used |
| --- | --- | ---: | --- |
| 10.jpg | 1021282876489548 | 317° | Full court, stepped basin, figure and crown, seven north bays, central stone surround and western colonnade |
| 17.jpg | 1774578589775911 | 94° | Eastern street-end gate, dark grilles, painted upper frames and pediment |
| 22.jpg | 611255388292389 | 88° | Relative positions of the gate, half-height grilles and paired windows |
| 23.jpg | 1152896665966558 | 11° | Fountain bowl and projections, large door west of the centre portal, east window bars |
| 24.jpg | 834469392151904 | 341° | Three steps, tall shaft, compact crown, north doors and east corner |
| 35.jpg | 932858855541659 | 295° | Round west shafts, square plinths, level lintel, four pale shutters, iron guards, relief and shallow stone courses |
| 38.jpg | 2078670812580543 | 102° | Both east pediments, street-end gate and upper openings |
| 06.jpg | 473499537203163 | 42.9° | Earlier east elevation and profile of the fountain figure |
| 08.jpg | 946376666118166 | 356° | Wide view connecting all nine east upper openings, two pediments and gate |

The older views establish the spacing across the whole east wing. The
newer views confirm the same main openings and govern shutters, ironwork
and colours. Temporary banners and the older street furniture were omitted.
No lettering was added.

Repeat the searches from the repository root. Match frame IDs if the
candidate order changes.

```sh
npm run refs -- --at -87,-64.7 --radius 70 --kind flat --limit 40 --out .cache/refs/paco-repeat
npm run refs -- --at -133.5,-61.8 --radius 5 --kind flat --limit 9 --out .cache/refs/accuracy-paco-east-look
```

## Inference and checks

The original twelve-sided basin, radial spouts and sculpture primitives
inform the model. The outer step radius of 3.64 m, 7.41 m total height,
fine carving, crown, water colour and proportions are inferred. There is
no spray in the reference views. Fourteen column positions are inferred
from the west perspective and repeated intervals. Their 1.77 m offset,
the gallery depth, stone courses, shutter panels and shield outline are
approximations. The low paving follows the sampled slope underfoot.
The host provides the back wall. Only the fountain and individual column
bases add walk blocks. The palace openings are exterior details.

The first integrated view exposed partly buried lower windows. The host
base is at 4.999 m while the north paving rises from 5.74 m to 6.73 m.
The replacement sills use local terrain at the sides of each opening.
North and east bay widths, mouldings, door shapes and grilles are inferred
from the photographs. The broad double gate has a simplified head.

Run `node --test remake/test/paco.test.mjs` after the TypeScript build.
Seven checks passed on the integrated build. They cover the snapshot point,
grounded footprints, the complete fountain circuit, the entire gallery
passage and all thirteen gaps, both street centre lines in both directions,
the three host edges, the actual baked window positions and a return after
cell eviction. The cell test checks Paço's geometry and collision prefix
so other landmarks can follow in the same packet.

Inspected the following offline captures at 1600 × 900. Use
`npm --prefix remake run capture -- --size 1600x900` with the camera
arguments below and `--out ../.cache/remake/accuracy-paco-<view>-after.png`.
Set `ACTIVITY=off` and, for the walking cameras only, `WALK=1` and `FIRST=1`.
The matching `-before.png` views for souto, column and aerial show the
empty court. The intermediate `souto-check.png` shows the sill issue.

| View | Camera arguments | Finding |
| --- | --- | --- |
| souto | `--at -107,-61.8 --heading 340 --pitch 9` | Clear entry with fountain and west gallery in view |
| column | `--at -124,-60 --heading 333 --pitch 8` | Shafts meet the lintel and sit on individual bases |
| aerial | `--at -112,-79 --aerial 72` | Basin sits on the spur axis and gallery follows the west wing |
| wide | `--at -101.4,-63.9 --heading 335 --pitch 9` | Fountain silhouette and seven north bays, comparable to frame 10 |
| north | `--at -120,-78.3 --heading 6 --pitch 8` | Lower grilles clear the grade and two portal surrounds remain distinct |
| east | `--at -114,-63.7 --heading 61 --pitch 7` | Both pediments, upper row, small grilles and street-end gate visible |
| reverse | `--at -124,-75 --heading 74 --pitch 11` | Stepped silhouette against the east wing |
| passage | `--at -128.9,-70.2 --heading 352 --pitch 2` | Walkable gap between the rear stonework and column bases |
| webgl | `--at -114,-63.7 --heading 342 --pitch 10 --backend webgl` | WebGL 2 fallback shows the gallery and fountain from the opposite side of the spur |

## Still open

Next, start at the end of 16753 and look south from inside the court across
307. Request a current full-width view showing the chain breaks, posts,
thresholds and paving transitions before placing barriers. The references
show chains but leave their full layout uncertain. The main court still
uses the imported ground treatment. Request a view back along the west
gallery from the north corner and close-ups of the fountain crown, stone
relief, north doorway and gate head. A panorama search within 29 m of
(-111, -65) returned none. Entrance operation, full paving, adjoining roofs,
street furniture, crowds and the remaining length of 307 need separate
review. This check grants no street approval.
