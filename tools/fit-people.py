"""Fit CC0 MakeHuman clothes, skin and hair to the game's joint controls.
Run via npm run pack:people. Prepared data stays offline at runtime.
"""
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import json, zipfile, re, struct

root=Path('.cache/people')
system='makehuman_system_assets'
archives={}
for pack in [system,'shirts01','pants01','dress01','skirts01','shoes01','bodyparts05']:
    if (root/(pack+'.zip')).exists() and zipfile.is_zipfile(root/(pack+'.zip')):
        archives[pack]=zipfile.ZipFile(root/(pack+'.zip'))
names={n.split('/')[-2]:(f,n.rsplit('/',1)[0]+'/') for f in archives.values() for n in f.namelist() if n.endswith('.mhclo')}

def obj(data,base=False):
    v,uv,tri,groups=[],[],[],{}
    group='body'
    for l in data.decode('utf-8-sig',errors='ignore').splitlines():
        if l.startswith('v '): v.append(list(map(float,l.split()[1:4])))
        if l.startswith('vt '): uv.append(list(map(float,l.split()[1:3])))
        if l.startswith('g '): group=l.split()[1]
        if l.startswith('f '):
            face=[(int(i.split('/')[0])-1,int(i.split('/')[1])-1 if '/' in i and i.split('/')[1] else 0) for i in l.split()[1:]]
            if base and group!='body':
                groups.setdefault(group,set()).update(i for i,_ in face)
                continue
            for i in range(1,len(face)-1):tri.append([face[0],face[i],face[i+1]])
    return np.array(v),np.array(uv or [[0.,0.]]),np.array(tri),groups

base,bodyUV,bodyTri,groups=obj(Path('.cache/realism/base.obj').read_bytes(),True)
rig=json.loads((root/'rig.game_engine.json').read_text())
raw=json.loads((root/'weights.game_engine.json').read_text())['weights']
weights=np.zeros((len(base),13))
for key,values in raw.items():
    if not values:continue
    ix=0 if key in ['Root','pelvis','spine_01'] else 2 if key=='head' else 1
    if key.endswith(('_l','_r')) and not key.startswith('clavicle'):
        ix=3+(0 if key.endswith('_l') else 5)+{'thigh':0,'calf':1,'ball':2,'foot':2,'upperarm':3}.get(key.split('_')[0],4)
    for i,w in values: weights[i,ix]+=w
near=cKDTree(base[:13380])
def target(k):
    t=np.zeros_like(base)
    a=np.loadtxt(root/(k+'.target.gz'),ndmin=2)
    t[a[:,0].astype(int)]=a[:,1:4]
    return t

def joint(v,k):return v[list(groups[rig[k]['head']['cube_name']])].mean(0)

def clothes(name):
    archive,prefix=names[name]
    def get(ext):return archive.read(next(n for n in archive.namelist() if n.startswith(prefix) and n.lower().endswith(ext)))
    original,uv,tri,_=obj(get('.obj'))
    meta=get('.mhclo').decode('utf-8-sig',errors='ignore').splitlines()
    ref=[];scale=np.zeros((3,3));deleted=[];mode=0
    for line in meta:
        words=line.split()
        if not words or words[0].startswith('#'):continue
        if words[0] in ('x_scale','y_scale','z_scale'):scale['xyz'.index(words[0][0])]=list(map(float,words[1:4]))
        if words[0]=='verts':mode=1
        if words[0]=='delete_verts':mode=2
        if not words[0].isnumeric():continue
        if mode==1:
            if len(words)==1:ref.append([int(words[0]),0,0,1,0,0,0,0,0])
            elif len(words)>=9:ref.append(list(map(float,words[:9])))
        if mode==2:deleted.extend(words)
    assert len(ref)==len(original),(name,len(ref),len(original))
    refs=np.array(ref)
    ids=refs[:,:3].astype(int)
    wt=refs[:,3:6,None]
    def fitted(p):
        fact=np.array([abs(p[int(a),k]-p[int(b),k])/c if c else 1 for k,(a,b,c) in enumerate(scale)])
        return (p[ids]*wt).sum(1)+refs[:,6:]*fact
    w=(weights[ids]*wt).sum(1).clip(0,1)
    missing=(w.sum(1)<.25)
    if missing.any():
        d,idx=near.query(fitted(base)[missing],k=5)
        w[missing]=weights[idx].mean(1)
    mask=set()
    prev=None
    for i,s in enumerate(deleted):
        if s=='-':continue
        if i and deleted[i-1]=='-':mask.update(range(prev,int(s)+1))
        prev=int(s);mask.add(prev)
    return fitted,uv,tri,w,mask

