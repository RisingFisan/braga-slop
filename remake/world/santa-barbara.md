# Jardim de Santa Bárbara

Remake visual study, 29 December 2026. Street assessment remains open.
No lettering or reference photographs are shipped. This stylised garden is
unsuitable for navigation, cadastral use or measurement.

## Evidence

Local Mapillary study via `npm run refs`, with thumbnails under
`.cache/refs/accuracy-barbara*`. Headings in degrees clockwise from north.

| Date and frame | Heading | Observation |
| --- | --- | --- |
| 27 July 2020, 513943499637348 | 323.1° | Dense yellow edging, purple centres, clipped box cylinders topped by round crowns, orange and red planting beyond. |
| 27 July 2020, 148156340617896 and 201365801803066 | Metadata 0°, bearing uncertain | Low hedge rims, pale paths, red and white beds, yellow borders and a metal lattice lamp support. |
| 27 July 2020, 284877943305474 | Metadata 0°, looking towards the palace | Pointed freestanding stone arches, corner tower, crenellated parapet, mixed summer flowers and a flared lantern. |
| 3 December 2023, 322244317325284 and 873379604512919 | 213.9° and 204.9° | Garden from the northeast. Statue above a fountain bowl, stone benches, clipped beds, tall lattice lamp and arches. Winter planting has far more visible soil. |
| 16 November 2024, 475573998874558 and 1077276506959864 | 170° and 182° | Eastern approach, patterned paving and trees in round seats. |
| 21 March 2026, 1422111523115606 | Panorama centre 343.7° | Eastern access remains open, opposite shopfronts and patterned paving. Limited visibility into the garden. |

Use the summer views for the inferred flowering season. The newer outer
views establish the approach but do not show every bed. Exact colours,
topiary and lantern positions, statue detail, stonework and all dimensions
are approximations. The lamps are decorative and unlit.

## Geometry and checks

The manifest anchors the garden at (-75.054,-152.28), rotation -0.216
radians, following the original garden in `src/landmarks/squares.js`.
The remake adapter reuses its fountain and adapts the stone arches. It
preserves the actual asymmetry of the existing path network instead of
mirroring a single quadrant. Polygonise the snapshot paths, inset by 1.12 m
from their centre lines, simplify by 0.08 m and express the twenty bed
outlines relative to the fountain. The central loop takes the octagonal
plinth. Road rows are for reproducing this check only.

* Internal pedestrian paths 3718–3721, 3728–3748, 4008 and 4033. The four
  satellite loops are 3728, 3729, 3742 and 3744. The central loop is 4008.
* Eastern connectors 6494 and 6495 towards Rua Doutor Justino Cruz (308).
  Rua Eça de Queirós (309 and 16602) borders the approach. No road or traffic
  changes on either street.
* `node --test remake/test/santa-barbara.test.mjs` checks all 29 pedestrian
  records in both directions at 0.8 m radius, the solid fountain, repeatable
  meshing, 26 collision shapes and a 30,000-triangle cap.

The east approach was captured with `ACTIVITY=off`, `CAMERA_HEIGHT=1.8` and
`npm --prefix remake run capture -- --at -53,-157 --heading 258 --pitch 0 --out ../.cache/remake/barbara-after.png`.
Compare `barbara-before.png` under the same directory. The former empty lawn
now has a central fountain, radial beds and a western arcade. A second view
with `--at -75,-152 --aerial 62` in `barbara-plan.png` shows the perimeter,
loop paths and diagonal gaps. The aerial camera is centred above a solid
plinth. Both WebGPU comparisons were inspected at 1280×720. The same eastern
camera in `barbara-final.png` confirms the revised flower clusters after the
first pass. Individual blooms read as angular patches at close range.

Next check the current western palace elevation and arch spacing from the
fountain, and the reverse view from the arches looking east. Clear close-ups
of the fountain steps and figure, benches and perimeter transitions are
needed. The game still has generic buildings behind the arcade, tiled paths
in place of the apparent buff surface and no bespoke garden benches.
