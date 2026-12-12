"""Resolve OSM service entrances and playable fuel forecourts against the packed city.

Run from the project root after businesses.py and infill.py. The regional
extract is reused. No network requests or changes to city.json.gz are made.
Data and building references are from OpenStreetMap contributors (ODbL).
"""
import argparse
from collections import Counter
import gzip
import json
from math import atan2, cos, sin, hypot
from pathlib import Path
import subprocess

from shapely.geometry import Polygon

from businesses import CACHE, CITY, position

OUTPUT = Path('assets/services.json.gz')

# A site, hotel wing and its POI are often mapped separately. Keep the POI
# or main address and only count one legal establishment. The old "Grande
# Hotel", Mãe d'Água and the privately owned castle are not amongst the
# sanctuary's four hotels. https://bomjesus.pt/bom-jesus/hoteis/
SKIP = {
    'w185016755',  # unnamed forecourt area enclosing Repsol n1955882290
    'w146343014', 'r17978905',  # Vila Galé Collection Braga
    'w1423619687', 'w1552382504', 'w1552382505',  # INNSiDE annexes
    'n410064132', 'n410146969', 'w146374401',
}

# Fitness clubs recorded as sports centres, plus a gymnastics/fitness studio.
# Do not repurpose sports halls, school grounds, equipment in parks or pitches.
# https://dynamicgymbraga.com/  https://www.vivagym.com/pt-pt/ginasios/braga/
OTHER_GYMS = {
    'n1460071413', 'n1627138580', 'n3839570030',
    'n4256190428', 'n4455197317', 'w109262698',
}

