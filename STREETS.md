# Braga street reconstruction plan

Make every street recognisable from pavement level and from a vehicle, down to
individual façades, entrances and street furniture. Keep the game's stylised
identity. This reconstruction is unsuitable for navigation, cadastral use or
survey measurement.

## Resume here

1. Read [AGENTS.md](AGENTS.md). Run the first command below and read the
   matching records in [progress.json](streets/progress.json). Check the worktree
   for ongoing edits. Follow the user's current priority or resume the next action.
2. Pick a continuous stretch small enough to verify this session. Identify
   every road ID involved, including side streets and connectors. For a long
   road, record the exact endpoints of the finished portion and the next
   starting point. Leave the whole record open until both ends are checked.
3. Before stopping, update the records, including unfinished work. Replace
   `next` with one concrete action, road IDs and a starting point. Run the
   report again. Report changed IDs, checks run, gaps and blockers to the user.

```sh
node tools/street-progress.mjs
node tools/street-progress.mjs 2846
node tools/street-progress.mjs "Sol Nascente"
node tools/street-progress.mjs --unnamed
node tools/street-progress.mjs --tecmaia
node tools/street-progress.mjs --all
```

The packed roads in [the snapshot](assets/city.json.gz) define the backlog.
One row means one packed road, which may contain many bends or junctions.
Include paths, alleys, private and service roads, rural tracks, estates and
dead ends. Preserve real access restrictions. Search names can span multiple
records. The report lists start coordinates in game metres. Use the full
polyline to inspect coverage. Count a road once, even at shared junctions.

TecMaia has a [separate campus checklist](streets/tecmaia.md) under
`tecmaia.records`. Its lane IDs and endpoints use the park frame, with the
pine at local (0, 0). Use `--inventory --tecmaia` after a layout change.
Check both tracks and apply the same approval rules as for Braga.

## Rollout

| Stage | Work | Exit check |
| --- | --- | --- |
| 1. Establish a benchmark | Audit Rua do Sol Nascente, ID 2846. Compare both sides and its junctions with the cached house index and panoramas. Take baseline captures before changing anything. | One complete audit with dated sources, gaps, test route, before/after views where changed and a repeatable estimate of time per road. |
| 2. Test the method | Recheck [Rua Nova de Santa Cruz](SANTACRUZ.md), then sample an old-town lane, a multi-lane junction, an industrial road and an unnamed rural road. | Record which details can be shared, which require local artwork and where sources fail. Measure frame time, memory and offline build size on comparable runs. |
| 3. Improve shared features | Prioritise repeated issues from the audits. Use map tags and reusable geometry for common features. Preserve existing custom streets and add local overrides for distinctive details. | Regression tests and comparison captures across the sample set. A shared improvement alone never closes unaudited roads. |
| 4. Cover the map | Work in connected neighbourhoods, finishing side streets with the main corridor. Expand outwards from reviewed roads. Use the full inventory to catch isolated roads and map edges. | Every ID assessed on both tracks. Record unresolved evidence or implementation gaps explicitly. |
| 5. Close gaps and maintain | Revisit blocked roads, check boundaries between batches and rerun city-wide checks. Reopen affected records when better imagery, map updates or shared changes invalidate evidence. | Both tracks done for every current ID. Report inferred details and remaining uncertainty separately. |

These stages guide sequencing. The live queue is in the ledger. Existing
hand-authored work starts unassessed until checked against this standard.

## Working through a stretch

