# Rua Dom Diogo de Sousa — Phase A audit (remake street port)

Date: 2026-12-30. Phase A of `remake/street-port-playbook.md` for the stretch
around Arco da Porta Nova: road IDs **21005** (west approach), **21004**
(gateway segment), **6693** (east approach), all ledger `active/active`.
Read-only audit: no existing file was modified; proposal and captures are new
files only. This stylised reconstruction is unsuitable for navigation,
cadastral use or survey measurement.

## Scope and method

- Ledger records read via `node tools/street-progress.mjs 21005|21004|6693`
  and `streets/progress.json` (fingerprints 78a2be01be86c0e7, b75953fa6433a43d,
  1b6c523e96a74b85). Recorded NEXT ACTION: from -375.2,-25.1 on 21005 check the
  north façades beside Museu da Imagem towards 21004 against a clear
  post-construction view; verify the inner arch from 6693.
- Road polylines verified in `assets/city.json.gz` (`roads[21005]`:
  (-389.4,-22.9)→(-384.8,-23.4)→(-362,-26.8); `roads[21004]`: (-362,-26.8)→
  (-359.8,-27.1); `roads[6693]`: (-359.8,-27.1)→(-347.8,-29)→(-339.6,-30.3)→
  (-308.9,-33.8); all named "Rua Dom Diogo de Sousa"). Snapshot coordinates are
  decimetres; game frame X east, Z south.
- Graph-first rule followed (`graphify-out/graph.json` present) for source
  lookups before file reads.

## Source checks (paths, symbols, record IDs)

| What | Where | Finding |
| --- | --- | --- |
| Original gateway | `src/landmarks/landmarks.js:39` `portaNova(b,w)` | Placed at x=-360.94, z=-26.82, angle 1.526 rad. Also places street furniture (classic lamps, orange trees, planters, parasols, bench, café menu, bollards, garlands) at lines ~78–105 — deliberately **not** ported. |
| Remake adapter | `remake/portaNova.mjs` `portaNova({x,z,angle},y)` | Same placement parameters; closed extruded spandrel profile "so both approaches work with back-face culling"; weathered granite palette, no original atlas. |
| Manifest record | `remake/world/manifest.json` `portaNova` | `{"x":-360.94,"z":-26.82,"angle":1.526,"inferred":true}` — identical to the original placement. |
| Snapshot buildings | `assets/city.json.gz` `buildings[]` | 446995764 = row 5088, 104692153 = row 47, 446995765 = row 5089, 446995813 = row 5110, 473728916 = row 6031, 1257535612 = row 15081, 1257535613 = row 15082. Footprints (dm) match the frontage coordinates used in the edits. |
| Edit decoder | `remake/src/authoring.ts` `decode()` | Facade key pattern `building/<id>`; field validation (tint, finishes, balconies, frontage bays/centreRail, storeys×2.5 ≤ height). `remake/src/architecture.ts` lists: finishes, balconies (Individual/Shared/None), tiles (Cobalt/Ochre/Glazed), roofs. `centreRail` = central-bay rail at the given storey (architecture.ts:240–251, 288). |
| Capture presets | `remake/capture-options.mjs` | `arco` [-377.7,-24.4, 82, 12, WALK], `arco-return` [-344,-29.5, 261, 12, WALK], `imagem` (Museu daImagem pin), `facade` [-361.4,-24.95, 40, 4, CAMERA_HEIGHT 5.5]. |
| Ledger | `streets/progress.json` | 21005/21004/6693 all `active/active`; notes from 2026-12-23 record the south façade pass and the north-side hoarding gap. |

Original implementation code was used only as the reference for *what detail
exists*; no original code was copied into the remake.

## Evidence inventory (provider: Mapillary unless noted)

Post-construction (the previously missing clear views — **found**):

- **1054787423820395** — pano, 2026-03-21, lat 41.550128 lon -8.429602
  (game ≈ -383.9,-14.3, plaza SW of the gateway), compass 312.2°. Extracted
  views at bearings 0–75° (`.cache/refs/domdiogo-frames/v2026-b*.jpg`,
  `hi-*.jpg`). Covers the whole north façade line frontally: blue-azulejo
  building (446995764), red building with white window frames (104692153,
  Museu da Imagem), tan/brown building (446995765), then the gateway; plaza
  with café terraces and umbrellas in front.