def connected(n,tri):
    a=tri[:,:,0]
    graph=coo_matrix((np.ones(len(a)*3),(a.ravel(),a[:,[1,2,0]].ravel())),shape=(n,n))
    return connected_components(graph,directed=False)[1]

# Transfer the MakeHuman A-pose onto the smaller walking, cycling and parkour
# control rig. Fit clothes to the full 19,158-vertex mesh (including helpers)
# before applying the very same weighted bind-pose change as the body.
def unit(x):return x/np.linalg.norm(x)
def frame(axis,forward):
    down=unit(axis)
    lateral=unit(np.cross(down,forward))
    return np.array([lateral,down,np.cross(lateral,down)]).T

def bind(mesh):
    hip=joint(mesh,'thigh_l');shoulder=joint(mesh,'upperarm_l')
    eye=mesh[list(groups['joint-l-eye'])].mean(0)
    head=joint(mesh,'head')
    density=.45/(shoulder[1]-hip[1])
    width=.186/shoulder[0]
    depth=.105
    def segment(j,k,start,end,up):
        a,b=joint(mesh,j),joint(mesh,k)
        src=frame(b-a,up)
        dst=frame(np.array(end)-start,[0,0,-1])
        lengths=[.106,np.linalg.norm(np.array(end)-start)/np.linalg.norm(b-a),.104]
        return (a,start,(src*lengths)@dst.T)
    def center(j):return np.array([0,j[1],j[2]])
    torso=(center(shoulder),[0,1.398,0],np.diag([-width,density,-depth]))
    pelvis=(center(hip),[0,.948,.008],np.diag([-.101/hip[0],density,-depth]))
    size=.215/(mesh[:13380,1].max()-head[1]+.58)
    size=np.clip(size,.098,.109)
    skull=(np.array([0,eye[1],head[2]]),[0,1.634,-.007],np.diag([-size,size,-size]))
    xf=[pelvis,torso,skull]
    for side,s in [('_l',-1),('_r',1)]:
        H=np.array([.091*s,.948,0]);K=H+[0,-.437,0];A=K+[0,-.426,0]
        S=np.array([.212*s,1.398,0]);E=S+[0,-.298,0];W=E+[0,-.268,-.014]
        foot=joint(mesh,'foot'+side)
        xf.extend([segment('thigh'+side,'calf'+side,H,K,[0,0,1]),
                   segment('calf'+side,'foot'+side,K,A,[0,0,1]),
                   (foot,A,np.diag([-.096,.087/(foot[1]-mesh[:13380,1].min()+.15),-.103])),
                   segment('upperarm'+side,'lowerarm'+side,S,E,[0,0,1]),
                   segment('lowerarm'+side,'hand'+side,E,W,[0,0,1])])
    def apply(p,w):
        out=np.zeros_like(p)
        for i,(a,b,m) in enumerate(xf):
            valid=w[:,i]>0
            if valid.any():out[valid]+=((p[valid]-a)@m+b)*w[valid,i,None]
        return out
    return apply

male=base+target('caucasian-male-young')
female=base+target('caucasian-female-young')
maleBind=bind(male);femaleBind=bind(female)
blink=target('eye-left-closure')+target('eye-right-closure')
smile=target('mouth-corner-puller')+.27*(target('eyebrows-left-up')+target('eyebrows-right-up'))
def variant(kind):
    if kind=='age':other=base+target('caucasian-male-old')
    else:other=base+target(kind+'-male-young')
    return other,bind(other)
alternates=[variant(k) for k in ('age','asian','african')]
edits=[target(k) for k in ['head-round','head-square','nose-scale-horiz-incr','mouth-scale-horiz-incr','chin-width-incr']]+[blink,smile]

def normal(X,F):
    a,b,c=X[F].transpose(1,0,2)
    n=np.cross(b-a,c-a)
    out=np.zeros_like(X)
    for i in range(3):np.add.at(out,F[:,i],n)
    return out/np.maximum(np.linalg.norm(out,axis=1)[:,None],1e-10)

