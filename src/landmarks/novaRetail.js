import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {shelf,cloth,garment} from '../scenery/merchandise.js';
import {retailProfile,retailSign,fasciaTrim} from '../scenery/retailAssets.js';

const black=0x1e1e22,white=0xfffdf7,oak=0xc59969,silver=0xaaa9a5,
  blush=0xf5dfd9,cream=0xeee7d9;
const sides=[-1,1];
export function retail(b,{name,w,depth:d,gap},top){
  const profile=retailProfile(name),{face,type}=profile;
  const clothes=type==='fashion'||type==='kids',warm=['bags','fashion','kids','home','beds'].includes(type);
  const floor=warm?0xd4b08a:type==='shoes'?0x777679:0xeae6df;
  const height=top?6.86:5.54;
  b.box(0,4.32,0,w,1.36,.52,face);
  b.box(0,(height+5)/2,0,w,height-5,.52,cream);
  b.box(0,4.99,.27,w,.07,.07,black);
  b.box(0,3.59,0,w,.1,.54,black);
  b.box(0,.027,-d/2,w-.33,.056,d-.09,floor,warm?S.woodDeck:S.ceramic);
  b.box(0,4.91,-d/2,w-.35,.15,d-.21,type==='shoes'?black:cream);
  const {ribs,trim}=fasciaTrim(b,profile,w,4.31,.285,1.32);
  for(const k of sides){
    b.box(k*(w/2-.14),1.82,.043,.29,3.64,.52,trim);
    b.box(k*gap/2,1.82,.09,.114,3.64,.24,ribs?oak:black);
    if(trim!==face)b.box(k*(w/2-.32),1.82,.305,.09,3.64,.08,trim,S.lamp);
  }
  retailSign(b,profile,w,4.31,.4);
  for(let i=1.4;i<w-.5;i+=3.2){
    const x=i-w/2;
    b.box(x,4.78,-d/2,.095,.086,d-1,black);
    for(let z=1.25;z<d;z+=3.25){
      b.box(x,4.65,-z,.21,.21,.26,black);
      b.box(x,4.539,-z,.183,.022,.23,white,S.lamp);
    }
  }
  if(type==='play')return;
  if(['clinic','salon','washroom'].includes(type)){
    for(const k of sides){
      const x=k*w*.22;
      b.box(x,1.45,.21-d,w*.35,2.9,.18,type==='salon'?0x493150:oak);
      b.box(x-k*.48,1.07,.35-d,.06,.37,.09,silver);
      if(type==='washroom'){
        b.ell(k*.5,4.68,.35,.112,.112,.05,white,9,5);
        b.panel(k*.5,4.29,.35,.29,.45,white);
        if(k<0)b.tri([-.78,4,.36],[-.22,4,.36],[-.5,4.49,.36],white);
        for(const j of sides)b.panel(k*.5+j*.085,3.92,.36,.071,.32,white);
      }
    }
    return;
  }
  // Wrap the first few metres of the return walls so the displays read
  // from an oblique approach along the gallery.
  for(const k of sides)b.in(k*(w/2-.23),0,-Math.min(d/2,4.25),k*Math.PI/2,()=>{
    const len=Math.min(5,d-2.4);
    b.box(0,1.94,0,len,3.76,.054,type==='shoes'?black:warm?oak:face);
    b.box(0,3.69,.13,len,.066,.26,white,S.lamp);
    if(clothes){
      b.box(0,2.58,.176,len,.065,.067,silver);
      b.box(0,.87,.157,len,.064,.33,oak);
      for(let j=0;j<4;j++){
        const x=len*(j-1.5)/4,c=cloth[(j+(k>0?3:0))%8];
        garment(b,x,2.58,.16,c,type==='kids');
        shelf(b,x,.903,.157,profile,c,j);
      }
    }else for(let j=0;j<4;j++){
      const y=.62+j*.72;
      b.box(0,y,.141,len,.053,.29,white);
      for(let i=0;i<5;i++)shelf(b,len*(i-2)/5,y+.036,.19,profile,cloth[(i+j)%8],i);
    }
  });
  if(name==="Levi's"||name==='Vilanova')return;
  // Rear display bays share the unit's back wall and leave its checkout clear.
  const bays=Math.max(1,Math.floor((w-.5)/2.45)),span=(w-.5)/bays;
  for(let j=0;j<bays;j++){
    const x=span*(j-(bays-1)/2),z=.38-d;
    b.box(x,1.81,z-.21,span-.065,3.48,.083,type==='shoes'?black:warm?oak:cream);
    b.box(x,3.42,z,span-.15,.058,.47,white,S.lamp);
    if(clothes){
      b.box(x,2.39,z,span-.24,.05,.068,silver);
      for(let i=-5;i<=5;i++){
        const u=x+i*(span-.39)/11;
        b.box(u,2.21,z,.029,.36,.055,silver);
        b.box(u,1.52,z,.17,1.2,.48,cloth[(j+Math.floor((i+5)/3))%8]);
      }
    }else for(let r=0;r<5;r++){
      const y=.43+.59*r;
      b.box(x,y,z,span-.07,.05,.51,type==='shoes'?silver:oak);
      for(let i=-1;i<=1;i++)shelf(b,x+i*.69,y+.029,z,profile,cloth[(r+i+j+1)%8],r+i);
    }
  }
  if(name==='Pandora'){
    for(let i=0;i<34;i++){
      const t=i/33*Math.PI;
      b.ell(2.69*Math.cos(t),3.37*Math.sin(t),.13,.205,.216,.2,[blush,0x557851,white,0xbe8686][i%4],7,4);
    }
  }
  if(name==='Primor'||name==='Rituals'){
    const x=w*.29;
    for(let i=0;i<9;i++){
      const a=i*2.4,u=x+1.68*Math.cos(a),z=-3+1.31*Math.sin(a);
      b.beam([x,1.85,-3],[u,4.14,z],.123,.13,oak);
      b.ell(u,4.21,z,1.47,.56,1.23,name==='Primor'?0x537348:blush,9,5);
    }
    b.cyl(x,1.2,-3,.39,.27,2.4,oak,12);
  }
}

