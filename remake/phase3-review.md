# Phase 3 · City and exploration

**29 December 2026 · Awaiting owner review.** Earlier offline runs of
[roam](test/browser/roam-browser.mjs), [station](test/browser/station-browser.mjs),
[exploration](test/browser/exploration-browser.mjs) and [axis](test/browser/axis-browser.mjs) passed.
Final verification of the combined build is pending. The
[roadmap](../REMAKE.md#phase-3--city-and-exploration) records 3.1 as complete.

| Playable check | Evidence and limits |
| --- | --- |
| 3.1 Clock and café | The [clock suite](test/browser/clock-browser.mjs) covers the HUD, opening at 08:00, closing at 18:00, waiting overnight, pause, reload and migration of a Phase 2 save with paid orders. No fresh clock result is recorded here. |
| 3.2 Centre walk | Roam reached Sé and Praça da República from Arco da Porta Nova with GPS hidden, then doubled back and turned off towards Praça Municipal. Scripted turns leave landmark recognition and wayfinding for player review. |
| 3.3 Map and detours | Axis checked search, categories, pan, zoom, minimap rotation and turn guidance. Roam kept the café pin through a detour and cleared GPS at the doorway. Compare both maps with the street at each turn. |
| 3.4 District connection | Station walked from the arch via Largo da Estação to Rotunda Estação I and back with a separate waypoint each way. Exploration drove the northern approach. This covers one corridor. Transport markers identify places only. Players cannot board buses or trains. |
| 3.5 Longer trip | Exploration parked the Ria near the station, continued on foot and returned through the arch with the car still parked, without a job or fast travel. After flying east and back, the player landed at the starting position with the same building count and walked again. This samples one flight path and landing. Full-city streaming and collision remain open. |

## Repeat the trip

Open `remake/dist/index.html` offline in a fresh browser profile. Choose **New Game**.
Leave the guided walk and delivery off. Use **T** to cycle traffic to Off for the
scripted conditions. Walk with **WASD** and drag to look around.

1. From Arco da Porta Nova follow Rua Dom Diogo de Sousa towards Sé and Praça da República. Leave GPS off. Double back and find Praça Municipal by a side street. Note where you lose sight of a landmark or cannot distinguish two turns.
2. Press **M**, filter venues, search for `cafe` and choose **Set waypoint**. Walk away first, then approach from another junction. Check the minimap against the full map and confirm arrival at the café door. Use **Esc** to wait until closing, then opening. Check the clock stays still on pause and resumes at the saved time after reload.
3. Find the **P** marker for the Ria. Press **E** beside a door. Drive around the north side of the centre towards Largo da Estação. Use **W/S** for forward and reverse, **A/D** to steer and **Space** to brake. Stop and press **E** to park. Walk to Rotunda Estação I, then return via Campo das Hortas and the arch. Leave the car behind.
4. From the arch, repeat the walk with **M** → **Transport** → **Rotunda Estação I**. Pin **Arco da Porta Nova** for the return. Check that guidance clears at each destination and compare the approaches in both directions.
5. Press **F** to fly east across the centre, then return. Use **Q/E** to descend or climb. Press **F** over clear ground to land. Check for missing ground or façades, walk up to a wall to check collision and walk through the café door both ways.

The route suites use scripted movement and controlled frame timing. Station and
exploration also disable post-processing. These runs do not establish frame
rates or behaviour in traffic. Review `roam-*.png` and `axis-*.png` in
`.cache/remake/` alongside the live trip. [Street audits](../STREETS.md)
require separate reference checks and explicit owner approval. No street
approval changes here.
