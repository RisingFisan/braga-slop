# Praça da República · Arcada and Igreja da Lapa

Remake field record, 2026-12-29. The covered walk faces the fountain,
between the Avenida da Liberdade end of the square and the approach to
Rua dos Capelistas. This is a partial frontage check. Both the visual and
walking audits remain open. No original-game approval changes. Distances
are game metres and heights are inferred. Unsuitable for navigation,
cadastral use or survey measurement.

## What goes where

Replace only **building/167193931**. The imported closed, two-storey
6.8 m block covers the entire gallery. Its front edge runs from
`(142.3,-142.0)` to `(110.3,-188.7)`. Both ends agree with the original
game's Arcada alignment to within 5 cm in the snapshot. The stepped rear
extends about 21.15 m behind that line. The corners and rear wall are
approximated by two overlapping rectangular masses. The current snapshot
has one source in cell `1,-2` at row `1086`. Use the way ID for selection
and the row only to deduplicate resident packets.

The [manifest](manifest.json) entry is
`arcada = {building:167193931, x:126.27, z:-165.35, angle:-2.172, inferred:true}`.
The origin is the centre of the façade. Local `u` runs northwest, local
`v` out towards the square. For angle `a` in radians,
`X = x + u cos(a) − v sin(a)` and `Z = z + u sin(a) + v cos(a)`.
The bell tower stands behind the north wing at `(u,v) = (15.1,-15.3)`,
or `(105.112,-169.148)`. The rear tower on way `828265603`, seen as a
cream block above the gable in the baseline build, is a separate site.

Call [arcada](../sites/arcada.mjs) as `arcada(world.arcada, grade(grid, x, z))`
from the building baker. The declaration is [arcada.d.mts](../sites/arcada.d.mts).
It adapts `arcade()` in the original [squares.js](../shared/landmarks/squares.js)
and uses its geometry and architectural helpers. The result contains world
`positions`, linear vertex `colors`, triangle `indices` and `blocks` with
world-space XZ rings. Use the blocks as the packet's `walk` replacement.
Retain the source rings for selection. The upper floor and arches span the
walk, so adding the original solid collision polygon would close it again.
The mesh has 65,286 vertices and 33,420 triangles. Twenty pier bases, two
end returns, two rear masses and one low plinth give 25 ground obstacles.
The fountain, café terraces and other street furniture stream separately.

Walk between the outermost bays along `v = -2.25`, from
`(139.407,-142.220)` to `(109.422,-185.935)`, heading 325.55° or back at
145.55°. The centres are 53.01 m apart. All nineteen bays admit movement
from the square, including the three in front of the church. Side returns
end the gallery. The shop glass and wooden doors close the back. No rooms,
portals, destination changes or alternative ground surface are required.
Grade is 10.50 m at the origin and varies by less than 1 cm along the
walk. The stone flag finish sits 24 mm above the datum.

Two **separate** façade edits keep the imported corner footprints.
Both use the granite shopfront treatment and a flat terrace silhouette.

| Source | Evidence and model choice |
| --- | --- |
| `building/167191938`, south | Pale curved corner with four rows above glazed shops. Keep five storeys, lower the 24 m block to 16.4 m, use `#f7f4ec` and a shared top balcony at storey 4. The kit's dark rails approximate the upper pale balustrade. |
| `building/167191944`, north | Cream return with three rows above the ground floor. Raise the 10.03 m block to 13 m, use four storeys and `#eee8da`. Omit a building-wide balcony because the short side rail does not extend around the corner. |

## Reference views

Inspected local Mapillary frames fetched with the root `npm run refs`
helper. The ignored study directory is `.cache/refs/accuracy-arcada/`.
The four flat-image searches used `fountain` at `168,-143` within 22 m,
`arcades` at `126,-165` within 23 m, `central` at `150,-191` within 25 m
and `front` at `160,-170` within 9 m. Headings below come from the image
metadata. Use the image IDs if the cache order changes.

| Date and local set | Mapillary IDs and headings | Visible evidence |
| --- | --- | --- |
| 2025-02-15, fountain | `1166708862126108` 298°, `1351283589397227` 295°, `1733104040570298` 283°, `1131163415455666` 284° | Eight bays per wing, three central arches, long iron balconies and low parapets. The southern attic sits back behind a terracotta roofline. The belfry appears right of the church when facing it. |
| 2025-02-15, fountain | `2000051853796067` 277°, `1083457510217301` 279°, `930825579247932` 275°, `518371694622824` 277° | Southern corner colour, four upper rows, ground glazing, window divisions and upper rail. |
| 2023-12-03, arcades | `1111304730251416` 241.9°, `1419107712291537` 171.9° | Chequered tile field, granite piers and trim, tall divided lights, curved church cornice, crest, finials and cross. Café equipment and a temporary banner hide parts of the frontage. |
| 2023-11-26, central | `700178541829770` 151.5°, `1682488002243415` 153.5° | North wing rhythm, dark rooftop canopy, open bell stage, balustrade and pale lantern with dark cap. |
| 2023-11-26, central and 2019-06-30, arcades | `329226096514277` 152.5°, `1424371388116605` 154.5° and `269885888211432` 265.4° respectively | Northern corner colour and upper rows, narrow side balcony, granite shop surrounds. |
| 2016-01-12, front | `429118562848250` 277.3°, `1429007687721370` 265.8°, `1341445196530126` 267.2° | Earlier unobstructed view of the central trio and relationship of the gable to both wings. Used for permanent forms only. |

