# Supplementary building footprints for Braga

These outlines restore missing street fronts around São Vicente, Rua de Santo André, Rua do Carvalhal and Praça do Comércio, along several avenues and in the surrounding districts. The game uses the same building renderer and wall collisions as the rest of the city.

## Sources and reuse

**Fonte: Direção-Geral do Território (DGT)** · [Ortofotos 25 cm, Portugal Continental 2025](https://snig.dgterritorio.gov.pt/rndg/srv/api/records/96d83932-f957-40d6-a2ea-3a25751c4b2d) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Roof outlines were interpreted, projected into local coordinates, simplified, split and clipped. The game and build script ship the derived coordinates only. Please retain this credit, the licence reference and the description of changes when reusing the outlines.

**Supplementary footprints © Microsoft.** [Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), 3 February 2026 release, Portugal tiles `031332231`, `031332233`, `031332320` and `031332322`. [CDLA-Permissive 2.0](https://cdla.dev/permissive-2-0/). Selected outlines were checked against the DGT survey, adjusted and clipped.

**Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).** The [Braga district extract](https://download.openstreetmap.fr/extracts/europe/portugal/braga-latest.osm.pbf) from OpenStreetMap France provides streets, buildings and land uses. The combined city database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [the project credits](THIRD_PARTY_NOTICES.md) for the other sources.

## Rebuild

Run [tools/infill.py](tools/infill.py) after paving, water, street furniture and business entrances. Pack walking crossings immediately afterwards. Run it from the project root with the project's Node dependencies installed, `assets/elevation.bin` present, and Python with Shapely 2.1 or later. The reference build used Shapely 2.2.0 and GEOS 3.14.1. All reviewed perimeters are in the script. It works offline and needs no survey cache.

```sh
python tools/infill.py
```

This checks and writes only the additional building records to `.cache/infill.json`. The file is a JSON array with one record per footprint, in game order.

```text
[0, building_class, estimated_floors, 0, [[x1, z1, x2, z2, ...]]]
```

The first zero means that the record has no OSM identifier. The second means that no measured height is supplied. Rings are counterclockwise in the x,z plane, in signed decimetres, with implicit closure.

```sh
python tools/infill.py --pack
```

This also appends the records to `assets/city.json.gz`, preserving the existing building indices. To work on a copy, add `--city path/to/copy.json.gz`. The only other change is a top-level `infill` object with the appended count and the SHA-256 digest of the extra records. Rerunning the packer verifies and replaces this suffix. A changed or displaced suffix stops the packer to protect subsequent edits. Regenerate from the upstream pack in that case.

The surveyed December 2026 city snapshot yielded 1,772 additional buildings covering 269,168 m². Changing the upstream city can affect the count. The packer prints the current count, area and digest.

### Add the walking crossings

```sh
python tools/crosswalks.py --pack
node --test tests/crosswalks.test.mjs
```

[tools/crosswalks.py](tools/crosswalks.py) reads the same local `.cache/data.jsonl` OpenStreetMap extract used by the city generator. It uses the project’s Node dependencies to test clearance against the packed city and works offline. Without `--pack` it writes just `.cache/crosswalks.json`. Use `--city` for another city file, `--osm` for another extract and `--out` for another JSON destination.

The earlier street pass excludes `highway=footway` ways tagged `footway=crossing` because crossings already appear on the road surface. The final pass restores their walking connections using existing graph nodes. It trims dangling ends, joins continuous sections and keeps only direct paths that follow the mapped alignment within 40 cm. It checks access tags, ramp profiles, drop-offs, water, wall collisions in both directions and connection to the public walking network. The reference build adds 1,521 such paths, comprising 2,755 graph edges and connecting 6,178 formerly isolated walking nodes. The new `crosswalks` field holds flat arrays of coordinate pairs in decimetres. These pedestrian links have no independent road surface and leave all existing road indices unchanged.

## How to inspect and extend the survey

The playable area spans local metres from (−6144, −5376) to (6144, 7424). Positive x points east and positive z points south. The centre of projection is 41.55° N, 8.425° W. The [DGT WMS](https://geo.dgterritorio.gov.pt/wms/ortos2025?service=WMS&version=1.3.0&request=GetCapabilities) accepts EPSG:4326. WMS 1.3.0 takes the bounding box in **south latitude, west longitude, north latitude, east longitude** order.

This Python example prints a 25 cm reference request for a 160 m square in São Vicente. Change `x` and `z` to the north-west corner of any area in the game.

```python
from urllib.parse import urlencode

x, z, width, height = 100, -550, 160, 160
bounds = (41.55 - (z + height) / 111062.1, -8.425 + x / 83427.9,
          41.55 - z / 111062.1, -8.425 + (x + width) / 83427.9)
params = dict(service="WMS", version="1.3.0", request="GetMap",
              crs="EPSG:4326", layers="Ortos2025-RGB", styles="",
              format="image/png", width=4*width, height=4*height,
              bbox=",".join(map(str, bounds)))
print("https://geo.dgterritorio.gov.pt/wms/ortos2025?" + urlencode(params))
```

The review used overlapping 1 km squares centred every 800 m, with two pixels per metre outside the city core and three inside. Individual streets were checked at up to four pixels per metre. The centre of a pixel in column `u` and row `v` at `p` pixels per metre maps to `(x + (u + 0.5)/p, z + (v + 0.5)/p)`.

1. Overlay existing buildings, street edges, paths, water and open spaces on the survey. Look for roofs in gaps and check older Microsoft polygons that the first city import excluded. The initial candidate search used colour and shape to locate large connected patches of terracotta. Visual review removed uncertain roofs, red paved yards, misaligned coverage and remnants of existing buildings.
2. Follow visible roof edges and neighbouring façades. Record individual terraced fronts with `manual()` in metres. Its row entries are cumulative distance along the frontage, signed depth and storeys. A depth of zero leaves a gap. The `AERIAL` and `VERIFIED` tables contain class, storeys and pairs of decimetre coordinates for newly traced and Microsoft-derived outlines respectively.
3. Rebuild and review the result. The script clips against existing buildings and courtyards, the full width of mapped roads, all paving layers, bridge and tunnel approaches, open spaces, water, bus shelters, bicycle racks, landmarks, shops and their approaches. It rejects slivers, invalid geometry and overlaps after rounding. Earlier accepted rows take priority when candidates conflict.

## Accuracy limits

The photos show roof edges in 2025. Overhangs, shade, foliage, perspective and later construction can obscure ground-level walls. In particular, restoration around [Rua do Carvalhal](https://www.carvalhoaraujo.com/project-detail/carvalhal/) may alter the interior of the block. Floor counts, building classes, party walls and obscured rear extensions are estimates. Street access takes precedence wherever source layers disagree. These game outlines are unsuitable for cadastral or height measurements.