- **Evidence.** Use [the reference workflow](DEVELOPMENT.md#reference-imagery-and-local-cache)
  along the whole stretch. Prefer the latest reliable view of each feature.
  Record provider, frame ID, capture date, bearing and covered extent. Resolve
  conflicting dates explicitly. Mark details verified, inferred from nearby
  examples, or unknown. Never invent lettering. Keep photos and tokens local.
- **Visual audit.** Check grades, retaining walls, widths, junctions, road
  surfaces, lanes, paint, cycle facilities, crossings, paving, kerbs, ramps
  and parking. Walk both sides for building footprints, heights, roofs,
  windows, doors, balconies, shops, signs, advertising, walls, gates,
  driveways, gardens, trees, lighting, bins, benches, poles and signals.
- **Behaviour audit.** Walk and drive permitted routes in both applicable
  directions. Check collisions, entrances, level changes, lane directions,
  turns, restrictions, traffic, pedestrian crossings, parking and bus
  routes/stops. Check signal timing where evidenced. Record inapplicable
  items and why. Track unsupported behaviour as an open issue.
- **Implementation.** Follow [the source layout](DEVELOPMENT.md#where-a-change-belongs).
  Share physical layouts between rendering and simulation. Keep offline play
  and lower presets usable. Stream detail by distance and keep optional HD
  assets optional. Compare the same camera, preset and route before and after.
- **Review.** Build changed game sources with `npm run build`. Add regression
  tests or invariants for every bug fix. Run focused tests and check adjacent
  roads. For map additions inspect captures at 1280×720 or larger from both
  directions, with aerial or orbit views for layout. Record camera commands,
  findings and test results. Run `npm run ci` at batch completion and check
  offline play and performance on low and high presets for shared changes.

Example starting view for the pilot, facing along the first road edge

```sh
npm run capture -- --at -1475.6,2717.8 --heading 49 --size 1280x720 --out .cache/capture/2846-start.png
```

## Missing images and user review

1. If the cache and available imagery sources lack a usable reference, ask
   the user for photos or screenshots. Specify the street, stretch, side,
   viewing direction and feature needed. Record the request and any reply in
   `notes` so later sessions can follow up. Continue independent work. If the
   gap prevents assessment, mark the affected track `blocked`. If the user
   cannot supply the view, document any permitted inference and its limits.
2. Once every ID is ready, show the user the street boundaries, representative
   game captures, comparison findings, test results and all remaining
   uncertainties, including missing images. Ask whether they approve marking
   **that street** done or want changes. Give each street its own decision.
3. Keep both tracks in `review` while awaiting the vote. Silence, supplying
   images and permission to continue work do not count as approval. If the
   user requests changes, record them, reopen the relevant work and present
   the revised street again.
4. Only after explicit approval, record the same `userApproval` object on
   every covered ID and mark both tracks `done` together. Use the actual
   decision date and a faithful summary of the user's decision, for example
   `{"approved":true,"date":"YYYY-MM-DD","decision":"User approved [street and covered IDs] after review."}`.
   Never populate this field in advance. If the street reopens, remove the
   approval from all its IDs, return unaffected checks to `review` and obtain
   a fresh vote after rechecking the changes.

## Definition of done

**A street is done only when the user explicitly approves it and every
constituent ID passes both tracks.** List those IDs and their boundaries in
the audit. Check the full route on the map, including unnamed connecting
sections. A name search alone can miss them. The report's `Both done` count
measures individual road records. It does not certify whole streets.

Use this checklist for each ID before setting a track to `done`. Record
the results in that track's evidence. Explain any inapplicable item.

- [ ] **Coverage.** Check the entire length, both sides, both ends and all
  junctions, including transitions onto neighbouring roads.
- [ ] **Visual.** Complete every applicable visual audit item above, including
  façades, fences, vegetation and street furniture. Compare in-game captures
  at 1280×720 or larger from both directions against dated references along
  the route. Record camera commands, differences and how they were resolved.
- [ ] **Behaviour.** Complete every applicable behaviour audit item above.
  Successfully traverse every permitted direction on foot and by vehicle
  where allowed. Verify pedestrian paths, crossings, accessible entrances,
  collisions, traffic restrictions, parking, signals and public transport.
- [ ] **Quality for each track.** Resolve all known defects on that track,
  add a regression test or invariant for each fix, and record passing checks
  and confirmation that adjacent roads have no new regressions.
- [ ] **Evidence for each track.** Document sources, dates, results and
  uncertainties. Inferred details are acceptable only if labelled and the
  track can still be assessed. If missing evidence prevents assessment,
  mark the track `blocked`. Never infer lettering.

Keep unfinished work `active` and pending checks in `review`. Reopen the
affected track if new imagery, map changes or regressions invalidate its
evidence. The street then remains open until all affected IDs pass again.

## Ledger rules

Copy the ID and fingerprint from the report when adding a record. Omitted
IDs are unassessed. Track `visual` and `behaviour` independently until sign-off.

| State | Meaning |
| --- | --- |
| queued | Selected for a future pass |
| active | Underway, with exact remaining work in notes |
| blocked | State the obstacle and what would unblock it, then pick another road |
| review | Awaiting comparison, testing or the user's explicit approval |
| done | Both tracks passed, evidence recorded and street approved by the user |

Use `notes` for the latest dated handoff, boundaries, uncertainties and
remaining work. Add `visualEvidence` and `behaviourEvidence` as strings with
results or paths to durable audit notes under `streets/`. A shared batch note
can cover several IDs if it identifies the evidence for each. Include enough
detail to repeat checks with an empty cache. Label inferred details even
after review. Block any track where missing evidence prevents assessment.

Road indices can change after a repack. On a fingerprint failure, compare the
old and new geometries, names and junctions using the previous snapshot and
the current inventory (`node tools/street-progress.mjs --inventory` bypasses
ledger validation and shows unchecked roads). Remap records, split or merge notes as needed, and
reopen changed stretches. Never silently transfer completion by index.
