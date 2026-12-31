# Rua Dom Paio Mendes towards Sé

Remake visual study, 29 December 2026. Street approval and the behaviour
audit remain open. The model is stylised and unsuitable for navigation or
survey measurement.

## Extent

Follow the centre walk east from Rua Dom Frei Caetano Brandão to the
cathedral. Snapshot 16607 runs from (-288.1, 38.1) through (-289.9, 38.8)
to (-295, 40.6). Snapshot 1448 runs from (-208, 11.3) through
(-237.8, 21.7) to (-288.1, 38.1). Both polylines run opposite this walk.
At the west end check the crossing of 7223 and 9784 and unnamed path
14295. To the east, keep Rua Dom Gualdim Pais (1449) open on the south,
then check Rua do Cabido (11323) and Rua Dom Gonçalo Pereira (13173) beside
Sé. This study excludes the western continuation on 476 and 3715.

## Ground evidence

Mapillary panoramas captured 21 March 2026. Bearings are the reported
centre headings, clockwise from north. Most cameras face west, with the
cathedral across the panorama seam. Look approximately 70° along the
approach and 251° back down it. The north row is on the left when approaching
Sé. Refer to the source IDs below even if the cached thumbnail order changes.

| Frame | Heading | Visible detail |
| --- | ---: | --- |
| 2269843240448795 | 268.3° | West junction, cobbled cross street, light stone crossing, yellow edge marks and short dark bollards |
| 2362283687509895 | 276.6° | Shallow grey north corner, tall coral frontage opposite, centre paving strip and open tower sightline |
| 1095413699678479 | 263° | Coral building with granite surrounds, arched doorway and long upper rails. Pale and salmon shop houses opposite |
| 1986020862117183 | 247.8° | Cream patterned neighbour to the coral building, green doors and iron rail. Olive and ivory houses and cream parasols across the street |
| 2941132139572450 | 236.9° | South cream house with small individual balconies. Narrow northern grey-green house and red neighbour |
| 2227287484496422 | 253.3° | Red and green upper façades, coffee terraces on both sides, central light slabs among dark setts |
| 1702046437543029 | 253.8° | Broad pale yellow and light green tiled houses, continuous iron balconies and shop bays |
| 1707923783837685 | 259.3° | Yellow corner and narrow gap at Rua Dom Gualdim Pais. Five upper openings across the green house |
| 1679471853152416 | 243.7° | Gap and tables beside Rua Dom Gualdim Pais. Folded parasols south and green parasols north |
| 1008318835564986 | 236.5° | Pale grey, salmon and white shops on the south. Broad plain stone house and café frontage opposite |
| 1695436081541696 | 237.7° | Broad white shop with long dark rail and attic dormer. Open tables north, central slabs up to the west portal |
| 1069317885473588 | 226.5° | East end of the north terrace, exposed tables and textile displays outside the last shop |
| 1540190067320784 | 212.2° | White corners on both sides, separate balconies above the northern shop and stone-edged white wall beyond Rua do Cabido |
| 1036571199133199 | 208.2° | Grilles in the white cathedral-side building and the low white southern return with dark green trim |

Use the root reference helper to repeat the lookup. Keep all images in
ignored storage for study only.

```sh
npm run refs -- --at -288,38 --radius 18 --limit 6 --out .cache/refs/accuracy-se-west
npm run refs -- --at -251,26 --radius 54 --limit 16 --out .cache/refs/accuracy-se-central
npm run refs -- --at -213,13 --radius 17 --limit 6 --out .cache/refs/accuracy-se-east
```

## Placement and inference

The [reviewed façade records](authored/city.json) use building source IDs.
Match the shop sequence first by the corners and the gap at Rua Dom Gualdim
Pais, then by widths and opening groups. The following order is west to east.
All footprint matches, split positions, colours, floor heights, balcony
dimensions and generated bay spacing are inferred. Street-level evidence
applies to the facing wall. The shared renderer also decorates other exterior
walls, including returns that were out of view.

