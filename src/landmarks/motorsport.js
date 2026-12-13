import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {clamp,angDif,mix,TAU,rng} from '../core/math.js';
import {label,white,iron,stone,both} from '../scenery/architecture.js';
import {raceway} from '../jobs/circuit.js';

const red=0xd9342c,black=0x202c36,sky=0x315064,concrete=0xbeb9b0;
function circuit(b,w){
  const ring=raceway(w),{length,points}=ring;
  const point=(p,d,h=.071)=>{
    const x=p.x+Math.cos(p.a)*d,z=p.z+Math.sin(p.a)*d;
    return [x,w.height(x,z)+h,z];
  };
  const n=points.length-1;
  for(let i=0;i<n;i++){
    const p=points[i],q=points[i+1];
    let bend=angDif(points[(n+i-3)%n].a,points[(i+3)%n].a);
    for(let s of both){
      const curb=Math.abs(bend)>.118;
      let c=curb?(i%2?white:red):white;
      const beyond=curb?7.53:6.42;
      const crop=d=>b.face(point(p,d*s),point(q,d*s),point(q,s*beyond),point(p,s*beyond),c);
      crop(curb?5.85:6.163);
      if(!curb){
        b.face(point(p,6.703*s),point(q,6.703*s),point(q,7.36*s),point(p,7.36*s),0x637973);
      }
      const pit=s>0&&(p.s<270||p.s>length-210);
      const barrier=s*(pit?10.37:12.3);
      if(pit||curb||i%11<8){
        if(!pit&&(p.x>-1323&&p.x<-1262&&p.z<-4110&&p.z>-4204||p.x<-1714&&p.z<-3875&&p.z>-4061))continue;
        let P=point(p,barrier,.484),Q=point(q,barrier,.484);
        b.beam(P,Q,.794,.352,pit?concrete:i%4<2?white:red);
        if(pit&&i%2===0){
          const a=point(p,barrier,2.184);
          b.beam(P,a,.071,.071,iron);
          const R=points[i+2]||points[1];
          for(let d of [1.124,1.63,2.158])b.beam(point(p,barrier,d),point(R,barrier,d),.023,.024,iron);
        }
      }
    }
  }
  const start=ring.at(0),y=w.height(start.x,start.z);
  b.in(start.x,y,start.z,start.a,()=>{
    b.box(0,.026,0,12.773,.073,1.322,black);
    for(let i=0;i<32;i++)for(let j of both){
      b.box((i-15.5)*.392,.096,j*.289,.394,.033,.579,i%2===(j===1?0:1)?white:black);
    }
    for(let s of both){
      b.box(8.017*s,3.456,0,.607,7.635,.713,black);
      b.box(8.017*s,1.03,0,1.076,2.16,1.185,0xe0ded3);
      for(let j=0;j<3;j++)b.box(8.017*s,.425+j*.604,0,1.095,.291,1.199,red);
      b.beam([s*7.921,3.568,0],[s*5.715,6.23,0],.251,.311,iron);
      for(let i=0;i<7;i++){
        const d=(i*2+(s===1?0:1))*8.673+8.573;
        const x=s*2.675;
        const [u,,v]=b.xyz(x,0,d),h=w.height(u,v)-y+.068;
        b.box(x,h,d,2.541,.027,.126,white);
        for(let k of both)b.box(x+1.236*k,h,d+.616,.091,.027,1.329,white);
      }
    }
    b.box(0,6.735,0,17.716,1.725,1.369,black);
    b.box(0,7.6,0,18.16,.183,1.518,red);
    for(let s of both)b.in(0,0,0,s===1?0:Math.PI,()=>{
      label(b,0,6.73,.692,15.64,1.198,14);
      for(let j of both)for(let k=0;k<4;k++)b.box(8.355*j,6.123+.396*k,.7,.787,.362,.096,k%2?red:white);
    });
    b.box(0,5.33,0,3.283,.904,.567,black);
    for(let j=-2;j<=2;j++){
      b.ell(j*.593,5.353,.284,.188,.19,.076,0xff3f29,9,5);
    }
  });
  // Pit garages follow the two surveyed pit buildings on the north side.
  b.in(-1574,w.height(-1574,-4234),-4234,-.487,()=>{
    b.box(0,3.181,-3.641,101.2,8.94,7.226,0xe1dfd7,S.stucco);
    for(let i=-9;i<=9;i++){
      const u=i*5.262;
      b.box(u,1.689,.036,4.812,4.386,.137,0x26373e);
      for(let j=0;j<11;j++)b.box(u,.161+j*.298,.117,4.513,.286,.075,i%4===0?0x405463:0x9ba5ab);
      b.box(u,3.88,.216,5.256,.316,.48,i%5===0?white:red);
      b.panel(u,5.834,.114,5.142,2.436,sky,S.glass);
      b.box(u,7.521,.062,5.26,.782,1.645,black);
    }
    b.box(0,7.87,-3.355,102.642,.204,9.614,concrete);
    b.box(0,9.748,-2.175,24.126,3.63,7.21,black);
    b.panel(0,9.746,1.441,23.41,2.717,sky,S.glass);
    for(let k=-5;k<=5;k++)b.box(k*2.17,9.748,1.492,.135,3.21,.135,iron);
    b.box(0,11.65,-2.21,26.219,.383,9.954,white);
    label(b,0,7.648,1.607,17.441,1.12,40);
  });
  for(let j=0;j<23;j++){
    const s=68+j*12.049;
    const p=ring.at(s,-13.7);
    b.in(p.x,w.height(p.x,p.z),p.z,p.a-Math.PI/2,()=>{
      b.box(0,.856,0,11.747,2.013,.32,j%3===0?red:0x243849);
      label(b,0,.945,.181,10.856,1.249,j%3===0?0:j%3===1?14:40);
    });
  }
}
export function registerRaceway(w,site,remove,dress){
  remove(825158013,825158014);
  for(let i of [825158012,825158015,825158016]){
    dress(i,6.2,2,white,S.stucco,{modern:true});w.byId.get(i).roof=false;
  }
  site(-1700,-4062,878,circuit);
}

