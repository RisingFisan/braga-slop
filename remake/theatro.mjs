import {masonry} from './masonry.mjs'
// Exterior adapted from src/landmarks/circo.js, anchored on the two packed
// outlines. See world/theatro.md for elevations, lettering and limitations.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,cap,pillar,orb,windowArch,balusters,hipRoof} from '../src/scenery/architecture.js'
import {ShapeUtils,Vector2} from 'three'
import {circoFloor} from '../src/world/sites/liberdade.js'
const TAU=Math.PI*2

// Relief instead of the original texture atlas. The gold inscription sits on
// the lintel above all three bays, between the two roundels.
function inscription(b){
  const arc=[8,8,6.4,9.7,4,10,1.8,9.4,.4,7.5,0,5,.4,2.5,1.8,.6,4,0,6.4,.3,8,2]
  const letters={
    T:[[0,9,0,10,8,10,8,9],[4,10,4,0],[2.5,0,5.5,0]],
    H:[[0,0,0,10],[8,0,8,10],[0,5,8,5],[-1,10,1,10],[7,10,9,10],[-1,0,1,0],[7,0,9,0]],
    E:[[7.4,1,7.4,0,0,0,0,10,7.4,10,7.4,9],[0,5,6.5,5]],
    A:[[0,0,4,10,8,0],[1.5,3.8,6.5,3.8],[-1,0,1,0],[7,0,9,0]],
    R:[[0,0,0,10,5.5,10,7.6,8.8,7.6,6.4,5.5,5,0,5],[4.2,5,8,0,9,0],[-1,0,1,0]],
    O:[[...arc,8.5,5,8,8]],C:[arc],I:[[4,10,4,0],[2,0,6,0],[2,10,6,10]]
  }
  const text='THEATRO CIRCO'
  for(let i=0;i<text.length;i++) for(const line of letters[text[i]]??[]){
    for(const [z,y,w,tint] of [[.627,12.19,.124,0x48382a],[.678,12.24,.088,0xffd469]]){
      const p=j=>[(i-6)*.858+(line[j]-4)*.073,y+line[j+1]*.068,z]
      for(let j=2;j<line.length;j+=2) b.beam(p(j-2),p(j),w,.045,tint)
    }
  }
}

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
    b.panel(u,base+h/2,z+.055,width/3-.09,h-.14,0x47535d,S.glass);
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
  b.panel(x,mid,z+.09,width,h,0x525d69,S.glass);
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
    pillar(b,x,5.72,.69,.76,6.16,0x868485,true);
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
  inscription(b)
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
  const outline=[]
  for(let i=0;i<ring.length;i+=2) outline.push(new Vector2(ring[i],ring[i+1]))
  const v=i=>[outline[i].x,y+top,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0x8c8580)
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


// Four flights from src/world/sites/liberdade.js. The closed side entrances
// stop walkers on the apron at the first riser. No in-game doors open here.
function returnSteps(b,ring,floor,blocks){
  const flights=[]
  for(const [i,count,doors] of [[10,1,1],[12,3,1],[14,3,2]]){
    const dx=ring[i-2]-ring[i],dz=ring[i-1]-ring[i+1],length=Math.hypot(dx,dz)
    const c=dx/length,s=dz/length,tread=.34,rise=.147,landing=i===10?.43:.26
    for(let k=0;k<doors;k++){
      const t=(k+.5)/doors,x=ring[i]+dx*t,z=ring[i+1]+dz*t
      const depth=count*tread+landing,width=3.12
      const base=floor(x-s*(depth+.02),z+c*(depth+.02))
      flights.push({x,z,c,s,base,count,tread,landing,rise,width})
      b.in(x,base,z,Math.atan2(s,c),()=>{
        for(let j=0;j<count;j++){
          const h=(count-j)*rise,end=landing+(j+1)*tread,d=j?tread:end
          b.box(0,(h-.15)/2,end-d/2,width,h+.15,d,ash,S.stone)
        }
        const loop=[]
        for(const [u,v] of [[-1,0],[1,0],[1,depth],[-1,depth]]){
          const [px,,pz]=b.xyz(u*width/2,0,v)
          loop.push(px,pz)
        }
        blocks.push({rings:[loop]})
      })
    }
  }
  return {flights}
}

