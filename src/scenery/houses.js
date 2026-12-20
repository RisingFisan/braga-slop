import {localStyle} from './avenues.js';
import {frontOnRoad,storeSign,apartmentFace} from './frontages.js';
import earcut from 'earcut';
import {stamp,hasModel} from '../render/models.js';
import {S} from '../render/surfaces.js';
import {UV_SCALE} from '../render/scale.js';
import {FEATURE_LOD} from './lod.js';
import {tint} from '../render/geometry.js';
import {clamp,rng,choose,inside,mix,hash,TAU} from '../core/math.js';

const pastels=[0xf1dfbd,0xeee7d2,0xfbedd4,0xeccd8b,0xf4b064,0xeca78b,0xf1d3bb,0xfff2d4,0xd78a6d,0xf4ebd0,0x9ec3c7,0xf4ecd8,0xf5e3c9,0xcacbab,0xe6b55e,0xdec6aa];
const modern=[0xf3ebdd,0xe4ddcc,0xf0f0ea,0xdab595,0xf8eddf,0xe3dbc9,0xddd4c6,0xc6cdc8];
const roofs=[0xe47a48,0xdd7044,0xe79060,0xd86a44,0xd15637,0xe78b59,0xde7e57,0xe16842];
const wood=[0x304741,0x414c47,0x345360,0x405e60,0x66544a,0x555f4a,0x6a3b2b,0x413b32];
const shopColors=[0x283e43,0x164844,0x8c362a,0x3e382f,0x163754,0x2a4d47,0x6d4636];
const select={
  446995764:[0xbe4933,S.stucco,0xf0dfbb,0],
  104692153:[0xffefd7,S.rust,0xbdab91,10],
  446995765:[0xf6e6c6,S.rust,0xb7aa9c,-1],
  473728916:[0xe8c071,S.stucco,0xf9eed6,1],
  1257535612:[0xfff4df,S.stucco,0xa99d8b,7],
  1257535613:[0xfaf2d7,S.stucco,0xafa38c,5],
  446995813:[0x9ebfc5,S.stucco,0xffefd1,2],
  446995810:[0xf7edd7,S.blue,0xe2d6c1,4],
  473728935:[0xefc184,S.stucco,0xf3e7d2,11],
  1257535634:[0xf3e8cd,S.blue,0xe4d6c1,8],
};
export function sign(b,x,y,z,w,h,id,col=0xffeed4){
  b.panel(x,y,z,w,h,col,S.sign,.997,.057,.0015,(15-id)/16+.003);
}
export function flag(b,x,y,z,scale=1){
  const base=[x,y,z],tip=[x,y+1.15*scale,z+1.48*scale];
  b.beam(base,tip,.043,.043,0x3b4146);
  b.ell(...tip,.052,.052,.052,0xe4bd6d,6,4);
  flagCloth(b,base,tip,1.32*scale);
}
export function flagCloth(b,base,tip,width,color=0xffffff,tex=S.flag){
  // The hoist runs down the shaft. Both the folds and shader wind vanish at u=0.
  const dy=tip[1]-base[1],dz=tip[2]-base[2],length=Math.hypot(dy,dz);
  const up=dy/length,out=dz/length;
  const at=(u,v)=>{
    const along=.08+(1-v)*width*2/3,across=u*width;
    return [tip[0]+.09*across*Math.sin(7*u),
      tip[1]-along*up-across*out,tip[2]-along*out+across*up];
  };
  let bottom=at(0,0),top=at(0,1);
  for(let i=1;i<=8;i++){
    const u=i/8,lo=at(u,0),hi=at(u,1);
    b.face(bottom,lo,hi,top,color,tex,[(i-1)/8,0,u,0,u,1,(i-1)/8,1]);
    bottom=lo;top=hi;
  }
}
export function capRoof(b,h,col,tex,y) {
  let pts=[],holes=[];
  for(let ring of h.rings){
    if(pts.length)holes.push(pts.length/2);
    pts.push(...ring);
  }
  const f=earcut(pts,holes);
  for(let i=0;i<f.length;i+=3){
    const j=f[i]*2,k=f[i+1]*2,l=f[i+2]*2;
    const a=pts[j],c=pts[k],e=pts[l],d=pts[j+1],g=pts[k+1],m=pts[l+1];
    const u0=UV_SCALE.flatRoof;
    b.tri([a,y,d],[e,y,m],[c,y,g],col,tex,[a/u0,d/u0,e/u0,m/u0,c/u0,g/u0]);
  }
}
function tiledRoof(b,h,col,y,lod,r,low){
  const p=h.rings[0];
  let len=0,dx=0,dz=1;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    let x=p[i]-p[j],z=p[i+1]-p[j+1],L=x*x+z*z;
    if(L>len){len=L;dx=x;dz=z}
  }
  let sc=1/Math.sqrt(len);dx*=sc;dz*=sc;
  let min=Infinity,max=-Infinity,left=Infinity,right=-Infinity;
  for(let i=0;i<p.length;i+=2){
    let u=p[i]*dx+p[i+1]*dz,v=-p[i]*dz+p[i+1]*dx;
    min=Math.min(min,u);max=Math.max(max,u);left=Math.min(left,v);right=Math.max(right,v);
  }
  const depth=right-left,rise=clamp(depth*.208,.48,2.7),v=(right+left)*.5;
  let r0=min+Math.min(depth*.36,(max-min)*.39),r1=max-(r0-min);
  let a=[r0*dx-v*dz,y+rise,r0*dz+v*dx],m=[r1*dx-v*dz,y+rise,r1*dz+v*dx];
  if(h.rings.length>1||h.size>34||p.length>26||!inside(a[0],a[2],h.rings)||!inside(m[0],m[2],h.rings)){
    capRoof(b,h,col,S.roof,y);
    return;
  }
  let h0=(r0+r1)*.5;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    let P=[p[j],y,p[j+1]],Q=[p[i],y,p[i+1]];
    let u=P[0]*dx+P[2]*dz,uu=Q[0]*dx+Q[2]*dz;
    let f=u<h0?a:m,s=uu<h0?a:m;
    const d=Math.hypot(P[0]-Q[0],P[2]-Q[2]),offset=f===a?r0:r1;
    let sh=(offset-u)*(uu>u?1:-1);
    const ru=UV_SCALE.roof.u,rv=UV_SCALE.roof.v;
    let uv=[0,0,d/ru,0,(sh+Math.abs(r1-r0))/ru,depth/rv,sh/ru,depth/rv];
    if(f===s)b.tri(P,Q,s,col,S.roof,[0,0,d/ru,0,d/(ru*2),depth/rv]);
    else b.face(P,Q,s,f,col,S.roof,uv);
  }
  if(lod<=FEATURE_LOD.roofProps){
    // Roof clutter uses its own RNG stream so window and balcony draws stay
    // identical between LOD levels.
    const rd=rng(hash(h.seed,7731)+Math.round(len*7));
    if(lod===0&&!low&&r1-r0>.25){
      b.tube([a,m],.118,tint(col,.93),10);
      const n=Math.ceil((r1-r0)/.4);
      for(let k=1;k<n;k++){
        const u=r0+(r1-r0)*k/n;
        const at=(t,j)=>[(u+t)*dx-(v+j)*dz,y+rise+.12,(u+t)*dz+(v+j)*dx];
        b.face(at(-.018,-.064),at(-.018,.064),at(.018,.064),at(.018,-.064),tint(col,.74));
      }
    }else b.beam(a,m,.18,.18,tint(col,.9));
    if(rd()>.36){
      b.box(a[0],a[1]-.12,a[2],.69,1.71,.76,0xe3c7a6,S.stucco);
      b.box(a[0],a[1]+.76,a[2],.87,.15,.92,0xb25b38);
    }
    if(h.size>12&&rd()>.55){
      // A second stack keeps long roofs from reading as one extruded ridge.
      const q=[mix(a[0],m[0],.63),mix(a[1],m[1],.63),mix(a[2],m[2],.63)];
      b.box(q[0],q[1]-.09,q[2],.54,1.28,.61,tint(0xd8bfa1,.96),S.stucco);
      b.box(q[0],q[1]+.57,q[2],.7,.13,.72,0xa95438);
    }
    if(rd()>.58){
      // Thin television aerial on the ridge; visible mainly in silhouette.
      const q=rd()>.5?a:m;
      const y=q[1]+.86;
      b.cyl(q[0],y-.43,q[2],.017,.023,1.71,0x4b4f4c,5);
      for(let i=0;i<4;i++)b.box(q[0],y+.08+i*.19,q[2],.52-i*.07,.021,.018,0x4b4f4c);
      b.box(q[0],y+.08,q[2],.018,.021,.39,0x4b4f4c);
    }
  }
}

