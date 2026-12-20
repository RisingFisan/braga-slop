import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction,simulatedCar} from './world.mjs';
import {moveCar} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {cycleStands} from '../src/scenery/stands.js';
import {addresses} from '../src/scenery/addresses.js';
import {Batch} from '../src/render/geometry.js';
import {PAVEMENT} from '../src/world/paving.js';
import {corridor,covedeloLength,covedeloPoint,covedeloStations,covedeloWalls,
  bridgePillars,bridgePanels,palms,signs,trees} from '../src/world/sites/celeiros/covedelo.js';

const ROAD_IDS=[9937,13499,13500,3966,15806,3965,16548,5337,5441,1052];
const CENTRE_ONLY=[13500,3966,15806,3965,16548,5337,5441,1052];
const JUNCTIONS=[
  {id:13592,name:'Rua de Covas',s:covedeloStations.covas,side:1},
  {id:1904,name:'Avenida 17 de Dezembro',s:covedeloStations.avenida17,side:-1},
  {id:6661,name:'Rua São Judas Tadeu',s:covedeloStations.saoJudas,side:1},
  {id:6660,name:'Travessa do Covedêlo',s:covedeloStations.travessa,side:1},
  {id:13152,name:'Rua da Comunidade de Emigrantes',s:covedeloStations.emigrantes,side:1},
  {id:3599,name:'Rua Senhora da Graça',s:covedeloStations.westEnd,side:1}
];

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

function pointInRing(x,z,ring){
  let inside=false;
  const flat=typeof ring[0]==='number';
  if(flat){
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const xi=ring[i],zi=ring[i+1],xj=ring[j],zj=ring[j+1];
      if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/((zj-zi)||1e-12)+xi))inside=!inside;
    }
    return inside;
  }
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,zi]=ring[i],[xj,zj]=ring[j];
    if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/((zj-zi)||1e-12)+xi))inside=!inside;
  }
  return inside;
}

test('corridor polyline matches all ten packed Avenida do Covedêlo road IDs',()=>{
  const packed=[];
  for(const id of ROAD_IDS){
    const road=w.roads[id];
    assert.ok(road,'missing road '+id);
    assert.equal(road.name,'Avenida do Covedêlo');
    for(let i=road.p.length-2;i>=0;i-=2){
      const pt=[road.p[i],road.p[i+1]];
      if(!packed.length||Math.hypot(pt[0]-packed.at(-1)[0],pt[1]-packed.at(-1)[1])>.01)packed.push(pt);
    }
  }
  assert.equal(corridor.length,packed.length);
  for(let i=0;i<corridor.length;i++){
    assert.ok(Math.hypot(corridor[i][0]-packed[i][0],corridor[i][1]-packed[i][1])<.01,
      `vertex ${i} mismatch`);
  }
  assert.ok(covedeloLength>929&&covedeloLength<931);
});

test('walls, signs and palms stay clear of buildings, paving and side-street mouths',()=>{
  const idSet=new Set(ROAD_IDS);
  for(const p of covedeloWalls){
    assert.ok(w.blocked(p.x,p.z,.05),`wall collider missing at s=${p.station}`);
    assert.equal(w.paving.typeAt(p.x,p.z),-1,`wall on paving at s=${p.station}`);
    for(const h of w.buildings.query(p.x,p.z,25)){
      assert.ok(!pointInRing(p.x,p.z,h.rings[0]),`wall hits building ${h.id} at s=${p.station}`);
    }
    for(const s of w.segments.query(p.x,p.z,5)){
      if(idSet.has(s.road.index))continue;
      const t=Math.max(0,Math.min(1,((p.x-s.ax)*(s.bx-s.ax)+(p.z-s.az)*(s.bz-s.az))/(s.len*s.len||1)));
      const d=Math.hypot(p.x-(s.ax+(s.bx-s.ax)*t),p.z-(s.az+(s.bz-s.az)*t));
      assert.ok(d>s.road.width/2+p.depth/2+.3,
        `wall s=${p.station} too close to ${s.road.index} ${s.road.name}`);
    }
  }
  for(const j of JUNCTIONS){
    for(const p of covedeloWalls){
      if(p.side!==j.side)continue;
      assert.ok(Math.abs(p.station-j.s)>=5.5,`wall intrudes on ${j.name} at s=${p.station}`);
    }
  }
  for(const [name,s] of Object.entries(signs)){
    assert.ok(Number.isFinite(s.s),`sign ${name} missing station s`);
    assert.ok(w.blocked(s.x,s.z,.05),`sign ${name} missing collider`);
    assert.equal(w.paving.typeAt(s.x,s.z),-1,`sign ${name} sits on paving`);
    for(const h of w.buildings.query(s.x,s.z,25)){
      assert.ok(!pointInRing(s.x,s.z,h.rings[0]),`sign ${name} hits building ${h.id}`);
    }
  }
  for(const p of palms){
    assert.ok(w.blocked(p.x,p.z,.05),`palm s=${p.s} missing collider`);
    for(const h of w.buildings.query(p.x,p.z,25)){
      assert.ok(!pointInRing(p.x,p.z,h.rings[0]),`palm s=${p.s} hits building ${h.id}`);
    }
  }
  assert.equal(trees.length,6);
});

