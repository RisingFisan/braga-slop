# Rua do Sol Nascente (road ID 2846) — remake Phase A audit

Date: 2026-12-30. Phase A of the street-port playbook (`remake/street-port-playbook.md`),
STREETS.md Rollout stage 1 pilot (benchmark audit method). No existing file was
modified; only new files were created (this note, the proposal, the captures).

## Scope and identity

- Road: **Rua do Sol Nascente**, snapshot road ID **2846**, fingerprint
  `82a1e2fc946f3e0f` (from `node tools/street-progress.mjs 2846`; ledger state
  was queued/queued).
- Snapshot record `assets/city.json.gz` → `city.roads[2846]` =
  `[kind 3, width 57dm (5.7 m), style 1, flags 0, name "Rua do Sol Nascente", points]`.
- Polyline (snapshot frame, game metres, 10 vertices, 262.1 m), SW→NE:
  (-1475.6,2717.8) (-1465.7,2709.1) (-1448.8,2690.8) (-1402.6,2649.7)
  (-1355.3,2605.2) (-1317.3,2572.4) (-1315,2566.3) (-1315.9,2560.9)
  (-1325.8,2536.2) (-1328.9,2528.4).
- The street is fully inside the remake district bounds
  (x ∈ [-4896,4896], z ∈ [-5376,7104], `remake/world/manifest.json` →
  `district`, cellSize 96) and streams correctly (see captures).

### Junctions and adjoining road IDs (all included in coverage)

Junction points are shared vertices with road 2846 (segment-segment distance 0):

| along (m) | at (x,z) | adjoining road ID | name | kind |
| --- | --- | --- | --- | --- |
| 0 | -1475.6,2717.8 | 3108 | Travessa da Corredoura | 3 |
| 0 | -1475.6,2717.8 | 12417, 12934 | Rua da Corredoura | 3 |
| 38.3 | -1448.8,2690.8 | 2844 | Rua Planalto de Quintela | 3 |
| 98.7 | -1402.6,2649.7 | 12327 | Rua Planalto de Quintela | 3 |
| 165.0 | -1355.3,2605.2 | 12326 | Travessa Sol Nascente | 3 |
| 253.6 | -1325.8,2536.2 | 15670 | (unnamed, kind 8 footpath) | 8 |
| 262.1 | -1328.9,2528.4 | 5914, 12414 | Rua Planalto de Quintela | 3 |

Unnamed kind-8 roads 13654, 15663, 15667–15669, 15671, 15674, 15675, 15677
run within 12 m of the centreline (garden footpaths); they are listed for
coverage but were not individually audited.

## Source checks (paths, symbols, record IDs verified)

Original game (reference for *what detail exists*):
- `src/world/sites/solnascentePlots.js` — `metres`/`bearing` frame (origin
  -1475.6,2717.8 = road start), `models` (24 OSM building IDs with style,
  paint colour, gate), `infill` (2 unmapped footprints), `walls`, `pools`,
  `sheds`, `entrances`, `solNascenteBounds()`.
- `src/streets/solnascente/solnascente.js` — `setupSolNascente()`: per-plot
  `homeExterior` models, `solMarkings` lane markings on Rua do Sol Nascente and
  Travessa Sol Nascente, 4 garden sites.
- `src/streets/solnascente/solnascenteStreet.js` — `solMarkings` (granite
  carriageway, soldier course along water channel), `approach()` (yield, traffic
  mirror, 2 zebra signs, `utilityPoles()` with 4 masts and wires), `driveway()`.
- `src/streets/solnascente/solnascenteHouses.js`, `solnascenteGardens.js`,
  `solnascenteCourts.js`, `solnascenteDetails.js` — custom house/garden/pool
  geometry (original implementation; NOT ported — kept out of the remake).
- `src/world/world.js` — record formats: roads `[kind,width(dm),style,flags,nameIdx,points(dm)]`,
  buildings `[id,type,floors,h,rings]`; point kind 2 = lamp posts
  (`src/world/objects.js:145`).

