export const tools={
  select:'Select',pan:'Pan',room:'Room',wall:'Wall',door:'Door',window:'Window',
  desk:'Desk',furniture:'Furniture',stairs:'Stairs',note:'Note',pen:'Pen',box:'Box select'
};
const sizes={room:[5,4],wall:[4,.2],door:[1,.2],window:[2,.2],desk:[1.5,.75],
  furniture:[2,1],stairs:[2,3],note:[.5,.5]};
export const isLine=kind=>['wall','door','window'].includes(kind);
export const floor=name=>({name,notes:'',items:[],removed:[]});
export function blank(){
  return {
    format:'braga-critical-office/v1',guide:2,
    coordinates:'Game hall metres before criticalFrame. Centres x right, z down. turn = clockwise quarter turns. w and d include turn, before optional clockwise angle in radians. Main floor entrance at (10.62, 20.2).',
    floors:[floor('Main floor'),floor('Lower floor'),floor('Upper meeting rooms')]
  };
}

// Read only known fields. A malformed import must leave the current draft intact.
export function readPlan(text){
  const data=JSON.parse(text),plan=blank();
  function check(valid){
    if(!valid)throw Error('Invalid Critical Manufacturing reference.');
  }
  function string(value,max){
    check(typeof value==='string'&&value.length<=max);
    return value;
  }
  check(data?.format===plan.format&&Array.isArray(data.floors)&&data.floors.length>=2);
  plan.guide=data.guide??1;
  check(plan.guide===1||plan.guide===2);
  plan.floors=data.floors.map(f=>{
    check(Array.isArray(f.items));
    const sources=new Set();
    function source(key){
      check(/^[A-Za-z]+@-?[\d.]+,-?[\d.]+$/.test(string(key,100))&&!sources.has(key));
      sources.add(key);
      return key;
    }
    const removed=f.removed===undefined?[]:f.removed.map(source);
    return {name:string(f.name,50),notes:string(f.notes,5000),removed,items:f.items.map(item=>{
      const {kind,x,z,w,d,turn,approx,label,notes}=item;
      check((kind==='pen'||Object.hasOwn(sizes,kind))&&typeof kind==='string');
      check([x,z,w,d].every(Number.isFinite)&&w>0&&d>0&&Math.max(Math.abs(x),Math.abs(z),w,d)<=10000);
      check([0,1,2,3].includes(turn)&&typeof approx==='boolean');
      const clean={kind,x,z,w,d,turn,approx,label:string(label,80),notes:string(notes,5000)};
      if(kind==='pen'){
        check(item.source===undefined&&item.copyOf===undefined);
        check(Array.isArray(item.points)&&item.points.length>0&&item.points.every(p=>
          Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=.5)));
        clean.points=item.points;
      }
      if(item.angle!==undefined){
        check(Number.isFinite(item.angle)&&Math.abs(item.angle)<=Math.PI);
        clean.angle=item.angle;
      }
      if(item.source!==undefined)clean.source=source(item.source);
      if(item.copyOf!==undefined){
        check(!clean.source&&/^[A-Za-z]+$/.test(string(item.copyOf,40)));
        clean.copyOf=item.copyOf;
      }
      return clean;
    })};
  });
  return plan;
}

export const round=n=>Math.round(n*1000)/1000;
// Original game objects use millimetres. Remove tiny round-off on a
// reverse turn so untouched originals stay out of the exported changes.
const precise=n=>Math.abs(n-round(n))<1e-8?round(n):Math.round(n*1e9)/1e9;
export const snap=(n,enabled)=>enabled?Math.round(n*4)/4:round(n);
export function extent({x,z,w,d,angle=0}){
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const dx=(w*c+d*s)/2,dz=(d*c+w*s)/2;
  return [x-dx,z-dz,x+dx,z+dz];
}
export function enclosed(items,indices,[left,top,right,bottom]){
  return indices.filter(i=>{
    const [l,t,r,b]=extent(items[i]);
    return l>=left&&t>=top&&r<=right&&b<=bottom;
  });
}
export function translate(items,indices,dx,dz,from=items){
  for(const i of indices){
    items[i].x=precise(from[i].x+dx);
    items[i].z=precise(from[i].z+dz);
  }
}
// Store points relative to the original box so resizing and rotating a
// stroke never resamples it. A tap produces one point in a small box.
export function stroke(path){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(const {x,z} of path){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z);
  }
  const x=(l+r)/2,z=(t+b)/2,w=Math.max(.1,r-l),d=Math.max(.1,b-t);
  const unit=n=>Math.round(n*1e6)/1e6;
  return {kind:'pen',x:precise(x),z:precise(z),w:precise(w),d:precise(d),
    turn:0,approx:false,label:'Pen',notes:'',points:path.map(p=>[unit((p.x-x)/w),unit((p.z-z)/d)])};
}