- **31354495840830330** — pano, 2025-08-30, lat 41.550286 lon -8.429693
  (game ≈ -391.5,-31.7), compass 3.4°. Bearing ≈94° view: blue patterned
  azulejo on the west face of 446995764 at close range, gateway silhouette
  beyond.
- **1820863512115799** — pano, 2025-08-30, game ≈ -391.7,-28.6, compass
  358.7°. Bearing ≈76° view: blue azulejo corner with white-framed windows
  (446995764).

Construction period and pre-renovation (context; colours changed by the
renovation that the Feb 2025 hoarding belongs to):

- **1140527551086837** — flat, 2025-02-15, game ≈ -371.3,-29.7, h=307°. The
  known gap frame: black corrugated construction hoarding (NBR.LUX sign) on
  the north sidewalk.
- **1298140834826021** — flat, 2025-02-15, game ≈ -378.6,-24.7, h=92°. Western
  silhouette of the gateway; north side hoarding with yellow patterned tiles
  above; south side yellow building with red ironwork balconies and red
  arched doors ("unimed Tapas" lettering, not to be reproduced unverified).
- **1136986744502566** — flat, 2025-02-15, game ≈ -375.2,-25.1, h=91°. South
  side: pale plaster with arched windows and planted balcony; yellow neighbour
  with red ironwork.
- **1352334112449034** — flat, 2025-02-15, game ≈ -371.7,-26.1, h=84°. South
  side pale building and planted balcony close-up; gateway.
- **941293440959510**, **406340092017738** — flat, 2024-03-30, from the
  gateway area looking west (h≈266/256). Pre-renovation north colours (red
  building nearest the gateway, blue-azulejo building with iron balconies
  further west) and the yellow south-side building 473728916; wide calçada
  plaza with crowds. Pre-renovation — do not use for current-state colours.
- **952147783256288**, **767633825329033** — flat, 2024-03-30, from the east
  approach between the gateway piers looking west through the passage: the
  inner arch is open both ways, plaza with crowds beyond.

Downloaded frames and extracted views are kept in
`.cache/refs/domdiogo-frames/` (study only, never shipped). The Mapillary token
was read only inside commands and never printed.

## Findings per road ID

### 21005 — west approach (-389.4,-22.9 → -362,-26.8)

- **North façades (previously inferred behind hoarding) — now verified
  post-construction.** The 2025-08-30 and 2026-03-21 panos show the renovated
  north line: 446995764 blue azulejo (verified, incl. west face), 104692153
  red with white window frames — the Museu da Imagem frontage (manifest pin
  `imagem` lookAt -369.4,-30.15 sits on its front) — and 446995765 tan/ochre.
  The current uncommitted `remake/world/authored/city.json` entries for these
  three buildings match this evidence and the current render
  (`.cache/remake/domdiogo-arco-before.png`, `domdiogo-imagem-before.png`).
  **No corrections proposed.** Detail still labelled inferred: exact bay
  counts, the balcony layout on 104692153 (centre rail vs individual), the
  pediment on 446995764 (roofline not visible in the evidence), the Ochre
  tile pattern on 446995765 (pano resolution limit; Mapillary GPS ±5 m).
- **South façades — verified** per 2025-02-15 frames: 1257535612 pale plaster
  with arched surrounds and planted (shared) balcony; 473728916 yellow with
  red ironwork balconies and red arched doors. Current edits match; no
  corrections.
- Paving, kerbs and street furniture along 21005 not yet audited (plaza shows
  calçada and granite slabs in the 2024 frames); behaviour audit pending.

### 21004 — gateway segment (-362,-26.8 → -359.8,-27.1)

- Gateway placement in the remake manifest is **identical** to the original
  (`src/landmarks/landmarks.js:39`): x=-360.94, z=-26.82, angle 1.526 rad.
- Western silhouette supported by Mapillary 1298140834826021 (2025-02-15,
  h=92) and by the 2026-03-21 pano. **Dimensions and reverse (east-face)
  ornament remain inferred** — no sharp photo of the east-face crest.
- Passage open in both directions: remake captures `domdiogo-arco-before.png`
  (west approach) and `domdiogo-arco-return-before.png` (east approach) show
  the arch open; 2024-03-30 frames 952147783256288 / 767633825329033 show the
  passage open from the east looking west.

### 6693 — east approach (-359.8,-27.1 → -308.9,-33.8)

