"""Create the self-contained street food and grocery directory.

Run after city.py and paving.py, from the project root. With no arguments this
writes only .cache/businesses.json. --pack adds the same entries to the ODbL
city database. Requires a local .cache/data.jsonl from extract.py and Node.js.
"""
import argparse
import collections
import gzip
import json
from pathlib import Path
import subprocess

CACHE = Path('.cache')
CITY = Path('assets/city.json.gz')
AMENITIES = {'cafe', 'restaurant', 'fast_food', 'ice_cream'}
SHOPS = {'bakery', 'pastry', 'supermarket', 'convenience', 'greengrocer', 'confectionery'}

# Retain a single point for duplicate node/area or old/new pairs. A drive-thru
# lane and a second register do not need independent places on the game map.
DUPLICATES = {
    'n1235389126', 'n1627511970', 'n1675845451', 'n3236409587',
    'n6071716815', 'w1415243914',
}
# Unnamed/placeholder entries, private canteens, non-food retailers, and a
# venue recorded as closed in the extract. Check names if the source changes.
EXCLUDED = {
    'n1457147335', 'n1476490874', 'n1781472424', 'n2617754871',
    'n7705703221', 'w41680171', 'w136104945', 'w136104946',
    'w170229333', 'n1351757213', 'n3664309841',
    # The market's food hall reopened on 9 December 2026 with new tenants.
    'n12529583330','n12529587180','n12529588464',
    'n12529588957','n12529594011','n12529599001',
}
# Spelling, category and location corrections. BUSINESSES.md lists the
# commercial and municipal references that supplement this OSM snapshot.
FIXES = {
    'n14077523159': dict(street='Praça Conde de Agrolongo'),
    'n10254125616': dict(name='Tasquinha Dom Ferreira'),
    'n1595038242': dict(name='Restaurante Sameiro Maia',street='Avenida Nossa Senhora do Sameiro'),
    'n1512883151': dict(name='Restaurante Bem-Me-Quer',street='Campo das Hortas'),
    'w670686268': dict(name='Esplanada Mãe d’Água'),
    'n673845089': dict(kind='restaurant',cuisine='portuguese'),
    'n1445138308': dict(name='Pastelaria Cabanelas',street='Rua dos Chãos'),
    'n1457152989': dict(name='Doçaria Cruz de Pedra – Sàbiá',kind='pastry',
                        street='Rua Beato Miguel de Carvalho'),
    'n6777140085': dict(name='Tíbias de Braga'),
    'n11737911266': dict(street='Rua Frei José Vilaça',branch='Via Nova Shopping'),
    'n11648419089': dict(branch='Braga Retail Center'),
    'n1250319474': dict(name='Café Astória'),
    'n1251308210': dict(cuisine='francesinha',branch='Taberna Belga 1',
                        street='Rua Cónego Luciano Afonso dos Santos'),
    'n2213720013': dict(cuisine='francesinha',branch='Taberna Belga 2',
                        street='Rua Mário de Almeida'),
    'n2195511274': dict(name='Restaurante Centurium',branch='Hotel Bracara Augusta'),
    'n1461824701': dict(kind='restaurant',brand='Taberna Londrina',branch='Braga Gualtar',
                        street='Urbanização Quinta dos Orfeãos',cuisine='francesinha;portuguese'),
    'n4729603489': dict(brand='Taberna Londrina',branch='Braga Centro'),
    'n2199824268': dict(street='Avenida da Liberdade'),
    'n10721615549': dict(street='Rua de São Martinho de Dume'),
    'n11181808666': dict(street='Praça Conde de Agrolongo'),
    'n11181808667': dict(street='Praça Conde de Agrolongo'),
    'n1756320476': dict(name='Restaurante Arcoense', street='Rua Engenheiro José Justino de Amorim'),
    'n3840730157': dict(name='Restaurante Albino'),
    'n12587527229': dict(kind='restaurant'),
    'w170673253': dict(street='Circular Norte de Braga'),
    'w170673462': dict(street='Circular Norte de Braga'),
    'w844589411': dict(name='ALDI',brand='ALDI'),
}
# Detached single-brand shells where untagged footprints should look like
# low commercial buildings. Exclude malls, apartment blocks and multi-use
# developments, even when a supermarket occupies most of the ground floor.
STANDALONE={
    'n4036429059','n4191877789','n3207650789',
    'w108153354','w108153355','w132198027','w146338870','w146635349','w161313692',
    'w162695731','w319421408','w591846378','w591846380',
    'w592124832','w724165781','w842457221','w844589411','w927603888',
    'w948014393','w948014394','w1157979982','w1225668380','w1267715590',
    'w1313032429',
}
# Shared entrances take players to a common public concourse or bank of
# café tables. Coordinates in the original records remain available as osmX/Z.
HUBS = {
    'nova': {'n4061487620','n5478501353','n11648477313','n11648477314',
             'n11648477321','n11648477346','n11648477350'},
    'minho': {'n512545152','n2052844514','n10248439823','n10248439830','n10248439836'},
    'bragaparque': {'n2052990204'},
    'market': {'n12529594038'},
    'arcada': {'n1250319473','n1250319474'},
    'brasileira': {'n1242340936'},
    'forum': {'w1373885863','w1373885867'},
    'station': {'n10171290752'},
    'hortas': {'w552449978'},
    'circo': {'n1804071989'},
    'gnr': {'n10119115087'},
    'nogueira': {'n8814524695','n10980875576'},
    'diogo': {'n11685412498'},
}
GROUP = {key:hub for hub,keys in HUBS.items() for key in keys}

