# Braga hotels, fitness clubs and fuel stations

The December 2026 directory covers the playable map, including the outskirts beyond the municipality. It has 126 destinations. Routes are tested from the Arco da Porta Nova to every entrance, with a second route for a car to each fuel pump.

| Category | Places | Selection |
| --- | ---: | --- |
| Hotels and lodgings | 35 | 34 hotels or rural stays and one motel, Horly. Detached wings, hotel restaurants and duplicate site polygons do not add extra hotels. |
| Fitness | 34 | Fitness centres, dedicated training studios and named gyms in sports facilities. School gyms, outdoor exercise equipment and ordinary pitches are excluded. |
| Fuel | 57 | 56 mapped public forecourts and the new Plenergy at Celeirós. Private depots are excluded. Opposite sides of a divided road are separate stops. |

Of the 69 hotel and fitness destinations, 66 have a dedicated span on an exposed wall. Kalorias and Fitness UP use public entrances at Nova Arcada and Braga Parque. GymnoPrado uses a directory panel near the public approach. VivaGym shares a building with Supercor and Numau. The Holiday Inn has a separate architectural model by the Rodovia pitches. Two fuel sites also have a playable convenience shop. Their shop and refuelling interactions use separate points.

## Map and source notes

- The base is the 11 December [Braga district extract](https://download.openstreetmap.fr/extracts/europe/portugal/braga-latest.osm.pbf) by [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted database is available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Microsoft building footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) supplement unmapped buildings. See [geographic credits](THIRD_PARTY_NOTICES.md).
- [DGT 2025 orthophotos](https://geo.dgterritorio.gov.pt/wms/ortos2025?service=WMS&request=GetCapabilities) informed shelter dimensions and approach orientation. Of the 57 shelters, 41 use OSM roof outlines and 16 use approximate rectangles. The new Plenergy envelope is estimated from its site and the [DGEG PACVR register](https://servergeo.dgeg.gov.pt/arcgis/rest/services/Visualizadores/PACVR/MapServer/0), record 4556. [Plenergy’s opening announcement](https://plenergy.pt/plenergy-atinge-os-15-postos-em-funcionamento-em-portugal-com-as-aberturas-de-loures-e-braga/) identifies the Braga station.
- The [DGEG public station register](https://precoscombustiveis.dgeg.gov.pt/estatistica/postos/) and [Braga station index](https://precoscombustiveis.pt/municipio/braga-braga) provided branch names, street addresses and cross-checks, including [Repsol Nogueira Este](https://www.repsol.pt/localizador-estacoes-de-servico/braga/av-barros-e-soares/), FLUA Lamas and Moeve Palmeira. Original survey names are preserved for search.
- [Braga’s municipal directory](https://www.cm-braga.pt/pt/1801/conhecer/alojamento/hoteis-e-residenciais) and [Visit Braga](https://visitbraga.travel/en/highlights/alojamento/) identify hotels and correct addresses. [Hotel Residencial Dora](https://visitbraga.travel/highlights/alojamento/hotel-residencial-dora/) is counted as a hotel. The [Bom Jesus sanctuary](https://bomjesus.pt/bom-jesus/hoteis/) lists four active hotels. The [operator’s listing for ibis budget Braga Centro](https://all.accor.com/hotel/9042/index.en.shtml) confirms its current two-star category. Additional references include [Holiday Inn Braga](https://www.ihg.com/holidayinn/hotels/us/en/braga-portugal/bgzga/hoteldetail) and [Casanova Farmhouse](https://www.casanovafarmhouse.com/alojamento).
- Club references include [Sports Place](https://sportsplace.pt/contactos/), [VivaGym](https://www.vivagym.com/pt-pt/ginasios/braga/), [Gym Tónico](https://gymtonico.com/equipa/), [Dynamic Gym](https://dynamicgymbraga.com/), [Holmes Place](https://www.holmesplace.com/pt/pt/clubes/braga), [Solinca](https://www.solinca.pt/solinca-ginasios/braga/), [Be-Fit](https://be-fit.pt/clube/braga), [Spot](https://www.spothealthclub.pt/contactos/), [Personal20](https://www.montepio.org/vantagens-montepio/descontos/desporto-e-bem-estar/personal20/) and [Via Pilates](https://linktr.ee/viapilatesbraga).

This is a game map. Wall spans, access points and incomplete addresses are inferred where necessary. The source does not identify individual dispensers, so the 162 pump positions are simulated, aligned with the real driveways and checked against road and shop clearance. Business names and access may have changed since the survey.

## Regenerating the directory

Run from the project root with the project’s Node dependencies, Python with Shapely, the cached local extract at `.cache/data.jsonl`, the current packed city and `assets/elevation.bin`. The generator works offline. Run the following after any changes to the packed building order, collision geometry or food shop data.

```sh
python tools/services.py
node tools/pack-services.mjs
node --test tests/services.test.mjs
npm run build
```

The Python step invokes `tools/servicefronts.mjs` and writes the complete array to `assets/services.json.gz`. The pack step embeds it as `services` in `assets/city.json.gz`. Rebuilding the browser bundle includes that database. When rebuilding the underlying street and shop data, run these steps first, then repeat the four commands above.

```sh
python tools/streetscape.py
python tools/paving.py
python tools/businesses.py --pack
python tools/paving.py
python tools/infill.py
```

For a dry run, `python tools/services.py --sources-only` writes `.cache/business-service-job.json`. Run `node tools/servicefronts.mjs .cache/business-service-job.json` to print the proposed array without touching the assets.

## Coordinates

- `osmX, osmZ` locate the source point or footprint centre in metres. `x, z` mark the pedestrian visit. `tx, tz` mark its wall, sign or first pump. At angle `a`, the outward normal is `(-sin(a), cos(a))`.
- `bIndex` and `edge` refer to the current packed building and the starting coordinate offset of the edge, directed towards the previous vertex. `part` selects an optional split footprint. `width` gives the clear frontage span.
- `canopyRing` contains world coordinates. Each local pair in `pumps` uses `frame(canopyX, canopyZ, canopyA)`. The vehicle stops at `driveX, driveZ` with yaw `driveA`. Each pump has a 1.16 by 2.10 metre collision footprint. `coverIndices` identifies duplicate solid shells to remove beneath the open shelters.
