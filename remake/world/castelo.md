# Rua do Castelo at the end of Rua do Souto

Remake exterior study, 29 December 2026. Street audits and approval remain
open. This stylised model is unsuitable for navigation or survey measurement.

## Placement

The [manifest](manifest.json) places the [model](../sites/castelo.mjs) on one
imported way. The model uses the terrain grade at its origin. The returned
mesh and collision replace the generic building and its solid footprint.

```json
{"building":167193932,"x":89.5,"z":-105,"angle":1.0020221223470362,"inferred":true}
```

The local X axis follows the Rua do Castelo façade from (59.2, −152.4)
to the origin (89.5, −105). Local positive Z faces the street. The snapshot
has two rounded ends. Circle fits to their outer vertices give approximate
centres (94.13, −102.18) at the Largo do Barão de São Martinho and
(59.98, −155.75) by the western spur of Rua do Castelo. The back edge runs
from (71, −166) to (109, −109.4) along Terreiro do Castelo. Cells (0, −2)
and (1, −2) share the same snapshot row. The original rings remain available
for map picking.

The original Brasileira frontage (`54735f4:src/landmarks/brasileira.js`) gives
this way three storeys, an arched ground floor, cream walls, stone trim and
a pitched roof. Its shared façade generator draws the arches on a closed
wall. The unedited remake instead gave it two storeys. The new geometry
uses the original Batch adapter and three-storey proportions. It sets
the ground floor back behind the piers so the public gallery is continuous
under both turns. The rooms behind the barred windows stay closed.

## Evidence

These are Mapillary frames. Headings are the reported camera headings,
including the centre heading for panoramas. The turret crosses the panorama
seam in the view from the Largo. Images and detail crops stay in local,
ignored storage.

| Date | Frame | Heading | What is visible |
| --- | --- | ---: | --- |
| 19 May 2024 | 1498519407438318 | 69.9° | Southern turret, three levels, curved balcony, projecting cornice, dark roof cap and shallow concentric steps. Long row of arches on Rua do Castelo |
| 19 May 2024 | 987381936273343 | 81.9° | Return towards the Largo, continuous ironwork, red-brown frames, stone quoins and recessed wall |
| 15 February 2025 | 658104183297727 | 81° | Three openings around the corner, broad pier bases and step profile from the Rua do Souto approach |
| 15 February 2025 | 4036414233350724 | 290° | Long colonnade, door-height first-floor windows, shorter upper windows and stepped edge on Rua do Castelo |
| 15 February 2025 | 1287427535645933 | 300° | Three straight arches under the short wing, a separate pair of arches over the path beyond it, recessed barred windows and a hanging lamp |
| 15 February 2025 | 652369294136607 | 303° | Stone plinth, ochre band below the windows, iron grilles, rusticated corner and stone treads |
| 15 February 2025 | 1323920328955192 | 300° | View straight through the gallery, repeating ceiling beams, pendant lanterns and open far end |
| 3 December 2023 | 1409159193000209 | 342.9° | Northern part of the gallery and the start of the second rounded end |
| 3 December 2023 | 340999521882214 | 345.9° | Curved north balcony, square piers, arches and downpipe |
| 3 December 2023 | 257336833707246 | 47.9° | Open north return and stonework beside the junction |
| 3 December 2023 | 7253181358060451 | 265.9° | Partial rear elevation at the keep, with infilled openings and a lighter service wall |
| 3 December 2023 | 1087168282452540 | 214.9° | Two panelled doors flanking a paired window on the courtyard side |
| 3 December 2023 | 1153094762481866 | 282.9° | Red-brown framed window followed by three closed iron gates with fanlights |
| 3 December 2023 | 685918346939441 | 299.9° | Those three gates, plain iron balcony above and the near corner of the keep |

The 2025 views confirm the southern arcade and show its underside more
clearly than the 2024 panoramas. The 2023 north views cover a different
stretch. Temporary decorations, street signs and the small wall plaque are
omitted. No lettering is modelled.

Repeat the searches from the repository root. The first command includes
the supplied panorama pair as `00.jpg` and `11.jpg` in the original cache.
Use frame IDs to identify the views if the ordering changes.

```sh
npm run refs -- --at 95,-95 --radius 30 --kind pano --limit 24 --out .cache/refs/accuracy-souto-castelo
npm run refs -- --at 81.8,-106 --radius 14 --kind flat --limit 10 --out .cache/refs/castelo-arcade-corner
npm run refs -- --at 109,-108 --radius 14 --kind flat --limit 10 --out .cache/refs/castelo-arcade-largo
npm run refs -- --at 65.7,-133.6 --radius 26 --limit 10 --out .cache/refs/castelo-arcade-west
npm run refs -- --at 52.8,-156.7 --radius 23 --limit 8 --out .cache/refs/castelo-arcade-north
npm run refs -- --at 80.1,-160 --radius 14 --kind flat --limit 8 --out .cache/refs/castelo-arcade-back
npm run refs -- --at 98.5,-146.5 --radius 5 --kind flat --limit 14 --out .cache/refs/castelo-arcade-court
```

