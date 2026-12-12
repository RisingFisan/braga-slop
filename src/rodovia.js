// Braga's Rodovia corridor, from the municipal pools to Gualtar.
// Footprints and field outlines from OSM, path and roof alignment from DGT
// Ortofotos 2025. All the building, court and park geometry is drawn here.
// https://casais.pt/documentos/Unidades%20Saude.pdf
// https://www.events.inl.int/iberian-german-we-heraeus-seminar-2026
// https://dstsa.pt/portfolio/nova-portfolio-page-14/
// https://www.grupodg.pt/pt-pt/portfolio/piscinas-do-complexo-desportivo-rodovia
// https://www.cm-braga.pt/pt/0201/home/noticias/item/item-1-21246
import earcut from 'earcut';
import {TAU,frame,mix,clamp,rng,extents,rect} from './math.js';
import {S} from './surfaces.js';
import {tint} from './geometry.js';
import {words} from './lettering.js';
import {building,curtain,slidingDoors,roofServices} from './modernkit.js';

const PI=Math.PI,both=[-1,1];
const white=0xf5f4ed,pearl=0xe7e8e4,zinc=0xb3b8b8,steel=0x5d686e,slate=0x37434e,
  coal=0x222e34,glass=0x486b7d,ink=0x162340,navy=0x364c63,stone=0xbdb6a4,
  sand=0xe5cc9d,wood=0xb08561,enamel=0xfaf6e7,green=0x295a4c,blue=0x227ab0;
const lab=179323275,residence=179323273,piscinas=159220234,office=884706818,af=258583232;
const services=[833275196,833275197,179325295,179325773,833275198];
const matches=(w,x,z)=>w.buildings.query(x,z,2).find(h=>!h.id&&Math.hypot(h.x-x,h.z-z)<1.9);
const labInfill=[[2175.3,-610.8],[2341.4,-631.9],[2089.4,-495.7],[2212,-509.4],[2263.2,-522]];
const installed=new WeakSet();

function claim(w,id,height){
  const h=typeof id==='number'?w.byId.get(id):id;
  if(!h)return;
  h.special=true;
  if(!height)return;
  h.height=height;
  for(const body of w.colliders.query(h.x,h.z,1))if(body.rings===h.rings)body.height=height;
}

export function setupRodovia(w,sites){
  if(!w.byId.has(lab)||sites.some(s=>s.fn===laboratory))return;
  sites.push({x:2194,z:-574,r:546,fn:laboratory},{x:1880,z:-400,r:505,fn:playingFields});
  sites.push({x:1644,z:-216,r:481,fn:radical},{x:1632.2,z:-299.35,r:412,fn:lodging});
  sites.push({x:1462,z:-169,r:431,fn:baths});
  if(installed.has(w))return;
  installed.add(w);
  prepareFields(w);prepareComplex(w);prepareBaths(w);
  claim(w,lab,14.4);claim(w,residence,7.44);
  for(const [i,id] of services.entries())claim(w,id,[4.74,7.43,4.52,4.21,16.2][i]);
  for(const p of labInfill)claim(w,matches(w,...p),3.42);
  w.solid(2143.46,-529.72,1.49,1.04,.23,8.48);
  w.solid(2075.1,-517.8,3.49,.413,1.06,2.0);
  w.solid(2055.3,-566.1,4.6,.42,2.505,1.932);
  // Mown lawns are distinct from the planted gardens. Keep all individually
  // surveyed trees and avoid the generic woodland sampler in the open areas.
  for(const [x,z] of [[2113.7,-542.1],[2269.4,-576.9],[2232.35,-639.5],[1877.15,-393.5],[1670.55,-173],[1451.75,-150.2]]){
    for(const a of w.areas.query(x,z,1))if(a.kind===3&&Math.hypot(a.x-x,a.z-z)<.7)a.kind=4;
  }
}

// Surveyed ground features follow the local terrain, including the slight
// crossfall near the river. Keep their geometry independent of the street.
function field(w,x,z,a=0){
  const at=frame(x,z,a);
  return (u,v,r=0)=>[u,w.height(...at(u,v))+r,v];
}
function grid(b,f,x,z,w,d,y,c,tex=0,step=3.8,repeat=4){
  const n=Math.max(1,Math.ceil(w/step)),m=Math.max(1,Math.ceil(d/step));
  const du=w/n,dv=d/m,x0=x-w/2,z0=z-d/2;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=x0+i*du,v=z0+j*dv,U=u+du,V=v+dv;
    const tc=tex?[u/repeat,v/repeat,u/repeat,V/repeat,U/repeat,V/repeat,U/repeat,v/repeat]:undefined;
    b.face(f(u,v,y),f(u,V,y),f(U,V,y),f(U,v,y),typeof c==='function'?c(i,j):c,tex,tc);
  }
}
function stripe(b,f,x,z,X,Z,width,y,c,step=3){
  const dx=X-x,dz=Z-z,l=Math.hypot(dx,dz);
  if(l<.005)return;
  const u=dz*width/(2*l),v=-dx*width/(2*l),n=Math.max(1,Math.ceil(l/step));
  for(let i=0;i<n;i++){
    const a=x+i*dx/n,k=z+i*dz/n,r=a+dx/n,t=k+dz/n;
    b.face(f(a-u,k-v,y),f(r-u,t-v,y),f(r+u,t+v,y),f(a+u,k+v,y),c);
  }
}
function path(b,f,points,width,y,c){
  for(let i=1;i<points.length;i++){
    stripe(b,f,...points[i-1],...points[i],width,y,c);
  }
}
function oval(b,f,x,z,r,R,width,y,c,n=36,from=0,to=TAU){
  const p=(a,d)=>f(x+(r+d)*Math.cos(a),z+(R+d)*Math.sin(a),y);
  for(let i=0;i<n;i++){
    const a=mix(from,to,i/n),k=mix(from,to,(i+1)/n);
    b.face(p(a,0),p(k,0),p(k,width),p(a,width),c);
  }
}
function curve(p,t){
  const i=Math.min(p.length-2,Math.floor(t)),s=t-i;
  const a=p[Math.max(i-1,0)],b=p[i],c=p[i+1],d=p[Math.min(i+2,p.length-1)];
  return b.map((q,k)=>q+.5*s*(c[k]-a[k]+s*(2*a[k]-5*q+4*c[k]-d[k]+s*(3*q-a[k]-3*c[k]+d[k]))));
}
function trail(b,w,nodes,width,c,lift=.043){
  const f=field(w,0,0),n=(nodes.length-1)*7;
  let previous;
  for(let i=0;i<=n;i++){
    const [x,z]=curve(nodes,i/7);
    const [a,k]=curve(nodes,Math.max(0,i-.05)/7);
    const [r,t]=curve(nodes,Math.min(n,i+.05)/7);
    const l=width/(2*Math.hypot(t-k,r-a)),u=(t-k)*l,v=(a-r)*l;
    const row=[f(x-u,z-v,lift),f(x+u,z+v,lift)];
    if(previous)b.face(previous[0],row[0],row[1],previous[1],c,S.slabs,[0,0,.7,0,.7,.8,0,.8]);
    previous=row;
  }
}
function rowOfTrees(b,w,line,n,seed,poplar=false){
  const random=rng(seed);
  for(let i=0;i<n;i++){
    const [x,z]=curve(line,i*(line.length-1)/Math.max(1,n-1));
    if(w.points.query(x,z,2.52).some(p=>p.kind<2)||w.blocked(x,z,.81)||w.water(x,z))continue;
    const road=w.nearestRoad(x,z,{maxKind:12,limit:8});
    if(road&&road.dist<road.road.width*.5+.793)continue;
    const height=poplar?9.8+random()*5.6:5.48+random()*2.46;
    const color=tint(poplar?0x698744:0x678645,.83+random()*.29),r=poplar?1.84:2.79;
    b.in(x,w.height(x,z),z,random()*7,()=>{
      b.cyl(0,height*.31-.184,0,.098,.199,height*.63,0x645343,6,0,0,1,false);
      b.ell(0,height*.71,0,r,height*(poplar?.452:.314),r*.92,color,7,5,.25);
      if(b.trim===undefined)for(const s of both){
        b.ell(s*r*.565,height*.622,s*.587,r*.629,height*(poplar?.281:.26),r*.637,tint(color,1+s*.081),6,4,.34);
      }
    });
  }
}
function railRun(b,f,p,q,bottom,top,interval,c,thickness=.078){
  const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/interval));
  for(let i=0;i<=n;i++){
    const x=mix(p[0],q[0],i/n),z=mix(p[1],q[1],i/n);
    b.box(...f(x,z,(bottom+top)/2),thickness,top-bottom,thickness,c);
    if(!i)continue;
    const u=mix(p[0],q[0],(i-1)/n),v=mix(p[1],q[1],(i-1)/n);
    b.beam(f(u,v,top),f(x,z,top),thickness,thickness,c);
  }
}
function pavilion(b,w,h,y,height,c,accent){
  building(b,w,h,y,height,c,{trim:accent,face:(width,i,x,z)=>{
    if(width<3.86)return;
    const base=w.height(x,z)-y;
    const n=Math.max(1,Math.floor(width/3.44));
    for(let i=0;i<n;i++){
      const u=(i+.5)*width/n-width/2;
      b.panel(u,base+1.694,.038,width/n-.413,1.97,glass,S.glass);
      b.box(u,base+1.663,.075,.069,2.04,.142,zinc);
      b.box(u,base+.701,.098,width/n-.38,.083,.237,accent);
    }
  }});
}