Remake counterparts (data model):
- `remake/src/authoring.ts` — `decode()` validation, `models` =
  [bench, bin, bollard, tree, lamp, classicLamp], `pavementWidths` =
  [1,1.2,1.5,1.8,2,2.5,3], `fitsPavement()` (kind 2–4 and width−2·pavement ≥ 3.8),
  key formats `building/<id>`, `road/<way,kind,x,z,u,v>`, `prop/<uuid>`.
- `remake/src/architecture.ts` — accepted `finishes`, `balconies`
  (Individual/Shared/None), `roofs` (Red tile/Weathered tile/Flat terrace),
  `tiles`.
- `remake/world-compiler.mjs` — `incompatibility()`: facade edits need a
  non-landmark owner with a ring; `door`/`offset`/`steps`/`frontage`/
  `secondFront` require a walk-in venue (none of these buildings is a venue);
  road edits need `canEdge` (segment ≥ 4 m, width ≥ 3.8 m).
- `remake/import-city.mjs` + `remake/finishes.mjs` — road surface finish:
  snapshot `city.streets[2846] = [0,0,15,2,66,0,...]` → surface 15 →
  `Finish.calcada` (9) = granite setts.
- Import cache `.cache/remake/import/af88c26c…/index.json` + cell files
  `-16..-14, 25..29.json` — all 24 house-index building IDs resolve as
  `building/<osm id>` with an exterior ring, none ambiguous, none landmark.
  Road 2846 maps to 9 directed segments (keys `road/0,3,x,z,u,v`, listed below).

Road 2846 segment keys (for Phase B reference; no road edits proposed):
`road/0,3,-1475.6,2717.8,-1465.7,2709.1`, `road/0,3,-1465.7,2709.1,-1448.8,2690.8`,
`road/0,3,-1448.8,2690.8,-1402.6,2649.7`, `road/0,3,-1402.6,2649.7,-1355.3,2605.2`,
`road/0,3,-1355.3,2605.2,-1317.3,2572.4`, `road/0,3,-1317.3,2572.4,-1315,2566.3`,
`road/0,3,-1315,2566.3,-1315.9,2560.9`, `road/0,3,-1315.9,2560.9,-1325.8,2536.2`,
`road/0,3,-1325.8,2536.2,-1328.9,2528.4`.

## Evidence register

Cached reference set (all in ignored `.cache/`, study only, none ships):
- **House index** `.cache/av-refs/houses/` — one KartaView crop per house
  (`<osm id>.jpg`), whole frames with footprint boxed (`frames/`), and
  rectilinear Mapillary 2025 views (`mapillary/`); `manifest.json` gives frame,
  page, crop box and confidence per house; `README.md` documents sources.
- **Panoramas** `.cache/av-refs/solnascente/` — KartaView full frames with
  `manifest.json` (photoID, sequence, capture date, lat/lng, heading, distance
  to centreline) plus Mapillary flat frames; owner-supplied Google imagery in
  `user/` (house 33, study only).

Key frames used (provider · frame · date · bearing · extent):
- KartaView seq 3651441 · kv3651441_003.jpg · 2021-06-09 · heading 103° ·
  street start looking ESE along the road: NW white garden wall, 3 young trees
  in grass verge, green clothing container, black bin; SE yellow house with
  white balcony railing, white ornate iron fence, stone pillars, white gates;
  asphalt carriageway with centre line; utility poles and wires; street lamp.
- KartaView seq 3651449 · kv3651449_016.jpg · 2021-06-09 · heading ~200° ·
  mid-street: asphalt carriageway with painted white centre line, white/cream
  houses both sides with dark shutters, black metal fence over white wall,
  cobra-head lamp on utility pole, parked cars.
- KartaView seq 3651473 · kv3651473_018.jpg · 2021-06-10 · heading 278° ·
  SW start area: NW side grey concrete-block industrial buildings and white
  single-storey houses behind blue-striped metal fence, grass verge, guardrail.
- KartaView seq 9345129 · kv9345129_079/080.jpg · 2024-08-24 · headings ~101–104° ·
  SW junction area: asphalt with worn zebra crossing, blue zebra signs, NW white
  wall + trees + green container + black bin; SE ochre wall with white iron
  fence/gate, granite pillars, house number plaque "21A" (lettering NOT
  reproduced), parked cars.
