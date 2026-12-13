import {localStyle} from './avenues.js';
import {frontOnRoad,storeSign,apartmentFace} from './frontages.js';
import earcut from 'earcut';
import {S} from '../render/surfaces.js';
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
function capRoof(b,h,col,tex,y) {
  let pts=[],holes=[];
  for(let ring of h.rings){
    if(pts.length)holes.push(pts.length/2);
    pts.push(...ring);
  }
  const f=earcut(pts,holes);
  for(let i=0;i<f.length;i+=3){
    const j=f[i]*2,k=f[i+1]*2,l=f[i+2]*2;
    const a=pts[j],c=pts[k],e=pts[l],d=pts[j+1],g=pts[k+1],m=pts[l+1];
    b.tri([a,y,d],[e,y,m],[c,y,g],col,tex,[a/3,d/3,e/3,m/3,c/3,g/3]);
  }
}
function tiledRoof(b,h,col,y,lod,r){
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
    let uv=[0,0,d/2.5,0,(sh+Math.abs(r1-r0))/2.5,depth/4.5,sh/2.5,depth/4.5];
    if(f===s)b.tri(P,Q,s,col,S.roof,[0,0,d/2.5,0,d/5,depth/4.5]);
    else b.face(P,Q,s,f,col,S.roof,uv);
  }
  if(lod===0){
    b.beam(a,m,.18,.18,tint(col,.9));
    if(r()>.36){
      b.box(a[0],a[1]-.12,a[2],.69,1.71,.76,0xe3c7a6,S.stucco);
      b.box(a[0],a[1]+.76,a[2],.87,.15,.92,0xb25b38);
    }
    if(h.size>12&&r()>.55){
      // A second stack keeps long roofs from reading as one extruded ridge.
      const q=[mix(a[0],m[0],.63),mix(a[1],m[1],.63),mix(a[2],m[2],.63)];
      b.box(q[0],q[1]-.09,q[2],.54,1.28,.61,tint(0xd8bfa1,.96),S.stucco);
      b.box(q[0],q[1]+.57,q[2],.7,.13,.72,0xa95438);
    }
    if(r()>.58){
      // Thin television aerial on the ridge; visible mainly in silhouette.
      const q=r()>.5?a:m;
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
  b.box(x,y-.05,deep*.48,width+.16,.17,deep+.17,0xcabcaa,S.stone);
  b.box(x,y+.91,deep,width,.055,.064,rail);
  b.panel(x,y+.18,deep,width,.06,rail);
  b.panel(x,y+.72,deep,width,.038,rail);
  for(let s of [-1,1]){
    b.box(x+s*width*.5,y+.91,deep*.5,.054,.06,deep,rail);
    b.box(x+s*width*.5,y+.45,deep,.045,.93,.045,rail);
    b.box(x+s*width*.5,y+.45,deep*.45,.032,.88,.032,rail);
    b.beam([x+s*width*.4,y-.53,.06],[x+s*width*.4,y-.13,deep*.8],.12,.12,0xb3a38e);
  }
  const n=Math.max(6,Math.round(width/.147));
  for(let j=1;j<n;j++){
    const u=x+width*(j/n-.5);
    b.panel(u,y+.45,deep,.028,.89,rail);
    if(!(j%2))b.panel(u,y+.48,deep+.005,.066,.13,rail);
  }
  if(flowers){
    b.box(x-.08,y+.75,deep+.105,.79,.19,.23,0xcb633c);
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
    b.box(x,y+h/2+.135,.106,w+.46,.138,.248,tint(trim,1.09));
    b.box(x,y-h/2-.135,.10,w+.42,.13,.30,tint(trim,1.05));
    if(shutter)shutters(b,x,y,w,h,green);
    if(addBalcony){
      const flowers=r()>.52;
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
  }
}
function shop(b,style,width,bottom,top,r){
  const col=style.green;
  const n=Math.max(1,Math.floor((width-1)/2.45));
  const size=(width-.8)/n;
  const H=Math.max(1.75,top-bottom-.69);
  const id=style.shop;
  const display=id===0||id===4?S.bakery:id===10||id===9?S.gallery:[1,5,8,11,13,14].includes(id)?S.cafe:S.shop;
  const door=Math.floor((n-1)*.5);
  for(let i=0;i<n;i++){
    let x=(i-(n-1)*.5)*size;
    const entry=i===door&&(!style.hasDoor||width>11);
    const pane=entry?S.shopDoor:display;
    const bottomRail=entry?0:.235,wide=size-.2;
    b.panel(x,bottom+H*.5,.075,size-.06,H+.18,col);
    b.panel(x,bottom+(H+bottomRail)*.5,.094,wide,H-bottomRail-.035,i%2?0xfffefa:0xfff5ec,pane,i%2?-1:1);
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
  if(style.shop===6&&!style.hasSign){
    b.box(-width*.34,top-.3,.293,.48,.16,.09,0x51c584);
    b.box(-width*.34,top-.3,.3,.16,.48,.09,0x51c584);
  }
  const W=Math.min(width-.71,1.8+style.shop%5*.35);
  if(!style.hasSign&&!(style.corner&&width<7.5)){
    if(style.generic)storeSign(b,id,top-.329,width,col);
    else sign(b,0,top-.333,.267,W,.372,id);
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


function wall(b,w,h,lod,style,L,floor,ground,outer,i) {
  const {color,tex,trim,modern,roof}=style;
  let height=h.height+ground,lo=h.parts?ground+4.269:Math.min(-2.8,h.ground-floor-2.5);
  const c=tint(color,.73);
  const stone=tex===S.granite||tex===S.ashlar;
  let H=height-lo;
  const unit=tex===S.blue||tex===S.rust?1.69:stone?2.16:4;
  b.panel(0,(lo+height)*.5,0,L+0.016,H,[c,c,color,color],tex,L/unit,H/unit);
  if(lod>=3||L<1.46||h.type===7||!outer)return;
  const r=rng(h.seed+i*91);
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
    if(shopFront&&lod===0)shop(b,style,L,Math.min(.03,ground),Math.max(3,ground+pitch-.06),r);
    apartmentFace(b,w,h,style,L,lod,ground,outer,i,named||shopFront&&!lod,exposed);
    return;
  }
  if(lod===0&&!h.parts) {
    b.box(0,height-.15,.095,L+.22,.22,.33,trim,S.stone);
    b.box(0,height+.014,.16,L+.35,.133,.46,h.roof?tint(roof,.9):tint(trim,.89));
    const base=clamp(ground+.73,.52,1.66);
    b.panel(0,base*.5-.7,.012,L,base+1.4,trim,S.ashlar,L/2,.84);
    b.box(0,base,.04,L,.12,.17,tint(trim,.91));
    for(let s of [-1,1]){
      b.box(s*(L/2-.133),height/2-.2,.044,.27,height+.34,.135,tint(trim,1.03),S.stone);
      if(!modern&&L>4)b.cyl(s*(L/2-.29),height/2,.151,.038,.038,height+.46,0x64584d,6);
    }
    if(!modern)for(let f=1;f<rows;f++){
      b.box(0,ground+f*pitch-.07,.035,L,.105,.17,tint(trim,1.04));
    }
    if(!modern&&L>3.4&&r()>.34){
      // Dark rainwater goods break up the rendered wall and read correctly
      // from the pavement, especially on the long historic terraces.
      b.box(0,height-.055,.12,L+.1,.085,.17,0x626460);
      for(const s of [-1,1])if(r()>.43)b.cyl(s*(L*.5-.09),(lo+height)*.5,.145,.036,.036,height-lo,0x666a66,6);
    }
    if(shopFront)shop(b,style,L,Math.min(.03,ground),Math.max(3,ground+pitch-.06),r);
    if((h.id===446995764||r()>.927)&&L>4&&L<15&&rows>1){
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
        if(!lod){
          b.panel(x,doorH/2-.25,.044,doorW+.4,doorH+.93,trim,S.stone);
          b.box(x,doorH+.18,.155,doorW+.56,.18,.35,tint(trim,.95));
        }
        b.panel(x,doorH*.5-.18,.071,doorW,doorH+.36,0xffffff,S.door);
      }else if(L>1.86&&base+Y<height){
        const tall=(style.balconies&&f>0)?1.21:1;
        window(b,style,x,base+pitch*(tall>1?.463:.53),W,Y*tall,f,lod,r);
      }
    }
  }
}

export function house(b,w,h,lod,low=false,compact=false) {
  if(h.special)return;
  const r=rng(h.seed);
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
  if(!compact||lod<2)localStyle(w,h,style,preset,historic);
  if(h.style)Object.assign(style,h.style);
  style.low=compact||low&&!preset;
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
  if(h.roof)tiledRoof(b,h,style.roof,top,lod,r);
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
      const floor=w.height(x,z);
      let visible=true;
      if(lod<2&&L>1.4){
        let px=-(bz-az)/L,pz=(bx-ax)/L;
        visible=!w.blocked(x+px*.65,z+pz*.65,.05);
      }
      const a=Math.atan2(bz-az,bx-ax);
      b.in(x,floor,z,a,()=>wall(b,w,h,lod,style,L,floor,h.ground-floor,visible,i));
    }
  }
}
function modernColors(){return modern}

