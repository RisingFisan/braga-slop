"""Convert Mapzen elevation tiles to a compact regular grid in metre coordinates."""
from io import BytesIO
from pathlib import Path
import math, requests, concurrent.futures
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
from extract import cache,lat0,lon0,mx,mz

zoom=12
def merc(x,z):
    return ((x/mx+lon0+180)/360*2**zoom, (1-np.arcsinh(np.tan(np.radians(lat0-z/mz)))/math.pi)*2**(zoom-1))
def tile(p):
    x,y=p
    file=cache/f"{zoom}-{x}-{y}.png"
    if not file.exists():
        r=requests.get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png",timeout=20)
        r.raise_for_status()
        file.write_bytes(r.content)
    data=np.array(Image.open(BytesIO(file.read_bytes())),dtype=float)
    return x,y,data[:,:,0]*256+data[:,:,1]-32768+data[:,:,2]/256

def elevation():
    lo,hi,step=-9216,9216,24
    grid=np.arange(lo,hi+1,step)
    X,Y=merc(grid,grid)
    x0,y0=int(X.min()),int(Y.min())
    nx,ny=int(X.max())+1-x0,int(Y.max())+1-y0
    data=np.empty((ny*256,nx*256))
    with concurrent.futures.ThreadPoolExecutor(4) as readers:
        for x,y,t in readers.map(tile,[(x0+i,y0+j) for i in range(nx) for j in range(ny)]):
            data[(y-y0)*256:(y+1-y0)*256,(x-x0)*256:(x+1-x0)*256]=t
    ys,xs=np.meshgrid((Y-y0)*256-.5,(X-x0)*256-.5,indexing='ij')
    a=map_coordinates(data,[ys,xs],mode="nearest")
    # Soften tree canopy and rooftop returns but preserve long grades.
    a=gaussian_filter(a,1.30)
    p=gaussian_filter(a,3)
    z,x=np.meshgrid(grid,grid,indexing='ij')
    f=np.clip((900-np.hypot(z,x))/480,0,1)
    a=a*(1-f)+p*f
    return np.round(a*10).astype('<i2')

if __name__=="__main__":
    h=elevation()
    print(h.shape,h.min()/10,h.max()/10)
    for x,z in [(0,0),(-360,-27),(-406,-1388),(4628,911),(3976,-522),(-4490,-602)]:
        print(x,z,h[384+round(z/24),384+round(x/24)]/10)
    print("Escadório",[(x,h[362,384+round(x/24)]/10) for x in range(3600,4056,24)])
    # Delta coding for gzip compression.
    np.diff(h,axis=1,prepend=np.zeros((len(h),1),dtype='<i2')).astype('<i2').tofile('assets/elevation.bin')