// The white auditorium turns into the south entrance hall. Subdivide only
// the curved walls, retaining the survey vertices at the ends of every bay.
function labProfile(h){
  const ring=h.rings[0],parts=[],index=[],smooth=[];
  for(let i=0;i<ring.length;i+=2)parts.push([ring[i],ring[i+1]]);
  for(let i=0;i<parts.length;i++){
    const drum=i>=17&&i<=22;
    const run=drum?[17,23]:i<=4?[0,5]:i>=23&&i<=27?[23,28]:null;
    const panels=drum?(i===22?6:3):run?3:1;
    const nodes=run?parts.slice(run[0],run[1]+1):null;
    for(let j=0;j<panels;j++){
      smooth.push(...(run?curve(nodes,i-run[0]+j/panels):parts[i]));
      index.push({i,j,panels});
    }
  }
  return {rings:[smooth],index};
}
function labMark(b,x,y,z,scale,light){
  const c=light?white:ink;
  words(b,x-.62*scale,y,z,1.64*scale,.82*scale,'INL',c,1,-1.47);
  for(let k=0;k<8;k++){
    const a=TAU*k/8,dx=(.686-.02*k)*Math.cos(a),dy=(.572-.021*k)*Math.sin(a);
    b.panel(x+(.872+dx*.69)*scale,y+dy*.768*scale,z+.007,.251*scale,.251*scale,k<3?0x4c408c:k<6?0x7663b0:0x493b77);
  }
  b.panel(x+.91*scale,y,z+.014,.32*scale,.32*scale,0x423e7c);
}
function drumFace(b,d,i,j,base){
  // Dark recessed soffit, glass lobby and pale piers under the overhang.
  const extent=3.12-base;
  b.panel(0,(base+3.12)/2,.035,d+.054,extent,0x254556,S.glass);
  b.box(-d*.5,(base+3.12)/2,.094,.084,extent,.117,zinc);
  b.box(0,(base+3.12)/2,.087,.067,extent,.114,zinc);
  if(j===0)b.box(-d*.5,(base+3.12)/2,.19,.682,extent,.47,pearl);
  b.box(0,3.126,.216,d+.203,.197,.613,zinc);
  b.box(0,6.884,.098,d+.111,7.408,.624,white);
  // One pair of compact windows alternates with a solid spandrel.
  if((i+j)%2===0)for(let s of both){
    b.panel(s*d*.248,7.073,.439,d*.494,2.004,0x487e9e,S.glass);
    b.panel(s*d*.248,6.073,.448,d*.492,.053,steel);
  }
  for(const height of [6.056,8.084])b.panel(0,height,.424,d,.023,zinc);
  b.panel(-d*.493,6.877,.436,.027,7.316,zinc);
  b.panel(0,12.075,.07,d+.038,2.867,slate);
  b.panel(-d*.473,12.037,.101,.047,2.862,coal);
  if(b.trim===undefined)for(let k=0;k<12;k++)b.panel(0,10.824+.216*k,.103,d,.031,steel);
  b.box(0,13.43,.178,d+.239,.454,.876,steel);
  b.box(0,13.728,.189,d+.238,.37,.907,zinc);
  if(i===17&&j===0)slidingDoors(b,0,base,.151,d*.821,2.9,white);
}
function drumSign(b,x,y,z,a){
  b.in(x,y,z,a,()=>{
    b.box(0,0,.116,11.98,2.032,1.36,slate);
    labMark(b,-3.96,0,.831,1.242,true);
    for(const [k,line] of ['INTERNATIONAL IBERIAN','NANOTECHNOLOGY','LABORATORY'].entries()){
      const w=[7.18,6.85,4.264][k];
      words(b,-1.637+w/2,.521-.543*k,.858,w,k===1?.451:.383,line,white,1,7.24);
    }
  });
}
function labFacade(b,w,y,d,slot,x,z,low){
  const {i,j}=slot;
  const level=w.height(x,z)-y,base=Math.min(level-.251,low+.93);
  if(i>=17&&i<=22){
    drumFace(b,d,i,j,base);
    return;
  }
  const front=i<=4||i===7||i===15||i===16;
  if(front){
    const high=i===15||i===16?11.58:10.84;
    const count=Math.max(2,Math.round(d/1.76));
    curtain(b,0,base,.108,d-.041,high-base,count,4,zinc,i===15?0x45768d:0x42657a);
    b.box(0,high+.1,.146,d+.108,.239,.417,pearl);
    b.box(0,12.291,.021,d+.082,2.614,.257,white);
    for(let k=0;k<count;k++){
      const u=(k/count-.5)*d;
      b.panel(u,12.36,.178,.026,2.276,zinc);
      if(i===15||i===16)b.box(u,5.08,.213,.086,11.348,.204,pearl);
    }
    if(i<=4||i===7){
      b.box(0,4.2,.52,d+.06,.117,1.12,steel);
      b.box(0,4.31,1.071,d+.057,.154,.156,pearl);
      for(let k=0;k<count;k++){
        const u=(k/count-.5)*d;
        b.beam([u,5.039,.109],[u,4.242,1.111],.05,.05,zinc);
        b.beam([u,10.897,.15],[u,11.641,1.347],.07,.08,zinc);
      }
      b.box(0,11.664,.658,d+.217,.162,1.481,white);
    }
    if(i===15){
      const door=level+.023;
      for(let u of [-12.7,2.94,15])slidingDoors(b,u,door,.285,5.147,3.29,pearl);
      b.box(0,3.756,1.216,d+.092,.159,2.468,zinc);
      for(let k=0;k<=11;k++){
        const u=(k/11-.5)*(d-.248);
        b.box(u,(3.71+base)*.5,2.214,.157,3.71-base,.157,pearl);
        b.box(u,3.643,1.25,.134,.161,2.37,pearl);
      }
    }
    return;
  }
  // The Avenida side is deliberately much less glazed than the lawn side.
  b.box(0,level+.214,.078,d+.068,.827,.24,0x939897,S.stone);
  b.box(0,12.58,.133,d+.157,1.76,.324,zinc);
  b.panel(0,12.276,.311,d+.047,.336,slate);
  const n=Math.max(1,Math.round(d/3.96));
  for(let k=0;k<n;k++){
    const u=((k+.5)/n-.5)*d;
    b.panel(u-d/n/2,6.29,.033,.036,10.82,zinc);
    if(i>=23||i===12||i===14){
      b.panel(u,8.902,.064,d/n-.247,2.683,glass,S.glass);
      b.box(u,7.438,.177,d/n-.061,.167,.511,zinc);
      if((j+k)%3!==1){
        b.panel(u,level+2.25,.066,d/n-.378,2.07,0x586673);
        for(let l=0;l<5;l++)b.panel(u,level+1.414+l*.404,.087,d/n-.416,.118,zinc);
      }
    }
  }
}
function barrel(b,sections,y,rise,color){
  const point=([x,z,X,Z],v)=>[mix(x,X,v),y+4*rise*v*(1-v),mix(z,Z,v)];
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],r=sections[j];
    for(let i=0;i<12;i++){
      const u=i/12,v=(i+1)/12;
      b.face(point(a,u),point(r,u),point(r,v),point(a,v),tint(color,1-.014*(j%3)));
      if(j===1||j===sections.length-1){
        const edge=j===1?a:r;
        b.tri(point(edge,.0),point(edge,u),point(edge,v),pearl);
      }
    }
    for(const v of [.18,.47,.74])b.beam(point(a,v),point(r,v),.099,.088,zinc);
  }
}
function labRoof(b,w,y){
  const outline=w.byId.get(lab).rings[0];
  const p=i=>outline.slice(i*2,i*2+2);
  const sections=[];
  for(let i=0;i<=5;i++){
    const [x,z]=p(i),[u,v]=p(28-i);
    sections.push([mix(x,u,.357),mix(z,v,.357),u,v]);
    if(i===5)continue;
    const [r,t]=p(i+1);
    const d=Math.hypot(r-x,t-z);
    b.in((x+r)/2,y,(z+t)/2,Math.atan2(z-t,x-r),()=>{
      b.box(0,.468,-3.942,d*.384,.947,4.785,zinc);
      b.box(0,.988,-3.942,d*.381,.099,4.38,0xc0cfd2);
      for(let k=0;k<4;k++)b.box(d*.247+k*.78,.334,-4.43,.372,.895,4.378,pearl);
    });
  }
  barrel(b,sections,y+.071,1.267,white);
  b.in(2189.9,y,-551.5,1.051,()=>{
    b.box(0,.253,0,43.04,.606,19.86,0x787f82);
    for(let k=0;k<4;k++){
      const u=k*10.36-15.35;
      b.box(u,1.64,1.49,7.137,2.14,9.188,zinc);
      for(let l=0;l<4;l++)b.box(u+1.582*l-2.433,2.781,1.58,.496,.209,8.621,steel);
      b.box(u,1.649,-4.34,1.179,.855,4.07,pearl);
    }
    b.box(0,1.604,-6.622,37.556,1.399,2.498,zinc);
  });
  roofServices(b,2208.11,y,-516.99,-.358,3);
  const connector=w.byId.get(833275198);
  if(connector)building(b,w,connector,y,2.531,pearl,{trim:zinc,bottom:-.26});
}
function labGrounds(b,w){
  const pale=0xd6cfc0;
  // The circular drop-off and both drives are already in the road survey.
  // Leave them unobstructed. Only the central sculpture is on the island.
  b.in(2143.46,w.height(2143.46,-529.72),-529.72,.23,()=>{
    b.cyl(0,.044,0,1.904,2.101,.289,stone,21,S.stone);
    for(let s of both){
      b.beam([.529*s,.122,.251*s],[.211*s,8.07+s*.479,-.17*s],.445,.671,s<0?0x874329:0x743921,S.rust);
    }
  });
  b.in(2075.1,w.height(2075.1,-517.8),-517.8,1.06,()=>{
    b.box(0,.91,0,3.442,2.08,.36,white);
    b.box(0,.205,.072,3.491,.301,.422,slate);
    labMark(b,0,1.317,.205,.779,false);
    words(b,0,.678,.218,3.024,.142,'NANOTECHNOLOGY LABORATORY',ink,1);
  });
  trail(b,w,[[2222,-540],[2226,-548],[2238,-554],[2242,-562],[2242,-570],[2248,-576],[2260,-578],[2263,-585],[2253,-596],[2252,-603]],1.357,pale);
  trail(b,w,[[2259,-590],[2272,-586],[2279,-590],[2283,-599],[2291,-605],[2301,-606],[2314,-609],[2326,-603],[2340,-610]],1.48,pale);
  trail(b,w,[[2211,-537],[2191,-578],[2231,-596],[2264,-605],[2300,-613.8],[2337,-615]],2.086,pale);
  for(const [k,[x,z,a]] of [[2209,-562,.46],[2204,-581,.27],[2226,-590,.31],[2246,-597,-1.2],[2333,-613,-.611]].entries()){
    const f=field(w,x,z,a);
    b.in(x,0,z,a,()=>oval(b,f,0,0,1.967,.497,1.26,.062,pale,14));
    rowOfTrees(b,w,[frame(x,z,a)(-2,0),frame(x,z,a)(2,0)],2,25+k);
  }
  rowOfTrees(b,w,[[2057,-549],[2061,-546],[2064,-545]],2,355);
  b.in(2055.3,w.height(2055.3,-566.1),-566.1,2.505,()=>{
    b.box(0,.945,0,4.6,2.052,.383,slate);
    b.box(0,.321,.114,4.63,.362,.31,zinc);
    labMark(b,-.93,1.22,.216,.772,true);
    for(const [k,line] of ['INTERNATIONAL IBERIAN','NANOTECHNOLOGY','LABORATORY'].entries()){
      words(b,1.054,1.509-k*.254,.218,2.121,k===1?.193:.16,line,white,1,3.21);
    }
  });
  const door=field(w,2171.9,-522.3,1.049);
  b.in(2171.9,0,-522.3,1.049,()=>grid(b,door,0,2.78,44.82,5.6,.083,0xccc6bd,S.graniteFloor,2.2,2.861));
  trail(b,w,[[2071,-508.4],[2103.4,-525.8],[2115.5,-527.8],[2125.8,-526.7],[2135.2,-522.4],[2138.05,-526.85]],4.369,0xbeb9b1,.096);
  trail(b,w,[[2135.2,-522.4],[2142.5,-521.0],[2150.3,-516.6],[2160.7,-512.4],[2172.2,-511.5],[2177.9,-511.8]],4.37,0xcac4bd,.119);
  oval(b,field(w,0,0),2143.46,-529.72,4.14,4.114,4.389,.138,0xbfb7a8,48);
  rowOfTrees(b,w,[[2091,-495],[2112,-508],[2130,-506],[2162,-492]],8,371);
}
function laboratory(b,w){
  const h=w.byId.get(lab),shape=labProfile(h),y=h.ground-1.42;
  building(b,w,shape,y,13.766,white,{roof:0xa7abad,trim:zinc,tex:0,
    face:(d,k,x,z,a,inner,low)=>labFacade(b,w,y,d,shape.index[k],x,z,low)});
  drumSign(b,2129.39,y+12.017,-556.18,1.181);
  drumSign(b,2131.68,y+12.017,-574.69,2.103);
  labRoof(b,w,y+13.766);
  const halls=w.byId.get(residence);
  if(halls){
    building(b,w,halls,halls.ground,7.435,pearl,{trim:white,face:(d,i)=>{
      if(i===2||i===5)return;
      const n=Math.round(d/3.88);
      for(let k=0;k<n;k++){
        const u=((k+.5)/n-.5)*d;
        for(let v=1.94;v<6;v+=3.54)b.panel(u,v,.034,d/n-.851,2.62,glass,S.glass);
        b.box(u-d/n*.5,3.72,.131,.207,7.45,.556,white);
      }
    }});
    roofServices(b,2245.05,halls.ground+7.437,-533.34,-.589,2);
  }
  for(let i=0;i<4;i++){
    const h=w.byId.get(services[i]);
    if(!h)continue;
    if(i===1||i===2){
      const r=(h.maxX-h.minX)*.497;
      b.cyl(h.x,h.ground+h.height/2-.264,h.z,r,r,h.height+.679,white,16);
      b.cyl(h.x,h.ground+h.height-.136,h.z,r+.124,r+.124,.322,zinc,16);
      b.cyl(h.x,h.ground+h.height+.349,h.z,.557,r,.597,pearl,16);
    }else{
      building(b,w,h,h.ground,h.height,zinc,{trim:pearl,roof:steel,face:d=>{
        b.panel(0,2.17,.04,d-.864,2.293,slate);
        for(let l=0;l<9;l++)b.panel(0,1.21+l*.25,.078,d-.941,.161,zinc);
        b.box(0,3.394,.196,d-.62,.094,.45,white);
      }});
      if(!i)roofServices(b,h.x,h.ground+h.height,h.z,1.017,3);
    }
  }
  for(let pos of labInfill){
    const h=matches(w,...pos);
    if(h)pavilion(b,w,h,h.ground,h.height,pearl,zinc);
  }
  labGrounds(b,w);
}

