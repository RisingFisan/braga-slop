# Braga Open City remake

The game lives in [remake/](remake/README.md). Historical comparisons use the `original-game` branch at `54735f4`. Exploration is the main draw. Make Braga a place where players want to turn down a side street, recognise where they are and find their own way home. Work, travel and relationships can build on that city later. This stylised reconstruction is unsuitable for navigation, cadastral use or survey measurement.

## Platform decision

**22 December 2026 · Phase 0 closed by owner decision.** Build for desktop browsers and preserve offline play. The current build launches directly from one HTML file. Keep this option working while developing city tools. No Godot port is planned. The decision rests on a playable district, short desktop tests and the owner's platform preference. [Measurements and limitations](remake/performance.md) cover the tested hardware. The integrated GPU, long-session behaviour and equal-detail comparisons remain open validation work.

**WebGPU is the primary renderer with automatic WebGL 2 fallback.** Use strict TypeScript, Three.js, standard materials and workers. Renderer setup, canvas ownership, initialization and frame submission stay isolated in [display.ts](remake/src/display.ts) using Three.js [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html). Passing `?backend=webgl` (or running in a browser without WebGPU) falls back to the WebGL 2 backend. City records, overrides, routing and collision stay independent of the graphics API. Avoid adding backend-specific shaders to gameplay.

