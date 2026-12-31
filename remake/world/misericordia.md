# Igreja da Misericórdia

Remake visual study, 29 December 2026. Street and behaviour reviews remain
open. This stylised model is unsuitable for navigation or survey work.

## What the camera shows

Approach along Rua da Misericórdia (1555) to its junction with Rua Dom
Diogo de Sousa (9975) at (-173.2, -52.5). The church stands across the
junction, slightly to the east. Its north face belongs to building
160362963 between (-174.5, -47.9) and (-163.5, -49.3). The neighbouring
granite house to the west is 953084302. The section checked for clearance
follows 9975 east to (-154, -54.5), where 16754 leads to path 7542.
This study covers the portal and the neighbouring frontages visible from
the junction. No whole street is ready for approval.

The following Mapillary images are local study material. Bearings are the
reported camera headings. The panorama bearings describe the centre pixel.

| Frame | Date | Bearing | Evidence |
| --- | --- | ---: | --- |
| 2214633209456501 | 21 March 2026 | 171.8° | Near-frontal proportions, paired columns, stepped bases flanking stairs, dark round-headed door, rectangular light above |
| 1720691489193910 | 21 March 2026 | 185.6° | Full triangular crown and cross, projecting entablature, darker masonry courses and neighbouring balcony line |
| 1594770582324960 | 21 March 2026 | 227.7° | Oblique view of the stair projection and the west edge shared with the granite house |
| 632231765830207 | 15 February 2025 | 122° | Eastward view along the street. The lower pointed portal, battlements and long steps belong to the separate building beyond the church |

Repeat the lookup using the root helper. Inspect the thumbnails before
extracting the perspective view. Keep the images in ignored storage.

```sh
npm run refs -- --at -170,-53 --radius 17 --limit 5 --out .cache/refs/accuracy-se-misericordia
npm run refs -- --at -170,-53 --radius 15 --kind flat --limit 6 --out .cache/refs/accuracy-se-misericordia-flat
python tools/extract_pano.py .cache/refs/accuracy-se-misericordia/01.jpg --heading 185.6 --bearing 116 --pitch 22 --fov 81 --width 700 --height 740 --out .cache/refs/accuracy-se-misericordia/front2.jpg
```

## Model and checks

The [remake adapter](../sites/misericordia.mjs) uses the original church kit's
stone pillars, arch rims, cornices, pediment and cross. The original
[generic church](../../src/landmarks/churches.js) locates the entrance around
(-169, -48.6). The adapter derives that centre and the facing direction
from the imported north edge and keeps the full tapered nave footprint.
The images support a rectangular upper light above the arch. The original
circular opening and side statues are omitted.

The eave at 11.2 m, 2.65 m gable rise, masonry joints, colours, mouldings,
panel pattern, nine steps projecting 2.38 m, other dimensions and rear
roof are inferred. The closed entrance has no interior or interaction.
The imported ring and separate envelopes for the stair and both plinths
block walking. Ornament above head height has no extra ground footprint.
The small carved reliefs and the adjacent roof bell are unresolved.
No text or temporary street decoration was copied.

The [regression test](../test/misericordia.test.mjs) checks the imported
ring, finite mesh and index data, stable placement after vertex reordering,
the stair collision on approach and clear movement both ways on 9975.
Run it from the root with `node --test remake/test/misericordia.test.mjs`.

The baseline WebGPU view showed a flat four-storey residential block.
Repeat the first-person capture with a fresh suffix after rebuilding.

```powershell
$env:WALK='1'
$env:FIRST='1'
$env:ACTIVITY='off'
npm --prefix remake run capture -- --at '-178,-60' --heading 142 --pitch 22 --size 1280x720 --out ../.cache/remake/misericordia-before.png
```

The 1280 × 720 WebGPU comparison on 29 December used the same command with
`misericordia-after.png`. The two additional street views from (-173, -61)
at 162° and pitch 23° and (-156, -54) at 249° and pitch 15° showed the
stairs, portal, four columns and cross, with a clear passage past the
plinths. The 46 m aerial view over (-169, -42) showed the roof meeting
the adjoining granite house. East of the portal, the first build left
an empty paved area and residential windows on the tower site.

## Neighbouring façades

The [granite house](../src/mercyHouse.ts) uses the directed street edge
of 953084302 from (-192.1, -46.6) to (-174.5, -47.9). The existing house
edit controls its height. The special frontage depicts two dark panelled
doors, dressed lintels, two small rectangular apertures and paired slits
on the ashlar base, with pale frames and four separate iron balconies above.
The low door sills follow the local grade. The model omits lettering,
plaques, temporary overhead decorations and unresolved ironwork detail.

