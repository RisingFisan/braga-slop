# Terrain and crossings

The remake builds a local terrain mesh from a DGT ground survey and the original elevation grid. It fits
streets, water, landings and authored sites to that mesh. A bridge needs a
second surface because the ground survey alone cannot describe two routes
at the same position. The original city snapshot and saves remain unchanged.

## Survey inputs

Fonte: Direção-Geral do Território (DGT), [Dados LiDAR de Portugal continental](https://dados.gov.pt/pt/datasets/dados-lidar-de-portugal-continental/),
financed by PRR RE-C08-i02, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The [survey description](https://www.dgterritorio.gov.pt/atividades/cartografia/cartografia-topografica/modelos-digitais)
covers the April 2024 to March 2025 campaign. The game contains resampled
and fitted derivatives. Its accuracy differs from the original observations.

- [prepare-terrain.py](prepare-terrain.py) reads the DGT 50 cm bare-earth
  MDT from a pixel-aligned clip of the [Treescape mosaic](https://maps.treescape.app/cddpt/mdt-50cm-pt.tif)
  (ETag `6abd6727-8ebd68872d`). Convert snapshot coordinates to longitude
  `-8.425 + x / 83427.9` and latitude `41.55 - z / 111062.1`, then project to
  PT-TM06 (EPSG 3763). Heights use Cascais (EPSG 5780). Game Y is metres
  above Cascais minus 185.
- For each 3 m vertex the converter takes the median of 13 bilinear samples
  within a metre of the vertex. The gzip file starts with `MDT1`, west,
  north, step, width and height in little-endian 32-bit fields. Each row
  contains differences of unsigned 16-bit centimetre heights modulo 65536,
  starting from zero. The 2401 × 1729 survey covers the centre and eastern hills.
  Inside its outer 384 m the compiler gradually blends the survey into
  the original game’s coarser 24 m terrain. Beyond the survey it samples
  that terrain alone, including the skyline apron. Both use the same
  vertical datum. The 3 m mesh spacing does not imply 3 m source detail.
- [prepare-bridges.py](prepare-bridges.py) uses DGT classified point tiles
  `LO-*-07-2025_v02`. [bridge-profiles.json](bridge-profiles.json) stores
  258 fitted way sections including approaches and 43 inferred lower routes.
  The sections can share a bridge. The fit found returns at 5,802 of 5,913
  sample positions. It interpolates gaps between observations.
- [bridge-landings.json](bridge-landings.json) holds inferred junctions and
  returns to grade. Match direction and both ends, with way IDs where
  available. Preserve source identities when splitting at a cell edge.
  [manifest.json](manifest.json) records the approach grades, exposed lower
  roads, water levels, stairs and [railway](railway.md).

## Checks and limitations

Run from the repository root. Normal builds use the packed inputs offline.

```sh
npm --prefix remake run world:terrain
npm --prefix remake test
npm --prefix remake run visual
```

The [audit](../tools/terrain-audit.mjs) writes `summary.json`, `edges.csv` and
`roads.csv` to `.cache/remake/terrain/audit/`. Each edge appears once in the
scan. The CSV keeps edges where either surface exceeds 45% grade or the
change in grade exceeds 0.20. Both triangles of every quad are checked.
Roads are sampled at all triangle crossings along the centre and both sides,
plus deck knots. The MDT column at a road peak measures the ground below it.
Steep banks, abutments and genuine cliff faces can all trigger the filter.

The 29 December 2026 run checked 9,471,520 edges, 6,311,936 triangles and
3,159,585 ground vertices. Mean absolute difference from the resampled MDT
was 0.319 m, with 95% within 1.261 m and a maximum of 24.505 m. The data used
to fit the terrain also provides this comparison. It measures agreement with
that surface. It cannot certify absolute accuracy or visual identity. The
road report includes 28,083 road and 25,461 path segments. Another 45 use
separate models and 55 have centrelines outside the grid.

- The old [Estrada do Bom Jesus](https://www.mapillary.com/app/?pKey=616183510758881)
  wall came from pulling two switchbacks to one height. The corrected fit
  keeps separate bends. The steep [Montariol quarry](https://participa.pt/pt/consulta/ampliacao-da-pedreira-no-4276--lugar-da-fonte-montariol)
  and stadium cut remain. The largest residuals include the quarry rim
  and an isolated high return near `(-720, 1356)`.
- At Rua do Cruzeiro and Rua Padre Cruz the road and sidewalks share the
  upper mesh. The double track follows the cutting. The João XXI underpass,
  [Sameiro arch](https://www.mapillary.com/app/?pKey=531606478001907),
  Picoto boardwalk and Ponte lake crossings have separate geometry. Stair
  dimensions, bank shapes, railings and obscured surfaces are inferred.
- The twenty `openCut` sections at Largo do Areal and the Frei Bartolomeu
  and Ibero-Americana junctions retain the lower carriageways between
  bridges. Only explicitly identified sections of underground ways are
  exposed. Inspect both approaches after changing any fitted height.
- Six spans have insufficient evidence for a full upper profile. These are
  the two folded ramps on Avenida Padre Júlio Fragata (146496546, 1455900603),
  Rio Este by Rua Padre Armando Lira (506837754) and Rua de Baixo (547058119),
  Rua Doutor Alberto Cruz (1303370975) and Largo da Soutinha (1455698298).
  One private crossing in Maximinos (570795471) has only crown support and
  1455900604 lacks a reliable eastern landing. Obtain unobstructed approach
  views or survey control before extending these profiles.

The scan and sample in-game views are technical checks. Street approvals
stay separate. This stylised model is unsuitable for navigation or measurement.

## Rebuild survey derivatives

The optional preparation scripts need Python 3.10+, NumPy, SciPy, pyproj,
rasterio and Node. For original LAZ tiles also install `laspy[lazrs]`.
Keep source rasters, clips and reference photography under ignored `.cache/`.
Use an unchanged pixel grid for the raster and a single survey edition for
the point tiles. The bridge check accepts a directory of original tiles or
the projected clips described in the script.

```sh
python remake/world/prepare-terrain.py .cache/remake/terrain/braga-halo.tif
python remake/world/prepare-bridges.py .cache/remake/bridge-fit/points-full --check
```