def pack_normal(n):return (n*127).round().clip(-127,127).astype('i1')
def gauss(a):return np.exp(-a*a)
def ramp(a):return np.clip(a,0.,1.)

library={};textures={};parts={};textureRoot=root/'images'
textureRoot.mkdir(exist_ok=True)
def texture(name,path=None,kind='fabric',span=1):
    if name in textures:return textures[name]['slot']
    if path:
        f=archives[system]
    else:
        f,prefix=names[name]
        paths=[n for n in f.namelist() if n.startswith(prefix) and n.lower().endswith(('.jpg','.png'))]
        path=next((x for x in paths if not re.search('norm|spec|bump|roughness|_nrm|_ao|_mask|_uv|height',x.lower().rsplit('/',1)[1])),None)
        if name in ('male_casualsuit02','male_casualsuit04','male_casualsuit06'):
            path=next(x for x in paths if '_ao.' in x)
        if path is None:raise ValueError(name)
    idx=next((i for i in range(64) if all((i+k) not in occupied for k in ([0,1,8,9] if span==2 else [0])) and (span==1 or i%8<7 and i<56)),None)
    assert idx is not None, name
    occupied.update(idx+k for k in ([0,1,8,9] if span==2 else [0]))
    (textureRoot/(str(idx)+'.img')).write_bytes(f.read(path))
    textures[name]=dict(slot=idx,span=span,kind=kind,path=path)
    return idx