test('all five covedelo sites render finite geometry within the 127 m compact radius and draw zone30',()=>{
  const covSites=sites.filter(s=>s.covedelo||
    [['-2585','3870'],['-2645','3805'],['-2730','3735'],['-2840','3670']]
      .some(([x,z])=>s.x===Number(x)&&s.z===Number(z)));
  assert.equal(covSites.length,5);
  let drewZone30=false;
  for(const site of covSites){
    const b=new Batch();
    site.fn(b,w);
    assert.ok(b.p.length>0&&b.index.length>0,`empty site at ${site.x},${site.z}`);
    assert.ok(b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite),`non-finite vertex at ${site.x},${site.z}`);
    if(site.x===-2585&&site.z===3870){
      for(let i=0;i<b.p.length;i+=3){
        if(Math.hypot(b.p[i]-signs.zone30.x,b.p[i+2]-signs.zone30.z)<.35&&b.p[i+1]>w.floor(signs.zone30.x,signs.zone30.z,null)+1.9){
          drewZone30=true;
          break;
        }
      }
    }
  }
  assert.ok(drewZone30,'zone30 sign geometry must be drawn (regression: missing signs.zone30.s)');
  const within=(items,cx,cz,label)=>{
    for(const it of items){
      assert.ok(Math.hypot(it.x-cx,it.z-cz)<=127,`${label} exceeds 127 m compact radius`);
    }
  };
  within([signs.a11,signs.pylon,...bridgePillars],-2494,3956,'bridge site');
  within([...covedeloWalls.filter(p=>p.station>=444&&p.station<560),palms[0],signs.zone30],-2585,3870,'wall444-560');
  within([...covedeloWalls.filter(p=>p.station>=560&&p.station<660),palms[1]],-2645,3805,'wall560-660');
  within(covedeloWalls.filter(p=>p.station>=725&&p.station<820),-2730,3735,'wall725-820');
  within(covedeloWalls.filter(p=>p.station>=820&&p.station<930),-2840,3670,'wall820-930');
});

test('bridge 3965 X-braced panels follow the real route deck height and clear pedestrians',()=>{
  const route=w.infra.routes.find(r=>r.road?.index===3965);
  assert.ok(route&&route.segments.length===3);
  const b=new Batch(),beams=[];
  b.beam=(from,to)=>beams.push([b.xyz(...from),b.xyz(...to)]);
  sites.find(s=>s.covedelo).fn(b,w);
  assert.equal(beams.length,bridgePanels.length*2);
  // Check mid-span X-bracing uses the elevated bridge deck height (not ground/creek height).
  const mid=route.segments[1];
  const mx=(mid.a.x+mid.b.x)/2,mz=(mid.a.z+mid.b.z)/2;
  const deckH=(mid.a.h+mid.b.h)/2;
  const groundH=w.height(mx,mz);
  assert.ok(deckH>groundH+.15,'expected bridge deck above terrain at mid-span');
  let matchedMid=0;
  for(const [from,to] of beams){
    const bx=(from[0]+to[0])/2,bz=(from[2]+to[2])/2,by=(from[1]+to[1])/2;
    if(Math.hypot(bx-mx,bz-mz)<5){
      assert.ok(Math.abs(by-(deckH+.75))<.18,
        `mid-span beam y=${by.toFixed(2)} drifted from deck+0.75=${(deckH+.75).toFixed(2)}`);
      matchedMid++;
    }
  }
  assert.ok(matchedMid>=4,'expected mid-span bridge X-brace beams');
  for(const p of bridgePillars){
    assert.ok(w.blocked(p.x,p.z,.05),'bridge pillar missing collider');
    // Approach roads are 6.8 m wide; traffic.js walks at hw+0.617 = 4.017 m.
    const distFromCentre=Math.min(
      Math.hypot(p.x-(-2488.1),p.z-3960),
      Math.hypot(p.x-(-2499.4),p.z-3951.9)
    );
    assert.ok(distFromCentre-p.size/2>4.017+.31,'pillar must clear traffic.js pedestrian lane');
  }
});

