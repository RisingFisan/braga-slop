# Avenida Central and Via da Liberdade

31 December 2026 · Remake only, awaiting owner review. The street audit
remains open. These checks cover one southbound drive and the shopping
centre crossing. The stylised geometry is unsuitable for navigation.

## Location and sources

Travel west on Avenida Central with BragaShopping on the right. Take
the descending lane alongside the gardens. It bends left below the
garden and joins the wider tunnel towards Avenida da Liberdade.

* At `54735f4`, checked the route and depth rules in
  `src/world/infrastructure/structures.js` and
  `src/world/infrastructure/tunnelfit.js`, and the lining, service runs and
  lamps in `src/scenery/crossings.js`. The two covered parts of this drive
  follow snapshot roads 1738 and 5361 (ways 132951671 and 235834891).
  Road 33 feeds the first part and 1043 takes the exit. The two exposed
  endpoints come from the original fitted infrastructure routes. The
  centreline turns at (163.4, −187.5), runs through (171.9, −119.9) and
  reaches the exit ramp at (284.3, 127.6). Depth is 5.698 m.
* The [ramp parapet](https://www.mapillary.com/app/?pKey=1635391536988710)
  and [exit](https://www.mapillary.com/app/?pKey=1571228137814828) give
  street context. The [contractor's gallery](https://dstsa.pt/portfolio/nova-portfolio-page-52/)
  shows warm overhead panels, darker lining on the tight curve, pale
  panels on the wider section, low green lights and amber edge studs.
  See photos 5–8. Exact panel placement, spacing, light falloff, lining
  dimensions, ramp profile and the transition between finishes are inferred.
  There are no measured light levels. The illumination is a real-time
  approximation using the lamp layout along the road and nearest fixture
  for moving subjects. The surface above has a separate material.
* Checked `src/world/paving.js`, `src/scenery/roadpaint.js` and
  `src/landmarks/central.js` at the archived revision. The original
  crossing is a signal-controlled record (−15, kind 5). The original
  ramp pass selected kind 3. The [shop frontage](https://www.mapillary.com/app/?pKey=1089718175352313)
  and [painted bands](https://www.mapillary.com/app/?pKey=145053230976485)
  support the crossing on roads 33 and 5363 near building 121590171.
  Its axis follows the snapshot. Stripe width, kerb slopes and the final
  turn onto the forecourt are estimates.

## Remake verification

`remake/world/manifest.json` holds the fitted route and crossing anchors.
`remake/compiler/scenery.mjs` generates the crossing. The driving graph
uses `remake/compiler/import-city.mjs`, `remake/compiler/routing.mjs` and
`remake/src/world/routes.ts`. Ambient traffic stays on the surface.
`remake/src/centralTunnel.ts` supplies the roadway, lights, walls and
openings to `crossing.ts`, `backdrop.ts` and `viewer.ts`. The tunnel
is part of the continuous city. The upper streets remain walkable.

Run `node --test remake/test/central-tunnel.test.mjs` after building.
It compares the source routes, checks the lower carriageway in both
directions, verifies one-way driving guidance and continued lighting,
and tests the kerbs and paint at the cell seam. Run the offline drive
with `node remake/test/browser/central-tunnel-browser.mjs`.
The historic itinerary crosses the street both ways. BragaShopping
entry, eviction, return and exit are covered by the mall suite.

For first-person inspection use `npm --prefix remake run capture -- --preset central-ramp`,
then `central-bend` and `central-night`. Use `--backend webgl` for the
fallback. Study images remain in the ignored cache. Next compare the
portal finishes and present-day markings with newer imagery.
