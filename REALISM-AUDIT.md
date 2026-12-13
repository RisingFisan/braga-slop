# Braga Open City — Realism Audit

**Scope:** every bespoke landmark, church, palace, square, sanctuary, museum, park, stadium, campus, hospital, shopping centre, station, major street and hotel district modelled in `src/`, checked against the real city of Braga.

**Method:** file-by-file audit of the 3D generators, cross-checked against OSM footprints in `assets/city.json.gz`, the elevation grid, and public references for the monuments. The priority findings and the numeric examples were re-read in the code during this pass; the remaining per-building notes come from the audit and should be re-checked before a fix.

**Out of scope:** interior fit-outs beyond the market/hotel shells, vehicle physics, audio, gameplay and the rendering pipeline. This is an exterior/urban-fabric realism audit.

**Scale of the model**

| Metric | Value |
|---|---|
| OSM buildings | 58,401 |
| OSM road ways | 21,025 |
| Buildings with bespoke geometry (`special` / `exteriorModel`) | 339 + 461 |
| Buildings only re-coloured/resized (`dress`) | 113 |
| Fully procedural buildings | ~57,490 (98.4%) |
| Named destinations in `places.js` | 102 |

The headline is that Braga Open City is **not** a generic city with a few landmarks dropped in. The historic core, the five featured streets and Avenida da Liberdade are modelled at a level of detail (shop names, azulejo, civic numbers, bollards, EV chargers, wheelie bins) that is rare in a browser city. The problems are concentrated in a small number of **coordinate/loop bugs**, in **landmarks still left to the procedural generator**, and in the **streetscape vocabulary** outside the hand-built corridors.

## Fix log — corrected in this pass

The 12 items below were fixed and verified (`npm test`: 205/205; `npm run build` succeeds at 14.84 MiB and regenerates `index.html`; geometry assertions pass). The rest of this document remains the pre-fix audit and the backlog.

| Fix | File | Change |
|---|---|---|
| Roman Theatre 812 m misplacement | `heritage.js:217` | `z` changed from −398.4 to +398.4 and terrain sampled at the real site; the theatre is now 29.8 m from the Termas. |
| Mercado facades buried | `market.js:65-95` | Backing walls recessed 0.7 m; all 32 shopfronts and 38 side windows are now outside a wall, and both entrance portals are clear. |
| 7th Sete Fontes water house | `heritage.js:105-111, 276-277` | Added the house at (1919.7, −2262) and removed its generic OSM building. |
| Paço / Biblioteca Pública | `civic.js:305` | Dressed `1469195533` as cream stucco, 3 floors, 14.5 m, tiled roof; no random house colours/balconies. |
| Seminário height overwrite | `museums.js:224` | Removed the `10.7 m / 2 fl` override; the `12.11 m / 3 fl` dress now survives. |
| Casa dos Crivos floating panels | `civic.js:271-274` | Kept 13 mullions but restricted panels to `i<6`; 24 panels now sit inside the 12.6 m facade. |
| Santa Cruz missing pilaster | `churches.js:122-126` | Restored the fourth lower pilaster at −4.207 while keeping three doors. |
| Sameiro buried octagon doors | `sanctuaries.js:132-149` | Door, stair and balcony moved to the single exposed rear face (`i===4`); no clipping of the nave. |
| `tower()` window asymmetry | `sanctuaries.js:36-46` | Upper windows restored on every non-front face, so both towers get their outer window. |
| Radical apartment overlay | `radical.js:73-77` | Body restyled to 15.53 m / 5 floors, off-white stucco, balconies and shops disabled. |
| Bom Jesus binoculars reversed | `parks.js:61-63` | Objective hood/eyepiece mirrored to +Z, facing out over Braga. |
| Café parasol duplicate furniture | `parks.js:342-349` | Removed the second table + two chairs under all four parasols. |

---

## 1. Priority fixes (do these first)