occupied=set()
def build(name,source,kind,component=None,modify=None,surface=None):
    if source=='body':
        fit=lambda x:x
        uv=bodyUV;tri=bodyTri;w=weights.copy();mask=set()
    else:
        if source not in library:library[source]=clothes(source)
        fit,uv,tri,w,mask=library[source];w=w.copy()
        if component is not None:
            labels=connected(len(w),tri)
            tri=tri[np.isin(labels[tri[:,0,0]],component)]
    used,face=np.unique(tri[:,:,0],return_inverse=True)
    face=face.reshape(-1,3)
    p=fit(base)[used]
    w=w[used].copy()
    if kind in ('hair','brow','eye','spec','beard','cap'):
        w[:]=0;w[:,2]=1
    if kind in ('dress','skirt'):
        lower=(p[:,1]<1.35)
        w[lower]=0
        # The skirt does not follow the legs' outward A-stance. Relax the
        # centre folds between thighs while keeping a wide hem clear of shins.
        w[lower,0]=1
    if kind=='top':
        w[:,0]+=w[:,[3,4,5,8,9,10]].sum(axis=1)
        w[:,[3,4,5,8,9,10]]=0
    w/=np.maximum(1e-8,w.sum(1,keepdims=True))
    def rest(v,transform):
        original=fit(v)[used];out=transform(original,w)
        if kind in ('dress','skirt'):
            H=joint(v,'thigh_l')
            k=ramp((1.35-p[:,1])*2)
            draped=np.stack([-.106*original[:,0],.948+(original[:,1]-H[1])*.101,-(original[:,2]-.10)*.111],axis=1)
            draped[:,1]=np.maximum(.115,draped[:,1])
            out+=k[:,None]*(draped-out)
        # Fit all separates to the same waistband in the newly posed rig.
        # Tucked hems taper under that band. Outerwear sits over it.
        x,y,z=out.T
        if kind in ('dress','top'):
            edge=ramp((y-1.18)*6)*ramp((1.56-y)*13)
            if name in ('shift','garden','vest','tank','sun','halter','knee','midi'):
                x*=1+.023*edge;z*=1+.036*edge;y+=.003*edge
            if name in ('sun','knee','midi','tank','vest'):
                x*=1-.112*ramp((y-1.42)*15)
                y-=.003*ramp((y-1.415)*18)
        if kind in ('top','bottom','skirt'):
            arm=w[:,[6,7,11,12]].sum(1)>.25
            tucked=name in ('tee','vest','halter','tank','polo','football','shirt','knit')
            if kind=='top' and tucked:
                bottom=y[~arm].min()
                y+=np.where(arm,0,(.994-bottom)*ramp((1.202-y)/(1.202-bottom)))
            if kind=='top' and not tucked and name!='coat':
                y+=np.where(arm,0,.045*ramp((1.068-y)*4))
            if kind!='top':
                if name=='shorts':y-=.114*ramp((.925-y)*9)
                y+=(1.081-y.max())*ramp((y-.922)/max(.04,y.max()-.922))
            k=ramp((1.185-y)*10)*ramp((y-.85)*7)
            if kind=='top':
                k[arm]=0
                if not tucked:
                    k=np.where(arm,0,ramp((1.18-y)*7))
            else:k=np.maximum(k,ramp((y-.91)*7))
            width=.151+.028*(v is female)+.128*(1.053-y)
            center=-.025+.021*(v is female)
            depth=.131+.098*(1.053-y)
            radius=np.hypot(x/width,(z-center)/depth)
            if kind=='top':
                if tucked:factor=.74+.25*ramp((y-1.015)*14)
                else:factor=1.148+.036*ramp((.98-y)*6)
            else:factor=1.036
            scale=factor/np.maximum(radius,.1)
            if kind=='top' and not tucked:scale=np.maximum(1,scale)
            scale=1+(scale-1)*k*.98
            x*=scale;z[:]=center+(z-center)*scale
            if kind=='top':
                # Relax the wrist and move the sleeve out of the hand.
                cuff=arm&(y<1.135)
                if cuff.any():
                    y[cuff]+=(.846-y[cuff].min())*ramp((1.125-y[cuff])/.26)
                    anchor=.212*np.sign(x[cuff])
                    x[cuff]=anchor+(x[cuff]-anchor)*1.12;z[cuff]*=1.15
        if kind=='shoe':out[:,1]-=min(0,out[:,1].min())
        if kind=='hair' and source=='long01':
            out[:,1]=np.where(out[:,1]<1.50,1.50+(out[:,1]-1.50)*.69,out[:,1])
            out[:,2]+=ramp((1.58-out[:,1])/.19)*.072
        if modify:
            # Never pull the cuffs when changing the length of a coat.
            sleeves=out[arm].copy() if kind=='top' and name in ('coat','varsity') else None
            modify(out,p)
            if sleeves is not None:out[arm]=sleeves
        if kind in ('top','dress'):
            # Project the two shoulder seams just above the skin. The source
            # garments were fitted before rotating the arms out of A-pose.
            surface=parts['body']['other' if v is female else 'points']
            active=(y>1.342)&(np.abs(x)>.048)
            dist,idx=cKDTree(surface).query(out[active],k=5)
            n=normal(surface,parts['body']['faces'])[idx]
            depth=np.sum((out[active,None]-surface[idx])*n,axis=2)
            correction=np.mean(n*np.clip(.006-depth,0,.026)[:,:,None],axis=1)
            out[active]+=correction*ramp((.049-dist[:,0])/.026)[:,None]
        if name in ('tousled','long','bob','side'):
            # Break up continuous glossy sheets along the fibre direction.
            z+=.00135*np.sin(354*x+13*y+38*z)

        return out
    u=rest(male,maleBind);v=rest(female,femaleBind)
    if kind in ('dress','skirt') or name=='coat':
        sleeves=w[:,[6,7,11,12]].sum(1)>.25
        # Preserve the same pleat directions below the knee. Interpolating
        # opposing folds here would pull the sundress through the calf.
        if name=='sun':
            hem=ramp((.77-v[:,1])/.22)[:,None]
            v[:,[0,2]]+=(u[:,[0,2]]-v[:,[0,2]])*hem
        # A fold may be inside the span of a leg even at rest. Project
        # the inside of each pleat onto the two thigh cross sections and
        # the bridge between them. Keep extra fullness outside the lining.
        for points in (u,v):
            x,y,z=points.T
            if name=='tier':y-=.092*ramp((.935-y)*6)
            drop=ramp((1.015-y)*7)*(~sleeves)
            calf=ramp((.69-y)*5)
            offset=-.015+.037*calf
            side=np.clip(.89*x,-.091,.091)
            width=.11-.004*calf
            depth=.131-.017*calf
            if name=='coat':
                width+=.043;depth+=.068
            radius=np.hypot((x-side)/width,(z-offset)/depth)
            # Keep the original depth ordering of stacked ruffles.
            scale=drop*np.maximum(0,1.04/np.maximum(radius,.05)-1)*.92
            x+=(x-side)*scale;z+=(z-offset)*scale
        # sew() assigns panel weights after shape and layer interpolation.
    if name=='shorts':
        for points in (u,v):
            x,y,z=points.T
            k=ramp((.876-y)*8)
            y-=.026*k
            x+=.19*k*(x-.087*np.sign(x))*ramp(abs(x)*18)
            z+=.15*k*(z+.021)
            # The relaxed A-stance can carry a cuff across the inseam.
            # Use its actual leg attachment to preserve separate openings.
            s=np.sign(w[:,8]-w[:,3])
            x+=s*np.maximum(0,.002-s*x)*ramp((.81-y)*20)
        strength=ramp((.855-u[:,1])*11)
        leg=np.where(w[:,8]>w[:,3],8,3)
        w*=1-strength[:,None]
        w[np.arange(len(w)),leg]+=strength
    elif kind=='bottom':
        # Ease the trouser front over the instep on toe-off.
        for points in (u,v):
            x,y,z=points.T
            z-=.013*ramp((.195-y)*16)*ramp((-z-.018)*24)
        toe=ramp((.162-u[:,1])*24)*ramp((-u[:,2]-.051)*32)
        foot=np.where(u[:,0]>0,10,5)
        w*=1-toe[:,None]
        w[np.arange(len(w)),foot]+=toe
    morph=[]
    if kind in ('skin','hair','eye','brow','beard','cap','spec'):
        head=ramp((u[:,1]-1.44)/.093)[:,None]
        morph.extend((rest(mesh,transform)-u)*head for mesh,transform in alternates)
        morph.extend((rest(male+t,maleBind)-u)*head for t in edits)
    if kind=='skin':slot=0
    elif surface is not None:slot=surface
    else:slot=texture(source,kind=kind)
    # Collect UV seams after smoothing, keeping normals continuous at seams.
    pairs,triangles=np.unique(np.stack((face.ravel(),tri[:,:,1].ravel()),axis=1),axis=0,return_inverse=True)
    ix=pairs[:,0]
    parts[name]=dict(name=name,source=source,kind=kind,slot=slot,points=u,other=v,w=w,morph=morph,
        triangles=triangles.reshape(-1,3),uv=uv[pairs[:,1]],index=ix,faces=face,mask=mask,used=used,raw=p)

