# Braga Open City remake

The remake lives in [remake/](remake/README.md) alongside the playable original. The goal is a recognisable, living Braga where people can explore freely or build a life through work, travel and relationships. This stylised reconstruction is unsuitable for navigation, cadastral use or survey measurement.

## Platform decision

**22 December 2026 · Phase 0 closed by owner decision.** Build for desktop browsers and preserve offline play. The current build launches directly from one HTML file. Keep this option working while developing city tools. No Godot port is planned. The decision rests on a playable district, short desktop tests and the owner's platform preference. [Measurements and limitations](remake/performance.md) cover the tested hardware. The integrated GPU, long-session behaviour and equal-detail comparisons remain open validation work.

**WebGPU is the primary renderer with automatic WebGL 2 fallback.** Use strict TypeScript, Three.js, standard materials and workers. Renderer setup, canvas ownership, initialization and frame submission stay isolated in [display.ts](remake/src/display.ts) using Three.js [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html). Passing `?backend=webgl` (or running in a browser without WebGPU) falls back to the WebGL 2 backend. City records, overrides, routing and collision stay independent of the graphics API. Avoid adding backend-specific shaders to gameplay.

The sky, directional aerial fog and PMREM environment reflections share one TSL radiance model in [daylight.ts](remake/src/daylight.ts), building walls add subtle world-space plaster variation in [cityMeshes.ts](remake/src/cityMeshes.ts), and the adapted hatchback glazing uses a standard PBR material in [hatch.js](remake/src/hatch.js), leaving no GLSL shaders or `onBeforeCompile` patches in the remake. [display.ts](remake/src/display.ts) enables Khronos `NeutralToneMapping`, `reversedDepthBuffer`, HiDPI scaling (capped at 2×) and a `RenderPipeline` with half-resolution denoised GTAO and HDR bloom (disable with `?post=0`). Retired streamed and preview meshes call `mesh.dispose()` alongside `geometry.dispose()` so `WebGPURenderer` releases `RenderObject` uniform buffers cleanly. Offline launch, loading, shadows, colour, picking, fallback without WebGPU and the 1080p benchmark route were checked on both backends on desktop Chromium ([measurements](remake/performance.md#webgpu-migration-check)). Integrated GPU and non-Chromium browsers remain open validation work.

The existing local High profile on a Radeon RX 6900 XT at 1440p recorded 139.5 FPS in flight with a 28.3 FPS 1% low, 13.47 seconds to game loop start and 1,078 MB of JS heap after boot. This is one historical run, not a hardware baseline. The reported inflate and JSON parse took just 41 ms. Instrument the remaining startup work before investing in a binary format.

### Phase 0 validation plan and original targets

1. Keep the current game runnable. Create an isolated remake workspace with its own build output, storage keys and tests. Record the original revision, local changes and asset hashes for reproducible comparisons. Never overwrite an original save.
2. Record the original using `npm run profile -- --preset=balanced --target --seconds=30 --out=.cache/remake/original`. Repeat with busy activity and the Critical office scenario. Capture matching views at 1280×720 or larger. Record hardware, browser, internal resolution, shadows, actor counts and visible detail.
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
| 1. City tools · active | Road profiles, junctions, pavements, Portuguese architectural kit, doors and stairs | A single edit updates visuals, collision, routing and editor preview. Reimport preserves local edits |
| 2. Playable centre | Arco da Porta Nova → Sé → Praça da República → Avenida da Liberdade, plus a nearby drivable loop | Complete a café delivery using walking and driving, enter the venue, park, earn money, save and resume. Free roam works independently |
| 3. Living district | One bus line, commuters, opening hours, demand and traffic | Follow a resident to work. A delayed bus changes arrival time and a closed café changes available jobs. Time skips preserve state |
| 4. City expansion | Import remaining Braga districts, landmarks, transport and interiors in connected batches | Each batch passes route, visual, performance and reference checks. Rehearse a full-city flight and return trip |
| 5. Game and release | Restore remaining activities, TecMaia, controls, localisation, accessibility, graphics, audio and offline packaging | Complete feature inventory, save compatibility decision, licences, clean install, offline and long-session tests |

Phase 1 starts with selectable façades and road segments, an editable café doorway, raised kerbs, live collision and lane updates, undo, redo and portable local edits. Next, connect kerbs through junctions, cut pedestrian crossings and driveways, and validate that changed source geometry is reconciled on reimport. Follow with reusable façade bays, entrances, stairs and shared access points for pedestrians and jobs.

Before Phase 2, inventory the original's features and classify each as retained, redesigned, deferred or retired with a reason. Include flight, climbing, swimming where supported, races, trains, garage, character customisation, radio, photography, cheats, touch and controller support. Track each against a playable test. Keep housing, business ownership and deeper careers as separate expansions until the first district is fun to revisit.

## What survives the rewrite

Reuse verified geographical corrections, original artwork, licensed assets, translations, reference indexes, capture tooling and regression scenarios after checking compatibility. Rebuild runtime systems around the new data contracts. Port a representative example of each unusual asset type before estimating bulk conversion effort. Keep the original available until release acceptance.

For street work follow [STREETS.md](STREETS.md), including the progress report before and after each batch, missing-view requests and explicit user approval. Track remake verification separately from original approvals. Follow [AGENTS.md](AGENTS.md) for lettering, capture and bug regression requirements. Use [DEVELOPMENT.md](DEVELOPMENT.md) and [GRAPHICS.md](GRAPHICS.md) for the original comparison workflow.

## First playable proof

The first demo ends when a player can collect an order, recognise the destination from the street, park nearby, walk inside, get paid and reload the save. Then change that café's entrance in the editor and repeat the job. The player, pedestrians, map and delivery prompt must all find the new door without hand-editing gameplay code.
