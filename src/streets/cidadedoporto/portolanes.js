// EN 14 · Porto Road. Offsets in metres from the source centre line,
// positive on the right looking along the way (usually towards the city).
import {parallelLines,trace,roadPoint,stencil,divider} from '../../scenery/roadpaint.js';
import {ASPHALT,CHANNEL} from '../../world/paving.js';
import {clamp,mix} from '../../core/math.js';
const two=(t,r,left,right,both=true)=>parallelLines(t,r,[
  ...(both?[[-.157,.13],[.157,.13]]:[[0,.137]]),left,right
]);
const left=[-3.18,.117],right=[3.18,.117];
const outerLeft=[-3.183,.123,3.041,2.127],outerRight=[3.183,.123,3.041,2.127];
const shoulder=new Set([9823,12503,13442,8394]);
const centre=new Set([12331,12399,806]);
const doors=new Set([7426,20517,13608,10273,20518,7427,10276,10277,10278,20521,10279,8364,8363]);
const inside=(tile,x,z)=>x>=tile.x&&x<tile.x+96&&z>=tile.z&&z<tile.z+96;

function decal(tile,r,s,offset,sign,paint){
  const p=roadPoint(r,s);
  const x=p.x+Math.cos(p.dir)*offset,z=p.z+Math.sin(p.dir)*offset;
  if(!inside(tile,x,z)||tile.w.infra.openCut(x,z))return;
  const k=tile.paving.typeAt(x,z,tile.cell);
  if(k!==ASPHALT&&k!==CHANNEL)return;
  if(tile.cell.ramps.some(q=>Math.hypot(q.x-x,q.z-z)<q.half+2.25))return;
  paint(stencil(tile,x,z,p.dir+(sign<0?Math.PI:0)));
}
function arrow(t,r,s,offset,sign=1,turn=0,ahead=true){
  if(t.lod>=2)return;
  decal(t,r,s,offset,sign,({rect,path,tri})=>{
    rect(0,-1.088,.209,2.527);
    if(ahead){
      rect(0,.558,.209,.773);
      tri([-.574,.93],[0,2.265],[.574,.93]);
    }
    if(turn){
      path([0,-.441],[.446*turn,.214],.214);
      path([.442*turn,.216],[.724*turn,.216],.215);
      tri([.66*turn,.707],[1.423*turn,.217],[.66*turn,-.27]);
    }
  });
}
function yieldRamp(t,r,s,u,span){
  if(t.lod>=2)return;
  decal(t,r,s,u,1,({rect,path})=>{
    for(let i=0;i<5;i++)rect((i-2)*span/5,.906,.711*span/5,.238);
    path([-.916,-.424],[.916,-.424],.146);
    for(let k of [-1,1])path([.908*k,-.412],[0,-2.36],.146);
  });
}
function hatch(t,r,first,last,centre,width,spacing,phase=0){
  // Set each bar in the local tangent frame. The first and last bars stop
  // inside the boundary lines, also where the road changes direction.
  for(let s=first+spacing*.5+phase;s<last-.39;s+=spacing){
    decal(t,r,s,centre,1,({path,pos})=>{
      const half=width*.448,run=width*.377;
      const A=pos(-half,-run),B=pos(half,run);
      for(const q of [A,B]){
        const k=t.paving.typeAt(q[0],q[2]);
        if(k!==ASPHALT&&k!==CHANNEL||t.w.infra.openCut(q[0],q[2]))return;
      }
      path([-half,-run],[half,run],.42);
    });
  }
}