def quant(v,scale,dtype):
    lim=np.iinfo(dtype)
    return np.rint(v*scale).clip(lim.min,lim.max).astype(dtype)
# The common fitting space above deliberately spreads the arms so cuffs
# and hip panels can be fitted independently. Return the joints to the
# proportions of each source body before baking normals or generating LODs.
# Preserve arm thickness, relax the clavicle down towards the deltoid and
# keep the neck, face and pelvis clear of the shoulder deformation.
def shoulder_anchor(mesh):
    shoulder=joint(mesh,'upperarm_l')
    spine=shoulder[1]-joint(mesh,'thigh_l')[1]
    return [.95*.45*shoulder[0]/spine,1.38]

shoulders=[shoulder_anchor(mesh) for mesh in (male,female)]
def relax(g,original,shape):
    if g['kind'] not in ('skin','top','dress','trim','skirt','bottom'):return original
    points=original.copy()
    x,y,z=points.T
    pivot,height=shoulders[shape]
    offset=.212-pivot
    arms=g['w'][:,[6,7,11,12]].sum(1)
    chest=ramp((y-1.063)/.285)*ramp((1.545-y)/.085)
    waist=ramp((y-.852)/.205)*ramp((1.32-y)/.196)
    # The displacement blends by attachment, without scaling the head or
    # pulling the hands apart when the elbow bends.
    lateral=ramp((abs(x)-.025)/.17)
    rib=offset*.83*chest*lateral+abs(x)*waist*(.034+.092*shape)
    sleeve=offset+(abs(x)-.212)*(.045+.055*shape)
    x-=np.sign(x)*(sleeve*arms+rib*(1-arms))
    y-=(1.398-height)*(arms+(1-arms)*lateral*chest)
    if g['kind']=='dress':
        y-=.003*ramp((y-1.39)*16)*lateral
    z*=1-.049*arms-.045*shape*chest
    return points

