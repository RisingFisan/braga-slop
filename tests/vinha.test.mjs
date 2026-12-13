import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,place,obstruction} from './world.mjs';
import {HOME} from '../src/game/drive.js';
import {findParking} from '../src/vehicles/placement.js';
import {frame,pointInRing} from '../src/core/math.js';
import {Batch} from '../src/render/geometry.js';
import {setupVinha} from '../src/landmarks/vinha.js';
import {radicalGround,radicalDeck} from '../src/world/sites/radical.js';
import {storefronts} from '../src/scenery/retail.js';

const sites=[];
setupVinha(w,sites);
storefronts(w);
const geometry=new Map();
for(const s of sites){
  const b=new Batch();s.fn(b,w);geometry.set(s.fn.name,b);
}

test('Campo da Vinha preserves the three courtyards, memorial and occupied shop entrances',()=>{
  const h=w.byId.get(13337531),m=w.byId.get(1433250967);
  assert.equal(h.rings.length,4);
  assert.ok(h.special&&h.height>12);
  assert.ok(m.special&&!m.roof&&m.height>2&&m.height<3);
  assert.ok(!w.blocked(-165.8,-287.91,.56));
  assert.ok(!w.blocked(-207.4,-319.64,.33));
  const shops=w.stores.query(-164,-270,58);
  for(const [name,id] of [['Nova',185016805],['Camada',185016783]]){
    const p=shops.find(p=>p.s.name===name&&p.h?.id===id);
    assert.ok(p&&!p.h.special&&p.h.fronts.has(p.s.edge),name);
    assert.ok(!w.blocked(p.s.x,p.s.z,.33),name);
  }
  for(const b of geometry.values()){
    assert.ok(b.index.length>100&&b.p.every(Number.isFinite));
    assert.ok(b.n.every(Number.isFinite)&&b.uv.every(Number.isFinite));
    assert.equal(b.tex.length*3,b.p.length);
  }
  for(const name of ['square','easternSquare']){
    const b=geometry.get(name);
    assert.ok(b.jets?.length);
    for(const [[x,y,z]] of b.jets){
      const water=w.hydro.at(x,z);
      assert.ok(water&&y>water.y&&y-water.y<.2,'Fountain anchored to the water surface');
    }
  }
  const registered=sites.length,blocks=w.colliders.query(-300,520,50).length;
  setupVinha(w,sites);setupVinha(w,[]);
  assert.equal(sites.length,registered);
  assert.equal(w.colliders.query(-300,520,50).length,blocks);
});

test('the stepped granite seats at Campo da Vinha register as stone props',()=>{
  let step=false,low=false;
  for(const b of geometry.values())for(const p of b.props||[]){
    if(p.kind==='stoneStepSeat')step=true;
    if(p.kind==='stoneLowSeat')low=true;
  }
  assert.ok(step,'no stoneStepSeat prop was recorded');
  assert.ok(low,'no stoneLowSeat prop was recorded');
});

// Independent vertical ray through the triangles in the submitted batch.
// An analytical deck alone would not reveal a hole or bridge over the bowl.
function gapAt(x,z){
  const y=w.floor(x,z,null),b=geometry.get('radicalPark');
  let error=Infinity;
  for(let i=0;i<b.index.length;i+=3){
    const k=b.index[i]*3,j=b.index[i+1]*3,l=b.index[i+2]*3,p=b.p;
    const dx=p[j]-p[k],dz=p[j+2]-p[k+2],ex=p[l]-p[k],ez=p[l+2]-p[k+2];
    const det=dx*ez-ex*dz;
    if(Math.abs(det)<1e-8)continue;
    const px=x-p[k],pz=z-p[k+2];
    const a=(px*ez-pz*ex)/det,c=(dx*pz-dz*px)/det;
    if(a< -1e-6||c< -1e-6||a+c>1.000001)continue;
    const height=p[k+1]*(1-a-c)+p[j+1]*a+p[l+1]*c;
    error=Math.min(error,Math.abs(height-y));
  }
  return error;
}
const local=frame(-326.5,518.5,Math.atan2(-21.9,38.3));
test('Cividade has a recessed, continuously supported bowl, physically raised banks and clear approaches',()=>{
  const pad=w.areas.query(-305,526,1).find(p=>p.kind===7);
  assert.ok(pad);
  const c=[12.388,17.394],p=local(...c),y=w.floor(...p,null);
  assert.ok(y-w.height(...p)>1);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    let last=y;
    for(const r of [.02,.67,1.725,2.1,2.831,3.717,4.234,4.386,5.304]){
      const [x,z]=local(c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r);
      assert.ok(pointInRing(x,z,pad.rings[0])&&!w.blocked(x,z,.4));
      const here=w.floor(x,z,null);
      if(r<=4.234)assert.ok(here>=last-.028);
      if(r===4.386)assert.ok(here-y>1.16&&here-y<1.328);
      assert.ok(gapAt(x,z)<.06,'The contact mesh must match the actual bowl at '+x+', '+z);
      last=here;
    }
  }
  for(const [u,v] of [[2.24,4.43],[16.4,2.14],[30.138,2.829],[27.776,12.443],[36.21,2.136]]){
    const [x,z]=local(u,v);
    assert.ok(w.floor(x,z,null)>w.height(x,z)+.46);
    assert.ok(gapAt(x,z)<.072,'Missing ramp at '+x+', '+z);
  }
  for(const [u,v] of [[30,-1.43],[2,-.54],[-12,38.1],[12,42.47]]){
    const [x,z]=local(u,v);
    assert.equal(radicalGround(x,z,245),245);
    assert.equal(radicalDeck(x,z,245),245);
  }
});
test('both destinations remain reachable on foot and by car after registering the park walls',()=>{
  for(const here of [place('vinha')||{x:-177.4,z:-282},place('cividade')||{x:-305.2,z:509.6}]){
    const path=router.route(HOME,here,false);
    assert.ok(path.length>4);
    assert.equal(obstruction(path,false,.142),null);
    const arrival=path.at(-1);
    assert.ok(Math.hypot(arrival.x-here.x,arrival.z-here.z)<.25);
    const road=router.route(findParking(w,place('se')),findParking(w,here),true);
    assert.ok(road.length>3);
    assert.equal(obstruction(road,true,.142),null);
  }
});
