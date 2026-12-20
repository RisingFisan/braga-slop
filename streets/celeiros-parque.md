# Avenida do Parque (Celeirós) · 2026-12-19

Covers the 8 exclusive packed road IDs forming the divided entrance avenue
between EN 14 and Parque Industrial de Celeirós / Rua da Levada:

| ID | Fingerprint | Role | Length | Flags / Lanes | Visual | Behaviour |
| --- | --- | --- | --- | --- | --- | --- |
| 5333 | `77952edc484a658a` | EN 14 SB exit ramp | 43.2 m | `k=4 w=4.4 f=1` | `review` | `active` |
| 6547 | `a85ea0d0971ef31d` | EN 14 NB entry slip | 29.9 m | `k=3 w=3.9 f=1` | `active` | `active` |
| 8405 | `cf2abdba70368069` | Merge throat | 15.6 m | `k=2 w=3.8 f=1` | `blocked` | `active` |
| 12617 | `22c3b8661b21ff56` | NW-bound carriageway | 123.4 m | `k=2 w=3.8 f=1` | `blocked` | `active` |
| 3697 | `c410fb3ec44e98f9` | SE-bound carriageway | 150.0 m | `k=2 w=3.8 f=1` | `blocked` | `active` |
| 5342 | `a66e2c9589bbbd06` | EN 14 SB merge ramp | 61.7 m | `k=3 w=3.9 f=1` | `active` | `active` |
| 12618 | `56b21fa926a561f2` | NW two-way connector | 8.4 m | `k=2 w=5.6 f=0` | `blocked` | `active` |
| 12619 | `42e5a5ef19cb2828` | Median crossover | 10.5 m | `k=3 w=5.7 f=0` | `blocked` | `active` |

## Street evidence

Cached under `.cache/refs/celeiros-parque/` (`en14-5333`, `en14-6547`,
`en14-5342`, `en14-flats`, `en14-junction`). No Mapillary or KartaView
street-level frames exist west of `x = -2352` along Avenida do Parque:
`mid-boulevard`, `nw-junction` and `panos-wide` returned 0 items, and
`mid-wide`/`nw-wide` nearest frames sit 146–157 m away on EN 14 or Rua de
São Lourenço. KartaView returned 0 frames at the NW end (41.5094, −8.4543).

Usable Mapillary frames inspected (all on EN 14 looking at 5333, 6547 and
the 5342 merge nose):

| Date | Frame ID | Position / Heading | Evidence |
| --- | --- | --- | --- |
| 2019-08-15 | 1354556018258772 | −2321.5, 4572.6 · 205° | 5333 exit taper, outer curved kerb & footway, rear of 3-post gantry, fingerpost, island pines |
| 2019-08-15 | 951920755603654 | −2331.7, 4597.5 · 201° | Diagonal white gore hatching at 6547 mouth, twin-post directory totem (text illegible), pines |
| 2019-08-15 | 657231055117730 | −2335.7, 4608.5 · 200° | 5342 merge gore hatching, twin concrete utility poles, red octagonal STOP sign facing SB |
| 2019-08-15 | 789831915052451 | −2363.9, 4641.1 · 24° | 5342 nose island, blue mandatory keep-right arrow disc, twin concrete poles |
| 2019-02-24 | 670134647136794 | −2335.7, 4578.4 · 203° | 5333 broken exit dashes & gore hatching, island pine cluster, fingerpost |
| 2019-02-24 | 594090001492948 | −2326.5, 4556.4 · 202° | 5333 mouth approach, rear truss of 3-post gantry on outer NW verge |
| 2019-02-24 | 526490258519966 | −2345.4, 4601.4 · 203° | 6547/5342 mouth hatching, directory totem, twin concrete poles |

### Missing views requested from the user

1. **8405, 12617, 3697** (both directions along the divided avenue from
   EN 14 throat `−2367, 4595` to NW end `−2463, 4485`): pavement markings,
   central median treatment (kerbs, grass, parking bays), the two crossings
   at `−2416.7, 4555.5` and `−2408.4, 4550.5`, lamps, walls, trees, and
   surrounding industrial/village façades.
2. **12619** (median crossover `−2431.1, 4514.2` to `−2439.7, 4520.3`):
   surface markings, priority signs, kerbs and turning radii.
3. **12618** (NW connector `−2463.7, 4485.6` to `−2458.8, 4478.8`) and the
   junction into Avenida Parque Industrial dos Celeiros / Rua da Levada.
