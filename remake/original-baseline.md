# Performance probe

Generated 2026-12-21T23:27:33.401Z · balanced · ANGLE (AMD, AMD Radeon RX 6900 XT (0x000073AF) Direct3D11 vs_5_0 ps_5_0, D3D11) · 1920x1080 @ dpr 1  · street activity standard

## Startup

- index.html: 93.29 MiB · JS heap after boot: 953.7 MB
- ambient pool: standard · 48 pedestrians/48 visible · 40 vehicles/43 visible
- game loop start: 13374.6 ms · first rAF request: 1022.9 ms · world settled: 14283.6 ms
- base64 decode: 1.27 MiB in 0.5 ms, 6.67 MiB in 2.7 ms, 12.05 MiB in 4.3 ms, 0.58 MiB in 0.2 ms, 7.11 MiB in 2.8 ms, 3.33 MiB in 1.3 ms
- inflate + JSON parse: 17.8 MiB in 43.5 ms
- long tasks: 417 ms @626, 1151 ms @1049, 1861 ms @2239, 63 ms @4127, 2917 ms @4219, 1006 ms @7137, 61 ms @8144, 102 ms @8225

## Scenarios

| Scenario | mode | moved | speed | fps | 1% low | frame p50 | frame p95 | CPU p50 | CPU p95 | calls p50/p95 | triangles p95 | heap end |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| foot | foot | 210.6 m | — | 254.5 | 58.5 | 3.5 | 6.7 | 3.3 | 6.4 | 240/266 | 1980264 | 953.7 MB |
| fly | fly | 2508.6 m | — | 221.7 | 52.7 | 3.4 | 9.4 | 3.2 | 8.9 | 278/312 | 1939976 | 953.7 MB |
| drive | drive | 257.3 m | 0.4 m/s | 295 | 100.7 | 3.2 | 5 | 2.9 | 4.7 | 214/230 | 1559769 | 1220.7 MB |

Target of 60 FPS at 1920×1080 on index.html

foot GPU p50/p95 in ms — 1.97/3.61

fly GPU p50/p95 in ms — 1.85/5.83

drive GPU p50/p95 in ms — 1.58/3.13

Errors: none