# Keep the original survey names as searchable alternatives. Basic Braga by
# Axis is tagged building=hotel on its two wings next to the station.
# https://www.cm-braga.pt/pt/1801/conhecer/alojamento/hoteis-e-residenciais
# https://visitbraga.travel/en/highlights/alojamento/
# https://visitbraga.travel/highlights/alojamento/hotel-residencial-dora/
# https://gymtonico.com/equipa/
NAMES = {
    'n1243477103': 'Hotel Rural Alves',
    'n1526894298': 'Hotel Bom Sucesso',
    'n1625967759': 'Hotel Residencial Dora',
    'n2198052812': 'Hotel Senhora a Branca',
    'n2848812214': 'Bragatruthotel',
    'n2857797543': 'Hotel Moon & Sun Braga',
    'n7010497154': 'Vila Galé Collection Braga',
    'n9331909860': 'Burgus Tribute & Design Hotel',
    'w104689099': 'B&B HOTEL Braga Lamaçães',
    'w107971560': 'ibis budget Braga Centro',
    'w159144310': 'Flag Hotel Braga',
    'w167142469': 'ibis Braga Centro',
    'w167201178': 'Hotel Dona Sofia',
    'w209681673': 'Hotel João Paulo II',
    'w570483104': 'Basic Braga by Axis',
    'w1353955404': 'Holiday Inn Braga',
    'n1627138580': 'Fitness Club Braga',
    'n2191071432': 'Akua Fit',
    'n2725730510': 'Ginásio · Antero de Quental',
    'n3839570030': 'VivaGym Braga',
    'n11648477312': 'Kalorias Braga',
    'n12714512996': 'Bracara CrossFit',
    'w109262698': 'Holmes Place Braga',
    'w1359845108': 'Gym Tónico',
    'w1415243926': 'Fitness UP Braga Parque',
    'n12892094954': 'Posto de abastecimento · Felicíssimo Campos',
    'w207657295': 'PRIO', 'w538325634': 'PRIO',
}
BRANDS = {
    'w104689099': 'B&B HOTELS', 'w107971560': 'ibis budget', 'w107971561': 'Mercure',
    'w159144310': 'Flag Hotel', 'w167142469': 'ibis', 'n7010497154': 'Vila Galé',
    'w570483104': 'Axis', 'w1423619688': 'INNSiDE by Meliá',
    'n3839570030': 'VivaGym', 'n11648477312': 'Kalorias', 'w1415243926': 'Fitness UP',
    'w109262698': 'Holmes Place', 'w106759547': 'Solinca', 'n12982557402': 'Fitness Factory',
    'w1194244446': 'Be-Fit', 'w1359845108': 'Gym Tónico', 'n1492499804': 'Personal 20',
    'w207657295': 'PRIO', 'w538325634': 'PRIO',
    'n2177834953': 'Freitas',
}
# Branch names disambiguate paired stations on the same road. Keep original
# OSM brands in aliases when a fresher official listing names a new operator.
FUEL_BRANDS = {
    'n699016668': 'Moeve', 'w1447942622': 'Moeve', 'n913324752': 'Repsol',
    'n1156874203': 'FLUA', 'n1814336405': 'Recheio', 'n1219159643': 'Freitas',
    'n1733134186': 'Freitas', 'n1780955604': 'Freitas',
}
BRANCHES = {
    'n512515934': 'Nogueira Circular Este', 'n512515939': 'Nogueira Circular Poente',
    'n699016668': 'Palmeira 1', 'n699017298': 'Palmeira', 'n699017689': 'Ramôa',
    'n913324612': 'Taipas', 'n913324752': 'Nogueira Este', 'n913324853': 'Nogueira Oeste',
    'n1156874203': 'Lamas', 'n1160266267': 'Piscinas II', 'n1351757204': 'Rodovia',
    'n1454874364': 'Dume', 'n1471178388': 'João XXI', 'n1697518158': 'Sequeira',
    'n1732874283': 'Mercado Abastecedor', 'n1733134186': 'Priscos', 'n1780953625': 'Tadim',
    'n1780955604': 'Tadim', 'n2177834953': 'Gualtar', 'n2617754877': 'Adaúfe',
    'n13285036024': 'Piscinas I', 'w121420558': 'Gualtar', 'w124426385': 'Maximinos Poente',
    'w160384154': 'Maximinos Nascente', 'w160391443': 'Imaculada Conceição',
    'w162972027': 'Padim da Graça', 'w170673189': 'Continente', 'w170673502': 'Ferreiros',
    'w170673527': 'Órfãos II · Nascente', 'w170673652': 'Órfãos I · Poente',
    'w185016875': '31 de Janeiro', 'w207657295': 'Fojo', 'w538325631': 'Frossos',
    'w538325634': 'Real', 'w538544510': 'Celeirós', 'w1447942622': 'Palmeira 2',
}
ALIASES = {
    'w104689099': ['Hotel Lamaçães'], 'n3839570030': ['Fitness Hut Braga'],
    'w146230020': ['Golden Tulip Braga', 'Hotel da Falperra'],
    'w209681673': ['Centro Apostólico do Sameiro', 'Albergaria de Nossa Senhora do Sameiro'],
    'w1353955404': ['IHG'], 'n7010497154': ['Vila Galé', 'Hospital de São Marcos'],
    'w170673527': ['Cepsa'], 'w170673652': ['Cepsa'],
    'n2177834953': ['Galp'], 'n2957095056': ['G-Energy'],
    'n1814336405': ['PRIO'], 'n2671394311': ['Freitas'],
    'n1219159643': ['Galp'], 'n1780955604': ['Galp'],
    'n1733134186': ['Galp', 'Avenida Padre Manuel Joaquim Rebelo'],
    'w170673510': ['Galp João XXI'], 'w170673189': ['Galp Continente'],
}
ADDRESSES = {
    # Municipal accommodation directory and the individual clubs' addresses.
    'n1460071413': ('Rua Nova da Estação', '303'),
    'n1492499804': ('Rua José Maria Ottoni', '112'),
    'n1627138580': ('Avenida Dom João II', '404'),
    'n1953335958': ('Rua Jaime Sotto Mayor', '15'),
    'n2198052812': ('Largo da Senhora-a-Branca', '58'),
    'n3304236741': ('Rua Conselheiro Lobato', '434'),
    'n3839565469': ('Rua dos Barbosas', '119'),
    'n4455197317': ('Rua António Ferreira Rito', '17'),
    'n12640877488': ('Rua Nova de Santa Cruz', '337'),
    'n12640877489': ('Rua Bernardo Sequeira', '22'),
    'n12982557402': ('Avenida da Independência', ''),
    'w106759547': ('Largo da Misericórdia', ''),
    'w107971560': ('Avenida da Liberdade', '96'),
    'w109262698': ('Avenida Alfredo Barros', '180'),
    'w150789225': ('Avenida João XXI', '732'),
    'w166430665': ('Avenida João XXI', '849'),
    'w167201178': ('Largo de São João do Souto', '131'),
    'w1194244446': ('Rua Padre António Freire', '10'),
    'w1266854063': ('Reta do Feital', '76'),
    # Match the DGEG register to the surveyed location. Prefer the actual
    # access road over historical route names where they differ.
    'n512515934': ('Avenida Miguel Torga', ''),
    'n512515939': ('Avenida Miguel Torga', ''),
    'n699016668': ('Avenida do Cávado', '268'),
    'n699017298': ('Avenida do Cávado', ''),
    'n699017689': ('Avenida do Cávado', '114'),
    'n913324612': ('Lugar Porta da Igreja · São Martinho de Sande', ''),
    'n1156874203': ('Avenida da Estrada', '13–15'),
    'n1160266267': ('Avenida Frei Bartolomeu dos Mártires', ''),
    'n1219159643': ('Avenida do Redondelo', '51'),
    'n1243093598': ('Rua da Mouta', ''),
    'n1454874364': ('Rua de São Martinho', ''),
    'n1526896774': ('Largo do Bom Sucesso', ''),
    'n1597896730': ('Avenida Padre Júlio Fragata', ''),
    'n1697518158': ('Avenida de Sequeira', '20'),
    'n1732874283': ('Avenida de Trezeste', ''),
    'n1780953625': ('Largo da Igreja', ''),
    'n1955882290': ('Rua Conselheiro Lobato', ''),
    'n1963075383': ('Avenida 25 de Abril', '5'),
    'n2177834953': ('Rua da Estrada Nova', '43'),
    'n2617754877': ('Travessa do Comércio', '10'),
    'n13285036024': ('Avenida Frei Bartolomeu dos Mártires', ''),
    'w162972027': ('Avenida do Assento', '44'),
    'w170673189': ('Avenida Robert Smith', ''),
    'w170673494': ('Rua Padre Cruz', '236'),
    'w170673510': ('Avenida João Paulo II', ''),
    'w170673527': ('Avenida Cónego Jorge Peixoto Coutinho', ''),
    'w170673652': ('Avenida Cónego Jorge Peixoto Coutinho', ''),
    'w185016875': ('Avenida 31 de Janeiro', ''),
    'w207657295': ('Variante do Fojo', ''),
    'w538544510': ('Avenida do Covedêlo', '1'),
    'w1447942622': ('Avenida do Cávado', '268'),
    'r20226726': ('Avenida Padre Júlio Fragata', ''),
    'n1625967759': ('Largo da Senhora-a-Branca', '92–94'),
    'n2195511272': ('Avenida Central', '134'),
    'n3839570030': ('Avenida Robert Smith', '34'),
    'n4256190428': ('Rua de Camões', '119'),
    'n4396797572': ('Rua Marceliano de Araújo', '31'),
    'n6900349856': ('Bom Jesus do Monte', ''),
    'n6900425785': ('Bom Jesus do Monte', ''),
    'n6900425802': ('Bom Jesus do Monte', ''),
    'n6900425803': ('Bom Jesus do Monte', ''),
    'n7010497154': ('Largo Carlos Amarante', ''),
    'n13744844701': ('Rua da Senhora da Guia', '261'),
    'w209681673': ('Santuário do Sameiro', ''),
    'w570483104': ('Largo da Estação', ''),
    'w1359845108': ('Rua Nascente', '210'),
}
HUBS = {'n11648477312': 'nova', 'w1415243926': 'bragaparque'}

