import {inside} from './district.js'
import type {Walls} from './walk.js'
import {bearing,site} from './crossing.js'
export type Floor=(x:number,z:number)=>number
export interface Input {free?:(x:number,z:number,a:number)=>boolean;throttle:number;steering:number;brake:boolean}
export interface Spec {w:number;len:number;front:number;rear:number;tyre:number;top:number}
export const start={x:-300.95,z:-83.23,a:Math.atan2(43.1,4.5)}
export const drives=[
  {...start,name:'Praça Municipal',id:474},
  {x:-719.01,z:342.5,a:Math.atan2(-1.5,210),name:'Rua do Caires',id:20611},
  {x:658.84,z:-381.6,a:Math.atan2(-4.3,-141.1),name:'Rua de Santa Margarida',id:5971},
  {x:-612.1,z:602.32,a:Math.atan2(305.1,17.5),name:'Rua Comendador Santos da Cunha',id:336},
  {x:862.97,z:234,a:Math.atan2(-55.8,107),name:'Avenida 31 de Janeiro',id:6926},
  {...site(-65,.25),a:bearing,name:'João XXI · underpass',id:5002}
]
const tick=1/120
const clamp=(x:number,limit:number)=>Math.max(-limit,Math.min(limit,x))
function approach(x:number,target:number,amount:number){
  return x+clamp(target-x,amount)
}

export class Car {
  x=start.x
  z=start.z
  a=start.a
  speed=0
  steer=0
  braking=false
  blocked=false
  private remainder=0
  constructor(readonly spec:Spec){}

  // Five overlapping discs cover the cabin and rounded bumpers.
  fits(walls:Walls,x=this.x,z=this.z,a=this.a){
    const span=(this.spec.len-this.spec.w)/2+.14
    for(let i=-2;i<=2;i++){
      const X=x+Math.sin(a)*span*i/2,Z=z-Math.cos(a)*span*i/2
      if(!inside(X,Z,1)||!walls.clear({x:X,z:Z})) return false
    }
    return true
  }

  update(dt:number,input:Input,walls:Walls,floor:Floor){
    this.remainder+=Math.min(.1,dt)
    while(this.remainder+1e-10>=tick){
      this.remainder-=tick
      this.step(input,walls,floor)
    }
  }

  private step({throttle,steering,brake,free}:Input,walls:Walls,floor:Floor){
    const v=this.speed,abs=Math.abs(v)
    const {front,rear,top}=this.spec
    const wheelbase=front+rear
    const sn=Math.sin(this.a),cs=Math.cos(this.a)
    const slope=(floor(this.x+front*sn,this.z-front*cs)-floor(this.x-rear*sn,this.z+rear*cs))/wheelbase
    this.steer=approach(this.steer,steering*.56/(1+.007*abs*abs),tick*(steering?1.65:2.6))
    this.braking=brake||throttle*v<0
    if(this.braking) this.speed=approach(v,0,(brake?10:7.8)*tick)
    else {
      const motor=throttle*(throttle<0?3.2:5.1)*(1-abs/top)
      const driven=v+(motor-9.81*slope)*tick
      this.speed=throttle===0&&abs<.05?0:Math.max(-7,approach(driven,0,(.42+.006*v*v)*tick))
    }
    // Kinematic bicycle with a lateral acceleration limit. Integrate the
    // rear axle and transform back to the model centre after turning.
    const ds=this.speed*tick
    const curvature=clamp(Math.tan(this.steer)/wheelbase,8/Math.max(1,this.speed**2))
    const da=ds*curvature
    const a=this.a+da
    const x=this.x+ds*Math.sin(this.a+da/2)+rear*(Math.sin(a)-sn)
    const z=this.z-ds*Math.cos(this.a+da/2)-rear*(Math.cos(a)-cs)
    this.blocked=!this.fits(walls,x,z,a)||(free!==undefined&&!free(x,z,a))
    if(this.blocked){
      // Resolve the remaining gap on impact. Otherwise a blocked fast step
      // can be followed by smaller accelerating steps in the same frame.
      if(Math.abs(ds)>.0001){
        let lo=0,hi=1
        for(let i=0;i<14;i++){
          const t=(lo+hi)/2
          const X=this.x+(x-this.x)*t,Z=this.z+(z-this.z)*t,A=this.a+da*t
          if(this.fits(walls,X,Z,A)&&(!free||free(X,Z,A))) lo=t
          else hi=t
        }
        this.x+=(x-this.x)*lo
        this.z+=(z-this.z)*lo
        this.a+=da*lo
      }
      this.speed=0
      return
    }
    this.x=x
    this.z=z
    this.a=a
  }
}