function shutters(b,x,y,w,h,shade) {
  for(let s of [-1,1]){
    let u=x+s*(w*.5+.35);
    b.panel(u,y,.066,.46,h*1.04,shade);
    for(let i=0;i<8;i++)b.panel(u,y+h*(i-3.5)/8,.074,.376,.028,tint(shade,1.36));
  }
}
export function balcony(b,x,y,width,deep=.57,flowers=false){
  const rail=0x293034;
  b.moulding(x,y-.05,deep*.48,width+.16,.17,deep+.17,0xcabcaa,.023,S.stone);
  b.box(x,y+.91,deep,width,.055,.064,rail);
  b.panel(x,y+.18,deep,width,.06,rail);
  b.panel(x,y+.72,deep,width,.038,rail);
  for(let s of [-1,1]){
    b.box(x+s*width*.5,y+.91,deep*.5,.054,.06,deep,rail);
    b.box(x+s*width*.5,y+.45,deep,.045,.93,.045,rail);
    b.box(x+s*width*.5,y+.45,deep*.45,.032,.88,.032,rail);
    if(hasModel('corbel_small')){
      b.in(x+s*width*.39,y,0,0,()=>stamp(b,'corbel_small',0xb7aa9c,S.stone,1,1,deep/.56));
    }else b.beam([x+s*width*.4,y-.53,.06],[x+s*width*.4,y-.13,deep*.8],.12,.12,0xb3a38e);
  }
  const n=Math.max(6,Math.round(width/.147));
  for(let j=1;j<n;j++){
    const u=x+width*(j/n-.5);
    b.panel(u,y+.45,deep,.028,.89,rail);
    if(!(j%2)){
      const z=deep+.016;
      for(const side of [-1,1]){
        const v=u+side*.062;
        b.face([u,y+.315,z],[v,y+.47,z],[v,y+.503,z],[u,y+.351,z],rail);
        b.face([v,y+.47,z],[u,y+.642,z],[u,y+.678,z],[v,y+.503,z],rail);
      }
    }
  }
  if(flowers){
    b.moulding(x-.08,y+.75,deep+.105,.79,.19,.23,0xcb633c);
    for(let i=0;i<5;i++){
      const u=x-.36+i*.158;
      b.ell(u,y+.9,deep+.14,.148,.13,.142,i%2?0x47702d:0x5c8831,5,3);
      b.ell(u+.024,y+.97-i%2*.035,deep+.21,.09,.078,.084,i%2?0xe3343b:0xf46d5b,5,3);
    }
  }
}
function window(b,style,x,y,w,h,f,lod,r){
  const {trim,green,modern,shutter,balconies}=style;
  let value=r();
  let pane=(!modern&&value>.73)?S.sash:value>.26?S.window:S.darkWindow;
  let addBalcony=balconies&&f>0&&f<4&&w>1;
  if(lod===0){
    // Projected lintel shade, recessed sash and carved stone surround.
    b.panel(x+.065,y-.09,.019,w+.38,h+.42,tint(trim,.56));
    b.panel(x,y,.031,w+.34,h+.34,trim,S.stone);
    b.panel(x,y,.036,w+.09,h+.09,0x292527);
    b.panel(x,y,.045,w,h,0xffffff,pane);
    b.moulding(x,y+h/2+.135,.106,w+.46,.138,.248,tint(trim,1.09));
    b.moulding(x,y-h/2-.135,.10,w+.42,.13,.30,tint(trim,1.05));
    if(!style.low){
      // Sash depth and partial blinds break up identical rows of windows.
      if(!modern){
        b.box(x,y,.079,.04,h,.056,tint(trim,.89));
        b.box(x,y+h*.137,.08,w,.043,.053,tint(trim,.93));
        if(value>.54&&value<.734){
          const drop=(.12+(value-.54)*2.12)*h;
          b.panel(x,y+(h-drop)*.5,.057,w*.982,drop,tint(trim,.82),S.blind);
        }
      }
      // Splayed stone reveals catch light on opposite sides of the pane.
      for(const side of [-1,1]){
        const inner=x+side*w*.5,outer=inner+side*.075;
        const top=y+side*(h*.5+.066),bottom=2*y-top;
        b.face([inner,bottom,.046],[outer,bottom,.171],[outer,top,.171],[inner,top,.046],tint(trim,.82),S.stone);
        b.panel(outer+side*.037,y,.171,.075,h+.132,trim,S.stone);
      }
    }
    if(shutter)shutters(b,x,y,w,h,green);
    if(addBalcony){
      const flowers=(hash(Math.round(x*73+w*11),f*17+5)&255)>128;
      if(style.low){
        const W=w+.62,k=y-h/2-.2;
        b.box(x,k-.05,.22,W,.17,.552,0xc3b9a7);
        b.panel(x,k+.827,.49,W,.066,0x243240);
        b.panel(x,k+.265,.49,W,.063,0x243240);
        for(let i=0;i<8;i++)b.panel(x+(i/7-.5)*W,k+.447,.492,.035,.8,0x243240);
        if(flowers){
          b.panel(x,k+.724,.521,.78,.16,0xbd5030);
          b.panel(x,k+.859,.515,.821,.17,0x467c32);
          for(let i=-1;i<=1;i++)b.panel(x+i*.259,k+.918,.536,.133,.122,0xee4238);
        }
      }else balcony(b,x,y-h/2-.2,w+.62,.55,flowers);
    }
  }else{
    if(lod===1)b.panel(x,y,.028,w+.33,h+.32,trim);
    b.panel(x,y,.056,w,h,0xffffff,pane);
    if(addBalcony&&!style.low&&lod<=FEATURE_LOD.balcony){
      // Simplified balcony slab and rail panel, matching the block frontages
      // that keep their balconies through the mid LOD.
      const k=y-h*.5-.2,reach=style.low?.5:.55,W=w+.62;
      b.box(x,k-.05,reach*.49,W,.17,reach+.1,0xc3b9a7);
      b.panel(x,k+.47,reach*.9,W,.84,0x59676b,S.glass);
      b.panel(x,k+.9,reach*.9+.02,W,.06,0x2c363c);
    }
  }
}
function shop(b,style,width,bottom,top,r){
  const col=style.green;
  const n=Math.max(1,Math.floor((width-1)/2.45));
  const size=(width-.8)/n;
  const H=Math.max(1.75,top-bottom-.69);
  const id=style.shop;
  // Display contents follow the mapped business kind when one is recorded on
  // this building; unmapped bays use a neutral, text-free shop window.
  const kind=style.mappedKind;
  const display=kind==='bakery'||kind==='pastry'?S.bakery:
    kind==='cafe'||kind==='restaurant'||kind==='fast_food'||kind==='ice_cream'?S.cafe:
    kind==='books'||kind==='gallery'||kind==='pharmacy'||kind==='bank'?S.gallery:S.shop;
  const door=Math.floor((n-1)*.5);
  for(let i=0;i<n;i++){
    let x=(i-(n-1)*.5)*size;
    const entry=i===door&&(!style.hasDoor||width>11);
    const pane=entry?S.shopDoor:display;
    const bottomRail=entry?0:.235,wide=size-.2;
    b.panel(x,bottom+H*.5,.075,size-.06,H+.18,col);
    b.panel(x,bottom+(H+bottomRail)*.5,.094,wide,H-bottomRail-.035,i%2?0xfffefa:0xfff5ec,pane,1);
    b.box(x-size*.5,bottom+H*.5,.109,.13,H+.18,.2,style.trim);
    b.box(x,bottom+H*.5,.134,.07,H,.092,col);
    b.box(x,bottom+H*.794,.121,wide,.064,.08,col);
    if(entry){
      style.hasDoor=true;
      for(let s of [-1,1]){
        const u=x+s*.127;
        b.box(u,bottom+1.113,.2,.04,.45,.046,0xe6bc74);
        for(let l of [-1,1])b.box(u,bottom+1.114+l*.19,.16,.045,.04,.1,0xcca862);
      }
      b.box(x,bottom+.043,.209,wide+.09,.096,.52,0xc0ad99,S.ashlar);
    }else{
      b.box(x,bottom+.216,.14,wide,.116,.21,tint(col,1.21));
      for(let s of [-1,1])b.panel(x+s*wide*.25,bottom+.115,.139,wide*.444,.128,tint(col,.72));
    }
  }
  b.box(0,top-.333,.148,width-.36,.57,.23,col);
  if(style.mappedKind==='pharmacy'&&!style.hasSign){
    b.box(-width*.34,top-.3,.293,.48,.16,.09,0x51c584);
    b.box(-width*.34,top-.3,.3,.16,.48,.09,0x51c584);
  }
  const W=Math.min(width-.71,1.8+style.shop%5*.35);
  if(!style.hasSign&&!(style.corner&&width<7.5)){
    if(style.generic)storeSign(b,id,top-.329,width,col);
    else sign(b,0,top-.333,.267,W,W/(.60*17.49),id);
    style.hasSign=true;
  }else if(width>4){
    b.panel(0,top-.339,.267,width-.74,.021,0xd4bf90);
    for(let i of [-1,0,1])b.ell(i*.19,top-.339,.273,i===0?.077:.042,i===0?.099:.053,.033,0xd4bf90,8,4);
  }
  if(style.awning&&width>3.5){
    let l=Math.min(8,width)-.52;
    const c=style.awning===1?0xfef5df:col,t=style.awning===1?S.canopy:0;
    b.face([-l/2,top-1,1.3],[l/2,top-1,1.3],[l/2,top-.59,.18],[-l/2,top-.59,.18],c,t,[0,0,l/1.82,0,l/1.82,.9,0,.9]);
    b.panel(0,top-1.10,1.3,l,.21,tint(c,.87),t,l/1.82);
    for(let s of [-1,1])b.beam([s*l*.49,top-1.5,.1],[s*l*.49,top-1,1.3],.038,.038,0x574e44);
  }
}


