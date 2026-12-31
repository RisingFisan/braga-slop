import {extents,rect,dist2,dSegment2,rng,hash,TAU} from '../core/math.js';
import {inCentre} from './spatial.js';
import {byTracks} from './sites/incline.js';
import {arealInOpenCut} from './sites/areal.js';

// A sloped bank has no support at upper street height. Keep this scenery
// rule distinct from the narrower road opening used for player movement.
export function hasPropGround(w,x,z){
  return !w.hydro?.at(x,z)&&!w.infra?.openCut(x,z)&&!arealInOpenCut(x,z);
}

// Physical details of the small objects which share the street mesh. A prop
// collider is a short vertical prism: a polygon footprint with a top height
// above its own ground. Destructible props also carry the momentum needed to
// knock them apart, in kilogram metres per second.
export const PROP_KINDS={
  avenueLamp:{r:.245,h:8.2,mass:320,strength:Infinity,material:'stone'},
  streetLight:{r:.2,h:7,mass:160,strength:Infinity,material:'metal'},
  lanternPost:{r:.135,h:4.15,mass:130,strength:Infinity,material:'metal'},
  gardenScreen:{w:1.9,d:1.04,h:3.37,mass:450,strength:Infinity,material:'metal'},
  tree:{r:.22,h:4.5,mass:800,strength:Infinity,material:'wood'},
  lamp:{r:.12,h:7.5,mass:160,strength:Infinity,material:'metal'},
  classicLamp:{r:.23,h:4.5,mass:260,strength:Infinity,material:'metal'},
  bench:{w:1.94,d:.62,h:.92,stand:.54,mass:65,strength:1300,destructible:true,material:'wood'},
  stoneBench:{w:.54,d:2.4,h:.49,stand:.49,mass:900,strength:Infinity,material:'stone'},
  stoneStepSeat:{w:3.53,d:.67,h:.512,stand:.512,mass:1100,strength:Infinity,material:'stone'},
  stoneLowSeat:{w:3.59,d:.8,h:.25,stand:.25,mass:800,strength:Infinity,material:'stone'},
  picnicTable:{w:2.3,d:1.8,h:.8,stand:.8,mass:90,strength:1500,material:'metal'},
  cafeTable:{w:.76,d:1.74,h:.86,stand:.77,mass:18,strength:450,material:'wood'},
  binoculars:{w:.7,d:.7,h:1.9,stand:1.9,mass:70,strength:Infinity,material:'metal'},
  playFrame:{w:2.6,d:2.6,h:2.9,mass:250,strength:Infinity,material:'wood'},
  fitnessFrame:{w:8.3,d:2.0,h:2.6,mass:600,strength:Infinity,material:'metal'},
  fitnessBars:{w:3.4,d:1.6,h:1.3,stand:1.3,mass:200,strength:Infinity,material:'metal'},
  bin:{r:.21,h:.92,mass:16,strength:180,destructible:true,material:'metal'},
  recycling:{w:.9,d:.95,h:1.35,mass:75,strength:1500,destructible:true,material:'plastic'},
  postBox:{r:.28,h:1.45,mass:85,strength:1900,destructible:true,material:'metal'},
  charger:{w:.6,d:.45,h:1.85,mass:170,strength:Infinity,material:'metal'},
  atm:{w:.68,d:.45,h:1.4,mass:210,strength:Infinity,material:'metal'},
  bollard:{r:.15,h:.85,mass:75,strength:Infinity,material:'metal'},
  shelter:{w:3.99,d:1.55,h:2.65,mass:900,strength:Infinity,material:'metal'},
  trafficSignal:{r:.177,h:6.5,mass:260,strength:Infinity,material:'metal'},
  sign:{r:.09,h:2.9,mass:22,strength:Infinity,material:'metal'},
  fountain:{r:1.7,h:1.1,mass:3000,strength:Infinity,material:'stone'},
  planter:{r:.5,h:.9,mass:55,strength:900,destructible:true,material:'clay'},
  parasol:{r:.08,h:2.9,mass:10,strength:Infinity,material:'metal'},
  rack:{w:.78,d:.95,h:.9,mass:30,strength:2000,material:'metal'},
};

const TREE_EXCLUSIONS=[
  [349,383,1047,1078],[410,441,927,967],[479,505,926,956],[903,923,-127,-105],[1271,1301,-281,-263],
  [948,957,795,813],[2320,2368,-1142,-1109],[2120,2153,-1071,-1030],[2223,2244,-1007,-985],
];
export function treeAllowed(w,x,z,scale){
  if(x< -730&&x> -1491&&z>124&&z<2210){
    const clearance=2.2+scale*2.35;
    for(const e of w.segments.query(x,z,clearance)){
      if(e.road.kind===11&&dSegment2(x,z,e.ax,e.az,e.bx,e.bz)<clearance**2)return false;
    }
  }
  for(const [x0,x1,z0,z1] of TREE_EXCLUSIONS)if(x>x0&&x<x1&&z>z0&&z<z1)return false;
  if(w.onHospitalDeck(x,z))return false;
  return true;
}
export function pointTree(p){
  const {x:X,z:Z}=p.display||p;
  if(p.customTree)return null;
  if(Math.abs(X+3330)<19&&Math.abs(Z+4870)<13)return null;
  if(dist2(X,Z,900,1347)<28*28)return null;
  if(byTracks(X,Z,19))return null;
  if(dist2(X,Z,209,199)<9.55*9.55)return null;
  if(Math.abs(X+75)<31&&Math.abs(Z+152)<27)return null;
  if(Math.abs(X-3910)<80&&Math.abs(Z+510)<14)return null;
  const r=rng(hash(p.x*7,p.z*17));
  const name=p.kind===1?'pine':'tree'+Math.floor(r()*4);
  return {name,scale:p.treeScale??(.78+r()*.59),a:r()*TAU};
}

