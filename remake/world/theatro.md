# Theatro Circo on Avenida da Liberdade

Remake exterior study, 29 December 2026. Street assessment remains open.
The original [street study](../../streets/liberdade-circo.md) records the
photographs and the wider paving survey. Dimensions are inferred game metres.

## Evidence

* Mapillary 3902477040070147, 23 February 2025, heading 73°, shows the
  granite plinth, short steps, paved apron, tiled path borders and centre
  planting, looking east past the corner. Its geotag is offset. Reproduce
  with `npm run refs -- --at 223.2,24.75 --radius 40 --kind flat --limit 8 --out .cache/refs/accuracy-theatro`.
* The 21 March 2026 panorama 1127731426245882, heading 307.3°, looks up the
  avenue at bearing 336°. The cut in `.cache/refs/lib-teatro/north.jpg`
  shows the pink stepped return, grey base, black doors, white sashes and
  short balcony along Rua Doutor Gonçalo Sampaio. Reproduce the series with
  `npm run refs -- --at 237,34 --radius 38 --kind any --limit 14`.
* The [20 July 2022 photograph](https://whotrips.com/2022/10/26/theatro-circo-uma-das-mais-bonitas-salas-de-espetaculo-em-portugal/)
  and [the north elevation](https://commons.wikimedia.org/wiki/File:Avenida_da_Liberdade_(Teatro_Circo),_Braga.jpg)
  are archived locally for study. The crop in `.cache/refs/lib-teatro/detail.jpg`
  confirms raised gold serif capitals THEATRO CIRCO above the three bays,
  on the grey lintel between the two roundels. The adapter traces these in
  relief to fit the original 10.96 m span and 0.68 m height. Ornament,
  typeface, rail detail, depth and colours are approximate. Temporary
  advertising, smaller signs and posters are omitted. No photos ship.

## Footprint and checks

The main shell uses snapshot 108153358, centred on the entrance axis at
(223.204,24.75) with the original roof angle of −1.989 radians. The wing
is the unnumbered outline with seed 3429092307 at (216.85,50.4).
The two roofs use the same height datum at the main door. The parapet is
13.33 m high, the hip ridge 16.42 m, and the return 12.23 m.
The original `src/landmarks/circo.js` supplies the model layout.
The wing follows the grade at four flights using the original tread and
riser dimensions. The steps are solid because the side entrances are closed.
The main entrance is also closed. No traffic, delivery or parking records
change. Obtain current unobstructed views of the north end, rear fly tower
and side lane behind the return to assess the roof and back wall. The
hidden walls are plain inferred pink plaster.

## Public garden strips

The eight quadrilaterals in `theatro.beds` are verbatim kind 3 polygons
from the packed snapshot, in two rows from the north crossing to the post
office. The sloped stone edging, grassy margins and ribbons of low flowers
are visible in the July 2022 photograph and the 2025 corner view. The
colours vary seasonally. The bands of red, pink, gold and violet and their
spacing are inferred. None of the available views establishes a row of
bollards on this stretch of the avenue. A clear view of the street
furniture west of the steps on 8788 would help distinguish bins from
posts. No additional bollards are placed.

The beds share the theatre's scenery cell, with every corner at most one
cell from its owner. Collision follows each mapped edge, including the
tapered ends of the shorter beds. The granite edging is 16 cm above the
local grade. The gaps between the strips retain the snapshot paving.

## Verification

Run `node --test remake/test/theatro.test.mjs` after rebuilding. This checks
both buildings against the streamed mesh and collision, then sweeps the
theatre and garden blocks in both directions along the three avenue paths 8769, 8770,
8787, crossings 8764–8767 and side street 8788. This only tests the effect
of the theatre on those alignments. The visual pass runs from the north
crossing at (218.4,−0.1) to the post office at (246.5,63.7). The remaining
shopfronts and the continuation of 8788 west of (195.9,71) are open.

At 1280×720 set `ACTIVITY=off` and `CAMERA_HEIGHT=1.8`. Use
`npm --prefix remake run capture -- --at 246.2,15.1 --heading 247 --pitch 14 --out ../.cache/remake/theatro-after.png`.
Compare with `theatro-before.png` showing a blue two-storey block.
For the return use `--at 238.9,54 --heading 297 --pitch 9`. The initial
`theatro-after.png` and `theatro-return.png` views confirmed the lettering,
the entrance doors and four flights. The columns lacked contrast against
the lintel in shadow, so their tint was darkened in the garden pass.

The 1280×720 WebGPU check in `theatro-final.png` used the same camera as the
baseline. All four columns read separately and the centre crossing stayed
open. `theatro-beds.png` at (255,36.2), heading 290°, pitch 9°, shows the
two flower ribbons, margins and gaps. The geometric blooms are simplified
at close range. The two snapshot outlines retain their narrow separation
at the south corner. Confirm the junction from above before joining them.