// Height of an abutting solid at a probe point, used to tell fully hidden
// party walls from walls that rise above, or stand beside, their neighbours.
function solidHeight(w,x,z){
  let best=0;
  for(const c of w.colliders.query(x,z,.12)){
    if(c.height>best&&inside(x,z,c.rings))best=c.height;
  }
  return best;
}
function faceCoverage(w,x,z,floor,top,a,L){
  const nx=-Math.sin(a),nz=Math.cos(a),tx=Math.cos(a),tz=Math.sin(a);
  const N=clamp(Math.round(L/2.2),3,18),open=[],coverTop=[];
  let free=0,full=0;
  for(let s=0;s<N;s++){
    const u=L*((s+.5)/N-.5),px=x+tx*u,pz=z+tz*u;
    let bh=0;
    for(const d of [.34,.68]){
      const qx=px+nx*d,qz=pz+nz*d;
      bh=Math.max(bh,solidHeight(w,qx,qz));
    }
    const rel=bh-floor;
    if(bh<=0){free++;open.push(true);coverTop.push(0);}
    else{
      open.push(false);coverTop.push(rel);
      if(rel>=top-floor-.4)full++;
    }
  }
  return {N,open,coverTop,free,hidden:full===N};
}
function coverageAt(cov,u,L){
  const t=clamp((u/L+.5)*cov.N-.5,0,cov.N-1),i=Math.floor(t),k=Math.min(cov.N-1,i+1),f=t-i;
  const a=cov.open[i]?0:cov.coverTop[i],b=cov.open[k]?0:cov.coverTop[k];
  return {open:cov.open[i]&&cov.open[k],top:a+(b-a)*f};
}
// Reduced-detail treatment for an exposed party/occluded wall: plinth, string
// courses, simple windows and a few service doors or vents where the wall is
// actually open to view.
function partyWall(b,h,style,L,floor,ground,height,lo,cover,site,r,pcol,lod){
  const trim=style.trim,top=height,base=clamp(ground+.73,.52,1.66);
  b.box(0,top-.15,.06,L+.1,.21,.21,tint(trim,.94));
  b.box(0,top+.01,.11,L+.24,.12,.32,h.roof?tint(style.roof,.9):tint(trim,.88));
  const pbot=Math.min(-1.15,lo);
  b.panel(0,(pbot+base)*.5,.012,L,base-pbot,tint(pcol,1.06),S.ashlar,L/UV_SCALE.ashlar.u,(base-pbot)/UV_SCALE.ashlar.v);
  b.box(0,base,.038,L,.12,.16,tint(trim,.91));
  const bays=clamp(Math.round(L/3.4),1,12),dx=L/bays;
  const rows=Math.max(1,h.floors||1),pitch=h.height/rows;
  const W=Math.min(dx*.44,1.05),H=Math.min(pitch*.46,1.42);
  for(let j=0;j<bays;j++){
    const u=-L*.5+(j+.5)*dx,cov=coverageAt(cover,u,L),rel=cov.top;
    if(rel>=top-.25)continue;
    const key=Math.floor(r()*113)+j*17;
    // Ground floor: service door, small barred window or vent.
    if(rel<1.05&&L>=1.9){
      const gd=site?clamp(site.at(u),ground-1.6,ground+.9):ground;
      const kind=key%7;
      if(kind<2&&L>=3.1){
        const dw=Math.min(1.02,dx*.58),dh=2.06;
        if(!lod){
          b.panel(u,gd+dh*.5,.042,dw+.3,dh+.28,trim,S.stone);
          b.box(u,gd+dh+.16,.12,dw+.44,.16,.28,tint(trim,.94));
        }
        b.panel(u,gd+dh*.5-.03,.068,dw,dh,0x3f4e53);
        b.panel(u,gd+dh*.5+.32,.086,dw-.26,.78,0x596b70,S.darkWindow);
        b.box(u+ .21,gd+1.0,.11,.05,.19,.07,0xb5a578);
        b.box(u,gd+.03,.16,dw+.32,.11,.46,0x9f988a,S.granite);
      }else if(kind<5){
        b.panel(u,gd+1.13,.02,W+.3,H+.55,trim,S.stone);
        b.panel(u,gd+1.13,.036,W+.14,H+.36,tint(trim,.7));
        b.panel(u,gd+1.13,.052,W,H,0xffffff,kind%2?S.darkWindow:S.sash);
        if(!lod)b.box(u,gd+1.13-H*.5-.13,.09,W+.34,.11,.2,tint(trim,1.04));
      }else{
        b.box(u,Math.max(gd+2.0,1.5),.03,W*1.15,.52,.1,0x8b9291);
        for(let k=-1;k<=1;k++)b.panel(u,Math.max(gd+2.0,1.5)+k*.15,.042,W,0.045,0x5e6868);
      }
    }
    for(let f=(rel>1.05?0:1);f<rows;f++){
      const y=ground+pitch*(f+.52);
      if(y-H*.5<rel+.12)continue;
      if(y+H*.5>top-.05)continue;
      const pane=[S.window,S.darkWindow,S.sash][(key+f)%3];
      b.panel(u,y,.026,W+.3,H+.34,trim,S.stone);
      b.panel(u,y,.036,W+.1,H+.1,0x2b2a28);
      b.panel(u,y,.047,W,H,0xffffff,pane);
      b.box(u,y+H*.5+.09,.085,W+.36,.12,.2,tint(trim,1.04));
      b.box(u,y-H*.5-.09,.08,W+.34,.11,.24,tint(trim,.97));
      if(style.shutter&&(key+f)%4===1)shutters(b,u,y,W,H,style.green);
    }
  }
  // Rainwater pipe or vent stack breaks the long blank stretches.
  if(L>6)b.cyl(L*.5-.34,(lo+top)*.5-.3,.13,.045,.045,top-lo+.2,0x666a66,6);
}
function wall(b,w,h,lod,style,L,floor,ground,outer,i,site,cover) {
  const {color,tex,trim,modern,roof}=style;
  const hidden=!!cover&&cover.hidden;
  const party=!!cover&&!hidden&&cover.free<cover.N;
  const useTex=party&&(tex===S.blue||tex===S.rust||tex===S.roof)?S.stucco:tex;
  const useCol=party?((tex===S.blue||tex===S.rust)&&!style.partyColor?0xefe4d2:style.partyColor??color):color;
  const gLo=site?Math.min(site.gLo,ground):ground;
  let height=h.height+ground,lo=h.parts?ground+4.269:Math.min(-2.8,h.ground-floor-2.5,gLo-1.5);
  const c=tint(useCol,.73);
  const stone=useTex===S.granite||useTex===S.ashlar;
  let H=height-lo;
  const uS=useTex===S.blue||useTex===S.rust?UV_SCALE.tile:stone?UV_SCALE.ashlar.u:UV_SCALE.stucco;
  const vS=useTex===S.blue||useTex===S.rust?UV_SCALE.tile:stone?UV_SCALE.ashlar.v:UV_SCALE.stucco;
  b.panel(0,(lo+height)*.5,0,L+0.016,H,[c,c,useCol,useCol],useTex,L/uS,H/vS);
  if(lod>=3||L<1.46||h.type===7||!outer)return;
  const r=rng(h.seed+i*91);
  const rd=rng(hash(h.seed+i*91,9137));
  const rs=rng(hash(h.seed+i*91,3331));
  if(hidden)return;
  if(party){
    partyWall(b,h,style,L,floor,ground,height,lo,cover,site,r,useCol,lod);
    return;
  }
  let rows=h.floors;
  if(h.type===5)rows=2;
  const pitch=h.height/rows;
  const gap=h.type===3?4.65:modern?3.1:2.68;
  const n=clamp(Math.round(L/gap),1,lod===0?18:12),dx=L/n;
  let W=Math.min(dx*.57,modern?2.1:1.26),Y=Math.min(pitch*.53,1.71);
  let shopFront=style.shop!==-1&&L>3.32&&L<19&&pitch>2.65&&height>2.9;
  const named=h.fronts?.has(i);
  if(h.parts||named)shopFront=false;
  const exposed=style.generic&&lod<2&&L>=3.25&&(shopFront||style.gallery!==undefined||style.address)&&frontOnRoad(b,w,style,L,h);
  if(style.generic&&!exposed)shopFront=false;
  if(style.gallery!==undefined&&L>3.055){
    if(shopFront&&lod===0)shop(b,style,L,Math.min(.03,ground),Math.max(3,ground+pitch-.06),rs);
    apartmentFace(b,w,h,style,L,lod,ground,outer,i,named||shopFront&&!lod,exposed);
    return;
  }
  if(lod===0&&!h.parts) {
    if(!style.low&&!modern&&L>4.25){
      const x=L*.5-.087;
      b.tube([[-x,height-.079,.34],[x,height-.079,.34]],.064,0x595c5a,7);
      b.tube([[x,height-.071,.34],[x,height-.25,.324],[x,height-.45,.11],
        [x,ground+.34,.11],[x,ground+.24,.219]],.046,0x565654,7);
      for(let y=ground+.58;y<height-.4;y+=2.63)b.cyl(x,y,.111,.056,.056,.036,0x383939,7);
    }
    b.box(0,height-.15,.095,L+.22,.22,.33,trim,S.stone);
    b.box(0,height+.014,.16,L+.35,.133,.46,h.roof?tint(roof,.9):tint(trim,.89));
    const base=clamp(ground+.73,.52,1.66);
    const pbot=Math.min(-1.4,lo);
    b.panel(0,(pbot+base)*.5,.012,L,base-pbot,trim,S.ashlar,L/UV_SCALE.ashlar.u,(base-pbot)/UV_SCALE.ashlar.v);
    // String course at the plinth head, interrupted at ground-floor doors and windows.
    if(shopFront&&lod===0){
      // The shopfront carries its own surround and sills.
    }else if(named){
      b.box(0,base,.04,L,.12,.17,tint(trim,.91));
    }else{
      const gaps=[],doorW=Math.min(1.62,dx*.68);
      if(L>=2.1){const x=dx*(1-n)/2;gaps.push([x-doorW*.5-.33,x+doorW*.5+.33]);}
      else if(L>1.86){const x=dx*(1-n)/2;gaps.push([x-W*.5-.23,x+W*.5+.23]);}
      if(L>1.86)for(let j=L>=2.1?1:0;j<n;j++){
        if(ground+Y<height){const x=dx*(j-(n-1)/2);gaps.push([x-W*.5-.23,x+W*.5+.23]);}
      }
      gaps.sort((a,b)=>a[0]-b[0]);
      let cursor=-L*.5;
      for(const [a,d] of gaps){
        const lo=Math.max(-L*.5,a),hi=Math.min(L*.5,d);
        if(lo>cursor+.02)b.box((cursor+lo)*.5,base,.04,lo-cursor,.12,.17,tint(trim,.91));
        cursor=Math.max(cursor,hi);
      }
      if(cursor<L*.5-.02)b.box((cursor+L*.5)*.5,base,.04,L*.5-cursor,.12,.17,tint(trim,.91));
    }
    for(let s of [-1,1]){
      b.box(s*(L/2-.133),height/2-.2,.044,.27,height+.34,.135,tint(trim,1.03),S.stone);
      if(!modern&&L>4)b.cyl(s*(L/2-.29),height/2,.151,.038,.038,height+.46,0x64584d,6);
    }
    if(!modern)for(let f=1;f<rows;f++){
      b.box(0,ground+f*pitch-.07,.035,L,.105,.17,tint(trim,1.04));
    }
    if(!modern&&L>3.4&&rd()>.34){
      // Dark rainwater goods break up the rendered wall and read correctly
      // from the pavement, especially on the long historic terraces.
      b.box(0,height-.055,.12,L+.1,.085,.17,0x626460);
      for(const s of [-1,1])if(rd()>.43)b.cyl(s*(L*.5-.09),(lo+height)*.5,.145,.036,.036,height-lo,0x666a66,6);
    }
    if(shopFront)shop(b,style,L,Math.min(.03,ground),Math.max(3,ground+pitch-.06),rs);
    if((h.id===446995764||rd()>.927)&&L>4&&L<15&&rows>1){
      // Mount on the wall beside the last window, clear of balcony planters.
      flag(b,n>1?L/2-dx:(L+W)/4,pitch+ground+.77,0);
    }
  } else if(lod===1){
    b.panel(0,height-.17,.078,L,.19,trim);
  }
  if(h.type===4&&!h.parts) {
    if(L>2.15){
      b.panel(0,1.1,.04,Math.min(3.21,L-.34),2.27,style.green);
      if(!lod)for(let k=0;k<8;k++)b.panel(0,.35+k*.24,.05,Math.min(3,L-.4),.024,tint(style.green,.77));
    }
    return;
  }
  for(let f=h.parts?Math.max(1,Math.floor(4.05/pitch)):(named||shopFront&&lod===0)?1:0;f<Math.min(rows,14);f++){
    for(let j=0;j<n;j++){
      const x=dx*(j-(n-1)/2);
      let base=ground+pitch*f;
      if(f===0&&j===0&&L>=2.1){
        let doorW=Math.min(1.62,dx*.68);
        let doorH=clamp(pitch*.73+ground,1.95,3.8);
        // Door datum follows the local kerb height along sloped frontages.
        const gd=site?clamp(site.at(x),ground-1.8,ground+pitch*.32):0;
        if(!lod){
          b.panel(x,gd+doorH/2-.25,.044,doorW+.4,doorH+.93,trim,S.stone);
          b.box(x,gd+doorH+.18,.155,doorW+.56,.18,.35,tint(trim,.95));
        }
        b.panel(x,gd+doorH*.5-.18,.071,doorW,doorH+.36,0xffffff,S.door);
        b.box(x,gd+.02,.16,doorW+.3,.1,.42,0xa39b8c,S.granite);
      }else if(L>1.86){
        const tall=(style.balconies&&f>0)?1.21:1;
        const gd=f===0&&site?clamp(site.at(x),ground-1.6,ground+pitch*.32):0;
        const wy=base+gd+pitch*(tall>1?.463:.53);
        if(wy+Y*tall*.5<height)window(b,style,x,wy,W,Y*tall,f,lod,r);
      }
    }
  }
}

