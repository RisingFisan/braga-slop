# Phase 2 acceptance review

**23 December 2026 · Closed by owner decision.** All 97 unit tests, the offline build and the three Phase 2 browser checks passed. The Standard traffic delivery also passed with normal browser timing using `npm --prefix remake run test:delivery -- --traffic --realtime`. Phase 3 is active.

The [playable centre criteria](../REMAKE.md#phase-2--playable-centre) cover a continuous trip and a separate save and resume check. Street appearance and approvals are tracked separately.

## Reproduce the checks

Run `npm --prefix remake run test:phase2` from the repository root. This builds once, runs the unit tests and opens the offline game in disposable browser profiles. The browser tests send movement keys and pointer input. They use the route data to steer and check the visible HUD, player state and saved progress.

| Milestone | Evidence |
| --- | --- |
| 2.1 Centre route | The [continuous trip](test/browser/delivery-browser.mjs) starts from New Game. It checks each objective and GPS label from Arco da Porta Nova through Sé de Braga and Praça da República to Avenida da Liberdade. The player returns to Praça Municipal, collects the beans, boards the Ria, drives the loop, parks and walks into the café on Rua Dom Diogo de Sousa before the first reload. |
| 2.2 Player interface | The [menu suite](test/browser/axis-browser.mjs) exercises pause, resume, return to menu, cancellation of a reset and starting over. The trip checks the visible pickup, boarding, parking and handoff prompts. |
| 2.3 Navigation | The menu suite searches for Sé without accents, sets and clears a waypoint and checks GPS rotation. The [delivery tests](test/delivery.test.mjs) check the entrance and counter targets. The browser replays the final walk with a shifted entrance, then blocks the approach and checks the map, GPS, prompt and payment. |
| 2.4 Café delivery | The Standard traffic run checks for pedestrians and cars. Completing the loop and parking unlock service. Pressing E twice at the counter earns €12 once. The [centre path tests](test/centre.test.mjs) check the walking and driving lines against buildings and street furniture. |
| 2.5 Persistence | The shorter delivery reloads after collection, after parking and after payment. The continuous trip checks Continue after payment. Settings survive a reset. The original game's save keys stay separate. |

## Scope and limitations

The continuous trip uses empty streets. The separate Standard traffic run uses 50 ms animation steps to make junction timing repeatable. Both follow known paths. They cannot establish that an unfamiliar player will find every turn or that every traffic sequence clears. For a manual check, follow the lavender arrow with default activity, then cancel a second order and continue exploring.

The café order is fictional. The four stops mark positions in a stylised district. Detailed landmark reconstruction, street approvals and survey accuracy are outside this review. The [Phase 3 roadmap](../REMAKE.md#phase-3--city-and-exploration) prioritises city exploration and the map.
