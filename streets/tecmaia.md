# TecMaia campus check · 20 December 2026

All 33 links received visual and movement checks. The [ledger](progress.json)
records both ends, evidence gaps and review state for each ID. Run
`node tools/street-progress.mjs --tecmaia` for the boundary list in local
coordinates. The origin is the pine, positive V runs towards the portaria.
The 13 driving links are 0–10, 27 and 28. The other 20 are walks. These
indices are independent of Braga's road IDs. On 20 December 2026 the user
approved the complete Rotunda Cidade da Maia loop (2) on both tracks.
The adjoining approach roads remain separate and open for review.

This is a stylised game environment, unsuitable for navigation, cadastral
use or survey measurement.

## Evidence

- The owner supplied four views in response to the request for the earlier
  aerial and campus street photos. In this set 1 is the north-up Google Maps
  aerial, 2 looks along the avenue towards the north offices, 3 looks across
  the Génesis courtyard past the bronze bust and 4 shows the Business Center
  steps across the lawn. Capture dates and exact bearings are unknown. The
  copyright year on the aerial does not date the photo. Earlier ledger photo
  numbering refers to a previous set. All images are for local study only.
- The owner's Critical Manufacturing photos CM_ARQ_003, CM_ARQ_007 and
  CM_ARQ_033 show the seating area, reception and kitchen respectively.
  The owner's description of the door turn, order of rooms and stair
  directions resolves ambiguities in the views. Their capture dates and
  lens settings are unknown. The earlier office feature shows a different
  chair arrangement and appliances. The newer owner information takes
  precedence where the views disagree.
