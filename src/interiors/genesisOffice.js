import {Group} from 'three';
import {rng} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {angle,xy} from '../world/sites/tecmaia.js';
import {grade} from '../world/sites/tecmaiaTerrain.js';
import {wing,suite,room,bay,tiers,bench,facades,suiteParts} from '../world/sites/genesisOffice.js';
import {Fittings,potPlant} from './interiorObjects.js';
import {parquet,lamp,workstation} from './criticalOffice.js';

const white=0xf5f3ef,black=0x202126,steel=0xa7adb3,blue=0x225981,coral=0xe66031;
const quarter=Math.PI/2,both=[-1,1];

function glazing(b){
  for(const {x,z,a,openings,north} of facades)b.in(x,-.055,z,a,()=>{
    for(const {u,w,low,top,door} of openings){
      const y=(low+top)/2;
      if(door){
        const side=w/2-1;
        for(const s of both){
          if(!side)continue;
          const x=u+s*(1+side/2);
          b.pane(x,y,0,side,top);
          for(const y of [1.01,1.08])b.box(x,y,0,side,.024,.021,white);
        }
      }else{
        b.pane(u,y,0,w,top-low);
        if(north){
          b.box(u,top-.078,-.16,w,.136,.14,white);
          const shade=u<-20?1.09:.64;
          b.box(u,top-.134-shade/2,-.16,w-.04,shade,.018,0xe1e0db,S.blind);
        }
      }
      b.indoorLights.push([...b.xyz(u,y,-.15),north?-6.5:-4.7]);
    }
  });
}

// Chipboard flakes are confined to the exposed risers. Instance the
// patterned face once per row instead of storing a texture or a photo.
function strandBoard(b){
  const r=rng(509);
  for(let i=0;i<1250;i++){
    const x=r()-.5,y=r()-.5,dx=.002+r()*.011,dy=(r()-.5)*.136;
    const col=[0xf1ce92,0xb98551,0xe2af68,0xc79962,0xf5d3a6][i%5];
    b.tri([x-dx,y-dy,0],[x+dx,y+dy,0],[x,y-.055,0],col);
  }
}
function auditorium(b){
  const {left,right,front,back,door,span}=room,w=right-left,d=back-front;
  const t=tiers,run=t.run/2,rise=t.rise/2,osb=0xd6ac71;
  b.box((left+right)/2,suite.ceiling-.04,(front+back)/2,w,.08,d,white);
  for(const x of [3.8,6,8.25])for(const z of [-.65,1.95,4.55,7.15])lamp(b,x,3.876,z,.28,.28);
  for(const s of both){
    b.box(right,1.147,door+s*span/2,.247,2.294,.096,white);
    b.box((left+right)/2,.087,(front+back)/2+s*(d/2-.102),w,.128,.03,white);
  }
  b.box(right,3.12,door,.18,1.72,span,white);
  b.box(right,2.274,door,.247,.097,span+.11,white);
  for(const p of suiteParts){
    if(p.kind==='leaf'){
      b.box(p.x,1.133,p.z,p.w,2.22,p.d,white);
      b.box(p.x-.388,1.021,p.z,.053,.18,.163,steel);
      b.box(p.x-.332,1.055,p.z-.088,.17,.031,.034,black);
    }
    if(p.kind==='screen'){
      b.box(p.x,2.039,p.z,p.w,.998,p.d,black);
      b.box(p.x-.073,2.039,p.z,.009,.943,p.d-.06,0x15151b);
    }
  }
  for(const x of [4.33,8.17]){
    b.box(x,3.37,back-.231,1.31,.39,.285,0xdeddd8);
    b.box(x,3.408,back-.377,1.295,.284,.037,white);
    b.box(x,3.232,back-.376,1.135,.059,.025,0x888983);
    b.box(x,3.22,back-.392,1.122,.023,.024,0xefeee8);
  }
  b.box(right-.12,3.6,back-.19,.18,.12,.17,white);
  b.ell(right-.196,3.55,back-.218,.091,.092,.091,white,10,5);
  b.ell(right-.247,3.51,back-.266,.037,.038,.036,0x30353b,8,4);
  const width=t.steps-t.left,steps=t.right-t.steps;
  for(let i=0;i<t.count;i++){
    const z=t.front+i*t.run,y=(i+1)*t.rise,x=t.left+width/2;
    b.box(x,y/2,z+run,width,y,t.run,osb);
    b.copy('strands',x,y-rise,z-.003,0,strandBoard,width-.19,t.rise-.049,1);
    for(let j=0;j<2;j++){
      const h=y+(j-1)*rise;
      b.box(t.steps+steps/2,h/2,z+(j+.5)*run,steps,h,run,osb);
      b.box(t.steps+steps/2,h-.012,z+j*run+.018,steps,.025,.039,0xb88d56);
    }
    for(let j=0;j<3;j++){
      b.box(t.left+width*(j+.5)/3,y+.032,z+.162,width/3-.026,.065,.324,
        i===0&&j!==2?coral:i===2?0x187687:blue);
    }
  }
  b.box(bench.x,.18,bench.z,.56,.36,bench.length,osb);
  for(const [i,z] of bench.pads.entries())b.box(bench.x,.392,z,.56,.065,.88,i<3?blue:coral);
}

