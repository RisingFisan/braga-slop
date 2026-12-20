import {shoppers} from '../src/vehicles/traffic.js';
import {climbPlan} from '../src/game/parkour.js';
import {markWalls} from '../src/world/sites/indoorWalk.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {places,router,world as w} from './world.mjs';
import {A,base,rise,local,parkingY,parkingLevel,parkingBays,liftLanding,xy,point,UPPER,banks,voids,inParque} from '../src/world/sites/bragaParque.js';
import {floors,fixtures,halls,lifts,diners} from '../src/world/sites/bragaRetail.js';
import {cityDirectory,approach} from '../src/world/food.js';
import {Driver} from '../src/game/drive.js';
import {fits,findParking} from '../src/vehicles/placement.js';
import {MODELS} from '../src/vehicles/models.js';
import {Visits} from '../src/game/visits.js';
import {Batch} from '../src/render/geometry.js';
import {parqueCinema,parqueShops} from '../src/landmarks/bragaInterior.js';
import {sheltered} from '../src/world/sites/minhocenter.js';
import {distance,mix,frame,pointInRing} from '../src/core/math.js';

function pedestrian(start,angle){
  const a=A+angle;
  return Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
    p:{...start,a,y:w.floor(start.x,start.z,start.level)},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
  });
}
function walk(start,angle,frames,forward=1){
  const d=pedestrian(start,angle),a=d.p.a;
  for(let i=0;i<frames;i++){
    const y=d.p.y;
    d.foot(1/60,{forward,sprint:true},a);
    assert.ok(Math.abs(y-d.p.y)<.22,`height discontinuity at ${local(d.p.x,d.p.z)}`);
  }
  return d.p;
}
test('street thresholds lead straight to the two galleries in either direction',()=>{
  for(const [start,angle,level] of [[point(-4,0),Math.PI/2,null],[point(62,-201),Math.PI,UPPER]]){
    const p=walk(start,angle,110);
    assert.ok(inParque(w,p.x,p.z)&&sheltered(w,p));
    assert.equal(p.level,level);
    assert.equal(p.y,level===UPPER?base+rise:base);
    const out=walk(p,angle+Math.PI,115);
    assert.ok(!inParque(w,out.x,out.z)&&!sheltered(w,out));
    assert.equal(out.level,null);
  }
});
test('atrium rails stop walking, but a jump vaults the glass and falls to Piso 1',()=>{
  for(const [u,v,width] of voids){
    const edge=u-width/2,angle=Math.PI/2;
    const start=walk(point(edge-1,v,UPPER),angle,18);
    assert.ok(local(start.x,start.z)[0]<edge&&start.level===UPPER);
    const d=pedestrian(start,angle);
    d.foot(1/60,{jump:true,forward:1},d.p.a);
    assert.ok(d.climb?.drop,`missing vault at ${u},${v}`);
    let high=0,fall=false;
    for(let i=0;i<130;i++){
      d.foot(1/60,{},d.p.a);
      high=Math.max(high,d.p.y+d.jump);
      if(!d.climb&&d.jump>1&&d.vy<0)fall=true;
    }
    assert.ok(high>base+rise+1.16&&fall);
    assert.equal(d.p.level,null);
    assert.equal(d.p.y+d.jump,base);
    assert.ok(local(d.p.x,d.p.z)[0]>edge);
  }
});
test('the raised half of each flight has a separate, stationary underpass',()=>{
  for(const q of banks){
    const start=point(...q.at(2,-2.6)),under=point(...q.at(2,1));
    const end=walk(start,q.a+Math.PI,51);
    assert.ok(distance(start,end)>5.25,`blocked under ${q.u},${q.v}`);
    assert.equal(end.level,null);
    assert.equal(end.y,base);
    assert.equal(w.infra.spawn(under.x,under.z,null),null);
    assert.equal(distance(under,walk(under,q.a,60,0)),0);
    assert.ok(w.floor(under.x,under.z,UPPER)>w.infra.ceiling(under.x,under.z,null,base));
    const low=walk(under,q.a-Math.PI/2,50);
    assert.equal(low.y,base);
    const height=w.infra.ceiling(low.x,low.z,null,base)-base;
    assert.ok(height>=1.8&&height<2.1,`stopped with ${height} m clearance`);
    const d=pedestrian(low,q.a);
    for(let i=0;i<60;i++){
      d.foot(1/60,{jump:i===0},d.p.a);
      assert.ok(d.jump+1.8<=height+.001);
    }
    checkRoute(under,start,'underpass');
  }
});
test('all four banks connect the two decks, including after saving mid-flight',()=>{
  for(const q of banks)for(const dir of [-1,1]){
    const lane=-dir*.96,angle=q.a+dir*Math.PI/2;
    const start=point(...q.at(-dir*(q.length/2+1),lane),dir>0?null:UPPER);
    const p=walk(start,angle,Math.ceil((q.length+3)*9));
    assert.equal(p.level,dir>0?UPPER:null);
    assert.equal(p.y,dir>0?base+rise:base);
    const mid=walk(start,angle,Math.round((q.length*.65+1)*8.5));
    assert.equal(w.infra.spawn(mid.x,mid.z,mid.level),mid.level);
    assert.ok(mid.y>base+1&&mid.y<base+rise-1);
    const moved=walk(mid,angle,60,0);
    assert.ok(Math.abs(distance(mid,moved)-(q.stairs?0:.62))<.001);
  }
});
test('vaulting a flight guard lands on the steps, not underneath them',()=>{
  for(const q of banks){
    const d=pedestrian(point(...q.at(2,-2.8),UPPER),q.a+Math.PI);
    d.foot(1/60,{jump:true},d.p.a);
    assert.ok(d.climb?.drop);
    for(let i=0;i<100;i++)d.foot(1/60,{},d.p.a);
    assert.equal(d.jump,0);
    assert.equal(d.p.level,UPPER);
    assert.ok(d.p.y>base+rise/2&&d.p.y<base+rise);
  }
});
test('fast travel leaves vehicles outside the pedestrian galleries',()=>{
  for(const p of [point(12,0),point(62,-160,UPPER)]){
    assert.ok(!fits(w,MODELS[0],p.x,p.z,A,[],p.level));
    const slot=findParking(w,p,MODELS[0]);
    assert.ok(!inParque(w,slot.x,slot.z));
    assert.ok(fits(w,MODELS[0],slot.x,slot.z,slot.a,[],slot.level));
  }
});
function checkRoute(start,target,name){
  const path=router.route(start,target);
  let prev=start;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(distance(a,b)/.19);
    for(let j=1;j<=n;j++){
      const x=mix(a.x,b.x,j/n),z=mix(a.z,b.z,j/n);
      const next=w.infra.move(prev,x,z,.31);
      const dy=w.floor(x,z,next.level)-w.floor(prev.x,prev.z,prev.level);
      if(Math.abs(dy)>.23||w.blocked(x,z,.31,0,true,next.level))
        assert.fail(`${name} from ${local(start.x,start.z)} at ${local(x,z)} level ${next.level}, dy=${dy}`);
      prev=next;
    }
  }
  assert.ok(distance(prev,target)<.001,name);
  assert.equal(prev.level,target.level,name);
}
function footprint({u,v,w,d,a,plan}){
  const ring=plan??[-w/2,0,w/2,0,w/2,-d,-w/2,-d],at=frame(u,v,a);
  return ring.flatMap((x,i)=>i%2?[]:at(x,ring[i+1]));
}
test('anchor areas and returns agree with the indoor plan on their respective floors',()=>{
  // Rounded OSM areas and points in the wings missed by a rectangular frontage.
  for(const [l,name,area,x,z] of [
    [1,'Parque Esplanada',10.7,98,-101],[0,'JD',973,16,-32],[0,'SEASIDE',531,120,-32],[0,'PRIMARK',3129,142,-32],
    [0,'pingo doce',8781,130,80],[0,'PARFOIS',124,54,-113],[0,'BERSHKA',958,8,-188],
    [0,'C&A',1644,31,31],[0,'Stradivarius',414,71,-166],[0,'Lefties',1082,105,-150],
    [1,'H&M',1887,6,46],[1,'ZARA',1520,67,15],[1,'Fitness UP',1049,9,-181],
    [1,'fnac',586,154,-80],[1,'Cinemas NOS',2319,154,-75],[1,'ZARA HOME',566,69,-23]
  ]){
    const units=floors[l].filter(q=>q.name===name);
    assert.equal(units.length,1,name);
    const p=footprint(units[0]);
    let twice=0;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)twice+=p[j]*p[i+1]-p[i]*p[j+1];
    assert.ok(Math.abs(Math.abs(twice)/2-area)<area*.02,name);
    assert.ok(pointInRing(x,z,p),name);
  }
});
test('retail units share boundaries without overlapping on either floor',()=>{
  for(const shops of floors){
    const rings=shops.map(footprint);
    // Intersect each plan with horizontal slices, pairing crossings even
    // for a concave shop with several disconnected spans on the same line.
    for(let z=-199.875;z<91;z+=.25){
      const spans=[];
      for(const [n,p] of rings.entries()){
        const xs=[];
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
          if((p[i+1]>z)!==(p[j+1]>z))xs.push(mix(p[i],p[j],(z-p[i+1])/(p[j+1]-p[i+1])));
        }
        xs.sort((a,b)=>a-b);
        for(let i=0;i<xs.length;i+=2)spans.push({from:xs[i],to:xs[i+1],name:shops[n].name});
      }
      spans.sort((a,b)=>a.from-b.from);
      for(let i=1;i<spans.length;i++)
        assert.ok(spans[i-1].to<=spans[i].from+.001,`${spans[i-1].name} overlaps ${spans[i].name} at ${z}`);
    }
  }
});
test('each retail entrance connects to its gallery and opens onto walkable floor',()=>{
  for(const [l,shops] of floors.entries())for(const q of shops){
    if(q.kiosk||q.id)continue;
    const level=l?UPPER:null;
    checkRoute(l?point(62,-193,UPPER):point(8,0),point(q.u+Math.sin(q.a),q.v-Math.cos(q.a),level),q.name);
    for(let i=-1;i<=1;i+=.2){
      const {x,z}=point(q.u-i*Math.sin(q.a),q.v+i*Math.cos(q.a),level);
      assert.ok(!w.blocked(x,z,.34,0,true,level),q.name);
    }
  }
});
test('lift doors open onto a clear landing on both floors',()=>{
  for(const [u,v,k] of lifts){
    const p={...point(u,v+3.25*k),y:base};
    const d=Object.assign(Object.create(Driver.prototype),{w,p,walker:{place(){}},updateCamera(){}});
    for(const level of [UPPER,null]){
      assert.ok(d.useLift());
      assert.equal(p.level,level);
      assert.equal(p.y,level===UPPER?base+rise:base);
      checkRoute(level===UPPER?point(62,-193,UPPER):point(8,0),p,'lift');
    }
  }
});
test('upper fixtures stand on the deck, clear of the atriums and escalators',()=>{
  const holes=[...voids,...banks.map(q=>[q.u,q.v,q.stairs?4:q.length,q.stairs?q.length:4])];
  for(const f of fixtures[1])for(const [u,v,w,d] of holes){
    const sideways=Math.abs(Math.sin(f.a))>.5;
    assert.ok(2*Math.abs(f.u-u)>=w+(sideways?f.d:f.w)||2*Math.abs(f.v-v)>=d+(sideways?f.w:f.d),
      `${f.kind} at ${f.u},${f.v} intersects ${u},${v}`);
  }
});
test('all nine screening rooms have an open aisle from the foyer and seats facing the screen',()=>{
  const b=new Batch();
  parqueCinema(b);
  assert.equal(b.benches.length,1800);
  assert.equal(halls.length,9);
  for(const {u,v,k,width} of halls){
    const p={...point(u-width/2+.92,v+4.74*k,UPPER),y:base+rise};
    p.y=w.floor(p.x,p.z,p.level);
    checkRoute(point(141,-82,UPPER),p,'cinema');
    const d=Object.assign(Object.create(Driver.prototype),{
      p,w:{benches:b.benches},walker:{place(){},sit(){},pose(){}}
    });
    assert.ok(d.sit());
    assert.ok(p.cinema&&Math.cos(p.a-A)*k<-.99);
    d.stand();
    assert.ok(!w.blocked(p.x,p.z,.31,0,true,p.level));
  }
});
test('both entrances route to each tenant without cutting through a wall or jumping floors',()=>{
  const directory=cityDirectory(w,places),shops=directory.hubs.get('bragaparque');
  assert.equal(shops.length,30);
  const g={w,places,data:{venues:[]},jobs:{},open(key){this.screen=key}};
  const visits=new Visits(g);
  for(const shop of shops){
    const {x,z,level}=shop;
    const p={x,z,level,y:w.floor(x,z,level)};
    assert.equal(approach(w,directory,{p,yaw:shop.a},shop.id),shop,shop.name);
    const other=level===UPPER?null:UPPER;
    assert.notEqual(approach(w,directory,{p:{...p,level:other,y:w.floor(x,z,other)},yaw:shop.a},shop.id),shop);
    if(!shop.service){
      assert.ok(shop.inWorld,shop.name);
      g.driver={p,yaw:shop.a};g.screen=null;
      visits.enter(shop);
      assert.equal(g.screen,'counter');
      assert.equal(visits.orderStop,shop);
      assert.equal(visits.active,false);
    }
    for(const start of [point(-3,0),point(62,-200)])checkRoute(start,shop,shop.name);
  }
});
test('cinema rows have a continuous path from the aisle and every seat can be selected',()=>{
  const b=new Batch();
  parqueCinema(b);
  const driver=Object.assign(Object.create(Driver.prototype),{w:{benches:b.benches}});
  for(const seat of b.benches){
    const x=seat.x+.495*seat.s,z=seat.z-.495*seat.c;
    const [u,v]=local(x,z);
    const hall=halls.find(h=>Math.abs(h.u-u)<h.width/2&&(v-h.v)*h.k>0);
    for(let i=hall.u-hall.width/2+.92;i<=u;i+=.17)
      assert.ok(!w.blocked(...xy(i,v),.31,0,true,UPPER),[i,v].join());
    driver.p={x,z,y:w.floor(x,z,UPPER),level:UPPER};
    const selected=driver.nearbyBench;
    assert.ok(selected&&distance(selected,seat)<.06,[u,v].join());
  }
});
test('all shopper paths clear solid fixtures and railings',()=>{
  for(const {a,b,road} of shoppers){
    const n=Math.ceil(distance(a,b)/.1);
    for(let i=0;i<=n;i++){
      const x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n);
      assert.ok(!w.blocked(x,z,.31,0,true,road.passage),local(x,z).join());
    }
  }
});
test('the full length of each atrium rail has a clear landing below',()=>{
  for(const [x,z,width,depth] of voids)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const half=(dx?depth:width)/2;
    for(let i=-half+.6;i<half-.5;i+=.25){
      const p=point(x-dx*(width/2+.55)+dz*i,z-dz*(depth/2+.55)+dx*i,UPPER);
      if(w.blocked(p.x,p.z,.31,0,true,UPPER))continue;
      assert.ok(climbPlan(w,p.x,p.z,A+Math.atan2(dx,-dz),UPPER)?.drop,local(p.x,p.z).join());
    }
  }
});
test('food court seating includes occupied chairs and tables clear a jump',()=>{
  const b=new Batch();
  parqueShops(b,1,true);
  assert.equal(b.benches.length+diners.length,1000);
  for(const f of fixtures[1].filter(f=>f.kind==='table')){
    assert.ok(w.blocked(...xy(f.u,f.v),.31,0,true,UPPER));
    assert.ok(!w.blocked(...xy(f.u,f.v),.31,1,true,UPPER));
    assert.equal(w.walkTop(...xy(f.u,f.v),UPPER).y,base+rise+.95);
  }
});
test('south portal, parking bays and the two-sided lift connect without a level jump',()=>{
  assert.equal(lifts.length,6);
  for(const sign of [-1,1]){
    let p=sign<0?point(126,99):point(126,-80,parkingLevel);
    for(let i=0;i<895;i++){
      const [x,z]=xy(126,(sign<0?99:-80)+sign*(i+1)*.2);
      const next=w.infra.move(p,x,z,1,A);
      assert.ok(!next.wall&&!w.blocked(x,z,1,0,true,next.level));
      assert.ok(Math.abs(w.floor(x,z,next.level)-w.floor(p.x,p.z,p.level))<.2);
      p=next;
    }
    assert.equal(p.level,sign<0?parkingLevel:null);
  }
  for(const [u,v] of parkingBays)assert.ok(fits(w,MODELS[0],...xy(u,v),A+Math.PI/2,[],parkingLevel));
  const garage=point(144.5,-83.85,parkingLevel),lobby=liftLanding(w,garage);
  assert.equal(w.floor(garage.x,garage.z,garage.level),parkingY);
  assert.equal(lobby.level,null);
  assert.equal(liftLanding(w,lobby).level,parkingLevel);
  assert.equal(findParking(w,garage).level,parkingLevel);
  checkRoute(point(8,0),lobby,'garage lift');
  assert.ok(router.route(garage,point(8,0)).every(p=>inParque(w,p.x,p.z)));
});

test('the east lift lobby connects to the gallery but the service yard stays closed',()=>{
  const width=440,size=width*600,walls=new Uint8Array(size*2);
  const index=(u,v,l=0)=>l*size+Math.round(v*2+406)*width+Math.round(u*2+4);
  markWalls(walls,w.parque.barriers,index);
  // Seal the street threshold so the search only covers the interior.
  for(let v=-12;v<=12;v+=.5)walls[index(0,v)]=1;
  const queue=[index(8,0)];
  for(let i=0;i<queue.length;i++)for(const d of [1,-1,width,-width]){
    const next=queue[i]+d;
    if(next<0||next>=size||walls[next])continue;
    walls[next]=2;
    queue.push(next);
  }
  assert.equal(walls[index(144.5,-83.85)],2);
  for(const [u,v] of [[182,-41],[111,-91],[110,-123],[160,-90]])
    assert.notEqual(walls[index(u,v)],2);
});