# New and missing tenants from store locators and local operator directories.
# Points for these entries describe the shopping centre or the shared public
# door, never an invented unit centroid. Unit references are used only when
# independently reported by the retailer.
def additional():
    # Visit Braga's historical shops register. Check nearby OSM addresses
    # and road names individually, including the small parishes to the south.
    for slug,name,street,x,z,kind,cuisine in (
        ('negrita','A Negrita','Avenida Central',509,-196.8,'convenience','coffee'),
        ('sao-joao','Mercado São João','Rua de São João',-107.5,-4.6,'convenience',None),
        ('garrafinha','Casa Garrafinha (Jeremias)','Travessa do Quinteiro',-2482.9,1579.9,'restaurant','portuguese'),
        ('city-rio','Restaurante City-Rio','Rua Maria Amélia Bastos Leite',-1201,2000.4,'restaurant','portuguese'),
        ('mini-sport','Restaurante Mini Sport','Rua do Carvalhal',36.6,-428.5,'restaurant','portuguese'),
        ('laurinha','Tasquinha da Laurinha','Avenida da Igreja',-810,5396,'restaurant','portuguese'),
        ('vouga','Restaurante Flor do Vouga','Praça Conde de Agrolongo',-33.9,-242.2,'restaurant','portuguese'),
    ):
        b=dict(id='shop-'+slug,name=name,kind=kind,street=street,osmX=x,osmZ=z)
        if cuisine:
            b['cuisine']=cuisine
        yield b
    yield dict(id='shop-pingo-braga-shopping',name='Pingo Doce',kind='supermarket',
               brand='Pingo Doce',branch='Braga Shopping',street='Rua Santo André',
               osmX=197.55,osmZ=-400.4)
    for slug,name,kind,cuisine,unit in (
        ('h3','h3','fast_food','burger','2.05'),
        ('hima','Himá Oriental Taste','restaurant','asian','2.04'),
        ('tomatino','Tomatino','fast_food','italian',None),
        ('arcadia','Arcádia','confectionery','chocolate;ice_cream',None),
        ('copafood','Copafood','restaurant','portuguese',None),
        ('carmo','Quinta do Carmo','pastry','pastry',None),
        ('ikea','Restaurante IKEA','restaurant','swedish',None),
    ):
        b=dict(id='shop-nova-'+slug,name=name,kind=kind,cuisine=cuisine,
               hub='nova',branch='Nova Arcada',osmX=-429.04,osmZ=-3204.36)
        if unit:
            b['unit']='Loja '+unit
        yield b
    # The city lists produce stalls and the adjacent food hall separately.
    # Limit the interactive food directory to eating and grocery options.
    for slug,name,kind,unit in (
        ('maresia','Maresia','restaurant',1),
        ('alma','Maria D’Alma','restaurant',2),
        ('manuel','Al’Manuel','restaurant',4),
        ('leitoes','Marquês dos Leitões','restaurant',6),
        ('molho','Santo Molho','restaurant',7),
        ('camionete','Camionete','restaurant',8),
        ('natas','Natas D’Ouro','pastry',9),
        ('fogo','Fogo de Chão','restaurant',10),
    ):
        yield dict(id='shop-mesa-'+slug,name=name,kind=kind,hub='market',
                   branch='Mesa na Praça',unit='Lugar '+str(unit),osmX=-209.56,osmZ=-437.12)


