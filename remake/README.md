# Braga Open City · Phase 1 city tools

The [platform decision](../REMAKE.md#platform-decision) is desktop browser with offline launch. WebGL 2 runs the game today. WebGPU is the target renderer. The original snapshot at 54735f410e5ede8923f9e7ff2047d2375418a033 pins the original HTML, city and elevation inputs.

Run from the repository root with Node 22 or newer.

```sh
npm ci
npm --prefix remake ci
npm --prefix remake run check
```

Open `remake/dist/index.html`. Press **I** to face the café, then **P** to open the inspector. Press **6** to drive into the underpass. Use **V** to return on foot. **M** shows driving starts.

## Verification and captures

Run `npm --prefix remake run verify` for the full local check. It compiles TypeScript once, runs the unit tests, builds the offline game once and runs every `*-browser.mjs` suite in sequence. Install Chrome, Edge or Chromium for browser checks, or set `BROWSER_PATH` to the executable. Use `npm --prefix remake run test:browser` to skip unit tests. Individual browser commands still rebuild when run alone.

The remake CI job runs `check` and opens the café preset with networking disabled. Run the full suite locally for movement, streaming and editing changes.

After building, run these from the repository root.

```sh
npm --prefix remake run capture -- --list
npm --prefix remake run capture -- --preset cafe --hud
npm --prefix remake run capture -- --preset tunnel
```

Choose `start`, `sunset`, `skyline`, `cafe`, `cafe-room`, `bridge`, `tunnel` or `drive`. Presets turn off ambient activity and ignore camera and traffic settings left in the shell. Each writes its own PNG in `.cache/remake/presets/`. Use `--out` for a different path or `--size 1920x1080` for a larger frame. Manual `--at` captures still use the environment settings described below.

## Editing the city

The inspector selects the feature at the centre when opened. Click a nearby building or road to switch targets. Drag to look around as usual. **P** or **Esc** closes the panel. Controls apply immediately.

- Pick a façade colour. The café also offers a door width between 1.2 m and 2.8 m. Its mesh, pedestrian outline and camera clearance update together. Cars still see the building as solid.
- Select a surface segment and follow the arrow to identify its left and right sides. Choose a raised kerb and its width. This adds a solid edge to the selected side and moves the lane centres into the remaining width. Narrow, short and layered sections are read-only. An edit that would trap the current player is rejected. Applying edits refreshes nearby traffic.
- **Restore** removes the selected override. **Undo** and **Redo** apply to the current session. **Export edits** writes versioned JSON in metres. **Import edits** merges the file into local changes, replacing matching keys as one undoable step. Use export to transfer work between machines, builds or browser profiles. Storage under `braga.remake.city-tools.v1` is best effort, especially for file URLs.

The compiler preserves input records. Edits use building IDs or fallback footprint coordinates and directed segment endpoints with way ID where available. Loading an unchanged source at a new row preserves the edit. A moved or split segment needs manual reconciliation. Unmatched records remain in the export. Edited meshes are generated for resident records only. The collision lists and local lane graph are refreshed together without rebuilding the city.

Run `npm --prefix remake run test:editor` to check picking, edits, undo, redo, eviction, reload, file import and collision. The first version supports a single kerb side per segment. Automatic junction joins, crossing gaps and reconciliation of changed source geometry are next.

## Streaming

The separate `npm --prefix remake run fixture` command extracts 21 cells of historic centre footprint data to the ignored local cache. It traverses five positions and returns to the start, checking that the same buildings return. Cells overlap at shared buildings. Deduplicate by snapshot row before drawing. The compiler runs separately from the runtime and reads the full snapshot.

The fixture is a headless streaming experiment. Call move on cell changes, await a successful handover before moving onto newly loaded ground, and keep the old view on failure. Nine published cells can coexist with an incoming window. The viewer sends at most two outstanding jobs to the worker. Other cells remain cancellable until dispatch.

## Short performance checks

Run from the root with the original project's Playwright dependencies installed. The first command runs a quick 1080p check. The second runs three measured laps per resolution.

```sh
npm --prefix remake run profile -- --sizes=1080 --runs=1
npm --prefix remake run profile
```

The profiler rebuilds the offline page, opens three fresh Chromium processes per size and uses the last for one warm-up loop followed by the measured laps. It drives the normal controls through a sprint, boosted flight, 180° turn, return flight, drive across a tile boundary and four rapid teleports. It then drives through the underpass, crosses the café threshold in both directions and returns to the same spawn before sampling memory. A missed waypoint or a missed draw during movement fails the coverage check. Timings that miss provisional thresholds are flagged in the report.

Use `--sizes=720,1080,1440`, `--activity=busy`, `--sunset` or `--vsync` to change the workload. Defaults are 1080p and 1440p, Standard activity, daylight and uncapped frames. Use `--out=../.cache/remake/another-run` to retain previous results. Paths are relative to the remake directory.

Each resolution gets a report, metadata, summary and compressed samples in `.cache/remake/profile/<height>/`. Lap zero is the warm-up. See [the desktop measurements](performance.md) for limitations and the streaming change.

## Visual prototype

Run `npm --prefix remake run visual` at the repository root and open `remake/dist/index.html` directly in a WebGL 2 browser. Rebuild after source changes. The HTML embeds 396 cells and the elevation grid. The playable rectangle spans 20 × 16 cells (1,920 × 1,536 m) plus one outer scenery ring. A worker generates terrain, road surfaces and buildings for the nine requested cells. The renderer disposes of departing meshes and retains shared buildings by snapshot row. The original 21-cell headless fixture remains a separate smoke test.

Simplified silhouettes and terrain extend four more cells beyond the detailed district. The viewer hides each coarse tile as its detailed replacement publishes. These distant meshes are visual only.

Press M for the district overview, with a heading marker and six numbered driving starts. Movement continues with the map open. The overview shows surface roads. Keys 1–6 start driving from any mode. R resets the selected start. V returns to the previous walking or flight position.

Start in third person on foot at the west end of Rua Dom Diogo de Sousa. Use WASD to walk, Shift to sprint, drag or use the arrow keys to look around and R to reset. C toggles first and third person. F switches to free flight. Q/E descend and ascend in flight. Press F over clear ground to land.

The procedural character reuses the original Walker rig and gait. Actual distance travelled drives the leg cycle. The rig samples terrain at the toe and heel. The camera follows up to 3.65 m behind, pulls in at the first blocking footprint and eases back out. Within 0.85 m it temporarily switches to eye height. Footprints block the camera at every height, including above low roofs.

Walking uses a 0.36 m radius and 1.7 m first-person eye height above the ground. The controller sweeps against building outlines, slides along walls and respects courtyard holes. Geometry and collision use the same streamed footprints. Only the café has an open entrance. Flight passes through buildings. Trees, lights, benches, bins, bollards and parked vehicles block movement. Stairs still lack collision. This stylised reconstruction is unsuitable for navigation, cadastral use or survey measurement.

Run `npm --prefix remake run test:walk` from the root to rebuild and exercise the offline viewer in a browser. Set WALK=1 for walking captures instead of a flight height.

From the remake directory, run the following after building. The first command also checks crossing a cell boundary and returning to spawn. Captures use a 39 m camera height above ground (override with CAMERA_HEIGHT) or an aerial vertical span in metres.

```sh
npm run capture -- --at -376,-27 --heading 90 --pitch -32 --hud --out ../.cache/remake/view.png
npm run capture -- --at -184,-27 --aerial 80 --out ../.cache/remake/top.png
```

[Original Balanced baseline](original-baseline.md) records one 30-second run per scenario. Git maintenance overlapped part of the run. Driving ended at 0.4 m/s, so repeat with a sustained driving replay before using this as a stress comparison.

## Walk-in café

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

Press **5** for Avenida 31 de Janeiro heading towards Avenida João XXI. **L** switches between daylight and sunset. For sunset on load use `?drive=5&sunset`. Four nearby streetlights illuminate their surroundings at a time. The two lighting settings are fixed, with no simulation clock.

The compiler takes planting, furniture and parking rows from the original world layout. Some of these placements are procedural. The worker makes one mesh for solid props per cell, a separate mesh for lamp glass, and a ground colour map from the original paving and area polygons. Markings are clipped onto the terrain triangles. Footprints block the player, camera and ambient actors. Parked cars stay in their assigned bays when T changes the moving population. They cannot be driven.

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

People use mapped pedestrian streets, footpaths, slopes representing steps and explicitly tagged pavements. Cars follow surface roads and one-way directions. Drivers slow for the player, other vehicles and crossing pedestrians. Close contact blocks movement. Passing over traffic in flight is allowed, but landing requires clearance. Switching activity levels or teleporting repopulates the area. Normal cell changes retain nearby actors. The population is local, with no persistent residents or traffic outside the streamed area.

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

Press V from walking or flight to try the Ria 1.4 at the last selected start (initially Praça Municipal). V again returns to the saved location and view. R resets the driving run. Hold W to accelerate or S to reverse. The opposite input brakes to a stop before changing direction. A/D steer, Space holds the brake and X looks back. Drag to look around.

The car uses a 120 Hz bicycle model with grade, drag, rolling resistance and speed-sensitive steering. Four wheel samples drive the original damped chassis pose with up to 14 cm of independent wheel travel. Five overlapping circles approximate the body against streamed building footprints and the fixture edges. Driving is limited to the prototype rectangle. Traffic enforcement, kerb impacts, tyre slip, vehicle damage and a seated driver are outside this first handling test.

Run `npm --prefix remake run test:drive` from the root to rebuild and exercise the offline game. For a 1280×720 start view, run in PowerShell from the remake directory.

```powershell
$env:DRIVE='1'
npm run capture -- --at -300.95,-83.23 --hud --out ../.cache/remake/drive.png
Remove-Item Env:DRIVE
```

Remake road 474 remains an active prototype check only. Tested eastbound from -300.95,-83.23 across the x=-288 streaming boundary, then braked, reversed and tested wall contact after reset. Next check starts at -262.9,-87.2 and follows the bend toward the northern fixture limit. No original street approvals changed.

## Expanded district checks

Run `npm --prefix remake run test:district` to rebuild and test the five original starts, the overview, three streaming transitions and the return to walking. The separate crossing test covers the sixth start. The 2026-12-22 build contains 5,570 building records and 12,180 surface road segments including surrounding scenery.

| Key | Road | ID | Start | Prototype evidence |
| --- | --- | --- | --- | --- |
| 1 | Praça Municipal | 474 | -300.95,-83.23 | Driving and return regression passed |
| 2 | Rua do Caires | 20611 | -719.01,342.5 | Northbound through z=288, 192 and 96 to z=90, beyond the end of 20611. Nine active cells throughout |
| 3 | Rua de Santa Margarida | 5971 | 658.84,-381.6 | Clear spawn and southbound camera checked |
| 4 | Rua Comendador Santos da Cunha | 336 | -612.1,602.32 | Clear spawn and eastbound camera checked |
| 5 | Avenida 31 de Janeiro | 6926 | 862.97,234 | Northbound, lighting toggle and clear spawn checked |
| 6 | Avenida João XXI | 5002 | 738.73,140.15 | Eastbound descent, passage under 5416 and return to grade checked |

Reproduce the 1280×720 views with DRIVE set to the key number and `npm run capture -- --at <start> --hud` from remake. Unset DRIVE for the seam view at `--at -718,192 --aerial 84`. These are prototype checks only. The original street approvals are unchanged. Next check starts at 658.84,-381.6 on 5971 and follows the bend south to 653.8,-197 with steering input.