4. **Inner curves of 6547 and 5342** (west of `x = −2352` and NW of
   `x = −2369`), plus clear close-ups of the **directory totem** and
   **fingerpost** if readable lettering is desired.

## Baseline & implementation

Baseline 1280×720 captures inspected in `.cache/capture/celeiros-parque/`:
`before-aerial.png`, `before-en14-junction.png`, `before-en14-merge.png`,
`before-5342-mouth.png`, `before-median.png`, `before-crossover.png`,
`before-merge-ground.png`, `before-nw-junction.png`,
`before-nw-junction-ground.png`, `before-nwbound-mid.png`,
`before-sebound-mid.png`.

Implemented in `src/world/sites/celeiros/parque.js` and
`src/streets/celeiros/parque.js`:

- **Slip ramp markings (`5333`, `6547`, `5342`)**: solid outer/inner edge
  lines, broken exit/entry/merge taper dashes, and diagonal white gore
  hatching clipped strictly to `ASPHALT`/`CHANNEL` inside each streamed
  96×96 m tile.
- **Outer verge of `5333`**: rear steel truss and three posts of the
  direction gantry (`gantryBack` at `−2344.2, 4578.8`), no front copy.
- **North gore island (`5333`/`6547`)**: two-blade blue/white fingerpost
  (`fingerpost` at `−2351.8, 4599.0`), no text.
- **South gore island (`6547`/`5342`/EN 14)**: twin-post multi-band
  directory totem (`totem` at `−2355.8, 4609.2`, no text), four tall
  bare-trunked maritime pines (`islandPines`), twin perforated concrete
  utility poles with crossarms and insulators (`twinPoles`), round blue
  mandatory keep-right arrow sign facing northbound EN 14
  (`keepRightSign` at `−2364.8, 4636.6`), and red octagonal `STOP` sign
  facing southbound `5342` merge traffic (`stopSign` at `−2365.4, 4632.8`).

All added props sit on unpaved grass (`pave === -1`), keep ≥1.75 m from
adjacent road/footway edges, and register solid collision bounds in
`bounds(w)`. No changes were made to the un-evidenced northwest/mid roads
(`8405`, `12617`, `3697`, `12618`, `12619`).

## Uncertainties and inferred details

- Exact spacing, band colours and heights of the directory totem,
  fingerpost, gantry rear frame, pine positions/heights and twin concrete
  pole crossarms are estimated from 2019 low-resolution thumbnails.
- Lettering on the directory totem, fingerpost and gantry front was
  omitted because it is illegible or unseen.
- The `area kind=6` parking rectangles along `12617`/`3697` are left as
  packed OSM geometry until reference imagery arrives.
- Note from `before-merge-ground.png`: a turning van briefly looked tilted
  near `8405`; automated 6 m/s segment physics showed zero obstacles and
  smooth speed (`minSpeed > 5.97 m/s`) across all 8 roads.

## Post-build capture commands

```sh
npm run capture -- --at -2340,4572 --heading 15 --size 1280x720 --out .cache/capture/celeiros-parque/after-en14-5333.png
npm run capture -- --at -2342,4615 --heading 202 --size 1280x720 --out .cache/capture/celeiros-parque/after-en14-6547.png
npm run capture -- --at -2366,4648 --heading 195 --size 1280x720 --out .cache/capture/celeiros-parque/after-en14-5342-nb.png
npm run capture -- --at -2375,4622 --heading 168 --size 1280x720 --out .cache/capture/celeiros-parque/after-5342-merge.png
npm run capture -- --at -2355,4608 --aerial 95 --size 1280x720 --out .cache/capture/celeiros-parque/after-en14-aerial.png
```

## Behaviour

Verified in `tests/celeiros-parque.test.mjs`:

- Paving (`ASPHALT`/`CHANNEL`/etc.) and clearance (`!w.blocked(x,z,0.95)`)
  sampled every 0.5 m across all 8 road IDs.
- Endpoint routing on foot (both ways) and by car (permitted directions)
  with zero obstructions at 0.28 m clearance.
- First car model driven segment-by-segment at 6 m/s across all 8 IDs
  with `minSpeed > 5.8 m/s`.
- Live mixed traffic, bus clearance, `6547` left-turn across EN 14, and
  pedestrian crossing behaviour at `−2416.7, 4555.5` and `−2408.4, 4550.5`
  remain open for in-game observation.
