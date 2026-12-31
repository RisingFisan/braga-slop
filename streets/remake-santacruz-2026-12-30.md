# Rua Nova de Santa Cruz in the browser remake — Phase A audit notes

Phase A (audit and proposal) of the street-port playbook, 30 December 2026.
Stretch: the São Vítor (western) end of Rua Nova de Santa Cruz. This is a
stylised reconstruction, unsuitable for navigation, cadastral use or survey
measurement. No existing file was modified; no build, test or world command was
run; nothing was staged or committed.

## Scope and endpoints

Road IDs confirmed unassessed by `node tools/street-progress.mjs "Santa Cruz"`:
146, 905, 4652, 8134, 8254, 8510, 18004 (Travessa/Rua/Largo de Santa Cruz
9046, 11260, 11259, 16598 are different streets and were excluded).

Finished portion of this audit (continuous, both sides verified in captures):

- **8254**: (1509.3,-544.5) → (1527.2,-546.8) — full ID, ~18 m, two-way,
  6.8 m carriageway, zebra crossing at (1516.5,-545.8).
- **146**: (1527.2,-546.8) → (1720.4,-560.2) — full ID, ~194 m, two-way,
  6.8 m, zebra crossing at (1646.13,-554.33), side-street junction area around
  x 1616–1646.
- **18004**: (1720.4,-560.2) → (1722.5,-560.4) — full ID, ~2 m connector.
- **4652**: partial — only its first ~9 m, (1722.5,-560.4) → (1731.7,-560.9),
  visible in the east-end captures. It is the one-way 3.6 m section
  (flags 1, lanes 1).

**Stretch endpoints of the finished portion: (1509.3,-544.5) to (1731.7,-560.9).**
**Next starting point: road 4652 at (1731.7,-560.9) heading east**, continuing
along 4652 → 8134 → 8510 → 905 towards the Rotunda dos Peões.

## Source checks (paths, symbols, record IDs)

Original game (reference for *what detail exists*):

- `src/streets/santacruz/santacruz.js` — `setupSantaCruz`, `catalogue`, `assign`,
  `wing`: per-building OSM-ID skins (wall colours, rails, signs). Read in full.
- `src/streets/santacruz/santacruzstreet.js` — `santaMarkings`, `santaBounds`,
  `westEnd`, `eastEnd`, `santaScenery`: wall schedule, gates, recycling point,
  sign pole. Read in full.
- `src/streets/santacruz/santacruzheritage.js` — `factory` (anchored at
  (1688.25,-561.70), factoryWall pink 0xd8907d), `chapel`, `residence`
  ("RESIDÊNCIA UNIVERSITÁRIA CONFIANÇA", building 1579786614). Read.
- `src/streets/santacruz/santacruzkit.js`, `santacruzfronts.js` — exports
  (`streetHouse`, `shell`, `balcony`, `plate`, `awningName`, `olympus`, …).
  Export list checked.

Remake counterparts:

- `remake/src/authoring.ts` — `decode`, `identity`, `facade`, `models`
  (bench, bin, bollard, tree, lamp, classicLamp), `pavementWidths`
  (1–3 m), kerb inset 0.25–0.85. Read in full; proposal validated through the
  compiled `remake/dist/authoring.js` `decode` (27/27 edits accepted).
- `remake/src/architecture.ts` — `finishes` (9 values), `balconies`
  (Individual/Shared/None), `roofs`, `tiles`. Read.
- `remake/world/manifest.json` — `santaCruz` record (building 121590141 at
  ~(72.8,69.7)) is the Igreja de Santa Cruz at Largo Carlos Amarante, **not**
  this street; no conflict. No Santa Cruz street records in `malls`/pins.
- `remake/world/authored/city.json` (working copy, includes uncommitted owner
  work: 124 facade edits on other buildings) — **no existing edits** for any
  building/road ID in this stretch. No conflict with the proposal.
