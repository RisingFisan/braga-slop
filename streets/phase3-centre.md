# Phase 3 · Historic centre corridor, 31 December 2026

Remake-only audit for the Phase 3 historic centre route: Arco da Porta Nova
via Rua Dom Diogo de Sousa, Sé, Praça da República and Avenida Central to
BragaShopping. The original game approvals are unchanged. This stylised
reconstruction is unsuitable for navigation, cadastral use or survey
measurement.

## Scope

This pass covers the pedestrian corridor connecting the historic centre
landmarks and the approach to BragaShopping on Avenida Central. It does not
close any street record; all covered roads remain in their current ledger
state. Facade, silhouette and paving evidence is drawn from the existing
world guides (`remake/world/paving.md`, `se.md`, `souto.md`, `arcada.md`,
`municipal.md`) and the original 54735f4 source records.

## Landmark frames and approach probes

All anchors are defined in `remake/test/fixtures/centreApproaches.mjs` and verified by
`remake/test/phase3-centre.test.mjs`.

| Anchor | Frame | Local (u,v) | World (x,z) | Source record |
|---|---|---|---|---|
| Arco da Porta Nova (west) | site | (0, 6) | (-360.94, -26.82) + frame offset | `54735f4:src/landmarks/landmarks.js` portaNova(b,w) + manifest portaNova |
| Arco da Porta Nova (east) | site | (0, -6) | (-360.94, -26.82) + frame offset | `54735f4:src/landmarks/landmarks.js` portaNova(b,w) + manifest portaNova |
| Sé west front | site | (0, 8) | (-201.164, 10.677) + frame offset | `54735f4:src/landmarks/landmarks.js` cathedral(b,w) + manifest cathedral |
| Praça da República fountain | site | (0, 12) | (159.36, -154.94) + frame offset | manifest republica + `shared/world/sites/republica.js` fountain |
| Arcada gallery | site | (0, 4) | (126.27, -165.35) + frame offset | `54735f4:src/landmarks/squares.js` arcade(b,w) + manifest arcada |
| BragaShopping Avenida Central | site | (0, 6) | (234.65, -206.45) + frame offset | `54735f4:src/landmarks/central.js` shopping(b,w) edge 23 + manifest commercial |

### Source checks (paths, symbols, record IDs verified)

| What | Where | Finding |
| --- | --- | --- |
| Original gateway | `54735f4:src/landmarks/landmarks.js:39` `portaNova(b,w)` | Placed at x=-360.94, z=-26.82, angle 1.526 rad. Street furniture (lamps, trees, planters, parasols, bench, bollards, café menu, garlands) at lines ~78–105 deliberately not ported. |
| Remake gateway adapter | `remake/sites/portaNova.mjs` `portaNova({x,z,angle},y)` | Same placement; closed extruded spandrel profile for back-face culling; weathered granite palette. Finial pole offset from original (.256,0) to (.217,.134) — labelled inferred, no evidence to resolve. |
| Original cathedral | `54735f4:src/landmarks/landmarks.js:203` `cathedral(b,w)` | Placed at x=-201.164, z=10.677, angle 1.366 rad. Front steps rise to ~0.30 m over 3 steps. Gate bars: 11 vertical bars at fixed .177 m spacing. |
| Remake cathedral adapter | `remake/sites/cathedral.mjs` `cathedral({x,z,angle},y)` | Same placement. Front steps lowered to ~0.13 m max (comment: "Keep the walkable apron within one low step of the level forecourt"). Gate bars redistributed across full span with added collision block. Lower statue z-position changed from .25 to .394. |
| Original Arcada | `54735f4:src/landmarks/squares.js` `arcade(b,w)` | Placed at x=126.27, z=-165.35, angle -2.172 rad. |
| Remake Arcada adapter | `remake/sites/arcada.mjs` `arcada({x,z,angle},y)` | Same placement; closed arch profiles for back-face culling; 25 ground obstacle blocks. |
| Original BragaShopping | `54735f4:src/landmarks/central.js` `shopping(b,w)` | Building 121590171 edge 23, two door pairs, no interior. Placed at x=234.65, z=-206.45, angle -0.0774 rad. |
| Remake BragaShopping adapter | `remake/sites/commercial.mjs` `bragashopping(b,site,rings,y)` | Same placement; opens two lanes around the original central column; interior levels inferred (see BRAGASHOPPING-HANDOFF.md). |
| Original República fountain | `54735f4:src/landmarks/squares.js` `jets(b,w)` + `shared/world/sites/republica.js` | Fountain at x=159.36, z=-154.94, inner=9.23, outer=9.59, rim=.49, water=.466. |
| Remake República adapter | `remake/sites/republica.mjs` `republica({x,z,angle},y)` | Same fountain parameters; static spray highlights replace animated particles; entire pool blocked for collision. |
| Manifest centre walk | `remake/world/manifest.json` `centre.walk` | 21-point polyline from (-377.7,-24.4) through the arch, Sé, Rua do Souto, A Brasileira to the República fountain loop and back toward Theatro Circo. |

## Corridor approaches and road IDs

### Arco da Porta Nova to Sé

Roads: 21005, 21004, 6693, 17691, 17690, 9974, 9975, 16607, 1448.
Route: west approach through the arch, east along Rua Dom Diogo de Sousa,
then north on Rua Dom Paio Mendes to the Sé west front. Follows manifest
`centre.walk[0..6]`.

- Inferred: the turn from Rua Dom Diogo de Sousa onto Rua Dom Paio Mendes
  at (-295, 40.6) follows the manifest centre.walk; the exact crossing
  treatment at the Rua Dom Frei Caetano Brandão junction is not separately
  modelled.

### Sé to Praça da República

Roads: 11323, 9975, 1555, 16754, 330, 307, 16753, 9980, 8774, 8772.
Route: from Sé east on Rua do Cabido, through Rua do Souto past Largo do
Paço and A Brasileira, then southeast to the Praça da República fountain
loop. Follows manifest `centre.walk[6..17]`.

- Inferred: the diagonal from A Brasileira (115.8, -98.8) to the Arcada
  approach (143.2, -118.6) follows the manifest centre.walk; the exact
  footway alignment across the square edge is inferred from the mapped paths.

### Praça da República to BragaShopping

Follow the actual `historic` stops via Avenida Central. The fitted connection
uses 8785, 9691 and 8790. See [route evidence](phase3-walks.md) for the
bandstand, source photographs, GPS bends and remaining crossing work.

## Checks and limits

The centre fixture checks source placements, the gateway piers, the fountain
and the furniture around the walk. The live route test uses real input and
streamed collision. The map pin is the original exterior viewpoint. The
centre draft of 41 additional props lacks placement evidence and was not
applied. Keep the existing street approvals unchanged.
