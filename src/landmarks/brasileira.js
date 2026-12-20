// The junction at the top of Rua do Souto: Café A Brasileira (Largo do Barão
// de São Martinho 17), the north frontage of the Largo, Bijou Brigitte across
// the corner and the first blocks of Rua de São Marcos. Every facade below is
// drawn from the May 2024 Mapillary panoramas and February 2025 street frames
// of the same corner (kept, unshipped, in .cache/av-refs/brasileira/): floor
// counts, window bays, shopfronts and lettering follow those photographs, and
// no sign text is added where the real frontage has none.
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {building,railing} from '../scenery/modernkit.js';
import {balcony} from '../scenery/houses.js';
import {parasol} from '../scenery/props.js';
import {TAU,rng,inside} from '../core/math.js';
import {light,iron,gilt,tiles,both,windowArch,hipRoof} from '../scenery/architecture.js';
import {clump} from '../scenery/foliage.js';

const granite=0xb5aa98,cream=0xf0e7d2;

// A plain tall window with a stone surround, sill and lintel.
function win(b,x,y,z,w,h,frame=0xf3ecdc,glassCol=0x33424c){
  b.panel(x,y,z,w+.24,h+.24,tint(frame,.82),S.stone);
  b.panel(x,y,z+.014,w+.1,h+.1,frame);
  b.panel(x,y,z+.03,w,h,glassCol,S.window);
  b.box(x,y,z+.052,.045,h,.04,frame);
  for(const f of [.25,.5,.75])b.box(x,y+h*(f-.5),z+.052,w,.04,.04,frame);
  b.box(x,y-h/2-.075,z+.05,w+.34,.11,.2,frame,S.stone);
  b.box(x,y+h/2+.085,z+.035,w+.28,.13,.15,frame,S.stone);
}
function longBalcony(b,width,y,z){
  b.box(0,y-.09,z+.27,width+.1,.17,.62,0xcbbda6,S.stone);
  b.box(0,y+.92,z+.56,width,.055,.07,0x22282b);
  b.box(0,y+.12,z+.56,width,.04,.05,0x22282b);
  const n=Math.max(6,Math.round(width/.17));
  for(let i=0;i<=n;i++)b.panel((i/n-.5)*width,y+.5,z+.56,.028,.84,0x22282b);
  const m=Math.max(2,Math.round(width/1.7));
  for(let i=0;i<=m;i++){
    const x=(i/m-.5)*width;
    b.beam([x,y-.16,z+.08],[x,y-.1,z+.48],.07,.07,0xb3a38e);
  }
}
// Dark timber cafe shopfront: glass bays between black pilasters with gilt
// boss medallions, a crivos grille transom over each bay and a stone cornice.
function cafeShop(b,width,gh){
  const n=Math.max(3,Math.round(width/2.75)),bay=width/n;
  b.panel(0,gh/2,.015,width,gh,0x24322f);
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay;
    b.panel(x,gh*.46,.045,bay-.34,gh-1.15,0xa8beb2,S.cafe);
    b.panel(x,gh-.42,.05,bay-.3,.62,0x35423c,S.crivos);
    b.box(x,gh*.52,.06,bay-.4,.07,.05,0x39483f);
    if(i===Math.floor(n/2)){
      b.box(x,1.35,.075,.05,1.5,.06,gilt);
      b.box(x-.55,1.35,.07,.045,1.5,.05,0x9a8a68);
      b.box(x+.55,1.35,.07,.045,1.5,.05,0x9a8a68);
    }
  }
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*bay;
    b.box(x,gh/2,.07,.3,gh,.22,0x1b2522);
    b.ell(x,gh-.18,.19,.085,.085,.04,gilt,8,3);
  }
  b.box(0,gh+.02,.06,width+.06,.2,.24,granite,S.stone);
}
// Generic glazed shopfront with a painted fascia; name is only passed where
// the real shop carries that lettering.
function glazedShop(b,width,gh,o={}){
  const {base=0x2c3a40,name=null,col=0xffffff,font=0,glaze=0xfff6e8,awning=null}=o;
  const n=Math.max(2,Math.round(width/2.7)),bay=width/n,fh=o.fascia??.62;
  b.panel(0,gh/2,.014,width,gh-.28,0x222a2d);
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay,door=i===Math.floor(n/2);
    b.panel(x,(gh-fh)*.47+.12,.04,bay-.22,gh-fh-.42,door?0xe8ecea:glaze,door?S.shopDoor:(o.tex||S.shop));
    if(!door)b.panel(x,.32,.055,bay-.3,.16,0x8f9797);
  }
  b.box(0,gh-fh/2+.02,.06,width+.04,fh,.15,base);
  if(name)words(b,0,gh-fh/2+.02,.145,width-.8,fh*.52,name,col,font,1.35);
  if(awning){
    b.box(0,gh-fh-.1,.42,width-.3,.06,.78,awning);
    b.beam([-width/2+.3,gh-fh-.08,.05],[-width/2+.3,gh-fh-.42,.78],.05,.05,iron);
    b.beam([width/2-.3,gh-fh-.08,.05],[width/2-.3,gh-fh-.42,.78],.05,.05,iron);
  }
  b.box(0,.07,.05,width,.14,.16,0x6d6a63,S.stone);
}
function archedGround(b,width,gh,trim){
  const n=Math.max(1,Math.round(width/2.9)),bay=width/n;
  b.box(0,gh+.02,.03,width+.05,.18,.2,trim,S.stone);
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay;
    b.panel(x,gh*.44,.02,bay-.5,gh-.7,0x37312b);
    const spring=gh-1.5,r=bay*.36;
    b.arc(x,spring,.045,r,.17,.2,trim,14);
    for(let s of both)b.box(x+s*(r+.12),spring/2,.03,.24,spring,.18,trim,S.stone);
    b.panel(x,1.1,.035,bay-.85,Math.max(.8,gh-2.2),0x4c463e,S.glass);
  }
}
function plainGround(b,width,gh,o){
  const n=Math.max(1,Math.round(width/2.9)),bay=width/n;
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay;
    if(i===Math.floor(n/2)&&o.door!==false){
      b.panel(x,1.15,.03,1.15,2.3,0x3c4650,S.shopDoor);
      b.box(x+.42,1.15,.07,.045,1.1,.06,light);
    }else win(b,x,gh*.55,.03,Math.min(1.5,bay*.55),1.5,o.frame||cream);
  }
}
// One street front: ground floor, string courses and the upper windows.
// spec: {H,gh,floors,win:'french'|'std'|'arch'|'small',balcony,azulejo,
//        letters,shop:'cafe'|'name'|...,ground:'shop'|'arches'|'plain',...}
function front(b,h,spec,width,i){
  const {H,gh,winType='std'}=spec,n=spec.upper??1,bays=spec.bays||Math.max(1,Math.round(width/(spec.bay||2.9))),bay=width/bays;
  const floorH=(H-gh)/Math.max(1,n);
  if(spec.shop==='cafe')cafeShop(b,width,gh);
  else if(spec.ground==='arches')archedGround(b,width,gh,spec.trim);
  else if(spec.shops)for(const s of spec.shops)b.in(s.u*width,0,.02,0,()=>glazedShop(b,s.w*width,gh,s.opts));
  else if(spec.shop)glazedShop(b,width,gh,spec.shop);
  else plainGround(b,width,gh,spec);
  // string courses
  b.box(0,gh+.08,.035,width,.13,.14,spec.trim,S.stone);
  for(let f=1;f<n;f++)b.box(0,gh+floorH*f,.03,width,.09,.11,spec.trim,S.stone);
  if(spec.azulejo){
    for(let j=0;j<=bays;j++){
      const x=(j-bays/2)*bay;
      b.panel(x,gh+floorH*n*.5+.15,.018,.5,floorH*n-.4,0xaebdc9,S.blue,bay/4.5,(floorH*n)/4.5);
    }
  }
  if(spec.tileBands){
    for(let f=0;f<n;f++)b.panel(0,gh+floorH*f+.25,.016,width,floorH-.5,0x2f8574,S.ceramic,width/3.2,(floorH-.5)/3.2);
    for(let j=0;j<=bays;j++)b.panel((j-bays/2)*bay,gh+floorH*n*.5+.15,.02,.55,floorH*n-.4,0x2f8574,S.ceramic,.4,(floorH*n)/3.2);
  }
  for(let f=0;f<n;f++){
    const y0=gh+floorH*f,sill=y0+.62;
    for(let j=0;j<bays;j++){
      const x=(j+.5-bays/2)*bay;
      if(spec.blank?.includes(j))continue;
      if(winType==='french'){
        const hh=floorH-1.05;
        win(b,x,sill+hh/2,.03,1.12,hh,spec.frame||0xf5efdd);
      }else if(winType==='archTop'&&f===n-1){
        windowArch(b,x,sill,.03,1.02,Math.min(floorH-.75,1.95),spec.trim,.2);
      }else if(winType==='arch'){
        windowArch(b,x,sill,.03,1.02,Math.min(floorH-.75,1.95),spec.trim,.2);
      }else if(winType==='small'){
        win(b,x,sill+.55,.03,.82,1.12,spec.frame||cream);
      }else{
        win(b,x,sill+.72,.03,.98,1.45,spec.frame||cream);
      }
    }
    if(f===0&&spec.balcony==='long')longBalcony(b,width-.2,y0+.48,.02);
    if(spec.balcony==='each'){
      for(let j=0;j<bays;j++)balcony(b,(j+.5-bays/2)*bay,sill-.06,1.5,.55,false);
    }
  }
  if(spec.letters){
    words(b,0,gh-.5,.46,width-2.2,.72,spec.letters,0xd9b96a,3,3.2);
    for(let j=0;j<=bays;j++)b.box((j-bays/2)*bay,gh-.02,.3,.035,.4,.035,iron);
  }
}
// Pitched tile roof over the measured footprint outline, aligned to its
// longest edge.
function pitchRoof(b,w,h,y,rise,col){
  const r=h.rings[0];let best=0,dx=1,dz=0;
  for(let i=0;i<r.length;i+=2){
    const j=(i+2)%r.length,ax=r[j]-r[i],az=r[j+1]-r[i+1],L=ax*ax+az*az;
    if(L>best){best=L;dx=ax;dz=az;}
  }
  const len=Math.sqrt(best);dx/=len;dz/=len;
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  for(let i=0;i<r.length;i+=2){
    const px=r[i]-h.x,pz=r[i+1]-h.z,u=px*dx+pz*dz,v=pz*dx-px*dz;
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  const a=Math.atan2(dz,dx),cu=(u0+u1)/2,cv=(v0+v1)/2;
  // local +x maps to (cos a,sin a)=(dx,dz); local z centre must offset by cv
  // along local +z world (-dz,dx): centre = h + cu*(dx,dz) + cv*(-dz,dx)
  const mx=h.x+cu*dx-cv*dz,mz=h.z+cu*dz+cv*dx;
  b.in(mx,y,mz,a,()=>hipRoof(b,0,0,0,(u1-u0)+.5,(v1-v0)+.5,rise,col));
}
function drawBuilding(b,w,h,spec){
  const y=w.floor(h.x,h.z);
  building(b,w,h.id,y,spec.H,spec.color,{roof:spec.roofCol||0x9a8d7a,trim:spec.trim||granite,tex:spec.tex||S.stucco,face:(width,i,x,z,a,inner)=>{
    const upper=Math.max(1,spec.floors-1);
    if(inner){
      // courtyard faces stay plain with a sparse window rhythm
      const bays=Math.max(1,Math.round(width/3.4)),bay=width/bays,floorH=(spec.H-(spec.gh||3.6))/upper;
      for(let f=0;f<upper;f++)for(let j=0;j<bays;j++)
        win(b,(j+.5-bays/2)*bay,(spec.gh||3.6)+floorH*f+floorH*.52,.025,.85,1.15,cream);
      return;
    }
    const nx=-Math.sin(a),nz=Math.cos(a);
    let best=null,score=.72;
    for(const f of spec.fronts||[]){
      if(f.face?.includes(i)){best=f;score=2;break;}
      if(!f.dir)continue;
      const d=nx*f.dir[0]+nz*f.dir[1];
      if(d>score){score=d;best=f;}
    }
    if(best&&typeof best.shop==='string'&&best.shop.startsWith('bijou'))bijouFront(b,width,{...spec,...best});
    else if(best)front(b,h,{...spec,...best,upper:best.floors??upper},width,i);
    else{
      // side and back walls: same floor rhythm, smaller windows, no shop
      const gh=spec.gh||3.6,bays=Math.max(1,Math.round(width/3.1)),bay=width/bays,floorH=(spec.H-gh)/upper;
      for(let f=0;f<upper;f++)for(let j=0;j<bays;j++){
        if((j+f*3+h.id)%7===0)continue;
        win(b,(j+.5-bays/2)*bay,gh+floorH*f+floorH*.54,.025,.88,1.25,cream);
      }
      if(width>3.4)win(b,0,gh*.52,.025,1.1,1.5,cream);
    }
  }});
  if(spec.rise)pitchRoof(b,w,h,y+spec.H,spec.rise,spec.roofTile||tiles);
}
// ---- terrace furniture -------------------------------------------------
function cafeTable(b,x,y,z,a,closed){
  b.in(x,y,z,a,()=>{
    b.box(0,.72,0,.72,.045,.72,0x2c2c2e);
    b.cyl(0,.36,0,.035,.035,.7,0x2c2c2e,6);
    b.cyl(0,.03,0,.26,.3,.05,0x2c2c2e,8);
    for(const s of [-1,1]){
      b.in(s*.62,0,0,s>0?Math.PI/2:-Math.PI/2,()=>{
        b.box(0,.45,0,.4,.035,.4,0x3d3831);
        for(const yy of [.62,.8,.97])b.box(0,yy,-.19,.4,.07,.025,0x3d3831);
        b.box(0,.72,-.19,.035,.62,.03,0x33302c);
        for(const u of [-.16,.16])b.box(u,.22,.1,.03,.45,.03,0x33302c);
      });
    }
    if(closed){
      // freestanding closed parasol beside the table, handle tied at its waist
      b.in(.48,0,.34,0,()=>{
        b.cyl(0,1.35,0,.026,.032,2.7,0x8a8578,6);
        b.box(0,.04,0,.5,.07,.5,0xd8d4c8);
        b.cyl(0,1.95,0,.04,.19,1.7,0xefe9da,9);
        b.cyl(0,1.35,0,.2,.2,.09,0xd8cdb4,9);
        b.ell(0,2.85,0,.045,.06,.045,0x8a8578,6,3);
      });
    }
  });
}
// Open flat dark-olive parasol on a thin pole, as mounted between the
// pilasters of the cafe frontages in the 2024 panorama.
function openParasol(b,x,y,z,radius=1.05,col=0x55553f){
  b.cyl(x,y+1.1,z,.028,.038,2.2,0x35322c,6);
  for(let i=0;i<8;i++){
    const a=i*TAU/8,s=Math.sin(a),c=Math.cos(a),u=Math.sin(a+TAU/8),v=Math.cos(a+TAU/8);
    const tintCol=i%2?0x4c4c38:col;
    b.tri([x+radius*s,y+2.28,z+radius*c],[x,y+2.52,z],[x+radius*u,y+2.28,z+radius*v],tintCol);
    b.face([x+radius*s,y+2.28,z+radius*c],[x+radius*u,y+2.28,z+radius*v],[x+radius*u,y+2.12,z+radius*v],[x+radius*s,y+2.12,z+radius*c],tintCol);
  }
  b.ell(x,y+2.56,z,.05,.06,.05,0x35322c,6,3);
}
function shrubPlanter(b,x,y,z,a,wdt,col=0x3f5c2c){
  b.in(x,y,z,a,()=>{
    b.box(0,.22,0,wdt,.44,.62,0x8d867c,S.granite);
    b.box(0,.52,0,wdt-.1,.24,.52,col,S.grass);
    const r=rng((x*17+z*31)|0);
    for(let i=0;i<5;i++)clump(b,(r()-.5)*(wdt-.4),.82,(r()-.5)*.3,.35,.3,.35,col,(x*13+z*7+i)|0,5,3);
  });
}
function plumTree(b,w,x,z,seed,s=1){
  const y=w.floor(x,z,null);
  b.in(x,y,z,seed*1.7,()=>{
    b.cyl(0,1.05*s,0,.06*s,.12*s,2.3*s,0x5d4c40,7);
    const r=rng(seed*977+13);
    for(let i=0;i<7;i++){
      const a=TAU*i/7+r()*.7,h=(2.9+r()*.9)*s,d=(1+r()*.9)*s;
      b.beam([0,2.1*s,0],[Math.cos(a)*d,h,Math.sin(a)*d],.055,.045,0x5d4c40);
      clump(b,Math.cos(a)*d,h+.4*s,Math.sin(a)*d,.48*s,.44*s,.48*s,i%4===0?0x7a4a56:(i%3?0x6b3f52:0x5d3550),seed*31+i,5,4);
      clump(b,Math.cos(a)*d*.6,h+.75*s,Math.sin(a)*d*.6,.42*s,.4*s,.42*s,i%3?0x74455a:0x6b3f52,seed*41+i,5,4);
    }
    clump(b,0,3.6*s,0,.6*s,.55*s,.6*s,0x74455a,seed*17,6,4);
  });
}
// Paving bands of the Largo: dark basalt strips on the slab grid.
function pavingBands(b,w){
  const y=(x,z)=>w.floor(x,z,null)+.035;
  const rings=specs.map(s=>w.byId.get(s.id)?.rings).filter(Boolean);
  const buried=(x,z)=>rings.some(rs=>rs.some(r=>inside(x,z,[r])));
  const quad=(x1,z1,x2,z2,hw,alongX)=>{
    if(buried((x1+x2)/2,(z1+z2)/2))return;
    const a=alongX?[x1,z1-hw]:[x1-hw,z1],c=alongX?[x2,z2-hw]:[x2-hw,z2],
          d=alongX?[x2,z2+hw]:[x2+hw,z2],e=alongX?[x1,z1+hw]:[x1+hw,z1];
    // winding a,e,d,c keeps the normal pointing up
    b.face([a[0],y(a[0],a[1]),a[1]],[e[0],y(e[0],e[1]),e[1]],[d[0],y(d[0],d[1]),d[1]],[c[0],y(c[0],c[1]),c[1]],0x5d5d60,S.slabs,
      [a[0]/3.6,a[1]/3.6,e[0]/3.6,e[1]/3.6,d[0]/3.6,d[1]/3.6,c[0]/3.6,c[1]/3.6]);
  };
  for(let z=-126;z<=-96;z+=3.1)for(let x=102;x<166;x+=4)quad(x,z,x+4,z,.27,true);
  for(let x=105;x<=163;x+=3.4)for(let z=-128;z<-94;z+=4)quad(x,z,x,z+4,.27,false);
}
function cornerSign(b,w){
  const x=121.7,z=-95.5,y=w.floor(x,z,null)+.1;
  // Mural panel mounted on the corner pier itself, facing the junction
  // along the bisector of the two shopfronts (local +z = (0.55,-0.83)).
  b.in(x+.18,y,z-.28,-2.56,()=>{
    b.box(0,2.05,.1,1.18,2.7,.14,0xe9e2cc,S.stone);
    b.ell(0,2.35,.2,.37,.48,.05,0xa9bd8e,12,6);
    b.ell(0,2.35,.24,.3,.4,.03,0xc8d4a8,10,5);
    words(b,0,3.22,.19,1.02,.3,'Chá e Café',0x4c5a4a,2,1.2);
    words(b,0,1.28,.19,1.06,.34,'A Brasileira',0x3f4a3c,2,1.15);
    b.box(0,3.62,.08,1.28,.14,.2,0x2c3532);
  });
  // wall lantern over the corner sign, mounted on the same pier
  b.in(x+.3,y+3.9,z-.42,-2.56,()=>{
    b.box(0,.55,-.1,.16,.9,.1,0x232b29);
    b.beam([0,.85,0],[0,.85,.55],.05,.05,0x232b29);
    b.cyl(0,.62,.56,.035,.035,.3,0x232b29,6);
    b.box(0,.3,.56,.3,.42,.3,0x232b29);
    b.box(0,.3,.56,.22,.32,.22,0xffe2a8,S.lamp);
    b.cyl(0,.58,.56,.2,.24,.08,0x232b29,4);
    b.ell(0,.68,.56,.05,.09,.05,gilt,6,3);
    (b.lights??=[]).push(b.xyz(0,.3,.56));
  });
}
function lampPost(b,w,x,z){
  const y=w.floor(x,z);
  if(b.prop?.('classicLamp',x,y,z)===false)return;
  b.in(x,y,z,0,()=>{
    b.cyl(0,.08,0,.22,.26,.16,0x4c4c4a,8);
    b.cyl(0,2.6,0,.05,.075,5.1,0x2e3436,8);
    b.beam([0,5.05,0],[0,5.3,1.5],.05,.05,0x2e3436);
    b.cyl(0,5.02,1.52,.03,.03,.4,0x2e3436,6);
    b.box(0,4.74,1.52,.3,.36,.3,0x232b29);
    b.box(0,4.74,1.52,.22,.27,.22,0xffe2a8,S.lamp);
    (b.lights??=[]).push(b.xyz(0,4.74,1.52));
  });
}

const TREES=[[125,-111,3,.65],[107,-104,5,1],[102,-104,7,.95],[145,-108,11,1],[156,-112,13,1.05],[166,-116,17,1]];
const specs=[
 {id:108252055,H:11.3,floors:3,gh:4.3,color:0xb3a48c,trim:0xe0d2b4,tex:S.stucco,rise:1.9,roofTile:0xb2603f,
  fronts:[
   {dir:[0,-1],shop:'cafe',letters:'a BRASILEIRA',winType:'french',bays:3,balcony:'long',azulejo:true,frame:0xf5efdd},
   {dir:[1,0],shop:'cafe',letters:'a BRASILEIRA',winType:'french',bays:4,balcony:'long',azulejo:true,frame:0xf5efdd},
  ]},
 {id:947890110,H:7.4,floors:2,gh:3.6,color:0xe9e1cf,trim:0xb9b2a2,tex:S.ceramic,rise:1.3,roofTile:0xa06a52,
  fronts:[{dir:[0,-1],shop:{base:0xc2185b,name:'flormar',col:0xffffff,font:0,glaze:0xb9c4c6,fascia:.66,awning:0x1e1e22},winType:'std'}]},
 {id:947890111,H:9.8,floors:3,gh:3.5,color:0xeadfc6,trim:0xc4b394,tex:S.stucco,rise:1.6,roofTile:0xa86448,
  fronts:[{dir:[0,-1],shop:{base:0x241f1c,name:'SANTOS',col:0xd8b36a,font:2,glaze:0x3a3630,fascia:.55},winType:'std'}]},
 {id:947890112,H:10.4,floors:3,gh:3.9,color:0xe6ddc8,trim:0xb8b2a2,tex:S.stucco,rise:1.7,roofTile:0x8f7a66,
  fronts:[{dir:[0,-1],shop:{base:0x17181a,name:'novobanco',col:0x2bb3a3,font:0,glaze:0x46545a,fascia:.6},winType:'std',frame:0xf0ead8,tileBands:true}]},
 {id:947890113,H:9.4,floors:3,gh:3.4,color:0xe6dcc4,trim:0xc9bda2,tex:S.stucco,rise:1.5,roofTile:0xa86448,
  fronts:[{dir:[0,-1],winType:'std'}]},
 {id:167191943,H:10.4,floors:3,gh:3.7,color:0xdccdb4,trim:0xa99c86,tex:S.stucco,rise:2,
  fronts:[
   {dir:[.55,.84],shops:[{u:-.19,w:.62,opts:{base:0xe9e1d2,name:'CLOSED',col:0x77726a,font:0,glaze:0xfff6e8,fascia:.7,awning:0xe9e1d2}},{u:.31,w:.38,opts:{base:0x8a5a44,name:'Fátima Jácome',col:0xf0e2cc,font:5,glaze:0xfff6e8,fascia:.45}}],winType:'archTop',floors:2},
   {dir:[-.84,.55],ground:'arches',winType:'std',floors:2,gh:4.1},
  ]},
 {id:167191941,H:10.4,floors:3,gh:3.7,color:0xece2cd,trim:0xb9ac93,tex:S.stucco,rise:2,
  fronts:[{dir:[.4,.92],shop:{base:0xdfd5bd,glaze:0xfff6e8,fascia:.5,awning:0x1e2224},winType:'std',floors:2}]},
 {id:167191940,H:10.4,floors:3,gh:3.7,color:0xefe3c6,trim:0xb3a48c,tex:S.stucco,rise:2,
  fronts:[{dir:[.62,.79],winType:'std',floors:2,shop:'topboutique'}]},
 {id:167191938,H:13.2,floors:4,gh:3.9,color:0xa8a196,trim:0x8f887c,tex:S.stone,
  fronts:[{face:[3,8],winType:'small',floors:3,shop:{base:0x20181a,glaze:0x4a3a30,fascia:.5}}]},
 {id:167193932,H:11,floors:3,gh:4.2,color:0xe7dcc4,trim:0xb9ac93,tex:S.stucco,rise:2,
  fronts:[{face:[0,1],ground:'arches',winType:'std',floors:2,gh:4.2,balcony:'each'}]},
 {id:146339327,H:10.8,floors:3,gh:4.1,color:0xead9b4,trim:0xa85f4a,tex:S.stucco,
  fronts:[
   {face:[5],shop:'bijou',frieze:'A NOVA BRAZILEIRA'},
   {face:[1],shop:'bijouS'},
   {face:[2,3,4],shop:'bijouChamfer'},
  ]},
 // 146339310 was wrapped in green scaffold netting in the May 2024 pano;
 // modelled here as the finished building (temporary works are not
 // permanent geometry, and no 2025 frame shows the finished facade).
 {id:146339310,H:9.6,floors:3,gh:3.7,color:0xdcd6c9,trim:0xb0a890,tex:S.stucco,rise:2.2,
  fronts:[{dir:[-1,0],shop:{base:0xc9a83c,glaze:0x39444a,fascia:.5},winType:'std',floors:2},{dir:[0,1],winType:'std',floors:2}]},
 {id:146339316,H:10.4,floors:3,gh:3.8,color:0xe9dfc9,trim:0xb9ac93,tex:S.stucco,rise:1.8,
  fronts:[{dir:[-1,0],winType:'std',floors:2},{dir:[0,-1],winType:'std',floors:2}]},
 {id:146345035,H:12.2,floors:4,gh:4,color:0xb3a189,trim:0xd8c8a8,tex:S.stone,rise:2.4,
  fronts:[{dir:[1,0],winType:'std',floors:3,balcony:'each'}]},
 {id:146345033,H:9.8,floors:3,gh:3.7,color:0xe9dfca,trim:0xc4b394,tex:S.stucco,rise:1.7,
  fronts:[{dir:[1,0],winType:'std',floors:2}]},
 {id:146345034,H:7.4,floors:2,gh:3.5,color:0xdfd5bf,trim:0xbfae90,tex:S.stucco,rise:1.4,
  fronts:[{dir:[1,0],winType:'std',floors:1}]},
 {id:146345036,H:9.8,floors:3,gh:3.7,color:0xd8cbb2,trim:0xb3a48c,tex:S.stucco,rise:1.7,
  fronts:[{dir:[1,0],winType:'std',floors:2,balcony:'each'}]},
 {id:146345038,H:7.4,floors:2,gh:3.5,color:0xe3d9c2,trim:0xbfae90,tex:S.stucco,rise:1.4,
  fronts:[{dir:[1,0],winType:'std',floors:1}]},
 {id:146343958,H:9.8,floors:3,gh:3.7,color:0xe4ded2,trim:0xaaa191,tex:S.stucco,rise:2.4,
  fronts:[{face:[3],shop:{base:0x1f5c46,name:'LA VISTA',col:0xffffff,font:0,glaze:0x2e4a42,fascia:.5},winType:'std',floors:2,bays:2}]},
 {id:146343995,H:12.6,floors:4,gh:4,color:0xa79c8c,trim:0xd8cbb2,tex:S.stone,rise:2.6,
  fronts:[{dir:[-1,0],winType:'std',floors:3,balcony:'long'}]},
 {id:146343994,H:9.8,floors:3,gh:3.8,color:0xb7a58d,trim:0xd0c0a4,tex:S.stucco,rise:2.4,
  fronts:[{dir:[-1,.3],winType:'std',floors:2,balcony:'each'}]},
 {id:146343977,H:8.6,floors:3,gh:3.6,color:0xe9dec0,trim:0xc2b294,tex:S.stucco,rise:1.5,
  fronts:[{dir:[-1,0],winType:'std',floors:2}]},
 {id:146344000,H:7.6,floors:2,gh:3.5,color:0xe0d4b8,trim:0xbfae90,tex:S.stucco,rise:1.4,
  fronts:[{dir:[-1,0],winType:'std',floors:1}]},
];
// Bijou Brigitte's corner frontage needs a bespoke ground floor. Only the
// two long facets (NW face f5, south face f1) carry the BB decals and the
// frieze lettering; the short chamfer facets are plain terracotta with a
// single glazed bay, as the shopfront wraps the curved corner once.
function bijouFront(b,width,spec){
  const gh=spec.gh,main=width>=7;
  b.box(0,gh/2,.02,width,gh,.3,0xa85f4a,S.stone);
  const n=main?Math.max(2,Math.round(width/3.6)):1,bay=width/n;
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay;
    b.panel(x,gh*.44,.19,bay-.7,gh-1.3,0xf2ede2,S.shop);
    if(main)words(b,x,gh-.62,.21,bay-1,.34,'Bijou BB Brigitte',0xffffff,0,1.1);
  }
  b.box(0,gh+.05,.06,width+.04,.34,.34,0xa85f4a);
  if(spec.frieze)words(b,0,gh+.05,.24,width-.7,.24,spec.frieze,0x7c4030,0,1.6);
  const floorH=(spec.H-gh)/2;
  // first floor: the big dark BB window decals (main facets only)
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay;
    b.panel(x,gh+floorH*.55,.04,bay-.55,floorH-.55,main?0x18262c:0x35545e,S.darkWindow);
    if(main){
      words(b,x,gh+floorH*.62,.07,bay-1.1,floorH*.42,'BB',0x7fd4c9,0,.9);
      words(b,x,gh+floorH*.22,.07,bay-1.2,.2,'BIJOU BRIGITTE',0x7fd4c9,0,1.1);
    }
  }
  // top floor windows with small balconies at sill height
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay,y=gh+floorH+.55,hh=floorH-.85;
    win(b,x,y,.03,1.05,hh,cream);
    if(main&&i%2===0)balcony(b,x,y-hh/2+.06,1.4,.5,false);
  }
}
function brasileiraSite(b,w){
  for(const spec of specs){
    const h=w.byId.get(spec.id);if(!h)continue;
    // wrap drawBuilding's face dispatch to intercept bespoke fronts
    const origFronts=spec.fronts;
    drawBuilding(b,w,h,{...spec,fronts:origFronts.map(f=>{
      if(f.shop==='topboutique')return {...f,shop:null,ground:'plain'};
      return f;
    })});
  }
  // Top Atlantico / Boutique shopfronts sit on the long south-east face of
  // 167191940; draw them as overlays on that face's ground floor.
  {
    const h=w.byId.get(167191940);
    if(h){
      const y=w.floor(h.x,h.z);
      // face from (141.6,-126.4) to (127.1,-115.3): centre, angle along face
      const cx=(141.6+127.1)/2,cz=(-126.4-115.3)/2,L=Math.hypot(141.6-127.1,-126.4+115.3);
      const a=Math.atan2(-115.3+126.4,127.1-141.6);
      b.in(cx,y+.02,cz,a+Math.PI,()=>{
        // local +z now points south-east (toward the Largo); local x runs
        // from the west corner (-L/2) to the east end (+L/2). Measured spans
        // along this 18.26 m face: Top Atlantico ~4.1 m at the west end,
        // then Boutique do Gelado ~3.8 m (node-mapped facade point u=6.9 m
        // from the west end, local x=-2.2).
        const gh=3.7;
        b.in(-7.06,0,.12,0,()=>{
          // Top Atlantico: travel agency window, door at its east side and
          // the small wave-logo sign at the top of the window.
          b.panel(-.5,gh*.44,0,3.1,gh-.95,0xf2ede2,S.shop);
          b.panel(1.45,1.25,0,1.05,2.5,0x2e3438,S.shopDoor);
          b.box(-.9,gh-.32,.08,2.3,.42,.16,0xf0e9da);
          for(let i=0;i<3;i++)b.arc(-1.85+i*.24,gh-.3,.18,.17-i*.03,.045,.05,i?0x35a06a:0x2e7fb8,10,0,TAU);
          words(b,-.35,gh-.32,.17,1.7,.24,'Top Atlântico',0x2e8b8b,0,1.05);
        });
        b.in(-3.1,0,.12,0,()=>{
          // Boutique do Gelado: one glazed bay under a black awning fascia
          b.panel(0,gh*.44,0,3.4,gh-.9,0xf2ede2,S.shop);
          b.box(0,gh-.28,.1,3.6,.5,.24,0x1c1e20);
          words(b,0,gh-.28,.24,3.1,.28,'Boutique do gelado',0xffffff,5,1.1);
          b.box(0,gh-.62,.3,3.6,.06,.9,0x1c1e20);
        });
      });
    }
  }
  cornerSign(b,w);
  lampPost(b,w,129.5,-94);
  // Brasileira terrace: tables along both street faces, closed parasols and
  // flat olive parasols between the pilasters; open beige parasols (2025).
  const gy=(x,z)=>w.floor(x,z,null);
  // north face (toward the junction): row along z ~ -99 to -101, x 114..124
  cafeTable(b,115.2,gy(115,-99),-99.2,-.18,true);
  parasol(b,118.3,gy(118,-99),-99.2,0xdcc7a0,2.05,true);
  cafeTable(b,121.4,gy(121,-99),-99.2,-.18,true);
  for(let i=0;i<3;i++)cafeTable(b,115.6+i*3.1,gy(115,-101.4),-101.4,-.18,false);
  openParasol(b,117.2,gy(117,-97.6),-97.6);openParasol(b,120.3,gy(120,-97.9),-97.9);
  shrubPlanter(b,113.4,gy(113,-97.4),-97.4,-.15,1.3);
  shrubPlanter(b,122.6,gy(122,-98.2),-98.2,-.15,1.3);
  // east face (along Rua de Sao Marcos): x ~126..128.5, z -95..-85
  parasol(b,126.6,gy(126,-94),-94,0xdcc7a0,2.05,true);
  cafeTable(b,126.6,gy(126,-91),-90.9,-1.35,true);
  cafeTable(b,126.6,gy(126,-88),-87.8,-1.35,false);
  for(let i=0;i<3;i++)cafeTable(b,128.4,gy(128,-92.6+i*3),-92.6+i*3.1,-1.35,false);
  openParasol(b,125.4,gy(125,-92),-92);openParasol(b,125.6,gy(125,-88.5),-88.5);
  shrubPlanter(b,125.8,gy(125,-96.4),-96.4,1.35,1.3);
  // Boutique terrace on the Largo (north-east): black parasols, white tables
  for(const [x,z] of [[142,-110],[146,-113],[150,-116]]){
    parasol(b,x,gy(x,z),z,0x1e1e20,2.3,false);
    b.in(x,gy(x,z),z,.4,()=>{
      b.box(0,.72,0,.8,.045,.8,0xf0ece2);b.cyl(0,.36,0,.04,.04,.7,0x77726a,6);
      for(const s of [-1,1]){b.box(s*.68,.48,0,.4,.035,.4,0xf0ece2);b.box(s*.68,.82,s*.2,.4,.68,.035,0xf0ece2);}
    });
  }
  // Largo trees with hedge planters, the teal garden kiosk and lamps
  for(const [x,z,seed,s] of TREES){
    plumTree(b,w,x,z,seed,s);
    shrubPlanter(b,x,gy(x,z),z,seed,1.7,0x4d7038);
  }
  shrubPlanter(b,135,gy(135,-112),-112,.7,1.5,0x8a9a44);
  // teal garden kiosk at the east end of the Largo grass
  b.in(161,gy(161,-114.5),-114.5,-.32,()=>{
    b.box(0,1.15,0,4.4,2.3,2.6,0x2a6b66,S.ceramic);
    b.box(0,2.42,0,4.7,.24,2.9,0x1e2426);
    b.box(0,1.2,1.32,3.4,1.5,.06,0x3fa79c,S.glass);
    b.in(-1,1.15,1.36,0,()=>{b.box(0,0,0,.95,.95,.05,0x1e2426);b.box(0,0,.03,.7,.7,.05,0x3fa79c);});
    b.box(2.21,1.1,0,.06,1.7,1.8,0x22302e,S.glass);
  });
  pavingBands(b,w);
}

