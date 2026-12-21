import {parkingAt,parkingBays,xy as parqueXY,A as parqueAngle} from '../world/sites/bragaParque.js';
import {factoryBay} from './factoryParking.js';
import {frame,dist2} from '../core/math.js';
import {fits} from '../vehicles/placement.js';
import {bays,deckBays,xy,A,nearMinho,local,GARAGE} from '../world/sites/minhocenter.js';

// Layouts share coordinates with the surface markings and the parked cars.
// Spaces are large enough for a van, including the end clearance.
const nova=[-434.1,-3225.7,2.573];
const lots=[
  [nova,-39.5,26.35,10],
  [nova,10.38,26.35,15],
  [nova,70.36,26.35,17],
  [nova,121.44,26.35,9],
  [nova,-40.12,45.68,10],
  [nova,10.37,45.68,15],
  [nova,70.35,45.68,17],
  [nova,121.41,45.68,7],
  [nova,-41.37,64.64,11],
  [nova,10.34,64.64,16],
  [nova,70.39,64.64,11],
];
const gap=2.833;
const slots=[];
for(let [[x,z,a],u,v,n] of lots){
  const pos=frame(x,z,a);
  for(let i=0;i<n;i++){
    const [X,Z]=pos(u+(i+.5)*gap,v);
    slots.push({x:X,z:Z,a:a+(i%3?0:Math.PI)});
  }
}
export function parkingBay(w,p,v,cars,avenues=null){
  if(avenues){
    const bays=w.streetParking?.query(p.x,p.z,117)||[];
    const start=Math.floor(v.r()*bays.length);
    for(let i=0;i<bays.length;i++){
      const q=bays[(start+i)%bays.length];
      if(!avenues.has(q.row?.street)||dist2(p.x,p.z,q.x,q.z)<81)continue;
      if(fits(w,v.spec,q.x,q.z,q.a,cars))return q;
    }
    return;
  }
  // Spread cars over the entire campus. Check the actual vehicle outline
  // so adjacent perpendicular bays can be occupied at the same time.
  if(w.campusBays){
    const bays=w.campusBays,start=Math.floor(v.r()*bays.length);
    for(let i=0;i<bays.length;i++){
      const q=bays[(start+i)%bays.length];
      if(dist2(p.x,p.z,q.x,q.z)<9**2)continue;
      if(fits(w,v.spec,q.x,q.z,q.a,cars))return q;
    }
    return;
  }
  if(w.parque&&parkingAt(p.x,p.z,p.level)&&v.spec.len<=4.85){
    const first=Math.floor(v.r()*parkingBays.length);
    for(let i=0;i<parkingBays.length;i++){
      const [x,z]=parqueXY(...parkingBays[(first+i*37)%parkingBays.length]),d=dist2(p.x,p.z,x,z);
      if(d<81||d>115**2||cars.some(c=>c!==v&&c.root.visible&&c.level===GARAGE&&dist2(x,z,c.x,c.z)<9))continue;
      return {x,z,level:GARAGE,a:parqueAngle+Math.PI/2};
    }
  }
  if(w.minho&&nearMinho(p.x,p.z)&&v.spec.len<=4.85){
    const [u,z]=local(p.x,p.z);
    if(u>=-70&&u<185&&z>=-42&&z<160){
      const lower=p.level===GARAGE||u< -23||v.r()<.36;
      const level=lower?GARAGE:null,spaces=lower?bays:deckBays;
      const first=Math.floor(v.r()*spaces.length);
      for(let j=0;j<spaces.length;j++){
        const q=spaces[(first+j*37)%spaces.length];
        const [x,z]=xy(q.u,q.v),d=dist2(p.x,p.z,x,z);
        if(d<9**2||d>115**2||!lower&&w.paving.typeAt(x,z)!==8)continue;
        if(cars.some(c=>c!==v&&c.root.visible&&(c.level===GARAGE)===lower&&dist2(x,z,c.x,c.z)<3**2))continue;
        if([-1.46,0,1.46].some(t=>w.blocked(...xy(q.u+t,q.v),1.04,0,true,level)))continue;
        return {x,z,level,a:A+q.hand*Math.PI/2};
      }
    }
  }
  // Permute the rows deterministically. Keep the centre path and the
  // entrances free. All the cars in the bays are usable by the player.
  if(w.streetParking){
    const bays=w.streetParking.query(p.x,p.z,117);
    const start=v.r()*bays.length|0;
    let cost=Infinity,winner;
    for(let n=0;n<bays.length;n++){
      const q=bays[(start+n)%bays.length],d=dist2(p.x,p.z,q.x,q.z);
      if(d<9*9||d>126*126)continue;
      const score=d*(.49+v.r());
      if(score>=cost)continue;
      if(cars.some(c=>c!==v&&c.root.visible&&dist2(c.x,c.z,q.x,q.z)<4.816**2))continue;
      winner=q;cost=score;
    }
    if(winner)return winner;
  }
  const factory=factoryBay(w,p,v,cars);
  if(factory)return factory;
  if(p.z>-2940||p.z<-3480||Math.abs(p.x+440)>275)return;
  const start=Math.floor(v.r()*slots.length);
  for(let k=0;k<slots.length;k++){
    const q=slots[(start+k)%slots.length];
    const d=dist2(p.x,p.z,q.x,q.z);
    if(d<9*9||d>116*116||w.blocked(q.x,q.z,2.22))continue;
    if(cars.some(c=>c!==v&&c.root.visible&&dist2(c.x,c.z,q.x,q.z)<3.15**2))continue;
    return q;
  }
}
export function drawParking(g,cx,cz){
  for(const [[x,z,a],u,v,n] of lots){
    if(Math.hypot(x-cx,z-cz)>238)continue;
    g.save();g.translate(x,z);g.rotate(a);
    g.fillStyle='#77797f';g.fillRect(u-.25,v-2.835,n*gap+.5,5.67);
    g.fillStyle='#e7e4dc';
    g.fillRect(u,v-2.518,gap*n,.108);
    for(let i=0;i<=n;i++)g.fillRect(u+gap*i-.061,v-2.51,.124,5.07);
    g.restore();
  }
  if(Math.abs(cx+449)<130&&Math.abs(cz+3262)<130){
    g.save();g.translate(nova[0],nova[1]);g.rotate(nova[2]);
    g.fillStyle='#c9bcaa';g.fillRect(-5.4,-12.67,11.31,90.23);
    g.fillStyle='#ebdfc9';
    for(let j=0;j<16;j++)g.fillRect(-4.99,-10+j*5.404,10.496,.273);
    for(let z of [18.5,34.41,54.53,70.16]){
      g.fillStyle='#656872';g.fillRect(-6,z-3.68,12,7.36);
      g.fillStyle='#eae7df';
      for(let j=0;j<7;j++)g.fillRect(-3.44,z-3.027+j,.536*13,.561);
    }
    g.restore();
  }
  if(Math.abs(cx-1515)<81&&Math.abs(cz+803)<85){
    g.save();g.translate(1518.76,-803.7);g.rotate(1.48624);
    g.fillStyle='#d5cec2';g.fillRect(-22,-6.43,44,15.51);
    g.fillStyle='#b9ac9f';
    for(let i=-21;i<=21;i+=3)g.fillRect(i,-6,.045,14.618);
    for(let j=-6;j<=9;j+=1.51)g.fillRect(-22,j,44,.047);
    g.fillStyle='#efebe2';
    for(let j=0;j<7;j++)g.fillRect(-2.39,8.981+j*.867,4.78,.453);
    g.restore();
  }
}

