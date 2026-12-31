# Phase 3 walking routes · 31 December 2026

Remake routing evidence only. The paths in `remake/world/manifest.json` are
inferred for gameplay. They are unsuitable for navigation or measurement.
No street approval changed. The read-only snapshot and original game stay as supplied.

## Sources and coverage

- Checked the original `54735f4:src/world/places.js` entries for Arco, República,
  the theatre, Palácio do Raio, the railway district, shopping centres and hills,
  plus the original street endpoint rules in `src/world/navigation.js`.
  Remake stops use `world.centre.walk`, `station.walk` and `centre.sights`.
  `src/navigation.ts` resolves walking legs in both directions. The player
  follows the same streamed collision and walking support as in free roam.
- The seven routes use existing map numbers. The regional names are inferred
  label positions checked with the archived district lookup on the actual
  snapshot. The map uses metres in the game frame, X east and Z south.
- Mapillary thumbnails below are study material in the ignored reference cache.
  No photograph or additional lettering enters the game.

## Avenida Central to BragaShopping

Footways 8785 and 9691 connect the garden apron with the bandstand.
The remake now continues along crosswalk -15, crosses both carriageways
and turns west on the forecourt to the east door approach (237.7, -204.1). The former
graph doubled back through Praça da República and Museu Nogueira da Silva.
Checked the before view `phase3-central-before.png` and both directions with
the game controls. Mapillary 1073022740541690, 26 November 2023, facing west
269°, shows the north façade line, lamps and parked cars. It does not show
the full walk across the garden. The original sight stops on the garden side of the road. It is a viewpoint,
not a door threshold.

Online follow-up via the project Mapillary helper, beyond the first batch of
nearby images. [Garden towards the bandstand](https://www.mapillary.com/app/?pKey=979715840333178)
and [east lawn](https://www.mapillary.com/app/?pKey=606666265586445), both
15 February 2025, bearings 321° and 323°, show the square paving, raised
lawn edge and gallery. [Close view](https://www.mapillary.com/app/?pKey=642962848386506)
shows granite edging, white panels and pierced eaves. [Visit Braga](https://visitbraga.travel/highlights/espacos-culturais/coreto-da-avenida-central/)
confirms the octagonal granite base and iron supports. The placement on the
apron between 9691, 9692, 8782 and 8790, dimensions, roof profile and
ornament are inferred. Checked the original central.js promenade and
scenery/addresses.js centralTrees. The original parks.js parkCoreto
belongs to Parque da Ponte and is a different structure. The new
`centralBandstand` exterior owns one octagonal collider and no interior.
The westbound [street view](https://www.mapillary.com/app/?pKey=145053230976485)
of 30 June 2019 shows a striped crossing, parked cars and shop entrances.
The snapshot fixes the crossing axis. Stripe dimensions are inferred.
See the [crossing and tunnel check](phase3-central-tunnel.md). The camera metadata
reports 0° but the distant keep identifies the direction as west.
Compare `phase3-band-level.png` and `phase3-band-after.png` at pedestrian height.

## Theatro Circo to Palácio do Raio

Follow 8787 south from the theatre, turn west at link 8768, use 8769 and
turn onto the Rua do Raio approach near 1730. See
`phase3-liberdade-before.png`. Mapillary 2155731905347633, 21 March 2026,
panorama centred 335°, shows patterned paving between shopfront and
planting. The connection at the bend is inferred for walk clearance. The
first straight cut hit the adjacent wall. Both directions passed the corrected
route. This check is independent of façade and paving approvals.

## Sameiro upper landing

The original `src/landmarks/sanctuaries.js` locates Sameiro at (4601.4, 905.3)
with angle 1.744. In the remake compare building 146227475, paths 10201,
10202 and 20655, `sites/sameiroSteps.mjs`, `src/world/ground.ts` and
`src/viewer.ts`. On the return to Bom Jesus the previous line hit the
side of the stairs near (4575.65, 896.55). Cross at x=4579 by the flatter
upper landing between the two monuments. The alignment is inferred from
the rendered stairs and fitted terrain. See `phase3-sameiro-crossing.png`.
The route keeps the 0.55 m step limit in both directions.

## Avenida Robert Smith footbridge

The Cegid approach to Minho Center passes above the lower road. The previous
segment from (1699, 940) to (1819, 922) left the deck near (1812.3, 923).
The GPS now follows the exact packed vertices of 17737, 17739 and 17738
beside carriageway 2320, near the join to 207. Sampled worst height change
on the upper route fell from 0.61 m to 0.13 m or less. See
`phase3-robert-before.png` and `remake/test/navigation.test.mjs`.
Mapillary 868971515097814, 18 December 2023, bearing 179°, shows the
underside and columns from the lower road. The upper deck is visible in the
[eastbound view](https://www.mapillary.com/app/?pKey=771721037046621),
17 November 2018, 80°, and the [turn-off view](https://www.mapillary.com/app/?pKey=304309964559418),
25 January 2020, 128°. The [reverse view](https://www.mapillary.com/app/?pKey=146259524207499)
and [nearer frame](https://www.mapillary.com/app/?pKey=2926230594329382),
2 March 2019, 262° and 260°, show a raised outer pavement and pale
panelled barrier. Checked the original `src/scenery/crossings.js`
smithStreet, `src/world/sites/robertSmith.js` and snapshot carriageways
2320/2321. The remake follows the two outer deck edges on ways
1463242653 and 1467468538 (17739 and 18657). The frame spacing and
height are inferred. The shell uses the existing floor edge and has no
2D wall across the lower road. See `phase3-road-level.png` and
`phase3-road-after.png`.

## Next check

Compare the road markings and portal finishes with more recent street imagery.
Continue the separate Minho Center junction audit.
