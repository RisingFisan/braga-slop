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
file. Python is needed only for rebuilding map layers.

## Verification and validation

`npm run ci` runs these checks in order. The proof tools are development
dependencies installed by npm; they do not ship in the playable HTML.

1. `npm run validate` checks the [packed input contract](verification/snapshot.mjs)
   and [live catalogue](verification/validate.mjs). It checks the elevation grid,
   geometry tuple shapes, key ranges and quantisation, road and stop references,
   crossings, venue IDs, prices and job targets. Errors identify the offending
   layer, record or job. Correct the generator or source data before repacking.
2. `npm run verify` runs the [integer proofs](verification/prove.mjs), the
   [climb lifecycle model](verification/climb.mjs) and the
   [job model checker](verification/jobs.mjs), described below.
3. `npm run check:generated` compares a fresh in-memory build to `index.html`
   byte for byte. Run `npm run build` after source or asset changes.
4. `npm test` runs the Node suites, including simulated interactions, physics,
   geometry, documentation and offline packaging checks. For a focused run,
   use e.g. `node --test tests/progress.test.mjs`.
5. `npm run test:routes` checks all ordered pairs of landmarks on foot and by car.

For a browser smoke test run `npm run test:browser`; `npm run test:tour` visits
each landmark. Both use an installed Chrome, Edge or Chromium (`BROWSER_PATH`
can point to the executable). `npm run package` validates, verifies, builds,
regenerates the landmark guide and checks the contents of the release archive.

### Comparing a spot with Google Street View

Use `npm run compare -- "Rua do Sol Nascente 33, Braga"` or pass coordinates
with `--coords 41.526023,-8.441695` (`--lat`/`--lon` also work). The
[comparison tool](tools/compare.mjs) geocodes addresses with OpenStreetMap
Nominatim, finds the nearest Google Street View panorama, renders the game at
the panorama's coordinates with the same heading and horizontal field of view,
and writes `streetview.jpg`, `game.png`, `comparison.png` and `compare.json`
under `.cache/compare/<location>/`. Use `--out` to choose another directory,
`--hud` to keep the game HUD, markers and player character, and `--help` for
heading, pitch, size, time and other options.

The Street View Static API needs a Google API key with that API enabled. Set
`GOOGLE_MAPS_API_KEY` (or `GOOGLE_STREET_VIEW_API_KEY`), pass `--key-file`, or
save it in `.cache/google/maps.key`. The key is never printed. Google imagery
is for local visual study only: `.cache/` is gitignored, and Street View images
must not be committed, packaged or published. The script uses an installed
Chrome, Edge or Chromium for the game screenshot and the composite.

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
