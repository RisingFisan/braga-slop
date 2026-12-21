# Working on Braga Open City

Use Node.js 22 or newer. From the project root, run `npm ci` and `npm run dev`.
Open `index.html` directly in a WebGL 2 browser. The watcher rebuilds the file
when source changes; reload the page to see them. Edit the [template](src/index.html),
[CSS](src/style.css) and JS under `src/`. The root HTML is generated and tracked.

## Where a change belongs

| Area | Responsibility |
| --- | --- |
| [main.js](src/main.js) and [game](src/game) | Wire subsystems together, unpack the offline inputs, run the game loop and coordinate player interactions. |
| [core](src/core) and [settings](src/settings) | Shared maths, clock helpers and preset data. |
| [world](src/world) | Terrain, spatial indexes, place and business directories, routing and collisions. `infrastructure/` fits road layers. `sites/` holds physical layouts shared with the artwork. |
| [jobs](src/jobs) | `contracts.js` defines routes, `jobs.js` handles actions and transitions, `rewards.js` quotes and settles payouts. |
| [progress](src/progress) | Save migration, wallet transactions and postcard storage. Use `credit` and `spend` for gameplay transactions. |
| [vehicles](src/vehicles) | Vehicle specs, placement, flight, traffic, models and cockpits. The order of models and paints is part of the save format. |
| [render](src/render) and [city](src/city) | Mesh and material helpers, lighting and effects; tile streaming, visibility and level of detail. |
| [scenery](src/scenery), [landmarks](src/landmarks), [streets](src/streets), [interiors](src/interiors) | Reusable outdoor details, individual sites, featured streets and indoor scenes. |
| [input](src/input) and [ui](src/ui) | Device controls, HUD, menus, maps and translation. |

Keep the import graph acyclic. `core` depends only on itself; `world` depends
only on `core` and `world`. Move shared coordinates and contact surfaces into
`world/sites` and import them from the drawing code. For example, compare the
[bridge deck](src/world/sites/liberdadeBridge.js) with its [mesh](src/streets/liberdadeBridge.js).
The [architecture test](tests/architecture.test.mjs) checks the resolved graph
and keeps presentation dependencies out of the headless simulation.

For Node tools use [readSnapshot or loadWorld](tools/snapshot.mjs). `World`
decodes coordinates and elevation deltas **in place**; validate packed records
before constructing it. Tests share [fixtures](tests/world.mjs) within a test
file. The packed road/area/point field and bit tables are documented in
[MAP-FORMAT.md](MAP-FORMAT.md); when a task needs original OSM tags such as
names, lanes or access, query the cached extract `.cache/data.jsonl` produced
by `tools/extract.py` (rows `[kind, id, tags, geometry]`). Python is needed
only for rebuilding map layers and extracting panorama views.

## Sketching the Critical Manufacturing office

Run `npm run office:plan` and open `.cache/critical-office.html` in a browser.
It works offline. Rebuild it after changing the game layout. The pale guide
comes from the game's hall and office data. Toggle **Game layout** to hide it.
On the main floor, choose **Large patio** to focus on Pátio do Génesis and
its four café parasols, **Office** for the furnished rooms or **All wings**
for the wider building outlines. Blank wings have no assumed room layout.
The floor picker also includes **Lower floor** and **Upper meeting rooms**.
The white stairs appear on both the main floor and the meeting level.
Sketches from the first guide reopen against the original furniture and walls.
Export a copy, then use **Start with updated layout** for a fresh sketch.

Use **Select** to drag an original, including whole six-seat desk banks.
Hold Alt to reach an original under a sketch. **Lock** protects unchanged
objects. The campus outlines and paving are fixed. **Align with angled wings**
matches the orientation of the rear wing and link. Select a changed item
and use **Restore original** to revert it, or restore a deleted item from
**Your sketch**.

Shift-click objects on the plan or in **Your sketch** to add or remove
them from a selection. Drag from empty space to enclose several objects,
or use **Box select** to begin over a room. Only fully enclosed objects
are selected. Drag a highlighted object or use the arrow keys to move
everything selected. Drag the blue circular handle to rotate freely. Hold
Shift while dragging for 15° increments or press **R** for 90° clockwise.
**Angle** sets one object's orientation. **Rotate by** turns a group around
its shared centre. Both fields accept signed decimal degrees. Pins move
with the group and their labels stay upright. Undo reverses the whole move
or rotation. Escape cancels a drag or clears the selection.