- KartaView seq 9315849 · kv9315849_108/109.jpg · 2024-08-14 · headings ~106° ·
  SW start: zebra crossing, NW wall/trees/container/bin, SE yellow house with
  balcony, white fence, blue zebra sign.
- Mapillary seq 9hyt05qm8u9gqukdy8m0xf · mly*.jpg · 2019-12-21 and
  oee8p1bbt7tc44l2ehz4uq · 2020-01-05 · various bearings · earlier flat frames
  (context only).
- Mapillary panorama pass 2025-09-29 · `houses/mapillary/<osm id>.jpg` ·
  rectilinear extractions centred on each footprint at ~23 m — too blurry for
  colour verification; used only as presence/position confirmation.
- Owner-supplied (Google, study only) `.cache/av-refs/solnascente/user/` ·
  house33-street-2024.png · 2024 · street view of rebuilt house 33: cream
  render with large red-brown brick panel, dark red door, glass balcony
  railings, cream garden walls, grey metal gates. Authority for house 33 per
  the house-index README (2021 KartaView predates the rebuild).

## Visual audit findings (both sides, junctions)

Verified from the frames above:
- Carriageway: **asphalt with painted centre line and (at the SW junction) a
  zebra crossing** in all 2021–2025 frames. CONFLICT: the snapshot tags surface
  15 → calçada (granite setts), and both the original game
  (`solnascenteStreet.js` "granite carriageway") and the remake render setts.
  This is a snapshot-level data conflict; the edit model has no road-surface
  kind, so it is recorded here for the owner, not "fixed" in the proposal.
- Pavements/verges: granite calçada setts on pavements; NW side largely a
  grass verge with young trees behind a white rendered garden wall; SE side
  rendered walls (white/ochre/yellow) with white ornate iron fences and gates
  on stone/granite pillars.
- Street furniture evidenced: cobra-head street lamps (already in the snapshot
  as kind-2 points — 8 along the street, so no lamp props proposed), utility
  poles with wires (no accepted prop model), blue zebra signs and a traffic
  mirror (original game models them; no accepted prop model), green clothing
  container and black wheelie bin (bin proposed as prop), parked cars.
- Zebra crossings evidenced in 2024 frames but **absent from the snapshot**
  (`city.crosswalks` has none within 15 m of the street) — behaviour/visual
  gap, no edit kind exists; recorded as an open issue for Phase B/owner.
- Houses: 24 OSM buildings front the street (house index). 16 have
  clear/oblique KartaView crops and were visually audited; 8 are glimpse-only
  (missing-view requests below). Masonry is mostly white/cream/yellow render
  with red tile roofs; two brick-faced buildings (1354968100 piers,
  1354968111 full brick with recessed balconies) and the rebuilt house 33
  (cream + brick panel) are the distinctive facades.
- Conflicts resolved explicitly: 1354968101 (2024 crop white/cream vs 2025
  view salmon with balconies — latest view followed, labelled inferred);
  1354968111 (game paint cream vs 2021 photo red-brown brick — photo followed,
  labelled inferred); 1354968105 (game paint light ochre vs 2021 photo dusty
  pink — photo-estimated tint, labelled inferred); 1354968115 (game paint beige
  vs 2021 photo white-cream — photo-estimated, inferred).

## Behaviour audit

Not performed in Phase A (no walking/driving in the remake; captures only).
Items for Phase B: walk both directions SW↔NE over the full 262 m; check
collisions at garden walls/gates; check the zebra crossing absence; check
parking along the carriageway; check junction turns onto 2844 (along 38),
12327 (along 99), 12326 Travessa Sol Nascente (along 165) and the NE end
(5914/12414). Signal timing: none evidenced (no signals on this street).

## Remake before-captures (2026-12-30, 17:12–17:13 local, 1280×720, WALK=1 eye height)

