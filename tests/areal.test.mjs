import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import * as T from 'three';
import {hasPropGround} from '../src/world/objects.js';
import {world as w} from './world.mjs';
import {S} from '../src/render/surfaces.js';
import {crossingTile} from '../src/scenery/crossings.js';
import {
  AREAL_EAST,AREAL_WEST,arealRoad,arealDepth,arealUpper,arealAxisZ,
  arealBankWidth,arealInOpenCut,AREAL_BANK,arealTrees
} from '../src/world/sites/areal.js';

const byOsm=id=>w.infra.byOsm.get(id);

test('Avenida Padre Júlio Fragata is one continuous Areal cutting with two covered bores',()=>{
  for(const id of [AREAL_EAST,AREAL_WEST]){
    const route=byOsm(id);
    assert.ok(route,'missing Areal passage '+id);
    assert.ok(route.length>650,'the passage must span the full cutting');
    const open=route.segments.filter(s=>s.open);
    const covered=route.segments.filter(s=>s.bore);
    assert.ok(open.length>160,'open cutting segments missing');
    assert.ok(covered.length>=8&&covered.length<=14,'only the Largo do Areal deck covers the road');
    assert.ok(open.some(s=>s.x<800)&&open.some(s=>s.x>1200),'cutting stays open on both approaches');
    for(const s of route.segments){
      const x=(s.a.x+s.b.x)*.5;
      const grade=(s.a.h+s.b.h)*.5;
      assert.ok(Math.abs(grade-(arealRoad(x)+.04))<.22,`grade at x=${x}`);
      assert.ok(Math.abs(s.x-x)<.25&&Math.abs(s.z-arealAxisZ(x))<7,'carriageway follows its mapped alignment');
    }
    for(const p of [route.points[0],route.points.at(-1)])
      assert.ok(Math.abs(p.h-w.height(p.x,p.z))<.55,'the cutting meets the surface junctions');
  }
  for(const x of [720,800,900,1000,1060,1160,1240]){
    assert.ok(arealDepth(x)>.4,`expected an open cut depth at ${x}`);
    assert.ok(arealUpper(x)-arealRoad(x)>2.5,`cutting walls/banks rise above the road at ${x}`);
    assert.ok(w.height(x,arealAxisZ(x))-w.floor(x,arealAxisZ(x),byOsm(AREAL_EAST).id)>2.5,
      'the terrain plane sits at the upper street level beside the road at '+x);
  }
  assert.ok(arealBankWidth(900,1)>AREAL_BANK-.1,'south bank west of the bridge');
  assert.ok(arealBankWidth(1200,1)<.1&&arealBankWidth(1200,-1)>AREAL_BANK-.1,
    'walls and banks switch sides east of the bridge');
});

test('the open cutting is not covered by surface paving or the distant backdrop',()=>{
  for(const id of [AREAL_EAST,AREAL_WEST]){
    const route=byOsm(id);
    for(const s of route.segments.filter(s=>s.open)){
      for(const f of [.15,.5,.85]){
        const x=s.a.x+(s.b.x-s.a.x)*f,z=s.a.z+(s.b.z-s.a.z)*f;
        assert.ok(w.infra.openCut(x,z)||s.x<640,'open cut mask covers '+x+','+z);
        assert.equal(w.paving.typeAt(x,z),-1,'surface paving floats over the cutting at '+x+','+z);
      }
    }
  }
  // The bridge deck over the tunnel retains its paving.
  assert.ok(w.paving.typeAt(1020,-1340)>=0,'Largo do Areal deck paving was cut away');
  const heights=new Map();
  w.infra.lowerBackdrop({getY:i=>heights.get(i)??Infinity,setY:(i,h)=>heights.set(i,h)},768,24);
  for(const id of [AREAL_EAST,AREAL_WEST]){
    for(const s of byOsm(id).segments.filter(s=>s.open)){
      const ix=Math.round(s.x/24),iz=Math.round(s.z/24);
      const top=heights.get((iz+384)*769+ix+384);
      assert.ok(top<Math.min(s.a.h,s.b.h),'distant backdrop still rises through the open cut');
    }
  }
});

test('Areal corridor pieces belong to their passage for traffic and routes',()=>{
  const east=byOsm(AREAL_EAST),west=byOsm(AREAL_WEST);
  let bound=0;
  for(const r of w.roads){
    if(r.passage!==east.id&&r.passage!==west.id)continue;
    if(r.underground)bound++;
  }
  assert.ok(bound>=10,'mapped mainline pieces not attached to the Areal passages');
  let ramps=0;
  for(const node of w.nodesList)for(const e of node.edges)
    if(e.ramps?.some(id=>id===east.id||id===west.id))ramps++;
  assert.ok(ramps>=6,'partial boundary road edges lack passage ramps');
});

test('Areal cutting geometry paints both banks, railings, portals and direction signs',()=>{
  const surfaces=(tx,tz)=>{
    const group=new T.Group();
    crossingTile(w,{main:new T.MeshStandardMaterial()},group,tx,tz,0);
    const mesh=group.children[0];
    assert.ok(mesh,'crossing mesh missing at '+tx+','+tz);
    const surf=mesh.geometry.attributes.surface,counts=new Map();
    for(let i=0;i<surf.count;i++){
      const k=surf.getX(i);
      counts.set(k,(counts.get(k)||0)+1);
    }
    return counts;
  };
  const count=(c,k)=>c.get(k)||0;
  // West approach tiles contain long concrete walls, steel railings, grass
  // bank, median barrier and asphalt carriageway.
  for(const [tx,tz] of [[9,-14],[8,-14]]){
    const c=surfaces(tx,tz);
    assert.ok(count(c,S.grass)>80,'grass bank missing in tile '+tx+','+tz);
    assert.ok(count(c,S.asphalt)>150,'cutting carriageways missing in tile '+tx+','+tz);
    assert.ok(count(c,S.boardConcrete)>100,'concrete walls missing in tile '+tx+','+tz);
  }
  // Portal tile: fascia and signs. words() font 0 occupies layers 60..,
  // while the plain sign panels use S.plain.
  const portal=surfaces(10,-14);
  assert.ok(count(portal,S.asphalt)>100,'tunnel carriageway missing');
  assert.ok(count(portal,S.lamp)>2,'tunnel ceiling lights missing');
  assert.ok(count(portal,S.words)+count(portal,60)+count(portal,61)+count(portal,62)>40,'direction sign lettering missing');
  assert.ok(count(portal,S.plain)>1000,'portal fascia and signs missing');
  // Roof/portal cover exists only around the deck; open approaches stay sky-lit.
  assert.equal(byOsm(AREAL_EAST).segments.filter(s=>s.bore&&s.a.x<950).length,0);
});

test('the open-cut mask excludes floating scenery on the banks while preserving the crest',()=>{
  for(const [x,z] of [[899.2,-1306.3],[922.6,-1310.7],[944.9,-1315.7],[970.8,-1316.7]]){
    assert.ok(arealInOpenCut(x,z));
    assert.ok(!hasPropGround(w,x,z),'upper-level prop on a sloped bank at '+x);
  }
  for(const [,x,z] of arealTrees)assert.ok(hasPropGround(w,x,z),'missing crest at '+x);
});
