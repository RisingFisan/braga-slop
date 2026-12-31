# Phase 3 mall corridors, 31 December 2026

Corridor audit connecting the city centre to Braga Parque, Minho Center and
Nova Arcada. Remake only; original approvals are unchanged. The map is
stylised and unsuitable for navigation or measurement.

## Scope

This batch covers the pedestrian approaches and entrance anchors for the
three Phase 3 shopping centres. It does not close any street record; all
covered roads remain in their current ledger state.

## Entrance anchors (tested walkable)

All anchors are defined in `remake/test/fixtures/mallApproaches.mjs` and verified by
`remake/test/phase3Malls.test.mjs`. Each anchor was
walked outside-to-inside-to-outside using the same collision layers as the
viewer (ground walls outside the gallery ring, gallery floor walls inside).

| Anchor | Frame | Local (u,v) | World (x,z) | Level | Source record |
|---|---|---|---|---|---|
| Braga Parque main (west) portal | site | (0, -5.6) | (1524.34, -804.17) | 0 | `54735f4:src/world/sites/bragaParque.js` perimeter() edge 0 |
| Braga Parque north exit (upper) | plan | (62, -197.3) | (1563.88, -1005.53) | 1 | `54735f4:src/world/sites/bragaParque.js` perimeter() edge 18 + parqueMove() |
| Minho Center north entrance | site | (0, 0) | (1972.20, 960.20) | 0 | `54735f4:src/world/sites/minhocenter.js` entries[0] |
| Minho Center south entrance | site | (117.46, 1.254) | (1988.07, 1076.59) | 0 | `54735f4:src/world/sites/minhocenter.js` entries[1] |
| Nova Arcada main entrance | site | (0, 0) | (-429.25, -3202.65) | 0 | `54735f4:src/landmarks/nova.js` entrance() + `src/world/sites/nova.js` edge 5 |

### Frame conventions

- **Site frame**: `frame(site.x, site.z, site.angle)` from the manifest
  commercial record. Used by `commercial.mjs` for exterior door placement
  and by the existing `malls.test.mjs` entry checks.
- **Plan frame**: site frame plus `plan.origin` offset and `plan.rotation`.
  Used by `bragaNorthExit.mjs` and `mallGeometry.mjs` for interior layout.
  Only the Braga Parque north exit uses the plan frame; its plan origin is
  [0,0] with rotation -π/2.

## Corridor approaches and road IDs

### Braga Parque main portal

Roads: 15706, 8235, 8240, 15707, 8239 (Avenida Padre Júlio Fragata).
Approach: east along the Fragata pavement, then across the forecourt to the
west portal. The manifest walk preset ends at (1513.28, -803.235); the
portal threshold is at (1524.34, -804.17).

- Inferred: the forecourt diagonal from (1493, -820) to the portal has no
  dated street-level reference. The site grade fits the terrain.

### Braga Parque north exit (upper level)

Roads: 450 (Rua Padre Roberto Maciel), 14639, 14642, 14640 (footways),
15708 (Rua Luis Soares Barbosa).
Approach: north from Rua Padre Roberto Maciel via footway 14642/14639 to the
upper landing at (1563.88, -1005.53). The exterior landing grade is fitted
by `applyNorthExitGrade()` in `bragaNorthExit.mjs`.

- Inferred: the landing approach beyond plan-frame v=-190 uses the fitted
  northExit grade; exterior stair geometry is inferred from the original
  `parqueGrade()` ramp parameters.

### Minho Center north entrance

Roads: 16839 (Avenida Robert Smith), 13532, 13533 (roundabout links), 2630,
7036, 13529, 7028 (roundabout ring), 2633, 207, 15807 (avenue arms).
Approach: from Avenida Robert Smith at (1993.3, 896.9) west along 16839 to
the zebra at (1976.5, 898.8), across the roundabout island via 13532 and
13533, then south to the north entrance at (1972.20, 960.20).

- Crossings: zebra on 16839 at (1976.5, 898.8); roundabout edges on 13532
  at (1958.1, 898.2) and 13533 at (1940.4, 918.4).
- Inferred: the roundabout island crossing follows the manifest refuge and
  verge paving (see `minhoVerges.mjs`); signal timing is not modelled.

### Minho Center south entrance

Roads: 13527, 2631 (P-1 entry/exit), 13526, 4287 (garage verge), 17696,
17697 (exterior stair).
Approach: from the garage verge at (1932.8, 927.5) via 13527 to the P-1
entry, then up the exterior stair 17696/17697 to the south entrance terrace
at (1988.07, 1076.59).

- Crossings: garage entry on 13527 at (1940.2, 934.0); stair foot on 17696
  at (1953.9, 927.2).
- Inferred: exterior stair tread geometry follows the original `walks[]`
  banks; P-1 portal widths are stylised.

### Nova Arcada main entrance

Roads: 7606 (ring road), 11803, 11804, 11805 (footways), 7603, 7604
(service roads).
Approach: from the ring road at (-434.1, -3225.7) via footways 11803-11805
to the main entrance at (-429.25, -3202.65). The manifest walk preset ends
at (-434.634, -3211.077).

- Crossings: service road 7606 at (-444.7, -3240.8).
- Inferred: the final diagonal from the footway to the entrance steps
  crosses the apron; the original `entrance()` steps are fitted to the
  remake terrain.

## Checks run

- `node --test test/phase3Malls.test.mjs`: Passed. Covers anchor
  coordinates against original records, bidirectional walkability at each
  anchor, Minho roundabout crossing route, corridor road ID validity,
  corridor endpoint proximity and frame consistency.
- Original records verified via `git show 54735f4:` for
  `src/world/sites/bragaParque.js`, `src/world/sites/minhocenter.js`,
  `src/world/sites/nova.js`, `src/landmarks/nova.js`,
  `src/landmarks/minhocenter.js`, `src/landmarks/shopping.js`.
- Road inventory checked against `assets/city.json.gz` via
  `tools/street-progress.mjs` and direct snapshot reads.

## Missing views and open items

- **Braga Parque forecourt**: no dated street-level reference covers the
  diagonal from Avenida Padre Júlio Fragata to the west portal. Request
  owner photos of the forecourt paving, kerbs and planting.
- **Braga Parque north landing**: the exterior stair from Rua Padre Roberto
  Maciel to the upper landing needs reference imagery to verify tread count,
  handrail style and landing dimensions.
- **Minho roundabout island crossing**: the pedestrian path across the
  island between 13532 and 13533 follows the manifest refuge; no dated
  reference shows the exact Desire line. Look online for a pedestrian-level view.
- **Minho south exterior stair**: tread geometry is inferred from the
  original `walks[]` banks. Look online for a close-up of the stair from the P-1
  level.
- **Nova Arcada apron crossing**: the diagonal from footway 11805 to the
  entrance steps has no dated reference. Look online for a view of the apron paving
  and any kerb line.
- **Lettering**: no new in-world lettering was added. Existing tenant
  wordmarks remain as previously verified.

## Files

- `remake/test/fixtures/mallApproaches.mjs` — anchor definitions, frame helpers,
  corridor approaches.
- `remake/test/phase3Malls.test.mjs` — entrance regression tests.
- `.cache/remake/phase3-malls.json` — proposed city edits (prop placements
  along the corridors; not yet promoted).