All from `node capture.mjs` run in `remake/` (loads existing `dist/index.html`;
it does **not** build — verified in `capture.mjs`; no npm build/test/visual/
world:* command was run). Files in `.cache/remake/`:
- `solnascente-pre-start-ne.png` — at -1475.6,2717.8 heading 49 (STREETS.md
  example view), pitch -3
- `solnascente-pre-start-sw.png` — same point heading 229 (reverse)
- `solnascente-pre-mid-ne.png` — at -1402.6,2649.7 (junction 12327) heading 47
- `solnascente-pre-mid-sw.png` — same point heading 227 (reverse)
- `solnascente-pre-bend-ne.png` — at -1355.3,2605.2 (junction 12326) heading 35
- `solnascente-pre-end-sw.png` — at -1328.9,2528.4 (NE end) heading 218 (looking back)
- `solnascente-pre-aerial.png` — at -1402.6,2649.7, aerial span 70 m

Streaming finding: **the area streams correctly** — ground, sett carriageway,
pavements, granite kerbs, lamp posts, generic imported buildings and traffic
all render; no missing ground or unstreamed cells in any capture. The remake
currently shows the snapshot's generic flat-colour buildings (no per-house
facade detail), which is what the proposal addresses. The carriageway renders
as granite setts (snapshot surface 15 → calçada), conflicting with the
asphalt shown in all photo evidence (see findings).

## Edit proposal

File: `.cache/remake/proposals/solnascente.json`
(`{"version":1,"units":"metres","edits":{…}}`, 20 edits: 16 facade + 4 prop,
no road edits). Validated by decoding with the remake's own
`remake/dist/authoring.js` `decode()` (all 20 pass) and by replicating the
compiler's `incompatibility()` checks against the import index (all building
keys resolve, none ambiguous/landmark, all have exterior rings, no
venue-only fields used; prop UUIDs and models valid).

No road edits: pavement edits are impossible on this road
(`fitsPavement`: 5.7 − 2·1.0 < 3.8 m carriageway minimum); kerb edits are
technically possible (`canEdge` passes on all 9 segments) but not proposed —
the snapshot already supplies pavements and kerbs that match the photo
evidence, and no evidenced defect requires changing the carriageway profile.
The surface conflict (setts vs asphalt) is outside the edit model.

### Per-edit summary (evidence status · how the key was verified)

All `building/<osm id>` keys verified against the import cache index
(`.cache/remake/import/af88c26c…/index.json`): present, unambiguous, exterior
ring, not a landmark. Tints are decimal hex; "game paint" = the colour recorded
in `src/world/sites/solnascentePlots.js` `models`.

