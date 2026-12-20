import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {world as w,places,place,router,obstruction} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {Gazetteer} from '../src/ui/gazetteer.js';
import {Batch} from '../src/render/geometry.js';
import {words} from '../src/render/lettering.js';
import {S} from '../src/render/surfaces.js';
import {frame,mix,inside,dSegment2} from '../src/core/math.js';
import {at,xy} from '../src/world/sites/liberdade.js';
import {PRECINCT} from '../src/world/paving.js';
import {passable} from '../src/world/navigation.js';

const sites=setupLandmarks(w);
storefronts(w);
const directory=new Gazetteer(w,places,{text:s=>s});

function render(site){
  const b=new Batch();
  site.fn(b,w);
  assert.ok(b.index.length>0);
  for(const a of [b.p,b.n,b.uv,b.c,b.tex])assert.ok(a.every(Number.isFinite));
  return b;
}

test('the six named buildings have distinct models and clear approaches from map arrivals',()=>{
  const models=new Set();
  for(const [name,id,building,floors] of [
    ['McDonalds Avenida Central','food-w108153355',108153355,2],
    ['McDonalds Gualtar','food-w162695731',162695731,1],
    ['EB1 Fujacal','fujacal',383776702,1],
    ['EB23 André Soares','andresoares',560197455,2],
    ['Forum Braga','forum',19915703,3],
    ['IPCA Braga','ipca',591783411,4],
  ]){
    const p=directory.search(name,place('arco'))[0],h=w.byId.get(building);
    assert.equal(p.id,id);
    assert.ok(h.special&&!h.store,name);
    assert.equal(h.floors,floors,name);
    const site=sites.find(s=>Math.hypot(s.x-h.x,s.z-h.z)<30);
    assert.ok(site&&Math.hypot(site.x-p.x,site.z-p.z)<site.r,name);
    assert.ok(render(site).tex.includes(S.glass),name);
    models.add(site);
    const d=Math.hypot(p.tx-p.x,p.tz-p.z);
    for(let i=0;i<d-.5;i+=.25){
      const x=mix(p.x,p.tx,i/d),z=mix(p.z,p.tz,i/d);
      assert.ok(!w.blocked(x,z,.38)&&!w.water(x,z),name);
    }
  }
  assert.equal(models.size,6);
});

test('the granite seats on Avenida da Liberdade register as stone props',()=>{
  let found=false;
  for(const site of sites){
    const b=render(site);
    if(b.props?.some(p=>p.kind==='stoneBench')){found=true;break}
  }
  assert.ok(found,'no stoneBench prop was recorded');
});

function gardenSection(centre){
  const [x,z]=xy(0,centre);
  return render(sites.find(s=>Math.hypot(s.x-x,s.z-z)<.1));
}

test('paired mosaics stay on the pedestrian surface from crossing 8763 through the Raio bend',()=>{
  const areas=[0,0],seam=new Set();
  for(const centre of [0,80]){
    const {p,tex,index}=gardenSection(centre);
    for(let i=0;i<index.length;i+=3){
      if(tex[index[i]]!==S.graniteFloor)continue;
      const [a,b,c]=index.slice(i,i+3).map(k=>p.slice(3*k,3*k+3));
      const [u,t]=at(a[0],a[2]);
      if(t< -28.48||t>115||Math.abs(u)>16||a[1]>w.height(a[0],a[2])+.15)continue;
      for(const [x,y,z] of [a,b,c]){
        assert.equal(w.paving.typeAt(x,z),PRECINCT);
        const gap=y-w.floor(x,z,null);
        assert.ok(gap>0&&gap<.03,'sunken or floating setts');
        for(const t of [-.31,63.69])if(Math.abs(at(x,z)[1]-t)<.001)seam.add(t*Math.sign(u));
      }
      areas[Number(u>0)]+=((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))/2;
    }
  }
  assert.equal(seam.size,4);
  for(const area of areas)assert.ok(Math.abs(area-112*2.24**2)<.01,'missing or overlapping panels');
});

