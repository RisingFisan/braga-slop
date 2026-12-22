# Phase 1 acceptance review

**Engineering recommendation — proceed to the Phase 2 delivery slice.** The city tools meet the [Phase 1 exit check](../REMAKE.md#production-sequence) in the playable district. The [original feature inventory](feature-inventory.md) records proposed migration decisions and playable checks, including all 22 jobs. This review leaves street and milestone approvals with the owner.

## Evidence

| Check | Result and reproduction |
| --- | --- |
| One edit updates the whole entrance | [Authoring test](test/authoring.test.mjs) shifts a 1.2 m doorway by 0.6 m. Eye-height rays through the mesh, walker clearance and the route threshold move together through undo, redo and a fresh projection from exported edits. |
| Independent destinations | [Venue suite](venue-browser.mjs) changes the bookshop across Rua Dom Diogo de Sousa, preserves the café route, walks up the steps, leaves the district, returns and reloads. [Editor suite](editor-browser.mjs) checks the café and keeps both façade and road edits in one export. |
| Reimport preserves edits | [World suite](world-browser.mjs) promotes a reviewed café change in a temporary world. Nine cells change. A separate browser draft moves its door. The old approach stops at the jamb. A clean import rebuilds 396 cells, preserves reviewed cell versions and restores the draft route and editor value on reload. Walking through the new opening succeeds. |
| Source geometry changes | [Reconciliation tests](test/reconcile.test.mjs) cover row churn, moves, splits and reversals. [Venue tests](test/venue.test.mjs) check rotated rings and changed frontages. Ambiguities require review. The clean browser import uses the current snapshot. Changed geometry is tested with controlled fixtures. |
| Junctions and seams | [Kerb](test/kerbs.test.mjs) and [pavement](test/pavement.test.mjs) tests cover mitres, openings, road surfaces, walking and driving lines, both cell owners, undo and geometry disposal. The editor suite exercises Rua de Santa Margarida. |
| Editor and furniture | [Placement suite](placement-browser.mjs) checks a local reference overlay, placement, rotation, movement, picking, removal, history and collision after reload. [Architecture tests](test/architecture.test.mjs) check façade finishes and roof geometry. |
| Offline launch and travel | The [browser runner](browser-tests.mjs) exercises ten suites including activity, walking, driving, district streaming, underpass and interiors. The original profile remains separate from the remake editor key. |

Run `npm --prefix remake run verify` from the repository root. The review run passed all ten browser suites. The final unit run passed 79 tests including the new geometry and [inventory](test/inventory.test.mjs) checks. Test exports and temporary world copies stay in the ignored cache.

## Next playable proof

1. Connect the existing café service point to a delivery prompt and map destination. Make both read the same venue ID and edited route. Hide unreachable prompts when a prop blocks the approach.
2. Let the player collect an order, enter a stopped vehicle, park on the centre loop and finish on foot. Keep free roam available from every job stage.
3. Save and resume before and after payment in an isolated remake profile. Check that a reload cannot duplicate the reward. Repeat after moving the entrance.

The current walking link checks a short connection from a nearby foot lane to a counter. Citywide navigation, NPC deliveries, a playable wallet and original-save import remain open. WebGPU, integrated-GPU measurements and long-session validation remain separate work. The fictional interiors and inferred streets are unsuitable for real navigation.
