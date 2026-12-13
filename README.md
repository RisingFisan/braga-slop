# Braga Open City

Open **index.html** in a desktop browser with WebGL 2, such as Chrome or Edge. If you have the ZIP, extract it first. You can also copy the HTML file on its own. It contains the game, map, terrain, artwork, fonts and credits. No server, account or network connection is required to play.

Start at the Arco da Porta Nova, looking into the old town. Take the first few steps towards the gold parcel and press **E** to collect it. Head to the Sé to deliver it, or use **M** to select the cathedral and choose **Fast travel**. Press **J** and choose **Free roam** to explore on your own.

## Getting around

| Action | Controls |
| --- | --- |
| Walk, sprint, jump | WASD, hold Shift, Space |
| Jump onto a vehicle | Stand beside it and jump towards the bonnet or roof. You can walk across it. |
| Look around | Move the mouse freely. Click once to capture it for continuous turns. Press Esc to release it. N switches to drag mode. The arrow keys work on foot. |
| Change view | C to cycle views, wheel to zoom, X to look behind while driving |
| Get in, get out or leave an interior | F near a stopped vehicle or inside a venue |
| Interact | E or Enter at the prompt |
| Drive or ride | W and S for forward, braking and reverse. A and D steer. Space brakes. Hold Shift to pedal harder on a bicycle. |
| Vehicle controls | H horn or bell, L lights, O bus doors, R return to a road or recover on a course |
| Personal flight | Y to take off or land outdoors on foot. Space climbs, Q descends and Shift boosts. |
| Fly a helicopter | Shift climbs and Space descends. W and S move, A and D turn, Q and E slide sideways. Land on level ground before getting out. |
| Map, jobs, garage | M, J, G |
| Character, HUD | K to change your appearance, U to customise the HUD, hold Tab to reveal it |
| Photo, sound, help, settings | P, B, F1 or I, Esc |

On a touchscreen use the left pad to move, swipe across the city to turn and tap the contextual buttons to act. Tap the minimap to plan a trip. Pan the full map with one finger and pinch to zoom. Tap the city to wake hidden controls.

The minimap remains visible while exploring. The rest of the HUD appears as needed. In **U → Dynamic HUD** adjust the fade delay, size, rotation, markers and individual panels. Choose the minimal preset for a quiet screen. For European Portuguese, select **Esc → Settings → Language**. For slower devices, open **Esc → Settings** and use the **Graphics** section to choose **Low** or **Balanced**, or adjust world detail, render resolution, shadows and lighting effects individually. Street activity is in the same section and can be reduced separately.

## Map symbols

Choose **Map key** in the top left of the city map to see the symbols for places and jobs. The minimap, city map and search results use the same symbols for places. Look for a tree for parks, a mortarboard for schools, a cross for the hospital and a train for stations. A small mint check marks destinations you have visited. In crowded areas, zoom in to see the individual icons or select a place by name.

A **gold diamond** shows the next job action, such as a parcel pickup or photo. A **gold pin** shows the waypoint you chose and keeps its destination symbol. Click an empty spot to drop a custom pin. Clear your waypoint to return to the job. The parked vehicle marker shows the vehicle type.

## Cheats

Open **Esc → Settings → Cheats**. Changes apply to the current local game.

- **Running speed** adjusts outdoor sprint speed between 0.5× and 8×. Hold Shift or the Run button. Walking and indoor movement stay at their usual speeds.
- **Flying mode** lets the character fly outdoors on foot. Press **Y** to toggle it. Use WASD to move, Space to rise, Q to descend and Shift to boost. On touch use Up, Down, Boost and Land. Your character hovers when you let go. Press Y or tap Land to return to nearby clear ground before interacting or boarding. E, Enter and F leave you airborne. **U → Personal flight instruments** controls the height above terrain in metres and the speed in km/h. The readout fades when you hover.
- **Money** sets a balance from €0 to €999,999,999. Job and discovery rewards stop at the same limit. The quick adjustment buttons change it immediately. Reset movement restores the usual sprint and turns off flight. Your money, purchases and job progress are preserved.

## Things to try