// Parque Desportivo da Rodovia, east bank. Dimensions include the narrow
// runoff around each pitch. Both north-facing five-a-side fields share a net.
const pitches=[
  [1773.8,-364.65,-.505,104.74,67.18],
  [1832.2,-410.95,1.063,54.46,32.62],
  [1862.4,-445.45,-.504,44.31,22.94],
  [1901.65,-467.1,-.504,44.86,22.94],
  [1901.9,-422.6,-.504,73.28,48.87]
];
const basketball=[[1944.5,-493],[1976.5,-510.7]];
const beach=[[1983.3,-479.4,-.511,40.59,31.76],[1958.8,-463,1.054,26.43,17.92],[1943.2,-454.1,1.054,26.43,17.92]];
const grandstands=[
  [1786.38,-329.44,-.551,39.07,5],[1987.02,-455.59,-.513,45.21,4],[2004.76,-492.06,-2.083,28.98,4]
];
const changing=1322598166;
const nets=new WeakMap();
function prepareFields(w){
  claim(w,changing,3.713);
  const runs=[];
  // Leave the mapped paths and the gates through the ball-stop nets open.
  // The posts and the collision endpoints use exactly the same runs.
  for(const [i,[x,z,a,L,B]] of pitches.entries()){
    const at=frame(x,z,a),u=L/2-.133,v=B/2-.136;
    for(const s of both){
      for(const end of [true,false]){
        if(i===3&&s===-1&&end)continue;
        const extent=end?v:u;
        const height=end?(L>60?6.6:4.7):(i===0?4.7:3.58);
        const point=k=>end?at(u*s,k):at(k,v*s);
        const gate=end?.59*extent:.538*extent;
        for(const [start,finish] of [[-extent,-gate-1.42],[-gate+1.42,gate-1.42],[gate+1.42,extent]]){
          let l=start;
          for(let k=start;k<=finish+.47;k+=.47){
            const r=Math.min(k,finish),[u,v]=point(r);
            const road=w.nearestRoad(u,v,{maxKind:12,limit:4});
            const clear=!road||road.dist>road.road.width*.5+.644;
            if(clear&&r<finish)continue;
            const hi=clear?finish:r-.461;
            if(hi>l+1.88){
              const p=point(l),q=point(hi);
              const [cx,cz]=point((hi+l)/2);
              runs.push([p,q,height]);
              w.solid(cx,cz,hi-l,.117,end?a+PI*.5:a,height);
            }
            l=r+.47;
          }
        }
      }
    }
  }
  nets.set(w,runs);
  for(const [x,z,a,len,n] of grandstands)w.solid(x,z,len,n*.723,a,n*.311);
  // A second narrow changing block follows the footpath between the fields.
  w.solid(1864.19,-408.83,35.64,4.24,1.059,3.68);
}
function ballFence(b,w,p,q,height){
  const n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/4.44);
  const at=t=>{
    const x=mix(p[0],q[0],t/n),z=mix(p[1],q[1],t/n);
    return [x,w.height(x,z),z];
  };
  const above=([x,y,z],h)=>[x,y+h,z];
  for(let i=0;i<=n;i++){
    const start=at(i);
    b.box(...above(start,height*.498),.089,height+.124,.089,green);
    if(i===n)continue;
    const end=at(i+1);
    // Thin wire profiles, in the same batch as the pitch. Tall posts alone
    // suggest a ball-stop in flight, so omit its wires from the aerial pass.
    if(b.trim!==undefined)continue;
    for(const y of [.189,1.016,1.876,height-.064]){
      b.face(above(start,y),above(end,y),above(end,y+.037),above(start,y+.037),green);
    }
    for(let k=1;k<5;k++){
      const left=at(i+k*.199),right=at(i+k*.199+.005);
      b.face(above(left,.189),above(right,.189),above(right,height),above(left,height),green);
    }
  }
}
function goal(b,f,x,d,h,s,c){
  const depth=d>4.83?1.091:.76;
  b.box(...f(x,0,h),.131,.139,d+.115,c);
  for(let m of both){
    const edge=m*d*.5;
    b.box(...f(x,edge,h/2),.128,h,.128,c);
    b.beam(f(x,edge,h),f(x+s*depth,edge,.106),.069,.071,c);
    b.beam(f(x,edge,.143),f(x+s*depth,edge,.096),.067,.069,c);
  }
  if(b.trim!==undefined)return;
  // Open white nylon net. No transparent material or extra render pass.
  const n=Math.ceil(d/.359);
  for(let i=0;i<n;i++){
    const z=d*(i/n-.5);
    b.face(f(x,z,h),f(x,z+.021,h),f(x+s*depth,z+.021,.124),f(x+s*depth,z,.124),pearl);
  }
  for(let k=0;k<8;k++){
    const u=x+s*depth*k/8,y=h*(1-k/8)+.045;
    b.face(f(u,-d/2,y),f(u,d/2,y),f(u,d/2,y+.024),f(u,-d/2,y+.024),pearl);
  }
}
function football(b,w,x,z,a,L,B,beach=false){
  const f=field(w,x,z,a),margin=L>90?1.52:1.43;
  const u=L/2-margin,v=B/2-1.44;
  const scale=Math.min(u/51,v/32),r=9.15*scale;
  const markings=beach?0x387da9:enamel;
  const ground=beach?sand:i=>i%4<2?0x497e51:0x52895b;
  b.in(x,0,z,a,()=>{
    grid(b,f,0,0,L,B,.081,ground,beach?S.earth:S.grass,4.933,5.48);
    const y=.141;
    const line=(x,z,X,Z)=>stripe(b,f,x,z,X,Z,.129,y,markings,3.782);
    for(const s of both){
      line(-u,v*s,u,v*s);
      line(u*s,-v,u*s,v);
      goal(b,f,s*u,L>90?7.32:L>55?5.03:beach?5.47:3.42,L>90?2.447:2.036,s,beach?0xf9a629:white);
      if(beach)continue;
      for(const [depth,span] of [[16.5,20.15],[5.5,9.16]]){
        const half=span*scale,edge=s*(u-depth*scale);
        line(edge,-half,edge,half);
        for(let t of both)line(edge,t*half,s*u,t*half);
      }
      const spot=s*(u-11*scale);
      stripe(b,f,spot,-.154,spot,.154,.305,y,markings);
      const angle=Math.acos(5.5/9.15),start=s===1?PI:0;
      oval(b,f,spot,0,r,r,.129,y,markings,14,start-angle,start+angle);
    }
    if(!beach){
      line(0,-v,0,v);
      stripe(b,f,0,-.17,0,.17,.34,y,markings);
      oval(b,f,0,0,r,r,.129,y,markings);
    }
  });
}
function basket(b,f,s){
  const x=s*15.361,z=0;
  b.box(...f(x,z,1.751),.198,3.57,.196,slate);
  b.box(...f(x,z,1.017),.386,1.86,.383,blue);
  b.beam(f(x,z,2.38),f(s*13.383,z,3.527),.164,.132,slate);
  b.box(...f(s*14.37,z,3.581),2.021,.151,.173,slate);
  const y=f(x,z,0)[1];
  b.in(s*13.292,y,0,s*PI*.5,()=>{
    b.box(0,3.557,0,1.839,1.226,.121,pearl);
    b.panel(0,3.36,.083,.68,.544,slate);
    b.panel(0,3.369,.089,.587,.461,pearl);
    b.box(0,3.119,.148,.289,.086,.298,0xe25632);
    if(b.trim!==undefined)return;
    for(let i=0;i<10;i++){
      const a=i*TAU/10,k=a+TAU/10;
      const p=(angle,y,r)=>[r*Math.sin(angle),y,.367+r*Math.cos(angle)];
      b.face(p(a,3.112,.229),p(k,3.112,.229),p(k,3.171,.229),p(a,3.171,.229),0xdb411b);
      b.face(p(a,3.111,.224),p(a+.107,3.111,.224),p(k+.107,2.754,.139),p(k,2.754,.139),white);
    }
  });
}
function basketballCourt(b,w,x,z){
  const a=-.504,f=field(w,x,z,a);
  b.in(x,0,z,a,()=>{
    grid(b,f,0,0,36.375,18.614,.073,0xe0ce84,0,4.9);
    grid(b,f,0,0,28.18,15.148,.127,0x679bc3,0,4.9);
    const y=.183;
    const line=(x,z,X,Z)=>stripe(b,f,x,z,X,Z,.108,y,enamel);
    line(0,-7.5,0,7.5);
    oval(b,f,0,0,1.817,1.817,.106,y,enamel,24);
    for(const s of both){
      basket(b,f,s);
      line(-14,7.5*s,14,7.5*s);
      line(14*s,-7.5,14*s,7.5);
      line(8.211*s,-2.452,8.211*s,2.452);
      for(const v of both){
        line(8.211*s,v*2.452,14*s,v*2.452);
        line(11.25*s,v*6.568,14*s,v*6.568);
      }
      oval(b,f,8.211*s,0,1.781,1.781,.104,y,enamel,24);
      const center=s===1?PI:0;
      oval(b,f,12.363*s,0,6.648,6.648,.109,y,enamel,24,center-1.408,center+1.408);
    }
  });
}
function sportsNet(b,f,span,height,tennis){
  for(const s of both){
    b.box(...f(0,s*span,height*.51),.112,height+.128,.112,tennis?slate:blue);
    if(!tennis)b.box(...f(0,s*span,1.046),.263,1.963,.262,0x3394ba);
  }
  const n=Math.ceil(span/.331);
  for(let i=0;i<n;i++){
    const low=tennis?.138:height-.971;
    const yr=t=>height-(tennis?.136:.034)*Math.sin(PI*t/n);
    const z=span*(2*i/n-1),Z=span*(2*(i+1)/n-1);
    b.face(f(0,z,yr(i)),f(0,Z,yr(i+1)),f(0,Z,yr(i+1)+.08),f(0,z,yr(i)+.08),white);
    if(b.trim!==undefined)continue;
    b.face(f(0,z,low),f(0,z+.023,low),f(0,z+.023,yr(i)),f(0,z,yr(i)),slate);
    for(let j=0;j<4;j++){
      const t=j/4,y=mix(low,yr(i),t),Y=mix(low,yr(i+1),t);
      b.face(f(0,z,y),f(0,Z,Y),f(0,Z,Y+.028),f(0,z,y+.028),slate);
    }
  }
}
function volley(b,w,x,z,a,L,B){
  const f=field(w,x,z,a);
  b.in(x,0,z,a,()=>{
    grid(b,f,0,0,L,B,.083,sand,S.earth,4.313);
    path(b,f,[[-8,-4],[-8,4],[8,4],[8,-4],[-8,-4]],.123,.133,blue);
    sportsNet(b,f,4.931,2.477,false);
  });
}
function steps(b,w,x,z,a,length,rows){
  const f=field(w,x,z,a),n=Math.ceil(length/4.83);
  b.in(x,0,z,a,()=>{
    for(let k=0;k<rows;k++){
      const v=.723*(k-(rows-1)/2),h=(k+1)*.311;
      for(let j=0;j<n;j++){
        const u=((j+.5)/n-.5)*length;
        b.box(...f(u,v,h/2-.127),length/n+.018,h+.246,.724,0xc0beba,S.stone);
        b.box(...f(u,v-.012,h+.009),length/n+.029,.063,.758,pearl);
      }
    }
    railRun(b,f,[-length/2,rows*.366],[length/2,rows*.366],rows*.311,rows*.311+.985,4.09,steel);
  });
}
function floodlight(b,w,x,z,a,h,n=2){
  b.in(x,w.height(x,z),z,a,()=>{
    b.cyl(0,h/2,0,.098,.208,h+.242,steel,7,0,0,1,false);
    b.cyl(0,.41,0,.296,.341,1.017,zinc,7);
    b.box(0,h-.32,0,n*1.011,.137,.134,coal);
    for(let k=0;k<n;k++){
      const u=(k-(n-1)*.5)*.926;
      b.box(u,h,.04,.858,.673,.367,slate);
      b.face([u-.384,h-.338,.115],[u+.384,h-.338,.115],[u+.384,h+.251,.527],[u-.384,h+.251,.527],0xfffce6,S.lamp);
    }
  });
}
function solarPanels(b,x,y,z,a,n){
  b.in(x,y,z,a,()=>{
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*5.013;
      b.box(u,.085,0,3.892,.182,2.104,zinc);
      b.face([u-1.911,.828,-1.031],[u-1.911,.2,1.015],[u+1.911,.2,1.015],[u+1.911,.828,-1.031],navy,S.glass);
      for(let k=0;k<=4;k++){
        const x=u+(k-2)*.961;
        b.beam([x,.849,-1.041],[x,.218,1.041],.036,.058,zinc);
      }
    }
  });
}
function changingRooms(b,w){
  const h=w.byId.get(changing);
  if(h){
    building(b,w,h,h.ground,h.height,0x9d8e82,{trim:white,roof:pearl,tex:S.stone,face:(d,i,x,z)=>{
      const low=w.height(x,z)-h.ground;
      b.panel(0,2.935,.043,d,.526,glass,S.glass);
      b.box(0,3.649,.23,d+.25,.267,.649,white);
      if(d>2.5){
        b.panel(0,low+1.267,.067,1.85,2.503,slate);
        b.panel(0,low+1.282,.078,.051,2.491,zinc);
      }
    }});
    for(const [x,z] of [[1951.5,-432.1],[1960.4,-437]])solarPanels(b,x,h.ground+h.height,z,.391,2);
  }
  const x=1864.19,z=-408.83,a=1.059;
  b.in(x,w.height(x,z),z,a,()=>{
    b.box(0,1.308,0,35.64,4.56,4.24,0xbfb8ab,S.stone);
    b.box(0,3.596,0,35.93,.212,4.68,pearl);
    for(const s of both)b.in(0,0,2.117*s,s===1?0:PI,()=>{
      for(let i=0;i<7;i++){
        const u=(i-3)*5.063;
        b.panel(u,2.938,.091,4.815,.551,glass,S.glass);
        b.panel(u+.787,1.042,.089,1.635,2.548,slate);
        b.box(u-2.52,1.576,.051,.172,3.837,.442,white);
      }
    });
    for(const k of [-12.64,-2.026,9.37])solarPanels(b,k,3.77,0,-.734,1);
  });
}
function parkSign(b,w,x,z,a,title='PARQUE DESPORTIVO DA RODOVIA'){
  b.in(x,w.height(x,z),z,a,()=>{
    b.box(0,2.037,0,.716,4.247,.228,white);
    b.cyl(0,4.149,0,.334,.334,.119,white,16,0,0,.372);
    for(const s of both)b.in(0,2.212,.126*s,s===1?0:PI,()=>{
      // The park's freestanding white blades carry a vertical inscription.
      const turn={panel:(x,y,z,w,h,color,tex,u,v,s,t)=>{
        const X=x+w/2,Y=y+h/2;
        b.face([h-Y,x-w/2,z],[h-Y,X,z],[-Y,X,z],[-Y,x-w/2,z],color,tex,[s,t,s+u,t,s+u,t+v,s,t+v]);
      }};
      words(turn,0,0,0,3.658,.181,title,slate,0,2.42);
    });
  });
}
function playingFields(b,w){
  for(const pitch of pitches)football(b,w,...pitch);
  for(const court of basketball)basketballCourt(b,w,...court);
  football(b,w,...beach[0],true);
  for(let i=1;i<beach.length;i++)volley(b,w,...beach[i]);
  for(const run of nets.get(w)||[])ballFence(b,w,...run);
  for(const stand of grandstands)steps(b,w,...stand);
  for(let [x,z,a,height,count] of [[1711,-368,-1.294,15,3],[1760,-397.5,-.504,18,4],
      [1802.5,-419.5,.048,16,3],[1813.75,-347.75,2.637,16,3],[1847.5,-424.5,.442,13,2],
      [1889.5,-444.25,2.639,14,3],[1923.5,-460.5,.221,12,2],[1883.75,-383,2.237,15,3],
      [1945.75,-415.5,2.861,15,3],[1927,-486,-1.097,12,2],[1967.5,-494.5,-.5,13,3],
      [1984.75,-526.5,.213,11,2],[1955,-445,2.97,13,2],[2009.75,-479,2.948,13,3]]){
    floodlight(b,w,x,z,a,height,count);
  }
  changingRooms(b,w);
  parkSign(b,w,1806.16,-434.7,2.628);
  parkSign(b,w,2020.69,-466.6,-1.911);
  rowOfTrees(b,w,[[1713,-380],[1758,-404],[1800,-432]],8,721,true);
  rowOfTrees(b,w,[[1809,-437],[1850,-458.7],[1903,-487.5],[1948,-512.5],[1982,-530.7]],16,872,true);
  rowOfTrees(b,w,[[1749,-306],[1821,-345],[1861,-371]],7,838);
}

