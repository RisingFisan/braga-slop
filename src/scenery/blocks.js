// Braga. The wall schedules in irmaos.js and cidadedoporto.js switch
// apartment fronts by street, block, floor, bay and distance from the camera.
import {S} from '../render/surfaces.js';
import {UV_SCALE} from '../render/scale.js';
import {tint} from '../render/geometry.js';
import {building,frontage,roofServices,horizontal} from './modernkit.js';
import {clamp,inside,dist2,hash} from '../core/math.js';
import {words} from '../render/lettering.js';

export const snow=0xf5f2e9,ivory=0xe6e1d5,brick=0xb36a52,bronze=0x6a483d,
  concrete=0xc9c6c1,quartz=0xb7b6ac,glass=0x315563,anthracite=0x31383e,
  aluminium=0xbdbfbc,dark=0x26343e,rail=0x638d98,sand=0xdfc3a0;
const sides=[-1,1];
const doors=[0x30414d,0x59707c,0x577984,0x446572];
const blinds=[0xe9e9e6,0xe5e2d9,0xcacbc6,0xf3efe5,0xd4d8da];
const frames=[0x51575d,0x4c5152,0xd1cdc3,0xe9e1d2];
const pots=[0xb36249,0x807567,0x974f35,0x6e6350];

export function photoWindow(b,x,y,z,W,H,key,d,frame=ivory,privacy=0){
  // Light frames / dark reveals, different shutter levels and glazing by bay.
  const shutter=privacy>0?privacy:[0,.09,.38,.84,.025,.2,0,1,.065,.63,.08][key%11];
  const opaque=shutter>.94;
  const glass=doors[(key>>3)&3],slat=blinds[(key>>6)%blinds.length];
  if(d>=2){
    b.panel(x,y,z,W,H,opaque?tint(slat,.83):glass,opaque?0:S.glass);
    if(!opaque&&d===2&&shutter>.20)b.panel(x,y+H*(1-shutter)*.5,z+.02,W,H*shutter,tint(slat,.87));
    return;
  }
  b.panel(x,y,z,W+.127,H+.14,tint(frame,.588));
  b.panel(x,y,z+.012,W+.012,H+.025,frame);
  if(!opaque){
    b.panel(x,y,z+.032,W-.104,H-.112,glass,S.glass,1,1);
    const n=W<1.17?1:W>2.89?3:2;
    for(let i=1;i<n;i++)b.panel(x+(i/n-.5)*W,y,z+.052,.055,H-.052,frame);
    if(W>2.54&&d===0)b.panel(x,y-H*.15,z+.056,W-.073,.04,frame);
  }
  if(shutter>.045)b.panel(x,y+H*(1-shutter)*.5,z+.072,W-.084,H*shutter,slat,S.blind,W/1.82,H*shutter/1.524);
  if(d===0){
    b.box(x,y-H*.5-.045,z+.046,W+.184,.08,.23,tint(frame,.94));
    b.box(x,y+H*.5+.035,z+.037,W+.11,.095,.102,frame);
    b.panel(x,y+H*.5-.032,z+.079,W-.036,.056,0x7f7b76);
  }
}
function flowerbox(b,x,y,z,key){
  b.box(x,y+.126,z,.864,.206,.244,pots[key%4]);
  b.box(x,y+.221,z,.901,.047,.269,0x834c38);
  for(let i=-1;i<=1;i++){
    b.ell(x+i*.269,y+.306,z,.229,.142,.144,i===0?0x405e2b:0x52733b,5,3);
    b.box(x+i*.263+.025,y+.393,z+.064,.128,.088,.103,key%3?0xc93530:0xea8b84);
  }
}
function screen(b,x,y,z,width,height,c){
  b.panel(x,y+height/2,z,width+.044,height+.066,tint(c,.6));
  b.panel(x,y+height/2,z+.018,width,height,c,S.blind,width/2.5,height/2.2);
}
export function veranda(b,x,y,z,W,d,o,key){
  const reach=o.reach||.851;
  const cap=o.balcony||ivory;
  const frame=o.sash||aluminium;
  const solid=o.rail==='solid',open=o.rail==='iron',tintGlass=o.rail==='smoke'?0x375563:o.rail==='aqua'?0x96aeb2:rail;
  const depth=reach-.082;
  if(d===3){
    b.panel(x,y+.294,z+.17,W,.73,solid?cap:tintGlass);
    return;
  }
  b.box(x,y-.07,z+reach*.49,W+.051,.188,reach+.028,cap);
  const front=z+depth;
  if(d>=2){
    b.panel(x,y+.485,front,W,.937,solid?cap:tintGlass,solid?S.ceramic:S.glass);
    return;
  }
  const start=b.tex.length;
  b.box(x,y+.041,z+reach*.495,W-.029,.039,reach-.014,0x88887f);
  if(solid){
    b.box(x,y+.472,front,W+.008,.862,.148,cap,o.tex===S.brick?S.brick:S.ceramic,2.1);
  }else if(!open){
    b.panel(x,y+.522,front,W,.841,tintGlass,S.glass,1,1,key*.013,.53);
    b.panel(x,y+.155,front+.011,W,.164,tint(tintGlass,.89));
  }
  if(!solid||o.topBar)b.box(x,y+.98,front,W+.054,.065,.075,frame);
  if(!solid){
    const bars=clamp(Math.round(W/(open?(d?.44:.151):1.47)),1,45);
    for(let i=0;i<=bars;i++){
      const u=x+(i/bars-.5)*W;
      b.panel(u,y+.545,front+.028,.045,.926,frame);
    }
    b.panel(x,y+.15,front+.032,W,.047,frame);
  }
  for(const s of sides){
    const u=x+s*(W-.093)*.5;
    if(solid)b.box(u,y+.469,z+depth*.5,.116,.857,depth,cap,o.tex||S.ceramic,2.39);
    else{
      b.box(u,y+.984,z+depth*.5,.052,.054,depth,frame);
      if(!open)b.box(u,y+.541,z+depth*.5,.031,.823,depth,tintGlass,S.glass,1.18);
    }
  }
  if(!d&&W>2.48){
    if(key%6===1)flowerbox(b,x+W*.154,y+.902,front-.083,key);
    else if(key%17===2){
      b.box(x-W*.22,y+.342,z+.257,.814,.636,.427,0xeae6dd);
      b.panel(x-W*.22,y+.349,z+.48,.579,.458,0x74818a,S.blind);
    }
    else if(key%19===8){
      b.box(x-.21,y+.832,front+.06,1.041,.743,.04,key%2?0xa9d0dc:0xbe9a78);
      b.box(x-.21,y+1.153,front-.06,1.041,.127,.269,ivory);
    }
  }
  // Fade projecting railings where a short camera boom reaches an arcade.
  if(y<4.2)b.cutaway(start);
}
export function apartmentDoor(b,x,y,z,W,n,d,o={}){
  const H=o.doorHeight||2.371,frame=o.sash||anthracite,wall=o.trim||ivory;
  b.panel(x,y+H*.5,z,W+.184,H+.214,tint(wall,.644),S.stone);
  b.panel(x,y+H*.5,z+.021,W,H,frame);
  if(d>1)return;
  const half=(W-.1)/2;
  for(let sign of sides){
    const X=x+sign*half*.5;
    b.panel(X,y+H*.503,z+.043,half-.075,H-.164,0x274551,S.glass);
    b.panel(X,y+.207,z+.056,half-.038,.324,tint(frame,1.25));
    b.panel(X,y+H*.777,z+.058,half-.047,.049,frame);
    if(!d){
      b.box(x+sign*.118,y+1.115,z+.089,.031,.529,.066,ivory);
      b.box(x+sign*(W*.5+.02),y+H*.5,z+.075,.065,H+.073,.146,frame);
    }
  }
  if(n){
    b.box(x+W*.5+.294,y+1.689,z+.079,.404,.296,.057,0x233541);
    words(b,x+W*.5+.294,y+1.683,z+.115,.328,.162,String(n),ivory,1);
  }
  if(!d){
    b.box(x+W*.5+.293,y+1.281,z+.068,.256,.421,.065,0x92979a);
    for(let j=0;j<4;j++)b.panel(x+W*.5+.288,y+1.423-j*.092,z+.112,.188,.041,0xe0dacf);
    b.box(x,y+H+.116,z+.135,W+.35,.144,.461,wall);
    b.box(x,y+.051,z+.089,W+.22,.118,.334,concrete);
  }
}
export function shopBay(b,x,y,z,width,top,d,options={}){
  const {name,base=anthracite,color=snow,accent=base,font=1,mark,glaze=0x385361,door=true}=options;
  const h=top-y,sign=clamp(h*.22,.43,.823);
  const windows=h-sign-.263;
  if(windows<.62)return;
  b.panel(x,(y+top)*.5,z,width,h,dark);
  const n=Math.max(2,Math.round(width/1.744));
  if(d>1){
    b.panel(x,y+.145+windows*.5,z+.036,width-.146,windows,glaze,S.glass,width/4.2,1.1);
    b.panel(x,top-.084-sign/2,z+.061,width-.038,sign,base);
    return;
  }
  for(let i=0;i<n;i++){
    const u=x+(i+.5-n/2)*width/n,isDoor=door&&i===Math.floor(n/2);
    b.panel(u,y+.126+windows*.5,z+.036,width/n-.063,windows,isDoor?0xbcc9c8:glaze,
      isDoor?S.shopDoor:options.tex||S.glass);
    if(!d&&isDoor)b.box(u+width/n*.313,y+1.014,z+.073,.032,.51,.069,ivory);
    if(!d&&!isDoor){
      b.panel(u,y+.207,z+.05,width/n-.049,.156,quartz);
      if(!options.tex)b.panel(u,y+.96,z+.051,width/n-.052,.061,0x7c9a9d);
    }
  }
  b.box(x,top-.091-.5*sign,z+.07,width-.032,sign,.169,base);
  b.panel(x,top-.103-sign,z+.168,width-.032,.058,accent);
  if(name)words(b,x,top-.066-sign*.5,z+.171,width-.453,sign*.514,name,color,font,1.27);
  if(mark&&d===0){
    const u=x-width*.5+.344;
    const start=b.tex.length;
    b.box(u,top-.482,z+.615,.174,.777,.922,base);
    for(const s of sides)b.in(u,top-.475,z+.617,s*Math.PI*.5,()=>words(b,0,0,.098,.745,.4,mark,color,font));
    b.cutaway(start);
  }
}


