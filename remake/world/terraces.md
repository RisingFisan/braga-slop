# Café terraces on Rua Dom Paio Mendes

Remake study, 29 December 2026. Walk uphill from Rua Dom Frei Caetano
Brandão towards Sé. The first pale canopies are on the left, opposite
the coral house. After a gap, outdoor seating flanks the walk. The
yellow corner marks Rua Dom Gualdim Pais on the right. Folded parasols
resume beyond that turn. Green parasols and uncovered tables on the
left give way to the cathedral forecourt.

## Evidence

Mapillary panoramas from 21 March 2026, with the reported centre bearing
clockwise from north. The [Sé street study](se.md) gives the reference
commands and the adjoining buildings in order. The photos stay in the
ignored local cache.

| Frame | Bearing | Detail used |
| --- | ---: | --- |
| 1095413699678479 | 263° | Clear coral frontage and first light covers opposite |
| 1986020862117183 | 247.8° | Low pale canopies, light metal frames and inset chair backs |
| 1373400058281575 | 237.1° | Break in the north row, outdoor tables starting on the south |
| 2227287484496422 | 253.3° | Warm sand and cooler pale roofs on opposite sides, wood-toned tops |
| 1048126034582565 | 256.8° | Dark radial stretchers under the square canvas, narrow hanging skirts |
| 1702046437543029 | 253.8° | Darker southern canopy, end of covered north row beside green façade |
| 1679471853152416 | 243.7° | Open junction and tied pale cloth on the far southern corner |
| 1008318835564986 | 236.5° | One open and two bundled green parasols among the northern tables |
| 1069317885473588 | 226.5° | Uncovered paired chairs and tables ending before the cathedral |

This is one day's layout. Matches to the imported footprints, offsets,
colours, counts and dimensions are inferred. Camera positions drift from
the centre strip. Use the visible corners and gaps to register each group.
Furniture is static. No lettering, temporary displays, people or extra
shopfronts are part of the model. The reconstruction is unsuitable for
navigation, cadastral use or survey measurement.

## Placement and checks

The [manifest](manifest.json) stores `terraces` in metres on snapshot road
1448, from the western end at (-288.1, 38.1) via (-237.8, 21.7) to
(-208, 11.3). The approach on 16607 and the southern branch on 1449 stay
clear. Each `building` is the adjacent source ID. The host remains in the
map. The angle in radians turns local +Z towards the street. Each site
describes one seating group. The open green roof and the two tied green
covers share a group.

[The model](../sites/terraces.mjs) samples the grade at each stand, table and
chair, then fits the chair legs individually. The canopy height allows
for the uphill corners. Each stand, seat and table has its own footprint.
The overhanging canvas leaves the space beneath it walkable. All groups
stream with the scenery in cell (-3, 0).

Run `node --test remake/test/terraces.test.mjs` after rebuilding. The
[checks](../test/terraces.test.mjs) cover the visible surfaces and
collision, orientation against the host, shopfront access, the full
5.8 m paved width of 1448 and 1449 in both directions, unchanged walking
lanes, single ownership, eviction and return.

The street audit remains open. Next, compare the seating gaps and door
thresholds with an unobstructed view along each façade between the coral
house and Rua Dom Gualdim Pais. Seasonal changes may move the end tables.
