# Braga station tracks

The six lines start behind the station buildings at Largo da Estação. The
adapter reads the snapshot rail centrelines and follows the bend south to
the double track through Maximinos and Ferreiros. This detail pass adds no train service, platform
access rules, overhead wires, shed mesh or lettering.

## Sources and limits

The snapshot's above-ground type 11 lines supply every bend. The endpoint
chains in `manifest.json` identify connected records even if the source is
reordered or reversed. The first four yard records from west to east are

- 6086, 6110, 13291, 6092
- 6112, 6093, 13292, 6088
- 6091, 6111, 13293, 6094
- 6090, 6113, 13294, 6095
- 6089, 6115, 13295, 6096
- 6087, 6114, 13296, 6097

`station.railEnd` (Z 390 m) separates the level yard from the graded
approach. Follow `station.trackRuns` and `station.crossovers` south to
Estação de Ferreiros. The original DGT aerial cross-check in `src/world/sites/rail.js`
identifies 15 anonymous building detections here as parts of the train shed.
Excluding them from the skyline and detailed buildings leaves the tracks
visible. The shed itself remains to be modelled.

The Mapillary views 1718855172749604 and 1764625864883909 (21 March 2026)
show an exterior retaining wall and fence. View 1335565061734656 (11 April
2026) shows the terminal exterior. These angles obscure the tracks. Study
files stay in ignored `.cache/refs/rail-braga` and `rail-braga-end`.
Track section and materials are inferred from the original Braga and
Ferreiros renderer, including rail centres 1.668 m apart, 0.686 m sleeper
spacing and the narrower station ballast. A clear open-air view looking
north along the tracks from the south approach would help verify the
track finish and transition to the shed.

## Grade and checks

The raster drops by more than four metres across the shed footprint.
The yard uses the first buffer's terrain elevation as an inferred level
datum with an eight-metre shoulder blend. At the six buffers the rear
footway shares grid triangles with the track bed. The [station terrain
fit](../compiler/stationGrade.mjs) sets those triangles to the yard level before
the railway compiler protects street and path heights. The old building's
[inferred platform](station.md) ends before the gravel shoulder.
Rails and sleepers are visual details over
that walkable surface. They add no solid boxes across the paths.

The [municipal inventory](https://www.cm-braga.pt/archive/doc/Parte_II__Execucao.pdf#page=52)
describes the double-track Ramal de Braga. The tracks pass below Rua do
Cruzeiro and Rua Padre Cruz and above Rua Frei José Vilaça. The two road
decks carry their footways. See [the road approach](https://www.mapillary.com/app/?pKey=621558927454831)
and [the junction](https://www.mapillary.com/app/?pKey=1089913686610025).
Ballast heights follow a fitted profile through the [DGT terrain](terrain.md).
The grade passes through both platforms at Ferreiros. The ballast shoulder
widens before the first shelter so that the full platform width and the
terrain triangles along its outer edge follow the rails. Switch detail,
abutments, deck thickness, railings and sidewalk widths are inferred.

Run `node --test remake/test/railway.test.mjs remake/test/terrainSurvey.test.mjs remake/test/industry.test.mjs`
after building. The tests check track clearance, connected roads, both sidewalk levels,
reordered links, rejection of missing links, anonymous roof selection, six
continuous runs, terrain under each track and unchanged street centres and
edges. This is a stylised reconstruction for free roam. No street approval
or survey accuracy is implied.

On 29 December 2026 the 1600 × 900 in-game views in
`.cache/remake/station-rails-{plan,reverse,yard}.png` showed six continuous
track beds and the curve in the south approach. The bare yard, ground colour
transition and simplified distant backdrop remain visible. The later
1280 × 720 views in `.cache/remake/terrain/cruzeiro-{verified,joined,tracks}.png`
check the two railway lines, the raised intersection and the view below it.
