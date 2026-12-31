# World data

When creating, porting or reviewing a landmark, use the
[Braga landmark skill](../.agents/skills/braga-landmark/SKILL.md).
It covers the shared texture library, terrain and object elevations,
walking routes, collision, streaming and in-game inspection.

The original snapshot stays read-only. The remake imports `assets/city.json.gz`
and `assets/elevation.bin` through the root snapshot adapter. The editor writes
drafts to browser storage. The compiler also reads the following remake inputs.

| File | Contents |
| --- | --- |
| [manifest.json](manifest.json) | Version 1 district bounds in cells, spawn, café, additional venues, underpass, driving starts and the inferred temporary street layout |
| [authored/city.json](authored/city.json) | Version 1 reviewed edits keyed by source feature |
| [braga-mdt.bin.gz](braga-mdt.bin.gz) | DGT ground heights for the centre and eastern hills |
| [bridge-profiles.json](bridge-profiles.json) | Fitted upper surfaces and lower routes through crossings |
| [bridge-landings.json](bridge-landings.json) | Inferred approaches joining the fitted decks to streets and footways |

See [terrain and crossings](terrain.md) for sources, transformations, the
offline audit and its limitations. The [station and railway](railway.md)
use the same height datum.

## Landmark coverage

The map retains the first 62 numbers. Places 63–101 connect the centre
to the stadium, Gualtar, the schools and the commercial districts.
Places 102–116 extend the routes through Maximinos and Ferreiros, out
to Tibães, north to the Cávado and south to Falperra, Lamas, Priscos
and the Museu dos Cordofones. Each new destination ID is also a capture
preset. The catalogue covers the original game's Braga destinations.

