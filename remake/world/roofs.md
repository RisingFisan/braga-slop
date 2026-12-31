# Roofs in the Braga remake

Remake geometry check, 29 December 2026. This is a stylised reconstruction.
Ridges, pitches, hidden surfaces and untagged finishes are inferred. Do not
use the geometry for navigation, cadastral work or measurement.

## What the snapshot records

The survey packer (`54735f4:tools/streetscape.py`) stores shape, roof colour,
building colour and **building** material in `streetscape.look`, keyed by
source ID. The [original decoder](../shared/world/world.js) exposes these
as `exterior.shape`, `exterior.roof`, `exterior.colour` and `exterior.material`.
An empty shape or zero colour has no recorded value. The packed data omits
roof material, ridge direction, pitch and roof height. A façade material
such as concrete or tiles says nothing conclusive about the roof.

The original game's `roof` flag combines mapped shapes with a fallback
based on building type, floors, the historic centre and a seeded choice.
The [original house renderer](../shared/scenery/houses.js) uses warm tile
colours and a longest-edge axis, then caps some complex outlines flat.
The old remake raised only convex quadrilaterals. The remake keeps the
original flag as the fallback, including its negative choices. In particular,
a red colour alone does not establish a pitch.

| Generic roof input before landmark replacements and reviewed edits | All decoded rows | District import |
| --- | ---: | ---: |
| Building rows | 58,404 | 5,555 |
| Recorded roof shape | 952 | 152 |
| Recorded roof colour | 443 | 17 |
| Explicit flat shape | 332 | 56 |
| Explicit single slope | 37 | 2 |
| Raised with the old quadrilateral rule | 31,735 | 2,251 |
| Raised with the new rule | 46,242 | 4,225 |
| Raised footprints with inner rings | 50 | 26 |

The decoded world includes two extra game buildings beyond the 58,402
packed rows. Shape and colour overlap. The district totals use the actual
imported cells, including all four sides of the outer scenery ring. The check
deduplicates source rows across seams and compares the imported tags with
the decoder. The game substitutes separate models for landmarks.

## Geometry and precedence

- [The importer](../compiler/import-city.mjs) passes the original flag and survey
  record through. [Building baking](../src/buildings.ts) feeds the same
  [roof builder](../src/roof.ts) to streamed cells and editor previews.
  No source rings, venue indices, height data, collision or routing change.
- A terrace edit forces a level cap. A mapped flat roof stays flat even if
  a tile colour is applied. Other tile edits can raise untagged buildings.
  Finish edits take colour priority, then the packed roof colour, then the
  remake palette. Unmapped tile variation uses the source ID or a footprint
  seed, independent of row number and cell ownership.
- A mapped single slope (`skillion`) is raised even though the original flag
  is false. Gables and barrel roofs use a piecewise linear cross-section
  perpendicular to the longest wall. Vertical end closures use the wall
  tint. Pyramid and dome fans require an apex visible from every edge.
  The dome and barrel curvature are faceted approximations.
- Ordinary convex four-wall houses retain a single ridge. For other hips,
  [roofPlanes.ts](../src/roofPlanes.ts) starts with a triangulation that
  excludes courtyards, then joins compatible triangles into convex regions.
  Each eave supplies a distance in its own along-edge and perpendicular axes.
  The larger of the normal distance and the distance beyond either end
  gives a piecewise planar surface. Taking the lowest surface at each point
  produces hips and valleys. Finite ends prevent an imaginary extension
  of a recessed wall from cutting a trench through the opposite wing.
  The resulting ridge network is inferred.
- The rise inherits the remake's width proportion of 0.24 and 3 m cap.
  The equivalent slope for a symmetric pair is 0.48. These are rendering
  choices. The skyline helper uses only a packed box, its absolute eaves
  and pitch flag. A pitched box has one ridge and six triangles. A flat box
  has two triangles. No roof needs a separate material, mesh or draw pass.

The packed shape survives even where the renderer approximates it.
`side_hipped` (25), `many` (4), `quadruple_saltbox` (2), `triple_skillion`
(1) and `mansard` (1) use the hipped treatment. `gabled_row` (1) uses one
gable. These records lack enough detail to reconstruct the individual
ridge positions. Distant boxes omit courtyards and exact survey profiles.
The existing skyline flag also groups single slopes with flats.

