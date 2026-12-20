# Avenida da Liberdade garden walks, 19 December 2026

This pass covers the last two garden crossings between the former post
office and Rua do Raio. The avenue continues beyond both ends. The separate
tunnel and outlying roads with the same name are outside this pass.

## Extent and walking checks

The endpoints below are in game coordinates. Distances are in-game route
lengths in metres, equal in both directions. The three long walks continue
north of 8767. The new paving spans 51.2 m on each side, from local t = 63.69
to 114.89 in the avenue frame in `src/world/sites/liberdade.js`.

| ID | Portion checked | Length | Finding |
| --- | --- | ---: | --- |
| 8767 | 246.5,63.7 to 263.7,56.8 | 18.53 | Open crossing beside the former post office. Check the transition to the older motif to the north. |
| 8768 | 255.5,84.1 to 273.8,78.3 | 19.20 | Shared centre junction moved from 265.6,80.3 to about 264.18,80.93. Both arms remain connected. |
| 8769 | 246.5,63.7 to 267.2,119.1 | 59.20 | Western walk beside Wells and the mall. Mosaics now follow the bend. Check shop thresholds. |
| 8770 | 263.7,56.8 to 287,102.6 | 51.41 | Eastern walk. Verify lamp spacing and the junction with 1733. |
| 8787 | 256.5,60 to 278.5,108.6 | 54.11 | Centre walk now runs between the beds, passing west of the red screen. |
| 8786 | 266.6,117.4 to 287,102.6 | 25.20 | Unnamed link at Rua do Raio. Check the 0.113 m floor transition and bollards. |

Adjacent paths checked for route clearance only, with no geometry edits

| ID | Portion checked | Length | Remaining checks |
| --- | --- | ---: | --- |
| 1733 | 334.1,69.8 to 273.8,78.3 | 60.90 | Paving and access to the eastern walk |
| 14508 | 287,102.6 to 334.1,69.8 | 57.40 | Inspect 0.112 m floor change along the link |
| 15658 | 284.9,104.1 to 290,115.9 | 12.85 | Cycle crossing, kerbs and signals |

## Visual evidence

Request Mapillary panoramas with `npm run refs -- --at 262,84 --radius 38 --kind pano --limit 16`.
Match by frame ID in the results. For the July approach frames, also query
`--at 283,103 --radius 20`. Inspect the thumbnails before extracting views.
The positions of the March pass are offset from the packed west walk.
Use the corner arches, shop openings and gaps in the beds for alignment.

| Date | Frame | Heading | View and use |
| --- | --- | ---: | --- |
| 2026-03-21 | 1127731426245882 | 307.3° | Around 335° and 65° at the Wells corner, crossing 8767, bin and lamp |
| 2026-03-21 | 1459941655942171 | 338.5° | West walk looking north, also 65° pitched down 54° for the stone pattern and tree surround |
| 2026-03-21 | 1044966331662137 | 336.6° | Bearings 336°, 156° and 66°, pitch −14°, 99° horizontal field. Paired keys, grey bands, bin and transverse path 8768 across 8787 to 8770 |
| 2026-03-21 | 1345604007388993, 2155731905347633, 2315371035873171 | 337.5°, 335.2°, 333.2° | Mall frontage looking back north, eastern garden and red frame towards the exit |
| 2024-07-20 | 1363436445060604, 795350092682267, 1602326823644984, 879363794054489 | 52.9°, 45.9°, 37.4°, 349° | Northern and northwestern sectors of the panoramas around 8786. Eastern mosaic, open red door, crossing and parking edge |

The red frame is present in both years. Its cutwork, angle, scale and
position are estimates. The mirrored basalt keys and grey dividers replace
a thin single spiral that clipped into the ground. Panel size, tree grilles,
bin positions and the eastern repeat are estimates. Retained the existing
seasonal planting. No lettering added. All images stay in the local cache.

Run `npm run capture -- --size 1280x720` with each set of options below
and a separate `--out` path. Compared the first four before and after at
the default 13:00 time. Local files use `.cache/capture/lib-{pre,final}-NAME.png`.

| Name | Camera | Result |
| --- | --- | --- |
| west | `--at 245.7,62 --heading 156 --pitch -13` | Both rows and lamp-side bins visible. The previous narrow pattern still meets the new panels abruptly at the northern boundary. |
| back | `--at 266.3,108 --heading 336 --pitch -12` | No missing wedges at the west bend. |
| east | `--at 272.8,80 --heading 331 --pitch -14` | Eastern keys and tree surround visible. |
| aerial | `--at 261,82 --aerial 53` | Both crossings remain open, tree rows flank the beds and the red frame stands clear of the centre path. |
| after-screen | `--at 278,111 --heading 349 --pitch 1` | Additional close view of the frame and plinth before final paving refinement. |

## Behaviour and remaining work

`node --test tests/liberdade.test.mjs tests/collision-coverage.test.mjs`
checks paving area and height, shared junction, prop registration and walking
clearance. The original centre line cut through the eastern beds. The new
route bends away from them while retaining both end nodes. At 0.2 m sampling
the nearest mapped bed edge on the five garden routes was about 0.84 m away.
The test reserves 0.60 m for the walker and edging.

Also ran both directions between all endpoints above with the world from
`tests/world.mjs`, landmarks, storefronts, addresses, world objects and the
southern garden batch props registered. Used `router.route(a,b,false)`,
`obstruction(path,false,.2)` and consecutive floor samples at most 0.2 m
apart. No wall, prop or water hits. Maximum floor change on the five garden
walks was 0.008 m per sample. The larger changes on 8786 and 14508 need
inspection at the junction. Standard car routing excludes the garden walks.
There are no ordinary vehicle lanes, bus stops or parking bays on those walks.
The street crossing and loading area on Rua do Raio are separate.

`npm run build` and `npm run ci` passed, including 509 tests and the seven
route checks. Live crowd and cycle behaviour, emergency or service access,
façades, shop entrances, eastern furniture and the Rua do Raio crossing
remain open. Continue at 8767 towards the theatre. No street approval yet.
