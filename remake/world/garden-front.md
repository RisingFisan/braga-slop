# Palace frontage at Jardim de Santa Bárbara

Remake visual study, 29 December 2026. Street assessment remains open.
For the garden paths, flower beds, fountain and freestanding arches see
[Santa Bárbara](santa-barbara.md). All dimensions are game approximations.

## Evidence and limits

Mapillary frame 3561648317488371, 3 December 2023, recorded heading 281.9°,
shows the masonry behind four freestanding arches. A higher projecting
tower with a single pointed opening and paired windows stands to the right.
The lower crenellated section has four paired upper openings in the visible
span. The pale wing on the left has rectangular casements, two triangular
window heads and small iron balconies. The earlier summer frame
284877943305474 from 27 July 2020 confirms the pointed merlons and stone
colour. Its 0° heading is unreliable. The 2023 view is clearer.

Reproduce the study using `npm run refs -- --at -95,-150 --radius 32 --kind flat --limit 4 --out .cache/refs/accuracy-barbara-palace`.
Use frame 00 for the garden. Photographs stay in the local cache.

The original palace model in `src/landmarks/squares.js` informed the
vertical proportions. The garden adapter follows the actual six consecutive
edges of snapshot building 20123877, from (-132.8,-155.4) to (-91.7,-126.1),
in `paco.garden`. The medieval parapet is a two-sided extension over the
existing roof. The southern wing keeps the existing roofline. The underlying
wall and collision remain a single building. No palace doors open here.
The separate inward edges in `paco.court` are unaffected.

Tower returns, relief depth, individual stone courses, masonry colour,
hidden lower windows and the count and spacing of the pale wing openings
are inferred. Obtain close views looking southwest and northwest along
the palace wall, particularly the lower storey behind the arches, and an
elevated oblique view of the tower roof before assessing the returns.
No lettering has been added.

## Checks

The affected paths remain those listed in [the garden record](santa-barbara.md).
The frontage changes no routes or access on Rua Doutor Justino Cruz (308)
or Rua Eça de Queirós (309 and 16602). Run
`node --test remake/test/garden-front.test.mjs remake/test/santa-barbara.test.mjs`
after a build. The frontage test checks the actual snapshot, bounded
geometry, reversed edges and separation from the three courtyard edges.
The garden test sweeps both directions on each path.

Set `ACTIVITY=off` and `CAMERA_HEIGHT=1.8`. Compare the 1280×720 views
captured with `npm --prefix remake run capture -- --at -79.3,-153.8 --heading 282 --pitch 5 --out ../.cache/remake/garden-palace-after.png`
and the matching `garden-palace-before.png`. The camera heading from the
image metadata points to the right of the centre of the arcade in the game.
The additional `garden-palace-center.png` at heading 255° from the same
spot shows both wings together. Both checks passed and both views showed
the crenellations clear of the roof and the arches clear of the wall.