| Side | Building IDs | Treatment |
| --- | --- | --- |
| North | 1257535637, 1257535639, 1257535638 | Split grey and cream corner, then white and salmon with iron rails |
| North | 473574898, 1257535631, 224695928 | Split olive and ivory, pale grey-green with a rail, then red without one |
| North | 473728935, 1257535634, 1257535635 | Broad light green tile with a shared rail, narrow framed shop, then a plain granite-coloured block |
| North | 473728934, 473728933, 953084301 | Small balconies on stone and white shops. Off-white stone-framed return across Rua do Cabido |
| South | 1257535670 | Tall two-level coral section and three-level cream section on one long footprint |
| South | 171151431, 1257535658 | Cream house with small balconies, then yellow corner with a long rail |
| South | 1257535616, 1257535615, 1257535614, 1257535621 | Across Rua Dom Gualdim Pais, pale grey, narrow salmon, white with a long rail, then the lower white return |

On 1257535670 the directed edge runs eastward from (-286.5, 47.7) to
(-260.8, 38.4), changing from coral to cream at 54%. The two north edges
run westward. On 1257535637 the edge from (-282.1, 29.2) to (-289.4, 32)
changes from cream to grey at 55%. On 473574898 the edge from (-261.8, 21.4)
to (-274.1, 26.1) changes from ivory to olive at 55%. A shared eave on each
pair simplifies the stepped roofline. Visible storeys exclude attic dormers.
The low grey corner and the coral section have two principal levels, most
shops have three. No doorway here implies an accessible interior.

The light rectangular stone run is roughly 2 m wide in the photographs,
with small dark setts to either side. Its width and all terrace extents
are estimates. The north cream canopies occupy approximately X -282 to
-266 and -261 to -250. On the south they occupy about -261 to -242.
Keep the coral frontage, centre walk and side-street mouth clear. Near
the cathedral the north row has green parasols followed by uncovered
tables. The south row has tables with folded parasols beside the side
street. This describes one day's arrangement.

## Comparison and gaps

The WebGPU baselines at 1280 × 720 show an open view of the towers but
repetitive plain windows, a long unbroken south wall, incorrect stepped
heights and oversized light paving at the sides. The west junction shows
a painted zebra where the March view shows a light stone crossing.
Repeat the views after a rebuild with a different output suffix.

```powershell
npm --prefix remake run capture -- --preset se-south --out ../.cache/remake/accuracy-se-before.png
npm --prefix remake run capture -- --preset se --out ../.cache/remake/accuracy-se-mid-before.png
$env:WALK='1'
$env:FIRST='1'
$env:ACTIVITY='off'
npm --prefix remake run capture -- --at '-214,13.5' --heading 251 --pitch 9 --size 1280x720 --out ../.cache/remake/accuracy-se-return-before.png
```

Repeated all three views with `after` in place of `before` on 29 December
after the shopfront and centre paving build, before terrace placement.
All three cameras were on foot, clear of collision, with nine cells loaded.
The western view now separates the coral and cream frontages and retains
both towers. The mid-street view frames the gated arches with three-storey
shops. The return view shows the red and green pair opposite the yellow
corner, with dark setts beside the light axis. At this stage the pale side
strips, painted crossing and repeated green shutters remain conspicuous
differences from the reference views.

The subsequent `accuracy-se-final.png` and `accuracy-se-return-final.png`
views show cream canopies, green parasols and uncovered tables beside a
clear centre line. The glazed shop row now has fewer shutters. The broad
pale strips between pavement and shops and the western crossing remain
visible differences.

The model omits the coral pediment, some enclosed upper windows, attic
dormers, detailed tile motifs, grilles, merchandise and temporary banners.
No lettering was added. Request recent straight-on views of the thresholds
behind the outdoor seating on both sides between Rua Dom Frei Caetano Brandão
and Rua Dom Gualdim Pais, and of the upper glazing on the north-west corner.
Next, start on 16607 at (-295, 40.6) facing east and compare the junction
stonework, bollards and curb transitions against 2269843240448795 before
rechecking the full walk to 1448 and back. Keep the street records open.
