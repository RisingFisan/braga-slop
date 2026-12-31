---
name: braga-landmark
description: Create, port, refine or verify a landmark, garden or outdoor structure in the Braga Open City remake. Use for landmark materials, terrain fit, walkable surfaces, map placement, collision and streaming checks.
---

# Braga landmark workflow

Work from the Braga Open City repository root. Read its AGENTS.md. When graphify-out/graph.json exists, consult graphify before the first search or source read. For example, run `graphify outline remake/src/buildings.ts`. Check the world guide in `remake/world/README.md`. Scope work to `remake/`. Reuse the supplied game through adapters. Preserve source IDs, save keys and offline play. Mark inferred placements and details. Follow the street audit process only when auditing a street. Omit unverified lettering.

## Find reference images before asking the owner

1. Inspect audit notes, supplied views and the ignored reference cache. Use any view that answers the question and continue. When evidence is missing, **try to fetch and inspect online images before asking the owner for photos**. Follow any explicit offline or source restrictions.
2. Follow the reference imagery guide in DEVELOPMENT.md. From the repository root run `npm run refs -- --at <x,z> --radius 80 --kind any` for the relevant viewpoint. Inspect thumbnails and search the full `candidates.json` by location, bearing, date and panorama coverage. Try nearby approaches, the opposite direction and older sequences. Use the helper to retrieve promising frames beyond the first batch and extract useful panorama bearings. Check the actual side of the street, elevation and obstructions. A road below a bridge cannot establish the pavement above it.
3. If coverage is missing, a lookup fails or the scene is obscured, search the public web for the Portuguese place and street names with the specific feature or viewpoint. Check sources such as municipal galleries, venue pages and Wikimedia Commons. Open and inspect the photos. Search snippets and coordinates alone do not verify a detail.
4. Record useful source links or image IDs, dates, locations, directions, visible features and limits. Keep photos for study only in ignored `.cache/`. Never ship them or expose credentials. Read the Mapillary token only inside commands.
5. Ask only if a specific unresolved detail still needs an owner view after those attempts. Briefly explain what was checked, the remaining gap and the precise angle needed using nearby landmarks. Label unsupported details as inferred or omit them. Continue independent work.

## Place and build

- Inspect the source footprint, holes, original landmark builder, adjacent buildings, paths and props. Identify collisions and imported duplicates. Check the original vertical datum. World units are metres, X east, Z south, Y up. Site rotations use radians and capture headings use degrees.
- Keep locations in `remake/world/manifest.json`. Keep reviewed edits in `remake/world/authored/city.json`. Use stable source identities, with snapshot rows for in-build deduplication. Never assume a source ID owns only one polygon.
- For a building, follow `remake/sites/seminary.mjs`, `src/world.ts`, `src/buildings.ts` and `compiler/skyline.mjs` inside the remake. Register the host once. For a freestanding site, follow `src/outdoors.ts` and `src/scenery.ts`. Keep geometry, collision and walk height resident together. Split very large installations by owner cell when necessary.
- Match the level of detail of neighbouring finished buildings. Check sides, roofs and back views. Give openings depth, articulate silhouettes and model the details that cast visible shadows. Enterable sites follow the café and bookshop with seamless two-way entry.
- Add a reachable approach, clear arrival point, facing direction and capture preset. Check `centre.sights`, `centre.links`, `src/navigation.ts`, `compiler/map-footprints.mjs` and `tools/capture-options.mjs`. Preserve existing pin numbers and check the distant silhouette.

## Reuse the shared finishes

Check `remake/sites/masonry.mjs`, `remake/sites/finishes.mjs` and `remake/src/materials.ts` before making a texture. Use the existing surface tags on the geometry players actually see. Preserve the tags in any helper that replaces a textured panel with 3D details.

| Surface | Batch tag | Visual check |
| --- | --- | --- |
| Wood uprights and doors | `S.door` | Grain follows the stile |
| Horizontal rails, beams and decking | `S.woodDeck` | Grain follows each plank |
| Ironwork, painted railings and brass | `S.rust` | Fine casting texture, readable edge highlights and patina |
| Carved stone, caps and treads | `S.stone` or `S.graniteFloor` | Mineral relief without block joints |
| Coursed granite walls | `S.granite` or `S.ashlar` | Mortar and courses meet at corners |
| Limewash, clay roofs and glazing | `S.stucco`, `S.roof`, `S.glass` | Subtle plaster grain, tiles aligned to eaves, readable panes |
| Flags and setts | `S.slabs`, `S.calçada` | Human scale and continuous joints |
| Lawns, soil and pools | `S.grass`, `S.earth`, `S.water` | Natural variation, clean shoreline and path edges |
| Sand, gravel and uncut rock | `loose.sand`, `loose.gravel`, `loose.rock` from `remake/sites/masonry.mjs` | Distinct grain and wear without cut paving joints |
| Trees and shrubs | `src/tree.ts`, `S.leaves`, `S.sprig` | Distinct silhouettes, bark, leaf scale and ground contact |

