import {clamp,inside,smoothstep} from '../core/math.js';
import {GARAGE} from '../world/sites/minhocenter.js';

// A jump near a low solid either vaults over a thin one or climbs onto a thick
// one. The obstacle is measured along the direction the player is facing, and
// the far side (or the top) must be open enough to stand on. Distances are
// compared at centimetre resolution so the decision can be model checked.
export const CLIMB_REACH=1.35;
export const CLIMB_MIN_CM=110;
export const CLIMB_MAX_CM=250;
export const CLIMB_RADIUS=.31;
export const VAULT_MAX_DEPTH_CM=80;
export const MANTLE_MIN_DEPTH_CM=80;
export const CLIMB_MIN_HEIGHT=CLIMB_MIN_CM/100;
export const CLIMB_MAX_HEIGHT=CLIMB_MAX_CM/100;
export const VAULT_MAX_DEPTH=VAULT_MAX_DEPTH_CM/100;
export const MANTLE_MIN_DEPTH=MANTLE_MIN_DEPTH_CM/100;
const STEP=.072;
// 0 = no climb, 1 = vault, 2 = mantle. Integer centimetres.
export const climbKind=(heightCm,depthCm)=>
  heightCm<CLIMB_MIN_CM?0:heightCm>CLIMB_MAX_CM?0:depthCm<VAULT_MAX_DEPTH_CM+1?1:depthCm>MANTLE_MIN_DEPTH_CM-1?2:0;
// Lifecycle predicates used by the controller and model checked in
// verification/climb.mjs. Flags are 1/0 so the integer proof translator can
// check the guards directly.
export const climbCanStart=(active,air,swimming)=>active>0?0:air>0?0:swimming>0?0:1;
export const climbKeepsTop=mantle=>mantle>0?1:0;

function obstacleAt(colliders,x,z){
  let hit=null;
  for(const c of colliders){
    if(x<c.minX||x>c.maxX||z<c.minZ||z>c.maxZ)continue;
    if((!hit||c.height>hit.height)&&inside(x,z,c.rings))hit=c;
  }
  return hit;
}
function inBounds(w,x,z,pad=.35){
  return x>w.bounds[0]+pad&&x<w.bounds[2]-pad&&z>w.bounds[1]+pad&&z<w.bounds[3]-pad;
}

// Return a plan for the solid in front of the player. Thin walls become a
// vault when there is a clear landing beyond; thick solids become a mantle
// onto their top surface.
export function climbPlan(w,x,z,a,level=null,clear=null,approachSpeed=0){
  const dx=Math.sin(a),dz=-Math.cos(a);
  const start=w.floor(x,z,level);
  // A runner can reach a rail by the apex of the jump. Use actual velocity
  // toward it, so turning in place doesn't pull the player across the deck.
  const railReach=clamp(approachSpeed*.38+CLIMB_RADIUS+.3,CLIMB_REACH,3.2);
  const scan=railReach+VAULT_MAX_DEPTH+1.4;
  const cx=x+dx*scan*.5,cz=z+dz*scan*.5,reach=scan*.5+1.2;
  const nearby=level===GARAGE?w.minho.query(cx,cz,reach,reach):[
    ...(w.colliders?.query?.(cx,cz,reach,reach)||[]),
    ...(w.objects?.query?.(cx,cz,reach,reach)||[]),
  ];
  const colliders=nearby.filter(c=>c.active!==false&&(c.rail||Math.round(c.height*100)>=CLIMB_MIN_CM))
    .map(c=>{
      if(c.vaultY==null)return c;
      const top=typeof c.vaultY==='function'?c.vaultY(x,z):c.vaultY;
      return {...c,rail:true,height:top-start};
    });

  // Find the first run of solid ground ahead. Merely low kerbs are ignored;
  // a taller setback ends the search because the arc could not clear it.
  let first=-1,last=-1,height=0,target=null;
  for(let d=.16;d<=scan;d+=STEP){
    const px=x+dx*d,pz=z+dz*d;
    const solid=obstacleAt(colliders,px,pz);
    const edge=w.infra?.railingAt?.(px,pz,level,start,dx,dz);
    const hit=solid&&(!edge||solid.height>edge.height)?solid:edge;
    const h=hit?.height||0,cm=Math.round(h*100);
    if(first<0){
      if(cm>CLIMB_MAX_CM)return null;
      if(h>0){first=d;last=d;height=h;target=edge&&hit.rail?edge:hit}
      else if(d>railReach)return null;
      continue;
    }
    if(!h)break;
    if(cm>CLIMB_MAX_CM)return null;
    // A deck rail may touch a second rail (e.g. the viewpoint terrace).
    // Keep the passage transition even if the other rail was sampled first.
    if(edge&&target.rail)target=edge;
    last=d;
    if(h>height)height=h;
  }
  if(first<0||first>(target.rail?railReach:CLIMB_REACH))return null;

  const depth=last-first;
  // A low rail still needs enough horizontal travel to clear the body
  // radius. It can be vaulted, but never treated as a platform.
  const kind=target.rail?(depth<=VAULT_MAX_DEPTH?1:0):climbKind(Math.round(height*100),Math.round(depth*100));
  if(kind===1){
    return landing(w,colliders,x,z,dx,dz,a,level,start,first,last,height,clear,target);
  }
  if(kind===2)return mantle(w,x,z,dx,dz,a,level,start,first,last,height,clear);
  return null;
}

