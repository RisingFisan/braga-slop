# Historic-centre paving

**29 December 2026 · Remake surface pass · Visual audit active.** The scope is the
street surface on the listed centrelines and five existing zebra crossings.
Street approvals, access, routing and the original game remain separate. This
stylised reconstruction is unsuitable for navigation, cadastral use or survey
measurement.

## What the photographs establish

The numbers in the first column are snapshot road rows for this build. The
runtime matches the directed road keys in `historicPaving.streets` in
[manifest.json](manifest.json), with an additional street-name check. Each
number in the evidence column is a Mapillary image ID followed by its compass
heading. For panoramas this is the centre heading. Dates are capture dates.

| Street and rows | Observed surface and limits | Mapillary evidence |
| --- | --- | --- |
| Rua Dom Diogo de Sousa · 21005, 21004 | The forecourt west of Arco da Porta Nova has irregular worn flags with rectangular slabs towards Campo das Hortas. Larger grey slabs continue through the arch towards the shops. The construction hoarding hides the north edge. | 2025-02-15 · 1300816554498097 (278°), 1298140834826021 (92°), 3602979873335620 (280°), 1183862703310281 (97°). The oblique 2026-03-21 panorama 1054787423820395 (312.2°) shows the approach, with less detail at the threshold. |
| Rua Dom Diogo de Sousa · 6693, 17691, 17690, 9974, 9975 | From the arch past Rua Dom Frei Caetano Brandão to Rua do Souto, mixed rectangular granite slabs with narrow longitudinal bands. The short crossing links show slabs beside the darker cross street. Its vehicle surface keeps its own priority. | 2025-02-15 · 1725616408016150 (93°), 2329330240759548 (97°), 1309545586991429 (85°), 592422103782745 (108°), 3751796878288270 (96°), 1828561131229424 (316°), 548609751523878 (269°). |
| Rua do Souto · 307 | Grey slabs continue past the old stone frontage to the junction of Rua Doutor Justino Cruz and Rua Francisco Sanches. The junction changes to small pale stones divided by dark bands. | 2025-02-15 · 547848468309025 (92°), 1609072706408454 (88°), 1708164103407440 (289°), 595351330144182 (106°). The 2026-03-21 panorama 1073800248943330 (353.9°) confirms the pale grid. |
| Rua do Souto · 9980 | The grid gives way to warm square panels with cool grey borders and transverse courses towards the Arcada. Stop at the end of the named line. | 2025-02-15 · 1816356508936466 (299°), 1561531087878687 (105°), 1807341676667605 (106°), 1343629043322492 (105°). |
| Rua Dom Paio Mendes · 1448 | From Sé to the bollards, a flush central run of light flags with narrow borders, small grey setts on either side and occasional pale cross bands. Café furniture obscures part of the frontage. | 2026-03-21 · 1036571199133199 (208.2°), 1702046437543029 (253.8°), 1095413699678479 (263°), 1518186056659889 (271°). |
| Rua Dom Paio Mendes · 16607, 476, 3715 | The drivable stretch west of the bollards has grey square setts. The western zebra near the mural has visibly jointed, pale stone bars. Keep the existing geometry and the neighbouring markings. | 2026-03-21 · 2269843240448795 (268.3°), 903455099114155 (246.9°), 1608418430674249 (273.1°), 2130789171196881 (299.1°), 1746978269763725 (328.1°). |
| Campo das Hortas · 18901 | Southeast lane along the garden, with diagonal herringbone setts in the middle and pale stone zebras at both ends. The close view near the arch shows a change in bond at the crossing. | 2025-02-15 · 2011561662656915 (40°), 601426442664696 (58°), 558369983915725 (62°), 1266059891128648 (59°). The coach hides the road in 2026-03-21 frame 3947837245526161 (328.8°), so use the clearer earlier views. |
| Rua Andrade Corvo · 2540, 15784 | From Campo das Hortas towards the station, darker rectangular granite setts with pale stones in the two mapped zebras on 2540. The final stone crossing meets asphalt at the station fork. | 2026-03-21 · 2723900288007104 (261.1°), 1932940550720886 (260.8°), 1733068714663587 (266°), 2241547356622840 (260.6°), 2081434486068115 (260.3°), 1079984438312240 (261.6°), 1373080918344357 (233.5°). |
| Rua Andrade Corvo · 9405 | Preserve asphalt on the approach to Largo da Estação. The last stone crossing is on the other side of the change in surface. | 2026-03-21 · 1373080918344357 (233.5°), 1558323722761639 (262.3°), 1374886261432093 (261°), 1373246971028390 (259.9°). |

The named side branches 16753 and 16754, connecting paths 308 and 7203, the
short western road 17689, Campo das Hortas 934 and station branch 1442 retain
their previous materials. No lettering or photographs enter the build.

## Inferred details

The existing widths, grades, junction geometry and crossing outlines are
unchanged. The stone dimensions, orientation, colours, joint depths and exact
transition positions are inferred. In particular, the Sé centre strip is
about 2 m wide in the model. The regular spacing of the side bands approximates
intermittent courses in the photos. The forecourt and Souto grid are clipped
to the mapped path. Their full extent up to the shopfronts is unresolved.
The garden lane repeats the middle herringbone through the quieter ends.
Drain grates, patches, worn edges, individual utility covers, painted lines
and additional stop bars were outside this pass.