// Skate geometry and wheel/foot contact use the same local coordinates. Each
// runway goes along U, at road heading PI/2 + SKATE. W is the full ramp
// length, D the cross-track span, and top is the length of the flat table.
const SKATE=-.212,cs=Math.cos(SKATE),sn=Math.sin(SKATE),skateAt=frame(1612,-176,SKATE);
export const rodoviaRamps=[
  [4,23,7.8,3.8,1.08,1.84],[.28,33.05,8.48,3.26,.842,2.25],
  [16,18.3,6.17,5.46,.86,1.38],[-5.65,22.95,4.23,6.18,1.22,.93]
].map(([u,v,W,D,h,top])=>{
  const [x,z]=skateAt(u,v);
  return {x,z,a:PI/2+SKATE,u,v,W,D,h,top};
});
function rampHeight(r,u,v){
  const along=clamp((r.W*.5-Math.abs(u-r.u))*2/(r.W-r.top),0,1);
  const side=clamp((r.D*.5-Math.abs(v-r.v))/.591,0,1);
  return r.h*along*side;
}
function bowlHeight(u,v){
  // Rounded multi-lobed plywood transition, with a shallower roll-in lip
  // on the plaza side. Negative distances are the flat base of the bowl.
  const rounded=(x,z,w,d,r)=>{
    const dx=Math.abs(u-x)-w+r,dz=Math.abs(v-z)-d+r;
    return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz))-r;
  };
  const sd=Math.min(rounded(-4.37,-.91,3.994,7.53,2.021),
    rounded(4.086,.03,3.738,6.26,1.911),rounded(.816,3.091,9.183,3.68,2.199));
  const y=clamp(1+sd/2.342,0,1);
  const height=1.89-1.08*clamp((v-2.27)*.246,0,1)*clamp((3.471-Math.abs(u-1.313))*.527,0,1);
  return height*y*y*clamp((1.092-sd)/.949,0,1);
}
export function rodoviaDeck(x,z,base){
  const dx=x-1612,dz=z+176,u=dx*cs+dz*sn,v=dz*cs-dx*sn;
  if(u>=-9.51&&u<=11.13&&v>=-9.61&&v<=7.94)return base+bowlHeight(u,v);
  for(const r of rodoviaRamps)if(Math.abs(r.u-u)<r.W/2&&Math.abs(r.v-v)<r.D/2)return base+rampHeight(r,u,v);
  return base;
}

