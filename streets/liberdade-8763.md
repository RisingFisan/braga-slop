# Avenida da Liberdade from 8764 to 8763, 19 December 2026

This continues the [theatre audit](liberdade-circo.md). The three longitudinal walks and two transverse links are pedestrian paths. Paired mosaics extend 28.16 m on each side, covering the whole block and joining the previous paving at t = −0.31. The older single spiral resumes north of t = −28.47.

## Evidence

- Requested current west and east views. The owner supplied two Primor photographs and two Google Maps obliques on 19 December. Capture dates unknown. Local study copies only in `.cache/refs/lib-8763/user/`. Views 0–1 face the west frontage, one oblique and one straight on. They confirm the white serif PRIMOR over a red wave, illuminated surround, shallow stone sill and pink left display. Omitted small print, interior brands and editorial overlays. Views 2–3 look east and west. Used the roof breaks, position of the oriel, pale blue five-bay elevation, paired red fascias, cream balconies and planted islands. East lettering and thresholds remain unclear.
- [Primor’s directory](https://pt.primor.eu/pt_pt/lojas/braga) confirms the address. [O Minho](https://ominho.pt/braga-fechou-hoje-a-zara-da-avenida-da-liberdade/) reports the Zara closure on 31 January 2025. The packed outlet is stale. Use the [older west elevation](https://commons.wikimedia.org/wiki/File:Avenida_da_Liberdade_(Teatro_Circo),_Braga.jpg) for the architecture only.
- Mapillary flat pass, 12 January 2016. Reproduce with `npm run refs -- --at 258,15 --radius 26 --kind flat --limit 16`. Match the theatre and gable because the GPS points are displaced. Frames 811694334321233 (348.3°), 810503410921177 (334.1°) and 760520319378040 (344.4°) look north along the east walk past 8764 towards 8763. They show the tree wells, granite dividers, metal grilles, stone door and flanking shop windows. Use the supplied obliques for the order of the façades. The more northerly query at 223,−15 includes 1405071196810433 (332.1°) beyond this block, useful for the continuing mosaic only.

## Matched captures

Run `npm run capture -- --size 1280x720` plus the options below, with `--out .cache/capture/8763-after-NAME.png`. Default 13:00. The first five have matching local baselines with before in place of after.

| Name | Options | Inspection |
| --- | --- | --- |
| north | `--at 221,6 --heading 336 --pitch -6 --fov 73` | Continuous double rows and open shop apron |
| south | `--at 207,-26 --heading 156 --pitch -6 --fov 70` | Older pattern still visible beyond 8763 |
| west | `--at 234,-10 --heading 255 --pitch 9 --fov 79` | Removed black awning and repositioned neighbouring oriel |
| east | `--at 213,-12 --heading 66 --pitch 10 --fov 78` | Separated tree and lantern, corrected stacked balconies |
| aerial | `--at 224,-14 --aerial 48` | Bench moved to west bed edge, both cross walks open |
| primor | `--at 222,-6 --heading 246 --pitch 9 --fov 76` | Checked sign and red wave inside arch |
| step | `--at 214,-4 --heading 227 --pitch -13 --fov 85` | Granite step meets door and paving |
| blue | `--at 220,8 --heading 66 --pitch 14 --fov 78` | Verified red fascias on the blue building by 8764 |

## Walking checks

Sampled both ways at intervals up to 0.20 m with local props registered. Lengths below are in-game metres. No wall, water or fixture hits. Minimum sampled clearance to the planted bed outline on the centre route was 0.75 m. Ordinary cars are excluded. Lane markings, traffic lights, parking and bus stops do not apply on these paths.

| ID | Endpoints | Length | Maximum floor change |
| --- | --- | ---: | ---: |
| 8769 west | 218.4,−0.1 to 209.3,−20.7 | 22.52 | 0.007 |
| 8787 centre | 228,−3.9 to 218.7,−24.7 | 22.78 | 0.006 |
| 8770 east | 235.6,−7.6 to 226.4,−28.7 | 23.02 | 0.006 |
| 8764 | 218.4,−0.1 to 235.6,−7.6 | 18.76 | 0.001 |
| 8763 | 209.3,−20.7 to 226.4,−28.7 | 18.88 | 0.001 |

The previous bench obstructed the direct centre line even though routing could detour. The tests now check both paths, lamp clearance, shop doors, change of tenant, sign, rendered and walkable threshold and mosaic coverage. Adjacent routes to and across 8762 were also sampled in both directions. Their visual audit is pending.

The doors remain exterior models. The sill rise of 0.108 m, window proportions, display contents, tree positions, grille location and roof depths are estimates. Check current east signs and access, live crowds, delivery and cycle use, and the next paving transition. No street approval recorded.

On 19 December 2026 the offline build and full CI passed, including 533 tests and seven route checks. The street progress report lists all five records as active on both tracks.