- [DGT 2025 orthophotos](https://geo.dgterritorio.gov.pt/wms/ortos2025?service=WMS&version=1.3.0&request=GetCapabilities)
  supplied a dated overhead comparison for the perimeter, road edges, bays,
  roofs, courts, crosswalks, trees and bus lay-by. Reproduce with WMS 1.3.0
  GetMap, layer `Ortos2025-RGB`, CRS `EPSG:4326`, bounds
  `41.257551,-8.645310,41.262053,-8.637878`, 2604 × 2100, north up.
  Use the dated striping where the owner's aerial shows an open rectangle
  south of the office row. Neither view resolves all aisle restrictions.
  Grades retain the game's simplified DGT terrain profile.
- [TecMaia's park directory](https://www.tecmaia.pt/pt/espacos/) was
  checked on 20 December 2026. Its map photos are undated. The identifiers in
  the table refer to the subjects of the directory images. Bearings describe
  what is visible, estimated where possible. [Transport information](https://www.tecmaia.pt/pt/localizacao)
  supports the presence of a stop in the park.
- The Mapillary query below returned 928 candidates, the nearest 115.9 m
  from the query point. The inspected 7 June 2020 frame 4154161127978526
  faces 204.8° on the exterior street. It cannot resolve interior signs.
  No image, token or photo texture is shipped.

```sh
npm run refs -- --lat 41.25979 --lon -8.64157 --radius 320 --limit 8 --out .cache/tec-audit/refs
```

## Visual audit

### Parking, entrances and buildings · second pass

The following changes supersede the corresponding rows in the initial pass
below. After sharing the first four views the owner had no more recent
photographs of the parking streets and requested an online search. The
additional sources were checked on 20 December 2026. Image dates are
unknown unless stated. None of the photographs ship with the game.

| Links | Ground and overhead evidence | Result and limits |
| --- | --- | --- |
| 3, 4, 27 | [JN entrance view](https://www.jn.pt/pais/artigo/quem-quer-comprar-a-marca-tecmaia-pelos-vistos-ninguem/17843954) looking in from Rua Eng. Frederico Ulrich. KartaView 1838749785, 3 November 2023, 249.23°, passes the same gate. | Rebuilt the flat canopy, stone booth, two barrier arms and outward-facing lowercase wall mark. Cut the perimeter rails back to the control lanes and northern gate. Rechecked the approach from each side. Both entrances remain fixed play boundaries. |
| 5, 19–21, 28 | Directory images Edifício Evolutis and Edifício Tecnologias / Synopsys, looking along the office fronts towards the west. | Corrected the bronze two-line plate and vertical fins on the east end of Evolutis. Removed unsupported fascia names. Added the paired STOP paint between the zebra and the avenue. The far end of the one-way stretch remains inferred. |
| 6, 8, 9 | Owner aerial, DGT 2025, [park plan, p. 8](https://www.tecmaia.pt/media/zizbjsfs/contrato-programa_tecmaia.pdf#page=8) and [Critical Manufacturing visitor guide, p. 34](https://www.criticalmanufacturing.com/wp-content/uploads/2021/07/Welcome-Book-Partners-Network_web_20201207155827.pdf#page=34). | A continuous north row separates the car park from 28. Replaced the through road and circuit with a single entrance at (52, 0.75) and an aisle from (16, −19) to (126, −19). Regraded the junction. Checked both dead ends, the north view from Saber and the return to 6. Internal direction and individual bays are inferred. |
| 7, 10, 26, 32 | Directory images Rua do Conhecimento and Edifício Infineon, [park event photo](https://tecmaia.pt/pt/noticias/infineon-do-tecmaia-no-top-25-dos-melhores-lugares-para-trabalhar/) published 5 April 2019, [Ventura + Partners](https://www.venturaandpartners.com/projects/infineon) and DGT. Mapillary 465011174572540, 7 June 2020, 84.9°, shows the lawn and back from Rua Eng. Sabino Marques. | Removed the false through road across the lawn. Access is from 7 at (156, 108), past the two southern walks and around the east side. Rebuilt the recessed entrance, aluminium wings, sunshades, window groups, skylights, parking signs, forecourt and tree. The main pin clears parked vehicles. The annex door on 26 is approximate. Both directions remain possible on 10 pending evidence of the full signed section. |
| 15, 16 | Owner image 4, directory Business Center and Praceta court looking east towards the avenue. | Replaced the north window bands with a shaded gallery, with an open ground-level recess and a camera limit below the soffit. Added two levels of inset windows above grilles opposite, and pale paving joints. Checked the stairs, gallery, flags, terraces and views in both directions. Pier spacing and rear façades are approximate. |
| 6, 22–25 | Visitor guide above, [Ventura + Partners](https://www.venturaandpartners.com/en/projects/offices-and-headquarters/critical-tecmaia), [Living Offices](https://medium.com/lemon-works/living-offices-s04e05-critical-manufacturing-627c0eaef2e4) published 20 January 2020, lobby and courtyard images, DGT roof view. | Refined the gables, skylights, eaves, entrance canopy, plinth and glazing. Added folded panels, gravel, timber and bicycles around the lightwell. Both flights now lead directly into reception in the same scene. Room layout, exterior trim and planting positions are interpretations. The exact current street lettering could not be rechecked. |

Mapillary and KartaView searches near (41.259162, −8.639602),
(41.259985, −8.641457) and (41.25872, −8.641052) covered approximately
95–100 m each. No recent pair of opposing street-level passes inside the
car parks was available. The [park regulations](https://www.tecmaia.pt/media/znnjtixk/regulamento-de-funcionamento-dos-parques-de-estacionamento-do-tecmaia-parque.pdf)
effective 15 February 2025 support 30 km/h in the parking areas and describe
the northern gate hours. The service lanes carry that limit as metadata.
The game does not enforce the limit or simulate the gate schedule.

The revised high-preset sweep covered 27 blocks and 33 links. It used
205 directional street frames, 12 destination frames and 12 aerial frames
at 1280 × 720. A van obscured one earlier view on 10. For the repeat,
the camera followed the bend more closely and hid vehicles within 4.5 m
of the lens. The driving tests kept the vehicles in place. An initial
outside view also exposed a fence drawn through the gate. The corrected
view shows the two unobstructed arms and sign wall.

At the west end of 5 the older Evolutis view (local reference
`found-5.jpg`, date unknown) shows a timber shade structure, seats and a
recycling bank. The directory view shows a different nameplate, the
crossing sign and more mature trees. Used the latter for the sign and
frontage. The continued presence of the pergola and bins is inferred.
The two aerials show weathered roof outlines between the east end of
9 and the trees beyond 28. Modelled both without identifying a tenant.
Heights, wall finish and the bank under the roofs are approximate.
The secondary island and angled end spaces in the car park are simplified.

The final north-up comparison added three small structures to the initial
27 blocks. The owner aerial and DGT show a pale roof and a shorter red
sheet roof on the south side of the Conhecimento bend. DGT also shows
a longer grey roof behind the south parking row facing Infineon. The
roof outlines guide the footprint and collision checks. Heights, surface
treatment and the service apron are estimates. No occupant or public
entrance was assigned. Repeat the overhead check with
`npm run capture -- --tecmaia --at 8189,77 --aerial 78 --fov 53 --size 1600x900 --preset high`.

For the before and after comparisons run `npm run capture -- --tecmaia`
with `--preset high --size 1280x720` and the following arguments.

| View | Camera arguments |
| --- | --- |
| Reception and street frontage | `--at 8135.61,-14.99 --heading 186 --fov 78` and `--at 8167.66,-4.47 --heading 238 --fov 74` |
| Opposite corner and roofs | `--at 8113.87,-9.30 --heading 135 --fov 75` and `--at 8141.56,22.87 --aerial 85 --fov 63` |
| Business Center in both directions | `--at 8003.09,47.20 --heading 253 --fov 75` and `--at 7956.27,61.68 --heading 73 --fov 75` |
| Portaria and Evolutis | `--at 8048.93,120.94 --heading 163 --fov 72` and `--at 7892.47,-29.54 --heading 268 --fov 73` |
| Rua do Saber and parking | `--at 8060.19,-18.62 --heading 96 --fov 68` and `--at 8056.55,-40.52 --aerial 96 --fov 68` |
| Rua do Conhecimento | `--at 8065.76,117.83 --heading 73 --fov 68` and `--at 8115.44,102.46 --heading 253 --fov 68` |
| Infineon and annex | `--at 8250.60,25.06 --aerial 120 --fov 68`, `--at 8248.98,55.69 --heading 353 --fov 68` and `--at 8212.82,45.93 --heading 6 --fov 68` |
| End of the car park | `--at 8106.16,-52.73 --heading 73 --fov 72`, `--at 8137.8,-82.4 --heading 163 --fov 74` and `--at 8136.59,-55.86 --aerial 97 --fov 65` |
| Rear door and garden | `--at 8123,41.78 --heading 6 --fov 71` and `--at 8123.96,32.93 --heading 186 --fov 72` |

### Critical Manufacturing · entrance and office check

The dark floor on the top landing is square. The outside door faces
the last steps and the inner door faces reception. The model uses a
2.5 × 2.5 square in game units, estimated from the existing landing.
The front desk is on the right, with a pair of posters and three pendants.
An open pair of doors leads into the office. On the left the yellow sofa,
low table and posters are at the exterior wall. The two armchairs face
in from the garden glazing. Check the return wall and the touchscreen
from the entrance before following either flight.

Both flights start past that seating area, to the left of the screen.
Four steps rise to the kitchen and nine descend to the office below it.
The direction and full-length rooms are confirmed by the owner. The step
counts, heights and spacing are estimates. Both rooms continue straight
to the end of the three gables. At reception height the workspace surrounds
the lightwell on all sides. The spiral visible in the older office photos
and its upper rail are scenery. Its precise position, upper floor plan
and the configuration of separate meeting rooms remain unknown.

#### Recent interior references

Dates below are publication dates. The pictures stay in the local study cache.

| Published | What the view establishes |
| --- | --- |
| [TecMaia, January 2022](https://tecmaia.pt/pt/noticias/critical-manufacturing-quer-recrutar-mais-200-colaboradores-e-investe-2-milhoes-de-euros-no-espaco-de-trabalho/) | Segmented orange upholstery with a light inside the circular seat. The office view shows shared worktops and dark chairs under white trusses. |
| [ISCAP, 4 April 2025](https://www.iscap.ipp.pt/destaques-1/noticias/visita-de-estudo-a-critical-manufacturing-estudantes-de-rh-iscap-em-contacto-com-a-pratica-profissional) | Second angle on CM_ARQ_007. The recessed timber desk, two monitors, pendants, posters, glass handles, mat and umbrella holders are visible together. |
| [IPMAIA, 4 December 2025](https://pt.linkedin.com/posts/ipmaiaoficial_no-passado-dia-27-os-estudantes-do-ctesp-activity-7402300849340846080-CHME) | Blue sofa and two-tier black table. The owner confirmed that the dark-ceiling office and connected conference room with wooden tiers are on the ground floor of Génesis, overlooking Critical Manufacturing parking. |
| [Critical Manufacturing, 10 April 2026](https://www.linkedin.com/posts/critical-manufacturing_this-week-our-porto-office-was-filled-with-activity-7448399406191534081-rzZ3) | Workshop views in both directions. Two circular windows, glazed writing board, wheeled tables, white chairs with red seats, carpeted steps, projection wall and teaching desk. |
| [UFP, 19 May 2026](https://liacc.ufp.pt/pt/noticia/estudantes-de-engenharia-informatica-visitam-a-critical-manufacturing/) | White mobile tables, side board and corner plant. The photo cannot establish the exact room or floor plan. |

From reception, follow the left side of the small garden. The meeting
room opens off the glazed aisle, with the workstations continuing beyond
it. The owner suggested this side of the office. Its specific location,
entrance, room dimensions and number of seats are inferred. Both steps
up to the teaching platform are walkable. The two round windows look across
the aisle to the garden. The orange circular seat is in the main office.

CM_ARQ_003 places the posters on the return behind the yellow seating.
The model uses a corner sofa against both this return and the outside
wall. CM_ARQ_033 supplies the counter, hanging plants, window heads and
staggered dining tables. The appliance wall uses the additional kitchen
views. The cabinet above the stairs still faces away from the landing.

Compare original and game views at the same aspect ratio using the edge
of the desk, jambs and sills as landmarks. Check the entrance leg and
its return separately. The seating area still shows more of the stairs
than CM_ARQ_003. Window counts, proportions, appliance positions, some
fixed furniture, exterior finishes and camera poses remain approximate.
The local comparison includes earlier views of the same subject and
details hidden in other views. A subject match does not establish
unseen geometry. No photographs are packaged in the game.

Repeat with `npm run capture -- --tecmaia --size 1280x720 --preset high`
and the following ground cameras.

| View | Camera arguments |
| --- | --- |
| Outside door | `--at 8130.643,1.109 --heading 96.2 --pitch 3 --fov 101` |
| Looking into reception | `--at 8134.185,1.654 --heading 186.2 --pitch -4 --fov 91` |
| Looking back at the vestibule | `--at 8134.135,4.988 --heading 354.2 --pitch -10 --fov 105` |
| Reception from the seating area | `--at 8133.627,4.943 --heading 276.2 --pitch 0 --fov 81` |
| Sofa, touchscreen and chairs | `--at 8137.939,7.024 --heading 138.2 --pitch 0 --fov 102` |
| Meeting room by the garden | `--at 8145.756,13.541 --heading 186.2 --pitch -4 --fov 88` |
| From the teaching end | `--at 8145.524,15.323 --heading 6.2 --pitch -2 --fov 90` |
| Office aisle and round windows | `--at 8141.787,14.569 --heading 168.2 --pitch -5 --fov 97` |
| Blue lounge | `--at 8122.599,7.489 --heading 343.2 --pitch -5 --fov 91` |
| Sofa and exterior wall | `--at 8134.771,5.711 --heading 35.2 --pitch -7 --fov 95` |
| Kitchen and return | `--at 8150.448,6.586 --heading 75.2 --pitch -4 --fov 102` and `--at 8145.593,7.578 --heading 284.2 --pitch -11 --fov 99` |
| From outside the lounge window | `--at 8121.721,-1.397 --heading 190.2 --pitch 43 --fov 83` |

### Génesis ground floor · open office and conference room

The owner confirmed the white Génesis wing across Rua do Saber. The open office faces Critical
Manufacturing parking and connects directly to the tiered conference
room. Both are on the ground floor. The model places them in the eastern
part of the wing. Their exact position along the façade, dimensions,
doorway placement and paths from the exterior are estimates.
The round-window teaching room remains by the garden in Critical Manufacturing.

Enter through the central doorway on the parking side. Turn left towards
the desks, then follow the wood aisle past the glass corner. The conference
door is on the right. From the opposite end of the aisle the exposed ducts,
dark ceiling, strip lights, carpeted desk rows and glazing align with the
IPMAIA office view. In the conference room compare the wall display,
door leaf, paired air conditioners, four wood tiers and low side bench.
The model adds half steps at the end of each tier. Seat counts and the
placement of partitions beyond the photographed area are estimates.

Use the high preset at 1440 × 900 with `npm run capture -- --tecmaia`.

| View | Camera arguments |
| --- | --- |
| Parking entrance | `--at 8062.955,14.022 --heading 162.8 --pitch 9 --fov 102` |
| Desks facing the car park | `--at 8080.325,22.968 --heading 331.8 --pitch -4 --fov 84` |
| Door and tiered seats | `--at 8073.231,22.943 --heading 150.8 --pitch -7 --fov 88` |

### Critical Manufacturing performance check

Run `npm run profile -- --critical --preset=high --target --seconds=4`
on the current build for five fixed first-person views. The control is
outside the windows, followed by reception, the kitchen, the open office
and the work area downstairs. The command uses an isolated profile.
Add `--vsync` to check frame pacing at the browser refresh rate.
The report includes CPU and GPU timings when the browser exposes them.

On 20 December 2026 a separate uncapped comparison used the same fixed
camera poses before and after the lighting and traffic changes. Each
view ran for one second after settling, with clear weather at 13:00,
High at 2560 × 1440, on a Radeon RX 6900 XT under Chromium and D3D11.
The GPU timer sampled the live game loop every third frame. Camera height
was fixed for these measurements, whereas the repeatable profiler uses
the walking camera. Values are median GPU milliseconds per frame.

| View | Before | After |
| --- | ---: | ---: |
| Outside | 4.79 | 4.06 |
| Reception | 4.18 | 3.29 |
| Kitchen | 5.24 | 3.95 |
| Kitchen while turning | 5.45 | 3.70 |
| Open office | 4.89 | 3.78 |

The kitchen previously evaluated many lights beyond their reach and
submitted distant parking rows outside the view. The lighting grid now
selects only cells reached by each source, retaining the wider reflection
search. The camera skips offscreen cars in the distant batch. A comparison
against the full vehicle batch found zero changed pixels across 16 views.
The 95th percentile of the stationary kitchen frame interval went from
6.6 to 8.1 ms in the short test, and from 12.7 to 8.8 ms while turning.
These measurements do not establish fan speed, temperature or power draw.

### Initial pass · 32 links

The baseline had 27 links. After splitting the avenue, extending the
office loop and adding three parking walks, the second inventory covers
the following full lengths and their connections. Both ends of a one-way
link were viewed on foot. Each row also uses the overhead sources above.

| Links and extent | Comparison and changes | Still inferred or unresolved |
| --- | --- | --- |
| 0, 1, 3 · Portaria to the pine on both sides | Avenida do Parque, owner 1, 2 and 4. Checked the gate, shuttle apron, merge, two carriageways, arrows, verges, trees, parked cars, lamps and both Génesis stripes. Moved the shuttle off the walking line. | Gate controls, exact arrow offsets and opposite carriageway treatment. |
| 2 · Rotunda Cidade da Maia, complete loop beginning and ending at (11, 0) | Directory rotunda view towards the north and owner 1–2. Checked each arm, pine, apron, lane dashes, adjoining islands and sight lines. Corrected circulation and set the five give-way bars and triangles into the approaching lanes, clear of the kerbs. | Exact sign locations, lane division and current approach paint. |
| 4, 27 · Pine to north gate and back | Owner 1–2, Avenida and Praceta. Split the approaches, added narrow planted beds, paired arrows, crossings, recessed bay, zigzag, shelter and gated end. Checked the divider openings and end turn. | Shelter details and closed-boundary turnaround are game approximations. |
| 5, 28, 19–21, 29–31 · Evolutis to the Nonius turn, office thresholds and cross-aisle walks | Rua da Ciência looking west, Evolutis, Adidas, Tecnologias/Synopsys, Infineon/Nonius and Praceta. Checked façades, louvers, roof plant, flags, beds, crossings, stop bars and parking access. Added the east return and cleared both rows at the middle crossing. | The no-entry view supports the westbound office frontage. The full loop direction, west access and some rear elevations need corroboration. |
| 8, 9 · Rua do Saber to the offices and middle parking circuit | Compared both aisle ends, bends and the intersections with 28 against the two aerials. Checked every marked space. | Current gates, aisle striping and direction remain unresolved. |
| 6, 22–25 · Rua do Saber, Critical reception and covered route to the café | Rua do Saber looking uphill east and Génesis. Checked the ring exit, parking junction, crossings, reception, steps, motorbike bay, undercroft, bins, café court, loading frontage and east fork. Kept the pavement turn outside the stair cheek. | Parking limits and contemporary courtyard planting. |
| 7, 10, 26 · Rua do Conhecimento from the gate past the workshops and around Infineon, including the annex | Rua do Conhecimento looking east and Edifício Infineon along the parking frontage. Checked both bends, service doors, fences, lamps and annex opening. Adjusted the tight east edge and added bays. | The one-way sign is visible but its start and end are unknown. The model still permits both directions on 10. Need the annex entrance and both junctions. |
| 11–14 · West garden paths, sports entrances and avenue connection | Zona Verde and Campos de Ténis, oblique view across the courts. Checked wooded junctions, benches, pitch, tennis and padel. Extended the approaches to usable gates and aligned lights, mesh, nets and court colours. | Tree cover hides portions of the garden paths. Gate widths and furnishings are estimates. |
| 15, 16 · Business Center entrance and court | Owner 4 looking towards the portico and the Business Center directory image. Replaced the end ribbon with a high window, recessed opening, stone base and six treads. Checked the court, flagpoles, parasols and auditorium. | Rear elevations, tread dimensions and exact door treatment. |
| 17, 18 · Both avenue crossings through Génesis to the workshops | Owner 3 and Edifício Génesis. Added pale paving, edging, low lights, planting, a simplified bronze bust, drainage, eaves, doors and two levels of windows. Cleared the lab doors and removed two trunks intersecting the return wing. | Bust position, planting, exact spur alignment, side windows and roof details are approximate. |

The full high-preset sweep used a 1280 × 720 viewport, clear weather at
13:00, 168 street views in both directions across the 32 links, 12 destination
views and 12 overhead views. A second sweep checked all 23 blocks and 27
perimeter edges. Of 92 block sides, 72 had room for unobstructed face-on
cameras. The remaining attached or tight sides were checked from the adjacent
walks and above where visible. Some walls are hidden even in the photos.
The street review includes the existing doors, shopfronts, signs, street
furniture and planted areas. No new lettering was inferred. There was no
clear source for additional balcony, advertising, cycle-lane or signal detail.

### Repeating the captures

Build first. Use the same positions, field of view, preset and time of day
for comparisons. The first command after the build repeats the before and
after view of the pine. The original had no circulating dashes or give-way
paint. The new view shows the divider and the approach bars inside the road.
The three following ground views check the sight lines from the north,
south and Rua do Saber. Add
`--out .cache/tec-audit/<name>.png` for separate local files.

```sh
npm run build
npm run capture -- --tecmaia --at 8000,0 --aerial 42 --fov 55 --size 1280x720
npm run capture -- --tecmaia --at 7979.40,-34.45 --heading 163 --fov 76 --size 1280x720
npm run capture -- --tecmaia --at 8020.85,30.19 --heading 343 --fov 76 --size 1280x720
npm run capture -- --tecmaia --at 8032.01,-11.58 --heading 253 --fov 76 --size 1280x720
npm run capture -- --tecmaia --at 7970.77,-77.12 --heading 343 --fov 65 --size 1280x720
npm run capture -- --tecmaia --at 8025.35,-60.18 --aerial 103 --fov 76 --size 1280x720
npm run capture -- --tecmaia --at 7888.06,71.26 --aerial 86 --fov 76 --size 1280x720
npm run capture -- --tecmaia --at 7999.02,30.66 --heading 253 --fov 65 --size 1280x720
npm run capture -- --tecmaia --at 8036.32,46.34 --heading 77 --fov 65 --size 1280x720
npm run capture -- --tecmaia --at 8082.17,32.15 --heading 253 --fov 65 --size 1280x720
npm run capture -- --tecmaia --at 8074.80,75.99 --heading 343 --fov 65 --size 1280x720
npm run capture -- --tecmaia --at 8063.36,39.02 --heading 163 --fov 65 --size 1280x720
npm run capture -- --tecmaia --at 8116.83,52.83 --aerial 58 --fov 65 --size 1280x720
```

For the full sweep use `lanes`, `xy` and `campusPlaces` from the
[site layout](../src/world/sites/tecmaia.js). Convert local pairs with
`xy(u,v)`. For each direction face the next point with game heading
`atan2(nextX - x, z - nextZ) * 180 / Math.PI`. Keep both ends, bends and
junctions in view. Insert views at most 62 game metres apart. The close
checks used an eye 1.68 above the floor, 58° vertical field of view and a
slight downward tilt. Inspect the fence from inside at intervals of at most
70 metres. Compare the same camera on the adjacent link at every junction.

## Movement and quality

The revised progress report has no unassessed links. Each track has
28 links in review and one approved. Visual checks remain active on 4, 12
and 27 and blocked on 26. Behaviour remains active on 4, 10, 27 and 28.

- The [campus tests](../tests/tecmaia.test.mjs) check every walk in both
  directions, both verges of every driving segment and the 19 marked road
  crossings. They check all seven stripes per crossing, door clearance,
  the full boundary, both sides of the nets, the covered walk and the two
  sets of steps against the rendered geometry. The entrance test follows
  the turn through the Critical reception doorway and back out at 15, 30,
  60 and 144 fps. Other buildings still have closed thresholds.
  Kerb transitions use the game's continuous ground surface.
- The [office tests](../tests/critical-office.test.mjs) check the open
  front doorway and both garden doors, office furniture, seating and
  clearance through the furnished rooms. The owner confirmed reception
  on the right, the kitchen up steps on the left, a separate flight past
  the waiting area to a workspace beneath the kitchen and access to both
  gardens. The rear opening meets the Pátio paving.
  Exact door positions, step dimensions and furniture layout are inferred.
  All 170 office and lightwell seats, including 24 downstairs, and 32
  terrace seats passed the sit and stand check. Walked both rooms to their
  far walls, returned around the garden and restored a saved position on
  each floor. The opening tests check the square, perpendicular thresholds,
  40 glazed bays, two round windows and six roof strips against both glass
  and opaque geometry. Walking checks include the office double doors,
  garden aisle and both teaching platform steps at 15, 60 and 144 fps.
  Tested sightlines include the end window once hidden by a solid wall.
- The [Génesis walking and opening tests](../tests/critical-office.test.mjs)
  check that both rooms share the Génesis ground floor. They also
  cover the parking entrance, courtyard exit, cross aisle, conference
  door and every row at 15, 60 and 144 fps. The route from each row
  follows the steps around the open door. All 48 desk chairs and 30
  conference seats join the sit and stand check. Six parking bays of
  glass, four end windows and six courtyard windows pass mesh and
  collision checks. Only the two doors allow passage.
- The [room lighting tests](../tests/room-shadows.test.mjs) check lighting
  on both floors, the vestibule, seating area and garden offices. The
  offline campus browser test measures the image change from the local
  lights and indoor shadows separately. Lower presets cache static shadows
  and omit dynamic character shadows. The local shadow pass is active
  when the player is indoors.
- A car and van traversed each permitted lane segment. Clearance was tested
  against a stationary van in every one of the 346 bays in 31 rows. All 132
  ordered destination pairs were checked on foot and between arrival bays.
  These are segment and route checks, separate from the live traffic sample.
  Ordinary and batched routing must use the single road entrance to each
  car park in both directions. Tests also cover both Infineon thresholds,
  parking signs, the new pin clearance, gate sight lines, roof winding and
  the Business Center gallery.
- The original short route could cut across the median or enter against the
  arrows. Tests now check ordinary and batched routing, the northern turn,
  both gate directions and anticlockwise circulation. Twelve seeds at each
  of the three entries test yielding to traffic on the ring and taking all
  three exits. No signals were evidenced, so there is no timing check.
- The offline browser check exercised the local map, directions, saved
  location, both shuttle trips and a resumed job. The in-game shuttle boards
  by the portaria. The northern stop is scenery. Scheduled service, gate
  controls and unconfirmed restrictions are outside the verified behaviour.
- At each destination low and high presets showed 96 vehicles in marked
  bays and four ambient drivers. A 180-second simulation per preset sampled
  every sixth tick at 60 Hz found no reversed one-way targets. At (7982, 5)
  after eight warm-up frames, 60 animation-frame intervals had median / p95
  of 16.7 / 18.0 ms on low and 16.7 / 18.3 ms on high. Approximate browser
  JS heap was 1.00 / 1.07 GB. These short stationary samples describe this
  machine during the exterior pass. That offline build was 93.22 MiB.

```sh
node --test tests/tecmaia.test.mjs tests/critical-office.test.mjs tests/street-progress.test.mjs tests/room-shadows.test.mjs
node tests/browser.mjs --campus
npm run ci
node tools/street-progress.mjs
node tools/street-progress.mjs --tecmaia
```

Resume at (156, 108) on 7 and follow 10 east past walks 26 and 32. Check
the end of the signed section and the exact annex door against any newer
ground views. Review Rua do Saber (6) and Rua do Conhecimento (7) separately.
Keep every unapproved link open.