- **Inner arch from 6693 verified**: `domdiogo-arco-return-before.png`
  (arco-return preset, 1280×720) shows the east face of the arch open with the
  west approach visible through it; consistent with the adapter's closed
  spandrel profile (both approaches render with back-face culling) and with
  the 2024 photo evidence above.
- Fictional café and bookshop (446995813, 1257535613) unchanged: inferred
  upper floors, no real-world evidence claimed; venue ground floors are
  fictional by design.
- South side of the east approach (1257535613, salmon) visible in the
  arco-return capture; north side (446995813 café frontage) in
  `domdiogo-facade-before.png`.

## Existing authored edits re-verification (step 4)

| Key | Current edit | Evidence | Result |
| --- | --- | --- | --- |
| building/446995764 | blue azulejo, shared balcony, 4 storeys, 5 bays | 2025-08-30 + 2026-03-21 panos; current render | **Matches — no correction** (pediment/bay count inferred) |
| building/104692153 | red, granite shopfront, 3 storeys, centreRail 2 | 2026-03-21 pano (red + white frames); current render | **Matches — no correction** (balcony layout uncertain) |
| building/446995765 | tan/ochre, granite shopfront, 3 storeys | 2026-03-21 pano; current render | **Matches — no correction** |
| building/1257535612 | off-white, arched granite, shared balcony | 2025-02-15 frames 1136986744502566 / 1352334112449034 | **Matches — no correction** |
| building/473728916 | light yellow, arched granite & red iron, shared | 2025-02-15 frame 1298140834826021; 2024 frames | **Matches — no correction** |
| building/446995813 | pale, granite & plaster (fictional café) | fictional venue — inferred by design | Unchanged |
| building/1257535613 | tan, granite & plaster (fictional bookshop) | fictional venue — inferred by design | Unchanged |

All seven keys resolve to real snapshot building records (rows listed above).
Real lettering seen in references ("unimed Tapas" on 473728916's doors, house
numbers, NBR.LUX on the hoarding) is **not** reproduced — wording could not be
verified at sufficient zoom; omitted per the lettering rule.

## Proposal

`.cache/remake/proposals/domdiogo.json` — `{"version":1,"units":"metres",
"edits":{...}}` with the three north façade edits (446995764, 104692153,
446995765). Validated with the built decoder (`remake/dist/authoring.js`
`decode()` — accepted) and each key checked against `assets/city.json.gz`
(footprint edges match the `frontage.front` coordinates). **Note for the
integrator:** these three entries are byte-identical to the current uncommitted
`remake/world/authored/city.json` values, so promoting them is a no-op merge;
the value of this proposal is the dated evidence trail recorded here. If the
owner's WIP is kept as-is, record the evidence in the ledger instead of
re-promoting.

## Missing-view requests (explicit)

1. **North façades beside Museu da Imagem, detail level** — street: Rua Dom
   Diogo de Sousa; stretch: x -385 to -362, north side; side: north (façades
   facing south); direction: from the street/plaza looking north; feature:
   sharp ground-level post-construction photo (owner photo or Mapillary flat
   photo dated after 2025-08) to confirm bay counts, the balcony layout on
   104692153 (centre rail vs individual), the pediment on 446995764 and the
   Ochre tile pattern on 446995765. The 2026-03-21 pano verifies colours and
   finishes but is motion-blurred at detail level. **Does not block the
   visual track** — colours/finishes are verified; the affected details stay
   labelled inferred.
2. **Arco da Porta Nova east (reverse) face** — street: Rua Dom Diogo de
   Sousa / 6693; side: east face of the gateway; direction: from the east
   approach looking west; feature: crest and ornament above the arch.
   Currently inferred; 2024 frames show the piers only.
3. **Gateway plaza furniture/terraces** — street: Rua Dom Diogo de Sousa,
   plaza around the gateway; feature: clear view of lamps, benches, bollards,
   café terraces/umbrellas. The original game places classic lamps, orange
   trees, planters, parasols, a bench, bollards, a café menu and garlands
   around the gateway (`src/landmarks/landmarks.js` ~78–105); the remake
   adapter intentionally omits them. Any prop edits would also need accepted
   models only (bench, bin, bollard, tree, lamp, classicLamp).

## Before-captures (1280×720, taken 2026-12-30, dist build 2026-12-30 16:06)

