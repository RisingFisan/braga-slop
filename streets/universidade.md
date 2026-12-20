# Rua da Universidade · 2026-12-19

The first visual pass covers 83.3 m of road 15686 from the east service drive
18448 at (2621.2, −1279.5) uphill to (2635.6, −1361.5), just before Rua de
Barros. The second pass follows the bend to the campus service drive 4994,
bringing the modelled stretch to about 142.5 m. The southern end of 15686,
the junction details and the rest of the street remain open. The tracker
gives the endpoints of each full road.

## Street evidence

Mapillary flat pairs from 24 March 2024. To recover the thumbnails use
`npm run refs -- --at 2625,-1325 --radius 135 --kind any` for the middle
pair and repeat at the other targets with `--radius 26`. Select by ID.
The provider reports the same heading for front and rear cameras. The campus
on the west and houses on the east identify the reverse views. Bearings
below are approximate. The bus obscures parts of the northbound view.

| Target | Southbound frame and bearing | Northbound frame and bearing | Evidence |
| --- | --- | --- | --- |
| 2621,−1280 | 1088399062395933 · 191° | 941426447194395 · 11° | Service drive, campus gate beyond it, cream house, ochre gates, stop |
| 2625,−1302 | 270118169473606 · 191° | 944053016889622 · 11° | Unmarked granite parking, yellow campus edge, wall and narrow footway |
| 2625,−1325 | 407941161838443 · 192° | 429844396089760 · 12° | Broken white edge, unmarked road centre, transverse parking, gables |
| 2633,−1344 | 391625283766778 · 196° | 772995524466459 · 16° | Trees among bays, black railings, setbacks, low walls |
| 2636,−1365 | 1083388252930272 · 186° | 2036662783386732 · 6° | Pink trim, last driveway, wall, approach to 581 |

## Comparison

Run `npm run build` then `npm run capture --` with these arguments. The
before and final views used the default 13:00 lighting and 1280×720 size.
Local results are in `.cache/capture/uni-{before,final}-{north,south,air}.png`.
The original build reported a crowd shader error after writing the baselines.
All final captures exited cleanly.

| View | Arguments | Findings |
| --- | --- | --- |
| North | `--at 2622,-1282 --heading 10` | Replaced the generic centre dashes and solid white edges on the straight. Yellow now follows the campus kerb and short white dashes border the setts. |
| South | `--at 2635,-1364 --heading 190` | Added a sloping stone wall with a setback by stop 1547. The wall used to be absent. |
| Overhead | `--at 2628,-1321 --aerial 115` | Parking opens directly onto the road. Eight tree pits keep the mapped trunks out of the walk. The two drives have no reserved bays. |
| Residential, final only | `--at 2625,-1323 --heading 76 --pitch 9 --fov 82` | Replaced generic façades with shutters, balconies, garden walls and gates. Checked the middle frontage in `uni-houses.png`. |

Footprints 365700631, 365700623 and 365700638 run south to north. The
two-storey treatment, flat southern roof, two gables, window spacing, colours,
gate positions and heights are interpretations of the visible elevations.
Ten usable slots in five pairs fit the mapped tree gaps. The real strip is
unmarked. Counts, dimensions, line lengths and wall offsets are estimates.
No new lettering. The game still has fuller foliage, a more regular wall
texture and less road wear than the photos. Check external stairs, rear and
side façades, garden planting, wall returns and the driveway kerb drops.

## Behaviour

`node --test tests/universidade.test.mjs tests/streetparking.test.mjs`
checks both walks and lanes at 0.25 m intervals from 5 to 78 m along the
straight with furniture loaded. Both walks stay paved, with under 0.027 m
rise per sample. The drive openings and garden passages are clear of solids.
Gates stay closed. The tests also check collisions, all four building detail
levels, paint across the tile boundary and parking clearance for all cars.

Endpoint routes passed wall and water checks at intervals up to 0.28 m.
Lengths below are game metres. Walking was checked both ways. Cars were
checked in both directions except where the packed road is one-way.

| Roads in order | Foot | Car |
| --- | --- | --- |
| 1003, 1004, 1005, 1006, 7543 | 21.49, 21.09, 60.36, 22.52, 25.57 | 22.02, 21.09, 60.36, 22.52, 25.57 forward |
| 15685, 15686, 15687 | 23.10, 160.22, 42.86 | Same |
| 6934, 459, 12022 | 114.61, 79.06, 60.40 | Same |
| 18448, 581 | 61.62, 193.10 | Same |
| 616, 4082 | 29.59 each | 27.81 each forward |