Most are outdoor visits. The four [shopping centres](#shopping-centres) have walk-in retail floors. The elevations, planting and architectural
details are inferred from the original game and fitted to the remake
terrain. Via da Liberdade represents a closed portal. Ponte de Prado
supports walking across the deck but has no route under the arches.
These stylised locations are unsuitable for navigation or survey work.
Original street reviews and approvals are separate.

A site can have several parts. Register each building against its source
footprint, or place a freestanding part in its own streaming cell.
Anonymous hosts and replacements require both seed and ring to match.
The map pin owns the arrival point and viewing direction. Routes
with `explicitTurns` join at shared points so nearby paths on different
levels stay separate.

The Prado bridge and both stadiums are visible well beyond their owner
cells. At startup the worker sends their four meshes once, including the
separate curved terrace at 1.º de Maio. The renderer keeps these meshes
for the session and culls each one against the camera. Their collision
blocks still travel with the owner cells. Do not also append these meshes
to streamed scenery. Check both directions at the north bank of Prado,
east of the municipal stadium and above the southern terrace at 1.º de Maio.

Coordinates use the snapshot origin. X points east, Z south and Y up.
Distances use metres. Headings and pitches use degrees. The driving vectors
give east and north components. The café and bookshop are fictional.
Furniture positions are relative to the midpoint of each shopfront. The temporary road layout uses a March 2024
reference and inferred dimensions. Neither record constitutes street approval.

The `portaNova` record places the [gateway](../sites/portaNova.mjs) using the
original model's inferred position and rotation in radians. Its cell bakes
the stonework and both pier footprints together. Use the `arco` and
`arco-return` capture presets to check both approaches after edits.

The `centre` record contains inferred gameplay paths as ordered [x, z] points
in metres. The walking stops index `walk`. Both approach paths end at the
fictional coffee pickup. The last point of `loop` closes the driving circuit
at the parking target. The other indexed turns are driving checkpoints.
The café destination resolves by venue ID at runtime. Its approach, threshold
and service point come from the current edited venue and local walking graph.
These paths are guides for play, unsuitable for navigation or measurement.

The inferred `station.walk` joins the first centre stop at Arco da Porta Nova
and heads west through Campo das Hortas and Rua Andrade Corvo to Largo da
Estação. The last pin uses the snapshot bus platform Rotunda Estação I
(ref 0041). The route follows the snapshot crossings near Rua Nova da Estação.
Both maps derive pin positions from the indexed stops on the walking path.
Transport pins mark outdoor destinations only. They do not offer boarding.

## Shopping centres

[The unit catalogue](malls.json) records the original Braga Parque, Nova and Minho retail plans and an inferred BragaShopping arcade. The remake supplies the geometry, material kits, stairs, streaming, collision, HUD and editor. Dimensions and fittings are inferred. The eight extra kiosk sites and four vacant shop bays are fictional. The initial shop names describe the game design and do not claim current tenancy.

BragaShopping uses building 121590171, edge 23. The original `shopping` builder in central.js (`54735f4:src/landmarks/central.js`) places two door pairs on Avenida Central and supplies no interior. [Mapillary 200374496446745](https://www.mapillary.com/app/?pKey=200374496446745) shows the glazing, handles and lights. The [centre directory](https://bragashopping.webnode.pt/lojas/alimenta%C3%A7%C3%A3o/pingo-doce/) calls the supermarket level Piso 1. The owner identifies it as the large ground-floor shop toward Rua de Santo André on the supplied plan. Use game level 0 and preserve the historical edit key `store/bragashopping/1-anchor`. Both floors follow the host footprint, with a western branch off the main gallery. The four stair runs, three openings, food court, stepped market perimeter and individual leases are inferred from the plans. Exclude the Christmas video N3Ww-WbXM_k as a layout source because it shows the Braga Parque club shop.

Use the owner’s five floor plans for circulation and relative placement. Map pins can appear on the wrong floor. The original Braga Parque plan supplies five atrium openings and the owner confirms the upper exit near h3. At Minho Center the owner places the two parking escalators outside, parallel to the front wall. Their standoff from the wall and the exterior landing geometry are inferred.

The `malls` section in [the manifest](manifest.json) places each plan relative to the commercial entrance. Origin offsets and rise are metres, rotation is in radians and levels start at zero. Each stair lists its lower level, start and end in plan space. Units use the centre of their public edge (`u,v`), its rotation `a`, width `w` and depth `d`. A shop extends towards negative local Z. A custom `plan` gives its local perimeter with the public edge first. A vacant kiosk has no name or fittings.

The inspector and HUD translate the level index to the local numbering. The [Braga Parque plan](https://bragaparque.pt/mapa-do-shopping/) starts at 1. Of the unique name matches in its [unit directory](https://ativosdigitais.bragaparque.pt/flash/mapa3d/lojas.xml), 124 agree with the floor field. Matching store codes against the two [drawing layers](https://ativosdigitais.bragaparque.pt/planta_iframe/planta.svg) confirms 112 floors. ET07 appears on the first layer despite a second-floor directory entry. Keep it on the mapped first floor. These checks cover level assignments only.

Nova Arcada starts at 0, as checked at [Worten](https://www.novaarcada.pt/lojas/worten/), [Stradivarius](https://www.novaarcada.pt/lojas/stradivarius/) and [h3](https://www.novaarcada.pt/lojas/h3/). [Pluricosmética](https://www.pluricosmetica.com/lojas/mostrar/braga-cc-minho-center-065/) lists its Minho Center shop on floor 0. Treat the other placements as inferred where no complete plan has been verified.

Version 1 drafts accept four optional tenant fields. Use `finish` (Oak, Slats, Tile, Stone, Metal), `display` (Open, Showcase, Corner), `frontage` (Flush, Recessed, Window, Corner) and `stock` (Sparse, Standard, Full). Omit a field to use the default. Changing a tenant keeps the lease fixed. A corner counter can open a side wall only at a known exposed edge. The inspector checks clearance before committing. Only the original matching unit, tenant name and type can show a studied wordmark.

Stair runs can include a sixth value for width in metres. The default is 3.1.
The first Braga Parque bank crosses between Zara Home and Zara Man with two
stationary walkable lanes. The original [banks and gallery openings](../shared/world/sites/bragaParque.js)
give the endpoints and opening dimensions. The upper floor marker `rolantes_4_`
on the [operator's plan](https://bragaparque.pt/mapa-do-shopping/) confirms
the adjacent shops. The [view along the gallery](https://mundicenter.pt/wp-content/uploads/2026/05/CC-Braga-Parque-03.jpg)
shows the slope in perspective. Keep the long opening clear and the lower
aisle open under the high end. See the [source checks](../AGENTS.md) before
revising a layout and [crossing tests](../test/bragaCourt.test.mjs) for both
walking layers. The wider food court descent is inferred.

The ground-floor BragaShopping supermarket uses [a dedicated fit-out](../sites/pingoDoce.mjs)
only for Pingo Doce in the `1-anchor` market lease. The 2025 press views
inform the patterned fresh counter and the row of self-checkouts. Their
arrangement is inferred. Replacing the tenant restores the standard shop kit.
Use the `bragashopping-market` capture preset to check the entrance and screens. Use `bragashopping-rear` for the grocery aisles and `bragashopping-west` for the food court.

At Minho Center the [original lounge groups](../shared/world/sites/minhoRetail.js)
pair trees, seats and reading lights. The remake fits lamps to the two existing
east gallery benches, keeping their walking footprints. The `minho-lounge`,
`bragaparque-gallery` and `nova-cove` presets show the seating, balcony trim
and recessed lighting from the public aisles.

At Nova Arcada the entrance steps and handrails follow the original
`entrance` (`54735f4:src/landmarks/nova.js`) footprint. Their shallow nosings
follow the remake's sloping walk surface. The public road beyond the parking
area is outside this reconstruction. Gallery floors use local tile grids and
approximate skylight reflections. No photographs are embedded in these materials.

Photo studies informed the [Braga Parque galleries](https://mundicenter.pt/retalho/braga-parque/), [Trincas](https://exemplos.pt/project/trincas/), [Zara menswear](https://www.cobelba.pt/grupo-inditex-inaugura-espaco-renovado-zara-no-cc-braga-parque/), [Nova Arcada’s atrium, food court and IKEA entrance](https://www.sonaesierra.com/wp-content/uploads/2023/03/CS-Nova-Arcada-FV.pdf#page=6) and [A Ritinha at Minho Center](https://aritinha.pt/minho-center/). Furniture, lighting, colours and letterforms are stylised reconstructions. Keep reference photos outside the build.

Keep unit IDs fixed through tenant changes. Editions of the reviewed city use keys such as `store/bragaparque/0-cex` with `{"kind":"store","tenant":{"name":"Example","category":"Technology","tint":2316122}}` or `{"kind":"store","tenant":null}`. Use the inspector to export those edits. Merge reviewed records into [city.json](authored/city.json). The compiler links each unit to its host cells. The worker bakes the unit in every cell touched by its footprint, and the preview publishes a single copy by transient row. Leaving the district retires the rendered batches.

## Eastern centre landmarks

The `santa-cruz` and `sao-marcos` capture presets face the two churches on
Largo Carlos Amarante. Follow the map towards Rua do Raio for `raio`, or
head east from Praça da República along Avenida Central for `congregados`.
All four pins mark outdoor viewpoints. Their walking paths are inferred.

The [church adapter](../sites/amarante.mjs) uses the original twin-tower models.
The Santa Cruz threshold and São Marcos wings are adjusted for the remake
terrain and hospital frontage. The [palace](../sites/raio.mjs) keeps the imported
rear footprint with an inferred tiled façade and roof. The maps use the
same ground-level solids as walking. These are stylised reconstructions
and carry no street approval.

## Campo da Vinha and the market

From Praça Municipal follow the outdoor pins for Igreja e Convento do
Pópulo, Campo da Vinha, gnration and Mercado Municipal de Braga. The
corresponding capture presets are `populo`, `vinha`, `gnration` and `market`.
Use `salvador` to inspect the former convent across the square and
`vinha-west` and `vinha-east` for the two fountains. Each basin uses its
snapshot outline for collision and a level water surface with static jets.

These are inferred exterior adaptations of the original game. The walking
route ends outside the market. The Campo da Vinha pin faces the memorial.
The lettering is omitted and no street approval is implied.

## Heritage walks

The `biscainhos` pin connects the gateway and the Pópulo approach.
The anonymous infill opposite the museum is cut back only when both
its seed and outline still match. This inferred adjustment keeps the
museum door clear. The `coimbras` pin connects Rua do Souto to the
Santa Cruz approach. Use `crivos` on Rua de São Marcos and `idolo`
near Palácio do Raio to inspect the other two street façades.

The walk from Sé to `termas` passes `santiago` and continues through
the gate on Rua Dom Gonçalo Pereira. Check `santiago-north` and
`santiago-south` for the arch and vault. The gate adapter supplies the
adjacent tower too. The baths use only the shelter polygon spanning
the excavation, since a smaller building shares its source ID.
These capture presets and outdoor viewpoints use inferred geometry.
They do not constitute street approval.

## Avenida Central, São Vicente and Carandá

The `brasileira` preset looks at the corner of Rua do Souto. Its reviewed
three-storey façade, blue tile colour, shared rail and stone trim moved
from the generic façade overrides into `brasileira.facade` in the manifest.
This outdoor landmark is separate from the fictional walk-in café.
Continue along Avenida Central to `nogueira` and `rolao`.

The `terceiros` approach connects Torre de Menagem to the walks towards
`carmo` and `vicente`. The `caranda` approach starts at Fonte do Ídolo.
All seven pins mark inferred exterior viewpoints. Architectural details,
garden planting and routes are stylised. Church clocks are decorative.
Check the glazing, entrances and rooflines at walking height and the
museum garden and Carandá columns from above. No street approval is implied.

## Museums and chapels

The outdoor approaches at pins 39–47 cover Domus da Escola Velha da Sé,
Biblioteca Lúcio Craveiro da Silva, Museu D. Diogo de Sousa, Capela Árvore
da Vida, Museu Pio XII, Museu do Traje, Convento das Convertidas, Capela de
Guadalupe and Capela Imaculada Conceição. The Árvore da Vida and Pio XII
views share a host. Check the oval timber eaves and doors from both sides,
including the grain on the soffit, landing and stair nosings.

## Parks and sanctuaries

Pins 48–60 extend the walking network to the south, north and east.
These are stylised exterior reconstructions. The original site and parcel
records anchor the work. Footpath links, sculpture details, planting,
water levels and some structures are inferred. Street approvals are unchanged.

- At Parque da Ponte, follow the chapel and coreto to the lake. Both
  bridges connect the island. Check both landings and the path past the
  south bank. The sports grounds at Rodovia have two separate approaches.
- The Picoto boardwalk and both routes up the Bom Jesus stairs share
  their walking profile with the corresponding models. The path through
  Sete Fontes serves seven water houses from three map destinations.
- At Bom Jesus, start in the circular court between the two lower chapels.
  The [serpent columns](https://bomjesus.pt/bom-jesus/capela-da-subida-para-o-calvario-e-obeliscos/)
  mark its uphill exit. Estrada de Bom Jesus passes under the straight
  staircase. Check both portals, the bare plaster walls and the granite
  coping. The first zigzag begins at Terreiro das Chagas. Only the fountain
  owns water there. Check Largo do Pelicano, the garden stairs and the
  church threshold from both directions. Behind the church, the three
  mapped ponds have level banks and two clear pedestrian crossings.
  Sameiro has a separate outdoor destination.
- The [funicular](../sites/elevador.mjs) has three static sections. Its two cars
  share one mesh and move in opposite directions. The original incline
  provides the axis and rise. The station frames, terrace levels, planting,
  foundations and stair proportions are inferred. Grade the terrain below
  the two bridges to the road. Keep each deck, landing and stair aligned
  with its own walking surface. Check both ends of each ride and return
  to the platforms after unloading the area.

Keep the source snapshot intact. [Park terrain](../compiler/parkTerrain.mjs)
adjusts the grid before the importer seats the buildings, paths and
trees. The [outdoor mesh registry](../src/outdoors.ts) assigns each structure to
one streamed cell. [Map plans](../compiler/map-footprints.mjs) use ground solids
and preserve water and open crossings. Check walking from both directions
before and after unloading each owner.

The [planting rules](../compiler/planting.mjs) preserve mapped pines and use
documented street groups where available. Other species and the additional
[woodland](../compiler/woodland.mjs) are inferred. The species palette draws on
the municipal [Guia Verde de Braga, pp. 62–66](https://www.cm-braga.pt/archive/doc/GUIA_VERDE_DE_BRAGA.pdf#page=63).
The [municipal fountain guide](https://www.cm-braga.pt/archive/doc/Roteiro_fontes_jornadas_2023.pdf#page=2)
informs the grouping of the figures beneath the Paço bowl.

Use the [landmark workflow](../.agents/skills/braga-landmark/SKILL.md)
for the shared materials, geometry budgets, slope checks and capture commands.

## Walk-in venues

The café and the bookshop share entrance geometry and routing. Each site
has a unique ID, layout, source building ID and directed frontage endpoints
in `front`. The importer resolves that edge again if the footprint's vertex
order starts elsewhere. It stops for missing or ambiguous edges and checks
the room against the footprint and terrain on a 10 cm grid. The imported
edge index takes precedence over the original manifest index.

The local horizontal axis points right from the street. Depth runs inward.
The service distance locates the point in front of the counter. Door width,
offset and steps are building overrides. They move the approach and threshold
without shifting the furniture or another venue's access points. The runtime
publishes collision-checked routes under `window.venueRoutes` by venue ID.

## Promote a draft

1. In the inspector, use **Export edits**. Inspect the JSON and keep only
   the changes intended for the shared map. Export includes all browser drafts.
2. From the repository root, run the following with the export's absolute path.

   ```sh
   npm --prefix remake run world:review -- "/absolute/path/braga-edits.json"
   git diff -- remake/world/authored/city.json
   ```

3. Check in a fresh browser profile. A draft takes precedence over the shared
   version of that feature. **Restore** drops the draft. Check appearance,
   collision and routes before committing the reviewed JSON.

Promotion merges by key and replaces the whole matching edit. To remove a
shared edit, delete its entry in the reviewed file and run
`npm --prefix remake run world:build`. Refresh the game after a build.
Changing engine code or building from a fresh checkout requires
`npm --prefix remake run visual`.

The [edit decoder](../src/authoring.ts) validates façade tints, finishes, balcony layouts, roof finishes, café door
widths, offsets, step counts, pavement widths, kerb sides, widths and openings. A road edit
can store a pavement alone or alongside a kerb. Its width in metres applies
to each side. Reimport checks the new road class and remaining carriageway
width before accepting the edit. The [manifest validator](../src/world.ts)
checks world units, bounds and site parameters. A building uses its source
ID or a footprint fallback. Road keys include the way when present, road kind
and directed endpoints. Missing, ambiguous and incompatible targets stop
promotion. Reconcile a moved or split segment against the new source before
rebuilding. Snapshot rows only deduplicate records within one import.

## Street furniture

New placements use a stable `prop/<uuid>` key, a model name, X and Z in
metres and heading in degrees clockwise from north. Moving one keeps the
key. The compiler distributes the reviewed record to its centre cell and
neighbours. The viewer publishes one copy when the centre cell is resident.
Furniture uses the same geometry, collision and lighting as imported objects.
Only placements are portable. Local reference images stay in the editor.

## Review a changed snapshot

Run `npm --prefix remake run world:reconcile` to check the reviewed file
against the latest import, even when stale keys prevent a world build.
To check an inspector export instead, pass its path. A second path requests
a complete proposal in a new file. Both paths are relative to `remake/`.

```sh
npm --prefix remake run world:reconcile -- world/authored/city.json ../.cache/remake/proposal.json
```

Exact matches retain their edits. For missing road keys the tool looks for
a connected chain of the same kind and way within one metre of the original
line. Each endpoint can move up to one metre with a way ID. Without one,
both outer endpoints must match exactly. Reversals swap sides. Opening
centres keep their proportional position within each piece.

Unresolved edits, competing targets and cuts too close to a split stop
output and return a failure status. Inspect the reported keys, resolve
them in a working copy and rerun. The command never overwrites a file.
Compare the proposal with the input and inspect it using capture's
`--edits` option. For reviewed records, replace the original JSON with
the checked proposal and rebuild. Merging would leave the obsolete keys.
For browser drafts, import the checked file in the inspector.

## Builds and runtime

[The importer](../compiler/import-city.mjs) partitions records by intersected cells.
[The compiler](../world-compiler.mjs) caches this import and the feature index
in `.cache/remake/import/`. A changed snapshot, importer dependency or manifest
triggers a fresh import. An edit in the reviewed file reuses that import.
Every owner cell and its immediate neighbours receive the edit, including
across seams. Only missing content versions are written. Older versions can
remain on disk for open sessions. Use a fresh output directory for distribution.
Run `npm --prefix remake run world:build -- --clean` to regenerate the current
import and cell files if the cache is damaged.

The default offline build uses classic scripts. The manifest contains the
packed elevation grid, cell index, landmark owners and package filenames.
The viewer and workers reconstruct elevations as signed 32-bit millimetres.
Use the terrain sampling functions to convert heights to metres before
interpolation. The map loads in parallel with the initial detail jobs.
The skyline loader reads 16 × 16 cell sectors covering the largest quality
preset and keeps visited sectors for the session. A missing package blocks
the new window and can be retried. The portable build embeds the complete
world and needs no neighbouring files.

Each cell delivers a quoted JSON payload to a worker. Workers bake detail
for a nine-cell window. The viewer combines reviewed edits and drafts
before publishing meshes, collision and the local lane graph together.
The predicted window is speculative until every tile matches the handover.
Detached geometry warms in batches and shares an 80 MiB cache with recently
evicted meshes. The budget covers vertex and index arrays and ground pixels.
Editor changes discard staged work and invalidate detached batches.
Generated files under `dist/` and `.cache/` are disposable.

## Scale check

Run `npm --prefix remake run world:scale` for a separate offline storage
test. It indexes all snapshot buildings and road segments, including areas
outside the playable district. Three laps sample dense and sparse cells and
return to the start. The check compares geometry counts and post-collection
memory across laps. See `.cache/remake/scale/results.json` for raw samples.

The test uses the same cell reader, queue, streaming window and building
baker. It measures the browser page heap and backing storage, excluding
worker memory, GPU allocations, detailed terrain, furniture and simulation.
Use the district performance harness for rendered frame times.

## Sidewalks and cycle tracks

The importer joins packed footways, sidewalks and kerbs before clipping them
against buildings and roads. Campo das Hortas uses the garden square around
the small building by Arco da Porta Nova. Its additional forecourt outline
in the manifest is inferred. Retain the lawn cutouts when editing this area.

Kind 7 cycle links keep their source identities. The importer fits their
visual centrelines beside broad carriageways and shares each adjusted node
between adjoining segments. The two maps use those same lines. Red surfacing
and the calçada finish are stylised, informed by the March 2026 views at
[Avenida da Liberdade](https://www.mapillary.com/app/?pKey=963019590142811)
and [its cycle track](https://www.mapillary.com/app/?pKey=1094224229675617).
Widths, tree surrounds, corner curves and ramp gradients are inferred.
The same links guide ambient riders and connect crossings. They do
not create pedestrian or motor traffic lanes. Test both vehicles offline
with `node test/browser/cycle-browser.mjs` from the remake directory.

The worker clips each deck to the terrain and uses the same triangles for
walking height and furniture placement. Inspect crossings from both sides
and compare adjacent cells after rebaking. The imported geometry is
unsuitable for navigation or measurement.
