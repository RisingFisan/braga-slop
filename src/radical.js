// Parque Radical da Cividade, Rua dos Bombeiros Voluntários. The concrete
// pad follows OSM w223133697 and DGT Ortofotos 2025, including the small
// grass island. Obstacle shapes checked against the overhead park survey.
// https://visitbraga.travel/highlights/desporto-e-lazer/parque-radical-da-cividade/
// https://www.trucksandfins.com/en/spots/skateparks/Parque-Radical-Braga/903
import earcut from 'earcut';
import {TAU,clamp,smoothstep,rng,frame,mix,pointInRing} from './math.js';
import {S} from './surfaces.js';
import {tint} from './geometry.js';

const angle=Math.atan2(-21.9,38.3),cs=Math.cos(angle),sn=Math.sin(angle);
const at=frame(-326.5,518.5,angle);
const toLocal=(x,z)=>[(x+326.5)*cs+(z-518.5)*sn,(z-518.5)*cs-(x+326.5)*sn];
// Metres along and away from the long retaining wall. Retain the rounded
// ends of the park. The final five metres taper towards the tree avenue.
const outline=[0,0,44.12,0,44.07,6.54,50.31,6.30,51.71,6.87,52.53,7.46,
  52.90,8.82,52.05,10.30,-.80,36.86,-5.95,38.41,-10.42,37.36,
  -13.75,35.33,-15.41,32.20,-15.36,26.46];
const turf=[1.31,16.96,7.535,18.79,9.78,22.26,7.66,27.28,3.55,29.03,
  2.82,26.63,-2.62,28.92,-3.92,28.85,-4.47,28.02,-4.26,26.56];
const U=12.388,V=17.394,R=4.26;
const rim=(u,v)=>Math.hypot(u-U,v-V);
// Under-cut the coarse terrain mesh below the concrete, even at the 6 m
// low-detail grid spacing. Only the exact bowl profile is used for contact.
function clearance(r){return 2.64*(1-smoothstep(4.01,7.935,r))}
export function radicalGround(x,z,y){
  const [u,v]=toLocal(x,z);
  return y-clearance(rim(u,v));
}
function bowl(r){
  const t=clamp((r-1.6)/(R-1.6),0,1);
  return 1.24*(.735*t*t+.265*t*t*t*t-1);
}
function pad(u,v,surface){
  const r=rim(u,v);
  // Remove the local crossfall around the drain and blend back into the
  // slope at the approaches. The retaining wall follows the natural grade.
  const roll=(.101*(v-V)-.037*(u-U))*(1-smoothstep(R,8.11,r));
  return surface+clearance(r)+roll+.084;
}
// [left, near, right, far, plateau left/right, plateau near/far, rise].
// The same breakpoints generate the bank faces and the physical surface.
const banks=[
  [-1.12,1.94,8.38,9.955,-.755,4.94,2.49,7.227,.724],
  [14.95,.813,19.94,5.55,15.48,18.12,1.184,2.874,.695],
  [27.94,.974,34.67,7.05,28.35,31.25,1.412,3.26,.789],
  [25.96,8.326,29.43,15.646,26.37,29.14,10.72,13.33,.68],
  [31.25,.84,40.615,6.72,33.291,38.34,1.494,3.19,.535]
];
function height(u,v){
  let y=0;
  for(const [x,z,X,Z,l,h,n,f,rise] of banks){
    if(u<=x||u>=X||v<=z||v>=Z)continue;
    const a=Math.min(1,(u-x)/(l-x),(X-u)/(X-h));
    let b=Math.min(1,(v-z)/(n-z),(Z-v)/(Z-f));
    if(x<0&&u>=1.694&&u<=4.767&&v>f)b=Math.floor(5*b+.5)/5;
    y=Math.max(y,rise*a*b);
  }
  return y;
}
export function radicalDeck(x,z,surface){
  const [u,v]=toLocal(x,z);
  if(!pointInRing(u,v,outline))return surface;
  return pad(u,v,surface)+bowl(rim(u,v))+height(u,v);
}