test('centre-only lane markings emit centre dashes without solid white edge lines',()=>{
  for(const id of CENTRE_ONLY){
    const road=w.roads[id];
    assert.equal(typeof road.laneMarkings,'function',`road ${id} missing laneMarkings`);
    const paint=[];
    const p=road.p,mx=(p[0]+p.at(-2))/2,mz=(p[1]+p.at(-1))/2;
    const tx=Math.floor((mx+4096)/96)*96-4096,tz=Math.floor((mz+4096)/96)*96-4096;
    const tile={x:tx,z:tz,w,paving:w.paving,top:()=>0,main:{
      face(a,b,c,d,col){paint.push([a,c,col]);}
    }};
    road.laneMarkings(tile,road);
    assert.ok(paint.length>0,`road ${id} emitted no centre markings`);
    for(const [a,,col] of paint){
      assert.equal(col,0xd9d4c7,`unexpected marking colour on road ${id}`);
      const nr=w.nearestRoad(a[0],a[2],{maxKind:2});
      assert.ok(Math.hypot(a[0]-nr.x,a[2]-nr.z)<.35,`non-centre marking on road ${id}`);
    }
  }
});

test('carriageways and traffic pedestrian lanes remain clear along the full 930 m corridor',()=>{
  for(let s=0;s<=covedeloLength;s+=1){
    const c=covedeloPoint(s,0);
    const nr=w.nearestRoad(c.x,c.z,{maxKind:2});
    const hw=(nr?.road?.width??6.8)/2;
    for(const off of [-1.65,1.65]){
      const pt=covedeloPoint(s,off);
      assert.ok(!w.blocked(pt.x,pt.z,1.03),`car blocked at s=${s} off=${off}`);
    }
    for(const side of [-1,1]){
      const pt=covedeloPoint(s,side*(hw+.617));
      if(w.paving.typeAt(pt.x,pt.z)===PAVEMENT&&w.blocked(pt.x,pt.z,.31)){
        // Ignore procedural city streetlamps; none of covedelo's authored solids may block the walk.
        const nearLamp=w.objects.query(pt.x,pt.z,.6).some(o=>o.kind==='lamp');
        assert.ok(nearLamp,`non-lamp traffic walk blocker at s=${s} side=${side}`);
      }
    }
  }
});

test('vehicles drive across bridge 3965 in both directions and all ten road IDs route cleanly',()=>{
  const sEast=covedeloStations.bridgeEast-10,sWest=covedeloStations.bridgeWest+10;
  for(const [startS,endS,sign] of [[sEast,sWest,1],[sWest,sEast,-1]]){
    const a=covedeloPoint(startS,sign*1.65),b=covedeloPoint(endS,sign*1.65);
    const car=simulatedCar(MODELS[0]);
    const hdg=Math.atan2(b.x-a.x,-(b.z-a.z));
    car.set(a.x,a.z,hdg);
    car.speed=6;
    const dist=Math.hypot(b.x-a.x,b.z-a.z);
    const steps=Math.round(dist/6*60);
    for(let i=0;i<steps;i++){
      moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
    }
    assert.ok(Math.hypot(car.x-b.x,car.z-b.z)<.8,`bridge drive failed sign=${sign}: ${car.x},${car.z}`);
    assert.ok(car.speed>5.5,`bridge drive slowed unexpectedly sign=${sign}: ${car.speed}`);
  }
  for(const id of ROAD_IDS){
    const road=w.roads[id],p=road.p;
    const a={x:p[0],z:p[1]},b={x:p.at(-2),z:p.at(-1)};
    for(const car of [false,true]){
      for(const [start,end] of [[a,b],[b,a]]){
        const path=router.route(start,end,car);
        assert.ok(path.length>=2,`no path for ${id} car=${car}`);
        assert.equal(obstruction(path,car,.28),null,`blocked route ${id} car=${car}`);
      }
    }
  }
});
