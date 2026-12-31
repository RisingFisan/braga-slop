# Braga Open City

Explore Braga on foot, by bike or in the Ria. The city streams from local files, including its walk-in interiors. The game uses WebGPU with automatic WebGL 2 fallback.

## Play offline

From the repository root with Node.js 22 or newer, run

```sh
npm ci
npm run build
```

Open `remake/dist/index.html` directly. Keep the adjacent engine and world files with it. For a single portable HTML file run `npm --prefix remake run world:portable`.

The [game guide](remake/README.md) covers controls, saves, the editor, captures and profiling. Build and play paths stay the same so existing remake saves remain accessible in the same browser profile.

## Development

- `npm test` runs the unit tests. `npm run check` also builds the offline game.
- `npm run verify` includes all offline browser scenarios. Install Chrome, Edge or Chromium, or set `BROWSER_PATH`.
- [Project plan](REMAKE.md) · [World data](remake/world/README.md) · [Street reconstruction](STREETS.md) · [Development](DEVELOPMENT.md) · [Credits](THIRD_PARTY_NOTICES.md)

The sole game workspace is [remake/](remake/). The previous game is archived on `original-game` at `54735f4`. Read a historical file with `git show 54735f4:src/main.js`. The two games use separate save keys.

This stylised city includes inferred and fictional geometry. It is unsuitable for navigation, cadastral use or survey measurement.