const towerAt=frame(1646.16,-220.113,-.321);
const hotel=1353955404,zome=[757101419,885603504];
const clubs=[884706817,...Array.from({length:19},(_,i)=>1556436681-i)];
const toiletPods=[[1655.67,-167.48,2.63],[1658.67,-178.03,1.763],[1659.76,-182.26,1.562]];
function prepareComplex(w){
  claim(w,office,10.68);claim(w,af,7.63);claim(w,hotel,22.87);
  for(const [k,id] of zome.entries())claim(w,id,7.89+3.46*k);
  for(const id of clubs)claim(w,id,3.456);
  for(const pos of [[1652.9,-245.6],[1696,-341.5],[1676.3,-329.3]])claim(w,matches(w,...pos),3.29);
  claim(w,1556521960,4.27);
  // A single aerial infill polygon had filled in the passage under the
  // climbing arch. Replace it with the two supports inside this same cell.
  const infill=matches(w,1651.7,-216.2);
  if(infill){
    infill.special=true;
    for(const body of w.colliders.query(infill.x,infill.z,1)){
      if(body.rings!==infill.rings)continue;
      const [x,z]=towerAt(-3.52,0),ring=rect(x,z,4.078,4.62,-.321);
      Object.assign(body,extents(ring),{rings:[ring],height:12.41});
    }
  }else w.solid(...towerAt(-3.52,0),4.078,4.62,-.321,12.41);
  w.solid(...towerAt(3.42,0),3.773,4.28,-.321,12.41);
  for(const [x,z,r] of toiletPods)w.solid(x,z,r*1.637,r*1.637,0,2.972);
}
function gripPanel(b,p,q,r,random,orange=false){
  const orangePaint=0xac602c;
  const bary=(u,v)=>p.map((x,k)=>x+u*(q[k]-x)+v*(r[k]-x));
  const a=bary(.035,.243),d=bary(.972,.019),e=bary(.042,.927);
  b.face(p,q,d,a,orangePaint);b.face(q,r,e,d,orangePaint);b.face(r,p,a,e,orangePaint);
  b.tri(a,d,e,orange?0xc57139:random()>.493?0x393e47:0x32353e);
  if(b.trim!==undefined)return;
  // Specify the colour and location once on the triangular facets. The grips
  // are small three-dimensional rocks, not an unbounded spray of particles.
  const grips=[0xf1ad37,0x3784a8,0xaff18b,0xc84849,0x9d7bb0,0xeddfac];
  for(let i=0;i<10;i++){
    const u=.068+random()*.83,v=.05+random()*(.887-u);
    const [x,y,z]=bary(u,v);
    const c=grips[Math.floor(random()*grips.length)],s=.065+random()*.077;
    const a=[x-s,y-.033,z],d=[x-.044,y+s,z],e=[x+s,y-.024,z];
    const m=[x,y,z+.124],n=[x,y,z-.124];
    b.tri(a,m,d,c);b.tri(d,m,e,tint(c,.87));b.tri(e,m,a,tint(c,.79));
    b.tri(a,d,n,c);b.tri(d,e,n,tint(c,.87));b.tri(e,a,n,tint(c,.79));
  }
}
function climbingArch(b,w){
  const x=1646.16,z=-220.113,a=-.321,y=w.height(x,z);
  const random=rng(68291);
  b.in(x,0,z,a,()=>{
    const f=field(w,x,z,a);
    grid(b,f,0,0,15.78,10.36,.068,0x585352,S.asphalt,3.472,4.272);
    path(b,f,[[-7.785,-5.098],[-7.785,5.098],[7.785,5.098],[7.785,-5.098],[ -7.785,-5.098]],.149,.119,zinc);
  });
  b.in(x,y,z,a,()=>{
    const bay=(s,face)=>[
      [s*1.49,-.23,face*2.091],[s*(s>0?5.241:5.572),-.23,face*2.227],
      [s*6.108,6.772,face*3.554],[s*1.261,6.986,face*2.91],
      [s*7.448,11.629,face*2.635],[s*2.108,12.162,face*3.656]
    ];
    for(const side of both){
      const [p,q,r,t,g,h]=bay(side,1),[P,Q,R,T,G,H]=bay(side,-1);
      const panel=(a,k,u,v,orange=false)=>{
        gripPanel(b,a,k,u,random,orange);gripPanel(b,a,u,v,random);
      };
      panel(p,q,r,t,side>0);panel(q,Q,R,r);panel(Q,P,T,R);
      panel(P,p,t,T,true);panel(t,r,g,h);panel(r,R,G,g);panel(R,T,H,G);
      b.face(g,G,H,h,slate);
    }
    const l=bay(-1,1),r=bay(1,1),L=bay(-1,-1),R=bay(1,-1);
    gripPanel(b,l[3],r[3],r[5],random);gripPanel(b,l[3],r[5],l[5],random);
    gripPanel(b,R[3],L[3],L[5],random);gripPanel(b,R[3],L[5],R[5],random);
    b.face(l[3],L[3],R[3],r[3],0x592f24);b.face(l[5],r[5],R[5],L[5],steel);
    const cap=[l[4],l[5],r[5],r[4],R[4],R[5],L[5],L[4]];
    for(let i=0;i<8;i++){
      const end=p=>[p[0]*1.106,p[1]+.099,p[2]*1.189];
      const p=end(cap[i]),q=end(cap[(i+1)%8]);
      b.tri([0,12.333,0],p,q,0xb7b5ab);
      b.beam(p,q,.149,.147,pearl);
    }
  });
}
function skatePark(b,w){
  const pad=w.areas.query(1621,-151,1).find(p=>p.kind===7&&Math.abs(p.x-1621)<1);
  if(pad){
    // Scalloped concrete park boundary, including the openings toward the
    // cycle path. Use the actual outline instead of a rectangular decal.
    const ring=pad.rings[0],faces=earcut(ring);
    const at=i=>[ring[2*i],w.height(ring[2*i],ring[2*i+1])+.054,ring[2*i+1]];
    for(let i=0;i<faces.length;i+=3){
      const p=at(faces[i]),q=at(faces[i+1]),r=at(faces[i+2]);
      b.tri(p,q,r,0xc9c6c1,S.stone,[p[0]/4,p[2]/4,q[0]/4,q[2]/4,r[0]/4,r[2]/4]);
    }
    for(let i=9;i<43;i++){
      const p=at(i),q=at(i+1);
      b.beam(p,q,.287,.278,pearl);
    }
  }
  b.in(1612,0,-176,SKATE,()=>{
    const f=field(w,1612,-176,SKATE);
    const fine=b.trim===undefined;
    const n=fine?48:19,m=fine?41:15;
    const ramp=[0xa87356,0xa97056,0xa57359];
    const sample=(i,j)=>{
      const x=mix(-9.513,11.121,i/n),z=mix(-9.578,7.934,j/m);
      return f(x,z,.083+bowlHeight(x,z));
    };
    let row=Array.from({length:n+1},(_,i)=>sample(i,0));
    for(let j=1;j<=m;j++){
      const next=Array.from({length:n+1},(_,i)=>sample(i,j));
      for(let i=0;i<n;i++){
        b.face(row[i],next[i],next[i+1],row[i+1],ramp[i%3],S.stone,[0,0,0,.273,.233,.273,.233,0]);
      }
      row=next;
    }
    railRun(b,f,[-8.688,-8.603],[-8.687,5.889],.059,2.553,3.61,slate);
    railRun(b,f,[-8.692,-8.616],[-.384,-8.618],.059,2.55,3.11,slate);
    for(const r of rodoviaRamps){
      const cross=[-r.D/2,-r.D/2+.591,r.D/2-.591,r.D/2];
      const along=[-r.W/2,-r.top/2,r.top/2,r.W/2];
      const p=(i,j)=>{
        const x=r.u+along[i],z=r.v+cross[j];
        return f(x,z,.08+rampHeight(r,x,z));
      };
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        b.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),j===1?i===1?0x7d685e:0xb58668:slate,S.stone);
      }
      for(const i of [1,2])b.beam(p(i,1),p(i,2),.067,.09,zinc);
    }
    for(let [x,z,l] of [[5.47,30.398,7.98],[-2.65,19.22,5.28],[7.63,10.721,7.816]]){
      for(const s of both)b.box(...f(x+l*.401*s,z,.289),.082,.578,.096,slate);
      b.beam(f(x-l/2,z,.561),f(x+l/2,z,.561),.097,.105,zinc);
    }
    for(let z of [21.54,24.49]){
      b.box(...f(-2.187,z,.246),1.926,.45,.461,steel);
      b.box(...f(-2.187,z,.479),1.948,.069,.507,wood);
    }
  });
}
function fitness(b,w){
  const surface=field(w,0,0);
  const corners=[[1634.55,-192.081],[1630,-219.58],[1610.12,-201.155]];
  const p=([x,z])=>surface(x,z,.095);
  b.tri(...corners.map(p),0x3f4350,S.asphalt,[0,0,-1.21,-6.84,-5.89,-2.62]);
  path(b,surface,[...corners,corners[0]],.097,.177,0x9c5e55);
  b.in(1624.21,0,-204.11,-.736,()=>{
    const f=field(w,1624.21,-204.11,-.736);
    for(let i=0;i<5;i++){
      const x=(i-2)*2.028,h=i<3?2.492:1.55;
      for(let s of both){
        b.cyl(...f(x,s*.89,h/2),.078,.078,h+.29,slate,6);
        for(let top of [.386,h])b.cyl(...f(x,s*.89,top),.107,.107,.099,0xc24232,6);
      }
      b.beam(f(x,-.89,h),f(x,.89,h),.065,.079,steel);
      if(i<2)for(let k=0;k<6;k++){
        const u=x+.34*k;
        b.beam(f(u,-.695,h),f(u,.695,h),.061,.063,slate);
      }
    }
    for(let z of [-.89,-.713,.713,.89])b.beam(f(-4.056,z,2.492),f(0,z,2.492),.08,.087,steel);
    for(let z of [3.39,4.21]){
      for(let x of [-1.6,1.6])b.box(...f(x,z,.64),.106,1.26,.106,slate);
      b.beam(f(-1.609,z,1.248),f(1.609,z,1.248),.08,.081,zinc);
    }
  });
}
function whiteRibs(b,w){
  // The footbridge already owns its deck and railings. Span the path with
  // independent curved white steel ribs, keeping its entire width open.
  const x=1676.74,z=-158.61,a=.698,y=w.height(x,z);
  b.in(x,y,z,a,()=>{
    for(const s of both){
      const nodes=[[-6.32,0,s*2.33],[-6.32,2.67,s*2.28],[-5.47,3.924,s*2.13],
        [-2.81,4.114,s*1.396],[0,3.973,s*.924],[2.81,4.114,s*1.396],[5.47,3.924,s*2.13],
        [6.32,2.67,s*2.28],[6.32,0,s*2.33]];
      for(let i=0;i<32;i++)b.beam(curve(nodes,i/4),curve(nodes,(i+1)/4),.152,.152,white);
    }
    for(let i=-6;i<=6;i++){
      const u=i*.74,v=1.029+Math.abs(i)*.152;
      b.beam([u,3.934,-v],[u,3.934,v],.038,.052,pearl);
    }
  });
  for(const [x,z,r] of toiletPods){
    const y=w.height(x,z);
    b.cyl(x,y+1.314,z,r,r,2.953,0xbeb9b1,15,S.stone);
    b.cyl(x,y+2.931,z,r+.282,r+.282,.226,pearl,15);
    b.in(x,y,z,.967,()=>{
      b.box(0,1.243,r,1.202,2.492,.193,0x825c48,S.stone);
      words(b,0,2.259,r+.123,1,.245,'WC',white);
      b.box(.392,1.098,r+.161,.079,.367,.085,zinc);
    });
  }
  for(const [x,z,a] of [[1647.19,-176.76,.36],[1664.36,-173.64,1.031],[1664.37,-184.48,-.266]]){
    b.in(x,w.height(x,z),z,a,()=>{
      const nodes=[[0,0,0],[.521,3.641,.16],[1.76,4.45,0],[4.177,3.995,-.51],[6.68,4.358,-1.23]];
      for(let i=0;i<16;i++)b.beam(curve(nodes,i/4),curve(nodes,(i+1)/4),.184,.184,white);
    });
  }
  b.in(1653.92,w.height(1653.92,-156.25),-156.25,-.851,()=>{
    for(let z of [-1.146,1.146]){
      for(let i=-3;i<=3;i++){
        const u=i*1.361;
        for(let j=-4;j<=4;j++){
          const length=2*Math.sqrt(.238-j*j*.0121);
          b.box(u+j*.108,.594,z,.097,.083,length,wood);
        }
        for(const s of both)b.box(u+s*.259,.296,z,.043,.561,.044,white);
      }
    }
    b.box(0,.923,0,10.714,.157,.851,white);
    for(let i=-2;i<=2;i++)b.box(i*2.427,.427,0,.068,.871,.143,white);
  });
}