function kioskFace(b,name){
  if(name==='Casa das Bolas de Berlim'){
    b.ell(0,2.77,.13,.86,.86,.06,black,32,8);
    b.ell(0,2.84,.21,.56,.41,.035,0xd18c3a,22,6);
    b.ell(0,2.84,.26,.56,.072,.036,0xffd340,18,5);
    const copy='Casa Bolas de Berlim';
    for(const [i,c] of [...copy].entries()){
      const a=(i-9.5)*.117;
      b.in(.71*Math.sin(a),2.77-.71*Math.cos(a),.28,0,()=>{
        words(b,0,0,0,.097,.097,c,i<4?white:0xffd340,1);
      });
    }
  }
  const profile=retailProfile(name);
  if(profile)retailSign(b,profile,5.86,2.62,.12,{width:name==='Oakberry'?3.7:3});
}
export function kioskSign(b,name){
  const face=retailProfile(name)?.face??oak;
  for(const k of sides)b.box(k*2.88,1.93,0,.084,1.89,.084,black);
  if(retailProfile(name))b.box(0,2.63,0,5.86,.78,.2,face);
  else{
    b.box(0,2.33,0,5.86,.16,1.54,face);
    for(let i=-9;i<=9;i++)b.box(i*.31,2.46,0,.097,.15,1.52,oak);
  }
  b.box(0,2.22,0,5.86,.062,.28,white,S.lamp);
  for(const a of [0,Math.PI])b.in(0,0,0,a,()=>{
    b.in(0,0,name==='Casa das Bolas de Berlim'?.79:0,0,()=>kioskFace(b,name));
  });
}
