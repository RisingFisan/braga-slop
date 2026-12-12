"""Clip the Microsoft ML footprints to Braga. These fill gaps in the OSM data."""
from pathlib import Path
import math, gzip, json, csv, concurrent.futures
import requests
from extract import cache,lat0,lon0,mx,mz

def get(url,path):
    if not path.exists():
        r=requests.get(url,timeout=120)
        r.raise_for_status()
        path.write_bytes(r.content)
    return path

def crop(row):
    key=row['QuadKey']
    path=get(row['Url'],cache/(key+'.csv.gz'))
    records=[]
    with gzip.open(path,'rb') as f:
        for l in f:
            if b'-8.4' not in l and b'-8.3' not in l and b'-8.5' not in l: continue
            obj=json.loads(l)
            pts=obj['geometry']['coordinates'][0]
            x,z=pts[0]
            if not -8.51<x<-8.35 or not 41.48<z<41.61:continue
            pp=[[round((x-lon0)*mx,1),round((lat0-z)*mz,1)] for x,z,*_ in pts]
            records.append([obj["properties"].get("height") or -1,pp])
    print(key,len(records),sum(1 for h,_ in records if h>0),'est. heights')
    return records

if __name__=="__main__":
    links=get('https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv',cache/'links.csv')
    rows=[r for r in csv.DictReader(open(links)) if r['QuadKey'] in {'031332320','031332233','031332231','031332322'} and r['Location']=='Portugal']
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        out=[obj for tile in pool.map(crop,rows) for obj in tile]
    (cache/'footprints.json').write_text(json.dumps(out,separators=(',',':')))
