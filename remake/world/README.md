# World data

The original snapshot stays read-only. The remake imports `assets/city.json.gz`
and `assets/elevation.bin` through the root snapshot adapter. The editor writes
drafts to browser storage. Git tracks these two inputs to the compiler.

| File | Contents |
| --- | --- |
| [manifest.json](manifest.json) | Version 1 district bounds in cells, spawn, café, additional venues, underpass, driving starts and the inferred temporary street layout |
| [authored/city.json](authored/city.json) | Version 1 reviewed edits keyed by source feature |

Coordinates use the snapshot origin. X points east, Z south and Y up.
Distances use metres. Headings and pitches use degrees. The driving vectors
give east and north components. The café and bookshop are fictional.
Furniture positions are relative to the midpoint of each shopfront. The temporary road layout uses a March 2024
reference and inferred dimensions. Neither record constitutes street approval.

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

[The importer](../import-city.mjs) partitions records by intersected cells.
[The compiler](../world-compiler.mjs) caches this import and the feature index
in `.cache/remake/import/`. A changed snapshot, importer dependency or manifest
triggers a fresh import. An edit in the reviewed file reuses that import.
Every owner cell and its immediate neighbours receive the edit, including
across seams. Only missing content versions are written. Older versions can
remain on disk for open sessions. Use a fresh output directory for distribution.
Run `npm --prefix remake run world:build -- --clean` to regenerate the current
import and cell files if the cache is damaged.

The default build keeps the grid, overview, skyline and file index resident.
The loader uses classic script files so local browser launches need no server.
Each file delivers a quoted JSON payload to the worker. The worker bakes
detail for a nine-cell window. The viewer combines shared edits and drafts
before publishing meshes, collision and the local lane graph together.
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
