"""Reduce CMU's MotionBuilder BVHs to periodic, in-place joint tracks."""
from pathlib import Path
import numpy as np
import json

root = Path('.cache/realism')

def positions(clip):
    header,motion = (root/(clip+'.bvh')).read_text().split('MOTION')
    samples = np.loadtxt(motion.split("Frame Time:")[1].splitlines()[1:])[1:]
    names,parents,offsets=[],[],[]
    path = []
    for line in header.splitlines():
        bits=line.split()
        if not bits: continue
        if bits[0] in ('JOINT','ROOT','End'):
            name = bits[1]
        elif bits[0]=='{':
            path.append(name)
        elif bits[0]=='}':
            path.pop()
        elif bits[0]=='OFFSET' and path[-1]!='Site':
            names.append(path[-1])
            parents.append(path[-2] if len(path)>1 else None)
            offsets.append(np.array(list(map(float,bits[1:]))))
        elif bits[0]=='CHANNELS':
            assert bits[-3:]==['Zrotation','Yrotation','Xrotation']
    p,axes = {},{}
    for i,(name,parent,offset) in enumerate(zip(names,parents,offsets)):
        p[name]=samples[:,:3] if parent is None else p[parent]+axes[parent]@offset
        angles = np.radians(samples[:,3+i*3:6+i*3]).T
        z,y,x=np.cos(angles)
        a,b,c=np.sin(angles)
        local=np.array([[z*y,z*b*c-a*x,z*b*x+a*c],[a*y,a*b*c+z*x,a*b*x-z*c],[-b,y*c,y*x]]).transpose(2,0,1)
        axes[name]=axes[parent]@local if parent else local
    return p

def extract(clip):
    p=positions(clip)
    right=p['LeftUpLeg']-p['RightUpLeg']
    right[:,1]=0
    right/=np.linalg.norm(right,axis=1)[:,None]
    front=np.cross(right,np.array([0,1,0]))
    def dot(v,w):return np.sum(v*w,axis=1)
    def angle(v):return np.arctan2(dot(v,front),-v[:,1])
    def swing(v):return np.arctan2(dot(v,right),-v[:,1])
    L,R='Left','Right'
    spine=p['Neck']-p['Hips']
    shoulders=p['LeftArm']-p['RightArm']
    tracks=[np.arctan2(dot(shoulders,front),dot(shoulders,right)),
            -angle(-spine),-swing(-spine),p['Hips'][:,1]*.055]
    for side in [L,R]:
        upper=p[side+'ForeArm']-p[side+'Arm']
        lower=p[side+'Hand']-p[side+'ForeArm']
        stride=p[side+'Foot']-p[side+'UpLeg']
        tracks.extend([angle(upper),swing(upper),angle(lower)-angle(upper),angle(stride),stride[:,1]*.055])
    return np.array(tracks).T

if __name__ == '__main__':
    output = {}
    for key,clip,start,end in [('walk','02_01',134,265),('run','02_03',49,138),('idle','14_01',8,108)]:
        track=extract(clip)[start:end]
        if key=='idle':
            # Use just the standing weight shift and shoulder motion, removing
            # the held prop pose. Mirror the time domain for a seamless loop.
            track=track-track.mean(axis=0)
            track=np.concatenate((track,track[::-1]))
        track[:,3]-=track[:,3].mean()
        sample=np.array([track[i:i+4].mean(axis=0) for i in np.linspace(0,len(track)-4,32,dtype=int)])
        output[key]=sample.round(4).tolist()
    Path('src/game/motion.json').write_text(json.dumps(output,separators=(',',':'))+'\n',encoding='utf8')