# Horizontal envelopes where the local OSM extract does not contain a separate
# building=roof. Estimated from DGT's north-up 2025 orthophotos. The facing of
# the car is chosen later from the actual lanes and may be a quarter turn away.
# https://geo.dgterritorio.gov.pt/wms/ortos2025
SURVEY = {
    # x, z, width, depth in metres, local X direction in radians
    'n699016668': (-291.86, -5200.91, 10.74, 23.8, -.074),
    'n699017298': (105.19, -2636.31, 26.1, 8.67, -.373),
    'n1156874203': (-875.22, 5652.46, 17.76, 9.77, .119),
    'n1243093598': (-464.52, 1641.11, 6.74, 13.34, .352),
    'n1697518158': (-3005.85, 1762.04, 17.2, 8.38, -.178),
    'n1732874283': (-2617.21, 4964.52, 16.77, 9.31, .579),
    'n1733134186': (-3872.13, 6741.93, 19.44, 8.33, -.833),
    'n1780953625': (-5313.75, 4691.29, 11.07, 15.91, -.287),
    'n1780955604': (-4900.55, 4342.26, 13.26, 16.01, -.326),
    'n2617754877': (1657.34, -3613.28, 10.46, 18.18, .538),
    'n2671394311': (-4719.17, -5115.73, 18.74, 8.651, -.549),
    'n5173058011': (-2482.95, -3778.0, 7.356, 11.59, -.414),
    'w160384154': (-614.55, 1031.0, 17.74, 17.58, .428),
    'w207657295': (3958.765, -1763.815, 19.54, 9.347, -.488),
    'w939549608': (-1153.15, 1856.78, 7.01, 15.19, .541),
    'dgeg4556': (-2075.73, 3467.19, 17.33, 11.07, -.353),
}