| # | Issue | Where | Why it matters | Effort |
|---|---|---|---|---|
| P0-1 | Roman Theatre placed at **z = −398.4** instead of **+398.4** — 812 m north of the Termas, on top of an unrelated building; the real theatre lot is empty | `heritage.js:217` | One-character sign error creates a phantom monument and leaves a hole in the archaeological ensemble | 1 line |
| P0-2 | Market hall's mirrored back wall **buries all 32 shopfronts** on both long facades and blocks the upper half of both entrance portals | `market.js:68-93` | The Mercado Municipal is a hero interior; from the street both main elevations read as blank stucco | ~10 lines |
| P0-3 | 7th Sete Fontes water house (`1589952400`) is neither removed nor modelled | `heritage.js:105-113, 276-277` | The seven "Mães d'Água" are the identity of the site; one is still a generic OSM shed | ~15 lines |
| P0-4 | Paço Arquiepiscopal / Biblioteca Pública (`1469195533`) is overlaid but **never removed or dressed** | `civic.js:188-205` | Random pastel house colours and roof poke through the palace front on Braga's most photographed square | 1 line (`remove`/`dress`) |
| P0-5 | Seminário Conciliar height is dressed twice; the later `10.7 m / 2 floors` overwrites `12.11 m / 3 floors` | `churches.js:354` vs `museums.js:224` | The seminary reads one storey too low next to the cathedral | 1 line |
| P1-1 | Station platform deck samples **raw terrain per vertex**, producing a non-monotonic ~4 m dip along Platform 1 | `ferreiros.js:99`, `rail.js:32-36` | Platform no longer follows the rail grade; shelters/columns step up and down | ~20 lines |
| P1-2 | Casa dos Crivos loop runs `i=-6..6`, putting two white panels 0.74 m outside the facade | `civic.js:271-274` | Visible floating geometry on a listed building | 1 line |
| P1-3 | Santa Cruz lower pilasters are asymmetric: only 3 of 4 are drawn | `churches.js:125` | Noticeable on the main facade of a baroque landmark | 1 line |
| P1-4 | Sameiro octagon places a door, stair and windows on **all 8 faces**, including the face buried inside the nave | `sanctuaries.js:132-149` | Three faces clip through the front block | ~10 lines |
| P1-5 | `tower()` gives the right-hand tower no upper window on its outer face | `sanctuaries.js:36-46` | Bom Jesus and Sameiro are subtly asymmetric on their twin-tower facades | ~5 lines |
| P1-6 | Radical skatepark's apartment slab is a 0.31 m overlay on an **un-removed** 5-storey house | `radical.js:310-332` | The procedural house's own balconies/roof can cut through the new facade | 1 line |
| P1-7 | ~49 major named buildings are still 100% procedural, several at absurd fallback heights (Tribunal 3.4 m, UCP 3.4 m) | see §5 | The city reads as finished in the centre and unfinished one block out | staged |

---

## 2. Historic core — landmark by landmark

Ratings: **●** convincing, **◐** recognisable but simplified, **○** wrong or missing.

| Landmark | Model | Match | Main gap / fix |
|---|---|---|---|
| Arco da Porta Nova | bespoke, 7.52 m wide, 13.57 m to statue | ◐ | East and west faces are identical clones. Real west face (André Soares) carries the Bragança arms; east face has the Nossa Senhora da Nazaré niche. Differentiate the two faces (`landmarks.js:59-80`). |
| Sé de Braga | bespoke, 20.15 m wide, 62.7 m long, twin towers 31.23 m | ● | North flank duplicates the south (real north opens to the cloister/Misericórdia); missing Manueline chevet parapet and the Nossa Senhora da Braga niche facing Rua de São João. |
| Sé cloister / Tesouro-Museu (`953084301`) | `dress` only, 9.3 m, 2 floors | ○ | Modelled as a solid granite box; no cloister courtyard. The cathedral's most atmospheric space is absent. |
| Capela de São Geraldo, São Nicolau, dos Reis, N. S. da Piedade | **generic** 6.8–13.3 m boxes | ○ | Four chapels of the cathedral complex still use procedural house styling. Add heights + `dress`/bespoke fronts. |
| Misericórdia de Braga (`953084302`) | **generic** 19.2 × 23.8 m, 13.3 m, 4 floors | ○ | The Santa Casa block beside the bespoke Misericórdia church is a pastel house. |
| Mosteiro de Tibães | hybrid, church 23.1 × 71.8 m, towers 28.71 m | ◐ | OSM `2271296` is not removed, so the generic dressed box shares space with the bespoke church/west wing; no sculpted cloister arcades or terraced baroque gardens. |
| São Frutuoso | bespoke Greek cross, 12.3 × 12.3 m | ◐ | Four arms are 100% identical and there is no entrance; real chapel has alternating triangular/semicircular Visigothic blind arcades. |
| São Francisco de Real + bell tower | bespoke church + 22.52 m tower | ● | Tower samples terrain under the church, 9.5 m east, instead of its own base (`heritage.js:83`). |
| Sete Fontes | 6 bespoke water houses, 3.8 m drums | ◐ | Missing the 7th house: add `1589952400` to `remove()` and call `waterHouse(b,w,1919.7,-2262,<angle>)`. All six use the same coat of arms and door; the aqueduct channels stop after ~7 m. |
| Castelo da Dona Chica | bespoke, 4 turrets 22.8–28.2 m | ◐ | Windows intersect the front porch, secondary wing and corner turrets; no romantic garden walls/lake. |
| Termas Romanas + Roman Theatre | bespoke shelter + theatre | ○ | Theatre sign bug (P0-1). Fix z and sample height at the correct coordinates. |
| Fonte do Ídolo | bespoke box, 6.8 × 31.8 m | ◐ | Half the width of the removed OSM footprint (16.8 m); opaque box — no rock-cut fountain or reliefs. |
| Domus da Escola Velha da Sé | bespoke, 27.7 × 12.4 m | ◐ | Half the OSM depth (23 m); sides and rear blank; no excavated domus visible. |
| Mamoa de Lamas | bespoke turf mound | ● | Good; could add the interpretive panel and surrounding megalithic field. |