// Galvanised ducts catch narrow lines of light from the hanging strips.
function duct(b){
  const colors=[0xc0c0c3,0xe2e1df,0xadadaf,0x949399,0x838388,0xababac,0xe8e6e2,0xa6a7ad];
  const edge=i=>{
    const a=i*Math.PI/8;
    return [.154*Math.cos(a),.154*Math.sin(a)];
  };
  for(let i=0;i<16;i++){
    const p=edge(i),q=edge(i+1);
    b.face([0,...p],[0,...q],[18.46,...q],[18.46,...p],colors[i<8?i:15-i]);
  }
}

function services(b){
  // Exposed black deck, suspended cable tray and silver distribution
  // ducts over the open floor. The meeting rooms have their own ceilings.
  const top=suite.ceiling;
  for(const x of [12.97,20.98,28.91]){
    b.box(x,3.42,0,.39,.09,22.58,black);
    b.tube([[x,3.61,-11.28],[x,3.61,11.28]],.115,0x484950,10);
    for(const s of both)b.box(x+s*.18,3.514,0,.031,.138,22.58,0x39393f);
    for(let i=0;i<8;i++){
      const z=2.84*(i-3.5);
      b.box(x,3.36,z,.54,.037,.053,steel);
      for(const s of both)b.box(x+s*.24,3.67,z,.014,.61,.014,steel);
    }
  }
  for(const x of [15.72,16.06,22.3,25.65])
    b.tube([[x,3.61,-11.28],[x,3.61,11.28]],.115,0x343338,10);
  for(const z of [-9.68,-4.84,0,4.84,9.68]){
    b.box(20.4,top-.157,z+.35,20.95,.314,.2,0x2a292e);
    b.in(12.31,3.21,z,0,()=>duct(b));
    for(const x of [12.97,16.9,21.04,25.09,29.3]){
      b.tube([[x-.022,3.21,z],[x+.022,3.21,z]],.161,0x6a6f75,12);
      for(const s of both)b.box(x,3.596,z+s*.154,.016,.78,.016,steel);
    }
    b.box(12.91,3.21,z,1.04,.327,.83,steel);
    for(let i=0;i<8;i++)b.box(12.91,3.042,z-.28+.08*i,.79,.016,.048,black);
    for(let i=0;i<12;i++)b.box(12.91,3.112+.018*i,z+.417,.76,.01,.014,0x67696c);
  }
  for(const z of [-7.26,-2.42,2.42,7.26])for(const x of [17.63,24.38]){
    for(const s of both)b.box(x+s*2.08,3.457,z,.014,1.049,.014,steel);
    b.box(x,2.947,z,5.31,.101,.142,0xdddddc);
    lamp(b,x,2.883,z,5.26,.108);
  }
  for(const z of [-9.2,-4,1.2,6.4,9.6]){
    if(z>0||z< -8){
      for(const s of both)b.box(11.86,3.51,z+s*.82,.013,.92,.013,steel);
      lamp(b,11.86,3.05,z,.13,1.84);
    }
    lamp(b,-.44,top-.066,z,1.8,.14);
  }
  for(const z of [-9.28,9.27])lamp(b,6.52,top-.066,z,5.36,.1);
}

function coatStand(b){
  b.cyl(0,.068,0,.316,.329,.09,black,12);
  b.cyl(0,.89,0,.032,.032,1.75,black,8);
  for(const s of both){
    b.beam([0,1.53,0],[s*.293,1.756,0],.027,.027,black);
    const color=s<0?0x252731:0x3c4656;
    b.box(s*.215,1.143,0,.154,1.04,.351,color);
    b.beam([s*.227,1.6,.132],[s*.3,.881,.143],.133,.128,color);
  }
}