- Import cache `.cache/remake/import/af88c26c…/` cells 15,-6 / 16,-6 / 17,-6 /
  15,-7 / 16,-7 / 17,-7 / 18,-6 / 18,-7 — road records (IDs 8254, 146, 18004,
  4652; cycle road kind 7 id 12487), building records (OSM IDs match the
  original catalogue exactly), sidewalk flags/kerbs/cycleTracks/ramps, paint
  (centre dashes + zebra), props (classicLamp every ~24.5 m on the south side;
  bin at (1720.3,-555.6)).

## Evidence

| Provider | Frame / ID | Date | Bearing | Covered extent |
| --- | --- | --- | --- | --- |
| KartaView seq. 3649313 | photo idx 108 (id 1318923217), cached `.cache/business-kvinspect3649313108.jpg` | 2018-03-22 | 91.9° (east) | from (1525.1,-548.1) looking east along the whole stretch: chapel (arched doorway, round window, granite trim), Restaurante Alice and barbershop signage, pink façade, green azulejo, workshop gates, hexagonal paving |
| KartaView seq. 3649313 | idx 142 (id 1318925993), cached `…3649313142.jpg` | 2018-03-22 | 92.8° (east) | from (1715.7,-566.6): hexagonal colourful pavement tiles, green azulejo façade, arched grille windows, one-way transition with dashed line |
| KartaView seq. 3649313 | idx 144 (id 1318926125), cached `…3649313144.jpg` | 2018-03-22 | 84.6° (east) | east end of stretch |
| KartaView seq. 3649313 | idx 102 (id 1318922621), cached `…3649313102.jpg` | 2018-03-22 | 9.0° (north) | from (1503.5,-525.5), area north of the west end |
| KartaView seq. 3646537 | idx 41 (id 1318544133), cached `…364653741.jpg` | 2015-04-03 | 79.4° (east) | from (1752.0,-559.4), just past the bend (east of stretch) |
| KartaView seq. 3649225 | idx 286 (id 1318916945), cached `…3649225286.jpg` | 2018-03-19 | 102.4° | from (1736.1,-562.2), at the bend |
| Mapillary (via `npm run refs`) | pano 1536666581005681, `.cache/refs/santacruz-west/07.jpg` | 2026-03-21 | 89° (east) | from (1536,-542) south sidewalk: chapel white walls + dark door, red cycle lane on the north side, street ahead |
| Mapillary | pano 1237341388527348, `.cache/refs/santacruz-east/00.jpg` | 2026-03-21 | 86° (east) | from (1698,-557): Confiança factory under construction (scaffolding/mesh, CASA IS hoarding) on the north side; OLYMPUS/lavandaria signage south side; cyclist; hexagonal paving |
| Mapillary | pano 1050532167598518, `.cache/refs/santacruz-east/04.jpg` | 2026-03-21 | 88° (east) | from (1687,-556): factory construction site north; LAVANDARIA shopfront south; red strips both edges of carriageway (south one unresolved) |
| Mapillary | pano run 2026-03-21 heading ~86° east, x 1529→1735 (candidates.json in `.cache/refs/santacruz-*/`) | 2026-03-21 | east | continuous coverage of the whole stretch |
| Mapillary | pano run 2025-03-30 heading ~260–282° west, z≈-562…-566, x 1646→1730 | 2025-03-30 | west | reverse direction coverage of the east half |
| Original game screenshots (reference only, not real-world evidence) | `.cache/business-santacruz-*.jpg` + `business-santacruz-scene.js` views | n/a | various | original game's procedural chapel/alice/frango/conf/bend views of this stretch |

Sequence metadata for the cited KartaView sequences is cached
(`.cache/karta_3646537p1.json`, `karta_3649225p2/p3.json`, `karta_3649313p1/p2.json`,
`karta_scruz.json`); only the frames listed above have local images.

## Per-road-ID findings

### 8254 (1509.3,-544.5 → 1527.2,-546.8)

- Two-way 6.8 m, zebra at the east end (1516.5,-545.8). Snapshot paint and
  sidewalk/kerb polygons already imported; the remake renders the zebra and
  footways (capture `santacruz-before-west-east.png`).