# The road opposite these stations also has a shelter. Bind both explicitly
# and do not accept neighbouring car washes as pump canopies.
ROOFS = {
    'n512515934': 163063081, 'n512515939': 163063078, 'n699017689': 833496303,
    'n913324612': 1190025225, 'n913324660': 1190025224, 'n913324752': 328980880,
    'n913324853': 328980882, 'n1160266267': 170673506, 'n1219159643': 538345889,
    'n1351757204': 170673333, 'n1454874364': 170673433, 'n1471178388': 371181918,
    'n1526896774': 722847495, 'n1597896730': 170673501, 'n1780008137': 170673508,
    'n1814336405': 821250056, 'n1955882290': 185016829, 'n1963075383': 185658674,
    'n2177834953': 208245353, 'n2957095056': 133663147, 'n11737911267': 170673420,
    'n12892094954': 1392693763, 'n13285036024': 170673478, 'w121420558': 372275045,
    'w124426385': 170673514, 'w160391443': 372275046, 'w162972027': 185099743,
    'w170673189': 170673473, 'w185016875': 185016793, 'w371196039': 570537990,
    'w538325631': 170673418, 'w538325634': 462327500, 'w538544510': 538544511,
    'w1447942622': 1158017879, 'r20226726': 170673346,
}

def make_row(key, tags, coords, kind):
    x, z = position(key[0], coords)
    source = tags.get('name', '').strip()
    name = FUEL_BRANDS.get(key) or NAMES.get(key, source or tags.get('brand', ''))
    if not name:
        return None
    row = dict(id=key, kind=kind, name=name, osmX=x, osmZ=z)
    for attr, field in [('brand', 'brand'), ('branch', 'branch'), ('addr:street', 'street'),
                        ('addr:housenumber', 'number'), ('addr:unit', 'unit'),
                        ('addr:city', 'city'), ('addr:postcode', 'postcode'),
                        ('stars', 'stars'), ('sport', 'sport')]:
        if tags.get(attr):
            row[field] = tags[attr]
    if kind == 'hotel':
        row['type'] = 'motel' if key == 'w146539428' else 'hotel'
        # ibis budget Braga Centro now lists two stars on the operator's
        # site. https://all.accor.com/hotel/9042/index.en.shtml
        if key == 'w107971560':
            row['stars'] = '2'
    if key in BRANDS:
        row['brand'] = BRANDS[key]
    if key in FUEL_BRANDS:
        row['brand'] = FUEL_BRANDS[key]
    if key in BRANCHES:
        row['branch'] = BRANCHES[key]
    if key == 'n1627138580':
        row['unit'] = 'Loja 13/14'
    if key == 'w106759547':
        row['unit'] = 'Pav. W2/W3'
    if key in ADDRESSES:
        street, number = ADDRESSES[key]
        row['street'] = street
        if number:
            row['number'] = number
    if key in HUBS:
        row['hub'] = HUBS[key]
    if key == 'w1353955404':
        row['dedicated'] = True
    aliases = [source, *ALIASES.get(key, ())]
    for attr in ('alt_name', 'old_name', 'short_name', 'official_name', 'name:pt', 'ref_name:PT:dgeg:precos-combustiveis'):
        aliases.extend(tags.get(attr, '').split(';'))
    aliases = [s.strip() for s in aliases if s.strip() and s.casefold() != name.casefold()]
    if aliases:
        row['aliases'] = list(dict.fromkeys(aliases))
    return row