Choose **Pen** and drag to sketch without grid snapping. Each stroke is
independently editable and the pen stays active until you switch tools or
press Escape. In a reference, a pen's `points` are ordered [x, z] pairs
relative to its centre, scaled by the original width and depth before
applying the quarter turns and extra angle.

Use **Room** to drag an area or **Note** to pin a correction. Give each item
a label, add details and tick **Approximate** where memory is uncertain.
The floor menu switches between the main and lower floors. **+** adds a blank floor.

The browser keeps a local draft when storage is available. Use **Export reference**
for a portable `critical-office.json` with all floors, then attach it in chat or
save it under `.cache/` and give its path. **Open** loads a previous export.
Keep personal sketches out of the game package. The editor never writes to the
game. Exports include additions and changes. An edited original carries its
`source` type and original centre. The floor's `removed` list records deletions.
Unchanged objects stay out of the reference. Earlier sketches still load.

The reference uses game hall coordinates before `criticalFrame`. Subtract
`officeX` and `officeZ` for main-floor `officeParts`. Lower banks already use
hall coordinates. Each item stores its centre, width and depth after clockwise
quarter turns, and an optional additional clockwise angle in radians.
Run `node tests/office-plan-browser.mjs` to check
editing, storage and file exchange in a headless browser.

## Verification and validation

`npm run ci` runs these checks in order. The proof tools are development
dependencies installed by npm; they do not ship in the playable HTML.

1. `npm run lint` parses the JavaScript with Acorn and rejects new unused
   imports. Existing pre-existing files are listed in
   [lint-baseline.txt](tools/lint-baseline.txt); clean a file and remove it
   from the baseline when editing it. Update the baseline only for deliberate
   legacy cleanup with `node tools/lint.mjs --update-baseline`.
2. `npm run validate` checks the [packed input contract](verification/snapshot.mjs)
   and [live catalogue](verification/validate.mjs). It checks the elevation grid,
   geometry tuple shapes, key ranges and quantisation, road and stop references,
   crossings, venue IDs, prices and job targets. Errors identify the offending
   layer, record or job. Correct the generator or source data before repacking.
3. `npm run verify` runs the [integer proofs](verification/prove.mjs), the
   [climb lifecycle model](verification/climb.mjs), the
   [WebGL lifecycle model](verification/context.mjs) and the
   [job model checker](verification/jobs.mjs), described below.
4. `npm run check:generated` compares a fresh in-memory build to `index.html`
   byte for byte. Run `npm run build` after source or asset changes.
5. `npm test` runs the Node suites, including simulated interactions, physics,
   geometry, documentation and offline packaging checks. For a focused run,
   use e.g. `node --test tests/progress.test.mjs`.
6. `npm run test:routes` checks all ordered pairs of landmarks on foot and by car.

For a browser smoke test run `npm run test:browser`; `npm run test:tour` visits
each landmark. Both use an installed Chrome, Edge or Chromium (`BROWSER_PATH`
can point to the executable). `npm run package` validates, verifies, builds,
regenerates the landmark guide and checks the contents of the release archive.

The WebGL model checks every transition between startup and play across
driver loss, browser notification and restoration. It assumes the browser
eventually restores the context. To exercise real context loss during load,
initial streaming and play, run `npm run build` then `node tests/browser.mjs --context`.
The browser suite includes this check and verifies shader links and rendered triangles.

### Capturing the game

On Windows, run `npx playwright-core install chromium --only-shell` after installing or updating Playwright. Tests, captures, comparisons and profiling prefer this shell because fresh Chrome profiles can cause failed Windows sign-ins. Installed browsers remain fallbacks. An explicit `BROWSER_PATH` takes precedence.

Use `npm run capture -- --at <x,z> [options]` to take a clean in-game screenshot
at game coordinates. Map additions require a capture of at least 1280×720;
1280×720 is the default.

```sh
# Street-level view looking north-east from (-553.1, 849.1)
npm run capture -- --at -553.1,849.1 --heading 45 --out .cache/capture/santos.png

# Top-down check of a roundabout (span is metres across the view)
npm run capture -- --at -553.1,849.1 --aerial 40 --out .cache/capture/santos-aerial.png

# Orbit camera 24 m away at compass bearing 180 looking at the centre
npm run capture -- --at -553.1,849.1 --orbit 24 --heading 180
```