- West end scenery: original game places a three-container recycling point
  (PAPEL/PLÁSTICO/VIDRO) at (1550.6,-542) heading 3.073 rad (`westEnd` in
  santacruzstreet.js). **No snapshot prop and no accepted remake prop model**
  (bench/bin/bollard/tree/lamp/classicLamp) can represent it — open issue,
  not proposed as an edit. A blue container-like object is visible on the
  sidewalk in the 2026 Mapillary pano 07, so the feature exists in reality.
- Chapel of São Vítor o Velho (building 484144991, north side): 2018 KartaView
  108 and 2026 Mapillary 1536666581005681 both show white walls, granite trim,
  arched doorway and round (oculus) window; the original game uses a custom
  chapel model with red tile roof. In the remake it renders as a generic
  building → facade edit proposed (verified appearance).
- Wall schedule: the original's stone walls/gates (`santaBounds`) all lie at
  x 1813–1922 — **outside this stretch**; nothing to port here.

### 146 (1527.2,-546.8 → 1720.4,-560.2)

- Two-way 6.8 m throughout; centre-line dashes and one zebra (1646.13,-554.33)
  already in snapshot paint; side-street junction area around x 1616–1646 with
  zebras (visible in the aerial capture).
- Cycle track (kind 7, id 12487, 1.3 m, OSM way 1097492311) runs along the
  **north side** of the carriageway for the whole ID, from (1522.1,-549.5) to
  (1732,-563.4); red surfacing already imported and rendered. 2026 Mapillary
  panos confirm the red cycle lane on the north side. No road edit proposed —
  the snapshot already carries it.
- North side: chapel + west row (484144958–987, OSM IDs match the original
  catalogue) from x≈1540 to x≈1650; then the Confiança factory (484144947), an
  84 m building whose street front runs x≈1649–1733 at the road edge
  (original anchor (1688.25,-561.70)). 2026 Mapillary shows the factory under
  construction (student-residence conversion) — current wall colour unknown;
  2018 KartaView 142 shows weathered whitewashed walls with arched grille
  windows; the original game renders it pink (factoryWall 0xd8907d).