| key | tint | fields | evidence status |
| --- | --- | --- | --- |
| building/1288991567 | 0xf3da9f | finish, balconies, roofFinish | **verified** — kv3651441_003 + houses/1288991567.jpg (2021-06-09): yellow render, white balcony railing, red tile roof; matches game paint |
| building/1288991566 | 0xecd095 | finish, roofFinish | **inferred** — same yellow row in the same frames; adjacent to 1288991567 |
| building/1354968119 | 0xcbc8c0 | finish | **inferred** — kv3651473_018 (2021-06-10) shows grey concrete-block industrial building at this location; exact facade obscured by fence |
| building/1354968102 | 0xe1ccad | finish, roofFinish | **verified** — houses/1354968102.jpg (kv3651473_011, 2021-06-10): white villa, white walls, red tile roof |
| building/1354968101 | 0xdcaa84 | finish, balconies | **inferred** — 2024 crop white/cream behind wall; 2025 Mapillary view salmon with balcony railings (latest view followed; date conflict recorded) |
| building/1354968100 | 0xae5143 | finish, roofFinish | **verified** — houses/1354968100.jpg (kv3651449_006, 2021-06-09): red-brown brick piers, cream upper, red tile roof |
| building/340340880 (house 33) | 0xede4d0 | finish, balconies | **verified** — owner Google Street View 2024 (`user/house33-street-2024.png`): cream render, red-brown brick panel, glass balcony railings; roofFinish omitted (roof not verified) |
| building/1354968104 | 0xeee1c8 | finish | **inferred** — houses/1354968104.jpg (kv3651449_010, 2021): white/light render behind garden wall |
| building/1354968105 | 0xc9a49c | finish | **inferred** — houses/1354968105.jpg (kv3651473_002, 2021-06-10) shows dusty pink/mauve render; photo-estimated, conflicts with game paint 0xe7d2af |
| building/1354968108 | 0xf4f3ec | finish, roofFinish | **verified** — houses/1354968108.jpg (kv3651449_012, 2021): white render, granite quoins, red tile roof |
| building/1354968109 | 0xe7e3da | finish "Ribbon windows", roofFinish | **verified** tint (kv3651449_016, 2021: large white house, dark shutters, red tile roof edge); finish mapping inferred |
| building/1354968111 | 0xa06a4e | finish, balconies | **inferred** — houses/1354968111.jpg (kv3651449_008, 2021) shows red-brown brick with recessed balconies and metal railings; photo-estimated, conflicts with game cream paint 0xf4e1c4 |
| building/1354968114 | 0xe6d8c6 | finish, roofFinish | **verified** — houses/1354968114.jpg (kv3651449_011, 2021): white/cream house, red tile roof |
| building/1354968115 | 0xe6e0d2 | finish, roofFinish | **inferred** — houses/1354968115.jpg (kv3651449_012, 2021): white/cream house, red tile hip roof; photo-estimated tint |
| building/1354968116 | 0xeee8da | finish, roofFinish | **verified** — houses/1354968116.jpg (kv3651473_003, 2021): white/cream, red tile roof, granite chimneys |
| building/1354968110 | 0xf5ebd6 | finish | **verified** — houses/1354968110.jpg (kv3651449_016, 2021): white/cream render, brown shutters |
| prop/…3b4c, …3b4d, …3b4e | model tree | x,z,heading 0 | **inferred** — 3 young trees in the NW grass verge near the start (kv3651441_003, 2021-06-09; also kv9345129_080, 2024-08-24); positions computed along the polyline at along 10/18/26 m, 4.5 m NW of centreline |
| prop/…3b4f | model bin | x,z,heading 137 | **inferred** — black wheelie bin beside the green clothing container on the NW verge (kv3651441_003, kv9345129_080); at along 29 m, 4.0 m NW |

Not proposed (glimpse-only evidence; missing views requested below):
1354968120, 159151909, 1354968112, 1354968113, 1354968106, 1354968107,
159151907, 1304886877. Also not ported (original implementation code, no edit
kind exists): garden walls/gates, pools, sheds, driveways, water channel,
soldier course, signs, utility poles/wires, house lettering (never invented).

## Missing-view requests

1. Rua do Sol Nascente, NW side, along ~8–30 m (near Travessa da Corredoura
   junction), facing SE: head-on views of houses 1354968119 and 1354968120
   (only oblique/glimpse KartaView coverage; 1354968119's facade is obscured
   by fencing in kv3651473_018).
2. NW side, along ~55 m, facing SE: house 159151909 (cube, glimpse only).
3. NW side, along ~64 m, facing SE: house 1354968112 (brick, glimpse only).
4. NW side, along ~126 m, facing SE: house 1354968113 (brick, glimpse only).
5. SE side, along ~140 m and ~177 m, facing NW: garden sheds 1354968106 and
   1354968107 (glimpse only; low priority).
6. NW side, along ~155 m, facing SE: house 159151907 (villa, glimpse only).
7. NE end, along ~261 m at the Rua Planalto de Quintela junction, facing SE:
   house 1304886877 (brick, glimpse only).
8. House 33 (340340880) roof: owner aerial `user/house33-39-aerial.png` exists
   but the roof finish was not verified — confirm red tile vs other before
   adding `roofFinish`.
9. Carriageway surface: owner decision needed — photos (2021–2025) show
   asphalt with centre line and zebra crossing; snapshot and both games
   render granite setts. A photo request cannot resolve this; it is a
   snapshot-tagging question for the owner.

Track impact: the **visual** track is not blocked (16 of 24 houses have
usable evidence and the proposal covers them); the 8 glimpse houses remain
unassessed individually. The **behaviour** track is active (not yet walked).

## Test route (for Phase B verification)