def survey_ring(x, z, width, depth, angle):
    c, s = cos(angle), sin(angle)
    return [[round(x+c*u*width-s*v*depth, 3), round(z+s*u*width+c*v*depth, 3)]
            for u, v in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))]


def attach_roof(row, roofs):
    key = row['id']
    canopy = ROOFS.get(key)
    if not canopy and key[0] == 'w' and int(key[1:]) in roofs:
        canopy = int(key[1:])
    if canopy and canopy in roofs:
        row['canopy'] = canopy
        ring = roofs[canopy]
    elif key in SURVEY:
        ring = survey_ring(*SURVEY[key])
    else:
        raise ValueError(f'Check canopy for {key} {row["name"]}')
    shape = Polygon(ring).buffer(0)
    rectangle = shape.minimum_rotated_rectangle
    corners = list(rectangle.exterior.coords)
    a, b, d = corners[:3]
    row.update(canopyX=round(rectangle.centroid.x, 3), canopyZ=round(rectangle.centroid.y, 3),
               canopyW=round(hypot(a[0]-b[0], a[1]-b[1]), 3), canopyD=round(hypot(d[0]-b[0], d[1]-b[1]), 3),
               canopyA=round(atan2(b[1]-a[1], b[0]-a[0]), 7),
               canopyRing=[round(t, 3) for p in list(shape.exterior.coords)[:-1] for t in p])
    return shape