const installed=new WeakSet();
export function setupRadical(w,sites){
  if(sites.some(s=>s.fn===radicalPark))return;
  sites.push({x:-306.5,z:526.8,r:308,fn:radicalPark});
  if(installed.has(w))return;
  installed.add(w);
  const h=w.byId.get(439189847);
  if(h){
    h.height=15.53;h.floors=5;
    h.style={color:0xf6f5eb,tex:S.stucco,trim:0xd3d9d8,shop:-1,balconies:false,shutter:false};
  }
  w.solid(...at(21.42,.37),42.84,.327,angle,3.5);
  w.solid(...at(-7.465,13.212),30.083,.327,angle-1.047,3.9);
}

const sea=0xa7b3a5,cement=0xd2cfc7,iron=0x39464d,zinc=0xd1d3cf,
  dark=0x1d2536,coral=0xf68579,cream=0xffeecc,mango=0xf9bd53,berry=0xcf5180,
  aqua=0x61d4d3,violet=0x998de2,blue=0x4a81b4;
const circle=(r,a)=>[U+r*Math.cos(a),V+r*Math.sin(a)];
const circleLoop=(r,n)=>Array.from({length:n},(_,i)=>circle(r,i*TAU/n)).flat();
const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];

// Subdivide the slab more finely around the curved grade change. Each
// shared edge has the same splitting rule on both sides. The bowl is a true
// hole in the slab, with a circular lining that meets it at the rolled lip.
function slab(b,f,ring,color,dy,texture=S.asphalt,holes=[]){
  const starts=[],P=ring.slice();
  for(const h of holes){starts.push(P.length/2);P.push(...h)}
  const triangles=earcut(P,starts),uv=i=>[P[i*2],P[i*2+1]];
  function tess(p,q,r){
    const L=len(p,q),M=len(q,r),N=len(r,p);
    if(M>L&&M>=N){tess(q,r,p);return}
    if(N>L&&N>=M){tess(r,p,q);return}
    const m=mid(p,q);
    if(L>(rim(...m)<8.6?.737:2.37)){
      tess(p,m,r);tess(m,q,r);return;
    }
    b.tri(f(...p,dy),f(...r,dy),f(...q,dy),color,texture,
      [p[0]/3,p[1]/3,r[0]/3,r[1]/3,q[0]/3,q[1]/3]);
  }
  for(let i=0;i<triangles.length;i+=3)tess(uv(triangles[i]),uv(triangles[i+1]),uv(triangles[i+2]));
}
function pipe(b,f,p,q,w,h,color,segments=5){
  const at=t=>f(mix(p[0],q[0],t),mix(p[1],q[1],t),h);
  let a=at(0);
  for(let k=1;k<=segments;k++){
    const c=at(k/segments);b.beam(a,c,w,w,color);a=c;
  }
}
function pool(b,f,n){
  const random=rng(4013);
  const position=(r,a,h=0)=>f(...circle(r,a),bowl(r)+h);
  const rings=[.128,1,1.58,2,2.4,2.77,3.04,3.29,3.51,3.73,3.94,4.102,R,R+.096,R+.23];
  const colors=[sea,0xa7b8ac,0x899f94,0x9ba99e];
  b.cyl(...position(0,0,-.041),.14,.14,.088,iron,14);
  for(let i=0;i<n;i++){
    const a=TAU*i/n,A=TAU*(i+1)/n;
    for(let j=1;j<rings.length;j++){
      const lo=rings[j-1],hi=rings[j],lip=lo>=R;
      const c=lip?lo===R?zinc:cement:tint(colors[j<=2?1:j<6?0:j<10?2:3],.986+random()*.031);
      b.face(position(lo,a),position(lo,A),position(hi,A),position(hi,a),c,S.stucco,[0,0,.4,0,.4,.32,0,.32]);
    }
    b.beam(position(R+.031,a,.005),position(R+.031,A,.005),.052,.06,0x676863);
  }
  // Markings lie directly on the concave surface. Follow the local curve
  // with short facets, including the worn gaps between the coloured bands.
  const strokes=[aqua,mango,coral,cream,violet,blue,0xa6e5b7];
  const paint=(path,width,offset,c)=>{
    let prev;
    for(const [r,a] of path){
      const next=[position(r-width,a,offset),position(r+width,a,offset)];
      if(prev)b.face(prev[0],next[0],next[1],prev[1],c);
      prev=next;
    }
  };
  for(let k=0;k<16;k++){
    const theta=k*TAU/16,base=2.84+random()*.52;
    const tone=strokes[k%strokes.length],size=.34+random()*.18;
    const path=Array.from({length:31},(_,i)=>[base+size*Math.sin(.28*i+k)+.089*Math.sin(i),theta+i*.012]);
    paint(path,.188,.021,iron);paint(path,.121,.043,tone);
    paint(path.slice(3,10),.047,.062,cream);
    paint(Array.from({length:5+k%7},(_,i)=>[2.137+.1*Math.sin(i/2),theta+i*.019]),.088,.019,tone);
    paint(Array.from({length:8+k%5},(_,i)=>[3.85+.098*Math.cos(i/2),theta+i*.012]),.073,.035,k%2?iron:cream);
  }
}