### Churches

| Church | Match | Main gap / fix |
|---|---|---|
| Basílica dos Congregados | ◐ | Twin identical clocks; real facade is concave-convex with a rooftop balustrade and four niche statues, not two. |
| Igreja de Santa Cruz | ◐ | Asymmetric pilasters (P1-3). Twin towers and clocks are correct — do **not** remove them. Missing the 13 instruments of the Passion frieze and the two hidden roosters. |
| São Marcos + hospital wings | ◐ | Flanking wings have no roof behind the balustrade; missing the famous Apostle statues along the hospital roof. |
| Pópulo | ● | Church good; convent rear/cloisters remain a generic dressed box. |
| Torre/Porta de Santiago + Capela da Torre | ◐ | South-face window overlaps the niche/statue; oratory body has no pitched roof behind its bell gable. |
| São João do Souto | ○ | Modelled as a 7.33 m `'chapel'` despite being a 13 × 28.6 m parish church with an ornate facade and bell tower. |
| São Vicente | ◐ | Missing the blue-and-white azulejo facade; tower shaft starts at 8.33 m (floating on the nave roof) instead of rising from the ground. |
| São Victor | ◐ | No bell tower (prominent in real life); no azulejo trim. |
| Carmo | ◐ | Central tower box starts at 10.1 m inside the nave; should rise from the ground/portal block. |
| Falperra | ○ | Rectangular box; the real André Soares sanctuary is an octagonal plan with a convex-concave sculpted facade. |
| São João da Ponte | ◐ | White stucco with no bell-cote; real chapel is granite with a central double-arched *sineira*. |
| Misericórdia church | ◐ | Bespoke but a generic Renaissance box; real Mannerist three-tier portal/niche facade. |
| Chafariz de Largo Carlos Amarante | ● | Fine. |

### Civic buildings and squares

| Place | Match | Main gap / fix |
|---|---|---|
| Palácio do Raio | ◐ | Front block good; rear garden/courtyard wings omitted (model 25 × 11 m vs 44.5 × 36.5 m OSM). |
| Câmara Municipal | ◐ | Missing the grand exterior staircase with its blue azulejo monument panels, the rooftop balustrade/urns and the central bell-turret. |
| Paço dos Braganças | ◐ | P0-4. Also only the west front is overlaid; the U-shaped palace and its courtyard are not resolved. |
| Museu dos Biscainhos | ◐ | Only the street facade; the baroque garden, archway and fountain are absent. |
| Theatro Circo | ◐ | Missing the high rear stage fly-tower and the Beaux-Arts corner pavilions/cupolas. |
| Casa dos Crivos | ◐ | P1-2; otherwise the lattice bay is excellent. |
| Casa Rolão | ○ | Generic `palaceFront`; missing André Soares's curved gable, arms and sculpted surrounds. |
| Café A Brasileira | ● | Good corner L-front. |
| Arcada / Café Vianna | ● | Excellent; only a minor box overlap at the Lapa. |
| Torre de Menagem | ◐ | Missing the arms of King Dinis and the stair-turret cap. |
| Jardim de Santa Bárbara | ● | One of the best models in the project. |
| Chafariz dos Castelos | ○ | Modelled as an armillary-sphere fountain. Real fountain is a hexagonal castle bowl on eight putti, with **six turret spouts** and a crowned female statue of Braga (armillary sphere only above her). |
| Chafariz do Pelicano (Praça do Município) | ○ | Generic basin/orb; the pelican group is the whole point of the fountain. |
| Praça da República fountain | ● | Good. |
| Mercado Municipal | ◐ | P0-2 plus: interior reuses the Largo do Paço armillary fountain, and side windows are only visible from inside. |

---

## 3. Sanctuaries, culture, parks, riverside