Endpoint routing can shorten curves and share the same path between the
campus entry and exit. It leaves access permissions, actual turns, mixed
traffic, bus boarding at 1434 and 1547 and full pedestrian traversal to
check. No changes to the routing graph. The campus gate at 616/4082
and the 15685 transition remain open.

## Rua de Barros to the campus service drive · 2026-12-19

The second pass starts at (2635.6, −1361.5) on 15686, passes the mouth of
Rua de Barros (581) at (2637.6, −1373.4) and reaches the junction with
4994 and 15687 at (2639.5, −1420.5). The stone wall ends at (2633.8, −1416.4)
to leave the drive clear. Only the approaches to 581 and 4994 were inspected.

Mapillary flat pairs from 24 March 2024. Run
`npm run refs -- --at 2639,-1384 --radius 19 --limit 6` and repeat for each
target below. As above, identify the two lenses by the wall and buildings.

| Target | Southbound frame and bearing | Northbound frame and bearing | Evidence |
| --- | --- | --- | --- |
| 2639,−1384 | 1923879034694113 · 182° | 955058779350688 · 2° | Junction, stone wall and recycling inlets |
| 2639,−1397 | 399404712828111 · 184° | 214297741776741 · 4° | Junction and chequered granite crossing |
| 2639,−1397 | 1516803165570468 · 182° | 403356612302403 · 2° | Crest and ramps |
| 2639,−1404 | 1294408775295114 · 184° | 329858253411728 · 4° | Two parked vehicles, trees, granite checks and silver inlets |
| 2639,−1414 | 972377784233094 · 186° | 1066206354681789 · 6° | Campus-side H7 sign and service drive |

The DGT 2025 orthophoto in `.cache/uminho-refs/ortofoto-desportivo.png`
shows the roof outlines, bend and junctions. Frame locations vary by a few
metres. On OSM way 1355980548 the hump node 512536265 fixes the crossing
at (2638.9, −1397.6). The existing zebra at (2651.2, −1380.3) on 581
corresponds to node 10272039259. The three silver inlets sit west of the
mapped recycling point 3697043356 at (2648.8, −1389.8), following the kerb
in the photos. Inlet spacing, tree positions, the two unmarked parallel
spaces and the crossing dimensions and pattern are estimates.

Compared `.cache/capture/barros-{before,final}-{north,south,air}.png`
at 1280×720 and 13:00 using the same build and capture commands as above.

| View | Arguments | Findings |
| --- | --- | --- |
| North | `--at 2638.2,-1386 --heading 2 --pitch -5` | Replaced the generic road paint with the raised crossing. The chequers meet both kerbs and one sign stands by the campus wall. |
| South | `--at 2639.1,-1415 --heading 182 --pitch -5` | The wall follows the hill. Parking ends before the ramp. The inlets leave a through walk. |
| Overhead | `--at 2638,-1394 --aerial 79` | The widened east footway wraps around the parking. The side-street zebra and campus driveway stay clear. |

`tests/paving.test.mjs` checks the 6.6 × 4.8 m table, its 3 m crown,
two 0.9 m ramps, 0.144 m rise and 12 × 8 granite pattern against the
walkable surface. The asphalt and granite now share packed vertices.
The regression test samples both joins at 1 mm intervals across each seam.
`tests/universidade.test.mjs` checks the two bays, furniture and both walks
from z = −1384 to −1415. With furniture loaded and no traffic, the first
car model crossed in both directions. Each run started 10 m from the centre,
1.65 m right of the centreline at 6 m/s and travelled 20.22 m in 200 steps
at 60 Hz. Minimum speed was 5.97 m/s.

`npm run ci` passed all 526 tests and seven route checks. For an offline
performance check, run the drive scenario in `tools/profile.mjs` for four
seconds at 1280×720 with the car at (2640, −1385), heading 0.04 radians,
and the city centred there. On a Radeon RX 6900 XT the median frame took
2.9 ms on low and 6.8 ms on high. Neither run logged errors. The straight
drive goes beyond the crossing and slows at the bend. These short runs
leave turns and mixed traffic to check.