function ramps(b,f){
  const side=(u,v)=>f(u,v,height(u,v));
  for(const [x,z,X,Z,l,h,n,far,rise] of banks){
    const us=x<0?[x,l,1.694,4.767,h,X]:[x,l,h,X],vs=[z,n,far,Z];
    for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
      const a=us[i-1],d=us[i],m=vs[j-1],q=vs[j];
      if(x<0&&a===1.694&&m===far)continue;
      const c=i===1||j===1||i===us.length-1?0x87958e:j===2?cement:0xb6b5aa;
      b.face(side(a,m),side(a,q),side(d,q),side(d,m),c,S.stucco);
    }
    b.beam(side(l,far),side(h,far),.066,.084,0x656562);
    b.beam(side(h,n),side(h,far),.084,.078,zinc);
    if(x>=0)continue;
    for(let j=0;j<=5;j++){
      const a=far+(Z-far)*Math.max(0,j-.5)/5,q=far+(Z-far)*Math.min(5,j+.5)/5;
      const y=rise*(1-j/5);
      const p=f(1.694,a,y),r=f(4.767,a,y),u=f(1.694,q,y),v=f(4.767,q,y);
      b.face(p,u,v,r,0xcac6b9,S.stucco);
      b.face(f(1.694,q,y-rise/5),f(4.767,q,y-rise/5),v,u,0x716e67);
      b.beam(u,v,.042,.049,zinc);
    }
  }
  for(const [u,z,Z] of [[6.524,3.393,7.199],[17.736,1.399,5.305],[28.641,1.663,6.886],[26.788,10.027,14.585]]){
    let prev;
    for(let j=0;j<=4;j++){
      const v=mix(z,Z,j/4),p=side(u,v),q=[u,p[1]+.548,v];
      if(!(j%2))b.beam(p,q,.055,.055,iron);
      if(prev)b.beam(prev,q,.077,.077,zinc);
      prev=q;
    }
  }
  for(let i=0;i<2;i++){
    const v=1.811+i*.547,u=20.218;
    b.beam(f(u,v,.059),f(u,v,.636),.049,.057,zinc);
    b.beam(f(u,v,.636),f(u+2.123,v,.636),.051,.051,zinc);
    b.beam(f(u+2.123,v,.059),f(u+2.123,v,.636),.049,.057,zinc);
  }
}