| Place | Match | Main gap / fix |
|---|---|---|
| Bom Jesus basilica | ● | Dome/towers/portico convincing. The crossing cupola ends ~0.6 m above the towers (28.34 m vs 27.77 m); check against photos, where the facade silhouette reads as tower-led. |
| Bom Jesus escadório | ◐ | Only **8 fountains instead of 9** (Cinco Chagas + 4 senses + 3 virtues, not 5 senses). All seven statue fountains are identical; real ones have distinct iconography. Missing lower Pórtico stair and Via Sacra chapels. |
| Sameiro | ◐ | P1-4 and P1-5. Missing the single central Corinthian column of Nossa Senhora da Conceição (replaced by two circular monuments) and the monumental forecourt stair/crypt. Towers use tan stone instead of white stucco. |
| Elevador do Bom Jesus | ● | 249 m plan / 116 m rise / 274.7 m 3D matches reality. Cables run down the centreline **between** the tracks rather than one per track; duplicate floor boxes in the carriage; upper station lacks the sheave house/water-ballast gear. |
| MUZEU (former court) | ◐ | Main body and facades differ by ~1° (0.56 m wedge over 32 m); hardcoded Y; colliders not updated to 17.164 m. |
| Igreja dos Terceiros | ◐ | Missing the small side bell turret. |
| Biblioteca Lúcio Craveiro da Silva | ● | Very good; the Arco Judaico should be modelled, not just six granite blocks. |
| Museu Nogueira da Silva | ◐ | Street sign and flag are mirrored onto the rear garden elevation; side walls blank. |
| Seminário Conciliar / Pio XII | ◐ | P0-5; facade overlays only. |
| Espaço Vita / Capela Imaculada | ◐ | The contemporary white modernist chapel is rendered as a traditional pedimented granite facade. |
| Convento das Convertidas | ◐ | Facade stands ~1.1 m above the dressed OSM body. |
| Museu D. Diogo de Sousa | ◐ | Only the west entrance wall; south wing and Roman milestone garden absent. |
| São Martinho de Dume | ◐ | Solid stone arcade wall; real museum is a modern glazed shelter over the Suevic basilica. |
| Priscos parish house | ○ | Given a church pediment and cross (`annex(..., church=true)`) — it is a secular house. |
| Monte do Picoto | ◐ | Single flat deck; real park has multi-level cantilevered walkways. No binoculars. |
| Bom Jesus viewpoint | ◐ | Both binoculars point **backwards**, uphill at the basilica, instead of out over the city (`parks.js:61-69`). |
| Parque da Ponte | ● | Excellent ensemble. Café parasols spawn a second table + two chairs on top of the first. |
| Campo das Hortas | ◐ | Fountain orb overlaps the bespoke spire; no `CAMPO DAS HORTAS` plaque. |
| Ponte do Prado | ● | 204 m, 9 arches, camelback profile. The loop puts cutwaters on all 10 pier positions, including the two end abutments — check the real end piers. Missing the famous *recanto* viewing balcony; verify the arch profile (flattened ellipses vs the real semicircular *volta perfeita*). |
| Praia de Merelim | ● | Good; no bar/changing pavilion or swim buoys. |
| Parque Radical da Cividade | ● | Strong. P1-6; two funboxes overlap; one floodlight faces away from the bowl. |

---

## 4. Streets, rail, transit and hotels

### Featured streets

| Street | Match | Notes / improvements |
|---|---|---|
| Rua Nova de Santa Cruz | ● | The benchmark: Confiança soap works, São Vítor chapel, Peões arcades, contraflow cycle lane, 16 parking slots, CTT post box, Mobi.E charger. Only micro-gaps (some roof colours estimated). |
| Avenida Imaculada Conceição | ● | Santos da Cunha monument/roundabout/underpass, 14-storey tower, Lidl + PV canopy, industrial frontages, gantry, 25 bays. Improve: the two medians stop short of the Liberdade junction; more of the side-street corners are procedural. |
| Rua Cidade do Porto (EN 14) | ● | Matrizauto, Froiz parade, Renault arch, BK terrace, Ferreiros halt. Improve: the station platform issue (P1-1). |
| Rua Irmãos Sousa | ● | Praça Paulo Vidal, school, Minho Center edge. Improve: west-side forecourts are flatter than the real terraces. |
| Rua do Sol Nascente | ● | Stepped plots, 5 private pools, granite cubos, utility poles. Improve: rear gardens are simplified; the bend earth lot could use the real retaining walls. |

### Avenida da Liberdade

- **●** 640 m corridor, 48 OSM IDs, Theatro Circo, CTT clock tower, Liberdade Street Fashion, Mercure, Granjinhos, basalt meander, surveyed linden rows, 10 benches, 20 lanterns.
- Gaps: only 0.456 m façade shells (no depth behind); boulevard trees stop at `t = 288` short of João XXI; elevations/ornamental profiles are estimates (`liberdade.js:10`); Banco de Portugal is separate and not integrated into the parade.

### Rail, TUB and station

- Ferreiros: correct 1,668 mm Iberian gauge, 31.37 m catenary masts, 4 shelters, subway. Missing signals, turnouts, buffer stops, lineside fencing and ticket machines.
- CP 3400 EMU: each car shows only **4 wheel discs (2 axles)** and there is **no pantograph**; the real unit is Jacobs-articulated on 5 bogies (10 axles) with a roof pantograph. Ride is 57 s vs ~4 min scheduled.
- TUB: only **Line 43 outbound** exists; no return loop, no other routes. The 7.49 m 2026 electric minibus is a deliberate (and accurate) choice; the gap is network coverage, not the vehicle. 8 stops are correct.
- Platform 1 deck follows terrain (P1-1).

### Hotels

