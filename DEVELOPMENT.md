# Development

Use `npm ci` at the repository root. The [game guide](remake/README.md) covers the single npm workspace, build, browser tests and profiling. Run `npm run capture -- --preset cafe` after building to verify the offline launch.

## Original comparisons

The local `original-game` branch preserves the pre-remake game at `54735f4`. Inspect source files with `git show 54735f4:src/world/world.js`. For a playable comparison, extract that revision to a separate directory and follow its README. Keep original saves separate.

The snapshot adapter loads the packed map and elevation from `assets/`. Shared parsing, geometry and actor code lives in `remake/shared/`. Runtime code imports it through `remake/adapters/`.

## Reference imagery and local cache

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
| `.cache/remake/` | Default output for `remake/tools/capture.mjs` screenshots. |

Avoid listing `.cache/` as a whole; it holds thousands of historical scratch
files. Use the table above and the committed helpers in `tools/`.
