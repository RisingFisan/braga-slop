import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import * as T from 'three';
import {world as w} from './world.mjs';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {crossingTile,viaWallPose} from '../src/scenery/crossings.js';
import {registerRiver} from '../src/landmarks/riverside.js';
import {PRADO,deckY,pradoLocal} from '../src/world/sites/prado.js';

const mats={main:new T.MeshStandardMaterial()};
function crossing(tx,tz,lod=0){
  const group=new T.Group();
  crossingTile(w,mats,group,tx,tz,lod);
  const mesh=group.children[0];
  assert.ok(mesh,'expected crossing mesh at '+tx+','+tz);
  return mesh.geometry;
}
function surfaceCounts(geometry){
  const surf=geometry.attributes.surface,counts=new Map();
  for(let i=0;i<surf.count;i++){
    const k=surf.getX(i);
    counts.set(k,(counts.get(k)||0)+1);
  }
  return counts;
}
const LABEL_SURFACES=[S.labels,S.labels2,S.labels3,S.labels4,S.labels5,S.labels6,S.words,S.words2,S.words3,S.words4,
  S.words5,S.words6,S.words7,S.words8];
const count=(counts,k)=>counts.get(k)||0;

test('Via da Liberdade uses glazed-brick feeders with wall fascia lettering and a floodlit concrete main cut',()=>{
  // Both city feeders (Avenida Central and Conde de Agrolongo) carry the
  // real long charcoal wall sign instead of an invented overhead gantry.
  for(const [osm,tx,tz] of [[132951671,1,-2],[170673608,-1,-4]]){
    const route=w.infra.byOsm.get(osm);
    assert.ok(route.via&&route.branch,'feeder '+osm);
    const pose=viaWallPose(route);
    assert.ok(pose.len>10&&Number.isFinite(pose.rot),'wall fascia pose for '+osm);
    const g=crossing(tx,tz),counts=surfaceCounts(g);
    assert.ok(count(counts,S.tunnel)>=250,'glazed-brick feeder walls on '+osm);
    assert.ok(count(counts,S.boardConcrete)>=100,'concrete coping and portal frame on '+osm);
    // Font 3 (regular sans-serif) is atlas layer 69; only the wall lettering
    // uses it on these feeder tiles.
    assert.ok(count(counts,69)>=24,'wall lettering mesh missing on '+osm);
    for(const k of LABEL_SURFACES)assert.equal(count(counts,k),0,'overhead label layer '+k+' remains on feeder '+osm);
  }
  // The main bore exits through board-formed concrete cuts with wall-mounted
  // floodlights, not masonry blocks or an overhead name board.
  for(const [tx,tz] of [[-4,-5],[-4,-4]]){
    const counts=surfaceCounts(crossing(tx,tz));
    assert.ok(count(counts,S.boardConcrete)>=100,'concrete cut walls at '+tx+','+tz);
    assert.ok(count(counts,S.lamp)>=200,'floodlights / tunnel lamps at '+tx+','+tz);
    for(const k of LABEL_SURFACES)assert.equal(count(counts,k),0,'Via main portal should have no overhead sign board at '+tx+','+tz);
    assert.equal(count(counts,S.underpass),0,'Via main cut is concrete, not Caires/Santos tile');
  }
});

test('Caires shared bore is tiled with mosaic art and carries its lane-control fascia',()=>{
  const counts=surfaceCounts(crossing(-8,6));
  assert.ok(count(counts,S.underpass)>=120,'Caires tiled walls missing');
  assert.ok(count(counts,S.boardConcrete)>=250,'Caires concrete portal and ceiling missing');
  // The two 50 roundels are drawn with font 0 (first atlas page, layer 60).
  assert.ok(count(counts,60)>=16,'Caires 50 km/h roundel lettering missing');
  // Caires no longer uses stone-block masonry for its walls or frame.
  assert.ok(count(counts,S.stone)<40,'Caires walls still use stone blocks: '+count(counts,S.stone));
});

test('generic road underpasses use board-formed concrete rather than stone-block masonry',()=>{
  // João XXI, Liberdade underpass, Frei Bartolomeu, João Paulo II, Circular Norte.
  for(const [name,tx,tz] of [
    ['João XXI',8,1],['Liberdade underpass',4,4],['Frei Bartolomeu',16,-3],
    ['João Paulo II',23,-8],['Circular Norte',-9,0]
  ]){
    const g=crossing(tx,tz),counts=surfaceCounts(g);
    assert.ok(count(counts,S.boardConcrete)>=300,name+' lacks concrete walls/portal lining');
    assert.ok(count(counts,S.stone)<=32,name+' still has masonry wall faces: '+count(counts,S.stone));
    assert.equal(count(counts,S.underpass),0,name+' should not use mosaic tile');
  }
  assert.ok(S.boardConcrete!==S.limestone&&S.boardConcrete!==S.underpass&&S.boardConcrete<100);
});

test('Ponte do Prado has a cobbled deck, green iron railings and the heraldic varandim gap',()=>{
  const sites=[];
  registerRiver(w,(x,z,r,fn)=>sites.push({x,z,r,fn}));
  assert.equal(sites[0].x,PRADO.x);
  assert.equal(sites[0].z,PRADO.z);
  const b=new Batch();
  sites[0].fn(b,w);
  assert.ok(!b.tex.includes(S.asphalt),'the historic deck must not use an asphalt carriageway');
  assert.ok(b.tex.filter(t=>t===S.graniteFloor).length>=300,'cobbled deck expected');
  assert.ok(b.tex.filter(t=>t===S.slabs).length>=600,'stone footways expected');

  const railCols=[new T.Color(0x1d463e),new T.Color(0x2a564c)];
  const u0=12.05;
  const gy=deckY(w,u0);
  let rail=0,gap=0,outboardLeft=0,outboardRight=0,varandim=0;
  const near=(v,c)=>Math.abs(v-c)<.0025;
  for(let i=0;i<b.p.length;i+=3){
    const x=b.p[i],y=b.p[i+1],z=b.p[i+2];
    const r=b.c[i],g=b.c[i+1],bl=b.c[i+2];
    const l=pradoLocal(x,z);
    const isRail=railCols.some(c=>near(r,c.r)&&near(g,c.g)&&near(bl,c.b));
    if(isRail&&l.v<-4.35&&l.v>-4.75){
      rail++;
      if(Math.abs(l.u-u0)<1.7)gap++;
      if(l.u<u0-2.7)outboardLeft++;
      if(l.u>u0+2.7)outboardRight++;
    }
    // Anything projecting beyond the outer railing line and rising above deck
    // level at the central pier is the stone varandim, not an arch or cutwater.
    if(Math.abs(l.u-u0)<2.5&&l.v<-4.75&&y>gy+.8)varandim++;
  }
  assert.ok(rail>15000,'expected dense green iron railings, got '+rail+' vertices');
  assert.equal(gap,0,'railing must stop for the varandim instead of passing through it');
  assert.ok(outboardLeft>5000&&outboardRight>5000,'railings should continue on both sides of the varandim');
  assert.ok(varandim>1500,'heraldic varandim benches missing at the central cutwater');
  assert.ok(b.p.every(Number.isFinite),'Prado geometry must remain finite');
});
