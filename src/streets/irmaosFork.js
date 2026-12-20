import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {boughs} from '../scenery/foliage.js';
import {cypress} from '../scenery/props.js';
import {mix,hash} from '../core/math.js';
import {turnPosts,pylon,retaining} from '../world/sites/irmaos.js';

const metal=0x979b9d,dark=0x303535,white=0xfaf8ef;

function turnSign(b,left){
  b.cyl(0,1.27,0,.033,.044,2.61,metal,8);
  const red=0xc12d27;
  b.ell(0,2.44,.055,.365,.365,.039,metal,20,10);
  const disc=(r,z,c)=>{
    const point=a=>[r*Math.cos(a),2.44+r*Math.sin(a),z];
    for(let i=0;i<24;i++)b.tri([0,2.44,z],point(i*Math.PI/12),point((i+1)*Math.PI/12),c);
  };
  disc(.35,.099,left?red:white);
  disc(.307,.103,left?white:0x1956a2);
  const ink=left?dark:white,k=left?-1:1;
  b.panel(-k*.084,2.406,.113,.063,.272,ink);
  b.panel(k*.006,2.512,.114,.231,.063,ink);
  b.tri([k*.219,2.512,.119],[k*.084,2.512+k*.119,.119],[k*.084,2.512-k*.119,.119],ink);
  if(left)b.beam([-.226,2.666,.13],[.226,2.214,.13],.056,.018,red);
}

function marketPylon(b){
  b.cyl(0,6.51,0,.26,.34,13.4,0x67696a,12);
  for(let i=0;i<3;i++)b.in(0,12.8,0,-2.62+i*Math.PI*2/3,()=>{
    b.box(0,1.79,1.825,6.4,3.58,.15,metal);
    b.tri([3.2,0,1.85],[-3.2,0,1.85],[0,0,0],metal);
    b.tri([-3.2,3.58,1.85],[3.2,3.58,1.85],[0,3.58,0],metal);
    b.panel(0,1.8,1.91,6.12,3.32,white);
    for(let j=0;j<8;j++)for(let k=0;k<3;k++){
      const x=-3.04+j*.76,y=2.28+k*.38;
      b.tri([x,y,1.93],[x+.75,y,1.93],[x,y+.37,1.93],0x20765e);
    }
    b.face([-3.04,.76,1.95],[3.04,.76,1.95],[3.04,3.26,1.95],[-3.04,1.94,1.95],0xba2638);
    words(b,-1.185,1.35,1.98,3.49,.89,'SUPER',white,1);
    words(b,1.74,1.59,1.98,2.42,1.37,'COR',white,1);
    words(b,0,.44,1.97,4.87,.393,'SUPERMERCADOS',0x163847,1);
    for(let j=0;j<6;j++){
      const x=j*1.04-2.6;
      b.beam([x,3.47,1.81],[x,4.06,2.27],.043,.044,dark);
      b.box(x,4.06,2.27,.213,.093,.173,dark);
    }
  });
}

export function avenueFork(b,w){
  const start=b.tex.length;
  for(const [i,[x,z,a]] of turnPosts.entries())b.in(x,w.floor(x,z,null),z,a,()=>turnSign(b,i===1));
  b.in(pylon[0],w.height(...pylon),pylon[1],0,marketPylon);
  for(let i=1;i<retaining.length;i++){
    const [x,z]=retaining[i-1],[u,v]=retaining[i];
    const length=Math.hypot(u-x,v-z),n=Math.ceil(length/1.6);
    for(let j=0;j<n;j++){
      const f=(j+.5)/n,X=mix(x,u,f),Z=mix(z,v,f);
      b.in(X,w.height(X,Z),Z,Math.atan2(v-z,u-x),()=>{
        b.box(0,.149,0,length/n+.03,1.02,.24,0xb7afa4,S.stucco);
        b.box(0,.662,0,length/n+.025,.065,.278,0xd4cabb);
      });
    }
  }
  for(const [x,z] of [[1809,888],[1815,890],[1806,885]])b.in(x,w.height(x,z),z,0,()=>cypress(b));
  for(const [i,[x,z]] of [[1801,877],[1804,880],[1807,881],[1811,884],[1816,889],[1819,892]].entries()){
    b.in(x,w.height(x,z),z,i,()=>{
      for(const s of [-1,1]){
        b.beam([0,-.1,0],[s*.74,1.9,0],.106,.108,0x654b3e);
        boughs(b,s*.63,2.11,0,1.54,1.56,1.49,s<0?0x536534:0x465b34,137+i*3+s,24);
      }
      for(let j=0;j<30;j++){
        const a=j*2.4,h=hash(j+i*43)/4294967296*2.1-.96,r=Math.sqrt(1-h*h/2)*1.32;
        b.ell(Math.cos(a)*r*1.45,2.14+h,Math.sin(a)*r,.128,.097,.124,j%2?0xd8989e:0xcb647b,5,3);
      }
    });
  }
  b.cutaway(start);
}