For a remake adapter in `remake/`, a typical fragment is

```js
import {S} from '../../src/render/surfaces.js'
import {landmarkMesh} from './masonry.mjs'

// Inside the adapter with a Batch in local coordinates and world-space blocks
b.box(0,1.4,0,.12,2.8,.18,0xb17a48,S.door)
b.box(0,2.8,0,2.4,.15,.2,0x966238,S.woodDeck)
return landmarkMesh(b,blocks)
```

The packet's historical `masonry` field carries a finish ID for each vertex. Keep it through worker transfer, caching and rebaking. Test visible faces by ray or selected vertices. A populated texture library alone cannot show whether a door uses it. Keep matching materials shared across buildings, props and cells. If no suitable finish exists, add one to the shared registry with deterministic wrapping, metre-scale UVs, relief and roughness where appropriate. Check the sampler budget on both renderers.

Use `tiledHipRoof` from `remake/sites/masonry.mjs` for the whole clay hip roof, including its ridge. Check box undersides, cylinder caps, reveals, soffits and the backs of visible frames. Source geometry helpers sometimes omit the finish on these faces. Inspect first visible hits with `landmarkRay(mesh,site,worldBase)` in `remake/test/landmark-ray.mjs`. Its `.hit()` method returns site-local coordinates. Run `landmarkUVScale` on the packed mesh after rotation and translation to catch a grain change or a long jump in texture coordinates across a short edge.

- Match terrain, draped roads, raised walks and model floors separately. Check the first surface visible to the player. Keep `src/groundCover.ts` in sync with the snapshot material indices and route finishes. For a new granular surface reuse `src/aggregate.ts` first. Do not silently substitute laid stone on an unclassified bank. Check for antialiased edge strips, steep paving folds and texture overlays after streaming.
- Use `parkBench` for the shared timber slats and iron castings. Limit `finishPlain` to a group made from one material. Check posts, handrails, tread tops and undersides separately. The bridge tests in `remake/test/ponteLake.test.mjs` check the direction of the grain on real visible faces.
- Use `remake/sites/sculpture.mjs` for statues, reliefs and fountain figures. Select a detail level for the closest accessible view. Check the hands, feet, pedestal joints and cast shadows, including grazing views of the stone grain. Keep the forms stylised.
- For a planted area, reuse `clump` and `flowerHead` in `remake/sites/shrub.mjs`. A leafy finish supplies the textured core and feeds the shared nearby leaf cutouts in `remake/src/sprigs.ts`. Preserve the seam, poles and outward winding. On a bank pass the world-space floor to `clump`. Check the entire downhill skirt and the roots of each tree. Keep the lowest leafy ring clear of planter walls.
- For a pond or fountain, confirm which object owns the water. Retire a superseded footprint consistently in ground colour, map and skyline. Keep each connected pool level, check the full bank and preserve dry crossing corridors in collision and the map. Reuse `remake/sites/pond.mjs` for water, reeds and lilies. In nested transforms add the water elevation only once.

## Keep curves smooth and rendering affordable

- Separate silhouette, lighting and pixel aliasing. A soft normal can hide a lighting seam, but an outline needs well-placed vertices. Preserve sharp creases on cut stone, slats and steps. For a curved rim or dome, use `turned` in `remake/sites/turned.mjs` and follow the chapel in `remake/sites/seminary.mjs`. Specify the visible caps, taper the ring count near the crown and use whole texture repeats at the seam. Compare against the original triangle, vertex and draw counts. Inspect views from below and above.
- Reuse the building, street or mixed material variant. Use the shared `relief` helper on packed height channels. A matching colour map can hide a broken normal calculation. Check grazing light on both backends. Batch static objects per cell. For grass, reuse `src/grass.ts` and `src/tufts.ts`. Preserve surveyed tree positions and known pines. Use `remake/compiler/planting.mjs` for inferred local groups. Verify root clearance and canopy visibility over the nearest signs and entrance.
- Compare draw calls, triangle counts and texture bindings before and after the change at the same camera, resolution and backend. Keep near-only details distance-limited. Check that stationary frames avoid repeated uploads and leaving an area retires its instances. Report frame-rate changes only when measured with a representative run.

## Check elevation before accepting a placement