function noticeboard(b){
  for(const s of both){
    b.box(s*.719,.896,0,.037,1.75,.045,steel);
    b.box(s*.719,.067,0,.048,.066,.43,steel);
  }
  b.box(0,1.392,0,1.63,1.035,.059,steel);
  b.box(0,1.392,.03,1.57,.983,.018,white);
  for(let i=0;i<6;i++)b.box(-.65+i*.23,1.764,.046,.2,.107,.013,[blue,0xe7be57,0x669ca3][i%3]);
}

function deskBank(b){
  workstation(b);
  // The aisle end monitor shows a landscape. Leave out small screen copy.
  b.in(-1.8,1.15,.284,0,()=>{
    b.panel(0,0,0,.63,.354,0xd4e0ea);
    b.panel(0,-.077,.001,.63,.2,0xadb08b);
    b.tri([-.315,.021,.002],[.117,.021,.002],[-.184,.114,.002],0x758680);
    b.tri([-.07,.023,.002],[.315,.023,.002],[.21,.087,.002],0x93a39a);
    b.face([-.31,-.177,.003],[.312,-.177,.003],[.082,.022,.003],[.068,.022,.003],0xb8ac94);
    b.panel(0,-.146,.004,.132,.04,0x526266);
  });
}

export function suiteFittings(){
  const b=new Fittings(),{left,right,front,back,ceiling}=suite;
  b.indoorLights=[];
  const d=back-front,edge=14.75;
  b.box((left+right)/2,ceiling+.017,0,right-left,.061,d,black);
  b.in((left+edge)/2,0,0,quarter,()=>parquet(b,0,0,d,edge-left,0xc8b092));
  b.box((edge+right)/2,-.024,0,right-edge,.09,d,0x53545b);
  b.box(edge,.025,0,.04,.008,d,steel);
  glazing(b);
  for(const p of suiteParts){
    const {x,z,w,d,a,h}=p;
    if(p.kind==='work')b.copy('bank',x,0,z,a,deskBank);
    if(p.kind==='coatStand')b.in(x,0,z,a,()=>coatStand(b));
    if(p.kind==='board')b.in(x,0,z,a,()=>noticeboard(b));
    if(p.kind==='partition')b.box(x,h/2,z,w,h,d,white);
    if(p.kind==='plant')potPlant(b,x,.02,z,.93,black);
    if(p.kind==='table'){
      b.box(x,h-.04,z,w,.08,d,white);
      for(const s of both)b.box(x+s*1.72,h/2,z,.085,h,d-.2,steel);
    }
    if(p.kind==='glass')b.in(x,0,z,a,()=>{
      b.pane(0,1.24,0,w,2.45);
      const n=Math.ceil(w/1.94);
      for(let j=0;j<=n;j++)b.box(w*(j/n-.5),1.24,0,.068,2.46,.096,white);
      b.box(0,2.58,0,w,.34,d,white);
      b.box(0,.061,0,w,.09,d,white);
      b.box(0,1.29,0,w,.028,.022,white);
    });
  }
  for(const [x,z,c] of [[16.07,2.42,0xb78960],[19.19,-2.42,0x344055],[24.38,-7.26,0x515863]]){
    b.ell(x,1.201,z+1.399,.287,.119,.097,c,10,5);
    b.beam([x,.72,z+1.471],[x,1.211,z+1.471],.509,.052,c);
    for(const s of both)b.beam([x+s*.21,1.199,z+1.397],[x+s*.278,.623,z+1.343],.096,.126,c);
  }
  const x=(bay.left+bay.right)/2,w=bay.right-bay.left;
  b.box(x,2.749,-4.57,w+.16,.114,5.14,white);
  b.box(x,3.038,-4.57,w+.04,.446,5.06,black);
  lamp(b,x,2.657,-4.57,3.96,.21);
  lamp(b,bay.right+.046,2.821,-4.57,.048,5.05);
  lamp(b,x,2.821,bay.front,w,.042);
  lamp(b,x,2.821,bay.back,w,.042);
  auditorium(b);
  services(b);
  return b;
}

export function genesisOffice(scene,material,sites){
  const root=new Group(),b=suiteFittings(),[x,z]=xy(wing.x,wing.z);
  root.position.set(x,grade(wing.x,wing.z)+.055,z);
  root.rotation.y=-angle;
  scene.add(root);
  b.finish(root,material);
  const indoorLights=b.indoorLights.map(([u,h,v,r])=>{
    const [X,Z]=xy(wing.x+u,wing.z+v);
    return [X,root.position.y+h,Z,r];
  });
  sites.push({mesh:root,indoor:true,indoorLights});
  return (px,pz)=>{root.visible=Math.hypot(px-x,pz-z)<95};
}