def encode():
    data=bytearray();table={}
    for name,p in parts.items():
        w=p['w'];ix=p['index'];faces=p['faces']
        verts=relax(p,p['points'],0)
        other=relax(p,p['other'],1)
        idx=np.argsort(-w,axis=1)[:,:4]
        blend=np.take_along_axis(w,idx,axis=1)
        blend/=blend.sum(1,keepdims=True)
        assert np.isfinite(verts).all() and np.isfinite(blend).all() and len(ix)<65536
        n=normal((other+verts)*.5,faces)
        # Each stream has its own scalar range and is aligned independently.
        def stream(a):
            if len(data)%2:data.append(0)
            at=len(data);data.extend(a.tobytes());return at
        fields={k:p[k] for k in ['kind','slot']}
        fields.update(N=len(verts),U=len(ix),F=len(faces),P=stream(quant(verts,16000,'<i2')),
            D=stream(quant(other-verts,16000,'<i2')),Nrm=stream(pack_normal(n)),
            W=stream(quant(blend,255,'u1')),B=stream(idx.astype('u1')),
            V=stream(quant(p['uv'],65535,'<u2')),I=stream(ix.astype('<u2')),
            T=stream(p['triangles'].astype('<u2')),M=[stream(quant(d,3000,'i1')) for d in p['morph']])
        if 'hide' in p:fields['H']=stream(np.packbits(p['hide'],bitorder='little'))
        table[name]=fields
    header=json.dumps(dict(meshes=table,shoulders=shoulders,tiles={k:v['slot'] for k,v in textures.items()}),separators=(',',':')).encode()
    if len(header)%2:header+=b' '
    out=struct.pack('<I',len(header))+header+data
    (root/'fitted.bin').write_bytes(out)
    (root/'textures.json').write_text(json.dumps(textures,indent=2))
    print(len(parts),'parts',len(textures),'maps',len(out),'unpacked bytes')

# Build catalogue
for i,k in enumerate(['young_caucasian_male','young_caucasian_female','old_caucasian_male','old_caucasian_female']):
    texture('skin'+str(i),next(n for n in archives[system].namelist() if n.startswith('skins/'+k+'/') and n.endswith('.png')),'skin',2)
for i,k in enumerate(['brown','green','deepblue','grey']):
    texture('iris'+str(i),'eyes/materials/'+k+'_eye.png','eye')
build('body','body','skin')
build('eye','high-poly','eye',surface=textures['iris0']['slot'])
build('brow','eyebrow001','brow')
build('lash','eyelashes01','brow')
build('crop','short04','hair')
build('long','long01','hair')
def side_part(out,p):
    out[:,1]+=.023*ramp((p[:,2]-1.26)*3)
build('side','short03','hair',modify=side_part)
build('jacket','male_casualsuit05','top',[0,1,2])
build('shirt','male_casualsuit03','top',[0])
build('tee','elvs_crude_t-shirt_male','top')
build('jeans','male_casualsuit03','bottom',[1])
build('trainer','shoes05','shoe',[0,1])
build('shift','toigo_shift_dress','dress')
# Hair cards and accessories. Only the flowing sections are displaced.
def bun(out,p):
    k=ramp((-.45-p[:,2])*4)*ramp((7.965-p[:,1])*3)
    t=(7.85-p[:,1])*1.9
    out[:,1]+=k*(1.714+.046*np.sin(t)+p[:,2]*.009-out[:,1])
    out[:,2]+=k*(.122-.031*np.cos(t)-out[:,2])
    out[:,0]*=1+k*.45
def plait(out,p):
    out[:,2]+=ramp((6.95-p[:,1])*.96)*.109
    out[:,1]+=ramp((6.45-p[:,1])*.25)*.052
def lift(out,p):
    out[:,1]+=.024*ramp((p[:,1]-7.56)/.65)
    out[:,0]*=.34
def curls(out,p):
    x,y,z=out.T
    k=ramp((y-1.602)*11)
    x*=1+k*.015
    y+=k*(.018+.009*np.sin(x*109+z*85))
    z+=k*(.007*np.cos(102*x-79*z))
def bob(out,p):
    out[:,2]+=ramp((6.95-p[:,1])*.92)*.035
def sweep(out,p):
    out[:,1]+=ramp((p[:,2]-1.15)*3)*.016
def pony(out,p):
    out[:,2]+=ramp((6.97-p[:,1])*.72)*.059
def pigtail(out,p):
    pony(out,p)
    k=ramp((8.12-p[:,1])*.94)
    out[:,0]=out[:,0]*.85+.082*k
    out[:,2]-=.032*k+.008
    out[:,1]+=.012*k