- In **M → Streets**, the five featured streets come first. Follow Avenida Imaculada Conceição west through the underpass at Praça dos Santos da Cunha, continue down Rua Cidade do Porto, then take the train at Ferreiros. Try the contrasting shop arcades along Rua Nova de Santa Cruz, the apartments and school at Rua Irmãos Sousa, and the quieter Rua do Sol Nascente. Search also recognises Rua Irmãos de Sousa and Rua Sol Nascente.
- Choose a vehicle at **G**, including cars, a van, a motorcycle, a bicycle, an electric kick scooter, a helicopter and a minibus. The garage can find enough space for the selected vehicle. Some cars are bought with game earnings. For fuel or charging, find a station on the map, stop beside a pump and press E.
- Visit the markets and cafés, order something, or collect a delivery from the counter. Shopping centres can have several tenants at the same entrance. Choose a tenant, walk to its counter and press E.
- Check in at a hotel reception and choose one of three rooms. Walk to its numbered door, then press E by the bed to set the time. At a gym, walk up to the treadmill, bike, rowing machine or press. Use E to start. Change pace with W and S, tap E for reps, or hold Space for continuous effort. F steps away.
- Board the train between Braga and Ferreiros, take the Bom Jesus funicular in either direction, swim at Parque da Ponte, explore the river beach at Prado, or take a postcard with P. The last twelve postcard previews are in Settings.
- Try **The university bus** for eight stops along TUB line 43. Stop on the correct side facing the direction of travel and press E or O. Wait for boarding before accelerating. **Along the Este** follows the cycle route. **Braga from the air** ends at the hospital helipad. **Two grounds, two goals** uses A and D to aim and E to shoot.
- The [landmark and job guide](LANDMARKS.md) lists all 102 destinations and 18 jobs. Timed runs and passenger trips restrict fast travel while underway. Select Free roam in Jobs to leave an active route.

## Saves and scope

The game saves to this browser’s local storage, including money, purchases, job state, appearance, settings, position and flight altitude. Keep using the same browser profile and file location. Private windows, clearing browser data or moving the file may prevent the previous save from loading. If file storage is unavailable, the game still works for the session.

The world covers about 157 km² around Braga. It uses mapped roads, building outlines, paths, waterways and elevations. Its 2,660 searchable streets, 866 food and grocery entries and 126 service locations refer to the included snapshot. The service directory has 57 filling stations, 34 gyms and 35 lodging venues. Addresses, tenants and street works can change. Some businesses share an entrance.

Landmarks and the five featured streets have additional hand-authored models and street details. Much of the surrounding city is procedural. Building heights, window arrangements, tunnel profiles, lane widths, vegetation, transit times, room layouts, prices and access are approximations for play. Some museum collections share the marker for their building. This is a stylised reconstruction and should not be used for real-world navigation.

See [map, image references and software credits](THIRD_PARTY_NOTICES.md), [graphics notes](GRAPHICS.md), [buildings](INFILL.md), [parking](PARKING.md), [Santa Cruz](SANTACRUZ.md), [businesses](BUSINESSES.md) and [services](SERVICES.md). Open **Settings → About the city & credits** to download the adapted geographic database and licence texts offline.

## Source and verification

Install a recent Node.js with npm, then run these commands from the extracted folder.

~~~sh
npm ci
npm run build
npm test
npm run test:routes
npm run test:browser
npm run test:tour
npm run package
~~~

The build reads the included assets directly. The browser checks use an installed Chrome, Edge or Chromium in offline mode. BROWSER_PATH can point to a compatible executable. The routes test checks each ordered pair of destinations both on foot and by car. Set CHECK_ALL_BUSINESSES to 1 when running the business tests for the longer entrance sweep. The tests sample the routes and exercise selected controls. They cannot establish that every viewpoint, wall or turning movement in the city is accurate.

The dev script rebuilds when src changes. The package script regenerates the guide and checks all entries in Braga-Open-City.zip against the source files. The release excludes dependencies, caches, downloaded reference photographs and temporary diagnostics.

### Geographic pipeline

The exact snapshot is included in assets. Python is only needed to prepare replacement map data. The optional scripts use osmium, requests, NumPy, SciPy, Pillow, Shapely 2.1 or later, DuckDB and pyproj. Work on a copy when refreshing the data. A new extract may renumber roads and buildings, so check the site references and tests before replacing a release. The upstream files can be large.

The processing order is below. Several passes recalculate pavements because storefront placement, infill, kerbs, forecourts and the final openings depend on earlier geometry.

~~~sh
python tools/extract.py
python tools/footprints.py
python tools/terrain.py
python tools/city.py
python tools/streetscape.py
python tools/paving.py
python tools/businesses.py --pack
python tools/paving.py
python tools/infill.py --pack
python tools/crosswalks.py --pack
python tools/transit.py --pack
python tools/services.py
node tools/pack-services.mjs
python tools/forecourts.py
python tools/heights.py --pack
python tools/arcades.py
python tools/paving.py
npm run build
~~~