Walk SW→NE from the Travessa da Corredoura / Rua da Corredoura junction
(-1475.6,2717.8) along the full 262 m to the Rua Planalto de Quintela junction
at the NE end (-1328.9,2528.4), then return NE→SW. Side checks at each
junction: 2844 (along 38), 12327 (along 99), 12326 Travessa Sol Nascente
(along 165), 15670 footpath (along 254). Compare captures at the same camera
positions as the before-captures above after promotion.

## Time-per-road benchmark (stage 1 deliverable)

Approximate step timings for this road (262 m, 24 fronting buildings, rich
cached imagery; session 2026-12-30, local time):

| step | approx. time |
| --- | --- |
| Read required docs (AGENTS, STREETS, world README, playbook) | ~4 min |
| street-progress report + snapshot decode + junction/polyline analysis | ~8 min |
| Original source reading (solnascente modules + plots) | ~6 min |
| Remake counterpart checks (authoring.ts, compiler, import cache, manifest) | ~8 min |
| Evidence review (house-index manifest + ~17 image views) | ~12 min |
| Before-captures (7 × 1280×720) | ~3 min (17:12–17:13) |
| Proposal authoring + decode/compatibility validation | ~5 min |
| Notes writing | ~5 min |
| **Total** | **~50 min** |

Repeatable estimate: **~45–90 min per road** of this class (a few hundred
metres, 10–30 fronting buildings) **when a cached house index and panoramas
exist**. Without cached imagery add ~30–60 min for fetching and indexing
references. The dominant cost is evidence review, not code work; roads with
poor imagery coverage will take longer or block.

## Drafted ledger record text (for the integrator — never mark done)

Road 2846 (existing record, fingerprint 82a1e2fc946f3e0f — copy ID and
fingerprint from `node tools/street-progress.mjs 2846`):

```json
{
  "id": 2846,
  "visual": "review",
  "behaviour": "active",
  "notes": "2026-12-30 Phase A audit complete: full audit notes at streets/remake-solnascente-2026-12-30.md; edit proposal at .cache/remake/proposals/solnascente.json (16 facade + 4 prop edits, validated); before-captures .cache/remake/solnascente-pre-*.png. Visual track pending Phase B promotion, after-captures and owner review. Behaviour track not yet walked. Open issues: carriageway surface conflict (snapshot calçada vs photo asphalt), zebra crossings absent from snapshot, 8 glimpse-only houses awaiting views. Next: Phase B — promote proposal with world:review, rebuild, after-captures from both directions, run tests."
}
```

Adjoining junction IDs (no existing records — unassessed; drafted as new
queued records if the integrator wants them tracked; their own full audits
are still required before any state beyond queued):

- 2844 Rua Planalto de Quintela — junction with 2846 at along 38 m
  (-1448.8,2690.8). queued. Notes: included in the 2846 junction audit
  2026-12-30; not individually audited.
- 3108 Travessa da Corredoura — junction at street start (along 0).
  queued. Same note.
- 12417, 12934 Rua da Corredoura — junction at street start (along 0).
  queued. Same note.
- 12327 Rua Planalto de Quintela — junction at along 99 m (-1402.6,2649.7).
  queued. Same note.
- 12326 Travessa Sol Nascente — junction at along 165 m (-1355.3,2605.2);
  original game applies solMarkings here too. queued. Same note.
- 15670 (unnamed, kind 8) — footpath junction at along 254 m. queued. Same note.
- 5914, 12414 Rua Planalto de Quintela — junction at NE end (along 262 m).
  queued. Same note.

## Remains for Phase B (integrator)

1. Review the proposal against this note; reject or rework unsupported edits
   (especially the inferred tints on 1354968101/1354968105/1354968111/1354968115
   and the inferred prop positions).
2. Resolve the carriageway surface conflict with the owner (snapshot tag vs
   photos) — outside the edit model.
3. Promote: `npm --prefix remake run world:review -- "<abs path to proposal>"`,
   inspect `git diff -- remake/world/authored/city.json`.
4. Rebuild `npm --prefix remake run world:build`; take after-captures at the
   same 7 camera positions (1280×720+, both directions + aerial).