build('tousled','short02','hair',modify=sweep)
build('bun','ponytail01','hair',modify=bun)
def afro(out,p):
    k=ramp((p[:,1]-6.6)*1.08)
    out[:,0]*=1+.22*k
    out[:,1]+=.024*k
    out[:,2]*=1+.19*k
build('afro','afro01','hair',[0,1],modify=afro)
build('curly','afro01','hair',[0,1],modify=curls)
build('buzz','short04','hair',[0])
build('pony','ponytail01','hair',modify=pony)
build('braid','braid01','hair',modify=plait)
build('crest','short02','hair',modify=lift)
build('twin','ponytail01','hair',list(range(38)),modify=pigtail)
build('bob','bob01','hair',modify=bob)
def trim_beard(out,p):
    y=out[:,1]
    y+=ramp((1.527-y)/.085)*.047
build('beard','rehmanpolanski_beard_viking','beard',modify=trim_beard)
def trim_moustache(out,p):
    out[:,1]+=.004
    out[:,0]*=.82
build('moustache','rehmanpolanski_moustache_viking','beard',modify=trim_moustache)
def varsity(out,p):
    out[:,1]+=.053*ramp((1.08-out[:,1])*7)
def wind(out,p):
    out[:,2]*=1.085
def coat(out,p):
    k=ramp((1.17-out[:,1])*4)*ramp((2.58-abs(p[:,0]))*4)
    out[:,1]-=k*.207
    out[:,0]*=1+k*.145;out[:,2]*=1+k*.16
def padded(out,p):
    x,y,z=out.T
    k=ramp((1.49-y)*15)*ramp((y-.85)*14)
    sphere=1+k*(.13+.045*np.cos(y*74))
    x*=1+k*.048;z*=sphere
def jog(out,p):
    k=ramp((.65-out[:,1])*2)
    s=np.sign(out[:,0])*.091
    out[:,0]=s+(out[:,0]-s)*(1-k*.19)
    out[:,2]*=1-k*.17
    out[:,1]+=k*.046

build('pullover','male_casualsuit02','top',[1])
build('varsity','male_casualsuit05','top',[0,1,2],modify=varsity)
build('football','male_casualsuit04','top',[0])
build('quilt','male_casualsuit02','top',[1],modify=padded)
build('knit','toigo_fisherman_sweater','top')
build('polo','male_casualsuit06','top',[0])
build('tank','toigo_keyhole_tank_top','top')
build('wind','male_casualsuit02','top',[1],modify=wind)
build('coat','male_elegantsuit01','top',[1],modify=coat)
build('blazer','male_elegantsuit01','top',[1])
build('vest','toigo_camisole_top','top')
build('halter','toigo_turtleneck_halter_top','top')
build('wool','toigo_wool_pants','bottom')
build('shorts','female_casualsuit02','bottom',[0,1])
build('joggers','toigo_wool_pants','bottom',modify=jog)
build('cargo','cortu_cargo_pants','bottom')
build('pencil','female_elegantsuit01','skirt',[0])
build('legging','female_sportsuit01','bottom',[1])
build('maxi','toigo_long_full_skirt','skirt')
build('tier','toigo_tiered_mini_skirt','skirt')
build('sun','toigo_camisole_dress_with_full_skirt','dress')
build('knee','toigo_halter_dress_knee_length','dress')
build('midi','toigo_halter_dress_midi','dress')
build('garden','toigo_dress_with_tiered_skirt','dress')
build('boots','toigo_ankle_boots_male','shoe')
build('formal','shoes01','shoe',[0,1])
build('hightop','shoes02','shoe',[0,1])
build('flats','toigo_ballet_flats','shoe')

# Blender pieces are already tailored in the game's rest pose.
neutral=next(i for i in range(64) if i not in occupied)
textures['weave']=dict(slot=neutral,span=1,kind='weave',path=None)
for name,(coords,faces) in json.loads((root/'details.json').read_text()).items():
    u=np.array(coords);f=np.array(faces);v=u.copy()
    w=np.zeros((len(u),13))
    hood=name=='hood'
    w[:,1 if hood else 5 if name.endswith('L') else 10]=1
    hat=name in ('cap','peak')
    if hat:w[:]=0;w[:,2]=1
    if not hood and not hat:
        v[:,2]*=.868
        v[:,1]=.012+(v[:,1]-.012)*.92
    if hat:
        u[:,1]+=.019;v[:,1]+=.015
        if name=='cap':
            for a in (u,v):a[:,1]-=ramp((a[:,1]-1.726)*19)*.018
    parts[name]=dict(name=name,source='Blender',kind='cap' if hat else 'trim' if hood else 'strap',slot=neutral,
        points=u,other=v,w=w,morph=[],triangles=f,uv=u[:,[0,2]]*1.6+.5,index=np.arange(len(u)),faces=f,mask=set())
