# Avenida da Liberdade — remake street port, Phase A audit (2026-12-30)

Phase A of `remake/street-port-playbook.md` for the continuous stretch of Avenida
da Liberdade already audited in detail in the original game. This note records
the audit, the edit proposal and the evidence status. No shared file was
modified; all tracks stay `active`/`review` — street approval belongs to the
owner.

## Stretch and road IDs

One continuous stretch of the pedestrian promenade, from the 8768 crossing and
the southern garden beds (toward Rua do Raio) north through the post office
(8767), the south corner (8765), Theatro Circo (8766), 8764, to the block
between 8764 and 8763, with 8762 as the northern transition. Avenue frame
(`src/world/sites/liberdade.js`): local u crosses eastwards, t runs downhill
from the theatre; transverse crossings sit at t ≈ 87.3 (8768), 65.0 (8767),
43.3 (8765), 18.2 (8766 theatre), −4.6 (8764), −27.2 (8763), −49.6 (8762).
Paired mosaic walks cover t ∈ [−28.47, 114.89]; the older single spiral resumes
north of t = −28.47.

`node tools/street-progress.mjs "Avenida da Liberdade"` (run 2026-12-30)
confirmed IDs, start coordinates and fingerprints; ledger state active/active
for all stretch IDs:

| ID | Fingerprint | Start | Ledger |
| --- | --- | --- | --- |
| 8762 | af173745f334cd14 | 200.3,−41.2 | unassessed (connector, transition check only) |
| 8763 | 459e67c2c9e090f5 | 209.3,−20.7 | active/active |
| 8764 | d59049b53a69fc59 | 218.4,−0.1 | active/active |
| 8765 | ace2564cc9a5566d | 237.7,43.8 | active/active |
| 8766 | 50b1c9602e0fecfa | 227.6,20.9 | active/active |
| 8767 | 2291ded2ec96f8dc | 246.5,63.7 | active/active |
| 8768 | 657e06e2a57bd4f6 | 255.5,84.1 | active/active (connector) |
| 8769 | d9cdf967bb14e455 | 267.2,119.1 | active/active (west walk) |
| 8770 | fa3db87d73746f4a | 287,102.6 | active/active (east walk) |
| 8787 | f18fe48389460f2b | 278.5,108.6 | active/active (centre walk) |

## Source checks (paths, symbols, record IDs)

Original game (reference for *what detail exists*):

- `src/world/sites/liberdade.js` — avenue frame `xy`/`at`/`axis`; `primorStep`
  (building 146339335 threshold, rise 0.108 m); `gardenPath` (shared centre
  junction moved to ≈264.18,80.93); `circoReturn` (theatre return wing
  flights).
- `src/streets/liberdade.js` — `setupLiberdade()` registers the detailed
  façades by snapshot building ID (west row 121590109, 146339308, 146339300,
  146339337, 146339314 `whiteArc`, 146339342 `mosaic`, 146339321, 146339344
  `bayHouse`, 146339335 `gabledShop`/Primor, anonymous post office at
  246.5,78.15, 132927165 `fashion`; east row 1573164073, 1573164058,
  1573164074, 149652756, 150359357 `blueParade`, 150359351, 133743929
  `goldCentre`, 133744321). `garden()` places beds, mosaic walks
  (`mosaicWalk`, paired panels pitch 2.56 m from t = −28.47), `meander` (single
  spiral north of t = −28.47), garden furniture: `stoneSeat` benches,
  `gardenBin` bins, `lantern` lamps, linden trees with iron grilles,
  `gardenScreen` red frame, `avenueLamp` standards. Builders `gabledShop`,
  `postal`, `returnWing`, `blueParade`, `eastParade`, `bayHouse` read for
  colours and layouts. `src/streets/liberdadeBridge.js` (`paintApproaches`,
  `liberdadeBridge`) read — bridge painting, outside this stretch.
- `src/landmarks/circo.js` — Theatro Circo is building **108153358**
  (snapshot row 76), a separate landmark model.

Remake counterparts (data model and pipeline):