The sky, directional aerial fog and PMREM environment reflections share one TSL radiance model in [daylight.ts](remake/src/daylight.ts), building walls add subtle world-space plaster variation in [cityMeshes.ts](remake/src/cityMeshes.ts), and the adapted hatchback glazing uses a standard PBR material in [hatch.js](remake/src/hatch.js), leaving no GLSL shaders or `onBeforeCompile` patches in the remake. [display.ts](remake/src/display.ts) enables Khronos `NeutralToneMapping`, `reversedDepthBuffer`, HiDPI scaling (capped at 2×) and a `RenderPipeline` with half-resolution denoised GTAO and HDR bloom (disable with `?post=0`). Retired streamed and preview meshes call `mesh.dispose()` alongside `geometry.dispose()` so `WebGPURenderer` releases `RenderObject` uniform buffers cleanly. Offline launch, loading, shadows, colour, picking, fallback without WebGPU and the 1080p benchmark route were checked on both backends on desktop Chromium ([measurements](remake/performance.md#webgpu-migration-check)). Integrated GPU and non-Chromium browsers remain open validation work.

The existing local High profile on a Radeon RX 6900 XT at 1440p recorded 139.5 FPS in flight with a 28.3 FPS 1% low, 13.47 seconds to game loop start and 1,078 MB of JS heap after boot. This is one historical run, not a hardware baseline. The reported inflate and JSON parse took just 41 ms. Instrument the remaining startup work before investing in a binary format.

### Phase 0 validation plan and original targets

1. Keep the current game runnable. Create an isolated remake workspace with its own build output, storage keys and tests. Record the original revision, local changes and asset hashes for reproducible comparisons. Never overwrite an original save.
2. On the archived branch, record the original using `npm run profile -- --preset=balanced --target --seconds=30 --out=.cache/remake/original`. Repeat with busy activity and the Critical office scenario. Capture matching views at 1280×720 or larger. Record hardware, browser, internal resolution, shadows, actor counts and visible detail.
3. Extract a representative district from existing data. Load a coarse city backdrop and a bounded set of detailed cells. Include a dense historic street, a grade-separated road and an interior as separate fixtures. Use existing assets and temporary controls to get moving quickly.
4. Replay the same camera paths in both builds. Walk through a crowded square, drive across cell boundaries, fly rapidly, turn around, teleport and enter an interior. Test collision separately using a controllable character and car. Check that the prototype renders equivalent detail and updates equivalent actor counts before comparing performance.
5. Run three cold starts and three warm route runs on the current desktop and a named integrated-GPU laptop. Record per-run results, worst stalls, CPU/GPU timings where available, worker queues, resident cells, heap and estimated GPU allocations. Use short loops for development. Reserve prolonged leak checks for later validation. Mark untested hardware explicitly.

Provisional acceptance targets, to be calibrated once the machines are selected

| Test | Target |
| --- | --- |
| Desktop Balanced, 1080p | Average ≥60 FPS, p95 frame ≤20 ms, p99 ≤33 ms |
| Integrated GPU Low, 720p | Average ≥30 FPS, p95 ≤40 ms, p99 ≤60 ms |
| Cold local launch on desktop | Move safely in the spawn area within 5 seconds |
| Streaming | No missing ground, collision gaps or blank frames. No traversal stall over 100 ms after warm-up |
| Residency | After warm-up, repeated loops return to within 10% of the same resident resource budget. Explain any sustained growth |
| Authoring | Edit a façade and a kerb, preview the affected cells and verify collision without rebuilding the city |

When a target fails, isolate costs with actor, shading, streaming and physics toggles. Fix the largest measured issue and rerun on the same hardware and route. The thresholds are ongoing performance checks.

## World storage

The [world pipeline](remake/world/README.md) is in place for Phase 1. The
default offline build opens directly from `remake/dist/index.html` and reads
nearby detail from separate files. Keep the adjacent engine and world files
with it. Use `npm --prefix remake run world:portable` for a self-contained
`remake/dist/portable.html`. The current district still loads its elevation
grid, skyline and overview at startup. The full-snapshot storage test covers
building and road streaming separately from the rendered district.

## Architecture

- **Seamless interiors** — Build every enterable interior at its physical location on the main map. As at the café and bookshop, players can walk straight in from the street and back out without a loading screen, teleport or scene change. Apply this to all future districts and venues adapted from the original.
- **Authoring** — Preserve source IDs, survey dates where known, local corrections and reference provenance separately. Store editable records with stable IDs, explicit units, coordinate conventions and versioned schemas. Keep photos and tokens local.
- **City compiler** — Combine imported data with reviewed overrides. Derive meshes, terrain cuts, collision, lane and pedestrian graphs, entrances, map symbols and levels of detail from shared records. Build only affected cells and neighbours. Check seams and cross-cell links. Start with files and a spatial index. Add a database if editing demands it.
- **Runtime** — Keep a lightweight city graph resident. Prioritise ground and collision before decoration. Load, cancel and evict detail by predicted travel, with bounded uploads and a fallback for fast travel. Use local coordinates for rendering. Keep engine-specific objects out of source data.
- **Simulation** — Fixed ticks, seeded randomness, recorded inputs and interpolated presentation. Simulate nearby actors individually and distant trips by schedule. Preserve identity and avoid duplicate passengers, jobs or payments at transitions.
- **Editor** — Start with picking, source inspection, reference alignment, undo, validation and live reload. Add road profiles, façade kits, prop placement and interior plans as the slice needs them. Keep bespoke models for distinctive landmarks.
- **Persistence** — Version saves independently of world builds. Use stable IDs for places, jobs, vehicles and paints. Test migrations on copies. Decide how to handle removed content before offering import.

## Production sequence

| Milestone | Build | Exit check |
| --- | --- | --- |
| 0. Platform prototype · complete | Benchmarks, small compiler, streaming, basic inspector | Platform decision recorded above |
| 1. City tools · complete | Road profiles, junctions, pavements, Portuguese architectural kit, doors and stairs | A single edit updates visuals, collision, routing and editor preview. Reimport preserves local edits |
| 2. Playable centre · complete | Arco da Porta Nova → Sé → Praça da República → Avenida da Liberdade, a nearby drivable loop, player UI and minimap | Complete a café delivery using walking and driving, enter the venue, park, earn money, save and resume. Free roam works independently |
| 3. City and exploration · active | Refine the centre, improve the map and connect the remaining Braga districts in playable batches | Explore beyond the centre without a job, discover a place and return by a different route. Check the full city in flight and back at street level |
| 4. Living district | Demand, jobs, one bus line, commuters, traffic, character customisation and fast travel | Follow a resident to work. A delayed bus changes arrival time and a closed café changes available jobs. Time skips preserve state |
| 5. Game and release | Restore remaining activities, TecMaia, controls, localisation, accessibility, graphics, audio and offline packaging | Complete feature inventory, save compatibility decision, licences, clean install, offline and long-session tests |

**22 December 2026 · Phase 1 closed by owner decision.** The [acceptance review](remake/phase1-review.md) records the verified city tools. The [original feature inventory](remake/feature-inventory.md) tracks proposed migration decisions and playable tests, including all 22 jobs. Street approvals remain separate.

**23 December 2026 · Phase 2 closed by owner decision.** The [acceptance review](remake/phase2-review.md) records the continuous centre trip, Standard traffic delivery and save checks. Phase 3 is active. Street approvals remain separate.

### Phase 2 · Playable centre

| Milestone | Playable check |
| --- | --- |
| 2.1 Centre route | Walk the centre route, drive the nearby loop, park and continue on foot in one trip. |
| 2.2 UI foundation | Start from the main menu, pause and resume. Use a consistent HUD, notifications and interaction prompts on foot and in a car. |
| 2.3 Navigation | Find Sé on the full-screen map, pin a venue and follow GPS guidance on the minimap. Both maps and delivery prompts use the same current entrance. |
| 2.4 Café delivery | Collect an order, follow the objective, park, enter the café and see the reward reflected in the balance. |
| 2.5 Persistence | Resume progress and preferences from an isolated remake profile. Reload before and after payment and confirm each delivery pays exactly once. |

Establish the visual style in 2.2. From then on, include the player-facing interface in each feature's acceptance check. Keep free roam available independently of jobs.

### Phase 3 · City and exploration

**23 December 2026 · Roadmap change.** Improve the city and the map before expanding the economy or adding jobs. Keep the existing delivery playable. Judge each area first in free roam, with no active objective.

| Proposed milestone | Playable check |
| --- | --- |
| 3.1 Shared clock and café hours · complete | Show the time and café status. Cross opening and closing time through play or a time skip. Pause freezes the clock. Reload restores it. Existing Phase 2 saves still load. |
| 3.2 Explore the centre · next | Walk from Arco da Porta Nova towards Sé and Praça da República with GPS off. Take a side street and find the way back. Use the turns where the route becomes confusing or repetitive to prioritise landmark silhouettes, façades, paving, crossings and sightlines. |
| 3.3 Find places on the map | Match visible streets and landmarks to the minimap and full map. Browse destinations by category, pin a place, take a detour and reach the entrance shown on both maps. |
| 3.4 Connect the districts | Extend outwards along continuous walking and driving routes. Give each area a distinctive place to discover, such as a square, viewpoint or accessible interior. Add its destinations and transport hubs to the map as it opens. |
| 3.5 Explore across Braga | Drive from the centre into another district, park, explore on foot and return by a different route without a job or fast travel. Fly across the city and return to check ground, detail and collision after streaming. |

For each expansion, repeat the street and map checks in both directions. Review street-level captures against references and check routing, seams and performance before extending the next route. Keep street approvals separate.

The [clock test](remake/test/browser/clock-browser.mjs) checks opening, closing, waiting, reloading and Phase 2 saves at the café on Rua Dom Diogo de Sousa. The [night lighting test](remake/test/browser/lighting-browser.mjs) checks rendered fixtures and illuminated surfaces in the café, bookshop and street.

### Phase 4 · Living district

Follow one resident from home to work. A traffic delay should change when they reach work, and the café's opening hours should change which jobs the player can take.

| Proposed milestone | Playable check |
| --- | --- |
| 4.1 Demand and jobs | Offer a delivery when the café is open and needs supplies. Show why an order is unavailable. Test closing during an accepted job and prevent duplicate rewards after a time skip. |
| 4.2 One scheduled bus line | Watch a bus stop on the correct side, open its doors, board passengers and depart. Compare scheduled and actual arrival times. |
| 4.3 Commuters and traffic | Follow a resident on foot, onto the bus and into work. Repeat with a traffic delay. Check that leaving the area, skipping time and reloading preserve the resident's trip. |
| 4.4 Character customisation | Change appearance once avatar equipment is stable. Check the same outfit on foot, in the Ria and after reloading. |
| 4.5 Fast travel | Extend the existing free map shortcut with discovery, elapsed time and any fare. Check that residents, buses and venues advance consistently and that the destination is safe to enter. |

- **Character customisation** starts once avatar equipment is stable. Let players choose facial features, skin tone, hair, clothing and accessories. Verify that appearance survives walking, driving and reloading.
- **Fast travel** closes Phase 4 once scheduled trips are working. Select a discovered destination on the map, show elapsed travel time and any fare, then advance the simulation. Wait for destination ground and collision before placing the player. Test an unloaded destination and block shortcuts during timed or passenger jobs.

### Phase 5 · Game and release

Introduce clothing shops and wardrobes. Finish advanced character options, UI animations, controller navigation, localisation and accessibility, including HUD visibility and scaling.

Keep housing, business ownership and deeper careers as separate expansions until the first district is fun to revisit.

## What survives the rewrite

Reuse verified geographical corrections, original artwork, licensed assets, translations, reference indexes, capture tooling and regression scenarios after checking compatibility. Rebuild runtime systems around the new data contracts. Port a representative example of each unusual asset type before estimating bulk conversion effort. Keep the original available until release acceptance.

For street work follow [STREETS.md](STREETS.md), including the progress report before and after each batch, missing-view requests and explicit user approval. Track remake verification separately from original approvals. Follow [AGENTS.md](AGENTS.md) for lettering, capture and bug regression requirements. See [DEVELOPMENT.md](DEVELOPMENT.md) for the comparison workflow.

## First playable proof · Phase 2

The first demo ends when a player can collect an order, recognise the destination from the street, park nearby, walk inside, get paid and reload the save. Then change that café's entrance in the editor and repeat the job. The player, pedestrians, map and delivery prompt must all find the new door without hand-editing gameplay code.
