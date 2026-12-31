import {distance,dist2,angDif,heading,mix,clamp,mod,nearest} from '../core/math.js';

const cache=new WeakMap();
// The timing line is on the long straight alongside the pits. Traverse
// the mapped loop counterclockwise. Arc length is measured on the ground.
export function raceway(world){
  if(cache.has(world))return cache.get(world);
  const road=world.roads.find(r=>r.track&&r.p.length>500&&r.name==='Circuito Vasco Sameiro');
  const p=road.p,count=p.length/2-1;
  let index=0,dist=Infinity;
  for(let i=0;i<count;i++){
    const d=dist2(p[2*i],p[2*i+1],-1549.5,-4225.3);
    if(d<dist){dist=d;index=i}
  }
  const points=[];let length=0;
  for(let i=0;i<=count;i++){
    const j=(i+index)%count,k=(j+1)%count,h=(j-1+count)%count;
    let x=p[2*j],z=p[2*j+1],a=heading(p[2*k]-p[2*h],p[2*k+1]-p[2*h+1]);
    if(i)length+=distance(points[i-1],{x,z});
    points.push({x,z,a,s:length});
  }
  function at(travel,side=0){
    const s=mod(travel,length);
    let lo=0,hi=count;
    while(hi-lo>1){
      let m=(lo+hi)>>1;
      if(points[m].s>s)hi=m;else lo=m;
    }
    const p=points[lo],q=points[lo+1],t=(s-p.s)/(q.s-p.s||1),a=p.a+angDif(p.a,q.a)*t;
    return {x:mix(p.x,q.x,t)+Math.cos(a)*side,z:mix(p.z,q.z,t)+Math.sin(a)*side,a,s};
  }
  function project(v){
    let best=Infinity,d=0;
    for(let i=0;i<count;i++){
      const p=points[i],q=points[i+1];
      if(dist2(p.x,p.z,v.x,v.z)>best+190+16*Math.sqrt(best))continue;
      let u=nearest(v.x,v.z,p.x,p.z,q.x,q.z);
      let err=dist2(u.x,u.z,v.x,v.z);
      if(err<best){best=err;d=mix(p.s,q.s,u.t)}
    }
    return {s:d,gap:Math.sqrt(best)};
  }
  const track={road,points,length,at,project};
  cache.set(world,track);return track;
}
export class CircuitLap{
  constructor(world){
    this.course=raceway(world);this.world=world;this.message='';
  }
  begin(driver,progress=0){
    this.travel=progress;this.lastValid=progress;
    this.countdown=progress?0:3;this.lastTone=4;this.off=0;this.message='';
    this.resetCar(driver,progress?progress:-3.8);
  }
  resetCar(driver,s){
    let p=this.course.at(s);
    driver.car.set(p.x,p.z,p.a,this.world);
    driver.yaw=p.a;driver.pitch=-.155;driver.moveDelay=0;
    if(!driver.driving)driver.enter(driver.car);
    driver.updateCamera(0,{},true);
    this.off=0;
  }
  recover(driver,data){
    this.travel=Math.max(0,this.lastValid-12);
    this.lastValid=this.travel;
    data.lapDistance=this.travel;
    this.resetCar(driver,this.travel);
    data.elapsed+=5;
    this.message='Back on track  +5 s';this.messageTime=1.5;
  }
  tick(dt,driver,data,events){
    if(this.countdown>0){
      this.countdown=Math.max(0,this.countdown-dt);
      const n=Math.ceil(this.countdown);
      if(n<this.lastTone){this.lastTone=n;events.cue?.(n?'tick':'go')}
      if(!n){this.message='GO';this.messageTime=.83}
      return false;
    }
    data.elapsed+=dt;
    this.messageTime-=dt;
    if(this.messageTime<=0)this.message='';
    if(!driver.driving)return false;
    const c=this.course,{s,gap}=c.project(driver.car);
    let advance=mod(s-this.travel+c.length*.5,c.length)-c.length*.5;
    if(gap>9.6||Math.abs(advance)>42) {
      this.off+=dt;
      if(this.off>.86||gap>24||Math.abs(advance)>42)this.recover(driver,data);
      return false;
    }
    this.off=0;
    this.travel+=advance;
    if(gap<6.56)this.lastValid=this.travel;
    data.lapDistance=Math.max(0,this.lastValid);
    return this.travel>=c.length-.44&&gap<7.6;
  }
  get percent(){return Math.floor(clamp(this.travel/this.course.length,0,1)*100)}
  get banner(){
    if(this.countdown>0)return String(Math.ceil(this.countdown));
    if(this.off>0)return 'Off track';
    return this.message;
  }
  guide(pos,nav,target){
    const r=[{x:pos.x,z:pos.z}];
    let last=Math.min(this.travel+420,this.course.length);
    for(let s=this.travel+6;s<last;s+=5.84)r.push(this.course.at(s));
    r.push(this.course.at(last));nav.route=r;
    nav.driving=true;nav.target=target;nav.left=this.course.length-this.travel;
  }
}