## Arco da Porta Nova check

On Rua Dom Diogo de Sousa the sample runs from the Campo das Hortas approach
through Arco da Porta Nova towards the fictional café and bookshop. It covers
the western approach 17689 and parts of 21005, 21004 and 6693. The five-sided
café host 446995813 and recessed neighbour 446995765 exercise the old flat-cap
failure. This shared geometry check confers no street approval.

Mapillary frames inspected from 15 February 2025, using the root reference
helper. Bearings are the camera headings reported by the helper.

| Frame | Heading | What is visible |
| --- | ---: | --- |
| 1313579139975102 | 46° | Western approach, parapet of the blue tiled corner, partial low roof edges across the side street |
| 617194211048389 | 71° | West face of the gate and the different roof edges on its flanks |
| 2268662223519920 | 94° | Projecting eaves on the south corner and the narrow red frontage to the north |
| 1136986744502566 | 91° | South frontage and partial tile edges beside the arch |
| 1352334112449034 | 84° | The cornice line through the gate, with the upper roofs mostly out of frame |
| 1140527551086837 | 307° | Construction hoarding obscuring the north approach |

These are street-level checks. No ridge height or exact tile colour was
measured from them. An elevated post-construction view looking along both
sides of the street, especially above Museu da Imagem, is still needed for
building-specific attribution. The original source frames stay in ignored
local storage and are never distributed.

Two 1600 × 900 offline captures were inspected with nine cells resident.
The WebGPU aerial shows the façade recesses and the pitched café roof.
The WebGL 2 oblique view shows the neighbouring ridges on the approach.
Both show the previous flat skyline beyond the detailed window. They verify
the detailed builder only. The skyline helper has separate geometry checks.

Reproduce from the repository root in PowerShell after a shared build.

```powershell
npm run refs -- --at -370,-26 --radius 42 --kind flat --limit 8 --out .cache/refs/remake-roofs-arco
npm run refs -- --at -393,-20 --radius 26 --kind flat --limit 8 --out .cache/refs/remake-roofs-hortas
npm --prefix remake run capture -- --at -355,-34 --aerial 83 --heading 0 --size 1600x900 --out ../.cache/remake/roofs-arco-aerial.png
$env:CAMERA_HEIGHT='48'
npm --prefix remake run capture -- --at -393,-10 --heading 72 --pitch -33 --backend webgl --size 1600x900 --out ../.cache/remake/roofs-arco-oblique.png
```

## Verification and cost

```sh
node --test remake/test/roof.test.mjs remake/test/architecture.test.mjs remake/test/walk.test.mjs
node --test remake/test/cafe.test.mjs remake/test/cellBaker.test.mjs remake/test/centre.test.mjs
node remake/test/roof-benchmark.mjs
```

The focused tests check pitch, winding, coverage, crease continuity, holes,
colours, flat overrides, skyline orientation and undo after eviction. The
[offline sweep](../test/roof-benchmark.mjs) also checks every decoded
footprint for finite non-collapsed triangles at float32 precision, mapped
colour retention, pitch and projected area. Tiny fragments that collapse
when packed are omitted. The largest area discrepancy in the district was
under 0.0001 m² and across the full snapshot under 0.0021 m².

The district sample grew from 30,542 to 243,955 roof triangles. The
largest individual roof used 3,055. The skyline sweep covered 9,249 boxes
and 45,438 roof triangles. The helper adds four triangles per pitched box.
The renderer batches by the source footprint, so individual roof facets
do not create new material groups. Constructing the integrated backdrop
in Node produced one shared material for 780 tiles, nine landmark batches
and one crossing batch. Landmark batches hid and returned on handoff.

On this shared development machine with Node 25.9.0, three runs during
other city work took 156–174 ms per district (28–32 µs per detailed row)
and 7.4–12.9 ms per skyline (0.8–1.4 µs per box). Each run takes the
median of seven passes after two warm-ups.
Timing includes building positions, indices and linear colour writes from
prepared loops. It excludes import, normals, façades, GPU work and frame
submission. The benchmark processes the entire district, well beyond the
nine resident cells. These timings do not predict frame rate.
