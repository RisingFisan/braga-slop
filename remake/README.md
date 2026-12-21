# Phase 0 — streaming prototype

The original game stays on main at 54735f410e5ede8923f9e7ff2047d2375418a033. Its Git tree pins the original HTML, city and elevation inputs. See [the plan](../REMAKE.md) for the platform decision criteria.

Run from the repository root with Node 22 or newer.

```sh
npm --prefix remake ci
npm --prefix remake test
npm --prefix remake run fixture
npm run profile -- --preset=balanced --target --seconds=30 --out=.cache/remake/original
```

The fixture command extracts 21 cells of historic centre footprint data to the ignored local cache. It traverses five positions and returns to the start, checking that the same buildings return. Cells overlap at shared buildings. Deduplicate by snapshot row before drawing. The compiler runs separately from the runtime and reads the full snapshot.

This is a headless streaming experiment. Call move on cell changes, await a successful handover before moving onto newly loaded ground, and keep the old view on failure. Nine published cells can coexist with an incoming window. There is no GPU memory budget yet.

Next, load the same files in a browser worker and measure decode and upload times during a camera replay. Add terrain, roads, collision and comparable scene detail before comparing engines.

[Original Balanced baseline](original-baseline.md) records one 30-second run per scenario. Git maintenance overlapped part of the run. Driving ended at 0.4 m/s, so repeat with a sustained driving replay before using this as a stress comparison.
