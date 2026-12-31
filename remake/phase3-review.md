# Phase 3 · City and exploration

**31 December 2026 · Awaiting owner review.** Open the map and choose
one of seven routes. Select a stop, optionally reverse the list, then set
the waypoint. Run `npm --prefix remake run test:routes` to walk the routes
in both directions. The long checks use fixed simulation steps with
activity off. The shorter map check covers ordering, handover, category
search and cancellation. The [route notes](../streets/phase3-walks.md)
record the checked sources, clearance fixes and inferred details.

| Playable check | Evidence and limits |
| --- | --- |
| 3.1 Clock and café | The [clock suite](test/browser/clock-browser.mjs) passed for the HUD, opening at 08:00, closing at 18:00, waiting overnight, pause, reload and migration of a Phase 2 save with paid orders. |
| 3.2 Centre walk | The historic route passes the arch, Sé, Paço, keep, Arcada, República, Avenida Central and BragaShopping. The bandstand marks the gardens. The route crosses both carriageways to the shopping centre. The [southbound tunnel](../streets/phase3-central-tunnel.md) is drivable from the frontage to Avenida da Liberdade. The browser check samples the actual lights by day and at night. Unaided recognition is still for player review. |
| 3.3 Map and detours | The overview adds a scale, 16 district names, category colours, shopping-centre filtering and reversible route previews. GPS advances between stops. Driving to an off-road pin ends with a walking prompt. |
| 3.4 District connections | Walks connect the centre with Parque da Ponte, Braga Parque, the station, Nova Arcada and Minho Center. The hill walk runs from the campus via Bom Jesus to Sameiro. The indoor threshold tests cover five entrances independently. Transport markers identify places only. |
| 3.5 Longer trips | The [station trips](../streets/phase3-station.md) cover parking and two walks back. The Quiet traffic drive passes Rua Dom Paio Mendes, parks and reaches the GPS marker on foot. The walk back via Campo das Hortas passed. Standard traffic also passed a drive to station parking and the separate café delivery. The return drive has GPS and clearance coverage only. The continuous flight test checks ten landings and walking after touchdown. These samples cover specific routes and leave the rest of the city open for exploration. |

## Offline startup

The street and finish textures now bake in parallel while the city starts.
The offline build embeds both workers and retains the local generators for
fallback. Three fresh 1080p WebGPU launches on the local AMD RDNA 2 device
took 2795, 2740 and 2827 ms. The three-second stretch target was met on
this sample. Other devices and concurrent workloads can vary.

## Repeat the trip

Open `remake/dist/index.html` offline in a fresh browser profile. Choose **New Game**.
Leave the guided walk and delivery off. Use **T** to select Quiet traffic for the station trip or Off for the itinerary walks. Walk with **WASD** and drag to look around.

1. From Arco da Porta Nova follow Rua Dom Diogo de Sousa towards Sé and Praça da República. Leave GPS off. Double back and find Praça Municipal by a side street. Note where you lose sight of a landmark or cannot distinguish two turns.
2. Press **M**, filter venues, search for `cafe` and choose **Set waypoint**. Walk away first, then approach from another junction. Check the minimap against the full map and confirm arrival at the café door. Use **Esc** to wait until closing, then opening. Check the clock stays still on pause and resumes at the saved time after reload.
3. Find the **P** marker for the Ria. Press **E** beside a door. Drive around the north side of the centre towards Largo da Estação. Use **W/S** for forward and reverse, **A/D** to steer and **Space** to brake. Stop and press **E** to park. Walk to Rotunda Estação I, then return via Campo das Hortas and the arch. Leave the car behind.
4. From the arch, repeat the walk with **M** → **Transport** → **Rotunda Estação I**. Pin **Arco da Porta Nova** for the return. Check that guidance clears at each destination and compare the approaches in both directions.
5. Press **F** to fly east across the centre, then return. Use **Q/E** to descend or climb. Press **F** over clear ground to land. Check for missing ground or façades, walk up to a wall to check collision and walk through the café door both ways.

The route suites use scripted movement and controlled frame timing. Station and
exploration also disable post-processing. Performance and traffic conditions can vary outside these trips. Review `roam-*.png` and `axis-*.png` in
`.cache/remake/` alongside the live trip. [Street audits](../STREETS.md)
require separate reference checks and explicit owner approval. No street
approval changes here.
