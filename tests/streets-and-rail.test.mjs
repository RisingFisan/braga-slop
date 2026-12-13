import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {Batch} from '../src/render/geometry.js';
import {house} from '../src/scenery/houses.js';
import {railLines} from '../src/world/sites/rail.js';
import {dSegment2,mix} from '../src/core/math.js';

setupLandmarks(w);
storefronts(w);
for(const [name,fronts,lanes] of [
  ['Rua Cidade do Porto',[163831952,1257535466,588762218,588762221,158910704],61],
  ['Rua Irmãos Sousa',[179320994,179321098,179321099,179321129,179321130,179321421,179456596],5]
]){
  const roads=w.roads.filter(r=>r.name===name);
  test(name+' retains its lane layout, usable centrelines and bespoke buildings at every detail level',()=>{
    assert.ok(roads.filter(r=>r.laneMarkings).length>=lanes);
    for(const r of roads){
      const p=r.p;
      for(let i=2;i<p.length;i+=2){
        const n=Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/.3);
        for(let j=0;j<=n;j++){
          const x=mix(p[i-2],p[i],j/n),z=mix(p[i-1],p[i+1],j/n);
          assert.ok(!w.blocked(x,z,.85),name+' blocked on '+r.index+' at '+x+', '+z);
        }
      }
    }
    const modelled=w.allBuildings.filter(h=>h.block&&roads.some(r=>{
      for(let i=2;i<r.p.length;i+=2){
        if(dSegment2(h.x,h.z,r.p[i-2],r.p[i-1],r.p[i],r.p[i+1])<47**2)return true;
      }
    }));
    assert.ok(modelled.length>=(lanes>6?120:12),modelled.length+' near '+name);
    for(const id of fronts){
      const h=w.byId.get(id);
      assert.ok(h.block&&h.exteriorModel&&!h.special);
      for(let level=0;level<4;level++){
        const b=new Batch();
        h.exteriorModel(b,w,h,level,false,false,house);
        assert.ok(b.index.length>0&&b.index.length%3===0,id+' detail '+level);
        assert.ok(b.index.every(v=>Number.isInteger(v)&&v>=0&&v<b.tex.length));
        assert.equal(b.p.length,b.tex.length*3);
        assert.equal(b.uv.length,b.tex.length*2);
        for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite));
      }
    }
  });
}

test('the 24 mapped covered ways retain level pavements and open ground-floor passages',()=>{
  const ids=new Set([468956666,1364378514,1364378516,1462712819,1464067685,1464067704,
    1469621058,1473971765,1176388892,1462454983,1206156982,1301308825,1301308832,1301308837,
    1301308840,1301308850,1301308857,1301308860,1301308882,1301308917,
    1189418013,1303521398,1302509213,1302509215]);
  for(const r of w.roads){
    if(!ids.delete(r.meta?.[0]))continue;
    assert.ok(r.underDeck&&!r.underground,r.index);
    for(let i=2;i<r.p.length;i+=2){
      const n=Math.ceil(Math.hypot(r.p[i]-r.p[i-2],r.p[i+1]-r.p[i-1])/.19);
      for(let j=0;j<=n;j++){
        const x=mix(r.p[i-2],r.p[i],j/n),z=mix(r.p[i-1],r.p[i+1],j/n);
        assert.equal(w.blocked(x,z,.308),false,r.index+' at '+x+', '+z);
        assert.ok(!w.infra.openCut(x,z),r.index);
      }
    }
  }
  assert.equal(ids.size,0);
});

test('both Ferreiros tracks have continuous grades and headroom under the road bridges',()=>{
  const lines=railLines(w);
  assert.equal(lines.length,2);
  for(const line of lines){
    assert.ok(line.braga-line.ferreiros>2000);
    const start=line.at(line.ferreiros),end=line.at(line.braga);
    assert.ok(start.z>2000&&end.z<500);
    let crossings=0;
    for(let i=1;i<line.points.length;i++){
      const a=line.points[i-1],p=line.points[i];
      assert.ok(Math.abs(a.h-p.h)/(p.s-a.s)<.044);
      const high=w.infra.ceiling(p.x,p.z,null,p.h);
      if(!Number.isFinite(high))continue;
      crossings++;
      assert.ok(high-p.h>4.25,'clearance '+(high-p.h)+' at '+p.s);
    }
    assert.ok(crossings>10);
  }
});

test('Rua Francisco Mendes and surrounding Lamaçães blocks build cleanly across all detail levels without infill overlaps',()=>{
  const ids=[178539763,179321419,179321422,179321428,179321536,179321425,
    178313003,178313016,155131342,1585093945,178539410,178539411,178539412,178539765];
  for(const id of ids){
    const h=w.byId.get(id);
    assert.ok(h&&h.block&&h.exteriorModel&&!h.special,'missing block '+id);
    for(let level=0;level<4;level++){
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false,house);
      assert.ok(b.index.length>0&&b.index.length%3===0,id+' detail '+level);
      assert.ok(b.index.every(v=>Number.isInteger(v)&&v>=0&&v<b.tex.length));
      for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite));
    }
  }
  for(const name of ['Rua Francisco Mendes','Rua Doutor Egídio Guimarães','Rua Luís Manuel da Silva','Rua Engenheiro Villalobos','Praceta Sebastião Alba']){
    const roads=w.roads.filter(r=>r.name===name);
    assert.ok(roads.length>0,name);
    for(const r of roads){
      const p=r.p;
      for(let i=2;i<p.length;i+=2){
        const n=Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/.4);
        for(let j=0;j<=n;j++){
          const x=mix(p[i-2],p[i],j/n),z=mix(p[i-1],p[i+1],j/n);
          assert.ok(!w.blocked(x,z,.8),name+' blocked on '+r.index+' at '+x+', '+z);
        }
      }
    }
  }
  // Ensure overlapping infill slivers along Rua Francisco Mendes & neighbours stay suppressed.
  for(const [x,z] of [[1914.80,653.30],[1961.40,753.25],[2002.50,589.25],[2062.50,658.05],[2067.70,613.25],[2118.40,635.95]]){
    const h=w.allBuildings.find(q=>!q.id&&Math.abs(q.x-x)<.1&&Math.abs(q.z-z)<.1);
    assert.ok(h&&h.special&&h.height===0,'unsuppressed sliver at '+x+','+z);
  }
});