## Street coverage

| Road ID | Relationship to this frontage |
| --- | --- |
| 1553 | Rua do Castelo from (81.6, −92.2) past the arcade to (52.7, −154.2), then around the north end to (68.1, −172.4) |
| 8774 | Unnamed pedestrian link from the end of Rua do Souto at (74.1, −88) via (81.6, −92.2) to (115.8, −98.8) opposite the southern turret |
| 9980, 604 | Approach on Rua do Souto and the junction with Rua de Janes at (71.8, −87.3) |
| 1554, 13312 | Terreiro do Castelo behind the building from (111.1, −107.8) via (97.9, −128.2) to (75, −165.3) |
| 8771, 18873 | Southern connection from the Largo and the short path beside the castle keep |
| 4502, 3704, 8808 | Western spur, footpath and northern connection at the far end of Rua do Castelo |

This is a building study only. The approaches and junctions identify routes
to keep clear. They have not received complete street audits.

## Checks

Run `node --test remake/test/castelo.test.mjs` after the remake build. The
two focused tests passed on 29 December 2026. They check all 29 modelled
openings in both directions, the visible soffits, solid piers, closed gates
beside the keep, both tower caps and the gallery route. The two owner cells
publish one building.
Preview, undo, removal and a fresh worker transfer retain the geometry and
collision. The checks include neighbouring footprints and street furniture
on the approach roads and the current centre walking paths. The 1,950
samples over the shallow steps sit 2–16 cm above the terrain. Walking uses
the continuous ground underneath.

The following captures were inspected at 1440 × 900. From the repository
root use `npm --prefix remake run capture --` with the options below plus
`--size 1440x900 --out ../.cache/remake/castelo-NAME.png`. For walking
views set `WALK=1`, `FIRST=1` and `ACTIVITY=off`. The matching baseline
images have `before-` ahead of `souto`, `largo` and `plan`.
The first eight views use the integrated offline build. For the last three
I loaded the updated building from `cellBaker` into both cells in memory
to check the later courtyard changes in the same game. Repeat those views
after the next shared build. All walking cameras reported clear.

| Name | Options | Check |
| --- | --- | --- |
| souto | `--at 80.4,-92 --heading 32 --pitch 13` | View from Rua do Souto. The two-storey ochre block gives way to cream façades, an open arcade and a stepped corner |
| largo | `--at 113.8,-100 --heading 295 --pitch 15` | Three bays on the return, with the recessed wall and an open turn |
| plan | `--at 80.6,-131.8 --aerial 82` | Both round caps, tapered roof and the narrow path beside the keep |
| janes | `--at 75,-89 --heading 44 --pitch 16` | Full turret silhouette from the junction |
| gallery | `--at 94.13,-102.18 --heading 328 --pitch 1` | Clear view through the arcade from the south |
| north | `--at 54.8,-161.1 --heading 134 --pitch 24` | Northern arch soffits, supports and balcony edge |
| gallery-return | `--at 59.98,-155.75 --heading 147 --pitch 0 --backend webgl` | Reverse view under the arches on WebGL 2, clear towards the Largo |
| street | `--at 68.2,-129.6 --heading 136 --pitch 11` | Long view along Rua do Castelo towards the curved steps at the south end |
| back | `--at 84.9,-159 --heading 245 --pitch 13` | Infilled arches and the paired window north of the keep |
| terreiro | `--at 76.4,-164.8 --heading 144 --pitch 5` | View along the path below the rear balcony |
| court | `--at 99.7,-142.9 --heading 238 --pitch 9` | Closed iron gates beside the keep and the balcony returns |

## Inference and next check

The exact bay count on the long side, floor heights, gallery depth, pier
spacing, step heights, roof construction, ironwork pattern, north cap
and rear window spacing are inferred. The courtyard frames show the order
of the three gates and adjacent window. Their position relative to the keep
is approximate. The short wing stops at the building edge.
Two further arches visible across the entrance to Terreiro do Castelo lie
outside the imported footprint and are omitted. The rear wall is simplified.

The checks cover the nearby segments of 1553, 1554, 13312, 8771, 8774,
8808, 18873, 9980 and 604. A separate probe found that 3704 and 4502 meet
at (48.7, −154.5) on the existing solid of way 167119688. The adjacent
passage is already blocked without this model. It is outside this change.

Next start at (52.7, −154.2) on 1553, look west along 4502 into 3704 and
check the covered passage through 167119688. For a full audit, obtain a
clear view through that passage, a current north elevation from across
the junction, and a continuous view along the rear from Terreiro do Castelo.
Check the detached arches looking back from the keep towards the Largo
before placing their central pier on the pedestrian connection.
