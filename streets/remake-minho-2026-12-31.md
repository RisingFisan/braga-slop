# Minho Center roundabout, 31 December 2026

This partial audit covers the remake only. The original approvals are unchanged.
The map is stylised and unsuitable for navigation or measurement.

## Extent and evidence

* The six one-way links 2630 → 7036 → 13533 → 13532 → 13529 → 7028
  retain their mapped widths, direction and shared endpoints. The loop starts
  at (1934.1,903.7). The remake used to skip all ring dividers. It now has
  one dashed divider through all six links and four island sign groups.
* On Avenida Robert Smith, the median runs east to the merge with 13534
  at (2011.1,909), between 2633 and the inbound 16839 and 2632.
  The existing two zebras and the refuge remain. The rest of the avenue
  needs an audit, including bus stop, planting and edge lines.
* The garage verge follows 4287 from the bend at (1877.9,935.6) east to
  13526 at (1932.8,927.5). Added six trees and one lamp. The lower
  garage connection on 13527 and 2631 now opens onto the lower level.

Mapillary flat frames from the root reference helper, retained locally only

| Date | Frame | Bearing | Visible evidence |
|---|---|---|---|
| 2020-02-29 | 332786838267308 | 262.2° | Westbound approach, median grass, lamp, crossing and bus stop |
| 2020-02-29 | 218567233439188 | 265.8° | Zebra, lane split and tower corner |
| 2020-02-29 | 758915711443729 | 277.5° | Right chevrons, blue roundabout disc, inner verge and broken white divider |
| 2020-02-29 | 202749111675262 | 284.8° | Curved lane divider and paved splitter |
| 2020-07-18 | 499301307873635 | 28.8° | Crossing and signs from behind toward Rua Doutor Egídio Guimarães |
| 2020-07-18 | 471291997461788 | 252.4° | Trees, grass and lighting west along the open garage frontage |
| 2020-07-18 | 796258171283398 | 202.8° | Lower deck, verge and garage columns |

Use `npm run refs -- --at 1985,898 --radius 30 --kind any --limit 8`,
then repeat at 1944,907 with radius 40 and 1949,933 with radius 80.
The 2020 frames verify the east-facing sign group. Sign angles,
planting count and species, dimensions, paint pitch and
lawn limits remain inferred. No advertising or lettering was added.

## Owner follow-up

The owner supplied four Google Street View screenshots dated March 2024.
Use these newer views for visible details. Study copies stay in the ignored
`.cache/refs/minho-owner-2024-03/` directory. Bearings are approximate.

1. East along Avenida Robert Smith, with Continente on the right. Grass
   median, staggered zebra crossings, twin-arm lighting and a chevron board.
2. Toward Rua Doutor Egídio Guimarães beside the curved glass tower. Raised
   splitter, grass verge, zebra crossing, kerb and broken circulating line.
3. South from 60 Rua Doutor Egídio Guimarães. The blue roundabout disc,
   open lower garage frontage, planted divider and exterior stairs are visible.
   The exact lane connections under the deck remain unclear.

4. West from 2 Avenida Robert Smith toward the glass tower. The inner
   lane has a yield triangle. The chevrons face drivers while the blue
   disc appears nearly edge-on. Its rotation and the stencil size are inferred.

## Checks and remaining work

Compared the packed roads in `assets/city.json.gz`, the road unpacker in
`src/world/world.js`, divider in `src/scenery/roadpaint.js`, and the local
frame, garageLevel and portals in `src/world/sites/minhocenter.js` with
`remake/minhoLot.mjs`, `remake/districtTerrain.mjs`, `remake/scenery.mjs`,
`remake/src/markings.ts`, `remake/src/lanes.ts` and `remake/src/scenery.ts`.
Restored the original two street openings at the edge of the extended slab.
The street and garage floor are 4.4 m below the terrace. The exterior stair
follows paths 17696 and 17697. GPS now uses the stair instead of passing
through the garage parapet. The deck, stair, planting and portal widths are
stylised. In the offline build the Ria entered and reversed out through both
openings with activity disabled. A walker climbed from the street onto the deck.
These clearance probes do not establish legal turns or traffic behaviour.

Compared the original landmark builders in `src/landmarks/enterprise.js`
and `src/landmarks/minhocenter.js` with `remake/commercial.mjs`. The tower
uses the original grid as a guide for its glazing. Mullion sizes, cladding
pitch, service door detail and tint are inferred. Snapshot buildings
178313003 and 178313016 have no explicit floor counts. The nearer shopfront
block and taller apartment building opposite the mall use four and nine
storeys respectively, inferred from the owner views. Their footprints stay
unchanged. No current tenant lettering was reconstructed.

Run `npm --prefix remake run capture --` with `--size 1280x720` and
the following camera options. Captures are under `.cache/remake/`.

| View | Options | Result |
|---|---|---|
| mc-before / mc-after | --at 1930,934 --aerial 86 | Divider follows the island, trees clear the access road |
| mc-east | --at 1985,898 --heading 263 --pitch -3 | Sign pair faces westbound drivers, refuge open |
| mc-west | --at 1918,921 --heading 65 --pitch -2 | Early pass before the garage slope correction |