5. Run `npm --prefix remake test` and `npm --prefix remake run visual`.
6. Walk the test route both directions (behaviour track).
7. Update `streets/progress.json` (copy ID/fingerprint from the report),
   rerun `node tools/street-progress.mjs`, present the street to the owner.
   Only the owner approves; records stay in review until then.

---

## House-kit addendum (integrator, later on 2026-12-30)

The owner rejected the 16 generic-facade tint edits because the snapshot blocks
read as apartment buildings, not single-family houses. Those edits remain
reverted. The follow-up work replaced that approach with a reusable,
data-driven house kit rather than proposing more tints.

### Implementation and promoted data

- Catalogue and validation: `remake/world/house-kit.json` and
  `remake/src/houseCatalog.ts` (seven archetypes; ribbon explicitly bespoke).
- Records and dispatch: `house/<osmId>` and `house/ring:<exact coords>` edits in
  `remake/src/authoring.ts`, compiler distribution/house-wins in
  `remake/world-compiler.mjs`, reconcile carry-through, and deterministic
  `bakeHouse()` in `remake/src/houseKit.ts` through worker and preview/undo.
- Directed fronts are mandatory for reviewed records. Every promoted edge was
  independently recomputed with the original `analyse()` score and matched in
  the original traversal direction. `entrances[i]=+1` was verified in the
  original `terraceFront`/`privateFront`/`forecourt` as the garage/car-gate
  side, with the pedestrian door opposite.
- `.cache/remake/proposals/solnascente-house-full.json` contains 25 records:
  all 24 original plot models except ribbon 1354968109, plus two anonymous
  infill buildings keyed by their full-precision snapshot rings. The first
  seven were promoted as a reviewed-worker smoke test; the remaining 18 were
  promoted only after that passed. `authored/city.json` is now 214 edits.
- Independent data evidence: `.cache/remake/validate-house-full-independent.mjs`
  and `.log` (25/25 source values and edges, 269 placements, no conflicts),
  plus `.cache/remake/solnascente-house-full-validation.json`.

### Verification evidence

- `npm test`: 652/652, including a permanent test distributing all 25 authored
  house records against their real snapshot owners. `visual`, `world:build`
  and `graphify update` all exit 0 (logs `.cache/remake/house-full-integrator-*.log`).
- Reviewed smoke captures (no drafts) matched the draft references; full-world
  evidence is `.cache/remake/solnascente-house-full-*.png` (43 captures, all
  inspected) and `.cache/remake/solnascente-house-full-captures.log`.
- Full road walks both directions, verge/outer lines and junction turns pass
  with zero blocked frames and no height step over 0.3 m:
  `.cache/remake/solnascente-house-full-behaviour-traces.json`.
- Actual driven legs both directions using `?car=x,z,heading` pass with zero
  collisions/clear-false frames:
  `.cache/remake/solnascente-house-full-behaviour-drive-traces.json`.
- Infill and ID'd house reloads plus infill eviction/return and facade
  collision probes pass: `.cache/remake/solnascente-house-full-behaviour-reload.json`
  and associated screenshots.

### Still open — records remain active/active, not done

1. Garden walls, pedestrian/car gates, pools, rear sheds and planting, with
   visuals and collision published together; ground-level porches/stairs/piers
   also need a collision decision. Overhead eaves/balconies do not need ground
   collision. Check cell seams, eviction/reload and both travel directions.
2. Ribbon 1354968109 needs its bespoke arcade/lift-overrun/café adapter; it was
   deliberately never forced into the single-family archetypes.
3. Non-plot structure 1546809005 is an irregular roughly 22×20 m, one-storey
   structure with no original treatment. Its use is unknown; an owner
   street-level photo/context is required before any record is considered.
4. The three mature verge trees still conflict with the young-tree evidence;
   resolve through the original planting tables during the garden pass.
5. Smoke-level material/detail limitations remain (shared 0.5 m ashlar courses
   rather than true brick scale, some ceramic UV seams, simplified bespoke
   house-33 detail). These need detail review before calling the street finished.