# Anchor small coils at the roots on the scalp. Head shapes and jaw
# changes move each root with its underlying fitted cap.
def ringlets(name,source,seed,radius):
    g=parts[source]
    random=np.random.default_rng(seed)
    scalp=g['points']
    indices=np.arange(len(scalp)//2)
    roots=scalp[indices]
    up=roots-[0,1.622,-.006]
    up/=np.linalg.norm(up,axis=1)[:,None]
    left=np.cross(up,[0,0,1])
    left/=np.linalg.norm(left,axis=1)[:,None]
    slope=np.cross(left,up)
    n=10
    s=np.linspace(0,1,n)[None,:,None]
    angle=random.uniform(0,6.28,(len(roots),1,1))+s*random.uniform(6.,10.,(len(roots),1,1))
    center=roots[:,None]+up[:,None]*(.009*np.sin(s*np.pi)-.003)
    r=radius*random.uniform(.65,1.3,(len(roots),1,1))
    direction=np.cos(angle)*left[:,None]+np.sin(angle)*slope[:,None]
    curve=center+direction*r
    positions=(curve[:,:,None,:]+direction[:,:,None,:]*np.array([-.0027,.0027])[None,None,:,None]).reshape(-1,3)
    idx=np.arange(len(positions)).reshape(-1,n,2)
    a=idx[:,:-1,0].ravel()
    f=(a[:,None,None]+np.array([[0,1,2],[1,3,2]])).reshape(-1,3)
    w=np.zeros((len(positions),13));w[:,2]=1
    repeat=np.repeat(indices,n*2)
    parts[name]=dict(name=name,kind='coil',source=source,slot=neutral,w=w,points=positions,
        other=positions+(g['other']-scalp)[repeat],morph=[d[repeat] for d in g['morph']],
        triangles=f,uv=random.uniform(.25,.75,(len(positions),2)),index=np.arange(len(positions)),faces=f,mask=set())
ringlets('locks','curly',42,.0114)
ringlets('coils','afro',21,.0079)

# A face may disappear only under the active garment. Full outfit deletion
# lists need trimming when the player pairs a shirt with a different bottom.
body=parts['body']
faces=body['faces']
original=body['used'][faces]
x,y,z=body['points'][faces].mean(1).T
bone=body['w'][faces].mean(1).argmax(1)
arm=np.isin(bone,[6,7,11,12])
for name,g in parts.items():
    kind=g['kind']
    hidden=np.isin(original,list(g['mask'])).sum(1)>=2
    if kind=='top':
        bare=name in ('tank','vest','halter')
        hidden&=(y>1.035)|arm
        if bare:
            hidden&=(y<1.2)&~arm
            hidden|=(y>1.015)&(y<1.137)&~arm
        hidden&=~arm|(y>.91)
        if not bare:hidden|=~arm&(y>1.015)&(y<1.38)
        if name in ('knit','pullover','quilt','wind','blazer','coat','jacket','varsity','shirt'):
            hidden|=arm&(y>.91)&(y<1.4)
        if name in ('tee','football','polo'):hidden|=arm&(y>1.318)&(y<1.418)
    elif kind=='bottom':
        low={'shorts':.761,'joggers':.198,'legging':.155,'cargo':.122}.get(name,.135)
        hidden=~arm&(y<1.054)&(y>low)
    elif kind in ('dress','skirt'):
        # A raised hem can expose the whole thigh, especially the rear
        # panel of the tiered skirt. Only remove the enclosed waist.
        hidden=~arm&(y<(1.175 if kind=='dress' else 1.032))&(y>.785)
    elif kind=='shoe':
        hidden=y<dict(flats=.037,boots=.123,formal=.065,trainer=.073,hightop=.078)[name]
        if name=='flats':hidden|=(y<.061)&(z<-.133)
    else:continue
    g['hide']=hidden
encode()