- `.cache/remake/domdiogo-arco-before.png` — arco preset, west approach →
  gateway; north side left (blue azulejo, red museum, ochre), south side right
  (pale plaster + planted balcony, yellow + red ironwork).
- `.cache/remake/domdiogo-arco-return-before.png` — arco-return preset, east
  approach 6693 → inner arch; passage open through to the west.
- `.cache/remake/domdiogo-imagem-before.png` — imagem preset, street level at
  (-370,-24.4) looking north at the Museu da Imagem frontage.
- `.cache/remake/domdiogo-facade-before.png` — facade preset near the gateway
  looking NE along the east approach north side (café frontage).

## Drafted ledger record text (for the integrator to paste — NOT applied)

States stay `active`; nothing is marked done. Suggested `next` for the batch:
"Phase B: review and promote `.cache/remake/proposals/domdiogo.json` (no-op if
the WIP city.json entries are kept), rebuild, take after-captures with the arco
and arco-return presets, run tests; then audit paving/kerbs and street
furniture on 21005 and the behaviour tracks."

- **21005** (fp 78a2be01be86c0e7) — visual: active; behaviour: active.
  Draft notes: "2026-12-30 Phase A. North façades beside Museu da Imagem now
  verified post-construction: Mapillary 1054787423820395 (2026-03-21, pano
  from -383.9,-14.3, bearings 0-75°) and 31354495840830330 / 1820863512115799
  (2025-08-30) show 446995764 blue azulejo, 104692153 red (museum), 446995765
  tan/ochre; current city.json edits match, no corrections. South side
  re-verified against 1136986744502566 / 1352334112449034 / 1298140834826021
  (2025-02-15). Proposal .cache/remake/proposals/domdiogo.json (identical to
  current WIP entries); before-captures .cache/remake/domdiogo-*.png
  (1280x720). Details still inferred: bay counts, 104692153 balcony layout,
  446995764 pediment, 446995765 tile pattern. Missing-view requests: sharp
  post-construction north façade photo; plaza furniture view. Paving/kerbs,
  furniture and behaviour audit pending. See
  streets/remake-domdiogo-2026-12-30.md."
- **21004** (fp b75953fa6433a43d) — visual: active; behaviour: active.
  Draft notes: "2026-12-30 Phase A. Gateway placement identical to original
  (src/landmarks/landmarks.js:39 = manifest portaNova record: -360.94,-26.82,
  1.526 rad). Western silhouette per Mapillary 1298140834826021 (2025-02-15,
  h=92) and 2026-03-21 pano; dimensions and reverse ornament still inferred.
  Passage open both approaches (domdiogo-arco-before.png,
  domdiogo-arco-return-before.png; 2024-03-30 frames 952147783256288,
  767633825329033). Missing view: east-face crest/ornament from 6693. See
  streets/remake-domdiogo-2026-12-30.md."
- **6693** (fp 1b6c523e96a74b85) — visual: active; behaviour: active.
  Draft notes: "2026-12-30 Phase A. Inner arch from 6693 verified: arco-return
  capture shows the east face open through to the west approach; adapter
  extrudes a closed spandrel profile for both approaches. Fictional café and
  bookshop (446995813, 1257535613) unchanged, upper floors inferred. East
  approach paving/furniture and behaviour audit pending. See
  streets/remake-domdiogo-2026-12-30.md."

## What remains for Phase B

1. Integrator reviews the proposal against this note (edits are identical to
   the current WIP city.json — decide keep-as-is vs re-promote).
2. If promoted: `npm --prefix remake run world:review -- <abs path>`, inspect
   `git diff -- remake/world/authored/city.json`.
3. Rebuild `npm --prefix remake run world:build`, then after-captures at
   1280×720+ with the `arco`, `arco-return`, `imagem` and `facade` presets
   (domdiogo-prefixed names), both approaches plus the inner arch.
4. `npm --prefix remake test` and `npm --prefix remake run visual`.
5. Update `streets/progress.json` (copy ID + fingerprint from
   `node tools/street-progress.mjs`), paste the drafted notes above, rerun the
   report.
6. Present the street to the owner; only the owner approves, and only then may
   tracks move to `review`/`done` with a `userApproval` record.
7. Open audit items for a later pass: paving/kerbs and street furniture on
   21005/6693, behaviour tracks, detail-level confirmation of the north
   façades (missing-view request 1), gateway reverse ornament (request 2).