- 35 hotels handled. Only 6 get full 360° geometry (Meliá, INNSiDE, the four Bom Jesus hillside hotels); 12 bespoke/branded hotels dress only the street edge, leaving plain stucco flanks/rears.
- Meliá's see-through aperture, INNSiDE carriage arch, Vila Galé wings and the four hillside hotels are all strong.
- Gaps: INNSiDE's newer rear wings are separate OSM footprints and unmodelled; Vila Galé's west wing uses a hardcoded −30.976 m offset across the church; Burgus, Dona Sofia and João Paulo II get only a generic ground-floor entrance.

---

## 5. Major buildings still left to the procedural generator

These are real, named, central buildings that currently receive a generic `houses.js` box — several with nonsense fallback heights. They are the cheapest large realism win: an ID + height + `dress()` already removes the worst offenders. The list below is the notable subset; the full scan finds 49 within 2.6 km of the centre (excluding the two intentional generic cases noted at the end).

**Historic core / Sé**
- `953084304` Capela de São Geraldo — 13.3 m / 4 fl
- `953084305` Capela de São Nicolau — 6.8 m / 2 fl
- `953084306` Capela dos Reis — 6.8 m / 2 fl
- `1363722399` Capela de N. S. da Piedade — 6.8 m / 2 fl
- `953084302` Misericórdia de Braga — 13.3 m / 4 fl
- `398346443` Igreja de Santiago / Cividade — 10 m / 3 fl
- `747007504` Igreja de São Sebastião das Carvalheiras — 13.3 m / 4 fl
- `118358119` Igreja dos Jesuítas — 12.5 m / 4 fl
- `134656481` Igreja de Nossa Senhora-a-Branca — 12.5 m / 4 fl
- `108323630` Igreja de São Lázaro — 12.5 m / 4 fl
- `588507402` Igreja de Maximinos — 12.5 m / 4 fl
- `18557540` Igreja Matriz de Ferreiros — 12.5 m / 4 fl
- `153616030` Igreja Paroquial de Dume — 12.5 m / 4 fl (next to the modelled Dume museum)
- `383757750` Capela de São Bento — 6.8 m / 2 fl
- `383764627` Capela de Santa Justa — 6.4 m / 2 fl
- `234261710` Capela de Santa Tecla — 6.4 m / 2 fl

**Civic / education / health**
- `52775604` Tribunal Judicial de Braga — **3.4 m / 1 fl** (should be a large courthouse)
- `423244424` Universidade Católica Portuguesa — **3.4 m / 1 fl**
- `107495353` / `107495354` UCP Social Sciences / Theology — 12.5 m / 4 fl
- `761697619` Arquivo Distrital de Braga — 6.4 m / 2 fl
- `269301986` Arquivo Municipal — 9.5 m / 3 fl
- `686598026` Centro Cívico de São Vicente — **3.4 m / 1 fl**
- `210088372` Junta de Freguesia de São Victor — 6.4 m / 2 fl
- `1267062735` Junta de Freguesia de Real — 9.5 m / 3 fl
- `133871509` Inatel — 10 m / 3 fl
- `217575801` Cruz Vermelha Portuguesa — 15.6 m / 5 fl
- `399706853` Galeria dos Arcebispos — 6.4 m / 2 fl
- `159209216` Pavilhão Flávio Sá Leite (ABC de Braga) — 12.5 m / 4 fl (a major arena)
- `167193932` Castelo — Laboratórios de Inovação — 6.8 m / 2 fl
- `133659727` Centro de diagnóstico de São Lázaro — 10 m / 3 fl
- `287327871` Trofa Saúde Braga — 10 m / 3 fl

**Churches outside the centre**
- `914802540` Igreja Paroquial de Santo Adrião — 6.4 m / 2 fl
- `159203541` Capela de Santo Adrião — 6.4 m / 2 fl
- `355333953` Igreja Adventista do Sétimo Dia — 12.5 m / 4 fl
- `795176639` Capela de São Gregório — 12.5 m / 4 fl
- `133660812` Capela Senhor da Saúde — 6.4 m / 2 fl
- `1387752064` Capela do Senhor do Alecrim — 6.4 m / 2 fl
- `167650438` Igreja de Lomar — 12.5 m / 4 fl
- `167650448` Antiga Igreja Românica de Lomar — 12.5 m / 4 fl
- `892203158` Igreja de Lamaçães — 12.5 m / 4 fl

> Note: `Lar de Idosos de São José` (`146342992`, tagged `church`) and the small `11244034` annex next to the Termas are intentionally generic — do not "fix" those.

---

## 6. Streetscape and procedural-city improvements

These affect the 98% of the city outside the hand-built corridors and are therefore the highest-leverage systemic work.