// Test the line itself, leaving the inside of a loop selectable.
export function onStroke(item,p,tolerance){
  const {w,d,turn,points}=item;
  const q=pivot({x:item.x,z:item.z,angle:turn*Math.PI/2},p,true);
  const x=q.x-item.x,z=q.z-item.z;
  let a,b;
  for(const [u,v] of points){
    const c=u*(turn%2?d:w),e=v*(turn%2?w:d);
    if(a===undefined){a=c;b=e}
    const dx=c-a,dz=e-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    if(Math.hypot(x-a-t*dx,z-b-t*dz)<=tolerance)return true;
    a=c;b=e;
  }
  return false;
}
export function create(kind,start,end){
  let [w,d]=sizes[kind],{x,z}=start,turn=0;
  if(end&&kind!=='note'){
    const dx=end.x-x,dz=end.z-z;
    if(isLine(kind)){
      if(Math.abs(dx)>=Math.abs(dz)){
        x+=dx/2;w=Math.abs(dx);turn=dx<0?2:0;
      }else{
        z+=dz/2;d=Math.abs(dz);w=.2;turn=dz<0?3:1;
      }
    }else{
      x+=dx/2;z+=dz/2;w=Math.abs(dx);d=Math.abs(dz);
    }
  }
  return {kind,x:round(x),z:round(z),w:Math.max(.1,round(w)),d:Math.max(.1,round(d)),
    turn,approx:false,label:tools[kind],notes:''};
}
// Turn a pointer into the item's axes, or a handle back into hall coordinates.
export function pivot(item,p,inverse=false){
  if(!item.angle)return p;
  const a=inverse?-item.angle:item.angle,c=Math.cos(a),s=Math.sin(a);
  const x=p.x-item.x,z=p.z-item.z;
  return {x:item.x+x*c-z*s,z:item.z+x*s+z*c};
}
export function resize(item,handle,p){
  p=pivot(item,p,true);
  const next={...item};
  for(const [axis,size,side] of [['x','w',handle.x],['z','d',handle.z]]){
    if(!side)continue;
    const fixed=item[axis]-side*item[size]/2;
    next[size]=Math.max(.1,round((p[axis]-fixed)*side));
    next[axis]=round(fixed+side*next[size]/2);
  }
  const centre=pivot(item,next);
  return {...next,x:round(centre.x),z:round(centre.z)};
}
export function handles({kind,turn}){
  if(kind==='note')return [];
  if(isLine(kind))return [-1,1].map(s=>turn%2?{x:0,z:s}:{x:s,z:0});
  return [-1,1].flatMap(x=>[-1,1].map(z=>({x,z})));
}
export function rotate(item){
  [item.w,item.d]=[item.d,item.w];
  item.turn=(item.turn+1)%4;
}

export function selectionFrame(items,indices){
  if(indices.length===1)return items[indices[0]];
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const i of indices){
    const [l,t,r,b]=extent(items[i]);
    left=Math.min(left,l);top=Math.min(top,t);
    right=Math.max(right,r);bottom=Math.max(bottom,b);
  }
  return {x:(left+right)/2,z:(top+bottom)/2,w:right-left,d:bottom-top};
}

export const radians=Math.PI/180;
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const orientation=item=>wrap(item.turn*Math.PI/2+(item.angle??0));

// Use the original positions on every pointer event. Keep the existing
// quarter-turn representation for R and apply free angles in its local frame.
export function rotateSelection(items,indices,delta=Math.PI/2,from=items,frame=selectionFrame(from,indices)){
  const axis={x:frame.x,z:frame.z,angle:delta};
  const turns=Math.round(delta/(Math.PI/2));
  const quarterTurn=Math.abs(delta-turns*Math.PI/2)<1e-12;
  for(const i of indices){
    const original=from[i],{x,z}=pivot(axis,original);
    const item=items[i]={...original,x:precise(x),z:precise(z)};
    if(item.kind==='note')continue;
    if(quarterTurn){
      for(let n=(turns%4+4)%4;n>0;n--)rotate(item);
    }else{
      const angle=wrap((original.angle??0)+delta);
      if(Math.abs(angle)<1e-12)delete item.angle;
      else item.angle=Math.abs(angle-round(angle))<1e-12?round(angle):angle;
    }
  }
}
