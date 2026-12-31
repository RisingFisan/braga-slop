# Street port playbook · remake

How a detailed street from the original game is adapted into the remake.
Created 2026-12-30 for the Phase 3 batch: Avenida da Liberdade, Rua Dom Diogo
de Sousa, Rua do Sol Nascente, Rua Nova de Santa Cruz. Follow [STREETS.md](../STREETS.md)
for audits and approvals, [AGENTS.md](../AGENTS.md) and [remake/AGENTS.md](AGENTS.md)
for source checks, and [world/README.md](world/README.md) for data formats.

The remake inherits road geometry, building footprints and terrain from the
shared snapshot (`assets/city.json.gz`) through the world pipeline. A street
port therefore adds **detail**, not new layout: façades, paving, kerbs,
furniture and distinctive buildings, each backed by dated reference evidence.
Original implementation code stays out of the remake; the original modules
(`src/streets/`) are the reference for *what detail exists*, and photos are
the reference for *how it looks*.

## Two phases

**Phase A · audit and proposal (can run in parallel, one agent per street).**
The agent audits a continuous stretch against reference imagery, checks both
games' source records, and writes an edit proposal plus audit notes. Phase A
never touches shared files, so several streets can proceed at once.

**Phase B · integration and verification (sequential, one street at a time).**
The integrator reviews the proposal, promotes it with `world:review`, rebuilds
(`world:build`), takes after-captures at 1280×720 or larger from both
directions, runs `npm --prefix remake test` and `npm --prefix remake run visual`,
updates `streets/progress.json`, reruns `node tools/street-progress.mjs`, and
presents the street to the owner. Only the owner approves a street; records
stay in `review` until then.

## Phase A rules (sub-agent)

1. **Read first:** root `AGENTS.md`, `remake/AGENTS.md`, `STREETS.md`,
   `remake/world/README.md`, this playbook, and the street-specific documents
   named in the task. Run `node tools/street-progress.mjs <id or name>` before
   choosing the stretch.
2. **Graph first:** `graphify-out/graph.json` exists. Use `graphify def`,
   `graphify callers`, `graphify query` etc. before the first grep or
   source-file read for codebase questions. Pass this rule to any delegate.
3. **Source checks:** open the files that define the original feature
   (`src/streets/…`) and the remake counterparts (import cache, manifest,
   authored edits, adapters). Record the paths, symbols and record IDs
   checked. Compare feature counts, orientation, endpoints and neighbours in
   the same frame. Keep original implementation code out of the remake.
4. **Stretch scope:** pick a continuous stretch small enough to verify in one
   session. Identify every road ID involved, including side streets and
   connectors. Record exact endpoints of the finished portion and the next
   starting point.
5. **Evidence:** record provider, frame ID, capture date, bearing and covered
   extent for every reference. Label each detail **verified**, **inferred**
   (from nearby examples) or **unknown**. Never invent lettering. Keep photos
   and tokens in ignored `.cache/`; read `.cache/mapillary/token` only inside
   commands, never print it.
6. **Missing views:** if a needed reference is unavailable, record an explicit
   request (street, stretch, side, viewing direction, feature) in the notes,
   mark the affected track `blocked` if the gap prevents assessment, and
   continue independent work.
7. **File ownership — strict.** Create only new files:
   - audit notes: `streets/remake-<street>-2026-12-30.md`
   - proposal: `.cache/remake/proposals/<street>.json`
   - before-captures: `.cache/remake/<street>-*.png` (1280×720 or larger)

   Do **not** modify any existing file — above all
   `remake/world/authored/city.json`, `remake/world/manifest.json`,
   `streets/progress.json`, `remake/src/` and `src/`. The checkout has
   uncommitted owner work in progress; preserve it. Do not run `npm run build`,
   `test`, `visual`, `world:*` or any command that writes shared `dist/` or
   source files. Do not stage or commit anything. Allowed commands include
   `node tools/street-progress.mjs`, the root `npm run refs` imagery helper,
   and `node tools/capture.mjs` from `remake/` (writes PNGs only; use unique
   `<street>-` prefixed output names).
8. **Proposal format:** mirror the envelope of
   `remake/world/authored/city.json` — `{"version":1,"units":"metres","edits":{…}}`.
   Accepted edit kinds (validate against `remake/src/authoring.ts`):
   - `building/<id>` → `{"kind":"facade","tint":…,"finish":…,"balconies":…}`
     (plus optional `storeys`, `height`, `door`)
   - `road/<way,kind,x,z,u,v>` → `{"kind":"pavement","pavement":…}` or
     `{"kind":"kerb","side":1|-1,"inset":…,"openings":[…],"pavement":…}`
   - `prop/<uuid>` → `{"kind":"prop","model":…,"x":…,"z":…,"heading":…}`
     (model must be one of the accepted names in `authoring.ts`)

   Every key must resolve to a real snapshot feature. Verify each
   building/road ID against the snapshot records or the import cache
   (`.cache/remake/import/`) and record how it was verified. Use stable
   source identities; snapshot rows only deduplicate within one import.
9. **Deliverables (final message):** paths of notes, proposal and captures;
   a per-edit summary with evidence status; the list of missing-view
   requests; drafted ledger record text per road ID (state + notes) for the
   integrator to paste — leave every track `active` or `review`, never
   `done` (approval belongs to the owner); and what remains for Phase B.

## Phase B rules (integrator)

1. Review the proposal against the notes: every edit needs evidence, every
   key needs a verified source identity. Reject or rework unsupported edits.
2. Promote with `npm --prefix remake run world:review -- "<absolute proposal
   path>"`, then inspect `git diff -- remake/world/authored/city.json`.
   Reconcile stale keys with `npm --prefix remake run world:reconcile` first
   if the snapshot moved.
3. Rebuild with `npm --prefix remake run world:build`, then take after-captures
   at 1280×720 or larger from both directions (plus aerial when layout
   changed) with `npm --prefix remake run capture -- --preset <name>` or
   `--at <x,z>`. Keep captures in `.cache/remake/`.
4. Run `npm --prefix remake test` and `npm --prefix remake run visual`. Every
   bug fix needs a regression test or invariant covering affected components.
5. Update `streets/progress.json` records (copy ID and fingerprint from the
   report), replace `next` with one concrete action, and rerun
   `node tools/street-progress.mjs`. Report changed IDs, checks run, gaps and
   blockers.
6. Present the street to the owner with boundaries, captures, findings, test
   results and remaining uncertainties. Each street gets its own approval
   decision; only then record `userApproval` and mark both tracks `done`.