// https://www.ihg.com/holidayinn/hotels/us/en/braga-portugal/bgzga/hoteldetail
// West arrival facade, with three light storeys over a recessed dark ribbon.
function lodging(b,w){
  const h=w.byId.get(hotel);
  if(!h)return;
  const H=h.height;
  building(b,w,h,h.ground,H,0xe6e1d7,{roof:0xb6b8b2,tex:0,trim:zinc,face:(d,i,x,z)=>{
    const y=w.height(x,z)-h.ground;
    const n=Math.max(2,Math.round(d/3.407));
    // The short south face is reserved for the mapped Cervejaria.
    if(i!==5){
      b.panel(0,1.718,.042,d+.013,5.193,0x4f4a45,S.stone);
      for(let j=0;j<n;j++){
        const u=(j+.5)*d/n-d/2;
        if((j+2*i)%5<3)b.panel(u,1.896,.067,d/n-.247,3.407,glass,S.glass);
        b.box(u-d/(2*n),1.82,.095,.086,4.528,.215,coal);
      }
    }
    b.box(0,4.245,.19,d+.276,.314,.675,pearl);
    b.box(0,9.767,.114,d+.147,3.367,.371,0x373a3d);
    b.box(0,11.548,.197,d+.356,.243,.724,coal);
    b.box(0,H+.072,.121,d+.18,.073,.165,0xa0e880,S.lamp);
    for(let j=0;j<n;j++){
      const u=(j+.5)*d/n-d*.5;
      for(let k=0;k<5;k++){
        if(k===0&&i===6&&j===4)continue;
        const v=6.136+3.614*k;
        const t=k===1?.362:.104,width=k===1?1.138:1.074;
        b.panel(u,v,t-.019,width+.131,2.218,k===1?coal:0x87847a);
        b.panel(u,v-.063,t,width,1.934,k===1?0x476075:glass,S.glass);
        if(k!==1){
          b.panel(u,v+1.054,.116,width+.058,.231,0xb7b2aa);
          b.panel(u,v-1.071,.127,width,.057,0x857f73);
        }
      }
      b.panel(u-d/n*.5,17.332,.042,.032,11.19,0xb1b1aa);
    }
    for(const v of [13.912,17.525,21.141])b.panel(0,v,.052,d,.034,0xbdb9b2);
    if(i===6){
      // Keep the doorway fixed to its surveyed approach when the hotel
      // directory is mounted independently of these architectural details.
      slidingDoors(b,-6.27,y,.163,6.324,3.797,0x886e4c);
      b.box(-6.27,4.024,1.381,7.014,.224,2.746,slate);
      b.box(-6.27,5.968,.168,1.088,1.088,.284,0x437749);
      words(b,-6.27,5.928,.337,.904,.822,'H',0xe8ffdc,2);
      words(b,-6.27,5.069,.18,4.28,.473,'Holiday Inn',0x427053,1);
    }
    if(i===6||i===7){
      const u=(i===6?-1:1)*(d/2-6.718);
      words(b,u,H+.848,0,11.136,1.187,'Holiday Inn',0x81b442,1);
    }
  }});
  for(const [x,z,a,n] of [[1624.7,-299.86,1.061,4],[1638.9,-284.68,1.061,2],[1635.36,-313.68,-.496,3]]){
    roofServices(b,x,h.ground+H,z,a,n);
  }
}
function sportsOffices(b,w){
  for(const id of [office,af,...zome]){
    const h=w.byId.get(id);
    if(!h)continue;
    const levels=id===office||id===zome[1]?3:2;
    const H=h.height;
    building(b,w,h,h.ground,H,white,{trim:pearl,roof:0x918e85,face:(d,i,x,z)=>{
      if(d<3.19)return;
      const base=w.height(x,z)-h.ground;
      const front=(id===office&&(i===6||i===2))||(id===af&&i===4)||(id===zome[0]&&d>15.461);
      const n=Math.max(2,Math.floor(d/2.551));
      for(let k=0;k<levels;k++){
        const c=k===0?0x404143:steel;
        const v=H/levels*(k+.463);
        b.panel(0,v,.056,d-.159,2.369,c);
        for(let l=0;l<n;l++){
          const u=((l+.5)/n-.5)*d;
          b.panel(u,v,.077,d/n-.141,2.138,glass,S.glass);
          b.panel(u,v+.501,.109,d/n-.127,.047,pearl);
        }
        b.box(0,v+1.234,.163,d-.059,.175,.44,zinc);
      }
      if(front){
        const c=id===af?0x8e2738:id===office?slate:0x482447;
        slidingDoors(b,0,base,.173,Math.min(4.79,d-.521),2.866,zinc);
        b.box(0,3.506,.354,d+.033,1.018,.711,c);
        const label=id===office?'COMPLEXO DESPORTIVO':'ASSOCIAÇÃO DE FUTEBOL DE BRAGA';
        words(b,0,3.494,.742,d-.654,.517,id===zome[0]?'ZOME':label,white,1);
      }
    }});
    if(id===af)roofServices(b,1666.83,h.ground+H,-334.66,-.519,3);
  }
  for(const [i,id] of clubs.entries()){
    const h=w.byId.get(id);
    if(!h)continue;
    building(b,w,h,h.ground,h.height,0xafa59b,{trim:steel,roof:0x73706c,face:(d,k,x,z,a)=>{
      if(Math.abs(Math.cos(a))<.75||d>4.023)return;
      const u=w.height(x,z)-h.ground;
      b.panel(0,u+1.317,.034,d-.497,2.653,0x585853);
      for(let l=0;l<5;l++)b.panel(0,u+.437+l*.441,.057,d-.477,.053,steel);
      b.box(0,2.942,.186,d-.016,.458,.403,id===1556436675?blue:white);
      const num=id===1556436675?'ARM · CS5ARM':String(i+1);
      words(b,0,2.925,.431,d-.233,.238,num,id===1556436675?white:slate,0);
    }});
  }
  for(const h of [matches(w,1652.9,-245.6),matches(w,1696,-341.5),matches(w,1676.3,-329.3),w.byId.get(1556521960)]){
    if(h)pavilion(b,w,h,h.ground,h.height,0xccc8be,slate);
  }
}
function playground(b,w){
  const g=field(w,0,0);
  oval(b,g,1711.428,-218.72,.028,.028,13.139,.095,0xcd765f,39);
  for(const [x,z] of [[1704.93,-216.21],[1713.17,-221.81]]){
    b.in(x,w.height(x,z),z,-.459,()=>{
      for(let s of both){
        for(let v of both)b.box(s,1.297,v,.146,2.59,.146,wood);
        b.box(s,2.142,0,.088,.537,2.031,0xe5a239);
      }
      b.box(0,1.431,0,2.247,.157,2.226,wood);
      b.box(0,2.682,0,2.445,.164,2.483,0x37919e);
      b.beam([0,1.46,1.019],[0,.244,3.921],.122,.795,zinc);
      for(const s of both)b.beam([s*.406,1.572,1.019],[s*.406,.354,3.921],.204,.114,blue);
      for(let i=0;i<5;i++)b.box(0,.271*i+.211,-1.276,.817,.085,.118,wood);
    });
  }
  for(let [x,z,a] of [[1692.1,-264.7,-.553],[1696.9,-270.1,-.553]]){
    b.in(x,w.height(x,z),z,a,()=>{
      b.box(0,.781,0,2.315,.096,.989,wood);
      for(let s of both){
        b.box(0,.429,s*.831,2.244,.131,.342,wood);
        b.box(s*.897,.377,0,.132,.804,.747,steel);
        b.box(s*.897,.329,0,.102,.107,1.821,steel);
      }
    });
  }
}
function radical(b,w){
  sportsOffices(b,w);climbingArch(b,w);fitness(b,w);skatePark(b,w);
  whiteRibs(b,w);playground(b,w);
  for(const [x,z,a] of [[1635.31,-190.15,1.346],[1639.93,-143,1.303],[1624.04,-180.929,-.201],
    [1658.2,-235.9,-.275],[1712.103,-231.18,-.422],[1668.7,-187.67,-1.209]])floodlight(b,w,x,z,a,10.31,2);
  parkSign(b,w,1644.28,-188.86,-1.767,'PARQUE RADICAL');
  parkSign(b,w,1641.81,-209.36,-.279,'ESCALADA');
  rowOfTrees(b,w,[[1627.6,-254.87],[1656.38,-269.74],[1683.88,-284.72]],7,1329);
  rowOfTrees(b,w,[[1683.05,-170.193],[1691,-184.28],[1705.66,-195.57]],5,719);
  rowOfTrees(b,w,[[1647.8,-143.67],[1636.4,-121.15]],3,945);
}

