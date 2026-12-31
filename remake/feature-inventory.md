# Original feature inventory

This is a proposed migration plan for the [original game](../README.md), checked against its [job guide](../LANDMARKS.md#jobs-in-braga), [contracts](../src/jobs/contracts.js), [profile](../src/progress/profile.js) and source modules. A decision describes the intended player experience. The last column is a playable acceptance test, including for features that have no remake implementation yet.

**Retained** keeps the original behaviour. **Redesigned** keeps the goal and changes how it works. **Deferred** waits for a named dependency. **Retired** removes an old approach. The original game and saves remain available.

## Exploration, controls and travel

| Feature | Decision and reason | Playable test |
| --- | --- | --- |
| Offline play | Retained for local distribution | Disconnect, open the extracted build, leave the starting cells and return. Repeat with the portable file alone. |
| Walking, sprint and camera | Retained for street exploration | Sprint across a seam, stop at a wall, turn and switch between first and third person without clipping. |
| Free roam | Retained as an independent mode | Leave an active job and revisit a venue without a job marker or reward. |
| Jump, vault, climb and vehicle roofs | Deferred until height-aware collision supports landing surfaces | Vault a narrow rail, climb a thick wall, walk across a parked car and step off safely. |
| Swimming and beaches | Deferred until water depth and shore transitions stream | Enter the water at Parque da Ponte, swim back to shore and visit the beach at Prado. |
| Personal flight | Redesigned around streamed coverage and safe landing | Boost out and back, reject a blocked landing, land on clear ground. Test roof landing separately once elevated surfaces exist. |
| Mouse, keyboard and camera preferences | Redesigned to separate editing from play | Switch drag and captured look, zoom, look back while driving and close a panel without moving. |
| Touch | Deferred until the desktop interaction loop settles | Walk, turn, collect a parcel, pinch the map and board a vehicle without a keyboard. |
| Controller, prompts and vibration | Deferred until actions have stable bindings | Complete pickup and parking with a pad, navigate menus, disable rumble and check optional DualSense USB feedback on supported hardware. |
| Map, minimap, search, pins and discovery | Redesigned in Phase 2.3 around stable destinations and live doors | Find Sé by name, pin a venue, move its door and check map, route, visited marker and restored job target. |
| Fast travel and recovery | Redesigned to wait for ground and collision. Fast travel is due by the end of Phase 4 | Travel to an unloaded district, recover a stuck car and reject shortcuts during a timed or passenger job. |
| Braga landmarks | Retained as outdoor visits across the extended district | Search for a sight, follow its GPS route and return after the area unloads. |
| Featured streets and directories | Deferred until street and venue reviews | Search a street alias and find a tenant by category and floor. |
| TecMaia and offices | Retired from the remake at the owner’s request | Minho Center remains a Braga destination, with no transfer to Maia. |

## Vehicles, venues and city life

| Feature | Decision and reason | Playable test |
| --- | --- | --- |
| Cars, vans, entry, parking and recovery | Redesigned for a continuous trip | Enter a nearby stopped car, brake, reverse, park and exit on clear pavement. Return and enter the same car. Repeat with a van when available. |
| Garage, purchases, paint and vehicle marker | Deferred until ownership and wallet saves exist | Buy and repaint a car, reload, spawn it in a clear bay and locate it on the map. |
| Motorcycles, bicycles and kick scooters | Deferred for distinct handling and rider poses | Ride each through a bend, pedal faster on the bicycle and dismount beside a kerb. |
| Horn, bell, lights, cockpit and doors | Deferred for vehicle-specific controls | Change view, use lights at night, sound the horn or bell and operate bus doors while stopped. |
| Fuel and charging | Deferred until persistent vehicles exist | Stop at the correct pump or charger, pay once and reload the new level. |
| Helicopter | Deferred for rotorcraft handling | Take off, strafe and land level before exiting. |
| Train and funicular | Deferred until passenger transfers exist | Ride Braga to Ferreiros and back, then ride Bom Jesus both ways. Check disembarkation and control. |
| Ambient people, cars and parking | Redesigned for bounded local simulation | Switch activity levels, watch a car yield, leave and return. Parked cars stay put and actors do not duplicate. |
| Buses and boarding | Redesigned around scheduled trips in Phase 4 | Stop on the correct side, open doors, wait for boarding and check a delayed arrival. |
| Walk-in venues, counters and tenants | Redesigned around shared approach and service points | Move a door, enter on foot, select a tenant, use its counter and exit. Cars stay outside. |
| Food, shopping, kiosks, seating and energy | Deferred until transactions persist | Order at a kiosk, sit, finish the order and verify one debit and one energy update. |
| Hotels and gyms | Deferred for time and activity state | Check in, use the assigned bed to change time, then complete a paced exercise and a rep set. |
| Shopping centres and multi-level access | Redesigned for seamless entry and editable stores at Braga Parque, Minho Center and Nova Arcada. Lifts, terrace access and underground parking remain deferred. | Walk in, climb the stairs, edit one unit, unload the mall and return. Check the floor plan and exit on foot. |
| Heritage rooms and exhibits | Deferred for landmark interiors | Enter a museum, inspect an exhibit and return through its entrance. |

## Progress and presentation

| Feature | Decision and reason | Playable test |
| --- | --- | --- |
| Jobs, stages, money, visits and records | Redesigned for resumable Phase 2 deliveries | Save after pickup, resume, finish, reload and verify exactly one payment. Replay for the correct repeat reward. |
| Browser saves and migration | Redesigned to isolate original profiles | Use a disposable profile, save in each game, reload both and compare the original key byte for byte. Test unavailable storage separately. Import policy remains open. |
| Character customisation | Deferred until avatar equipment is stable in Phase 4. Shops and wardrobes follow in Phase 5 | Change appearance, walk, drive and reload with the same outfit. |
| Photography and album | Deferred until camera capture is independent of the inspector | Frame a landmark, take 13 postcards and verify the newest 12 previews after reload. |
| Cheats | Deferred until the wallet and movement limits exist | Adjust sprint and money, enable flight, then reset movement without losing purchases or job progress. |
| Radio, music and soundscape | Deferred for offline audio packaging and licence checks | Cycle all six stations and Off, set volume, mute, reload and check street and vehicle sounds. |
| Time, lighting and weather | Redesigned around a shared clock | Switch daylight and sunset, then check scheduled time, rain, storm and return to dynamic weather when available. |
| Graphics, textures and activity controls | Redesigned for renderer portability | Change quality, frame limit, resolution and crowd level. Repeat without optional HD assets and verify fallback. |
| Dynamic HUD, settings, help and accessibility | Redesigned from Phase 2.2 with preferences saved in 2.5. Finish accessibility and HUD controls in Phase 5 | Set a minimal HUD, reveal it temporarily, change scale and sensitivity, then reload preferences. |
| European Portuguese and English | Retained to serve both audiences | Switch language mid-job and verify directions, menus and controller prompts after reload. |
| Credits, licences and data export | Retained for offline attribution | Open credits offline and retrieve the licence texts and adapted geographic data. |

## Original job checklist

The first café delivery exercises parts of the courier jobs below. It does not complete their original routes. Every test also checks completion and a single reward.

| Original job | Decision and reason | Playable test |
| --- | --- | --- |
| Special delivery | Redesigned for the centre introduction | Pick up the film and deliver it to Sé. |
| Match day | Deferred for passengers | Collect the supporter at the station and drive to A Pedreira. |
| Postcards from Braga | Deferred for photography | Frame all three subjects on foot. |
| Flowers on board | Deferred for multiple drops | Load at the market and deliver to town hall and theatre in sequence. |
| Braga from the air | Deferred for helicopters | Clear five rings and land at the hospital. |
| Along the Este | Deferred for light vehicles | Ride the river route across both bridges and through the underpass. |
| The university bus | Redesigned as a candidate for the first scheduled line | Serve all eight line 43 stops from station to university. |
| Line 7 · S. Lourenço II → Pregal I | Deferred for route expansion | Serve 44 stops in order. |
| Line 95 · Minho Center → Nova Arcada | Deferred for route expansion | Serve 32 stops in order. |
| Line 7 · Pregal I → S. Lourenço II | Deferred for route expansion | Serve the distinct 47-stop return. |
| Line 95 · Nova Arcada → Minho Center | Deferred for route expansion | Serve the distinct 28-stop return. |
| Northbound | Deferred for timed races | Drive from Praça Municipal to the airfield and beat par. |
| Palmeira hot lap | Deferred for circuit rules | Complete a counterclockwise lap and verify the five-second penalty for leaving the track. |
| Two grounds, two goals | Deferred for football controls | Miss, retry and score at both grounds. |
| Below the cobbles | Deferred for archaeology sites | Record all four sites on foot. |
| Above the city | Deferred for funicular and photos | Ride uphill, photograph the basilica and reach Sameiro. |
| The last encore | Deferred for district coverage | Collect the instrument in Tebosa and deliver to Forum Braga. |
| West of town | Deferred for passengers | Visit São Frutuoso en route from university to Tibães. |
| Ridge runner | Deferred for hill routes | Pass the checkpoints via Bom Jesus and Sameiro and beat the target. |
| Taste of the Minho | Deferred for Priscos coverage | Deliver pudding from Priscos to Rua do Souto. |
| Made to order | Redesigned for the first counter transaction | Collect inside, deliver on foot and verify the correct shop and payment after reload. |
| Down by the river | Deferred for photography and northern coverage | Photograph the castle, bridge and beach. |

Housing, business ownership and deeper careers are future expansions. They are outside this original-game checklist.
