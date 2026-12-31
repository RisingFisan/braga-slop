# Torre de Menagem, Terreiro do Castelo

Remake exterior study, 29 December 2026. Street review and original-game
approval remain separate. The model is stylised and unsuitable for navigation
or survey measurement.

## Host and scope

The [adapter](../sites/keep.mjs) replaces snapshot way 828265603 on the boundary of
cells (0, −2) and (1, −2). Its [manifest](manifest.json) origin is
(93.05, −149.65) at −0.315 radians, fitted to the four imported corners.
The 9.44 × 9.49 m shaft sits on the shared terrain grid. The generic
30 m building with glazed storeys disappears. The silhouette reaches
27.94 m above the local grade. The [Rua do Castelo corner](castelo.md)
on 167193932 and the [Arcada](arcada.md) on 167193931 remain independent.
No lettering, interiors or additional scenery copies are included.

## Evidence and inference

These Mapillary frames from 3 December 2023 were retrieved with the root
reference helper. Headings are reported camera headings. Frame positions
drift considerably in this sequence. The images inform appearance, while
the snapshot determines placement. Photographs stay under ignored local
storage.

| Frame | Heading | Observation |
| --- | ---: | --- |
| 1279552329399234 | 113.9° | Unbroken lower wall seen across the courtyard behind the tree and column, dark base and lighter repair patches |
| 7651143568232481 | 126.9° | Deep seams, staining along the lowest courses and masonry turning the corner |
| 7342331369144463 | 163.9° | Projecting weathered foot and mossy stone against the paved approach |
| 7041943265828625 | 282.9° | Side view of unequal ashlar lengths and pale and dark grey-brown blocks |
| 1038766930783782 | 291.9° | Close view of large stone courses, rough streaking and joints |

The original keep (`54735f4:src/landmarks/squares.js#L202`) and local gameplay
capture supplied the proportions, paired arched openings, slits, projecting
corner corbels and pointed merlons. These details, the individual stone
pattern and colour variation are inferred. None of the available close
frames resolves the crown. The 19 May 2024 panorama 453949640907972 at
the street entrance is obstructed by the rounded corner.

The original straight west stair conflicts with the broad plain lower
elevation and snapshot steps. Road 18871 climbs from (94, −141.9) via
(100.6, −144) to (98.7, −149.1). Link 18872 meets the east wall at
(98.2, −148.9). The model follows that plan with a corner landing, a
closed arch and two solid stone flights. The 17 + 11 risers, 3.36 m rise,
1.42 m width and solid sides are estimates. No rail or sign is inferred.

## Street checks

| Snapshot row | Fingerprint | Extent |
| --- | --- | --- |
| 13312 | 5a71dcf819c3664b | Terreiro turn, both directions past the keep |
| 18873 | 29f0f3f3a3d49807 | Foot approach to the bottom tread |
| 18871 | b533a45a57d85cd0 | Exterior flight and turn, closed |
| 18872 | 0a93e740b8e03963 | Upper landing to east doorway, closed |

The [regression test](../test/keep.test.mjs) compares the building bake to
the adapter at sampled grade and sweeps a walker alongside the neighbouring
Castelo gallery, along the cleared west wall and up to the first riser.
Collision follows the shaft foot and two stair runs. The flights are
exterior solids and cannot be climbed. The existing northeast pinch against
167191937 is narrower than a walker in the snapshot. No through-route is
assumed there.

## Next views

Obtain the complete courtyard-facing elevation from the tree, the stair
from the south path and from its east landing, both sides of the northeast
gap and an elevated view of the crown from behind the Arcada. Confirm
stair width and access, railings, portal shape, merlon count, upper window
positions and the rear passage before requesting street review. Courtyard
trees, the column, wall fittings and paving bands remain separate work.

## In-game inspection

Compared 1280 × 720 offline captures in the ignored remake cache. Use
WALK=1, FIRST=1 and ACTIVITY=off for the walking cameras. All four walking
positions reported clear. The paired views showed the residential openings
and ground doorway replaced by granite and a raised entrance. The two
aerial checks showed one crown and a turn aligned with the mapped stair.

| Capture prefix | Arguments |
| --- | --- |
| keep-before / keep-after | --at 75,-165.3 --heading 131 --pitch 26 |
| keep-step-before / keep-step-after | --at 96,-132 --heading 350 --pitch 9 |
| keep-wide | --at 76,-175 --heading 146 --pitch 22 |
| keep-door | --at 102.4,-142.8 --heading 329 --pitch 22 --backend webgl |
| keep-aerial | --at 93,-149.6 --aerial 58 |
| keep-turn | --at 99,-144 --aerial 20 |