// Complexo das Piscinas. The municipal pools use the existing cut-outs and
// hydrology levels. Only coping, floating ropes and the deck are added here.
const courtAngle=-.509,courtAt=frame(1391.77,-174.36,courtAngle);
const hallWalls=[
  [-14,-18.68,-14,-2],[-14,2,-14,18.43],[-14,18.43,15,18.43],
  [-14,-19.19,7,-19.19],[12,-19.19,29.3,-19.19],[35.1,-19.19,46.6,-19.19],[51.8,-19.19,57.61,-19.19],
  [21.75,-17.07,21.75,-4.01],[21.75,.41,21.75,18.27],
  [21.75,18.27,43.64,18.27],[43.64,18.27,43.64,3.682],[43.64,3.682,54.713,3.682],
  [54.713,3.682,54.713,-17.07]
];
function prepareBaths(w){
  claim(w,piscinas,7.53);
  claim(w,matches(w,1505.55,-185.75),3.614);
  for(const [i,[u,v,U,V]] of hallWalls.entries()){
    w.solid(...courtAt((u+U)/2,(v+V)/2),Math.hypot(u-U,v-V),i<7?.327:.157,
      courtAngle+Math.atan2(V-v,U-u),i<7?2.871:9.35);
  }
}
function aquaticRim(b,w,x,z){
  const pool=w.hydro.at(x,z);
  if(!pool)return;
  const ring=pool.rings[0],y=w.hydro.level(pool,x,z);
  const a=pool.maxX-pool.minX,d=pool.maxZ-pool.minZ;
  const rim=(u,v,r,below=0)=>{
    const X=x+(u-x)*(1+r*2/a),Z=z+(v-z)*(1+r*2/d);
    return [X,below?y-.083:w.height(X,Z)+.088,Z];
  };
  for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1];
    const n=Math.ceil(Math.hypot(dx,dz)/2.69);
    for(let k=0;k<n;k++){
      const p=r=>rim(ring[i]+dx*k/n,ring[i+1]+dz*k/n,r);
      const q=r=>rim(ring[i]+dx*(k+1)/n,ring[i+1]+dz*(k+1)/n,r);
      const sides=s=>rim(ring[i]+dx*s/n,ring[i+1]+dz*s/n,-.144,1);
      b.face(sides(k),sides(k+1),q(-.144),p(-.144),0x6ab2c5,S.slabs);
      b.face(p(-.144),q(-.144),q(.593),p(.593),white,S.slabs);
      b.face(p(.593),q(.593),q(2.081),p(2.081),0xd6c7ad,S.slabs);
    }
  }
  if(a<20)return;
  b.in(x,0,z,-.0125,()=>{
    for(let i=-4;i<=4;i++){
      const u=i*2.569;
      for(let j=0;j<20;j++){
        const v=(j-9.5)*2.721;
        const c=j<2||j>17?0xd75c4d:j%2===0?white:i%2?blue:0xf5c969;
        b.box(u,y+.045,v,.096,.088,2.733,c);
      }
    }
    const f=field(w,x,z,-.0125);
    for(let side of both)for(let end of both){
      const u=side*13.437,v=end*19.614;
      for(let s of both){
        const t=v+s*.404;
        b.beam(f(u+.29*side,t,.061),f(u+.29*side,t,.793),.069,.07,zinc);
        b.beam(f(u+.29*side,t,.793),f(u-.58*side,t,.777),.069,.07,zinc);
        b.beam(f(u-.58*side,t,.777),[u-.58*side,y-.143,t],.069,.07,zinc);
      }
      for(let i=0;i<3;i++)b.box(u-.56*side,y+i*.261,v,.126,.069,.891,white);
    }
  });
}
function poolBuilding(b,w){
  const h=w.byId.get(piscinas);
  if(!h)return;
  const roof=h.ground+h.height;
  building(b,w,h,h.ground,h.height,0x9d9f9e,{roof:0x7d8184,tex:S.stone,trim:pearl,face:(d,i,x,z)=>{
    const step=w.height(x,z)-h.ground;
    const hall=i>=5&&i<=10;
    if(hall){
      const n=Math.max(2,Math.round(d/1.82));
      curtain(b,0,step-.391,.134,d-.177,6.033-step,n,2,slate,0x467483);
      b.box(0,6.813,.223,d+.216,1.395,.593,white);
      b.box(0,6.071,.36,d+.243,.129,.846,zinc);
      if(i===9||i===10)slidingDoors(b,0,step,.232,5.066,3.154,steel);
    }else if(d>3){
      b.panel(0,step+1.764,.054,d-.192,3.33,0x7b756c,S.ashlar);
      b.box(0,step+3.356,.157,d+.089,.28,.482,stone);
      const n=Math.max(2,Math.round(d/2.243));
      curtain(b,0,step+3.574,.156,d-.179,2.307,n,1,slate,glass);
      if(i===3||i===14||i===16){
        slidingDoors(b,0,step,.172,4.474,2.761,steel);
        b.box(0,step+3.356,.351,d-.239,.743,.592,navy);
        words(b,0,step+3.36,.664,d-.616,.422,i===14?'PISCINAS':'PISCINAS DA RODOVIA',pearl,1);
      }
    }
  }});
  barrel(b,[[1485.45,-219.7,1485.45,-191.31],[1501.62,-219.18,1501.62,-191.56],
    [1516,-218.66,1516,-191.79],[1525.57,-213.88,1525.57,-191.956],[1529.23,-210.18,1529.23,-192.033],
    [1531.62,-203.37,1531.62,-192.087]],roof+.081,2.304,white);
  for(let k=0;k<11;k++){
    const u=1455.737+k*2.382;
    b.box(u,roof+.424,-202.886,2.168,.876,9.792,slate);
    b.box(u,roof+.893,-202.886,1.89,.142,9.347,0x6b97a5,S.glass);
  }
  solarPanels(b,1468.03,roof+.02,-192.816,0,7);
  roofServices(b,1480.93,roof,-186.797,0,2);
  roofServices(b,1458.01,roof,-186.743,0,2);
  const annex=matches(w,1505.55,-185.75);
  if(annex)pavilion(b,w,annex,annex.ground,annex.height,zinc,steel);
}
function racquetCourt(b,w,x,z,L,B,padel=false){
  const a=courtAngle+PI/2,f=field(w,x,z,a);
  const length=padel?9.8:11.874,width=padel?4.84:5.48,service=padel?6.752:6.401;
  b.in(x,0,z,a,()=>{
    grid(b,f,0,0,L,B,.063,0x858e91,S.asphalt,4.117);
    grid(b,f,0,0,length*2+.166,width*2+.166,.123,padel?0x2368a9:0x275797,S.asphalt,3.922);
    const line=(u,v,U,V)=>stripe(b,f,u,v,U,V,.095,.186,white);
    for(let s of both){
      line(s*length,-width,s*length,width);
      line(-length,s*width,length,s*width);
      if(!padel)line(-length,s*4.116,length,s*4.116);
      line(s*service,padel?-width:-4.116,s*service,padel?width:4.116);
    }
    line(-service,0,service,0);
    sportsNet(b,f,width+.643,1.057,true);
  });
}
function tennisHall(b,w){
  for(const u of [-6.617,8.173,27.28,38.151,49.12]){
    const indoor=u>19,short=u>46;
    racquetCourt(b,w,...courtAt(u,short?-6.65:.365),short?20.12:35.369,indoor?10.912:14.591,indoor);
  }
  for(const [k,[u,v,U,V]] of hallWalls.entries()){
    const p=courtAt(u,v),q=courtAt(U,V);
    const d=Math.hypot(U-u,V-v);
    if(k<7){
      const at=t=>[mix(p[0],q[0],t),mix(p[1],q[1],t)];
      const n=Math.ceil(d/4.61),h=k<3?1.563:2.891;
      for(let i=0;i<n;i++){
        const [x,z]=at((i+.5)/n);
        b.in(x,w.height(x,z),z,courtAngle+Math.atan2(V-v,U-u),()=>{
          b.box(0,h/2-.121,0,d/n+.027,h+.28,.379,0xc0ad8e,S.ashlar);
          b.box(0,h+.029,0,d/n+.051,.103,.461,stone);
        });
      }
      if(k<3)railRun(b,field(w,0,0),p,q,h,3.114,4.672,slate);
    }else{
      const n=Math.ceil(d/3.596);
      const panel=(start,end,h0,h1,c)=>{
        const vertex=(t,y)=>[mix(p[0],q[0],t),y,mix(p[1],q[1],t)];
        b.face(vertex(start,h0),vertex(end,h0),vertex(end,h1),vertex(start,h1),c);
      };
      for(let i=0;i<=n;i++){
        const x=mix(p[0],q[0],i/n),z=mix(p[1],q[1],i/n),base=w.height(x,z)-.292;
        b.box(x,(1.89+base)/2,z,.177,1.89-base,.177,coal);
        if(i===n||b.trim!==undefined)continue;
        for(let l=0;l<12;l++)panel((i+l/12)/n,(i+(l+.264)/12)/n,base,1.69,slate);
      }
      for(let l=0;l<7;l++)panel(0,1,-6.76+l*1.369,-6.66+l*1.369,coal);
    }
  }
  // Three linked black gables and translucent roof lights. The east padel
  // court is shorter, leaving access to the swimming hall around its end.
  b.in(1391.77,0,-174.36,courtAngle,()=>{
    for(const [u,end] of [[27.28,18.27],[38.151,18.27],[49.12,3.682]]){
      const start=-17.07;
      for(let s of both){
        const v=u+s*5.481;
        for(let k=0;k<9;k++){
          const a=mix(start,end,k/9),z=mix(start,end,(k+1)/9);
          const roof=(x,t)=>[mix(u,v,x),mix(4.033,1.673,x),t];
          b.face(roof(0,a),roof(0,z),roof(1,z),roof(1,a),coal);
          b.face([u+.426*s,3.869,a+.342],[u+.426*s,3.869,a+1.167],
            [u+3.596*s,2.509,a+1.167],[u+3.596*s,2.509,a+.342],0xa8bec7,S.glass);
          b.beam(roof(0,a),roof(1,a),.127,.119,slate);
        }
        for(const z of [start,end]){
          b.beam([u,4.111,z],[v,1.715,z],.157,.191,slate);
          b.beam([v,1.673,z],[v,-7.983,z],.188,.192,coal);
          if(z===start)for(let l=1;l<20;l++){
            const t=l/20,x=mix(u,v,t),y=mix(4.033,1.673,t);
            b.box(x,(y-7.725)/2,z,.102,y+7.725,.093,coal);
          }
        }
      }
    }
    for(const [x,d] of [[9.5,5],[32.2,5.8],[49.2,5.2]]){
      const p=courtAt(x,-19.19),y=w.height(...p);
      b.in(x,y,-19.19,PI,()=>{
        b.box(0,2.802,0,d+.242,.559,.396,slate);
        words(b,0,2.8,.223,d-.261,.264,x<24?'TÉNIS':'PADEL',white,1);
      });
    }
  });
}
function baths(b,w){
  poolBuilding(b,w);
  aquaticRim(b,w,1468,-143.1);aquaticRim(b,w,1507.6,-144.9);
  tennisHall(b,w);
  rowOfTrees(b,w,[[1390,-204],[1421,-221],[1450,-221],[1480,-232],[1503,-230]],9,1511);
  rowOfTrees(b,w,[[1413,-133],[1442,-95],[1470,-97],[1498,-119]],11,1625);
  rowOfTrees(b,w,[[1409,-115],[1437,-106]],3,695);
  for(let u of [9.5,32.2,49.2])trail(b,w,[courtAt(u,-27.5),courtAt(u,-22.3),courtAt(u,-17.35)],2.781,0xd7d1c5);
  trail(b,w,[[1467.99,-241.24],[1468.23,-228.05],[1468.85,-210.9]],3.761,0xd7d1c5);
  trail(b,w,[[1468.21,-227.9],[1451.15,-221.99],[1432,-219.36],[1420.43,-214.62],[1390.03,-199.748]],2.03,0xcac1b2);
  trail(b,w,[[1482,-182.8],[1486.1,-172.58],[1488.5,-153.13],[1495.7,-144.08],[1498.58,-143.93]],1.914,0xe1d5bc);
  for(const [x,z,a] of [[1490,-113,-.432],[1497,-123,.142],[1505,-165,-.475],[1444,-131,-.64]]){
    b.in(x,w.height(x,z),z,a,()=>{
      b.cyl(0,1.14,0,.043,.049,2.369,zinc,7);
      b.cyl(0,2.299,0,.093,1.692,.672,white,10);
      b.cyl(0,1.936,0,1.69,1.692,.111,blue,10);
      for(let s of both){
        b.box(s, .264,.628,.739,.212,1.846,pearl);
        b.beam([s,.326,.032],[s,.723,-.548],.134,.704,0x6998aa);
      }
    });
  }
  for(let [x,z] of [[1414.39,-171.4],[1370,-181.5],[1399.95,-196.46],[1439,-217],[1488,-117]])floodlight(b,w,x,z,1.185,8.322);
}