1. **Calçada portuguesa.** Only five squares get bespoke canvas patterns (`ground.js:38-85`); pavements elsewhere use a plain concrete flagstone. Add a reusable black/white limestone mosaic shader with 4–6 regional patterns (diamond, wave, star) and use it on `PAVEMENT`/`PRECINCT` in the historic families. (`surfaces.js:383-389`, `streets.js`.)
2. **Azulejo variety.** Only cobalt `S.blue` and ochre `S.rust` exist. Add green/yellow/burgundy *azulejos de relevo*, tiled friezes around doors/eaves, and mid-century *pastilha* mosaics. (`avenues.js:8-15`, `surfaces.js:266-283`.)
3. **Balconies and window surrounds.** Outside the featured streets there are six flat loggia presets and one iron balcony. Add Braga's stone-corbel *varandas*, recessed glazed *marquises*, wooden *gelosias*, baroque window aprons/pediments and mansard/dormer attics. (`frontages.js:46-92`, `houses.js:110-136`.)
4. **Roundabouts.** Except Santos da Cunha, roundabouts have no monument, fountain, kerbed floral island, yield spiral or lane markings — only a dashed ring and a generic blue plate. Build a small library of 3–4 Braga roundabout treatments and select by radius/arterial class. (`roadpaint.js:186-201`, `wayfinding.js:158-167`.)
5. **Bridges and tunnels.** Every procedural bridge shares the same 0.745 m concrete box, cylindrical piers every 31 m and steel rails; every tunnel the same 4.513 m ceiling. Add arched masonry viaducts over the Este/Cávado, portal wing walls, emergency niches/SOS, variable-message signs and acoustic cladding. (`crossings.js:115-172`, `tunnelfit.js:112`.)
6. **Traffic signals.** One cantilever pole and a global 20 s two-phase cycle; no left-turn phases, pedestrian countdown, flashing amber, speed cameras or bus-lane red paint. (`roadpaint.js:242-301`.)
7. **Parking and kerbs.** Only 14 streets have carved bays. Add disabled/loading bays (`CARGAS E DESCARGAS`), parking meters, lowered driveway crossovers and chamfered kerb joints city-wide. (`streetparking.js:11-175`.)
8. **Street clutter.** Recycling banks, bins and utility cabinets exist only on three streets. Instance them procedurally at corners and near cafés, with the same care as the hand-placed Santa Cruz props. (`props.js`, `wayfinding.js`.)
9. **Green.** Tree rows are baked from DGT/OSM only along featured avenues; add procedural street trees to the 15 avenue families using their existing `trees` spacing, with pits/grilles. (`avenues.js:7-64`, `addresses.js:176-204`.)

---

## 7. What already matches real life well

Worth protecting while fixing the above:

- **Coordinates and headings** are consistently correct to a few metres; the OSM-derived footprints, street axes and terrain make the city recognisable from the air.
- **Rua Nova de Santa Cruz** (Confiança, São Vítor, Peões) and **Avenida da Liberdade** are unusually faithful, down to shop names and civic numbers.
- **Elevador do Bom Jesus**: 249 m plan, 116 m rise, 274.7 m inclined length, 46.6% grade — the real numbers.
- **Ponte do Prado**: 204 m, 9 arches, camelback deck, cutwaters.
- **Estádio Municipal**: two side stands and open goals are correct, and the seats are grey rather than fictional red; the roof and cliff still need work (see §9.1).
- **Meliá, INNSiDE, the four Bom Jesus hotels, the Santa Cruz frontages, the Mercado interior stalls, the Radical skatepark and the Jardim de Santa Bárbara** are all high-quality bespoke work.
- **TUB Line 43** follows the real alignment, including the Caires surface bypass and all eight stops.

---

## 8. Suggested order of work

**Sprint 1 — done in this pass (see the fix log):**
Roman Theatre sign; market wall loop; Paço dress; Seminário height; Crivos loop; Santa Cruz pilaster; Sameiro octagon faces; tower windows; radical overlay; binocular flip; café parasol duplicate.

**Sprint 2 — missing heritage:**
7th Sete Fontes house; the four cathedral chapels + Misericórdia block (dress with correct heights first); Chafariz dos Castelos rebuild; Chafariz do Pelicano; Sameiro octagon face trim + central column; São João do Souto rebuild.

**Sprint 3 — station and transit:**
Platform grade from rail profile; CP 3400 axles/pantograph; signals/buffer stops; TUB return loop; one more route.

**Sprint 4 — modern Braga:**
See §9. Prioritise the Tribunal, UCP, Pavilhão Flávio Sá Leite, Castelo Labs and the hospital/UMinho fixes, then the Forum hall, Cegid height, aerodrome hangars, and the Nova Arcada/Braga Parque frontages.

**Sprint 5 — systemic streetscape:**
Calçada shader, azulejo set, balcony kit, roundabout kit, bridge/tunnel kit.

---

## 9. Modern Braga (stadiums, campus, hospital, shopping, industry)

### 9.1 Estádio Municipal de Braga — "A Pedreira"