const treeNames=new Set(['pine','cypress']);
export function canonicalProp(name){
  if(!name)return null;
  if(treeNames.has(name)||name.startsWith('tree'))return 'tree';
  if(name==='classic')return 'classicLamp';
  return PROP_KINDS[name]?name:null;
}
// Props are reconstructed deterministically from several data sources, so the
// key uses a 5 cm grid. Two registrations of the same physical object then
// resolve to one collider and one destruction state.
export function propKey(kind,x,z){
  return kind+'@'+Math.round(x*20)+','+Math.round(z*20);
}
function footprint(x,z,r,scale,n=8){
  const out=[];
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n;
    out.push(x+Math.cos(a)*r*scale,z+Math.sin(a)*r*scale);
  }
  return out;
}
export function makeProp(kind,x,y,z,{a=0,scale=1,baked=false}={}){
  const spec=PROP_KINDS[kind];
  if(!spec)return null;
  const r=(spec.r||0)*scale,w=(spec.w||0)*scale,d=(spec.d||0)*scale;
  const ring=w&&d?rect(x,z,w,d,a):footprint(x,z,Math.max(.04,r),1);
  const box=extents(ring),height=(spec.h||1)*scale;
  const stand=(spec.stand??spec.h??1)*scale;
  return {
    ...box,kind,key:propKey(kind,x,z),x,y,z,a,scale,baked,
    radius:r,halfW:w?w*.5:undefined,halfD:d?d*.5:undefined,
    bound:Math.hypot(w*.5||r,d*.5||r),height,top:y+height,standY:y+stand,
    mass:spec.mass||1,strength:spec.strength??Infinity,
    destructible:!!spec.destructible&&!baked,material:spec.material||'metal',
    rings:[ring],active:true,destroyed:false,
  };
}
// Every street fixture generated by addresses.js, plus the mapped point
// features and cycle stands. Landmark batches add their own records when they
// stream in, so this list is the stable base of the object collider index.
export function worldPropRecords(w){
  const out=[];
  const ok=(x,z)=>hasPropGround(w,x,z);
  const add=(kind,x,y,z,opts)=>{
    const canonical=canonicalProp(kind);
    if(canonical&&ok(x,z)&&(canonical!=='tree'||treeAllowed(w,x,z,opts.scale)))out.push([canonical,x,y,z,opts]);
  };
  for(const list of w.furniture?.cells.values()||[])for(const q of list){
    const y=Number.isFinite(q.y)?q.y:w.floor(q.x,q.z,null);
    if(q.kind==='bus'){
      if(q.shelter){
        const c=Math.cos(q.a),s=Math.sin(q.a);
        const x=q.x+c*1.914,z=q.z+s*1.914;
        if(ok(x,z))out.push(['shelter',x,y,z,{a:q.a}]);
      }
      add('sign',q.x,y,q.z,{a:q.a});
    }else if(q.kind==='tree'||q.kind==='pine'){
      add('tree',q.x,w.height(q.x,q.z),q.z,{a:q.a,scale:q.scale||1});
    }else add(q.kind,q.x,y,q.z,{a:q.a,scale:q.ref?.id==='circular'&&(q.kind==='lamp'||q.kind==='classic')?1.215:q.scale||1});
  }
  for(const list of w.points?.cells.values()||[])for(const p of list){
    if(p.display===false)continue;
    const {x,z}=p.display||p;
    if(p.kind===0||p.kind===1){
      const tree=pointTree(p);
      if(tree)add('tree',x,w.height(x,z),z,tree);
    }
    else if(p.kind===2)add(inCentre(x,z)?'classic':'lamp',x,w.floor(x,z,null),z,{a:p.a||0});
    else if(p.kind===7){
      const a=w.nearestRoad(x,z,{maxKind:4,limit:32})?.segment.dir||0;
      add('bench',x,w.floor(x,z,null),z,{a});
    }else if(p.kind===8){
      if(dist2(x,z,406,1011)<=67*67||inCentre(x,z)||Math.abs(x-3900)<=85)continue;
      add('fountain',x,w.floor(x,z,null),z,{a:0});
    }
  }
  for(const list of w.stands?.cells.values()||[])for(const q of list){
    add('rack',q.x,w.floor(q.x,q.z,null),q.z,{a:q.a});
  }
  return out;
}
