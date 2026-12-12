"""Compare EUBUCCO predictions with mapped floor counts, then fill gaps.

Local map coordinates are metres east and south of the game origin. Match the
polygons themselves since EUBUCCO uses a separate, version-specific id space.
Only accept a one-building match, no centroid-based transfer to neighbours.
"""
import argparse
import gzip
import json
from pathlib import Path
import sys
import urllib.request

sys.path.insert(0, '.cache/python')
import numpy as np
import duckdb
from pyproj import Transformer
import shapely as sh

CITY = Path('assets/city.json.gz')
CACHE = Path('.cache/PT11.parquet')
OUT = Path('.cache/estimates.json')
URL = 'https://s3.eubucco.com/eubucco/v0.2/buildings/parquet/nuts_id=PT11/PT11.parquet'


def regional():
    if not CACHE.is_file():
        CACHE.parent.mkdir(exist_ok=True, parents=True)
        print('Downloading EUBUCCO v0.2, Norte')
        urllib.request.urlretrieve(URL, str(CACHE) + '.part')
        Path(str(CACHE) + '.part').replace(CACHE)
    xc, yc = Transformer.from_crs(4326, 3035, always_xy=True).transform(-8.425, 41.55)
    transformer = Transformer.from_crs(3035, 4326, always_xy=True)
    with duckdb.connect() as db:
        data = db.execute(f"""
            SELECT geometry, floors::float, height::float,
            floors_confidence_lower::float, floors_confidence_upper::float,
            height_confidence_lower::float, height_confidence_upper::float,
            subtype, geometry_source, height_source
            FROM '{CACHE}'
            WHERE bbox.xmin BETWEEN {xc}-9000 AND {xc}+9000
            AND bbox.ymin BETWEEN {yc}-9000 AND {yc}+9000
            AND height>0 AND floors>0
        """).fetchall()

    def convert(x, y):
        lon, lat = transformer.transform(x, y)
        return (lon+8.425)*83427.9, (41.55-lat)*111062.1

    geo = sh.from_wkb([bytes(row[0]) for row in data])
    geo = sh.transform(geo, convert, interleaved=False)
    return data, geo


def match(blocks):
    data, geo = regional()
    def shape(block):
        a = [np.asarray(p).reshape(-1, 2)/10 for p in block[4]]
        return sh.Polygon(a[0], a[1:])
    city = np.array([shape(b) for b in blocks])
    for rings in (geo, city):
        invalid = ~sh.is_valid(rings)
        rings[invalid] = sh.make_valid(rings[invalid])
    print(len(blocks), 'game buildings,', len(geo), 'regional footprints')
    tree = sh.STRtree(geo)
    i, j = tree.query(city, predicate='intersects')
    A, B = sh.area(city)[i], sh.area(geo)[j]
    keep = (A > B*.66) & (B > A*.66) & (A > 12)
    i, j = i[keep], j[keep]
    both = sh.area(sh.intersection(city[i], geo[j]))
    overlap = both/(A[keep]+B[keep]-both)
    matches = {}
    for idx in np.argsort(overlap):
        if overlap[idx] < .66:
            continue
        row = data[j[idx]]
        values = [round(v, 2) if v is not None else None for v in row[1:7]]
        matches[int(i[idx])] = values + [*row[7:], round(overlap[idx], 3)]
    OUT.write_text(json.dumps(matches, separators=(',', ':')), encoding='utf-8')
    return matches


def levels(b, row):
    # A mapped storey count or height always takes precedence. Leave covered
    # passages, the historic core, service structures and landmarks alone.
    if not row or b[2] or b[3] or len(b) > 5 or b[1] not in (0, 1, 2):
        return 0
    floors, height, lower, upper, _, _, subtype, source, _, iou = row
    if source not in ('msft', 'osm') or iou < .76 or not floors or not height:
        return 0
    p = b[4][0]
    x, z = p[::2], p[1::2]
    cx, cz = (min(x)+max(x))*.05, (min(z)+max(z))*.05
    size = ((max(x)-min(x))*(max(z)-min(z)))**.5*.1
    if size < 5 or (-458 < cx < 575 and -324 < cz < 343):
        return 0
    # Large commercial halls, farm buildings and institutional buildings can
    # have double-height interiors. A 6 m structure can be single-storey.
    if subtype in ('industrial', 'commercial', 'public', 'others') and b[1] != 1:
        return 0
    if lower is None or upper is None:
        return int(floors) if floors.is_integer() and floors <= 14 else 0
    if upper-lower > 1.48:
        return 0
    if b[1] == 2:
        # Regional apartment floor predictions skew low for towers. Include
        # the independent height estimate, avoid shrinking uncertain blocks.
        if height < 7 or (floors < 3 and size > 19):
            return 0
        return min(12, max(2, round(.35*floors+.65*height/3.12)))
    if size > 31 and floors < 2.5:
        return 0
    n = .78*floors+.22*height/3.17
    if n < 1.55 and height >= 5.7 and subtype != 'agricultural':
        n = 2
    return min(12, max(1, int(n+.5)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pack', action='store_true', help='save estimates in the city database')
    parser.add_argument('--cached', action='store_true', help='reuse the index for unchanged outlines')
    args = parser.parse_args()
    city = json.loads(gzip.decompress(CITY.read_bytes()))
    if args.cached:
        matches = {int(i): row for i, row in json.loads(OUT.read_text()).items()}
    else:
        matches = match(city['buildings'])
    counts = [levels(b, matches.get(i)) for i, b in enumerate(city['buildings'])]
    print('Matched', len(matches), 'using', len(counts)-counts.count(0), 'secondary estimates')
    print('Storeys', {n: counts.count(n) for n in sorted(set(counts)) if n})
    if args.pack:
        city['levelEstimates'] = ''.join('0123456789abcde'[n] for n in counts)
        payload = json.dumps(city, ensure_ascii=False, separators=(',', ':')).encode()
        tmp = CITY.with_suffix('.levels.gz')
        tmp.write_bytes(gzip.compress(payload, 9, mtime=0))
        tmp.replace(CITY)


if __name__ == '__main__':
    main()