Options: `--heading` compass bearing (clockwise from north), `--pitch` ground
camera pitch, `--fov` horizontal field of view, `--time HH:MM`, `--size WxH`
(default `1280x720`), `--hud` to keep the HUD/player visible, and `--out`
(default `.cache/capture/<location>.png`). Without `--out`, files stay under
`.cache/capture/`. The capture tool uses the same installed Chrome, Edge or
Chromium as the browser tests.

### Reference imagery and local cache

Reusable imagery helpers are committed:

- `npm run refs -- --at <x,z> --radius 80 --kind any` (or
  `node tools/mapillary.mjs ...`) queries Mapillary near any Braga coordinates
  and writes `candidates.json` plus 1024 px thumbnails under
  `.cache/refs/<slug>/`. It reads `.cache/mapillary/token` (or
  `MAPILLARY_TOKEN`), never prints the token, and reports each candidate's
  distance, capture date, pano/flat type, centre bearing and `aim` angle
  towards the target. Inspect thumbnails before use: skip tunnel, underpass,
  bus-interior or vehicle-mounted frames that hide the street surface.
- `python tools/extract_pano.py <pano.jpg> --heading <compass> --bearing <deg> --out <view.jpg>`
  cuts a rectilinear view from a Mapillary equirectangular panorama.
  `--bearings 0,45,90,135,180,225,270,315 --out-prefix <dir>/view` writes a set
  of views around the camera. `--heading` is the panorama centre compass angle
  reported by `tools/mapillary.mjs`.

Local `.cache/` contents are gitignored and never ship. The active layout is:

| Path | Contents |
| --- | --- |
| `.cache/mapillary/token` | Read-only Mapillary token; read inside commands only. |
| `.cache/mapillary/` | Legacy house/street scratch scripts and cached panos; not a source of truth. |
| `.cache/refs/` | Generic `tools/mapillary.mjs` thumbnails and `candidates.json`. |
| `.cache/av-refs/` | House and Sol Nascente reference crops/frames. |
| `.cache/capture/` | Default output for `tools/capture.mjs` screenshots. |

Avoid listing `.cache/` as a whole; it holds thousands of historical scratch
files. Use the table above and the committed helpers in `tools/`.

### What the formal checks establish

- **Wallet.** For every integer balance from zero to the cash limit and every
  signed safe-integer transaction, the next balance is bounded. An unaffordable
  debit leaves it unchanged, a credit above capacity saturates, and every other
  transaction changes the balance by the exact delta.
- **Keys.** Distinct integer coordinate pairs cannot alias within the
  [declared domains](verification/domains.mjs). The proof starts after rounding
  to tile indices or decimetres; validation checks the actual packed inputs.
- **Climb decision.** Heights and depths are reduced to integer centimetres.
  `climbKind` partitions every height into no-climb, vault or mantle without a
  threshold gap, and `topHeight` accepts exactly surfaces from 1 to 250 cm, so
  the low-top index cannot admit a taller building or street prop. Benches and
  other props use their own recorded surface height; the bench seat is lower
  than its backrest.
- **Climb lifecycle.** `climbCanStart` refuses a second climb, an airborne
  start and a swimmer. `climbKeepsTop` yields a solid support only for a
  mantle. The [lifecycle model](verification/climb.mjs) checks the reachable
  start, finish and cancel states and that a climb and a top are never held at
  the same time.
- **Open-cut correction.** For a finite movement step, the fraction returned by
  `edgeFraction` stays between the intended position and the safe edge and
  moves at most 18 cm per frame. The proof models the same `EDGE_*` constants
  used by the world. A query without a previous position keeps the complete
  snap; that branch is outside the bound.
- **Proof mechanism.** A small [translator](verification/integers.mjs) parses
  the production arrow functions with Acorn. It accepts integer literals,
  parameters, supplied constants, `+`, `-`, `*`, `<`, `>` and conditionals.
  Z3 checks for counterexamples, including intermediate results outside the JS
  safe-integer range on any evaluated branch. Unsupported syntax, an empty
  domain, a counterexample or an inconclusive solver result fails the check.
- **Jobs.** The checker explores reachable `(job, stage, waypoint present)`
  states to a fixed point. It compares the real controller with an independent
  transition table for starting, resuming, cancelling, routing, ordering,
  advancing and reloading. It checks locks, reachability, completion and
  receipt events. Each state uses representative profile data. A successful
  interaction is an input: travel, timing, replay amounts and rendering are
  covered separately by simulation and browser tests.