def collect(city):
    west, north, east, south = city['bounds']
    entries, doors, roofs = [], [], {}
    with (CACHE/'data.jsonl').open(encoding='utf8') as stream:
        for line in stream:
            k, num, tags, coords = json.loads(line)
            key = f'{k}{num}'
            if k == 'n' and tags.get('entrance') in {'yes', 'main', 'shop'}:
                doors.append([*coords, tags['entrance']])
            if k == 'w' and tags.get('building') == 'roof':
                roofs[num] = coords
            if key in SKIP or tags.get('access') in {'private', 'no'}:
                continue
            if tags.get('amenity') == 'fuel':
                kind = 'fuel'
            elif tags.get('tourism') in {'hotel', 'motel'} or key == 'w570483104':
                kind = 'hotel'
            elif tags.get('leisure') == 'fitness_centre' or key in OTHER_GYMS:
                kind = 'gym'
            else:
                continue
            x, z = position(k, coords)
            if not (west+20 < x < east-20 and north+20 < z < south-20):
                continue
            row = make_row(key, tags, coords, kind)
            if row:
                entries.append(row)

    # PACVR location IDDGEG_PACVR_4556 and the operator's 2026 opening notice.
    # https://servergeo.dgeg.gov.pt/arcgis/rest/services/Visualizadores/PACVR/MapServer/0
    # https://plenergy.pt/plenergy-atinge-os-15-postos-em-funcionamento-em-portugal-com-as-aberturas-de-loures-e-braga/
    entries.append(dict(id='dgeg4556', name='Plenergy', branch='Celeirós', brand='Plenergy',
                        kind='fuel', osmX=-2076, osmZ=3467, street='Travessa da União', aliases=['Avenida de São Lourenço'],
                        source='DGEG PACVR 4556'))

    claims = {s['bIndex'] for s in city.get('businesses', []) if 'bIndex' in s}
    shop_ids = {s['id'] for s in city.get('businesses', [])}
    buildings = city['buildings']
    # city.py deliberately leaves roof-only ways open. Independent aerial
    # footprints can still fill those shelters as solid houses. Identify the
    # corresponding indices for the runtime, keeping separate shops intact.
    for row in entries:
        if row['kind'] != 'fuel':
            continue
        if row['id'] in shop_ids:
            row['sharedShop'] = True
        shade = attach_roof(row, roofs)
        indices = []
        for j, (num, _, _, _, rings, *_) in enumerate(buildings):
            if j in claims or (num and num not in {207657295, 389401339, 19997831}):
                continue
            ring = rings[0]
            if abs(ring[0]*.1-row['canopyX']) > 69 or abs(ring[1]*.1-row['canopyZ']) > 69:
                continue
            poly = Polygon([(x*.1, z*.1) for x, z in zip(ring[::2], ring[1::2])]).buffer(0)
            overlap = poly.intersection(shade).area
            # Two surveys put the Intermarché shelter several metres apart.
            # Remove its duplicate satellite footprint on the same island.
            extra = (row['id'] == 'n1243093598' and
                     hypot(poly.centroid.x+458.95, poly.centroid.y-1644) < 1.4)
            if extra or (overlap > 8 and overlap > .321*min(poly.area, shade.area)
                         and poly.area < 3*shade.area):
                indices.append(j)
        if indices:
            row['coverIndices'] = indices
    return dict(entries=entries, doors=doors)


def sports_place(city):
    # The club has a level entrance between the stairs and the main glazing.
    # Room reference from the operator, https://sportsplace.pt/contactos/
    index = next(j for j, b in enumerate(city['buildings']) if b[0] == 383799312)
    return dict(id='w383799312', kind='gym', name='Sports Place',
                street='Avenida Imaculada Conceição', number='611', city='Braga',
                osmX=-304.10, osmZ=748.55, sport='fitness',
                building=383799312, bIndex=index, edge=2, width=4.78,
                tx=-304.550, tz=748.769, x=-305.395, z=747.034, a=2.688389)


def generate(city, sources_only=False):
    job = collect(city)
    groups = Counter(q['kind'] for q in job['entries'])
    print('Service venues', dict(groups), flush=True)
    if sources_only:
        (CACHE/'business-service-job.json').write_text(json.dumps(job, ensure_ascii=False), encoding='utf8')
        return
    result = subprocess.run(['node', 'tools/servicefronts.mjs'], check=True,
                            input=json.dumps(job, ensure_ascii=False).encode(), stdout=subprocess.PIPE)
    places = json.loads(result.stdout)
    assert len(places) == len(job['entries'])
    if not any(row['id'] == 'w383799312' for row in places):
        places.append(sports_place(city))
    raw = json.dumps(places, separators=(',', ':'), ensure_ascii=False).encode()
    OUTPUT.write_bytes(gzip.compress(raw, compresslevel=8, mtime=0))
    print('Wrote', len(places), 'service venues to', OUTPUT, OUTPUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources-only', action='store_true', help='Write only an intermediate review job in .cache.')
    options = parser.parse_args()
    generate(json.loads(gzip.decompress(CITY.read_bytes())), options.sources_only)

