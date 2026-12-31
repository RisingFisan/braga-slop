# Walking past City Hall and the Sé terraces

Remake behaviour check, 29 December 2026. Street approval remains open.
Walking lines and clearance dimensions are inferred for play. This stylised
city is unsuitable for navigation, cadastral use or survey measurement.

## Street evidence

Mapillary headings below are the reported camera bearings. Photos stay in the
ignored reference cache. The images establish the arrangement of the street.
All distances below come from game geometry.

| Road | Date and frame | Heading | Observation |
| --- | --- | ---: | --- |
| Praça Municipal 19590 | 29 Sep 2025 · 1425742111847015 | 164.9° | Looking east at about 79°, the zebra crosses the narrow opening beside City Hall. |
| Praça Municipal 19590 | 30 Jun 2019 · 4081287281932551 and 767695497247107 | 244.4° and 227° | Looking towards Rua Dom Frei Caetano Brandão, a narrow raised strip follows the barred City Hall windows. Parked cars obscure parts of the opposite edge. |
| Rua Dom Paio Mendes 1448 and Rua Dom Gualdim Pais 1449 | 21 Mar 2026 · 1679471853152416 and 1008318835564986 | 243.7° and 236.5° | The pale centre strip stays open between the seating groups. The side street meets it beside the folded parasols. See the [terrace study](terraces.md). |

Repeat the searches from the repository root.

```sh
npm run refs -- --at -300.2,-127.5 --radius 32 --kind any --limit 6 --out .cache/refs/remake-lanes-municipal
npm run refs -- --at -271.6,-139.2 --radius 15 --kind any --limit 6 --out .cache/refs/remake-lanes-municipal-east
npm run refs -- --at -237.8,21.7 --radius 27 --kind pano --limit 5 --out .cache/refs/remake-lanes-paio
```

## Collision and routes

On 19590 between (-271.6, -139.2) and (-311.2, -125.1), both ends of the
eastbound walking line clear building 108390206. Its 2.58 m offset passes
about 1.15 m inside the original northwest corner. The detailed City Hall
collision outline also blocks it. The opposite frontage obstructs the other
direction. Neither pavement has space for a straight through line here.

[Lane generation](../src/lanes.ts) sweeps each proposed walk with the same
0.36 m clearance as the player. A blocked line can move within its pavement
or towards the centre or edge of a walking path. Where a pavement has no
authored width, the existing 0.63 m offset from the carriageway is treated
as its midpoint. A failed search leaves the direction out of ambient
activity. The street geometry, player collision and traffic lanes stay
unchanged. Four of the eight walking lines on 19590 remain. All six directions
on 1448 and 1449 remain open. The western approach on 16607 has no generated
pavement links in this snapshot.

Each proposed walking turn follows the four straight steps of the curve in
[activity](../src/activity.ts). The fallback for a waiting walker checks
the direct return between the two stopping points. A walker interrupted
midway still relies on the live collision check at each step.

## Verification

After building, run the focused regressions from the repository root.

```sh
node --test remake/test/lanes.test.mjs remake/test/activity.test.mjs remake/test/municipal.test.mjs remake/test/terraces.test.mjs
```

The [lane tests](../test/lanes.test.mjs) cover the imported and detailed
City Hall outlines, a partial obstruction, a fully blocked path, a curved
turn, a divider and an edited bench on a cell seam through undo and reload.

The district check used 396 packaged cells, 125 reviewed edits, nine
landmark hosts and 14 seating groups. For each of the 320 playable cell
centres, combine the nine resident cells as in the viewer, including
furniture, raised kerbs, railings and the local underpass restrictions.
Sweep each walking line without sliding and check each possible outgoing
turn separately. Repeating with the reviewed source edits gave the same
results.

| Check | Result |
| --- | --- |
| District with all shapes resident | Of 13,251 previous walking lines, 824 hit obstacles. Forty could shift safely. All 12,467 retained lines cleared the sweep. |
| Connections | Nine of 26,073 candidate turns crossed an obstacle and were rejected. Both venue links and all 6,260 vehicle lanes matched their previous geometry. |
| Streaming windows, counting repeated links | 95,846 walking lines cleared. Of 194,880 possible turns, 75 were blocked and all 75 were rejected. |
| Busy activity at 50 ms per tick | Two seconds per fresh window, 1.5 seconds per window retaining actors between neighbouring cells and one minute each at 19 landmark and street locations. Across 1,676,687 pedestrian positions, no wall contacts or actor overlaps were observed. |

One rejected turn joined Rua Madre de Deus (1419) to Largo da Madre de
Deus (11564). The others were within 11425, 17663, 327, 17561, 16601,
19785 and 1366. These are simulation checks only.

## In-game views and remaining gaps

The inspected WebGPU captures used the 123-edit build at 1600 × 900 with
`WALK=1`, `FIRST=1` and `ACTIVITY=busy`. Use
`npm --prefix remake run capture -- --size 1600x900` with the arguments
below and `--out ../.cache/remake/<filename>`.

| Filename | Arguments | Observation |
| --- | --- | --- |
| lanes-municipal-west.png | `--at -310,-125.6 --heading 80 --pitch 5` | Both frontages pinch the road at the corner. |
| lanes-municipal-east.png | `--at -289.8,-132.8 --heading 244 --pitch -4` | The westbound view shows the side windows, narrow gap and crossing beyond. |
| lanes-paio-west.png | `--at -284.5,36.8 --heading 71 --pitch -4` | Walkers follow the paving between the tables towards Sé. |

The narrow stone edge visible in the older City Hall frames is simplified
in the game. A current unobstructed view along both kerbs would help assess
whether there is room for a continuous pavement past the corner. A future
street pass should also recheck seasonal seating and the shop thresholds
on both sides of Rua Dom Gualdim Pais. No street or original-game approval
is implied.