The west bank height, curved
balconies and stairs of 41678956, smaller street furniture, boarding at
both stops and full traversal of the adjoining roads remain open.

## Campus drive to Braga Studium · 2026-12-19

The third pass covers all 42.86 m of 15687 (OSM 1355980549) from
(2639.5, −1420.5) at 4994 to (2650.6, −1461.9) at 6559. Recover the
24 March 2024 Mapillary pairs with
`npm run refs -- --at 2644,-1443 --radius 37 --limit 24 --kind any`.
Bearings are approximate. The bus hides some uphill details.

| Southbound frame and bearing | Northbound frame and bearing | Evidence |
| --- | --- | --- |
| 346655097808225 · 187° | 947375757003972 · 7° | Campus return, blank roadside board, pylon pair |
| 1636004550478019 · 194° | 1167247901304123 · 14° | Narrow west walk, ivy, east edge line |
| 1149786329381268 · 195° | 1838830829968605 · 15° | Drive, lift gate, utility cabinet and stonework |
| 1377997916174070 · 198° | 971063197858895 · 18° | Retaining wall and garden wall, no centre dashes |
| 432971595961688 · 196° | 407588971874669 · 16° | Lattice bracing, railings, house and shutters |
| 406618808670624 · 197° | 2527147800780128 · 17° | Wicket, broken edge at driveway |
| 750300800412657 · 203° | 729304179277609 · 23° | Enlarged southbound warning and blue 30 plate, parking beyond 6559 |

OSM ways 365704587, 362880730 and 220410946 anchor the walls and fence.
The garden corner is set back slightly from the packed lane. Gate 3671215382
is closed. The hipped or gabled roof details, window spacing on 220410947,
foliage, railing spacing and stone heights are estimates. Towers 1235091562
and 1235091647 follow lines 372275028 and 372275020. The south spans join
the sports complex. The north-west spans are partial. Tower dimensions and
cable sag are illustrative. No new crossing, signals, stop or parking on 15687.

Compared `.cache/capture/bend-{before,final}-{north,south,air}.png` at
1280×720 and 13:00 with `npm run capture --` after building.

| View | Arguments | Findings |
| --- | --- | --- |
| North | `--at 2639.5,-1419 --heading 9 --pitch -3` | Removed the centre dashes and trees from the through walk. Asphalt now meets the ivy wall. |
| South | `--at 2651,-1463 --heading 202 --pitch -4` | White railings, solid and broken edge, downhill warning and both towers visible. |
| Overhead | `--at 2645,-1440 --aerial 83` | Wall returns leave the drive open to the barrier. The sett apron meets the east walk. |
| Gate | `--at 2639.5,-1420.5 --heading 266 --pitch 4` | Closed arm visible. Check the apparent kerb lip across part of the mouth. |
| House | `--at 2650.4,-1461.6 --heading 147 --pitch 6 --fov 81 --preset low` | Residential frontage replaces the generic shop. Fence remains visible on low. |

The previous 40.60 m endpoint check on 4994 predates the access audit.
Way 220410701 is private. Lift gate 2406722237 at (2621, −1421.6) is
modelled closed, with estimated arm dimensions and colours. The street
graph and ambient traffic exclude 4994 and loop 4995. A manually selected
destination inside can still trigger an off-road detour. The loop interior
and gate operation remain unaudited.

Driveway 6559 (293906971) uses the outline of 365700621. Its mapped start
3671215378 lies on building 180027673. The simulation stops at the last
clear point (2671.7, −1463.8) outside the garage. Both directions passed
endpoint and centreline clearance checks. Footway 13987 joins at
(2660.9, −1463.6) and passed both walking routes. Check the entrance
façade, turns and the rest of the walk with the next parking strip.

`node --test tests/universidade.test.mjs` covers both drives along 15687 at
6 m/s, pedestrian placement in both directions, west walk and lane samples
every 0.1 m, the gate, garage approach, tower connections and four house
detail levels. The drive mouth has a roughly 0.15 m step onto the walk.
Mixed traffic at both ends and bus clearance still need observation.
Seven citywide route checks passed. Offline three-second drive probes
from (2641.1, −1420.1) heading 0.262 radians on a Radeon RX 6900 XT at
1280×720 logged no errors. Median frames took 2.0 ms on low and 4.4 ms
on high. These short runs cover the bend only.
