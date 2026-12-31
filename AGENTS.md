# Braga Open City remake

Work in `remake/`. The original game is archived on `original-game` at `54735f4`.
Read original source with `git show 54735f4:src/main.js` or the relevant path.
Keep the snapshot in `assets/` read-only, reuse `remake/shared/` through
adapters and preserve existing saves.
Keep the remake playable offline by opening `remake/dist/index.html` directly.

- **Scope and architecture** — Read [REMAKE.md](REMAKE.md) before changing
  the platform, data model or phase plan. Phase 3 prioritises city exploration and the map.
  New jobs and economic systems follow in Phase 4.
  Preserve offline play, WebGPU and the WebGL 2 fallback.
  Keep backend setup in `remake/src/display.ts`.
- **City edits** — Read the [world guide](remake/world/README.md). Keep
  locations in `remake/world/manifest.json` and reviewed edits in
  `remake/world/authored/city.json`. See `remake/src/authoring.ts` and `preview.ts`.
  Keep versioned overrides separate from imported records. Use stable source
  identities for edits and snapshot rows for in-build deduplication. Check
  that visuals, collision and routing agree after undo, eviction and reload.
- **Streaming** — Follow `remake/world-compiler.mjs` → `src/cellLoader.ts` → `src/worker.ts` → `src/viewer.ts`
  inside the remake. Publish ground and collision together. Check both sides
  of seams and dispose of retired GPU resources in `src/cityMeshes.ts`.
  Keep controls in `src/input.ts` and walking and flight in `src/movement.ts`.

This is a development pre-release version. There are no users. Breaking things is okay, if necessary.

## Verify from the repository root

Run `npm --prefix remake test` and `npm --prefix remake run visual`.
For the full suite, `npm --prefix remake run verify` runs both checks and
all offline browser suites with one build.
See [remake/README.md](remake/README.md) for setup, browser tests, controls and
short performance checks. Test affected consumers when changing shared code. Every bug fix needs a regression test or invariant covering all
affected components.

For every map addition inspect an in-game capture at 1280 × 720 or larger.
Use `npm --prefix remake run capture -- --preset <name>` or `--at <x,z>`
after rebuilding. Use `--list` to see the presets.
Include an aerial view or several headings when needed. Keep captures in
`.cache/remake/`. Explain locations to the owner using street names and
landmarks. Keep coordinates in technical records.

## Street reconstruction

For street audits, read [STREETS.md](STREETS.md) and run
`node tools/street-progress.mjs` before choosing work. Update affected records
and the next action, then rerun the report. Keep remake checks separate from
original approvals. Ask for missing views needed for an audit. Follow the
reopening rules and leave completed streets in `review` until the owner
explicitly approves them.

Label fictional and inferred geometry. This stylised city is unsuitable for
navigation, cadastral use or survey measurement. Add in-world lettering only
where real references show it. Zoom in to verify wording, placement, style
and scale. Omit unclear text.

For imagery use the root `npm run refs` helper and the
[reference guide](DEVELOPMENT.md#reference-imagery-and-local-cache).
Keep photos and owner-supplied Google imagery in ignored `.cache/` for study
only. Never commit or ship them. Read `.cache/mapillary/token` only inside
commands. Never print, transcribe or commit it. Request a read-only token
through a secure channel if a required lookup lacks one.
