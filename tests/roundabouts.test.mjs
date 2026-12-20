import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {Batch} from '../src/render/geometry.js';
import {blossom} from '../src/scenery/foliage.js';
import {S} from '../src/render/surfaces.js';
import {islandBoundary,islandCap,palmTree,flowerDrift,hedgeArc} from '../src/landmarks/roundabouts.js';

test('garden and island blossoms have shared rims, upward faces and bounded geometry',()=>{
  const b=new Batch();
  b.in(1,.2,-4,.56,()=>blossom(b,.3,.2,0,.15,0xeca42d,.83));
  check(b,'blossom');
  assert.equal(b.tex.length,11);
  assert.equal(b.index.length,30);
  for(let i=0;i<30;i+=3){
    const [a,c,d]=b.index.slice(i,i+3).map(k=>k*3);
    const y=(b.p[c+2]-b.p[a+2])*(b.p[d]-b.p[a])-(b.p[c]-b.p[a])*(b.p[d+2]-b.p[a+2]);
    assert.ok(y>0);
  }
});

const sites=setupLandmarks(w);
const site=(x,z)=>sites.find(s=>Math.abs(s.x-x)<.01&&Math.abs(s.z-z)<.01);

function check(batch,label){
  assert.ok(batch.index.length>0&&batch.index.length%3===0,label+' index');
  assert.ok(batch.index.every(i=>Number.isInteger(i)&&i>=0&&i<batch.tex.length),label+' indices');
  assert.equal(batch.tex.length*3,batch.p.length,label+' positions');
  assert.equal(batch.uv.length,batch.tex.length*2,label+' uv');
  for(const a of [batch.p,batch.n,batch.c,batch.uv])assert.ok(a.every(Number.isFinite),label+' finite');
}

test('Largo de Infías boundary stops at the sett ring instead of swallowing the carriageway',()=>{
  const cx=614.5,cz=-860;
  const boundary=islandBoundary(w,cx,cz,{maxR:40,rays:72,minR:1.8,step:.3,smooth:4});
  const avg=boundary.radii.reduce((s,r)=>s+r,0)/boundary.rays;
  assert.ok(avg>22&&avg<28,'average island radius '+avg);
  assert.ok(Math.min(...boundary.radii)>20,'no ray runs into the roundabout road');
  const settHits=boundary.hits.filter(k=>k===1).length;
  assert.ok(settHits>12,'setts carriageway recognised as island edge');
  // The cap must lie above any old diagonal footpath inside the island.
  const cap=islandCap(new Batch(),w,cx,cz,{maxR:40,minR:1.8,dome:.34});
  assert.ok(cap.y(cx,cz)>w.height(cx,cz)+.09,'cap clears the buried path');
});

test('paved traffic islands are capped with grass above the old pavement',()=>{
  for(const [cx,cz] of [[2169.8,878.7],[2147.5,569.8],[2202.7,1097]]){
    const boundary=islandBoundary(w,cx,cz,{maxR:46,rays:72,minR:1.5,step:.3,smooth:0});
    const avg=boundary.radii.reduce((s,r)=>s+r,0)/boundary.rays;
    assert.ok(avg>9,'paved island radius '+avg+' at '+cx+','+cz);
    const cap=islandCap(new Batch(),w,cx,cz,{maxR:46,minR:1.5,smooth:0,inset:0});
    assert.ok(cap.lift>.19,'lift '+cap.lift+' clears the old pavement');
    assert.ok(cap.y(cx,cz)>w.floor(cx,cz,null)+.02,'grass sits above old paving');
  }
});

test('palm fronds are attached to the crown and never rest on the lawn',()=>{
  const cx=1821,cz=187.1,height=8.2;
  const b=new Batch();const start=b.tex.length;
  palmTree(b,w,cx,cz,height,401,.36,-.12);
  check(b,'palm');
  const base=w.floor(cx,cz,null)+.02;
  const low=[],high=[];
  for(let i=0;i<b.p.length;i+=3){
    const x=b.p[i],y=b.p[i+1],z=b.p[i+2];
    if(y>base+height-1.6)high.push([x,z]);
    if(y<base+1.2&&y>base-.4)low.push(Math.hypot(x-cx,z-cz));
  }
  assert.ok(high.length>60,'crown geometry exists');
  const xs=high.map(p=>p[0]),zs=high.map(p=>p[1]);
  assert.ok(Math.max(...xs)-Math.min(...xs)>2.4,'fronds spread around the crown');
  assert.ok(Math.max(...zs)-Math.min(...zs)>2.4,'fronds spread around the crown');
  assert.ok(Math.max(...low)<.9,'no fronds on the ground');
  assert.ok(b.tex.slice(start).some(t=>t===S.leaves),'fronds use the leaf surface');
});

test('every authored roundabout island builds a bounded finite mesh',()=>{
  const targets=[
    [-716.9,1174],[-1038.9,1703.2],[-690.2,611.8],[-676.2,3],
    [614.5,-860],[612.3,884.9],[1821,187.1],[2288.4,-720],
    [2147.5,569.8],[2169.8,878.7],[2202.7,1097],[2297,331.9],
    [2117.5,-333.7],[30.6,-558.2],[3423.3,-1427.6],
    [1974.7,1135.3],[2155.4,-1632.5],[565.8,2713],[825.4,2782.8],
    [-722.5,-622.8],[723.5,2697.6],[-1708.8,-460.5],[-1402.7,-834.1],
    [4702.2,-2611.1],[2479.5,-347.6],[6044.4,7060.3],[-1218.4,-1725.7],
    [152.6,-2453.9],[4130.1,-5170.2],[-6121.7,-4719.9],[933,863.8],
    [1574.2,1092],
  ];
  for(const [x,z] of targets){
    const s=site(x,z);
    assert.ok(s,'site registered at '+x+','+z);
    const b=new Batch();
    s.fn(b,w);
    check(b,x+','+z);
    assert.ok(b.index.length/3>1200,'detail at '+x+','+z);
    assert.ok(b.index.length/3<45000,'bounded geometry at '+x+','+z);
    assert.ok(!b.props||b.props.length===0,'island geometry adds no street props');
  }
});

test('flower drifts and hedges stay inside the island boundary',()=>{
  const cx=-676.2,cz=3;
  const cap=islandCap(new Batch(),w,cx,cz,{maxR:22,minR:1.2,dome:.3});
  const b=new Batch();
  flowerDrift(b,cap,w,cx,cz,{seed:301,count:60,a0:2.5,a1:4.9,r0:.6,r1:.84,size:.2,mat:true});
  hedgeArc(b,cap,w,cx,cz,{seed:302,r0:.9,step:.5,size:.3,height:.3});
  check(b,'planting');
  for(let i=0;i<b.p.length;i+=3){
    const d=Math.hypot(b.p[i]-cx,b.p[i+2]-cz);
    assert.ok(d<cap.radiusAtAngle(Math.atan2(b.p[i+2]-cz,b.p[i]-cx))+1.4,'planting inside kerb');
  }
});