export function theatro(site,source,floor,wing=false){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  const steps=wing?returnSteps(b,source.rings[0],floor,blocks):undefined
  shell(b,{floor:(x,z)=>(steps&&circoFloor(steps,x,z))??floor(x,z)},source,y,wing)
  if(!wing){
    b.in(site.x,y,site.z,site.angle,()=>hipRoof(b,0,13.34,-24.3,32.1,46.6,3.08))
    // Bring collision up to the face of the recessed central door group.
    const r=source.rings[0],loop=[]
    b.in((r[8]+r[10])/2,y,(r[9]+r[11])/2,Math.atan2(r[9]-r[11],r[8]-r[10]),()=>{
      for(const [s,d] of [[-1,0],[1,0],[1,.44],[-1,.44]]){
        const [px,,pz]=b.xyz(-1.28+8.28*s,0,d)
        loop.push(px,pz)
      }
    })
    blocks.push({rings:[loop]})
  }
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}

// Eight trapezoidal planted strips captured in the snapshot. Interpolate
// between both short ends so tapered beds retain an even border of grass.
export function theatroBeds(site,floor){
  const b=new Batch(),blocks=[]
  for(const [index,r] of site.beds.entries()){
    blocks.push({rings:[r]})
    const len=Math.hypot(r[6]-r[0],r[7]-r[1])
    const wide=Math.hypot(r[2]-r[0],r[3]-r[1])
    const at=(u,t,h)=>{
      const value=i=>(1-t)*((1-u)*r[i]+u*r[i+2])+t*((1-u)*r[i+6]+u*r[i+4])
      const x=value(0),z=value(1)
      return [x,floor(x,z)+h,z]
    }
    const edge=.14/wide,end=.14/len,steps=Math.ceil(len/1.6)
    const granite=0xc4bcad
    for(let i=0;i<steps;i++){
      const left=i/steps,right=(i+1)/steps
      const strip=u=>[at(u,left,-.07),at(u,right,-.07)]
      const top=u=>[at(u,end+left*(1-2*end),.164),at(u,end+right*(1-2*end),.164)]
      const [a,c]=top(edge),[d,e]=top(1-edge)
      const [l,m]=strip(0),[p,q]=strip(1)
      b.face(a,c,e,d,0x679645,S.grass)
      b.face(l,m,c,a,granite,S.stone)
      b.face(d,e,q,p,granite,S.stone)
      if(!i) b.face(l,a,d,p,granite,S.stone)
      if(i===steps-1) b.face(m,q,e,c,granite,S.stone)
    }
    const rows=Math.floor((len-1.6)/.33)
    const palette=index<4?(index%2?[0xe45050,0xff8588,0xda384f]:[0xbc8cef,0xffda49,0xef4e54])
      :[0xffcf48,0xe183a2,0xec6a41]
    for(let i=0;i<rows;i++){
      for(let j=0;j<6;j++){
        const seed=(i*41+j*97+i*j*11+index*59)%157
        const u=.25+j*.1+.025*Math.cos(seed)
        const t=(.8+(i+.29+.42*(j%2))*(len-1.6)/rows)/len
        const [x,y,z]=at(u,t,.17)
        const colour=seed%23===0?0xfff0d7:palette[Math.floor(i*3/rows)]
        const bloom=[x,y+.24+seed*.0008,z]
        const leaf=(a,d)=>[x+.22*Math.cos(a),y+d,z+.22*Math.sin(a)]
        for(let k=0;k<4;k++){
          const a=seed+k*Math.PI/2
          b.tri(leaf(a,0),bloom,leaf(a+Math.PI/2,0),[0x46692b,colour,colour])
        }
      }
    }
  }
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}