Set CAMERA_HEIGHT to 1.8 for the two road views. The regression test
in `remake/test/minhoRoundabout.test.mjs` uses snapshot rows, measures both
lane clearances, samples eight neighbouring roads and evicts and reloads
both cells across the western verge. Full turning, traffic, parking,
frontage and pedestrian audits remain open.

Offline browser smoke with activity disabled passed on both carriageways.
The Ria drove west from (1991,896.8) at 267° to x=1966.82 and east from
(1964,915) at 86° to x=1990.07. On foot the crossing was clear from
(1976,895) at 183° to z=919.09 and back from (1974.75,919) at 3° to
z=894.91. One 17-second walk timed out. Both directions passed at a run
with a longer allowance.

## Final inspection

The final captures use CAMERA_HEIGHT=2.3 and ACTIVITY=off.

| File stem | Camera options |
|---|---|
| mc-final-south | --at 1949,890 --heading 178 --pitch 1 |
| mc-final-west | --at 1974,900 --heading 274 --pitch 12 |
| mc-final-east | --at 1942,902 --heading 95 --pitch 4 |
| mc-final-north | --at 1939,902 --heading 23 --pitch 5 |
| mc-final-plan | --at 1947,925 --aerial 86 |

The island lawn ends inside the kerb. Paving connects the staggered
crossings in front of the garage. See `remake/minhoVerges.mjs`,
`remake/sidewalk-plan.mjs` and `remake/test/minhoVerges.test.mjs`.
The offline `node remake/minho-lot-browser.mjs` check passed the ramp
descent, eviction, return, ascent, both street openings and exterior stair.

The full remake run passed 674 tests and found one pavement seam failure.
Five false steps near the roundabout disappeared after moving the lawn
fill behind pavement restoration. The rebuilt visual passed, as did all
39 focused sidewalk, tower and Minho tests including the original seam
check. The additional repaired-footway regression passed separately with
the other three verge tests. The full suite was not repeated after this fix.
The earlier GPS, authoring and Minho run passed 36 tests.

Inspected mc-final-seam at 1943,883 heading 4 pitch -5 and mc-final-tower
at 1965,906 heading 290 pitch 16 after the fix. The north pavements
continue through the cell edge. The inner road edge still has a visibly
angular outline outside the round kerb. Refine that line and verify the
remaining street furniture, lettering and traffic before owner review.

## Roundabout paint correction

Compared the original trace in src/scenery/roadpaint.js with snapshot roads
2630, 7036, 13533, 13532, 13529 and 7028, the remake scenery compiler and
the worker roadMesh margin. The six connected ways have uneven offsets
and widths. Following their straight segments put corners inside individual
dashes. The extra 24 cm road margin traced a second polygon outside the kerb.

The March 2024 views show a narrow white line close to the island and curved
dashes. The remake keeps the mapped routes and uses the manifest island
centre for both markings. The 13.3 m lane radius, 9.48 m edge radius and
16-dash spacing are inferred. The worker clips only the default road edging
inside the shared asphalt apron. The Minho roundabout regression checks
both radii, adjacent arc joins, closure and streaming.

All 676 tests passed. Rebuilt the final white edge and checked the focused
test and 1280 × 720 arc-south, arc-west and arc-plan captures at the
mc-final positions above. The polygonal line is gone. Next check legal
turns, yield placement and street furniture on each arm.

## Shared roundabout asphalt

The edge-only correction above still left the imported chords visible in
the asphalt. Checked the original snapshot flag 8 and roadpaint trace,
the six Minho ways listed above, and all 382 flagged records (124 loops).
remake/roundaboutProfiles.mjs joins ways before import-city.mjs assigns
cells. Circular rings use radial sections. Irregular rings use a closed
curve smoothed by distance along the road to preserve their approaches.
The original endpoints and way identifiers remain available for routing.
terrain.ts now gives roadLayer, roadMesh and sidewalk clipping the same
sections. Removed the local worker edging cut. Minho uses the inferred
13.3 m lane divider and 9.3 m kerb from the manifest, including the
northern section which previously narrowed to a 4.5 m strip.

Checked ring-plan, ring-south and ring-west at the same Minho positions
and ring-webgl from above. Tests cover every source join, the draped
Minho area and radii, and the 12,-11 / 12,-12 seam across ways 74, 6999,
7004, 7005 and 15711. The approach corners and traffic paths still need
the separate street audit.

Final visual build inspected in ring-final and ring-smooth (elongated
ways 221 and 9834), plus ring-other at the northern seam. The first
full run passed 674 of 677. One editor export changed during the run.
Two pavement checks used obsolete chord footprints. Checked the curved
cycle overlap and resampled the kerb and flags at ways 874 and 2078.
All 25 focused tests passed on the rebuilt import, including all three
previous failures. The full run was not repeated. The triangular loop
5258 outside the playable district has a tight offset near its apex.