test('the gabled shop has one current outlet and the doors on both walks have clear approaches',()=>{
  const h=w.byId.get(146339335);
  const outlets=w.stores.query(211,0,10).filter(p=>p.h===h);
  assert.deepEqual(outlets.map(p=>[p.s.name,p.s.kind,p.s.edge]),[['Primor','cosmetics',2]]);
  assert.equal(h.modelledOutlet,outlets[0].s.name);
  assert.ok(w.outlets.some(([x,z,name])=>x===15776&&z===-7672&&name==='Zara'));
  const {p,tex}=gardenSection(0);
  for(const [u,t] of [[-16.62,-8.87],[15,-9.94],[14.97,-19.32],[14.88,-2.43],[14.32,7.98]]){
    const side=Math.sign(u);
    assert.ok(tex.some((s,i)=>{
      if(s!==S.shopDoor)return false;
      const [x,z]=at(p[3*i],p[3*i+2]);
      return Math.abs(x-u)<.65&&Math.abs(z-t)<1.9;
    }),'missing glazed door at '+t);
    for(let d=.8;d<5;d+=.2)assert.ok(!w.blocked(...xy(u-side*d,t),.31));
  }
});

test('the Primor sign sits within the arch and the granite sill meets the walking surface',()=>{
  const f=w.primor,{p,tex,uv}=gardenSection(0),letters=new Batch();
  const point=(u,d)=>[f.x+u*f.c-d*f.s,f.z+u*f.s+d*f.c];
  words(letters,0,0,0,3.23,.524,'PRIMOR',0xfffdf9,2,.55);
  const glyphs=[];
  for(let i=0;i<tex.length;i++){
    const dx=p[3*i]-f.x,dz=p[3*i+2]-f.z;
    if(tex[i]!==letters.tex[0]||Math.abs(dx*f.c+dz*f.s)>2.1||Math.abs(dz*f.c-dx*f.s-.928)>.001)continue;
    assert.ok(p[3*i+1]-f.base>3.5&&p[3*i+1]-f.base<5);
    glyphs.push(...uv.slice(i*2,i*2+2));
  }
  assert.deepEqual(glyphs,letters.uv);
  for(const s of [-1,1]){
    const [x,z]=point(s*f.width/2,f.depth),y=w.floor(...point(s*1.5,f.depth-.05),null);
    assert.ok(p.some((v,i)=>i%3===0&&Math.hypot(v-x,p[i+1]-y,p[i+2]-z)<.001));
    const rise=y-w.floor(...point(s*1.5,f.depth+.05),null);
    assert.ok(rise>.05&&rise<.17);
    assert.ok(!w.blocked(...point(s*1.5,.84),.31));
    assert.ok(w.floor(...point(s*(f.width/2+.1),.84),null)<y-.03);
  }
});

test('the theatre uses both surveyed outlines and has a clear approach to the three arches',()=>{
  const site=sites.find(s=>s.x===222&&s.z===25);
  const b=render(site),p=place('circo');
  assert.ok(w.byId.get(108153358).special&&w.circo.wing.special);
  assert.ok(!b.tex.includes(S.shop)&&!b.tex.includes(S.sign),'generic shops or sign over the entrance');
  assert.ok(!b.props?.length,'unexpected fixtures on the apron');
  const d=Math.hypot(p.tx-p.x,p.tz-p.z);
  for(let i=0;i<d-.8;i+=.2){
    const x=mix(p.x,p.tx,i/d),z=mix(p.z,p.tz,i/d);
    assert.ok(!w.blocked(x,z,.31)&&!w.water(x,z));
  }
  for(const offset of [-4.17,0,4.17]){
    const [x,z]=xy(-15.62,19.96-offset);
    assert.ok(w.blocked(x,z,.15));
    assert.ok(!w.blocked(...xy(-14.82,19.96-offset),.31));
  }
});