export function installBlock(w,base,options){
  const h=typeof base==='number'?w.byId.get(base):base;
  if(!h||h.special)return;
  const o=h.block=options;
  h.floors=o.floors;
  h.roof=!!o.pitch;
  if(o.ground!=null)h.ground=o.ground;
  h.height=(o.base??3.523)+(h.floors-1)*(o.rise||3.022)+(o.parapet??.383);
  h.exteriorModel=o.model||apartment;
  // Keep the obstruction model used by cockpit and aerial cameras in sync.
  for(const block of w.colliders.query(h.x,h.z,h.size)){
    if(block.rings===h.rings||h.parts?.includes(block.rings))block.height=h.height;
  }
  return h;
}

function neighbours(w,h,b,L,i,ground,fc){
  // Project entrances to real slots in the frontage. This also handles a
  // signed bay beyond a corner when two short walls share an entrance.
  const centre=b.xyz(0,0,0),x=centre[0],z=centre[2],list=[];
  if(w.stores)for(const {s,h:g} of w.stores.query(x,z,L*.5+1.1)){
    if(g!==h)continue;
    const dx=s.tx-x,dz=s.tz-z;
    if(Math.abs(dx*fc.sn-dz*fc.cs)>.71)continue;
    const u=dx*fc.cs+dz*fc.sn;
    if(Math.abs(u)<L*.5+.24)list.push([u,s.width]);
  }
  if(h.serviceEntrances)for(const s of h.serviceEntrances){
    const dx=s.tx-x,dz=s.tz-z;
    if(Math.abs(dx*fc.sn-dz*fc.cs)>.65)continue;
    const u=dx*fc.cs+dz*fc.sn;
    if(Math.abs(u)<L*.5+.26)list.push([u,s.width]);
  }
  return list;
}
// Sparse service frontage for blank or rear schedule faces: metal service
// doors, louvred vents, utility cabinets, high blinded windows or a plain
// slot window, chosen deterministically per bay.
function serviceBay(b,u,y,span,end,d,key,doorOnly=false){
  const kind=doorOnly?0:((key%6)+6)%6;
  if(kind===0&&end-y>2.35){
    const dw=Math.min(1.05,span*.56),H=Math.min(2.14,end-y-.42),col=0x4d575b;
    b.box(u,y+H*.5+.05,.045,dw+.24,H+.18,.14,tint(col,.72));
    b.panel(u,y+H*.5+.04,.122,dw,H,col);
    for(let k=0;k<3;k++)b.panel(u,y+H*.5+H*(k-1)*.27+.04,.136,dw-.15,.032,tint(col,.8));
    b.box(u+dw*.31,y+1.03,.166,.048,.16,.06,ivory);
    b.box(u,y+.085,.19,dw+.34,.09,.42,concrete,S.stone);
  }else if(kind===1||kind===2){
    const vw=Math.min(span-.3,1.85),vh=Math.min(.9,end-y-.6),vy=y+Math.min(1.58,(end-y)*.46);
    if(vh<.4)return;
    b.box(u,vy,.03,vw+.16,vh+.14,.1,concrete);
    b.panel(u,vy,.088,vw,vh,0x323e42);
    if(!d)for(let k=0;k<5;k++)b.panel(u,vy+vh*(k-2)/5.5,.102,vw-.06,.05,0x738386);
  }else if(kind===3&&end-y>1.7){
    const H=clamp(end-y-2.0,.58,1.02),cy=end-.8-H*.5;
    for(const s of sides)photoWindow(b,u+s*span*.2,cy,.046,Math.min(span*.27,1.04),H,key+(s>0?3:5),d,ivory,3);
  }else if(kind===4&&end-y>2.1){
    const vw=Math.min(.84,span-.36),vh=1.02,vy=Math.min(y+1.48,end-1.35);
    if(vy-vh*.5<y+.35||vy+vh*.5>end-.15)return;
    b.box(u-.15,vy,.03,vw+.12,vh+.12,.11,0x999d98);
    b.panel(u-.15,vy,.095,vw,vh,0x7d8482);
    b.panel(u-.15,vy+.1,.105,.07,.42,0x5d6462);
    if(!d)b.cyl(u+.48,(y+end)*.5,.075,.035,.035,Math.max(.2,end-y-.2),0x6f7573,6);
  }else{
    const vw=Math.min(span*.3,1.05),vh=.8,vy=Math.min(end-.6,y+1.84);
    if(vy-vh*.5<y+.25)return;
    b.box(u,vy,.03,vw+.26,vh+.28,.1,concrete);
    b.panel(u,vy,.088,vw,vh,0x35434a,S.darkWindow);
    b.box(u,vy-vh*.5-.12,.13,vw+.36,.11,.2,concrete);
  }
}
function lowerLevel(b,w,h,L,i,lo,o,d,g){
  const end=(o.base??3.523)-.061,clad=o.podium||o.wall,pal=o.trim||ivory;
  b.panel(0,(lo+end)*.5,.019,L+.007,end-lo,clad,o.baseTex||o.tex||S.stone,L/UV_SCALE.podium,(end-lo)/UV_SCALE.podium);
  if(d>2||L<2.35)return;
  const bays=Math.max(1,Math.floor(L/(o.shopSpan||3.572))),span=L/bays;
  const grade=u=>{
    const [x,,z]=b.xyz(u,0,.291);
    return w.floor(x,z,null)-g;
  };
  const entry=o.entry?.[i];
  const opening=entry==null?-1:typeof entry==='number'?entry:entry[0];
  const rooms=neighbours(w,h,b,L,i,g,b);
  const items=o.shops?.[i]||[];
  for(let item of items){
    const [portion,width,name,base,color,accent,font,mark,tex]=item;
    let u=L*portion;
    if(rooms.some(([v,W])=>Math.abs(u-v)<(width+W)*.5+.11))continue;
    shopBay(b,u,grade(u)+.107,.046,width,end-.138,d,{name,base,color,accent,font,mark,tex});
    rooms.push([u,width]);
  }
  const shop=o.shop?.includes(i),garage=o.garage?.includes(i),blank=o.blank?.includes(i),rear=o.rear?.includes(i);
  const seed=hash(h.x*31+i*17,h.z*7+(h.seed||0));
  for(let j=0;j<bays;j++){
    const u=(j+.5-bays*.5)*span,y=grade(u);
    if(rooms.some(([v,W])=>Math.abs(v-u)<W*.5+span*.43))continue;
    if(opening===j){
      const size=Math.min(span-.85,2.211);
      if(end>y+2.6)apartmentDoor(b,u,y+.086,.041,size,entry[1],d,o);
      continue;
    }
    if(blank){
      if((seed+j)%3!==2)serviceBay(b,u,y,span,end,d,seed+j*13);
      else if(end-y>1.6){
        const H=clamp(end-y-1.55,.62,1.497),center=end-.624-H*.5;
        if(center>y+.754)photoWindow(b,u,center,.049,Math.min(span*.653,2.021),H,hash(j,i*73+11),d,o.sash||snow,2);
      }
      continue;
    }
    if(garage&&end>y+1.992){
      const width=span-.34,H=Math.min(2.42,end-y-.169);
      screen(b,u,y+.083,.066,width,H,0x939898);
    }else if(shop&&end>y+1.731){
      // Text-free shopfront with a real door and lit display window instead of
      // a dark, doorless glazed panel that read as a blacked-out bay.
      const base=o.lintel||[anthracite,0x555b60,0x5f4b3d,0x3d4b50][(j+seed)%4+0];
      const glaze=[0x4d6c77,0x56737c,0x4a646f][(j+(seed&3))%3];
      shopBay(b,u,y+.16,.058,span-.149,end-.141,d,{base,glaze,door:true,tex:S.shop});
    }else if(o.basement?.includes(i)){
      const H=.543;
      const mid=Math.min(end-.421,y+1.084);
      b.panel(u,mid,.036,span*.7,H+.115,quartz);
      b.panel(u,mid,.059,span*.65,H,0x213341);
      if(!d)for(let k=-4;k<=4;k++)b.panel(u+span*k*.068,mid,.077,.034,H+.01,aluminium);
    }else if(rear){
      const kind=(seed+j*7)%5;
      if(kind===0&&end-y>2.45)serviceBay(b,u,y,span,end,d,seed+j,true);
      else if(kind===1&&end-y>2.1)serviceBay(b,u,y,span,end,d,seed+j*3+1);
      else{
        const H=clamp(end-y-1.62,.62,1.497),center=end-.624-H*.5;
        if(center>y+.754)photoWindow(b,u,center,.049,Math.min(span*.653,2.021),H,hash(j,i*73+5),d,o.sash||snow,2+(j%3===0?1:0));
      }
    }else{
      const H=clamp(end-y-1.6,.62,1.497),center=end-.624-H*.5;
      if(center>y+.754)photoWindow(b,u,center,.049,Math.min(span*.653,2.021),H,hash(j,i*73),d,o.sash||snow);
    }
  }
  if(d<2&&L>=4){
    b.box(0,end+.017,.032,L+.043,.155,.184,pal);
    if(!d&&o.bands)b.box(0,end-.183,.032,L,.105,.161,tint(pal,.755));
  }
}
function upperFloors(b,h,L,i,o,d){
  if(L<1.574||o.blank?.includes(i))return;
  const cap=o.trim||ivory,sash=o.sash||frames[2];
  const span=o.span||3.696,storey=o.rise||3.022;
  const bottom=o.base??3.523,N=h.floors-1;
  if(!N)return;
  const schedule=o.faces?.[i];
  if(schedule==='-')return;
  let plan=schedule||'w'.repeat(Math.max(1,Math.round(L/span)));
  const count=plan.length,w=L/count;
  const track=o.bands||plan.includes('r');
  if(track)for(let j=0;j<N;j++){
    const y=bottom+storey*j;
    if(plan.includes('r'))b.panel(0,y+storey*.55,.026,L,storey*.531,o.lintel||anthracite);
    if(d===0)b.box(0,y-.062,.026,L+.051,.151,.183,cap);
    else b.panel(0,y-.04,.043,L,.176,cap);
  }
  for(let k=0;k<count;k++){
    const x=(k+.5-count*.5)*w,code=plan[k];
    if(code==='-')continue;
    const faceZ=code==='a'?.437:code==='c'?.11:code==='x'?.177:0;
    const over=faceZ>.01;
    const stripe=o.accent||cap;
    if(over){
      if(d<2)b.box(x,bottom+N*storey/2,faceZ*.5,w-.048,N*storey,faceZ+.018,stripe,o.tex||S.stucco,2.555);
      else b.panel(x,bottom+N*storey/2,.087,w-.048,N*storey,stripe);
      if(code==='x')continue;
    }
    for(let j=0;j<N;j++){
      const n=hash(h.x*16+k*7,i*825+j*57);
      const y=bottom+storey*j;
      const z=over?(d<2?faceZ:.087)+.024:track?.055:.023;
      if(code==='c'){
        const H=storey-.705;
        b.panel(x,y+storey*.5,z,w*.584,H,dark);
        if(d<2){
          b.panel(x,y+storey*.5,z+.02,w*.523,H-.16,0x41616e,S.glass);
          b.panel(x,y+storey*.489,z+.038,w*.525,.064,snow);
        }
      }else if(code==='p'){
        for(let l of sides)photoWindow(b,x+w*.211*l,y+storey*.546,z,w*.339,storey*.465,n+(1+l),d,sash);
      }else if(code==='b'||code==='f'){
        const H=storey*.777;
        photoWindow(b,x,y+.115+H*.5,z,w*.74,H,n,d,sash);
        veranda(b,x,y+.032,z+.042,w*(code==='b'?.94:.748),d,o,n);
      }else{
        const wide=code==='r'||code==='a',narrow=code==='n';
        const W=clamp(w*(wide?.931:narrow?.38:.587),.601,wide?4.964:2.55);
        const H=storey*(wide?.477:narrow?.65:.441);
        photoWindow(b,x,y+storey*(wide?.552:.53),z,W,H,n,d,sash,o.privacy);
        if(code==='a'&&d<=1)b.box(x,y+storey*.3135,z,w,.071,.168,sash);
      }
    }
  }
}
export function ridge(b,h,top,axis,tilt,color){
  // A pair of roof planes over a rectangular block or terrace. Pitched
  // roofs keep a common eave line even when lots have different widths.
  const cos=Math.cos(axis),sin=Math.sin(axis);
  let u0=Infinity,u1=-u0,v0=Infinity,v1=-v0;
  const p=h.rings[0];
  for(let i=0;i<p.length;i+=2){
    const x=p[i]-h.x,z=p[i+1]-h.z,u=x*cos+z*sin,v=z*cos-x*sin;
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  const m=(v0+v1)*.5;
  b.in(h.x,top,h.z,axis,()=>{
    for(const v of [v0-.124,v1+.124]){
      const w=(u1-u0+.36)/UV_SCALE.ridge,l=Math.hypot(m-v,tilt)/UV_SCALE.ridge;
      b.face([u0-.18,0,v],[u1+.18,0,v],[u1+.18,tilt,m],[u0-.18,tilt,m],color,S.roof,[0,0,w,0,w,l,0,l]);
    }
    for(const u of [u0,u1])b.tri([u,0,v0],[u,tilt,m],[u,0,v1],h.block.wall);
    b.beam([u0-.16,tilt,m],[u1+.16,tilt,m],.149,.171,tint(color,1.13));
  });
}
export function apartment(b,w,h,level,low,compact){
  const o=h.block,g=h.ground,top=g+h.height,roof=o.roof||0xaaa79f;
  // Transparent handover between layers requires the same mass and roofline.
  const d=level===0&&compact?1:level;
  building(b,w,h,g,h.height,o.wall,{trim:o.trim||concrete,roof,tex:o.tex||S.ceramic,arcade:h.parts?(o.base??3.523):0,
    face:(L,i,X,Z,A,inner,lo)=>{
      if(inner||L<.58)return;
      if(!h.parts)lowerLevel(b,w,h,L,i,lo,o,d,g);
      upperFloors(b,h,L,i,o,d);
      if(o.decorate)o.decorate(b,w,h,d,L,i,X,Z,A,lo);
      if(!d&&L>14&&!o.blank?.includes(i)){
        b.box(-L*.5+.116,h.height-.189,.025,.225,.292,.286,o.trim||snow);
        b.box(-L*.5+.113,h.height*.52,.112,.093,h.height*.948,.104,0x969b98);
      }
    }
  });
  if(o.pitch){
    ridge(b,h,top,o.angle||0,o.pitch,o.roof||0xba603e);
  }else if(o.attic){
    const [x,z,width,depth,angle,H=2.037]=o.attic;
    b.in(x,top,z,angle,()=>{
      b.box(0,H*.5,0,width,H,depth,o.atticColor||o.wall,o.tex||S.stucco,3.664);
      b.box(0,H,0,width+.288,.174,depth+.232,concrete);
      if(d<2)for(const s of sides)b.panel(0,H*.5,s*(depth*.5+.029),width*.677,H*.471,0x354956,S.glass);
    });
  }
  if(d<2&&inside(h.x,h.z,h.rings)&&!o.pitch&&!o.attic&&h.size>11)roofServices(b,h.x,top,h.z,o.angle||0,d===0?2:1);
  if(o.crown)o.crown(b,w,h,d);
}

