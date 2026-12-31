# Braga Open City · Phase 3 city and exploration

The [Phase 3 plan](../REMAKE.md#phase-3--city-and-exploration) prioritises exploring the centre, improving the map and connecting districts before adding jobs and economic systems. The controls below describe the current build. See the [Phase 2 acceptance review](phase2-review.md) for the playable centre and the [Phase 1 review](phase1-review.md) for city tools. The [original feature inventory](feature-inventory.md) tracks proposed migration decisions and playable tests.

The [platform decision](../REMAKE.md#platform-decision) is desktop browser with offline launch. Three.js `WebGPURenderer` runs the game on WebGPU with automatic WebGL 2 fallback (`?backend=webgl` forces WebGL 2, `?post=1` enables GTAO and bloom). The original HTML is archived at `54735f4` on `original-game`. The city and elevation inputs are retained under [assets](../assets/).

## Project layout

- [World data](world/README.md) contains the manifest, reviewed records and terrain inputs. [Compiler tools](compiler/) read the pinned snapshot, reconcile records and pack the district. The [world compiler](world-compiler.mjs) and [offline build](visual.mjs) are the entry points.
- [Adapters](adapters/) expose selected [shared modules](shared/) for geometry, snapshot interpretation and actors. Tests may read source records directly for independent comparisons. [Site modules](sites/) build geometry in Node and in the browser. Node reads emitted JavaScript. The browser build resolves those modules to TypeScript sources and rejects duplicate generated inputs.
- [World logic](src/world/) prepares resident collision, edits, terrain queries and lanes. [Site registrations](src/sites/) supply shared surfaces, openings and obstacles. The [worker protocol](src/streaming/protocol.ts) describes transfers. A failed candidate leaves the previous cell window available.
- [Session code](src/game/) owns the clock, progress, save migrations and payment ledger. Movement, traffic and game time advance in 120 Hz steps with at most 200 ms of catch-up per frame. Pausing discards elapsed time. Waiting moves the clock explicitly and resets local traffic.
- [Viewer](src/viewer.ts) connects the renderer, world, session and HUD. Backend selection stays in [display](src/display.ts). [Tools](tools/) contain capture and profiling scripts. [Offline scenarios](test/browser/) run against the built game.
- [Curated walking routes](src/navigation.ts) include the authored stair and garden approaches. [Street guidance](src/world/routes.ts) uses the compiled street network for detours and one-way driving. It checks connectors and route segments against resident collision. A bearing means there is no checked route. A blocked local entrance disables the pin.

## Setup

Run from the repository root with Node 22 or newer.

```sh
npm ci
npm --prefix remake run check
```

Open `remake/dist/index.html` directly. Choose **New Game** to start in the historic centre or **Continue** to resume a saved game. The title screen shows the current activity and balance. Starting over requires confirmation when progress exists. It resets the route, balance, player and Ria, keeping settings and city edits.

Explore freely or press **G** for the centre walk or **J** for the café delivery. The minimap rotates with the camera. **Settings → HUD → Minimap size** switches between **Default** (the clock width) and **Large**. See the [HUD style guide](HUD.md) for sizing and layout. The white **N** on the minimap border marks north. Turn off **Auto-rotate minimap** under **Settings → HUD** to keep north at the top. The lavender GPS arrow at the bottom centre points to the next turn. Distances are in metres.

## District time and café hours

The top-left panel shows the day, 24-hour clock and balance. Café hours appear as a separate four-second notice below the clock when you approach the café, when it opens or closes, or when you request an order after hours. Arrival notices stay below the objective. New games and existing Phase 2 profiles start at 09:00 on Day 1. Three seconds of play advance one game minute. Pausing, browsing the map and leaving the tab stop the clock. Lighting follows the clock, including after waits and reloads.

Press **Esc** and choose **Wait 1 hour** or wait until the next opening or closing time. The café on Rua Dom Diogo de Sousa accepts new orders from 08:00 until 18:00 daily. These hours are fictional. You can finish or cancel an accepted order after closing. The building stays accessible.

Run `npm --prefix remake run test:clock` to check the HUD, opening through play and waiting, overnight rollover, pause, active orders and Phase 2 save migration.

## Pause, navigation and settings

**Esc** pauses play. Continue resumes the game. Map and Settings open from pause. **Return to menu** freezes the session and saves your position on foot or in the Ria. Flight can resume in the same session only. For direct gameplay checks, append `?play` to the file URL. Camera, driving, activity, clean capture and profiling launches also skip the title screen.

**Settings** is available from both the title and pause screens. Gameplay adjusts mouse look, HUD toggles the minimap, objective, route and control hints, Video adjusts brightness and Audio controls menu sounds. Preferences use the separate `braga.remake.axis.v1` browser key.

**M** opens the map directly. Scroll over the map to zoom at the pointer or use **+** and **−**. Drag to pan and use **⟲** to reset the view. Click a point on the map or search the list on the right. **Set waypoint** guides you along the walking network. Away from those paths the GPS shows a direct bearing. Guided activities take priority over a custom waypoint. **Fast Travel** is free and available on foot outside guided activities. The Ria stays parked. The destination must load and have a clear arrival point or you stay where you were.

The map has 62 destinations. Filter by **Parks and gardens** for Parque da Ponte, Monte do Picoto, Rodovia and Sete Fontes. Look under **Landmarks** for the foot of the Bom Jesus stairs, the sanctuary and Sameiro. Pick the lower **Escadórios do Bom Jesus** pin for the climb. Face uphill near either stair lane and hold **W** to follow the turns. Face downhill to descend. Turning away or strafing gives you direct control again.

For the funicular, select **Transport** on the map. Visit **Elevador do Bom Jesus · Tenões** at the bottom or **Elevador do Bom Jesus · Topo** beside Largo do Pelicano. Press **E** on the platform to board and **C** to switch between the cabin and the outside camera. On touchscreens tap the prompt. The 16-second ride is accelerated for play. Opening the map pauses the car and fast travel stays disabled until you step off.

## Centre walk and café delivery

The walk starts at **Arco da Porta Nova**, a short walk west of the starting view. It passes Sé de Braga, follows Rua do Cabido and Rua do Souto to Praça da República and finishes on Avenida da Liberdade. The stops mark locations in the stylised district. Detailed landmark reconstruction remains open. Press **G** again to stop the walk.

Start the delivery on foot with **J**, either directly from the starting street or after the walk. The order and pickup are fictional.

1. Follow the guide to Praça Municipal. At the pickup, press **E** to collect the coffee beans.
2. Walk to a front door of the red Ria and press **E** to get in. Follow the four checkpoints around the square. Take the bends slowly.
3. Return to the parking marker. Hold **Space** until stopped and press **E** to get out.
4. Follow the guide back to Rua Dom Diogo de Sousa. Enter the café beneath the awning and press **E** at the counter to earn **€12**. Each new order pays once.

Press **J** during a delivery to cancel without payment and continue exploring. Travel shortcuts are suspended during guided play. Free roam retains **I** for the café, **B** for the bookshop and **P** for the inspector. To try the edited route, move the café door in the inspector, then start a delivery. A blocked café approach disables the handoff until the obstruction is cleared.

The browser saves the clock, route, player and Ria positions and paid order count under `braga.remake.centre.v1`. Version 3 stores the balance and the last settled café order separately. It upgrades versions 1 and 2 at the historical €12 per order and keeps the existing key. Normal play saves every two seconds, on stage changes, when waiting and when leaving the page. Open the same file in the same browser profile to resume. Driving resumes at rest. Explicit camera and driving URLs bypass automatic position restoration. If storage is unavailable or the profile fails validation, the HUD shows **SESSION ONLY**. The original game's saves and city editor drafts use separate keys.

Run `npm --prefix remake run test:phase2` from the repository root for the unit tests, offline build, menu and map checks, uninterrupted centre trip and Standard traffic delivery. The browser uses disposable profiles. Captures go to `.cache/remake/`.

- `npm --prefix remake run test:centre` starts from New Game, walks all four stops with activity off, collects the beans, drives the loop, parks and delivers without reloading. It then reloads and checks the balance through Continue.
- `npm --prefix remake run test:delivery` starts near the café and tests resume after pickup, after parking and after payment. It replays the parking checkpoint with a moved door and checks that a blocked entrance prevents service.
- `npm --prefix remake run test:delivery -- --traffic` runs the delivery with Standard cars and pedestrians. The centre and traffic checks use 50 ms animation steps. Append `--realtime` after the argument separator for browser timing. Traffic can queue at merges. Leave space for joining cars and step around waiting pedestrians. **T** cycles traffic levels.

## World data

Keep `index.html`, `engine.js` and the `world/` directory together. Double-clicking the HTML works offline. For one file to copy elsewhere, run `npm --prefix remake run world:portable` and use `remake/dist/portable.html`. The portable copy embeds the whole district and must be regenerated after edits.

The [world guide](world/README.md) covers the source records, review workflow, cell dependencies and scale test. Use `npm --prefix remake run world:build` after editing just the map. Engine changes still need `visual`.

## Verification and captures

Run `npm --prefix remake run verify` for the full local check. It compiles TypeScript once, runs the unit tests, builds the offline game once and runs every `*-browser.mjs` suite in sequence. Install Chrome, Edge or Chromium for browser checks, or set `BROWSER_PATH` to the executable. Use `npm --prefix remake run test:browser` to skip unit tests. Individual browser commands still rebuild when run alone.

The remake CI job runs `check` and opens the café preset with networking disabled. Run the full suite locally for movement, streaming and editing changes.

After building, run these from the repository root.

```sh
npm --prefix remake run capture -- --list
npm --prefix remake run capture -- --preset cafe --hud
npm --prefix remake run capture -- --preset tunnel
npm --prefix remake run capture -- --preset escadaria
npm --prefix remake run capture -- --preset bom-estrada
npm --prefix remake run capture -- --preset bom-largo
npm --prefix remake run capture -- --preset elevador-topo
```

Choose `start`, `sunset`, `skyline`, `facade`, `cafe`, `cafe-room`, `bookshop`, `bookshop-room`, `bridge`, `tunnel` or `drive`. Presets turn off ambient activity and ignore camera and traffic settings left in the shell. Each writes its own PNG in `.cache/remake/presets/`. Use `--out` for a different path, `--size 1920x1080` for a larger frame or `--backend webgl` to capture the WebGL 2 fallback. Manual `--at` captures still use the environment settings described below.

## Editing the city

The inspector selects the feature at the centre when opened. Click a nearby building or road to switch targets. Drag to look around as usual. **P** or **Esc** closes the panel. Building and road controls apply immediately. Store changes apply when you save the form.

- **Add prop** places a fictional bench, bin, bollard, tree or lamp. Choose the object and heading, then click the ground. Click a placed object to change it or use **Move prop** and click a new location. **Remove draft** deletes a local placement or restores the reviewed version. Imported scenery is read-only. Check space around the whole object and walk the route before promotion.
- At **Braga Parque**, **Nova Arcada**, **BragaShopping** or **Minho Center**, press **P** and click a shop or the mall itself. Select a floor and a unit, then change the name, type, colour or fittings and choose **Save changes**. **Finish** sets the material, **Display** sets the furniture, **Frontage** changes the entrance or counter shape and **Stock** adjusts the amount of merchandise. **Automatic** uses the default for each setting. **Remove store** shutters a shop or clears a kiosk. Use **Find vacant unit** to add a tenant, or refill a unit you emptied. **Restore** returns that unit to its reviewed state. Undo, redo, export and import work across floors. Stand outside the shop before closing it.
- **Reference** opens a local PNG, JPEG or WebP over the current view. Drag it into position and adjust scale, rotation and opacity. **Lock image** lets clicks pass through for placement. **Align image** resumes dragging. The overlay stays fixed on screen when the camera moves. Closing the inspector hides it. **Remove** or reloading releases it. Keep study images in ignored `.cache/` storage. Images and alignment settings never enter exported edits or world builds.
- Pick a façade colour. **Façade style** adds granite surrounds, divided windows, shutters and a stepped cornice. Choose **Granite & plaster**, **Blue azulejo** or **Green azulejo**. The azulejo options add geometric tile bands. **Balconies** offers individual iron balconies, a shared balcony or none on buildings with a first upper floor and at least 2.8 m per storey. Select **Original** to return to the simple façade.
- **Roof** independently selects red tile, weathered tile or a flat terrace. Tile roofs use a hip on convex four-sided footprints without courtyards. Other shapes keep a flat top with the selected colour. These inferred details apply to the exterior of the selected building and leave its walkable footprint unchanged. Balconies are decorative.
- Edit the entrance. At the fictional café or bookshop on Rua Dom Diogo de Sousa, choose a door width from 1.2 to 2.8 m, move it up to 0.6 m left or right as seen from outside, and add up to two stone steps. Each step raises the interior by 14 cm. The window bays, pedestrian clearance, walking height and **I** or **B** shortcut follow the entrance. The local walking network checks a path from a nearby foot lane to the counter. A passing café customer can use the same path as the delivery when the player is away from the door. Cars still see the building as solid.
- Select a surface segment and follow the arrow to identify its left and right sides. Choose a raised kerb and its width. This adds a solid edge to the selected side and moves the lane centres into the remaining width. Narrow, short and layered sections are read-only. An edit that would trap the current player is rejected. Applying edits refreshes nearby traffic.
- **Pavement per side** allocates equal paved strips inside the mapped width of eligible streets, leaving at least 3.8 m of carriageway before kerbs. The inspector shows the remaining carriageway width. Pavements are level and walkable. A raised kerb is optional and takes additional space on its selected side. The two walking lines follow the new pavement centres where pedestrian traffic is allowed. Existing paint, separate footpaths and parked cars stay at their imported locations.
- To continue a kerb, edit the matching edge on the next segment. At a junction the two adjacent edges facing the same corner meet automatically. Follow each segment's arrow, since the source direction can reverse. Tight bends, long mitres and incompatible widths can leave a gap. Unpaired kerbs stop short of side streets.
- Mapped crossings cut the kerb automatically. To add another gap, click along the selected road. The orange tick points to the chosen side. Select **Crossing 2.4 m** or **Driveway 4 m**. Each gap is centred at the indicated distance along the segment, in metres from the arrow's start. Overlapping gaps merge on the ground and can be removed separately. These inferred openings affect the kerb and its collision only. They add no paint, access permissions or new routes. Through lanes maintain their offset while any kerb remains.
- **Restore** removes the selected local override and reveals any reviewed value. **Undo** and **Redo** apply to the current session. **Export edits** writes versioned JSON in metres. **Import edits** merges the file into local changes, replacing matching keys as one undoable step. Use export to transfer work between machines, builds or browser profiles. Storage under `braga.remake.city-tools.v1` is best effort, especially for file URLs.

The compiler preserves input records. Edits use building IDs or fallback footprint coordinates and directed segment endpoints with way ID where available. Loading an unchanged source at a new row preserves the edit. A moved or split segment needs manual reconciliation. Unmatched records remain in the export. Edited meshes are generated for resident records only. The collision lists and local lane graph are refreshed together without rebuilding the city.

Run `npm --prefix remake run test:editor` to check picking, edits, undo, redo, eviction, reload, file import and collision. The test writes a temporary edit set for Rua Dom Diogo de Sousa and Rua de Santa Margarida. Reproduce the latter's painted crossing, fictional driveway and joined bend in a fresh offline browser from the repository root.

```sh
npm --prefix remake run capture -- --at 660.2,-353 --aerial 71 --edits ../.cache/remake/edited-roads.json --out ../.cache/remake/kerbs.png
```

The same export includes a fictional blue azulejo treatment above the café on Rua Dom Diogo de Sousa. Run `npm --prefix remake run capture -- --preset facade --edits ../.cache/remake/edited-roads.json` to see the upper floors.

Use `--edits` with any exported file, relative to `remake/`. The capture browser has its own temporary storage. These are geometry checks for the remake only. Street approvals are unchanged. The editor supports one kerb side per segment, or both sides at once. Use [world:reconcile](world/README.md#review-a-changed-snapshot) to review moved, reversed and split segments on reimport.

## Streaming

The separate `npm --prefix remake run fixture` command extracts 21 cells of historic centre footprint data to the ignored local cache. It traverses five positions and returns to the start, checking that the same buildings return. Cells overlap at shared buildings. Deduplicate by snapshot row before drawing. The compiler runs separately from the runtime and reads the full snapshot.

The fixture is a headless streaming experiment. Call move on cell changes, await a successful handover before moving onto newly loaded ground, and keep the old view on failure. Nine published cells can coexist with an incoming window. The viewer can dispatch all nine startup jobs while the renderer initializes. During play the queue allows one more outstanding job than the number of workers. Other cells remain cancellable until dispatch.

## Short performance checks

Run from the root with the original project's Playwright dependencies installed. The first command runs a quick 1080p check. The second runs three measured laps per resolution.

```sh
npm --prefix remake run profile -- --sizes=1080 --runs=1
npm --prefix remake run profile
```

After a visual build, run `npm --prefix remake run profile:first` for a four-second sprint through New Game and another with the menu bypassed. Add `-- --fallback` to disable WebGPU. The results in `.cache/remake/first-move-*.json` include page load to first movement and the longest frame interval. Run `npm --prefix remake run world:routes` to count named street midpoints with guidance back to Arco da Porta Nova before collision checks. The browser scenarios separately cover local obstacles.

The profiler rebuilds the offline page, opens three fresh Chromium processes per size and uses the last for one warm-up loop followed by the measured laps. It drives the normal controls through a sprint, boosted flight, 180° turn, return flight, drive across a tile boundary and four rapid teleports. It then drives through the underpass, crosses the café threshold in both directions and returns to the same spawn before sampling memory. A missed waypoint or a missed draw during movement fails the coverage check. The first sprint must reach its target without a missed draw or a frame over 100 ms. Warm-up coverage and first movement affect the exit code. The report flags other missed timing targets separately. It records startup marks, worker terrain bytes, engine and manifest hashes, and the render scale throughout each lap.

Use `--sizes=720,1080,1440`, `--activity=busy`, `--backend=webgl` (or `fallback`), `--post`, `--sunset` or `--vsync` to change the workload. Defaults are 1080p and 1440p, Standard activity, WebGPU without post-processing, daylight and uncapped frames. Use `--out=../.cache/remake/another-run` to retain previous results. Paths are relative to the remake directory.

For a longer check, add `--soak` for ten measured laps or set `--runs`
explicitly. Add `--strict` to fail on any missed performance threshold.
The 3 second startup goal and 33 ms worst moving frame goal are reported
alongside the original desktop checks. Each transition records foreground
world preparation, publication, draw and disposal time. Buffer counts and
requested bytes cover the interval since the last frame. GPU driver overhead
is excluded. The renderer can precompile detached geometry between crossings.

```sh
npm --prefix remake run profile -- --sizes=1080 --soak
npm --prefix remake run profile -- --sizes=1080 --backend=fallback
npm --prefix remake run profile -- --sizes=1080 --mall=bragaparque
```

The mall route walks in, evicts the interior with a drive shortcut, returns
and walks out. Use `bragaparque`, `nova`, `minho` or `bragashopping` with
`--mall`. WebGL 2, shopping centre and long runs have separate output
subdirectories so they preserve the default WebGPU report.

Each resolution gets a report, metadata, summary and compressed samples in `.cache/remake/profile/<height>/`. Lap zero is the warm-up. See [the desktop measurements](performance.md) for limitations and the streaming change.

## Visual prototype

Run `npm --prefix remake run visual` at the repository root and open `remake/dist/index.html` directly in a WebGPU or WebGL 2 browser (`?backend=webgl` forces WebGL 2). Rebuild after source changes. The world manifest holds the packed elevation grid, an index of 13,728 cell files and links to the map and skyline packages. The playable rectangle spans 102 × 130 cells (9,792 × 12,480 m) plus one outer scenery ring. Up to three workers generate terrain, road surfaces and buildings for the nine requested cells. The renderer retains shared buildings by snapshot row and disposes of detached meshes as they leave the bounded cache. The original 21-cell headless fixture remains a separate smoke test.

Simplified silhouettes and terrain extend four more cells beyond the detailed district. The viewer keeps a 13 × 13 window of nearby backdrop tiles and hides each as its detailed replacement publishes. These distant meshes are visual only. Nearby grass and leaf clusters use two shared, bounded instance pools. The closed canopies supply the shadows and distant silhouettes.

Press M to pause and view the map. The arrow shows your heading and P marks the parked Ria. Keys 1–6 start a test drive. R resets the selected start while driving.

In free roam outdoors, press **Y** for a bicycle or **U** for an electric scooter. Use **W/S** to accelerate or reverse, **A/D** to steer, **Space** to brake and **E** to dismount. Hold **Shift** to pedal harder. Leaving a cycle track does not reduce your riding speed. Ambient cyclists and scooter riders keep right on these tracks and slow for other traffic. Press **T** to cycle through activity levels, including off. Riding is temporary and resuming a save puts you on foot.

Start in third person on foot at the west end of Rua Dom Diogo de Sousa. Use WASD to walk, Shift to sprint, drag or use the arrow keys to look around and R to reset. C toggles first and third person. F switches to free flight. Q/E descend and ascend in flight. Press F over clear ground to land.

The procedural character reuses the original Walker rig and gait. Actual distance travelled drives the leg cycle. The rig samples terrain at the toe and heel. The camera follows up to 3.65 m behind, pulls in at the first blocking footprint and eases back out. Within 0.85 m it temporarily switches to eye height. Footprints block the camera at every height, including above low roofs.

Walking uses a 0.36 m radius and 1.7 m first-person eye height above the ground. The controller sweeps against building outlines, slides along walls and respects courtyard holes. Geometry and collision use the same streamed footprints. The café and bookshop both have open entrances. Flight passes through buildings. Trees, lights, benches, bins, bollards and parked vehicles block movement. Authored entrance steps change the walking height. Mapped outdoor stairways still use slopes. This stylised reconstruction is unsuitable for navigation, cadastral use or survey measurement.

Run `npm --prefix remake run test:walk` from the root to rebuild and exercise the offline viewer in a browser. Set WALK=1 for walking captures instead of a flight height.

From the remake directory, run the following after building. The first command also checks crossing a cell boundary and returning to spawn. Captures use a 39 m camera height above ground (override with CAMERA_HEIGHT) or an aerial vertical span in metres.

```sh
npm run capture -- --at -376,-27 --heading 90 --pitch -32 --hud --out ../.cache/remake/view.png
npm run capture -- --at -184,-27 --aerial 80 --out ../.cache/remake/top.png
```

[Original Balanced baseline](original-baseline.md) records one 30-second run per scenario. Git maintenance overlapped part of the run. Driving ended at 0.4 m/s, so repeat with a sustained driving replay before using this as a stress comparison.

## Shopping centres

Search the map for Braga Parque, Nova Arcada or Minho Center. Each arrival faces the open doors. Walk in and explore on foot. Stairs connect the two floors of Braga Parque and the three floors of Nova Arcada. The upper Braga Parque exit is near h3. At BragaShopping, enter from Avenida Central and follow the ground-floor arcade to Pingo Doce toward Rua de Santo André. Minho Center has one sales floor and two entrances. Outdoor escalators beside its front wall connect to underground parking. The minimap follows the current floor. Braga Parque uses floors 1 and 2, Nova Arcada uses 0 to 2 BragaShopping uses 0 and 1, and Minho Center uses 0. Mint lines mark shopfronts, orange lines mark food counters, stripes indicate stairs and green squares mark exits. The HUD shows the nearest store at its entrance.

These inferred interiors support exploration and [store editing](world/README.md#shopping-centres). Shopping transactions, lifts and venue activities remain outside this phase.

After a visual build, run `node remake/test/browser/mall-browser.mjs`, `node remake/test/browser/mall-editor-browser.mjs`, `node remake/test/browser/parque-exit-browser.mjs` and `node remake/test/browser/minho-walk-browser.mjs` to check offline access and editing.

## Walk-in café and bookshop

Across Rua Dom Diogo de Sousa from the café, the fictional bookshop has a navy awning, display tables, shelves and a counter. Press **B** on foot to face its entrance. Press **P** to change the selected building's door. Both venues use their own approach, threshold, interior point and service position. Each route is available only when the building is resident and a clear walking connection exists. There are no purchases or delivery jobs yet.

The offline suite includes **test/browser/venue-browser.mjs** for independent entrance edits, stairs and routes across eviction and reload. Use `npm --prefix remake run capture -- --preset bookshop` or `--preset bookshop-room` for the two reference views.

Look left at the walking start on Rua Dom Diogo de Sousa for the striped awning. Press **I** on foot to line up outside the entrance. Hold **W** to reach the counter and **S** to back out. **C** switches camera views. The door is always open. You can also approach it directly from the street.

This fictional room tests the transition between the street and a furnished ground floor. There is no ordering or seating interaction yet. The cell worker builds the room, lighting colours and collision from the same layout as the façade. The walking camera stays under the awning and pendant lights. Cars keep the full building outline. Leave the room to take off. Landing through the roof is blocked.

Run `npm --prefix remake run test:interior` to check the doorway, counter, camera, driving away and restoring the room, exit, reset and flight restrictions in the offline browser. To reproduce the 1280 × 720 views, run in PowerShell from the remake directory after building.

```powershell
$env:WALK='1'
$env:ACTIVITY='off'
npm run capture -- --at -356.14,-28.48 --heading 351.37 --pitch -6.3 --hud --out ../.cache/remake/cafe-front.png
npm run capture -- --at -357.14,-35.1 --heading 351.37 --pitch -6.3 --out ../.cache/remake/cafe-back.png
$env:FIRST='1'
npm run capture -- --at -355.15,-31.83 --heading 330 --pitch -10 --out ../.cache/remake/cafe-room.png
npm run capture -- --at -357.1,-34.8 --heading 159 --pitch -9 --out ../.cache/remake/cafe-out.png
Remove-Item Env:WALK,Env:FIRST,Env:ACTIVITY
```

The prototype check on road 6693 covers entry, exit and the existing eastbound sprint. With Busy activity and 60 nearby actors, a westbound approach from -345,-29.4 at heading 261.37 also reached the doorway. Turning right, entering and backing out kept the camera and character clear throughout. The original street audit remains unassessed. For the next entrance check, start at -359.8,-27.1 on 6693 and try an oblique approach to both doorposts while pedestrians pass.

## Terrain and road prototype

The compiler samples the original world's height function every 3 m over the fixture. The underlying elevation grid is 24 m with local adjustments. The additional samples preserve these adjustments without increasing source accuracy. Input heights use the original game datum. The flight camera follows ground elevation at a fixed clearance.

Road surfaces follow the same triangle planes as the ground. Mapped widths, centre lines and road classes drive the geometry. Edge bands, paving and rounded joins are procedural. Steps are currently slopes. Junctions use overlapping surfaces with the carriageway above paths. Raised kerbs are opt-in per segment. The João XXI fixture is the first layered crossing.

### Avenida João XXI underpass

Press **6**, then hold **W** to drive east down the ramp, under Avenida 31 de Janeiro and back to the surface. Both levels are traversable on foot. Approaching along the ramp selects the lower surface. Crossing above keeps the upper surface. Ambient traffic stays on top. The simplified divided markings, straight ramps, walls and bridge are provisional. The lower alignment combines roads 1740 and 5002 with a 5.698 m drop under 5416. Other tunnels remain outside the prototype.

Run `npm --prefix remake run test:crossing` for the two walking levels, flight restriction, drive and return. Reproduce the 1280 × 720 views in PowerShell from `remake/`.

```powershell
npm run capture -- --at 796.25,109.875 --aerial 84 --out ../.cache/remake/overpass.png
$env:CAMERA_HEIGHT='66'
npm run capture -- --at -359.8,-27.1 --heading 82 --pitch -14 --out ../.cache/remake/skyline.png
$env:WALK='1'
$env:FIRST='1'
npm run capture -- --at 805.5,124 --heading 332 --pitch -9 --out ../.cache/remake/bridge-north.png
npm run capture -- --at 789.7,93.2 --heading 152 --pitch -9 --out ../.cache/remake/bridge-south.png
$env:LOWER='1'
npm run capture -- --at 766.2,125.9 --heading 62.45 --pitch -4 --out ../.cache/remake/portal.png
npm run capture -- --at 826.3,94.1 --heading 242.45 --pitch -4 --out ../.cache/remake/portal-west.png
npm run capture -- --at 793,111.8 --heading 62.45 --pitch -5 --out ../.cache/remake/inside-tunnel.png
Remove-Item Env:CAMERA_HEIGHT,Env:WALK,Env:FIRST,Env:LOWER
```

Next, check the westbound approach from 858,77 through 1740 and onto 1741 when extending the lower traffic graph. Street appearance and lane directions still need separate reference review.

### Remake check for road 6693

Rua Dom Diogo de Sousa, from -359.8,-27.1 to -308.9,-33.8. Active prototype check only. No changes to the original street ledger or approvals. Compared aerial views before and after the shared geometry change. Checked both directions at 1.75 m for pavement continuity, door contact and shadows. This checks geometry only. Real-world appearance and behaviour remain unassessed.

Run in PowerShell from the remake directory after building.

```powershell
$env:CAMERA_HEIGHT='1.75'
npm run capture -- --at -345,-29.4 --heading 81 --out ../.cache/remake/east.png
npm run capture -- --at -345,-29.4 --heading 261 --out ../.cache/remake/west.png
npm run capture -- --at -345,-29 --aerial 78 --out ../.cache/remake/grade.png
Remove-Item Env:CAMERA_HEIGHT
```

Walking check for 6693 passed. Sprinting east from -359.8,-27.1 at heading 82 crossed the next cell boundary and reached x=-282 with nine resident cells. Verified the north wall, rejected landing and reset. Captured the start facing 82 and the endpoint facing 262 at 1280×720 with WALK=1 and pitch -5. Next check starts at -308.9,-33.8 heading 262 for the downhill return and adjacent door clearances.

## Street detail and lighting

Press **5** for Avenida 31 de Janeiro heading towards Avenida João XXI. The stylised sunrise runs from 06:00 to 08:00 and sunset from 17:00 to 19:00. Streetlights and venue fixtures fade in at dusk and out at dawn. Up to four nearby fixtures cast light on surrounding surfaces. The café and bookshop retain warm interior lighting overnight. **L** toggles a fixed sunset preview without changing game time. Press it again to follow the clock. For sunset preview on load use `?drive=5&sunset`.

The compiler takes planting, furniture and parking rows from the original world layout. Some of these placements are procedural. The worker makes one mesh for solid props per cell, a separate mesh for lamp glass, and a ground colour map from the original paving and area polygons. Markings are clipped onto the terrain triangles. Footprints block the player, camera and ambient actors. Scenery cars stay in their assigned bays when T changes the moving population. Only the player's Ria can be driven.

See the [avenue check](../streets/remake-avenue.md) for the March 2024 layout, comparison views and remaining checks. For a 1280×720 capture in PowerShell from the remake directory, run the following after building.

```powershell
$env:DRIVE='5'
$env:ACTIVITY='busy'
$env:SUNSET='1'
npm run capture -- --at 862.97,234 --hud --out ../.cache/remake/avenue-sunset.png
Remove-Item Env:DRIVE,Env:ACTIVITY,Env:SUNSET
```

## Street activity

Press **T** to cycle between Standard, Busy, Stress, Off and Quiet. The HUD shows nearby counts, including actors outside the camera view. Use `?activity=off`, `quiet`, `standard`, `busy` or `stress` on the offline page to start at a chosen level. The limits are 6 cars and 10 people on Quiet, 12 and 22 on Standard, 22 and 38 on Busy, and 40 and 48 on Stress. Actual populations depend on space and available links.

People use mapped pedestrian streets, footpaths, slopes representing steps and tagged or authored pavements. Cars follow surface roads and one-way directions. Drivers slow for the player, other vehicles and crossing pedestrians. Close contact blocks movement. Passing over traffic in flight is allowed, but landing requires clearance. Switching activity levels or teleporting repopulates the area. Normal cell changes retain nearby actors. The population is local, with no persistent residents or traffic outside the streamed area.

Run `npm --prefix remake run test:activity` for the offline movement and density checks and four-second frame samples after warm-up at start 3. The report is written to `.cache/remake/activity.json`. Set ACTIVITY for captures. These short samples do not establish the platform targets in the remake plan.

### Activity checks

On Rua de Santa Margarida (5971), the player now starts in the southbound lane. A one-minute simulation checks that northbound cars continue past the stopped player. Checked the nearby paths (17478 and 17481) from above and on foot, and checked both directions on the pedestrian street (6693). The district test checks all five starts, then drives north from Rua do Caires (20611) across three cell boundaries with Standard activity. These are remake checks only. Original street assessments and approvals are unchanged.

Reproduce the 1280×720 views from the remake directory in PowerShell.

```powershell
$env:ACTIVITY='busy'
$env:DRIVE='3'
npm run capture -- --at 658.84,-381.6 --hud --out ../.cache/remake/traffic-busy.png
Remove-Item Env:DRIVE
npm run capture -- --at 660,-373 --aerial 76 --out ../.cache/remake/traffic-aerial.png
$env:WALK='1'
npm run capture -- --at 665.6,-370 --heading 356 --pitch -7 --out ../.cache/remake/traffic-north.png
npm run capture -- --at -359.8,-27.1 --heading 82 --pitch -12 --hud --out ../.cache/remake/walk-busy.png
npm run capture -- --at -308.9,-33.8 --heading 262 --pitch -12 --out ../.cache/remake/walk-return-busy.png
Remove-Item Env:WALK,Env:ACTIVITY
```

Junctions use local yielding. Queues can stall and there is no signal timing yet. One northbound browser run timed out before reaching z=90. Repeat runs passed. Next, start at -718.7,103.6 on 15789 and inspect queued traffic merging with 5331 at -718.7,92.6 in Busy mode.

## Driving

Walk to a side door and press **E** when the entry prompt appears. Hold W to accelerate or S to reverse. The opposite input brakes to a stop before changing direction. A/D steer, Space holds the brake and X looks back. Drag to look around.

At rest, **E** parks the Ria and lets you out on the driver's side or, if obstructed, the passenger side. If both sides are blocked, move the car and try again. The car stays in place while you walk away and return, even after the surrounding streets unload. Reloading restores the last saved route checkpoint if one exists.

For testing, press V from walking or flight to try the last selected start (initially Praça Municipal), or use 1–6 to select a start. During a test drive, V restores the previous location, view and parked car. Using E to get out instead keeps the car at its new location and ends the test drive. Run `npm --prefix remake run test:trip` to check the continuous trip offline.

The car uses a 120 Hz bicycle model with grade, drag, rolling resistance and speed-sensitive steering. Four wheel samples drive the original damped chassis pose with up to 14 cm of independent wheel travel. Five overlapping circles approximate the body against streamed building footprints and the fixture edges. Driving is limited to the prototype rectangle. Traffic enforcement, kerb impacts, tyre slip, vehicle damage and a seated driver are outside this first handling test.

Run `npm --prefix remake run test:drive` from the root to rebuild and exercise the offline game. For a 1280×720 start view, run in PowerShell from the remake directory.

```powershell
$env:DRIVE='1'
npm run capture -- --at -300.95,-83.23 --hud --out ../.cache/remake/drive.png
Remove-Item Env:DRIVE
```

Remake road 474 remains an active prototype check only. Tested eastbound from -300.95,-83.23 across the x=-288 streaming boundary, then braked, reversed and tested wall contact after reset. Next check starts at -262.9,-87.2 and follows the bend toward the northern fixture limit. No original street approvals changed.

## Exploring the extended map

Press **M** and choose **Explore a route** to browse seven walks. The dashed
line follows the walking route. The solid line guides you to the selected
stop. The sidebar lists the stops in visit order and keeps their normal map
numbers. Pick any stop and choose **Start route**. GPS advances as you arrive.
Use **Reverse route** before starting to go the other way. Search or filter
to switch back to a single waypoint. **Clear waypoint** ends guidance.

| Route | Stops along the way |
| --- | --- |
| Old town to BragaShopping | Arco da Porta Nova, Sé, Largo do Paço, Torre de Menagem, Arcada, Praça da República and Avenida Central |
| Liberdade to Parque da Ponte | Theatro Circo, Palácio do Raio, bandstand, lake and island |
| Centre to Braga Parque | Congregados, Guadalupe and Imaculada |
| Hortas to the railway station | Arco da Porta Nova, Campo das Hortas and Largo da Estação |
| Gualtar to Sameiro | Universidade do Minho, INL, the funicular and Bom Jesus |
| Market to Nova Arcada | Via da Liberdade, the stadium and Dume |
| Liberdade to Minho Center | Palácio do Raio, Carandá and Escola Secundária Alberto Sampaio |

These are optional, session-only waypoints. They leave the saved delivery
and balance untouched. Walking stops can lie beyond vehicle access. Park and
continue on foot for pedestrian sections. The routes are inferred for play.

For longer offline checks use `npm --prefix remake run test:routes` or
`npm --prefix remake run test:routes -- historic gardens` for selected routes.
Route IDs are `historic`, `gardens`, `parque`, `railway`, `hills`, `north` and `east`.
Use `npm --prefix remake run test:flight` for the continuous flight and landing loop.
These checks advance the simulation in controlled steps with activity off.

Press **M** to search 116 numbered destinations. Zoom in to see place
numbers. The district view keeps the route and manual waypoints visible
and hides the numbered dots. The map includes the
original game's 106 Braga places. Try **Circuito Vasco Sameiro** and
**Santuário de Nossa Senhora do Sameiro** to see how search distinguishes
similarly named places. Choose **Set waypoint** for a walking route or
**Fast Travel** for a direct visit. New landmarks are exterior visits.
See the [world guide](world/README.md#landmark-coverage) for the areas
covered and limits of the reconstruction.

## Expanded district checks

Run `npm --prefix remake run test:district` to rebuild and test the five original starts, the overview, three streaming transitions and the return to walking. The separate crossing test covers the sixth start. The expanded build contains 47,426 building records and 99,843 surface road segments including surrounding scenery. The [world guide](world/README.md#parks-and-sanctuaries) describes the outdoor sites and the distinction between mapped and inferred features.

| Key | Road | ID | Start | Prototype evidence |
| --- | --- | --- | --- | --- |
| 1 | Praça Municipal | 474 | -300.95,-83.23 | Driving and return regression passed |
| 2 | Rua do Caires | 20611 | -719.01,342.5 | Northbound through z=288, 192 and 96 to z=90, beyond the end of 20611. Nine active cells throughout |
| 3 | Rua de Santa Margarida | 5971 | 658.84,-381.6 | Clear spawn and southbound camera checked |
| 4 | Rua Comendador Santos da Cunha | 336 | -612.1,602.32 | Clear spawn and eastbound camera checked |
| 5 | Avenida 31 de Janeiro | 6926 | 862.97,234 | Northbound, lighting toggle and clear spawn checked |
| 6 | Avenida João XXI | 5002 | 738.73,140.15 | Eastbound descent, passage under 5416 and return to grade checked |

Reproduce the 1280×720 views with DRIVE set to the key number and `npm run capture -- --at <start> --hud` from remake. Unset DRIVE for the seam view at `--at -718,192 --aerial 84`. These are prototype checks only. The original street approvals are unchanged. Next check starts at 658.84,-381.6 on 5971 and follows the bend south to 653.8,-197 with steering input.