1. Probe the actual compiled three-metre grid with `grade(grid,x,z)` in `remake/src/terrain.ts`. Compare it with the original height and the final supported surface. The grid uses the NW–SE diagonal. A centre sample can hide a floating downhill corner.
2. Sample every footprint corner, each long edge at grid crossings and intervening points, courtyard walls, door sills and projections. Probe the full contact area of each freestanding object, including both ends of benches and rails, lamp feet, tree bases and planting beds. Extend foundations below the lowest contact point while keeping openings, mouldings and entrances above local grade. Seat detached objects independently. Prevent tilted trunks, suspended steps, buried doors and exposed undersides.
3. Include raised paving, ramps, decks, stair treads, shorelines and any modified terrain. Compare the rendered triangles against the actual walking-height function, using `sidewalkHeight`, `outdoorFloor` or the relevant interior floor. Sweep approaches, turns, both sides of crossings, each landing and both ends of every bridge in both directions. Check for sudden height jumps, visible gaps, terrain piercing the surface, and a camera or feet clipping through it. Derive tolerances from the modelled riser, kerb or clearance. Test both sides of cell seams and repeat after unload and return.
4. Add numeric regression coverage on the real terrain and a sloped fixture for the affected surfaces. See `remake/test/seminary.test.mjs` for doorstep corners, `escadaria.test.mjs` for tread rays and grade clearance, and `ponteLake.test.mjs` for bridge approaches. Inspect low grazing views from uphill and downhill as well as a wider view.

Use the shared `remake/test/landmark-elevation.mjs` probes. For example, after loading a compiled scene, with heights from the actual mesh and a world-space contact ring, run

```js
const support = elevationProbe(grid, chunks)
const fit = footingRange(ring, support, bottomY, lipY)
assert.ok(fit.gap <= tolerance, JSON.stringify(fit))
assert.ok(fit.reveal >= minimumReveal, JSON.stringify(fit))
```

A positive gap indicates a floating base. A negative reveal means the lip is buried. Pass functions for sloped profiles. Probe interior contacts separately, including columns, seats, individual stairs and both abutments. Use `edgeSamples` along the actual walk, compare its heights with upward faces hit from above and check steps against the intended riser. Repeat at a seam with each owner's cell key and again with freshly baked data. Do not mask an elevation failure by changing only collision, by lifting the entire parcel or by increasing the test tolerance.

## Inspect what the player can actually see

- For any moving viewpoint, use fixed points along the actual trip. Review both travel directions at departure, midpoint, just before arrival and at the stop in every available camera. For the funicular include 91% of the ascent in the cabin. Check normal gameplay with the HUD as well as an unobstructed view. Reproduce the supplied angle before changing camera framing.
- After rebuilding, run `node remake/test/browser/elevador-browser.mjs` for Bom Jesus. Repeat with `ELEVADOR_BACKEND=webgl` in the environment. Check the renderer in the log. Inspect the `funicular-*` captures in `.cache/remake/presets/`, including both `arrival` and `arrival-clear`. The assertions check the ride, camera, map pause, destination and reload. They cannot judge visual quality.
- Match planting and ornament to their specific section of the route. Compare the same spot from the road, landing and overhead before extending a pattern around a corner. At Bom Jesus, use `escadaria`, `bom-estrada` and `bom-estrada-norte` to check the clear sides of the straight flight over the Estrada. The clipped gardens are higher up the hill.
- Look at the whole frame. Include the adjoining terrace, terrain, background buildings and trees in the review. Check the front and back of roof trusses, beam ends, plinths, guardrails, eaves and retaining walls. Look along the coping and under each stair from low, side and downhill angles. Check for daylight through solid structures, disconnected members, unfinished wall ends, repeated flat fills, coplanar surfaces, hard seams and silhouettes changing at cell boundaries.
- Add geometry assertions at the visible fault. Cover joints and backing faces with first-hit rays from the affected side. Confirm the face has the intended finish and the spacing and orientation of the UVs make sense. Record the test and recapture the same view. A reachable platform or tagged mesh cannot establish visual quality.
- Report movement tests and visual inspection separately. A capture is pending review until someone actually inspects it. Keep the landmark open while any view shows clipping, floating parts, a broken support or an untextured visible surface.

## Verify the playable result

- Test finite buffers, indices, winding, material tags, repeatable baking, collision against visible solids, and clearance through open spaces. Trace the GPS route with the player's actual radius. Check arrival, departure, obstruction, and streaming away and back. When editing is supported, check undo and reload.
- Run `npm --prefix remake test` and `npm --prefix remake run visual` at the repository root. Use `npm --prefix remake run verify` for the full offline suite. Open the built file through the existing offline tests. Run `graphify update .` after code changes.
- Inspect an in-game image of each addition at 1280 × 720 or larger. Run `npm --prefix remake run capture -- --list`, then replace `arvore` in the examples with the site's preset. Keep images in `.cache/remake/`.

```sh
npm --prefix remake run capture -- --preset arvore --backend webgpu --out ../.cache/remake/arvore-gpu.png
npm --prefix remake run capture -- --preset arvore --backend webgl --out ../.cache/remake/arvore-gl.png
```

Compare a close-up and the normal arrival distance against a nearby finished landmark. Look for large flat fills, repeated bands, wrong grain direction, obvious tiling, flicker, dark voids, obstructing foliage and disconnected shadows. Inspect an aerial or side view for roof and terrain fit. Fix issues and recapture before reporting. Explain locations by street or landmark, identify inferred work and state any remaining verification gaps.