**Modelled well:** the siting follows the OSM pitch (`pitches.js:3`, −405.97 / −1388.21, `a = −0.8707`), and the DEM puts the high ground at local +Z, so the quarry is at the correct end. Two lateral 127 × 45.5 m stands, 26/27-row banks, open goals and a 20.6 × 11.1 m scoreboard embedded in the rock (`stadium.js:132-133`) give the right silhouette.

**Improvements:**
- The quarry wall is only **~31 m** high (`stadium.js:116`) and reads as eight stepped, terraced rows; the real cliff is **40–50 m** and near-vertical. Raise the profile and reduce the terracing.
- The roof is a 63 × 130 m sagging strip with thin steel spans (`stadium.js:95-107`) and **no masts, cables or anchorages**; the cable-suspended roof is the building's defining feature. It also overhangs the pitch by ~26 m while leaving the rear 8.7 m of the stand open — align it to the stand.
- Seats are **light warm grey** (`0xa9a59b` / `0x9b978f`, backs `0x747d81`); the real seats are a darker grey/charcoal. Darken them.
- Missing the **5,000 m² underground plaza** with its stairs/lifts, plus the north-west access bridge/viaduct and the cable anchor buttresses.
- The 26/27-row banks give ~53 rows per stand; check against the real ~30-row tiers and adjust if the stands read too tall in-game.

### 9.2 Estádio 1.º de Maio

**Modelled well:** two 184.5 m × 12.8 m banks with 31 rows, four 25 m floodlight masts, a press box, and the 83.4 × 176.6 m eight-lane running track painted into the ground texture (`ground.js:89-96`). The track oval is correctly longer than the straight banks.

**Improvements:**
- Only the **+Z end** gets a curved terrace (`stadium.js:197-209`); the −Z end is open, so the bowl is not the continuous granite amphitheatre. Add the opposite end terrace.
- Exterior elevations are plain concrete; the real stadium's **monumental granite arcades/colonnade** (Travassos Valdez, 1946–50) are the defining feature and are absent. Add an arched granite skin to the outer wall.
- The presidential tribune is a 53.6 × 5.6 × 3.7 m glazed box with no roof/canopy volume of its own; add the covered tribune.
- The track exists only as paint; add 3D kerbs and the field-event areas.
- Floodlight masts are vertical; the real masts are tilted toward the pitch.

### 9.3 Parque Desportivo da Rodovia, INL and the municipal pools

**Modelled well:** five FIFA-marked pitches (104.7 × 67.2 m down to 44 m five-a-side) with ball fences, two basketball courts, three sand courts, 13 floodlight masts, the climbing arch, the skate bowl, the three-gable tennis/padel hall, the 7.53 m pool hall with a real 50 m basin, and the two hotels. This is one of the most complete modern ensembles.

**Improvements:**
- Padel courts use the correct 20 × 10 m footprint but have **no glass walls** — the characteristic 3 m glass back/side panels are what makes a padel court recognisable (`rodovia.js:1201-1217`).
- The INL is mostly zinc-clad: glazing appears only on selected facade runs (`rodovia.js:211-269`), and its white circular entrance is a curved segment plus two 12 m drum signs, not a projecting drum volume. Add the continuous curved glazing and project the entrance.
- The climbing arch needs its two piers separated and grip panels/bolt-on holds; at present it reads as a smooth faceted shell (`rodovia.js:788-823`).
- The skate bowl coping/rim should be a sharper steel edge; the current rounded concrete lip softens the bowl.
- The pool hall's barrel-vaulted roof and roof lights are simplified; a glazed gallery/spectator deck and the outdoor 50 m basin markings are worth adding.

### 9.4 Universidade do Minho — Gualtar

**Modelled well:** the campus, the general library (Building 4) with its colonnade base and north curtain-wall reading room, CP2, the medical school's seven-ring plan and the west engineering/education blocks.

**Improvements:**
- **Duplicate OSM ID `11336262`** exists twice in `city.json.gz`: a 141.2 × 96.2 m, 3-floor academic complex with four courtyards at (2382, −1232), and a 10.3 × 10.5 m sliver. `world.js:152` keeps the last, so `academicBlock` builds a 10 m tower on the sliver while the real engineering block is never claimed and falls back to procedural housing (`university.js:222-228`). Merge the duplicate or claim the large footprint explicitly — this is the highest-impact modern-building bug.
- The campus **sports hall** is not built: `6694498` (122 × 49 m) is treated as a two-level classroom block. Give it a pavilion profile, high clerestory and blank end walls.
- The palette is pale stone (`university.js:67`), not UMinho's red-brown brick and white concrete.
- Covered walkways between blocks and the canteens are missing; they are a large part of the campus's real character.

### 9.5 Hospital de Braga

**Modelled well:** the Agora (24.79 m, 97.4 × 126.6 m), outpatient clinic (20.53 m), technical pavilion (24.84 m), four wards (26.24 m), the 16.25 m helipad deck with green perimeter lights, the emergency drop-off and the 39.6 m glazed link. The compact Sete Fontes campus is correct.

