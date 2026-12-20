# Avenida da Liberdade at Theatro Circo, 19 December 2026

This pass extends the [southern garden work](liberdade-gardens.md) north
from crossing 8767 to 8764. Both mosaic walks gained 25 pairs of panels
over 64 m each, from t = 63.69 to −0.31 in the avenue frame. They meet the
previous work without a gap. The older single pattern still continues north
near 8764. The route checks extend beyond the decorated portion.

## Coverage

All distances are in-game route lengths. Both directions gave the same
length. The last column gives the largest change in floor height between
consecutive samples at most 0.20 m apart.

| Road | From | To | Length (m) | Change (m) |
| --- | --- | --- | ---: | ---: |
| 8769 west walk | 246.5,63.7 | 218.4,−0.1 | 69.71 | 0.007 |
| 8770 east walk | 263.7,56.8 | 235.6,−7.6 | 70.26 | 0.007 |
| 8787 centre | 256.5,60 | 228,−3.9 | 69.97 | 0.007 |
| 8767 post office | 246.5,63.7 | 263.7,56.8 | 18.53 | 0.001 |
| 8765 south corner | 237.7,43.8 | 254.7,36.2 | 18.62 | 0.001 |
| 8766 theatre | 227.6,20.9 | 244.7,13.3 | 18.71 | 0.001 |
| 8764 north end | 218.4,−0.1 | 235.6,−7.6 | 18.76 | 0.001 |
| 8788 Rua Doutor Gonçalo Sampaio | 195.9,71 | 240.1,49.3 | 49.24 | 0.001 |

Only the last segment of 8788 was route tested. Visual changes there cover
the theatre wing at the avenue junction. Keep the rest of the side street
and all three long walks open.

## Reference views

Run `npm run refs -- --at 237,34 --radius 38 --kind any --limit 14`.
Use the frame IDs to identify the views if the order changes. Match the
rounded corner and the post office arches because the coordinates of the
March pass are offset. Inspect thumbnails before using the panorama helper.

| Mapillary date | Frame | Heading | What to compare |
| --- | --- | ---: | --- |
| 2026-03-21 | 1127731426245882 | 307.3° | Extract 336°, pitch 4°, horizontal field 80°. Pink return, stepped side doors, balustrade and paired keys near 8767 looking towards 8765. |
| 2026-03-21 | 1635322388238643 | 280° | Post office and theatre corner on 8788. Inspect the full panorama for the dark and light paving. |
| 2026-03-21 | 1345607174262907, 4402483676668582 | 259.6°, 245.8° | Side windows and door spacing on the north side of 8788, looking back towards the avenue. |
| 2025-02-23 | 3902477040070147 | 73° | Flat view across the junction. Corner steps, paving dividers, east shops and lanterns. |

The [Who Trips photograph](https://whotrips.com/2022/10/26/theatro-circo-uma-das-mais-bonitas-salas-de-espetaculo-em-portugal/)
from 20 July 2022 (image metadata), looking northwest from the east walk,
shows the entire frontage around 8766. A zoom of the central bays confirms
the gold serif lettering THEATRO CIRCO, white window divisions, balcony
rail and fanlights. Cross-checked the uncovered north wing against the
[avenue photograph](https://commons.wikimedia.org/wiki/File:Avenida_da_Liberdade_(Teatro_Circo),_Braga.jpg)
and the [Faz Cultura image](https://www.fazcultura.pt/ficheiros/home/projeto_theatrocirco.png).
The posters vary across views. No temporary copy or small print added.
Used the March 2026 pass for the current south corner and the earlier
unobstructed elevations for fixed architectural details. No photographs ship.

## In-game comparison

Run `npm run capture -- --size 1280x720` plus the options below, with
`--out .cache/capture/circo-after-NAME.png`. The first four also have local
baselines with `before` in place of `after`. All use the default 13:00 time.

| Name | Options | Finding |
| --- | --- | --- |
| north | `--at 247.3,66 --heading 336 --pitch -7 --fov 69` | Paired ribbons continue past the old break. Theatre doors replace a generic apartment frontage. |
| south | `--at 217,0 --heading 156 --pitch -6 --fov 69` | Clear west walk and entrance apron. The change to the older motif remains visible at this end. |
| front | `--at 246.2,15.1 --heading 247 --pitch 14 --fov 82` | Replaced the canopy, flags, round pediment and sign panel with a balcony, straight parapet and gold letters. Lowered the capitals after the first comparison showed obscured letters. |
| aerial | `--at 241,29 --aerial 73` | Checked both paving runs, the gaps between planted beds and the two theatre footprints. |
| angle | `--at 238.9,54 --heading 297 --pitch 9 --fov 95` | Side elevation and junction with 8788. |
| steps | `--at 239,50 --heading 302 --pitch -5 --fov 81` | Checked the three side flights and the lower avenue threshold after accounting for the raised paving. |

## Behaviour and limits

Use `node --test tests/liberdade.test.mjs` to check the panel area and height,
both building outlines, visibility of the lettering from the map arrival,
entrance clearance, step heights, bypasses and the walking routes above.
Also sampled the routes with addresses and world objects enabled and the
three local landmark batches registered. No wall, fixture or water hits.
The nearest sampled bed edge was about 0.99 m from the centre route.
Normal car routing excludes these pedestrian paths. Vehicle lanes, parking,
signal phases and bus stops do not apply on these segments.

On 19 December 2026, `npm run build` and `npm run ci` passed, including
524 tests and seven route checks. The generated offline page was 93.12 MiB.

Doorways are exterior detail. The model follows the angular packed corner,
so the curve, relief, roof profile, window spacing and step dimensions
remain approximate. Flower colours are seasonal and tree positions estimated.
Recheck the east storefronts, Wells threshold, service and cycle access,
crowd movement and the contrasting side-street paving. Continue north from
8764 towards 8763. No approval has been recorded.
