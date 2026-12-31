# Desktop performance

## Phase 3 streaming and launch

31 December 2026. Standard activity, daylight, 1920 × 1080, full render
scale, uncapped, offline Chromium 160.0.8195.19 on a Ryzen 7 5800X3D
and Radeon RX 6900 XT. Run the [profiling commands](README.md#short-performance-checks)
with three fresh launches, then one warm-up and three measured WebGPU laps.
The fallback check uses one measured lap. Jump latency is separate from
moving frames. Each run uses the normal multi-file distribution.

| WebGPU metric | Before | After |
| --- | ---: | ---: |
| Median fresh launch | 3,545 ms | 2,881 ms |
| First movement on third launch | 3,644 ms | 2,920 ms |
| Worst moving frame over three laps | 78.1 ms | 30.1 ms |
| Cell publication p95 across laps | 27.5–29.8 ms | 8.4–9.2 ms |
| Backing storage after each lap | 336.85 MiB | 312.39 MiB |

All three launches finished within three seconds. On the return to Rua
Dom Diogo de Sousa, the first frame after the transition requested 69 GPU
buffers (4.81 MiB) on each lap. The profiler counts requested buffer
capacity, excluding the driver's internal allocations.

The initial manifest shrank from 40.0 to 16.6 MiB. The map and nearby
skyline load in parallel with cell generation. At the standard spawn, the
browser requested 12 of 72 skyline sectors. The compact elevation grid
saves 53.65 MiB on the main thread. The renderer spends some of that saving
on detached geometry, with an 80 MiB limit on cached mesh arrays and
ground pixels. This limit excludes live geometry and driver overhead.

WebGL 2 fallback launches took 3,426, 3,458 and 3,491 ms with parallel
shader compilation, down from a median of 6,934 ms in the preceding
synchronous build. The measured lap reached 9.2 ms p95 and 12.4 ms p99.
A 230.7 ms flight frame included 224.5 ms in draw. A 170.1 ms underpass
frame included 164.9 ms in draw. This backend missed the 3 second launch,
33 ms worst frame and 100 ms traversal thresholds. Its coverage and
residency checks passed.

A separate 720p vsync run held backing storage between 312.73 and 312.77
MiB over ten measured laps. Two laps peaked at 33.7 and 36.1 ms while
other browser tests were running. One measured lap at each of Braga
Parque, BragaShopping, Minho Center and Nova Arcada covered entry,
eviction, return and exit. These checks preceded the final map path
deferral and WebGL 2 startup change.

## Phase 0 desktop performance

22 December 2026. The owner chose the browser for production. The Phase 0 measurements below used WebGL 2 (`WebGLRenderer`); see [WebGPU migration check](#webgpu-migration-check) at the end for the Three.js `WebGPURenderer` comparison. The largest visible pauses occurred during distant teleports.

## Phase 0 closing run

The offline page was 12.29 MiB. The test included the coarse city backdrop, nine detailed cells, grade separation, café, and the closed inspector with no local overrides. Use `npm --prefix remake run profile -- --sizes=1080 --runs=3 --activity=stress --out=../.cache/remake/phase0-final`. Three fresh browser launches took 1.72, 1.50 and 1.65 seconds to the first playable frame. The final process completed one warm-up and three measured laps on the desktop specified below. Background unit checks and documentation work overlapped some of this run.

| Lap | FPS uncapped | p95 ms | p99 ms | Worst moving frame ms | CPU p95 ms | GPU p95 ms | Cell publish p95 ms | Retained change vs warm-up |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 391.35 | 3.3 | 4.2 | 21.1 | 3.1 | 1.24 | 18.1 | +0.71% |
| 2 | 384.30 | 3.5 | 4.4 | 21.6 | 3.3 | 1.08 | 17.1 | +0.76% |
| 3 | 377.01 | 3.7 | 4.5 | 18.9 | 3.4 | 1.11 | 16.0 | +0.78% |

Every lap completed the sprint, flight, turn, return, drive across a boundary, jump sequence, 132 m underpass drive, café entry and exit. Each processed 59 cells and returned to the starting window with no outstanding requests. No missed draws during movement. The scene buffer estimate stayed at 90.75 MiB. The largest jump took 195 ms. The route met the short desktop checks for startup, frame pacing, traversal, residency and coverage.

Stress permits 48 walkers and 40 vehicles. Median counts were 48 walkers and 18–20 cars across the three laps. Peak vehicle count was 24. A matching 1280 × 720 ground view on Rua Dom Diogo de Sousa at -359.8,-27.1, bearing 82°, pitch −5°, FOV 57° shows substantial additional shopfronts, textures, signage, balconies and decorations in the original. The remake capture had activity off. Workloads differ, so these measurements cannot establish a speedup over the original.

The original Balanced 1080p probes also completed without reported errors. Four seconds per scenario with `--activity=busy` gave p95 frame intervals of 12.6, 16.1 and 8.2 ms on foot, in flight and driving. With `--critical` the five TecMaia views ranged from 2.5 to 3.2 ms p95. Run the root `npm run profile -- --preset=balanced --target --seconds=4` with either flag and a separate output directory. The [original standard run](original-baseline.md) used longer samples.

Open validation work includes integrated graphics, prolonged leak testing, matching both games on equally detailed routes, a densely populated square and the future WebGPU path. The earlier measurements below document the prototype before the final route changes.

## What changed

- Rapidly selecting four driving starts previously sent 36 cells to a single worker. Cancelling requests only discarded the results. The new queue keeps at most two cells in flight and removes superseded work before dispatch. Peak pending work at the worker fell to two.
- The player car held exactly the same position for 43 frames at 1080p and 44 at 1440p when the next window was pending. Those intervals covered 90 and 86 ms despite high FPS. The controller and actors now keep moving while the existing collision window covers the player with an 8 m safety margin. The benchmark checks actual movement at the boundary.
- Teleports are still visible pauses. A destination outside the resident window waits for all nine new cells. The next performance experiment should measure staging collision and the centre tile before the rest of the window.

## Reproduction

Run `npm --prefix remake run profile -- --runs=1 --out=../.cache/remake/verified` for the short verification. The [profiling instructions](README.md#short-performance-checks) cover longer samples and the output files.

Windows 11, Ryzen 7 5800X3D, 32 GiB RAM, Radeon RX 6900 XT, Chromium 160.0.8195.19 through ANGLE D3D11. Offline HTML, headless, device pixel ratio 1, frame limit disabled, daylight, Standard activity, antialiasing and a 2048² shadow map. The original game's Balanced preset is a target reference. These are measurements of a simpler prototype with different content and actor counts.

Each fresh process has a temporary browser profile. Startup runs from navigation to the first submitted frame with nine cells, a clear spawn and walking enabled. File system caches were left intact. Unit tests overlapped part of the first 1080p startup in the final check. The last process runs a warm-up lap followed by the measured laps. Each lap sprints roughly 15 m, flies 167 m, turns and returns 172 m, drives 69 m through a cell boundary, switches driving starts on four consecutive frames and returns to the original spawn.

Frame times use elapsed time between game callbacks, including cell publication between frames. CPU covers the game callback. GPU times use asynchronous WebGL timer queries every eighth movement frame. The profiler measures jump latency separately from the first input until the final destination is drawn and the queue empties. Coverage checks verify draw submissions, clear player positions and cell counts. They do not inspect every pixel.

## Baseline and verification

The initial profiler read canvas size before the renderer resized it. The baseline uses the requested viewport labels. The corrected profiler reads the actual WebGL size on the first playable frame and rejects a mismatch. Only the corrected passes are used for absolute resolution results.

| Requested viewport | Initial four-jump timings in ms | Initial worst moving frame per lap in ms | Queue fix only, burst in ms |
| --- | --- | --- | --- |
| 1080p | 468, 451, 463 | 18.6, 19.3, 19.8 | 171 |
| 1440p | 464, 470, 452 | 15.2, 16.2, 18.1 | 152 |

The initial three measured laps at each size showed a maximum change of 0.37% in retained heap plus backing storage relative to warm-up. The scene buffer estimate stayed at 52.74 MiB. The individual jump into driving at 1080p took 243 ms in the queue-only retest versus 181–198 ms originally. The clear improvement was in avoiding obsolete destinations during bursts.

## Streaming results before the café

One measured lap after warm-up at each size, including five streaming transitions during movement. Both actual drawing buffers were verified. All times are milliseconds. These short samples cannot establish a lasting change in frame rate.

| Buffer | Fresh launches | FPS | p95 | p99 | Worst frame | CPU p95 | GPU p95 | Jump to car / burst / return |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1920 × 1080 | 1695, 1421, 1271 | 665.1 | 2.0 | 2.5 | 14.7 | 1.8 | 1.27 | 144 / 154 / 183 |
| 2560 × 1440 | 1212, 1197, 1180 | 647.5 | 2.3 | 2.6 | 15.2 | 2.1 | 1.02 | 189 / 158 / 180 |

| Buffer | Draw calls p95 | Triangles p95 | Worker bake p95 | Main thread publication p95 | Car progress while loading | Retained memory change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1080p | 538 | 646,284 | 24.4 | 13.0 | 0.96 m over 39 frames | +0.15% |
| 1440p | 539 | 646,286 | 35.0 | 12.7 | 1.37 m over 61 frames | +0.16% |

Median nearby population was 22 walkers and 12 moving-vehicle slots. Both runs processed 44 cells per lap, down from 69. Nine cells stayed resident with no skipped draw during movement, no blocked player position and no requests left on return. No comparable claim applies to teleport loading intervals.

At the return point the main thread retained 20.75 MiB of JS heap and 64.18 MiB of backing storage after forced collection between laps. Worker heap and driver memory were not measured. The scene estimate sums unique geometry arrays and RGBA maps including mipmaps, with hidden pooled actors included. It overlaps backing storage, excludes render targets and cannot be added to JS memory as a total.

## Walk-in café check

The café build added two measured sections after the rapid teleports. It returned to the street outside the café, sprinted 6.4 m through the door, backed out 5 m and reset. The jump back to the street was timed separately. The earlier tables describe the shorter route.

Run `npm --prefix remake run profile -- --sizes=1080 --runs=1 --out=../.cache/remake/with-cafe` to repeat the short check. In one measured daylight lap after warm-up on the same desktop, the 95th percentile frame interval was 2.7 ms entering and 2.6 ms exiting. The longest intervals were 15 ms and 3 ms respectively. Both crossings kept nine cells resident and skipped zero draws. The jump from the distant driving start back to the street took 214 ms. The full route passed the startup, frame pacing, traversal, residency and coverage checks. These results cover one short desktop sample.

The closing run above also includes the underpass, editor and skyline.

## WebGPU migration check

22 December 2026, Phase 1 district (`Standard` activity, daylight, 1920 × 1080, 1 measured lap after warm-up, uncapped frames, same Ryzen 7 5800X3D + Radeon RX 6900 XT desktop, Chromium headless shell 160.0.8195.19; Windows headless shell runs Dawn D3D12 with `--disable-dawn-features=use_dxc` because `dxcompiler.dll` is omitted from the headless shell binary, while installed Chrome 159 and Edge 159 select WebGPU with DXC).

| Renderer / backend | Fresh launches (ms) | FPS | p95 ms | p99 ms | Worst ms | CPU p95 | GPU p95 | Cell publish p95 | Burst ms | Held heap MiB | Backing MiB | Scene MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous `WebGLRenderer` (WebGL 2) | 1404, 1413, 1464 | 465.8 | 2.7 | 3.0 | 21.5 | 2.5 | 1.34 | 19.1 | 159.9 | 18.89 | 78.87 | 77.19 |
| `WebGPURenderer` (WebGPU, base port) | 1216, 1212, 1182 | 380.0 | 3.5 | 3.7 | 25.4 | 3.2 | 1.90 | 22.4 | 201.3 | 23.88 | 80.15 | 77.78 |
| `WebGPURenderer` (WebGL 2 fallback, base) | 1982, 1856, 1836 | 356.4 | 3.8 | 4.2 | 26.8 | 3.5 | 1.33 | 23.1 | 263.4 | 24.56 | 79.57 | 77.19 |
| `WebGPURenderer` (WebGPU + shading/IBL, `--nopost`) | 1305, 1317, 1362 | 336.8 | 4.1 | 4.4 | 24.6 | 3.8 | 2.42 | 19.0 | 233.7 | 24.70 | 81.34 | 77.78 |
| `WebGPURenderer` (WebGPU + GTAO/bloom, default) | 1360, 1374, 1351 | 257.2 | 5.0 | 5.5 | 25.9 | 4.7 | 3.15 | 21.5 | 210.5 | 25.91 | 81.40 | 77.78 |

All runs passed startup, pacing, traversal, residency and coverage checks. Two migration findings were resolved before recording the table above:

- **Residency leak on shared materials** — `WebGPURenderer` retains each rendered `Mesh` in `RenderObjects` until `Object3D.dispose()` fires; disposing only `geometry` leaked 2,314 uniform buffers and ~122 MiB of backing storage per lap. Adding `mesh.dispose()` in `cityMeshes.ts` and `preview.ts` brought per-lap resource growth to zero (`uniformBuffers`: 1,010 → 1,010; `geometries`: 743 → 743; backing storage: 80.15 MiB unchanged).
- **Vehicle windscreen HDR clipping** — The adapted player hatchback inherited `glazingMaterial`'s `MeshPhongMaterial` (`shininess: 185` + ignored GLSL `onBeforeCompile`), whose high linear specular clipped white in `WebGPURenderer`'s FP16 intermediate target. Replacing it with `MeshStandardMaterial` in `hatch.js` restored consistent glass across both backends.

Integrated-GPU performance, multi-lap WebGPU runs at 1440p and non-Chromium browsers remain open validation work.