function portoLines(t,r){
  const id=r.index,L=trace(r).length;
  if(r.flags&8)return;
  if(r.flags&6||id===8336||id===8343)return;
  if(r.flags&1){
    // Separate 1-lane branches approaching the tunnel and flyover share
    // short tapers. Keep the centre of those merge areas free of crossing
    // lines, and the yield marks back from the circulation lanes.
    if(id===8337){parallelLines(t,r,[[1.54,.114]]);return}
    if(id===8335){parallelLines(t,r,[[-1.558,.123]]);arrow(t,r,17,0);return}
    if(id===20982){parallelLines(t,r,[[-1.558,.123]]);return}
    if(id===8342){parallelLines(t,r,[[3.171,.116],[0,.128,3.071,4.522]]);arrow(t,r,L-15,1.671,1,1);return}
    if(id===8331||id===1401||id===8360)return;
    if(id===1411||id===8346||id===8361||id===8358||id===8357){
      if(id===8346||id===8361||id===8357)yieldRamp(t,r,L-6.377,0,2.746);
      return;
    }
    if(id===8350){yieldRamp(t,r,L-5.217,-1.58,2.949);yieldRamp(t,r,L-5.217,1.58,2.949);return}
    if(id===8333||id===7226||id===8332){
      parallelLines(t,r,[[-3.134,.132],[0,.129,3.05,4.632],[3.177,.122,2.994,2.112]]);
      if(id===8333)arrow(t,r,11.311,-1.59);
      if(id===7226){
        arrow(t,r,L-16.395,-1.558);
        arrow(t,r,L-16.395,1.652,1,1);
      }
      return;
    }
    return divider(t,r);
  }
  if(centre.has(id)){
    parallelLines(t,r,[[-4.873,.135],[-1.436,.139],[1.436,.139],[4.873,.135]]);
    hatch(t,r,id===806?1.856:0,L,0,2.777,3.367);
    return;
  }
  if(shoulder.has(id)){
    const edge=[-5.477,.123];
    if(id===8394){
      two(t,r,[-3.416,.111],[3.654,.111]);
      // Mark the approach to the turning lane, opening from the west.
      arrow(t,r,23.743,-1.903,-1,-1);
      arrow(t,r,52.651,-1.839,-1,-1);
      return;
    }
    const a=0,b=id===13442?L-24:L;
    two(t,r,[-3.157,.131],[3.184,.128],true);
    if(id!==13442)parallelLines(t,r,[edge]);
    if(id===12503)hatch(t,r,1.62,L-1.6,-4.334,2.278,2.972);
    if(id===13442)hatch(t,r,a+1.153,b,-4.334,2.296,3.096);
    if(id===9823)hatch(t,r,3.403,L-8.061,-4.335,2.287,3.175);
    return;
  }
  if(id===8393||id===13443){
    const shift=id===13443?-.565:0;
    parallelLines(t,r,[[-4.67,.139],[-1.535+shift,.132,2.43,2.036],
      [1.594+shift,.139],[4.675,.134]]);
    if(id===8393){
      for(const s of [12.447,36.572]){
        arrow(t,r,s,-3.172,-1);
        arrow(t,r,s,0,-1,-1,false);
      }
    }
    return;
  }
  if(id===9825||id===9826||id===8392){two(t,r,outerLeft,right);return}
  if(r.kind<3&&r.lanes===2){
    two(t,r,doors.has(id)?outerLeft:left,[13608,10273,20520].includes(id)?outerRight:right);
    return;
  }
  divider(t,r);
}
export function portoLanes(w){
  for(const r of w.roads){
    if(r.name!=='Rua Cidade do Porto'||r.laneMarkings||r.index===3020)continue;
    if(Math.max(r.p[1],r.p.at(-1))<939)continue;
    r.laneMarkings=portoLines;
    if(centre.has(r.index)){
      r.streetSides=[5.29,5.29];
      r.trafficOffset=3.116;
    }else if(shoulder.has(r.index))r.streetSides=[5.854,4.086];
    else if(r.index===8393)r.trafficOffset=3.129;
    // Keep the planted rows mapped by OSM. Add avenue trees on the
    // planted side only, leaving the broad dealership driveways visible.
    r.plantedSide=(z,side)=>{
      if(z<985)return side===1;
      if(z<1147)return true;
      if(z<1208)return false;
      if(z<1351)return side===1;
      if(z<1568)return false;
      if(z<1678)return side===1;
      if(z<1924)return false;
      if(z<1974)return side===-1;
      if(z<2076)return false;
      if(z<2217)return side===-1;
      return false;
    };
  }
}