No photographs, shop names, advertising, banners or invented lettering
are part of this mesh. The crest is a simplified relief. The reported
wing cornice (10.89 m), top of cross (16.87 m) and tower tip (26.60 m)
are model heights above grade. Tile pitch, balcony divisions, glazing,
portal panels, transverse arches, hanging lamps, flag joints, tower setback,
rear elevations and roof intersections are inferred. Both end buildings
use the shared façade kit, including its window spacing and simplified
corners. Their exact roof coverings and floor heights are unresolved.

## Streets and checks

The frontage and fountain paths are unnamed in the snapshot. All five
listed paths are kind 8, width 1.8 m. The existing centre walk reaches
the loop at `(174.3,-155.7)`. The replacement changes no road records.

| Road ID | Fingerprint | Part checked in both directions |
| --- | --- | --- |
| 15191 | `5357074f78d0978b` | Full frontage from `(118.9,-193.7)` via `(121.1,-185.1)` to `(144.8,-151.1)` |
| 15189 | `034628fff4f5d8cb` | All 23 edges around the fountain, starting and ending at `(160.6,-139.8)` |
| 4678 | `340562a2a5bcd803` | Final edge from `(123.8,-190.3)` to the frontage junction |
| 3702 | `397c09b0e78c052b` | First edge to `(111.9,-201.5)`, meeting Rua dos Capelistas (4991) |
| 14501 | `e36d55a349e01b26` | First edge north to `(117.9,-232.5)` |

The underlying tunnels 5279, 5838 and 1738 are outside the surface
check. A separate snapshot check found the far end of 3702 obstructed
near `(92.33,-244.18)` by building `510034057` for the 0.36 m walking
radius. This predates the Arcada replacement. Check that junction on its
own street pass before treating the whole approach as clear.

Run `node --test remake/test/arcada.test.mjs` after the remake build.
The [focused tests](../test/arcada.test.mjs) cast rays through each arch
and at the soffits, piers, rear doors and skyline. They sweep the player
along the gallery, through each bay, along the existing centre route and
against the nearby snapshot buildings on the paths above. A local fixture
uses the original snapshot decoder and elevation data. It transfers the
baked packet across the cell boundary at `z = -192`, previews an edit,
undoes it, evicts and republishes the source, checking mesh buffers, grade,
deduplication and walk collision. These are building checks. They do not
certify every prop or the wider street.

Inspected in-game captures at 1600 × 900 in `.cache/remake/`, using
`npm --prefix remake run capture --` with the following views. Filenames
begin `accuracy-arcada-` and end `-after.png`. Matching `-before.png`
views exist for square, fountain and aerial. Use walking and first-person
mode with activity off for the ground views.

| View | Capture arguments | Readout |
| --- | --- | --- |
| square | `--at 158,-187 --heading 236 --pitch 11` | Full façade, gallery openings, church and tower |
| fountain | `--preset republica` | Southern approach through the existing jets |
| close | `--at 139.46,-174.4 --heading 236 --pitch 18` | Gable, grille, tiles, rails and three recessed portals |
| north | `--at 119.55,-191.06 --heading 166 --pitch 12` | North piers in perspective and path towards fountain |
| tower | `--at 140,-190 --heading 238 --pitch 20` | Bell aperture and north canopy |
| inside | `--at 139.4,-142.22 --heading 325.55 --pitch 5` | Clear northwest sightline under the arcade on WebGPU |
| reverse | `--at 109.422,-185.935 --heading 145.55 --pitch 9 --backend webgl` | Clear return sightline on WebGL 2 |
| aerial | `--at 126,-165 --aerial 76` | Stepped footprint, roof masses and fountain loop |

The two corner edits were also staged using
`--edits ../.cache/remake/arcada-edits.json`. Inspect
`neighbours-square` and `neighbours-aerial` at the matching views,
`neighbours-south` at `167.5,-143.1` heading 287° pitch 11° and
`neighbours-north` at `139.8,-190.1` heading 260° pitch 9°.
Both end façades meet the Arcada in the staged views. All walking cameras
reported clear positions.

**Next views needed.** Photograph along the covered walk in both directions,
including the end returns, then face the central portals and shop windows
from inside the gallery. An elevated view from the Terreiro do Castelo or
Torre de Menagem side would resolve the rear roofline, tower offset and
end terraces. Recheck heights, lamp positions, glazing and clear width
with café furniture in place before requesting street review.