- `remake/src/authoring.ts` — `decode` validation: facade keys
  `building/<id>` (or ring fallback), road keys `road/<way,kind,x,z,u,v>`,
  prop keys `prop/<uuid>`; accepted prop models
  `['bench','bin','bollard','tree','lamp','classicLamp']`; `pavementWidths`
  [1,1.2,1.5,1.8,2,2.5,3]; `fitsPavement` requires road kind 2–4;
  `canEdge` gates kerb edits. Finishes/balconies/roofs/tiles lists in
  `remake/src/architecture.ts`.
- `remake/world-compiler.mjs` — `spatialIndex` (identity → editable/landmark/
  ring/ambiguous), `incompatibility` (landmark buildings reject facade edits;
  road edits need `editable` and, with `pavement`, `fitsPavement`),
  `distribute` (props placed by position via `windowAt`, no index lookup).
  Dist cell files embed the import-cache JSON verbatim, so import-cache
  coordinates are the runtime key values.
- Import cache `.cache/remake/import/af88c26c…/index.json` + cell files
  (cells 1,−2 … 4,2) — all proposal keys verified against this index (see
  below). Snapshot rows 8762–8770, 8787 read from `assets/city.json.gz`
  (kind 6, width 5.8 m, decimetre polylines); import records carry the row
  `id` and split each polyline into segment records.