The manifest stores the five pale crossing centres, in metres. The bars on
3715 use `-359.3,62.7`, those on 18901 use `-450.6,57.8` and `-399.9,8.4`, and
those on 2540 use `-550.8,-0.9` and `-412.5,-19.6`. The renderer preserves all
other white paint. The surface helper reuses the cell's normal road and
marking draws. It generates one shared colour and height atlas locally, then
assigns texture coordinates when a cell is published or a profile changes.
The one-millimetre render offset resolves overlapping path caps without
changing walking, vehicle or collision data.

## Reproduce the comparison

Use the [reference guide](../../DEVELOPMENT.md#reference-imagery-and-local-cache)
and keep all imagery in ignored storage. The lookup below reproduces the
eastern garden crossing. Choose the frame by ID because result order can
change. For the other rows use the street positions below and the same helper.

```powershell
npm run refs -- --at '-399.9,8.4' --kind flat --radius 18 --limit 5 --out .cache/refs/accuracy-paving/campo-east-flat
node --test --test-concurrency=1 remake/test/historicPaving.test.mjs remake/test/pavement.test.mjs
$env:WALK='1'
$env:FIRST='1'
$env:ACTIVITY='off'
npm --prefix remake run capture -- --at '-354.5,61.3' --heading 253 --pitch -24 --out ../.cache/remake/accuracy-paving-zebra-after.png
```

In-game captures used 1280 × 720, offline WebGPU unless marked WebGL 2.
Filenames below omit `.cache/remake/accuracy-paving-` and `.png`. Braces
give the two files compared. For custom cameras, use the example command
with the indicated position, heading and pitch. The preset rows use
`--preset` instead of `--at`.

| Location | Camera | Capture suffix and finding |
| --- | --- | --- |
| Bookshop and gate | `start` | `start-{check,after}` · the join at the player's feet disappeared after extending the treatment through 21004. |
| West forecourt | `arco --pitch -14` | `arco-{check,after}` · irregular flags lead into the arch. |
| Rua Dom Diogo de Sousa | `-231,-44` · 82° · −18° | `diogo-walk-{before,check}` · larger slabs and longitudinal bands visible. |
| Rua do Souto junction | `-34,-72.3` · 80° · −18° | `souto-mid-walk-{before,check}` · dark grid and transition to warm panels visible. |
| Rua do Souto east | `-18,-75` · 82° · −18° | `souto-east-walk-{before,check}` · grey courses divide the warmer centre. |
| Towards Sé | `-250,26` · 71° · −18° | `paio-walk-{before,check}` · light path and darker sides visible. A gap to the frontage remains outside the original road footprint in this comparison. |
| Western zebra | `-354.5,61.3` · 253° · −24° | `zebra-{before,after}` · individual pale stones replace the flat white bars. |
| Garden side | `-426,33.8` · 46° · −18° | `campo-{before,after}` · diagonal bond visible along the lane. |
| Eastern garden zebra | `-403,11.4` · 46° · −24° · `--backend webgl` | `campo-webgl` · herringbone and three jointed bars visible on the fallback. |
| Towards Campo das Hortas | `-605,6.4` · 82° · −18° | `corvo-walk-{before,check}` · darker rectangular setts replace the asphalt. |

The crossing close-ups exposed cyan flecks on the brightest stones on both
backends. A clamped colour buffer fixes channel overflow. The whole-atlas
regression failed on the old pixels and passed after the fix. A separate
coordinate check found five inconsistent overlaps at the two street joins.
Sharing the axis across connected stretches resolved all five. The focused
suite passed all eight checks, including clipping, adjacent roads, the
gateway, two-cell width preview, undo, disposal, reload and crossing selection.
Strict TypeScript passed. A check against the compiled cells found 12,144
selected street vertices across all 16 target rows and 594 selected marking
vertices. No unrelated street vertices were selected. Shared coordinates
agreed at the joins and on both sides of the cell boundaries. The recorded
captures predate the final colour and overlap fixes.

## Open checks

1. Recheck the two crossing close-ups after the next shared browser build,
   starting on 3715 facing west towards the mural. Check the gate and the
   change from grey slabs to the Souto grid again on foot.
2. Obtain a current low view west through Arco da Porta Nova towards the
   Museu da Imagem side, showing the joint between the forecourt and the
   threshold without hoarding. At the Souto junction, a north-facing view
   from Rua Francisco Sanches would establish the grid's outer boundaries.
3. Check both edges of Rua Dom Paio Mendes between Sé and the bollards
   without terrace furniture obscuring the setts. Confirm the transition at
   16607 and whether that crossing also uses pale stone. Keep the existing
   treatment there until a clear view resolves it.
4. Confirm the extent of the straight bond beside each Campo das Hortas
   crossing and the end treatment of the station-side fork. Complete reverse
   views, frontage and behaviour audits separately before street review.
