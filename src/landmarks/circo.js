// Theatro Circo. See streets/liberdade-circo.md for the dated elevations.
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {capRoof} from '../scenery/houses.js';
import {both,cap,pillar,orb,windowArch,balusters,hipRoof} from '../scenery/architecture.js';
import {TAU} from '../core/math.js';

const rose=0xe86a7a,ash=0xb3b4b6,trim=0xc9c7c4,shade=0x808183;
const enamel=0xfff9ed,iron=0x26262a,gold=0xf5c15d;

function rosette(b,x,y,z,r,color){
  b.disc(x,y,z,r*.65,color,10,r*.77);
  b.arc(x,y,z+.016,r,.23*r,.045,color,12,1.14*r,0,TAU);
  for(const s of both)for(let i=0;i<3;i++){
    const u=x+s*(1.67+i*.52)*r;
    b.beam([u,y-r*.35,z],[u+s*r*.47,y+r*.54,z],r*.36,.046,color);
    b.disc(u,y+r*.62,z,r*.19,color,6);
  }
}

// Keep each sill on the falling pavement, while the fanlights line up.
function doorway(b,w,x,width,z,centre=false){
  const [X,Y,Z]=b.xyz(x,0,z+.18),base=w.floor(X,Z,null)-Y;
  const r=width/2,spring=centre?3.29:3.47;
  windowArch(b,x,base,z,width,spring+r-base,trim,.17,false);
  b.arc(x,spring,z+.085,r-.09,.09,.08,iron,16);
  for(let i=-4;i<=4;i++){
    const u=i*r/5,h=Math.sqrt(r*r-u*u);
    b.panel(x+u,spring+h/2,z+.045,.045,h,0x53504b);
  }
  b.box(x,spring,z+.084,width,.14,.12,iron);
  b.box(x,spring+r+.12,z+.1,.286,.448,.19,ash);
  for(let j=-1;j<=1;j++){
    const u=x+j*width/3,h=spring-base;
    b.panel(u,base+h/2,z+.055,width/3-.09,h-.14,0x9eabb0,S.glass);
    b.panel(u,base+.29,z+.078,width/3-.08,.49,iron);
    b.panel(u,base+h*.54,z+.08,.032,h*.81,iron);
  }
  for(const s of both)b.box(x+s*width/6,base+1.12,z+.14,.042,.56,.05,centre?gold:ash);
  if(centre)rosette(b,x,spring+.47,z+.16,.29,gold);
  else for(const s of both)b.beam([x,spring+.35,z+.1],[x+s*r,spring,z+.1],.083,.09,iron);
}

function sash(b,x,z,centre=false){
  const bottom=centre?5.76:6.37,top=centre?11.67:10.85,width=centre?2.45:1.75;
  const h=top-bottom,mid=(top+bottom)/2;
  b.box(x,mid,z,width+.21,h+.22,.15,shade,S.stone);
  b.panel(x,mid,z+.09,width,h,0x9ca5af,S.glass);
  for(const i of [-1.5,-.5,.5,1.5])
    b.box(x+i*width/3,mid,z+.13,.088,h+.05,.09,enamel);
  for(const y of [bottom,top-1.08,top])b.box(x,y,z+.135,width+.12,.104,.09,enamel);
  if(centre){
    for(const y of [9.44,10.33])b.box(x,y,z+.137,width,.115,.1,enamel);
    for(const s of both)b.arc(x+s*.88,9.88,z+.157,.306,.06,.05,enamel,12,.34,0,TAU);
    for(let i=-1;i<=1;i++)b.arc(x+i*.79,9,z+.16,.267,.037,.04,enamel,10,.282,0,TAU);
    b.poly([[x-1.27,10.31],[x+1.27,10.31],[x,10.97]],z+.214,.12,enamel);
    for(const s of both)b.beam([x,10.98,z+.31],[x+s*1.32,10.34,z+.31],.109,.145,trim);
  }else{
    b.box(x,bottom-.12,z+.085,width+.39,.135,.35,trim);
    for(let i=-2;i<=2;i++){
      const rise=.25+.11*(2-Math.abs(i));
      b.box(x+i*.354,top+.08+rise/2,z+.081,.32,rise,.137,trim,S.stone);
    }
  }
}