**Improvements:**
- All four wards are identical 51 × 46 m blocks and share **one base height** (`hospital.js:114-118`), although the plot falls several metres; on the downhill side the bases float, uphill they bury. Sample `block.ground` per ward and step the podium.
- The wards are only 1.5 m taller than the Agora and have no distinct roof plant; the real bed towers read taller and more varied. Add the taller ward massing and roof services.
- The Agora is an applied 35.4 × 21.1 m facade, not a projecting glazed atrium volume; the real glass front and green heart are the building's public image. Model the atrium volume.

### 9.6 Shopping centres

- **Nova Arcada:** six bespoke blocks, but each uses a single ground height on a hillside with **10–16 m of fall across one footprint**. Example: `827832127` has `ground = −93.3` while its footprint spans −101.1…−86.4 and is only 3.4 m tall — the downhill half floats and the uphill half is buried. Use stepped podiums / per-corner ground (`shopping.js:25-165`). IKEA is only a blue panel and yellow letters on one block; it needs its own blue-box volume and dedicated entrance.
- **Braga Parque:** the single 222.9 × 287.0 m, 19.32 m volume and west portal are correct, but most of the 40-facet perimeter is blank stone. Add the separate multi-storey car-park massing, the service yard and the stepped loading bays.
- **Forum Braga:** only a 68.1 × 10.6 m portal at (224.8, 906.24) is bespoke; the 109.2 × 212.7 m exhibition hall is a dressed 11.77 m box 104 m north (`modern.js:152-176, 261`). The ensemble does not read as one building — connect the portal to a modelled hall.
- **Minho Center:** claimed and built at 14.4 m; the interior mall roof and the Av. Robert Smith frontage are the remaining weak points.

### 9.7 Industry, circuit and airfield

- **Bosch / Aptiv / Cegid / FEHST:** the halls, solar canopies, courtyards and 123 marked parking bays are modelled; the site reads correctly from the ring road. Cegid Primavera is drawn at **40.11 m (≈12 storeys)** although its OSM/collider is 35.48 m / 9 floors — drop 1–2 storeys. Add the Bosch restaurant/office bridge.
- **Circuito Vasco Sameiro:** the 602-point OSM loop computes to **2,884 m**, within 4% of the real ~3 km; the pit block, 19 garage bays, gantry and grid are there. Add the race-control tower/paddock, tyre walls and gravel traps.
- **Aeródromo de Braga:** the 940 × 24 m runway and two hangars are modelled, but four more 33–34 m sheds (`507427832`–`507427835`) are neither removed nor rebuilt, so they render as generic 1–3 storey blocks with windows; runway centreline/threshold markings are also absent.

### 9.8 Schools

The school sites — Carlos Amarante, D. Maria II, Alberto Sampaio, Sá de Miranda, Maximinos, D. Diogo de Sousa, João Paulo II, the Calouste Gulbenkian Conservatory, and the Sete Fontes and São Frutuoso basic schools — are bespoke with satellite infill, correct palettes (oxide-red bays at Alberto Sampaio, teal canopies at Maximinos, the guitar sculpture and pergola) and signage. Remaining gaps are finish-level: window reveals, covered walkways between pavilions, and the D. Maria II terraces stepping with the slope.

---

## Appendix — key files

| Area | Files |
|---|---|
| Historic core | `landmarks.js`, `heritage.js`, `churches.js`, `civic.js`, `squares.js`, `vinha.js`, `market.js` |
| Sanctuaries / culture | `sanctuaries.js`, `funicular.js`, `incline.js`, `culture.js`, `museums.js`, `parks.js`, `riverside.js`, `prado.js`, `radical.js` |
| Streets | `santacruz*.js`, `imaculada*.js`, `cidadedoporto.js`, `portohalls.js`, `portoferreiros.js`, `irmaos.js`, `solnascente*.js`, `liberdade.js` |
| Rail / transit | `rail.js`, `ferreiros.js`, `train.js`, `stationways.js`, `platforms.js`, `bus.js`, `transit.js` |
| Hotels | `lodgings.js`, `lodgingHeritage.js`, `lodgingHills.js`, `lodgingModern.js`, `lodgingDetails.js` |
| Procedural city | `blocks.js`, `houses.js`, `frontages.js`, `avenues.js`, `paving.js`, `streetparking.js`, `roadpaint.js`, `wayfinding.js`, `structures.js`, `passage.js`, `tunnelfit.js`, `portalclearance.js` |
| Modern | `stadium.js`, `pitches.js`, `rodovia.js`, `university.js`, `schools.js`, `hospital.js`, `modern.js`, `enterprise.js`, `shopping.js`, `minhocenter.js`, `central.js`, `retail.js`, `factories.js`, `factoryGround.js`, `factoryParking.js`, `motorsport.js`, `circuit.js`, `aerial.js` |