- `remake/world/manifest.json` — `theatro` landmark uses building 108153358
  (replacement model); `places` entry {"at":20,"name":"Avenida da
  Liberdade"}; no Liberdade façade records. `remake/world/authored/city.json`
  — 124 facade edits, none on any building/road/prop of this stretch (the
  `brasileira` facade lives in the manifest on Avenida Central, a different
  street — verified, not assumed). No road or prop edits exist yet.
- `remake/planting.mjs` — `localSpecies` gives elms within 19 m of Avenida da
  Liberdade west of the Ponte; no snapshot tree points (kind 0) exist along
  this stretch, so proposed tree props do not duplicate mapped trees.

## Evidence

Provider: Mapillary (frames below), owner-supplied Primor photographs and
Google Maps 3D obliques (supplied 2026-12-19, capture dates unknown), plus
public web references cited in the original notes (Wikimedia Commons avenue
photograph, Who Trips theatre photograph 2022-07-20, Faz Cultura, Primor
directory, O Minho 2025-01-31 Zara closure). Local study copies only in
`.cache/refs/`; no token printed or transcribed; no new `npm run refs`
lookups were needed — frame metadata comes from the cached `candidates.json`
files produced by that helper.

| Provider | Frame / file | Date | Bearing | Covers |
| --- | --- | --- | --- | --- |
| Mapillary pano | 1127731426245882 | 2026-03-21 | 307.3° (at 249.9,65.1) | 8767 post office crossing: pink post office with arches and balustrade, Wells corner stone arches, mosaic panels, bin and lamp (viewed: `.cache/refs/lib-circo/11.jpg`) |
| Mapillary pano | 1608301210740556 | 2026-03-21 | 260.8° (at 239.9,62) | 8765/8767 area west side: Wells corner with balconies, post office pink arched front, mosaic walks, beds (viewed: `.cache/refs/lib-garden/00.jpg`) |
| Mapillary flat | 946004920586487 | 2016-01-12 | 356° (at 250.2,−15.8) | 8763 block east walk: paired mosaic panels with granite dividers, tree wells with metal grilles, red shopfront awnings (2016 tenants), garden bed edging (viewed: `.cache/refs/lib-8763/00.jpg`) |
| Mapillary flat | 944570243992920 | 2016-01-12 | 344.1° (at 250.8,−11.6) | 8763 block east walk north: mosaic panels, tree well grille, flush ventilation grille, shopfront fascias (viewed: `.cache/refs/lib-8763/04.jpg`) |
| Mapillary flat pass | 810503410921177, 760520319378040, 1405071196810433 and others | 2016-01-12 | 332–348° | East walk north along 8764→8763; contact sheet `.cache/refs/lib-8763/sheet.jpg` |
| Owner photos | `.cache/refs/lib-8763/user/0.png, 1.png` | supplied 2026-12-19, date unknown | west frontage, straight on | Primor block (146339335): white serif PRIMOR over red wave in an illuminated arch, cream ornate surround, shallow stone sill, pink left display, pale cream gabled façade with glazed gable (viewed) |
| Owner obliques | `.cache/refs/lib-8763/user/2.png, 3.png` (Google Maps 3D, ©2026) | supplied 2026-12-19, date unknown | aerial obliques | Block layout both sides, garden beds, roof breaks, pale blue five-bay elevation with cream balconies on the east side (viewed) |
| Mapillary panos | 1459941655942171, 1044966331662137, 1345604007388993, 2155731905347633, 2315371035873171 | 2026-03-21 | 333–338° | Gardens walks 8767–8770/8787: mirrored basalt keys, grey dividers, bins, lamps, red frame, mall frontage |
| Mapillary panos | 1363436445060604, 795350092682267, 1602326823644984, 879363794054489 | 2024-07-20 | 35–53° | Southern sectors around 8786/Rua do Raio |

Detail status: mosaic paired panels, granite dividers, tree wells with
grilles, garden beds with edging, benches, bins, lamps, post office arches and
balustrade, Primor sign arch and red wave, pale blue five-bay east elevation —
**verified** in the frames above. Exact panel cutwork, furniture positions,
tints, storey counts and heights — **inferred** from the original module and
photos. East-side current signage and thresholds — **unknown** (2016 frames
show former tenants; Zara closed 2025-01-31). No lettering is proposed anywhere.

## Before-captures (remake, current generic state)

All 1280×720, taken with `node capture.mjs` from `remake/` (WALK=1 FIRST=1 for
ground level), default 13:00:

- `.cache/remake/liberdade-north-8763.png` — `--at 221,6 --heading 336 --pitch -6`
- `.cache/remake/liberdade-south-8763.png` — `--at 207,-26 --heading 156 --pitch -6`
- `.cache/remake/liberdade-north-theatre.png` — `--at 247.3,66 --heading 336 --pitch -7`
- `.cache/remake/liberdade-south-theatre.png` — `--at 217,0 --heading 156 --pitch -6`
- `.cache/remake/liberdade-south-gardens.png` — `--at 245.7,62 --heading 156 --pitch -13`
- `.cache/remake/liberdade-north-gardens.png` — `--at 266.3,108 --heading 336 --pitch -12`
- `.cache/remake/liberdade-aerial-8763.png` — `--at 224,-14 --aerial 48`

They show the expected baseline: generic snapshot façades, plain paving without
mosaic panels, garden beds present, no walk furniture along the promenade.
Pre-existing owner captures `liberdade-east/south/west-before.png` (2026-12-29)
were left untouched.

## Proposal — `.cache/remake/proposals/liberdade.json`

Envelope `{"version":1,"units":"metres","edits":{…}}`, 58 edits (3 facade,
20 kerb, 35 prop). Validated with `remake/dist/authoring.js` `decode()` (all
pass) and every snapshot key checked against the compiler index
`.cache/remake/import/af88c26c…/index.json` (all resolve, none ambiguous,
none landmark; kerb targets all `editable:true`, kind 6). Prop keys are new
UUIDs by design (placements distribute by position, not by index).

### Facade edits (3)

| Key | Edit | Evidence status | Key verification |
| --- | --- | --- | --- |
| `building/146339335` (Primor, west side, block 8764–8763) | tint 0xf8e8c5, finish `Granite shopfront`, balconies `None`, storeys 2, height 8.2, roofFinish `Red tile` | Façade character **verified** (owner photos 0–1: cream gabled front, PRIMOR arch, stone sill); tint/storeys/height **inferred** from `gabledShop` in `src/streets/liberdade.js` + photos | `building/146339335` in index: ring present, not landmark, not ambiguous; snapshot row 261 |
| `building/150359357` (pale blue five-bay, east side t −6.4…12) | tint 0xb6cfdf, balconies `Shared` | Pale blue five-bay elevation and cream balconies **verified** (owner obliques 2–3); tint value **inferred** from `blueParade` colour in the original module | `building/150359357` in index: ring present, not landmark; import h 10.03/fl 3 |
| `building/250.6,90.6,239.5,67.1,242.2,65.7,247.8,75.4,253.5,89.2` (former post office, anonymous snapshot building, row 40578, west side at 8767/8768) | tint 0xdbcdb7, finish `Arched granite` | Arched stone ground floor and balustrade **verified** (Mapillary 2026-03-21 frames 1127731426245882, 1608301210740556); tint **inferred** from `postal` colour in the original module | Ring-fallback key (building has no source ID) resolves in index with ring, not landmark; note: a snapshot repack requires remapping this key |

Not proposed: `building/108153358` (Theatro Circo) — it is a **landmark** in
`remake/world/manifest.json` (`theatro`) and the compiler rejects facade edits
on landmark replacement models; the remake already renders a dedicated theatre
model. Gable shape, the PRIMOR lettering, per-edge shopfront detail and
storey/height changes on other buildings are **not representable** in the
facade edit model (whole-building tint/finish/balconies only) — recorded as a
limitation, no lettering invented.

### Kerb edits (20) — granite bed edging along the mosaic walks

The walks are snapshot kind-6 pedestrian roads (width 5.8 m), so `pavement`
edits are **rejected** by `fitsPavement` (kinds 2–4 only) — no pavement edits
are proposed anywhere in this stretch; the mosaic surface itself is a
rendering detail beyond the edit model. Kerb edits are accepted
(`canEdge` true for all target segments) and represent the raised granite
edging between walks and garden beds, **verified** in the 2016/2026 frames
(granite dividers, bed edging); inset 0.25 m and the exact profile are
**inferred**. One kerb per road key (edit-model limit): 8769 west walk side 1
(east/bed side), 8770 east walk side −1 (west/bed side), 8787 centre walk
side 1 (east bed side) — the west side of the centre walk remains open work
(see remaining). Keys (all verified in the index, editable, kind 6):

- 8769: `road/0,6,218.4,-0.1,209.3,-20.7`, `…227.6,20.9,218.4,-0.1`,
  `…237.7,43.8,227.6,20.9`, `…240.1,49.3,237.7,43.8`, `…246.5,63.7,240.1,49.3`,
  `…255.5,84.1,246.5,63.7`, `…266.6,117.4,255.5,84.1`
- 8770: `road/0,6,235.6,-7.6,226.4,-28.7`, `…244.7,13.3,235.6,-7.6`,
  `…254.7,36.2,244.7,13.3`, `…263.7,56.8,254.7,36.2`, `…273.8,78.3,263.7,56.8`,
  `…287,102.6,273.8,78.3`
- 8787: `road/0,6,228,-3.9,218.7,-24.7`, `…237.3,17,228,-3.9`,
  `…247.5,39.8,237.3,17`, `…256.5,60,247.5,39.8`,
  `…264.17790252000003,80.92965736,255.79061148000002,62.07045591999999`,
  `…272.93904568,100.62948211999999,264.17790252000003,80.92965736`,
  `…278.5,108.6,272.93904568,100.62948211999999`

(The 8787 keys include the remake importer's adjusted junction coordinates
≈264.18,80.93 / 255.79,62.07 / 272.94,100.63 — verified against the import
cache, matching `gardenPath` in the original frame file.) Crossing cuts are
auto-derived from the importer's crossing context; no explicit `openings`
proposed — verify in Phase B after-captures. The 1.8 m stub segment
`road/0,6,267.2,119.1,266.6,117.4` is below the 4 m `canEdge` minimum and was
excluded.

### Prop edits (35) — evidenced furniture

Positions converted from the original `garden()` placements in the avenue
frame (`xy(u,t)`); models from the accepted list in `authoring.ts`. Existence
of benches, bins, lamps and tree wells with grilles along the walks is
**verified** in the dated frames and the original notes; exact positions and
the model mapping (stoneSeat→`bench`, gardenBin→`bin`, lantern→`classicLamp`,
linden→`tree`) are **inferred**. No snapshot props or tree points exist at
these positions (checked import cache props and snapshot `points`), so nothing
is duplicated. Headings: benches 66° (length along the avenue, facing east
across the centre walk), lamps 156°, bins/trees 0°.

- 7 × `bench` on the centre walk 8787 at (u,t): (−2.43,−18.5), (−2.051,5.3),
  (1.052,31.9), (−1.888,50.7), (−2.68,68.8), (−2.756,81.3), (−3.048,99.7)
- 2 × `bin` on the west walk 8769 at (−8.51,69.75), (−9.11,91.85)
- 13 × `classicLamp`: garden lanterns at (−8.51,69.2), (−9.11,92.4),
  (−10.35,109), (5.7,71.68), (6.02,94.68) and paired rows at t = −17.4, 6.1,
  31.7, 53.1 (u −8.204 / 6.41 or 6.11 at t−3.52)
- 13 × `tree` along both walks at (−8.72,78.6), (−9.84,101.4), (5.78,81.1),
  (6.34,98.8), (7.3,112.6), (−8.39,−12.1), (6.12,−13.5), (−8.19,1.8),
  (−8.23,62.2), (6.43,5.3), (6.54,25.9), (6.72,45.3), (6.29,62.2)

## Missing-view requests

1. **Avenida da Liberdade, 8763 block, east side (frontage of building
   149652756, east walk 8770, t −6…−28), looking west:** current straight-on
   views of the shopfronts, signs and thresholds (2016 Mapillary frames show
   former tenants; Zara closed 2025-01-31; east lettering and thresholds
   remain unclear in the original audit). Blocks facade assessment of the
   east row of this block — no facade edit proposed there.
2. **Avenida da Liberdade, block between 8764 and 8763, west side south of
   Primor (buildings 146339344 and 146339321, west walk 8769, t −33…−17),
   looking east:** close views of these two façades (only obliques available;
   the neighbouring oriel was noted in the original audit). Blocks facade
   edits there.
3. **East side at the theatre block (building 150359357, pale blue five-bay,
   east walk 8770, t −6…12), looking west:** a straight-on elevation to confirm
   storey count, height and whether the blue is tile or paint before any
   storeys/height/finish change (only tint and balconies are proposed).
4. **West side gardens, t 39…59 (gap at Rua Doutor Gonçalo Sampaio, 8788)
   and the post office return wing:** views of any remaining undescribed
   frontage; the post office return wing (`returnWing`) is not separately
   editable.
5. **8762 transition (t −49.6…−27):** the original audit sampled routes across
   8762 but left its visual audit pending; current views north of the 8763
   block (buildings 146339342, 146339314 frontages) would extend this proposal.

## Per-road-ID findings and drafted ledger text

Drafted for the Phase B integrator to paste into `streets/progress.json`
(copies ID and fingerprint from the report above). Tracks deliberately left
`active`/`review` — never `done`; only the owner approves.

- **8762** (fingerprint af173745f334cd14): connector, transition check only.
  Draft — visual: `active`, behaviour: `active`; notes: "Remake Phase A
  2026-12-30: northern transition of the Liberdade port stretch checked
  (routes sampled in the original audit; visual audit still pending).
  See streets/remake-liberdade-2026-12-30.md. Next: owner/Phase B to schedule
  the 8762 visual audit with current views north of the 8763 block."
- **8763** (459e67c2c9e090f5): crossing of the 8764/8763 block. Draft —
  visual: `review`, behaviour: `active`; notes: "Remake Phase A 2026-12-30:
  audited against owner Primor photos, Google obliques and 2016/2026 Mapillary
  frames; proposal .cache/remake/proposals/liberdade.json covers the block
  (Primor facade, walk kerbs, furniture). Before-captures
  .cache/remake/liberdade-*-8763.png. East-side current signage missing (see
  notes). Next: Phase B promote, rebuild, after-captures both directions."
- **8764** (d59049b53a69fc59): draft — visual: `review`, behaviour: `active`;
  notes: same batch note as 8763 (shared stretch note identifies the evidence
  per ID); next: Phase B after-captures at the 8764 crossing both directions.
- **8765** (ace2564cc9a5566d): south corner crossing. Draft — visual: `review`,
  behaviour: `active`; notes: audited via Mapillary 2026-03-21 frames
  1608301210740556 / 1127731426245882 (Wells corner, post office); kerb and
  furniture edits on adjoining walks in the proposal. Next: Phase B
  after-captures.
- **8766** (50b1c9602e0fecfa): Theatro Circo crossing. Draft — visual:
  `review`, behaviour: `active`; notes: theatre is building 108153358, a
  remake landmark with a replacement model — no facade edit proposed or
  possible; paving/furniture edits on adjoining walks only. Next: Phase B
  after-captures of the theatre frontage both directions.
- **8767** (2291ded2ec96f8dc): post office crossing. Draft — visual: `review`,
  behaviour: `active`; notes: post office (anonymous building, ring-fallback
  key) facade edit proposed (arched granite finish; tint inferred); bins and
  lamps on the adjoining west walk in the proposal. Next: Phase B
  after-captures.
- **8768** (657e06e2a57bd4f6): connector with the adjusted shared junction
  (≈264.18,80.93, verified in the import cache). Draft — visual: `review`,
  behaviour: `active`; notes: transition checked; kerb edits on adjoining walk
  segments; junction coordinates verified against import cache. Next: Phase B
  after-captures across the junction.
- **8769** (d9cdf967bb14e455): west walk. Draft — visual: `review`, behaviour:
  `active`; notes: kerb edits (bed-side edging) on 7 segments and 13 lamps,
  2 bins, 13 trees along the walk in the proposal; mosaic surface itself is
  beyond the edit model (kind-6 roads reject pavement edits). Next: Phase B
  promote/rebuild/after-captures along the walk both directions.
- **8770** (fa3db87d73746f4a): east walk. Draft — visual: `review`, behaviour:
  `active`; notes: kerb edits on 6 segments; east-row facades not proposed
  (current signage missing — see missing-view request 1). Next: Phase B
  after-captures; obtain current east-side views.
- **8787** (f18fe48389460f2b): centre walk. Draft — visual: `review`,
  behaviour: `active`; notes: kerb edits on 7 segments (east bed side only —
  the edit model allows one kerb per road key; west-side edging remains open)
  and 7 bench props. Next: Phase B after-captures; consider a second pass for
  the west-side edging.

## What remains for Phase B

1. Review the proposal against this note; reject or rework unsupported edits
   (especially the inferred tints and the kerb profile on kind-6 walks).
2. Promote with `npm --prefix remake run world:review -- <abs path to
   .cache/remake/proposals/liberdade.json>` and inspect
   `git diff -- remake/world/authored/city.json`; reconcile stale keys with
   `world:reconcile` if the snapshot moved (the post-office ring-fallback key
   is the most fragile).
3. Rebuild `npm --prefix remake run world:build`, then take after-captures at
   1280×720+ from both directions matching the before-capture cameras above
   (plus aerial), and check the kerb openings at the transverse crossings and
   the centre-walk west-side edging gap.
4. Run `npm --prefix remake test` and `npm --prefix remake run visual`.
5. Update `streets/progress.json` with the drafted records above (copy ID and
   fingerprint from the report), replace `next` with one concrete action, and
   rerun `node tools/street-progress.mjs`.
6. Present the street to the owner with boundaries, captures, findings and
   remaining uncertainties; only the owner's explicit approval allows
   `userApproval` and marking tracks `done`.

Open limitations: the edit model cannot express the mosaic panel pattern
(pavement edits reject kind-6 roads), per-edge façades, gables or lettering;
one kerb per road key; whole-building facade tints only. The red garden frame
(`gardenScreen`) has no accepted prop model and is not proposed.