The [chapel adapter](../sites/seChapel.mjs) places the lower pointed portal east
of Misericórdia at (-152.65, -45.5), angle 2.978 radians. The imported
snapshot lacks a separate frontage here. The end of path 7542 at
(-152.8, -47.2) and the existing tree at (-144.2, -43.1) constrain the
inferred placement. The model keeps the tree, reuses the plan of 953084305
for the adjoining stone wall and 953084310 for the square tower, and
leaves the building behind them unchanged. Slits, pointed merlons, stone
courses, brackets, an upper lancet, nested arches and a simple cross
distinguish this frontage from the round-headed church portal.

| Mapillary frame | Capture date | Heading | Evidence |
| --- | --- | ---: | --- |
| 1387979010064751 | 21 March 2026 | 226.4° | Four individual balcony groups, two shutterless window rows, church-side slits, lintel and doors |
| 3127359907465976 | 21 March 2026 | 234.1° | Main door, small openings on either side, horizontal ashlar courses and projecting lower sill band |
| 940617495748417 | 21 March 2026 | 254° | Smaller western door and west end of base wall |
| 3890574207863203 | 15 February 2025 | 122° | Lower chapel face, pointed arch and upper light, stone ledges and gable cross east of the church |
| 506069595483779 | 15 February 2025 | 108° | Crenellated side wall, square tower with a slit, tree and raised apron |
| 1368483670817480 | 15 February 2025 | 92° | Four visible risers at the street face of the tower, plain masonry above |

These are different parts of the same approach. The 2026 route turns
before the eastern wall, so the 2025 photographs are clearer there.
Stone colours and course heights, door and window spacing, the side wall
join, tower height, six compressed chapel steps and roof shapes are
inferred. The model separates the two flights to retain access past the
tree. It does not reconstruct the complete raised apron. Both doors and
the chapel are closed. The tower steps, chapel and front steps publish
collision with their geometry.

```sh
npm run refs -- --at -184,-51 --radius 15 --kind pano --limit 6 --out .cache/refs/accuracy-se-house
npm run refs -- --at -159,-54 --radius 10 --kind flat --limit 8 --out .cache/refs/accuracy-se-chapel-centre
npm run refs -- --at -150,-54 --radius 26 --limit 8 --out .cache/refs/accuracy-se-chapel
```

In the first-person capture environment above, use (-166, -53) heading
109° pitch 15° for the eastward view and (-179, -54) heading 202° pitch
23° for the house. The baselines are `chapel-before.png` and
`mercy-house-before.png` under the ignored remake cache.

| Road | Fingerprint | Check boundary |
| --- | --- | --- |
| 9975 | ec9967158bb0ab46 | House, two church façades and tower along Rua Dom Diogo de Sousa. Sweep from (-173.2, -52.5) east to (-134.3, -57.2) and back |
| 16754 | 9bda20b48de785c2 | From (-154, -54.5) south to (-153.3, -50.2) and back |
| 7542 | 91681360b8e1e9ba | Continue via (-153.1, -48.9) to the end of the spur at (-152.8, -47.2) and back |
| 1555 | 7ef3335fbd64dbbb | Viewing approach only from Rua da Misericórdia |
| 330 | eef56dbcb59075fe | North end of Rua Nossa Senhora do Leite beside tower, (-134.3, -57.2) to (-131.6, -35.7) and back |

The regression checks the local collision sweeps in both directions
against the new chapel, the two adapted buildings and cell furniture.
These checks do not cover the whole walking graph or traffic simulation.

The matching `chapel-after.png` and `mercy-house-after.png` WebGPU views
at 1280 × 720 show the pointed portal and the tree between the chapel
and tower, and the change from shuttered windows to a stone base with
two entrances. The additional `mercy-base.png` view from (-174, -54)
at 232° and pitch 8° shows the door sills and paired slits. The aerial
`chapel-roof.png` spans 42 m over (-151, -42), showing the chapel beside
the taller church and the retained tree. The first `chapel-axis.png`
view at (-155, -54.4), heading 165° and pitch 24°, exposed a stone course
across the door. The horizontal bands now stop at the two openings.
The test checks the projecting triangles at both heights and rejects a
continuous course across either opening.

The repeat `chapel-axis-final.png` confirms both openings are clear.
The reverse view `chapel-return.png` from (-142, -52), heading 229° and
pitch 17°, revealed a plain side face beside the tree. The side now uses
the same ashlar courses visible in the February 2025 view. The repeat
`chapel-return-final.png` confirms the masonry continues beneath the
crenellations. All street cameras were clear with nine cells resident.

Request a recent straight-on photograph from Rua da Misericórdia that
resolves the carving above the entrance and a view along Rua Dom Diogo
de Sousa looking west to check the east return and roof. Next, stand
on 16754 facing south toward the pointed portal and check the full
flight, tree and tower against a recent unobstructed photo. A westward
view from Rua Nossa Senhora do Leite would resolve the side-wall join
and continuation of the stairway.