// Original painted letterforms for the two walls. Each colour pass is a
// separate set of flush polygons, including outlines, cutbacks and flecks.
const tags={
  B:[[[0,0],[0,1],[.78,1],[1,.74],[.52,.535],[0,.535],[.82,.52],[1,.19],[.71,0],[0,0]]],
  R:[[[0,0],[0,1],[.82,1],[1,.71],[.72,.44],[0,.47]],[[.44,.45],[1,0]]],
  A:[[[0,0],[.42,1],[.77,1],[1,0]],[[.23,.325],[.86,.42]]],
  G:[[[1,.88],[.72,1],[.23,.969],[0,.76],[.04,.23],[.25,0],[.964,.066],[.94,.46],[.614,.467]]],
  M:[[[0,0],[.071,1],[.56,.43],[1,.976],[.92,0]]],
  I:[[[.5,.04],[.52,.989]],[[.08,1],[.906,1]],[[.124,.01],[.859,.01]]],
  N:[[[0,0],[0,1],[.94,.064],[1,1]]],
  H:[[[.014,0],[.011,1]],[[.898,0],[1,.989]],[[.05,.44],[.91,.54]]],
  O:[[[.03,.22],[.1,.814],[.335,1],[.848,.972],[1,.694],[.881,.102],[.24,0],[.03,.22]]],
  '1':[[[.123,.797],[.688,1],[.553,.04]],[[.13,0],[.927,0]]],
  '9':[[[.988,.826],[.69,1],[.124,.953],[.01,.71],[.262,.534],[.912,.577],[.94,.918],[.83,.24],[.107,0]]],
  '8':[[[.76,.545],[.988,.759],[.851,1],[.218,.99],[.04,.811],[.22,.55],[.884,.433],[.967,.132],[.756,0],[.142,.03],[.02,.246],[.255,.49],[.76,.545]]]
};
function mark(b,p,q,d,z,c){
  const u=q[0]-p[0],v=q[1]-p[1],s=d/(2*Math.hypot(u,v)||1);
  const a=u*s,t=v*s;
  b.face([p[0]-a+t,p[1]-a-t,z],[q[0]+a+t,q[1]-a+t,z],
    [q[0]+a-t,q[1]+a+t,z],[p[0]-a-t,p[1]+a-t,z],c);
}
function mural(b,y,w,seed,tag,palette){
  const random=rng(seed),[mid,top,accent]=palette;
  const scale=w/(tag.length+1.24),depth=2.255;
  for(let i=0;i<32;i++){
    const x=(random()-.5)*(w-.579),h=y+random()*depth,
      r=.035+random()**3*.522,c=[dark,mid,top,accent][i%4];
    b.tri([x-r,h,.186],[x+r,h-r*.76,.186],[x+r*1.215,h+r,.186],c);
  }
  if(tag==='wings'){
    // A pair of fork-tailed swallows, silhouettes built from angular facets.
    for(const [x,h,size] of [[-.19,1.52,1.073],[.212,1.02,.715]]){
      const P=(u,v,d=.214)=>[w*x+u*size,y+h+v*size,d];
      for(const [a,q,c] of [
        [[-2.15,1.054],[-.63,.213],mid],[[-.63,.213],[-.26,.604],accent],
        [[-.26,.604],[.74,.349],top],[[.74,.349],[1.87,.88],mid],
        [[1.87,.88],[.67,-.056],top],[[.67,-.056],[.24,-.128],cream],
        [[.24,-.128],[.43,-1.101],mid],[[.43,-1.101],[-.063,-.52],top],
        [[-.063,-.52],[-.88,-1.19],mid],[[-.88,-1.19],[-.364,-.382],cream],
        [[-.364,-.382],[-.84,-.04],top],[[-.84,-.04],[-2.15,1.054],accent]
      ]){
        const p=P(...a),r=P(...q);
        b.tri(P(0,0),r,p,c);b.tri(P(0,0),p,r,c);
        mark(b,p,r,.07,.224,dark);
      }
    }
    return;
  }
  if(tag==='cosmos'||tag==='tide'){
    for(let i=0;i<5;i++){
      const n=tag==='tide'?8:12,ox=w*(i-2)*.176,oy=y+1.317+.244*Math.sin(i*1.5),
        r=.794+random()*.346;
      const p=j=>[ox+Math.cos(TAU*j/n+i*.245)*r*(j%2?.54:1),oy+Math.sin(TAU*j/n+i*.245)*r*(j%2?.54:1)];
      for(let j=0;j<n;j++){
        const a=p(j),q=p(j+1);
        b.tri([ox,oy,.199],[...a,.199],[...q,.199],j%3===0?top:i%2?mid:accent);
        mark(b,a,q,.115,.209,dark);mark(b,a,q,.048,.215,cream);
      }
      if(tag==='tide')for(let t=0;t<3;t++)mark(b,[ox-.781,oy+.038+t*.085],[ox+.71,oy-.247+t*.17],.086,.226,mid);
    }
    return;
  }
  for(const [j,g] of [...tag].entries()){
    const x=scale*(j-tag.length*.5),sy=1.35+.466*random();
    const transform=([a,h])=>[x+(.15*h+a*.76)*scale,y+.23+.14*(j%2)+h*sy];
    for(const [i,[width,color,offset]] of [[.557,cream,0],[.461,dark,0],[.266,j%2?mid:top,0],[.049,accent,.072]].entries()){
      for(const path of tags[g]){
        for(let k=1;k<path.length;k++){
          const a=transform(path[k-1]),q=transform(path[k]);a[1]+=offset;q[1]+=offset;
          mark(b,a,q,width,.197+.008*i,color);
        }
      }
    }
  }
  for(let i=0;i<11;i++){
    const x=(random()-.5)*(w-.436),r=.042+random()*.095;
    b.panel(x,y+random()*depth,.232,r,r*.75,cream);
  }
}
function retaining(b,f){
  const wall=(u,v,U,V,h,tag,palette,seed)=>{
    const x=(u+U)/2,z=(v+V)/2,width=Math.hypot(U-u,V-v),a=Math.atan2(V-v,U-u),y=f(x,z)[1];
    b.in(x,y,z,a,()=>{
      b.box(0,h/2-.353,0,width+.008,h+.706,.33,seed%2?0x515254:0x556064,S.granite);
      b.box(0,h,.003,width+.067,.182,.45,0x7d7a72,S.granite);
      b.box(-width/2+.102,h/2-.343,.141,.184,h+.68,.09,0x3c474c);
      if(tag)mural(b,h-2.715,width-.238,seed,tag,palette);
      else{
        b.panel(0,h*.48,.18,width-.277,h-.354,0x293941);
        for(let x=-width*.44;x<width*.44;x+=.122)b.panel(x,h*.48,.187,.055,h-.429,0x57646a);
      }
    });
  };
  wall(0,.37,4.23,.37,3.54,'',null,51);
  wall(4.23,.37,13.69,.37,3.237,'BRAGA',[aqua,blue,cream],87);
  wall(13.69,.37,22.69,.37,3.36,'wings',[violet,berry,cream],9);
  wall(22.69,.37,31.89,.37,3.609,'1998',[mango,coral,aqua],86);
  wall(31.89,.37,42.84,.37,3.83,'cosmos',[violet,aqua,mango],66);
  wall(-4.84,8.52,.04,.173,4.19,'tide',[0xe2d3ac,0xe4e1d7,berry],24);
  wall(-10.114,17.524,-4.84,8.52,3.65,'MINHO',[mango,coral,aqua],91);
  wall(-14.97,26.24,-10.114,17.524,3.256,'cosmos',[aqua,blue,mango],41);
  // Raked seating below the west wall.
  for(let j=0;j<3;j++){
    const u=-4.89+(.38+j*.546)*.87,v=8.92+(.38+j*.546)*.496;
    for(let i=0;i<5;i++){
      const high=.55-j*.156;
      b.beam(f(u-i*1.17,v+i*2.016,high),f(u-(i+1)*1.17,v+(i+1)*2.016,high),.49,.534,0x86867e,S.stucco);
    }
  }
  for(const [x,z] of [[-12.951,24.578],[41.489,1.083]]){
    const y=f(x,z)[1];
    b.cyl(x,y+3.777,z,.068,.107,7.61,iron,8);
    b.box(x,y+7.61,z,1.235,.108,.103,iron);
    for(const s of [-1,1]){
      b.box(x+s*.35,y+7.73,z,.531,.376,.205,iron);
      b.panel(x+s*.35,y+7.724,z+.113,.432,.294,0xfbf7dc,S.lamp);
    }
  }
}
// Five-storey apartment slab directly above the long painted wall.
function apartments(b,w){
  const h=w.byId.get(439189847);
  if(!h)return;
  const [,,,,X,Z,x,z]=h.rings[0],d=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x);
  b.in((x+X)/2,h.ground,(z+Z)/2,a,()=>{
    b.box(0,8.82,.121,d-.06,13.41,.379,0xf6f5eb,S.stucco);
    for(let i=0;i<4;i++){
      const y=4.721+i*3.052;
      b.panel(0,y-.309,.338,d-.76,2.035,0x405579);
      for(let j=0;j<8;j++){
        const u=(j-3.5)*d*.119;
        b.box(u,y,.359,2.745,1.754,.119,cream);
        b.panel(u,y,.427,2.605,1.62,0x7d919e,j%3?S.glass:S.sash);
        b.box(u,y,.435,.047,1.603,.078,0xfcf9f1);
        b.box(u,y-.941,.524,3.407,.137,.562,0xd3d9d8);
        if(i<2||j%3===0)continue;
        b.box(u,y-.82,.717,3.072,.313,.739,0xf3ebdf);
        b.box(u,y-.451,1.068,3.062,.598,.055,0x456182);
        b.box(u,y-.145,1.06,3.111,.048,.077,zinc);
      }
    }
  });
}
function radicalPark(b,w){
  apartments(b,w);
  b.in(-326.5,0,518.5,angle,()=>{
    const f=(u,v,h=0)=>[u,pad(u,v,w.height(...at(u,v)))+h,v],n=68;
    const ring=circleLoop(R+.23,n);
    slab(b,f,outline,tint(sea,1.066),0,S.asphalt,[ring]);
    // Two-tone poured concrete with broad green bands instead of court lines.
    for(const strip of [
      [7.28,7.99,13.626,7.99,13.52,11.76,9.79,12.46,7.544,14.578,5.75,14.124],
      [15.413,6.184,23.91,6.184,20.056,23.354,11.018,27.383,11.595,22.849,15.519,21.98,17.51,19.079,17.51,15.74,16.065,13.397,14.14,12.478],
      [25.532,6.883,27.828,7.74,25.32,16.026,21.75,20.991],
      [32.188,9.364,41.02,9.364,30.526,14.786]
    ])slab(b,f,strip,tint(0xd2cfc7,1.056),.028);
    slab(b,f,turf,0x82a34e,.044,S.grass);
    for(let i=0;i<turf.length;i+=2){
      const a=turf.slice(i,i+2),j=(i+2)%turf.length,p=turf.slice(j,j+2);
      pipe(b,f,a,p,.122,.048,0x9e9c85,Math.ceil(len(a,p)));
    }
    pool(b,f,n);
    ramps(b,f);retaining(b,f);
    // Keep the northeast approach from Rua dos Bombeiros open.
    for(let i=8;i<outline.length-2;i+=2){
      const a=outline.slice(i,i+2),q=outline.slice(i+2,i+4);
      pipe(b,f,a,q,.107,.04,0x8c928d,Math.ceil(len(a,q)/2));
    }
  });
}