def position(kind,geo):
    if kind=='n':
        return geo
    ring=geo if kind=='w' else geo[0][0]
    return [round((min(axis)+max(axis))*.5,2) for axis in zip(*ring)]


def collect(bounds):
    entries=[]
    doors=[]
    west,north,east,south=bounds
    with (CACHE/'data.jsonl').open(encoding='utf8') as src:
        for line in src:
            k,num,tags,coords=json.loads(line)
            if k=='n' and tags.get('entrance') in {'yes','main','shop'}:
                doors.append([*coords,tags.get('entrance')])
            key=f'{k}{num}'
            if key in EXCLUDED or key in DUPLICATES:
                continue
            if tags.get('amenity') in AMENITIES:
                kind=tags['amenity']
            elif tags.get('shop') in SHOPS:
                kind=tags['shop']
            elif key in FIXES and 'kind' in FIXES[key]:
                kind=FIXES[key]['kind']
            else:
                continue
            name=tags.get('name','').strip()
            if not name or tags.get('access') in {'private','no'}:
                continue
            x,z=position(k,coords)
            if not (west+20<x<east-20 and north+20<z<south-20):
                continue
            b=dict(id=key,name=name,kind=kind,osmX=x,osmZ=z)
            for attr,field in [('addr:street','street'),('branch','branch'),
                               ('brand','brand'),('cuisine','cuisine')]:
                if tags.get(attr):
                    b[field]=tags[attr]
            if key in STANDALONE:
                b['standalone']=True
            if key in GROUP:
                b['hub']=GROUP[key]
            if k=='w' and 1415223090<=num<=1415262299 and tags.get('indoor') and 'addr:unit' in tags:
                b['hub']='bragaparque'
            if tags.get('addr:unit') and b.get('hub'):
                b['unit']=tags['addr:unit']
            b.update(FIXES.get(key,{}))
            entries.append(b)
    entries.extend(additional())
    return entries,doors


def generate(data):
    entries,doors=collect(data['bounds'])
    print('Named food and grocery entries',len(entries),flush=True)
    job={'entries':entries,'doors':doors}
    proc=subprocess.run(['node','tools/storefronts.mjs'],check=True,capture_output=False,
                        input=json.dumps(job,ensure_ascii=False).encode(),stdout=subprocess.PIPE)
    places=json.loads(proc.stdout)
    print('Types',dict(collections.Counter(b['kind'] for b in places)))
    print('Fronts',sum('bIndex' in b for b in places),
          'shared',dict(collections.Counter(b['hub'] for b in places if 'hub' in b)),
          'freestanding',sum('proxy' in b for b in places))
    return places


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pack',action='store_true',help='Embed the generated directory in the city file.')
    args=parser.parse_args()
    data=json.loads(gzip.decompress(CITY.read_bytes()))
    places=generate(data)
    path=CACHE/'businesses.json'
    path.write_text(json.dumps(places,ensure_ascii=False,indent=2),encoding='utf8')
    print('Wrote',len(places),'entries to',path)
    if args.pack:
        data['businesses']=places
        raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
        compressed=gzip.compress(raw,compresslevel=7,mtime=0)
        CITY.write_bytes(compressed)
        print('Packed',len(compressed),'bytes')