// Deterministic house/frontage palette shared by the street LODs, the aerial
// roofscape and the distant skyline so the same building keeps its colour,
// trim and roof type at every distance.
function makeStyle(w,h,r,applyLocal,low=false,compact=false){
  const modern=(!h.centre&&(h.floors>3||h.type===3||h.size>23));
  const historic=h.type===5||h.type===7;
  const preset=select[h.id];
  let tex=historic?S.granite:!modern&&h.centre&&r()>.79?(r()<.83?S.blue:S.rust):S.stucco;
  let color=historic?0xcbbaa4:tex!==S.stucco?0xfffdf3:choose(r,modern?modernColors():pastels);
  let trim=modern?0xe6e1d7:choose(r,[0xb9ab98,0xb7a890,0xffefd7,0xe9dbc4,0xc3aea1]);
  if(preset)[color,tex,trim]=preset;
  const shopId=preset?preset[3]:(h.centre&&!historic&&r()<.59?Math.floor(r()*10):-1);
  let style={color,tex,trim,modern,shop:shopId,roof:choose(r,roofs),
    green:choose(r,shopId!==-1?shopColors:wood),shutter:!modern&&r()>.64,balconies:(!!preset||r()>.55)&&!historic,
    awning:h.id===473728916?2:h.id===446995764?1:preset?0:r()>.53?(r()>.4?1:2):0};
  if(h.id===473728916)style.corner=true;
  if(h.type===3){style.shop=-1;style.balconies=false}
  if(h.id===1257535612){style.tex=S.blue;style.color=0xfffdf3;style.trim=0xf5ebd7}
  if(h.type===4){style.tex=S.stucco;style.shop=-1}
  if(applyLocal)localStyle(w,h,style,preset,historic);
  if(h.style)Object.assign(style,h.style);
  style.low=compact||low&&!preset;
  style.preset=!!preset;
  return style;
}
export function appearance(w,h){
  if(h.exteriorModel&&h.block){
    const o=h.block;
    return {color:o.wall??0xe6e1d5,trim:o.trim??0xdfddd5,tex:o.tex??S.stucco,
      roofCol:o.roof||0xaaa79f,pitched:!!o.pitch,kind:'block'};
  }
  if(h.store){
    const style=h.store.style||{},warm=style.name==='BURGER KING'||style.name==="McDonald’s";
    const lidl=/LIDL|ALDI/.test(style.name||'');
    return {color:warm?0x544e42:lidl?0xdddddc:0xe9e5d7,trim:style.base||0x252c34,
      tex:warm?S.brick:S.stone,roofCol:0xaaa79f,pitched:false,kind:'store'};
  }
  const style=makeStyle(w,h,rng(h.seed),true);
  return {color:style.color,trim:style.trim,tex:style.tex,roofCol:style.roof,
    pitched:!!h.roof,kind:h.exteriorModel?'model':'house'};
}
export function house(b,w,h,lod,low=false,compact=false) {
  if(h.special)return;
  const r=rng(h.seed);
  const style=makeStyle(w,h,r,!compact||lod<2,low,compact);
  // Mapped businesses attached to this building provide the only shop
  // lettering; generic houses get a neutral text-free frontage.
  if(w.stores){
    for(const p of w.stores.query(h.x,h.z,h.size*.62+4)){
      if(p.h!==h)continue;
      style.mappedKind=p.s.kind;
      style.mappedName=p.style?.name||p.s.name;
      break;
    }
  }
  const top=h.ground+h.height;
  if(h.parts&&lod<3){
    capRoof(b,h,tint(style.trim,.66),S.granite,h.ground+4.27);
    for(let section of h.parts)for(let ring of section){
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        let X=ring[j],Z=ring[j+1],x=ring[i],z=ring[i+1];
        const L=Math.hypot(X-x,Z-z);
        if(L<.01)continue;
        b.in((x+X)*.5,h.ground,(z+Z)*.5,Math.atan2(Z-z,X-x),()=>{
          b.panel(0,.633,0,L,7.274,tint(style.trim,.878),S.granite,L/2.39,3.044);
          if(!lod)b.box(0,4.223,0,L,.161,.206,style.trim);
        });
      }
    }
  }
  if(h.roof)tiledRoof(b,h,style.roof,top,lod,r,low||compact);
  else capRoof(b,h,h.exterior?.roof||tint(style.trim,.76),S.stucco,top);
  for(let p of h.rings){
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      // The footprint rings wind CCW in (east,south). Local +Z points out.
      const ax=p[i],az=p[i+1],bx=p[j],bz=p[j+1],L=Math.hypot(ax-bx,az-bz);
      if(L<.01)continue;
      let x=(ax+bx)/2,z=(az+bz)/2;
      if(lod===3){
        b.face([ax,h.ground-3,az],[bx,h.ground-3,bz],[bx,top,bz],[ax,top,az],tint(style.color,.87));
        continue;
      }
      const a=Math.atan2(bz-az,bx-ax);
      const ca=Math.cos(a),sa=Math.sin(a);
      const hA=w.height(ax,az),hB=w.height(bx,bz),hM=w.height(x,z);
      const hQ1=w.height(x-L*.25*ca,z-L*.25*sa),hQ2=w.height(x+L*.25*ca,z+L*.25*sa);
      const floor=hM,gLo=Math.min(hA,hB,hM,hQ1,hQ2)-floor;
      const site={gLo,at:u=>w.height(x+u*ca,z+u*sa)-floor};
      const cover=lod<2&&L>1.4?faceCoverage(w,x,z,floor,top,a,L):null;
      b.in(x,floor,z,a,()=>wall(b,w,h,lod,style,L,floor,h.ground-floor,true,i,site,cover));
    }
  }
}
function modernColors(){return modern}