test('the columns leave the gold theatre name visible from across the gardens',()=>{
  const b=render(sites.find(s=>s.x===222&&s.z===25)),letters=new Batch();
  words(letters,0,0,0,11,.68,'THEATRO CIRCO',0xffda7a,2);
  const mesh=new Mesh(b.build(),new MeshBasicMaterial({side:DoubleSide}));
  const {x,z}=place('circo'),eye=new Vector3(x,w.floor(x,z,null)+1.65,z);
  const uv=[];
  for(let i=0;i<b.tex.length;i++){
    if(b.tex[i]!==letters.tex[0]||b.c[i*3]!==letters.c[0])continue;
    const target=new Vector3().fromArray(b.p,i*3).lerp(new Vector3().fromArray(b.p,(i+2)*3),.5);
    const ray=new Raycaster(eye,target.sub(eye).normalize());
    const hit=ray.intersectObject(mesh)[0];
    assert.equal(b.tex[hit.face.a],letters.tex[0],'masonry obscures the lettering');
    uv.push(...b.uv.slice(i*2,i*2+8));
    i+=3;
  }
  assert.deepEqual(uv,letters.uv);
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('each theatre side entrance has rendered, walkable treads and a clear bypass',()=>{
  const {p}=render(sites.find(s=>s.x===222&&s.z===25));
  assert.equal(w.circo.flights.length,4);
  for(const f of w.circo.flights){
    const point=(u,d)=>[f.x+u*f.c-d*f.s,f.z+u*f.s+d*f.c];
    let prev=w.floor(...point(0,f.landing+f.count*f.tread+.05),null);
    for(let i=f.count-1;i>=0;i--){
      const end=f.landing+(i+1)*f.tread;
      const [x,z]=point(0,end-f.tread/2),y=w.floor(x,z,null);
      assert.ok(!w.blocked(x,z,.31));
      assert.ok(y-prev>.12&&y-prev<.18);
      const [X,Z]=point(f.width/2,end);
      assert.ok(p.some((v,k)=>k%3===0&&Math.hypot(v-X,p[k+1]-y,p[k+2]-Z)<.001));
      prev=y;
    }
    for(let u=-1.5;u<=1.5;u+=.2)
      assert.ok(!w.blocked(...point(u,f.landing+f.count*f.tread+.6),.31));
  }
});

test('garden routes stay connected and clear of planted beds and fixtures in both directions',()=>{
  const props=[...gardenSection(0).props,...gardenSection(80).props];
  for(const [kind,count] of [['tree',13],['bin',2],['gardenScreen',1]])
    assert.equal(props.filter(p=>p.kind===kind).length,count);
  for(const p of props){
    w.addPropObject(p.kind,p.x,p.y,p.z,{a:p.a});
    assert.ok(w.blocked(p.x,p.z,.31),p.kind);
  }
  for(const tree of props.filter(p=>p.kind==='tree'&&at(p.x,p.z)[1]<0))
    for(const light of props.filter(p=>p.kind==='lanternPost'))
      assert.ok(Math.hypot(tree.x-light.x,tree.z-light.z)>2,'lamp in tree grille');
  const beds=w.areas.query(254,53,110).filter(a=>a.kind===3&&Math.abs(at(a.x,a.z)[0])<7);
  assert.ok(beds.length>=10);
  const junction=w.roads[8768].p.slice(2,4);
  const links=w.segments.query(...junction,1).filter(e=>
    e.ax===junction[0]&&e.az===junction[1]||e.bx===junction[0]&&e.bz===junction[1]);
  assert.deepEqual(links.map(e=>e.road.index).sort(),[8768,8768,8787,8787]);
  for(const [id,end,start=0] of [[8763,4],[8769,16,14],[8770,12,10],[8787,16,14],
    [8764,4],[8765,4],[8766,4],[8767,4],[8768,4],[8786,6],
    [8769,6],[8770,4],[8787,8],[8769,14,6],[8770,10,4],[8787,14,8],[8788,8,6]]){
    const road=w.roads[id],p=road.p;
    assert.ok(passable({road},false,true)&&!passable({road},true,true));
    const a={x:p[start],z:p[start+1]},b={x:p[end],z:p[end+1]};
    // The router can detour around a bench even if it obstructs the centre line.
    if(id===8787&&start===14)assert.equal(obstruction([a,b],false,.2),null);
    for(const [from,to] of [[a,b],[b,a]]){
      const path=router.route(from,to,false);
      assert.ok(path.length>=2);
      assert.equal(obstruction(path,false,.2),null);
      let prev=w.floor(from.x,from.z,null);
      for(let i=1;i<path.length;i++){
        const l=path[i-1],r=path[i],n=Math.max(1,Math.ceil(Math.hypot(r.x-l.x,r.z-l.z)/.2));
        for(let j=0;j<=n;j++){
          const x=mix(l.x,r.x,j/n),z=mix(l.z,r.z,j/n);
          const y=w.floor(x,z,null);
          // The Raio connector crosses a documented 0.113 m kerb.
          assert.ok(Math.abs(y-prev)<(id===8786?.12:.02),'unexpected step on '+id);
          prev=y;
          for(const bed of beds){
            assert.ok(!inside(x,z,bed.rings),'walk enters a flowerbed on '+id);
            const ring=bed.rings[0];
            for(let k=0,h=ring.length-2;k<ring.length;h=k,k+=2)
              assert.ok(dSegment2(x,z,ring[h],ring[h+1],ring[k],ring[k+1])>.6**2,'coping clearance on '+id);
          }
        }
      }
    }
  }
});

test('authored seats, tables, viewers, play frames and fitness gear register props',()=>{
  const kinds=new Set();
  for(const site of sites)for(const p of render(site).props||[])kinds.add(p.kind);
  for(const kind of ['stoneBench','stoneStepSeat','stoneLowSeat','picnicTable','binoculars','playFrame','fitnessFrame','fitnessBars'])
    assert.ok(kinds.has(kind),kind+' prop was not recorded');
});

test('both sides of Avenida da Liberdade have upper façades from the gardens to the park',()=>{
  const axis=frame(229.74,0,-Math.atan2(.406361,.913721));
  for(let t=-80;t<=880;t+=80){
    const [x,z]=axis(0,t);
    const site=sites.find(s=>Math.hypot(s.x-x,s.z-z)<.1);
    assert.ok(site,'missing section '+t);
    const {p}=render(site),sides=new Set();
    for(let i=0;i<p.length;i+=3){
      const X=p[i],Z=p[i+2],u=(X-229.74)*.913721-Z*.406361;
      if(Math.abs(u)>8&&Math.abs(u)<23&&p[i+1]>w.height(X,Z)+3.5)sides.add(Math.sign(u));
    }
    assert.equal(sides.size,2,'section '+t);
  }
});

test('the Rio Este deck has no interior barriers and keeps the ecovia underneath',()=>{
  const at=frame(555.7,742.4,Math.atan2(-10.9,24.1));
  for(const t of [15,18,21.5,25]){
    let p={level:null};
    for(let u=-11.6;u<13.2;u+=.16){
      const [x,z]=at(u,t);
      p=w.infra.move(p,x,z,.31);
      assert.ok(p.q?.route.liberdadeDeck&&!p.wall&&!w.water(x,z));
      assert.ok(Math.abs(w.floor(x,z,p.level)-p.y)<.01);
    }
    for(const u of [-12.35,13.8])assert.ok(w.infra.move(p,...at(u,t),.31).wall);
  }
  const tunnel=w.infra.byOsm.get(506837762);
  const [x,z]=at(0,20.4);
  const below=w.infra.move({level:tunnel.id},x,z,.31);
  assert.equal(below.level,tunnel.id);
  assert.ok(w.floor(x,z)-w.floor(x,z,below.level)>2.7);
});