export function registerBrasileira(w,site,remove,dress){
  // Boutique do Gelado's shopfront is drawn below on the 167191940 facade.
  // Its packed record is a freestanding proxy kiosk: retarget it to the
  // modelled doorway bay on that facade (tx on the wall line, stand point
  // 1.7 m out along the facade normal), retire the invisible proxy solid
  // the World built for it, and stop the generic storefront tile drawing
  // its own kiosk over the same frontage.
  const boutique=w.businesses.find(s=>s.id==='n12526370217'),bh=w.byId.get(167191940);
  if(boutique&&bh){
    const ocx=boutique.tx+Math.sin(boutique.a)*boutique.depth*.5,ocz=boutique.tz-Math.cos(boutique.a)*boutique.depth*.5;
    for(const c of w.colliders.query(ocx,ocz,3))if(Math.abs(c.height-3.4)<.01&&inside(ocx,ocz,c.rings))c.active=false;
    Object.assign(boutique,{bIndex:w.allBuildings.indexOf(bh),building:167191940,proxy:false,compact:false,edge:2,
      tx:132.578923,tz:-119.49421,x:133.612279,z:-118.144331,a:-0.653358});
    bh.modelledDoor=boutique;
  }
  // Colliders for the authored Largo furniture (the site mesh itself has none).
  w.solid(161,-114.5,4.4,2.6,-.32,2.5);
  w.solid(129.5,-94,.45,.45,0,5.2);
  for(const [x,z,seed] of TREES)w.solid(x,z,1.7,.75,seed,.78);
  w.solid(135,-112,1.5,.7,.7,.78);
  w.solid(113.4,-97.4,1.3,.65,-.15,.72);w.solid(122.6,-98.2,1.3,.65,-.15,.72);w.solid(125.8,-96.4,1.3,.65,1.35,.72);
  for(const [x,z,a] of [[115.2,-99.2,-.18],[121.4,-99.2,-.18],[115.6,-101.4,-.18],[118.7,-101.4,-.18],[121.8,-101.4,-.18],
      [126.6,-90.9,-1.35],[126.6,-87.8,-1.35],[128.4,-92.6,-1.35],[128.4,-89.5,-1.35],[128.4,-86.4,-1.35]])
    w.solid(x,z,.85,.85,a,.78);
  for(const spec of specs){
    remove(spec.id);
    dress(spec.id,spec.H,spec.floors,spec.color,spec.tex||S.stucco,{trim:spec.trim||granite});
    const h=w.byId.get(spec.id);
    if(h)for(const q of w.colliders.query(h.x,h.z,1))if(q.rings===h.rings||h.parts?.includes(q.rings))q.height=spec.H;
  }
  site(126,-105,330,brasileiraSite);
}