// A thin wall with a clear patch of ground on the far side. The feet are held
// above the top until the body clears the face, then dropped to the landing.
function landing(w,colliders,x,z,dx,dz,a,level,start,first,last,height,clear,target){
  const passage='exit' in target;
  const from=last+CLIMB_RADIUS+(passage ? .13 : .34);
  const to=last+CLIMB_RADIUS+1.39;
  for(let d=from;d<=to;d+=.08){
    const lx=x+dx*d,lz=z+dz*d;
    if(!inBounds(w,lx,lz))continue;
    if(w.contains&&!w.contains(lx,lz))continue;
    let blocked=false;
    for(let q=last+STEP;q<=d&&!blocked;q+=STEP){
      if(obstacleAt(colliders,x+dx*q,z+dz*q))blocked=true;
    }
    if(blocked)continue;
    const nextLevel=passage?target.exit:w.infra?.spawn(lx,lz,level===GARAGE?null:level)??null;
    if(passage){
      const next=w.infra.move({x:lx,z:lz,level:nextLevel},lx,lz,CLIMB_RADIUS);
      if(next.wall||next.level!==nextLevel)continue;
    }
    const water=w.water(lx,lz);
    const body=water&&target.rail&&w.hydro?.swimmable(lx,lz);
    if(water&&!body)continue;
    const ground=body?w.hydro.level(body,lx,lz):w.floor(lx,lz,nextLevel);
    const drop=target.rail&&start-ground>1.35;
    if(!drop&&start-ground>1.35)continue;
    if(ground-start>(passage?height:1.35))continue;
    if(target.rail&&w.infra?.ceiling?.(lx,lz,nextLevel,ground)<start+height+1.8)continue;
    if(w.blocked(lx,lz,CLIMB_RADIUS+.01,0,true,nextLevel))continue;
    if(clear&&clear(lx,lz,ground))continue;
    return {kind:'vault',x,z,dx,dz,a,start,first,last,height,span:d,drop,
      end:{x:lx,z:lz,d,level:nextLevel,ground}};
  }
  return null;
}

// A thick solid has room on top. Step just past its near face and finish on
// the highest low surface there, ignoring the target itself.
function mantle(w,x,z,dx,dz,a,level,start,first,last,height,clear){
  const d=first+CLIMB_RADIUS+.2;
  if(d>last-CLIMB_RADIUS*.7)return null;
  const lx=x+dx*d,lz=z+dz*d;
  if(!inBounds(w,lx,lz))return null;
  if(w.contains&&!w.contains(lx,lz))return null;
  const nextLevel=w.infra?w.infra.spawn(lx,lz,level):null;
  if(w.water(lx,lz))return null;
  if(w.blocked(lx,lz,CLIMB_RADIUS,height+.02))return null;
  if(clear&&clear(lx,lz))return null;
  const top=w.walkTop?.(lx,lz,nextLevel,CLIMB_MAX_HEIGHT);
  if(!top||Math.abs(top.c.height-height)>.03)return null;
  if(top.y-start>CLIMB_MAX_HEIGHT+.05)return null;
  return {kind:'mantle',x,z,dx,dz,a,start,first,last,height,span:d,
    end:{x:lx,z:lz,d,level:nextLevel,ground:top.y,c:top.c}};
}

// Height of the feet above the foot controller's ground at a fraction of the
// horizontal path. The lift is held over the obstacle and released into a
// quick drop on the far side.
export function vaultLift(plan,u){
  if(u<=0||u>=1)return 0;
  const peak=plan.height+.23;
  const enter=clamp(plan.first/plan.span,.02,.94);
  const exit=clamp((plan.last+CLIMB_RADIUS*.82)/plan.span,enter+.02,.97);
  if(u<enter)return peak*smoothstep(0,enter,u);
  if(u<=exit)return peak;
  return peak*(1-smoothstep(0,1,(u-exit)/(1-exit))**2);
}