- South side: green strip with classic lamps near the west end (towers
  482562391/482562407 set back ~24–34 m behind it — visible but not proposed,
  set back); shop row 483134488–496 cluster around x 1637–1662 (D. Frango
  churrascaria at 483134493 — lettering is never ported, noted only);
  shop row 483134508–512 at x 1675–1734 (483134510 white, 2 storeys — the
  LAVANDARIA/OLYMPUS-sign building in the 2026 pano; 483134511 carries the
  original's BARBEARIA 361 / Joaquim Orlando signs — lettering not ported);
  apartment towers 483134525/526 rising behind the shops.
- Edifício Olympus proper (468915873, glazed upper storey) is at (2172.6,-857.5)
  near the Peões end — **outside this stretch**, no action.
- A red strip on the south edge of the carriageway near x 1690–1720 is visible
  in the 2026 pano 04 but unresolved (parking/loading paint or second cycle
  facility?) — unknown, see missing-view requests.

### 18004 (1720.4,-560.2 → 1722.5,-560.4)

- 2.1 m two-way connector between 146 and the one-way 4652. Covered by the
  east-end captures (both directions). No distinct features; transition from
  6.8 m two-way to 3.6 m one-way happens here. Snapshot has a `bin` prop at
  (1720.3,-555.6) — the same spot where the original game places a cylindrical
  sign pole (`westEnd`). Discrepancy noted; no accepted sign-pole model, no
  edit proposed.

### 4652 (partial: 1722.5,-560.4 → 1731.7,-560.9 audited)

- One-way, 3.6 m carriageway, flags 1, lanes 1 — the start of the one-way
  section with the opposing cycle track. East-end captures show the transition,
  hexagonal paving and the bend ahead. Only the first ~9 m was verifiable this
  session; the rest of 4652 (to ~(1922.3,-647.1)) remains for the next pass
  starting at (1731.7,-560.9).

## Proposal summary (`.cache/remake/proposals/santacruz.json`)

Envelope `{"version":1,"units":"metres","edits":{…}}`; 27 facade edits, all
validated through the compiled `remake/dist/authoring.js` `decode` (27/27
accepted). **Every key was verified to resolve to a real snapshot building** by
looking up the OSM `id` in the import cache cells listed above (cells 15,-6 /
16,-6 / 17,-6 and neighbours). No road, kerb, pavement or prop edits are
proposed: the snapshot already imports footways, kerbs, the cycle track, road
paint and street props along this stretch, and the one evidenced missing
feature (recycling point) has no accepted prop model.

| Key | Edit | Evidence status |
| --- | --- | --- |
| building/484144991 (chapel) | tint 0xf5f2e8, finish 'Arched granite', balconies None | **verified** — KartaView 3649313/108 (2018-03-22) + Mapillary 1536666581005681 (2026-03-21) + original chapel model; oculus/arched-door geometry itself is not reproducible by a facade edit |
| building/484144989 | tint 0xf5f2e8, balconies None | inferred — original catalogue (rail false); photo corroboration partial |
| building/484144971…484144958 (14 west-row buildings) | tint per original catalogue wall colour | inferred — original catalogue (owner's estimates from cited references); per-building photo attribution partial (2018 KV 108 shows the row's character: pink façade, white/cream walls, green azulejo) |
| building/484144947 (Confiança factory) | tint 0xd8907d | inferred with conflict — original catalogue pink; 2018 KV 142 shows weathered white walls; 2026 Mapillary shows construction wrap. Current colour **unknown** — integrator may drop or adjust |
| building/483134488, 483134493, 483134508, 483134509, 483134510, 483134511 | tint per catalogue (shopBase white/grey), balconies None | inferred — original catalogue (rail false); 2026 Mapillary confirms shopfront row character (LAVANDARIA etc.) |
| building/483134495, 483134492, 483134525, 483134526 | tint per catalogue | inferred — original catalogue |

Not proposed (recorded as findings): storeys/height changes (snapshot heights
differ from the original game's surveyed values, e.g. chapel 6.44 m vs 7.163 m
— needs an owner decision and behaviour-track check); balconies layouts for
rail-bearing buildings (catalogue rail material does not map soundly onto
Individual/Shared/None); lettering/signs (never invented or ported); the
recycling point and sign pole (no accepted models).

## Before-captures (1280×720, remake, existing dist build — area streams, 9 cells at every position)

All from `remake/` with `CAMERA_HEIGHT=1.75 ACTIVITY=off npm run capture -- …`:

- `.cache/remake/santacruz-before-west-east.png` — (1513,-545.5) heading 83°, west end looking east (zebra, cycle track north, chapel area)
- `.cache/remake/santacruz-before-mid-east.png` — (1616,-552.8) heading 85°
- `.cache/remake/santacruz-before-east-east.png` — (1712,-559.3) heading 86°, factory front (arched grille windows, oculus), one-way transition ahead
- `.cache/remake/santacruz-before-east-west.png` — (1712,-559.3) heading 266° (reverse)
- `.cache/remake/santacruz-before-mid-west.png` — (1616,-552.8) heading 265° (reverse: west row, towers south)
- `.cache/remake/santacruz-before-aerial.png` — (1616,-553) aerial span 78 m

Visually inspected: west-east, east-east, mid-west and aerial; all six captures
completed with the streaming assertion (9 cells) passing, so the stretch
streams in the remake.

## Missing-view requests

1. **KartaView mid-stretch frames**: sequence 3649313 photos idx 105–141
   (2018-03-22, heading ~75–95° east, positions x≈1508–1715 along the whole
   stretch) have metadata cached but no local images. Request: owner to supply
   these frames (or permit download) — they are the best dated per-building
   façade evidence for the west row and would upgrade the inferred tints.
   Similarly 3646537 idx 42–58 and 3649225 idx 287–299 (2015/2018, east of the
   stretch start of 4652).
2. **Flat (non-panorama) photos** of: the recycling point at ~(1550.6,-542)
   (south side, west end); the sign pole/bin at (1720.3,-555.6); and the
   unresolved red strip on the south edge of the carriageway near x 1690–1720
   (feature unknown — parking/loading paint or cycle facility).
3. **Perpendicular 2026 views of the north row west façades** (484144958–987,
   north side, looking south) to confirm per-building wall colours against the
   inferred catalogue tints; current Mapillary coverage looks along the street.
4. **DGT 2025 orthophoto coverage of this stretch** — cited in SANTACRUZ.md but
   no local copy covers x 1509–1732, z -544…-565 (checked `.cache/mapillary/areal*`
   indexes: zero photos in the area). Request the owner provide or permit a
   lookup if roof-row/parking-recess geometry must be verified here.

No track is blocked by these gaps: the visual audit of the stretch is complete
at the level the available evidence allows, with inferred details labelled;
the behaviour track remains open (not yet walked/driven).

## Drafted ledger record text (for the integrator to paste into `streets/progress.json`)

Copy ID and fingerprint from `node tools/street-progress.mjs "Santa Cruz"`.
All tracks left **active** — never done; street approval belongs to the owner.

- **8254** (fp 86807c3e205f75b1): visual `active`, behaviour `active`.
  notes: "Phase A 2026-12-30: west end (1509.3,-544.5)-(1527.2,-546.8) audited; chapel 484144991 facade edit proposed (verified, KV 3649313/108 + Mapillary 2026-03-21); recycling point at (1550.6,-542) has no remake model (open issue). Evidence and proposal: streets/remake-santacruz-2026-12-30.md, .cache/remake/proposals/santacruz.json. Next: Phase B integration, then continue east along 146."
- **146** (fp 599b2113f805a74b): visual `active`, behaviour `active`.
  notes: "Phase A 2026-12-30: full ID (1527.2,-546.8)-(1720.4,-560.2) audited both directions; 24 facade edits proposed for fronting buildings (inferred from original catalogue, chapel verified); cycle track id 12487 and paint already imported. Missing views: KV 3649313 idx 105-141 images, perpendicular 2026 north-row views. Next: Phase B integration."
- **18004** (fp dccbde3308646556): visual `active`, behaviour `active`.
  notes: "Phase A 2026-12-30: 2.1 m connector (1720.4,-560.2)-(1722.5,-560.4) covered by east-end captures; bin prop at (1720.3,-555.6) vs original sign pole discrepancy noted. Next: Phase B integration."
- **4652** (fp 02aeab90e29af21f): visual `active`, behaviour `active`.
  notes: "Phase A 2026-12-30: partial — first ~9 m (1722.5,-560.4)-(1731.7,-560.9) only; one-way 3.6 m section begins here. Next starting point: (1731.7,-560.9) heading east, continue along 4652 then 8134, 8510, 905."
- 8134, 8510, 905: untouched, remain unassessed.

## Remaining for Phase B (integrator)

1. Review the proposal against these notes; reject or rework unsupported edits
   (especially the factory tint, whose current colour is unknown).
2. Promote with `npm --prefix remake run world:review -- "<abs path to
   .cache/remake/proposals/santacruz.json>"`; inspect
   `git diff -- remake/world/authored/city.json` (the working copy already
   carries uncommitted owner edits — preserve them).
3. Rebuild `npm --prefix remake run world:build`; take after-captures at
   1280×720+ from both directions using the same camera positions as the
   before-captures (plus aerial), named `santacruz-after-*.png` in
   `.cache/remake/`.
4. Run `npm --prefix remake test` and `npm --prefix remake run visual`.
5. Update `streets/progress.json` with the drafted ledger text above (copy IDs
   and fingerprints from the report), rerun `node tools/street-progress.mjs`,
   and present the street to the owner for its own approval decision.