function centrepiece(b){
  b.box(0,6.35,.108,16.56,16.2,.39,ash,S.stone,2.14);
  b.box(0,5.51,.79,13.43,.46,1.45,shade,S.stone);
  for(const x of [-6.25,-2.085,2.085,6.25]){
    pillar(b,x,5.72,.69,.76,6.16,ash,true);
    b.box(x,6.23,1.18,.86,1.05,.61,ash,S.ashlar);
    b.beam([x,4.07,.42],[x,5.29,1.32],.337,.46,trim);
    b.arc(x,5.04,1.28,.181,.076,.133,ash,10,.196,0,TAU);
    for(const s of both)b.disc(x+s*.21,11.86,1.09,.148,shade,9);
  }
  for(const x of [-4.17,0,4.17]){
    sash(b,x,.35,true);
    for(const y of [5.82,6.55])b.box(x,y,1.43,3.43,.072,.089,iron);
    for(let j=-7;j<=7;j++)b.box(x+j*.206,6.18,1.43,.031,.738,.043,iron);
    rosette(b,x,6.19,1.49,.253,gold);
    for(const s of both)b.disc(x+s*1.07,6.2,1.5,.111,gold,8);
  }
  cap(b,0,13.49,.45,16.77,1.05,ash);
  for(let i=-14;i<=14;i++)b.box(i*.433,13.267,.64,.19,.236,.44,trim);
  for(const s of both){
    const x=s*7.44;
    b.box(x,14.17,.42,1.73,2.56,.68,ash,S.stone);
    b.arc(x,12.76,.7,.921,.229,.475,trim,18);
    b.disc(x,12.526,.829,.712,shade,18,.91);
    b.disc(x,12.526,.864,.551,trim,18,.741);
    b.arc(x,12.526,.911,.392,.063,.078,ash,14,.561,0,TAU);
    for(let j=-1;j<=1;j++)b.box(x+j*.255,11.17,.627,.14,1.294,.219,ash);
    rosette(b,x,10.42,.817,.22,shade);
    cap(b,x,15.31,.453,1.83,.92,shade);
    b.arc(x,15.56,.51,.4,.136,.398,ash,10,.38);
  }
  for(const x of [-5.62,-1.87,1.87,5.62]){
    b.box(x,14.33,.435,.39,1.33,.49,trim);
    orb(b,x,14.96,.417,.44,ash);
  }
  for(let j=-12;j<=12;j++)b.disc(j*.48,14.117,.326,.168,trim,8);
  b.box(0,14.45,.29,13.84,.159,.64,trim);
  b.box(0,12.61,.408,12.6,1.12,.374,ash,S.stone,2.22);
  words(b,0,12.535,.615,10.96,.68,'THEATRO CIRCO',0x584934,2,8);
  words(b,0,12.58,.644,10.96,.68,'THEATRO CIRCO',0xffda7a,2,8);
}

function frontage(b,w){
  b.panel(0,1.82,.028,32.66,6.82,ash,S.stone,15.2,3.17);
  cap(b,0,5.11,.07,32.67,.42,ash);
  cap(b,0,13.15,.095,32.78,.74,ash);
  for(let j=-32;j<=32;j++)b.box(j*.5,12.946,.156,.211,.231,.419,trim);
  // The mapped edge extends further north than the axis of the entrance.
  b.in(-1.28,0,0,0,()=>{
    for(const x of [-12.94,-9.88,9.92,12.94,15.96])doorway(b,w,x,2.21,.089);
    for(const x of [-12.94,-9.88,10.56,14.89])sash(b,x,.08);
    centrepiece(b);
    for(const x of [-4.17,0,4.17])doorway(b,w,x,2.97,.341,true);
  });
}

// The short return used to render as an unrelated block of flats. Use both
// packed outlines for walls and roofs, keeping the side lane open.
function shell(b,w,h,y,wing){
  const ring=h.rings[0],top=wing?12.23:13.33;
  capRoof(b,h,0x8c8580,S.stone,y+top);
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const x=ring[i],z=ring[i+1],dx=ring[j]-x,dz=ring[j+1]-z;
    const width=Math.hypot(dx,dz);
    b.in(x+dx/2,y,z+dz/2,Math.atan2(dz,dx),()=>{
      b.panel(0,(top-3)/2,0,width,top+3,rose,S.stucco,width/3.2,(top+3)/3.2);
      if(!wing){
        if(i===10)frontage(b,w);
        return;
      }
      if(i!==10&&i!==12&&i!==14&&i!==2&&i!==16&&i!==0)return;
      cap(b,0,top-.24,.014,width,.39,ash);
      b.panel(0,-.96,.018,width,2.39,shade,S.stone,width/2.1,1.1);
      if(i===16||i===0)return;
      if(i===10||i===12){
        b.panel(0,2,.028,width,6.39,ash,S.stone,width/2.1,3);
        cap(b,0,5.11,.047,width,.56,ash);
        balusters(b,0,5.41,.23,width,.84,trim,.331);
        doorway(b,w,0,2.26,.086);
        sash(b,0,.089);
      }else{
        const n=i===14?2:6;
        for(let k=0;k<n;k++){
          const x=width*((k+.5)/n-.5);
          doorway(b,w,x,2.15,.055);
          sash(b,x,.08);
        }
        b.box(0,5.28,.012,width,.18,.23,ash);
      }
    });
  }
}

export function registerCirco(w,site){
  const main=w.byId.get(108153358);
  const wing=w.circo?.wing;
  const y=w.height(223.204,24.75);
  main.special=true;
  main.height=y+13.33-main.ground;
  if(wing){
    wing.special=true;
    wing.height=y+12.23-wing.ground;
  }
  site(222,25,325,b=>{
    shell(b,w,main,y,false);
    if(wing)shell(b,w,wing,y,true);
    for(const f of w.circo?.flights||[]){
      b.in(f.x,f.base,f.z,Math.atan2(f.s,f.c),()=>{
        for(let i=0;i<f.count;i++){
          const h=(f.count-i)*f.rise;
          const end=f.landing+(i+1)*f.tread,depth=i?f.tread:end;
          b.box(0,(h-.12)/2,end-depth/2,f.width,h+.12,depth,ash,S.stone);
        }
      });
    }
    b.in(223.204,y,24.75,-1.989,()=>hipRoof(b,0,13.34,-24.3,32.1,46.6,3.08));
  });
}
