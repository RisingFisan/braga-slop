import {TAU,rect,rng} from '../core/math.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {horizontal} from '../scenery/modernkit.js';
import {X,Z,A,xy,deckY,id,walks,walkLength,walkWidth,entries} from '../world/sites/minhocenter.js';
import {court,counters,fixtures,tables,units,checkouts,wc} from '../world/sites/minhoRetail.js';

const white=0xfffcf4,plaster=0xece9df,metal=0xa7aaaa,black=0x292831,
  wood=0xb47c50,light=0xfff5dc,red=0xc11e30,orange=0xd86431,stone=0xd4bea1;
const both=[-1,1],half=Math.PI/2;
const packs=[0x3c878a,0xd95638,0xe2b047,0xe4e5cf,0x4981b5,0xa34556,0x577d39,0xf5dbc5,0x836044,0x25445f,0xe59544];

function fitting(b,x,y,z,reach=6.4){
  (b.indoorLights??=[]).push([...b.xyz(x,y,z),reach]);
}
function downlight(b,x,y,z){
  b.cyl(x,y,z,.153,.153,.034,metal,12);
  b.cyl(x,y-.021,z,.116,.116,.022,light,12,S.lamp);
  fitting(b,x,y-.06,z);
}
function strip(b,x,z,w,d,c,y=.016,tex=0){
  if(tex===S.lamp&&y>3){
    const n=Math.ceil(w/4);
    for(let i=0;i<n;i++)fitting(b,x+w*((i+.5)/n-.5),y-.04,z,Math.min(7,y+2));
  }
  b.face([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],
    c,tex,[0,0,0,d/3,w/3,d/3,w/3,0]);
}
function hanging(b,u,h,v,a,width,text,base,ink=white,size=.32){
  b.in(u,h,v,a,()=>{
    b.box(0,0,0,width,size*1.98,.119,base);
    for(const k of both)b.box(width*.43*k,1.4,0,.03,2.78,.036,metal);
    words(b,0,0,.068,width-.24,size,text,ink,1);
  });
}
function terminal(b,x,y,z){
  b.box(x,y+.13,z,.077,.26,.061,black);
  b.box(x,y+.294,z,.421,.278,.058,black);
  b.panel(x,y+.294,z+.033,.365,.221,0x415968);
  b.panel(x,y+.31,z+.039,.261,.048,white);
  b.box(x+.26,y+.051,z+.14,.12,.099,.206,0x41494b);
  b.box(x+.26,y+.107,z+.179,.092,.012,.06,0x83dbc7,S.lamp);
}
function floor(b,w){
  const holes=walks.map(({mid,v})=>rect(...xy(mid,v),walkLength,walkWidth,A));
  horizontal(b,[...w.byId.get(id).rings,...holes],deckY+.006,stone,S.marble,3.8);
}
function pavement(b){
  // The repeated pairs of dark square inlays turn the corner into both
  // entrance halls. Hairline joints and terracotta strips sit over marble.
  for(const z of [-15.8,-46.25]){
    const w=z===-15.8?117:141;
    for(let i=0;i<Math.floor(w/1.26);i++){
      const u=58.5-w/2+i*1.26;
      if(i%8===0)strip(b,u,z,.43,8.74,0xa86c55);
      else{
        strip(b,u,z,.018,8.74,0xc0ad96);
        for(const k of both){
          strip(b,u,z+k*1.65,.17,1.42,0xbaac97);
          for(const j of both)strip(b,u,z+k*1.65+j*.762,.193,.193,0x514c4a,.02);
        }
      }
    }
    for(const k of both)strip(b,58.5,z+k*4.29,w,.16,0x97806b);
  }
  // The dining area has finer grey terrazzo inside a continuous red border.
  const [u,v]=court;
  for(let i=0;i<48;i++){
    const edge=(j,r,y)=>[u+r*Math.sin(j*TAU/48),y,v+r*Math.cos(j*TAU/48)];
    const a=edge(i,11.38,.023),c=edge(i+1,11.38,.023);
    b.tri([u,.023,v],a,c,0xbcb2a2,S.marble,[0,0,(a[0]-u)/3,(a[2]-v)/3,(c[0]-u)/3,(c[2]-v)/3]);
    b.face(edge(i,11.38,.023),edge(i,11.62,.023),edge(i+1,11.62,.023),edge(i+1,11.38,.023),0xac745e);
  }
  for(const [u,v] of entries){
    strip(b,u,v-1.6,7.77,3.33,0x514a47);
    for(let i=0;i<15;i++)strip(b,u,v-i*.22,7.73,.039,0x746e66,.022);
    for(let i=0;i<31;i++){
      const z=-4-i*1.2;
      if(z< -11.2&&z> -20.3)continue;
      if(i%8===0)strip(b,u,z,8.52,.38,0xac735e);
      else for(const k of both)strip(b,u+k*2.7,z,.224,.19,black);
    }
    hanging(b,u,3.37,-7.2,0,5.9,'↑  Continente    ·    Restauração  '+(u?'←':'→'),orange);
    hanging(b,u,3.37,-7.36,Math.PI,5.9,'↑  Saída   ·   Parque',0x2d805f);
    // Advertisement cases and emergency exit lights on the return walls.
    b.in(u+(u?1:-1)*4.88,0,-6.23,u?half:-half,()=>{
      for(const k of both){
        b.box(k*1.14,1.63,0,1.9,2.77,.16,black);
        b.panel(k*1.14,1.63,.092,1.82,2.69,white,k>0?S.gallery:S.shop);
        b.panel(k*1.14,.67,.103,1.83,.64,k>0?orange:0xa0bc2e);
        words(b,k*1.14,.68,.113,1.69,.184,k>0?'Minho Center':'Novidades',white,1);
      }
    });
    // Inside face of the entrance and the inset panels on the side lights.
    b.in(u,0,v-.59,Math.PI,()=>{
      b.box(0,4.23,0,12.95,2.38,.26,plaster);
      b.box(0,3.108,.14,11.86,.11,.26,metal);
      words(b,0,4.1,.145,5.6,.59,'Minho Center',0x61393a,1);
      for(const k of both){
        b.box(k*5.08,1.56,0,2.44,3.16,.22,metal);
        b.panel(k*5.08,1.61,.12,2.32,2.88,0x56808b,S.glass);
        b.panel(k*5.08,1.36,.14,2.31,.1,white);
      }
    });
  }
  for(const u of [30.5,57.5,84.5]){
    for(const k of both)strip(b,u+k*1.9,-31,.19,20,0xa77765);
  }
}
function vault(b,start,end,z,r){
  const arc=t=>[r*Math.sin(t),4.97+1.79*Math.cos(t)];
  for(let i=0;i<16;i++){
    const [v,h]=arc(half*(i/8-1)),[w,k]=arc(half*((i+1)/8-1));
    b.face([start,h,z+v],[end,h,z+v],[end,k,z+w],[start,k,z+w],i===0||i===15?metal:plaster);
  }
  const n=Math.ceil((end-start)/3.48);
  for(let j=0;j<=n;j++){
    const x=start+j*(end-start)/n;
    for(let i=0;i<12;i++){
      const [v,h]=arc(half*(i/6-1)),[w,k]=arc(half*((i+1)/6-1));
      b.face([x-.039,h-.037,z+v],[x+.039,h-.037,z+v],[x+.039,k-.037,z+w],[x-.039,k-.037,z+w],
        j%4===0?0x57595b:0xa9a8a4);
    }
    for(const k of both){
      downlight(b,x,4.745,z+k*(r-.48));
      if(j<n&&j%3===0){
        strip(b,x+1.6,z+k*(r-.48),1.86,.28,0x575958,4.736);
        for(let l=-2;l<=2;l++)strip(b,x+1.6,z+k*(r-.48)+l*.057,1.86,.017,metal,4.731);
      }
    }
  }
  for(const k of both){
    b.box((start+end)/2,4.98,z+k*(r-.21),end-start,.434,1.16,white);
    b.box((start+end)/2,5.201,z+k*(r-.72),end-start,.072,.126,light,S.lamp);
    b.box((start+end)/2,5.399,z+k*(r-.38),end-start,.29,.635,black);
  }
  if(z!==-15.8){
    // Continuous cove above the tills, opposite the blue arched lights.
    b.box((start+end)/2,5.63,z-r+.88,end-start,.15,.28,light,S.lamp);
    for(let x=start+5;x<end-4;x+=9.6){
      for(let j=0;j<12;j++){
        const edge=i=>[x+(i-6)*.73,5.38+.96*Math.sin(i*Math.PI/12),z+r-1.6];
        const a=edge(j),c=edge(j+1);
        b.face([a[0],5.24,a[2]],[c[0],5.24,c[2]],c,a,0x6994a6,S.lamp);
        b.beam(a,c,.105,.148,black);
      }
    }
    return;
  }
  // Suspended shallow sails leave the dark ribbed vault visible at the edges.
  for(let x=start+2;x<end-1.7;x+=3.8){
    for(let i=-4;i<4;i++){
      const edge=(u,j)=>[x+u,5.41+.029*j*j,z+j*.78];
      b.face(edge(-1.73,i),edge(1.73,i),edge(1.73,i+1),edge(-1.73,i+1),white);
    }
    for(const k of both)strip(b,x,z+k*1.52,1.36,.27,light,5.45,S.lamp);
  }
  // The roof lights emerge as shallow arches above the shop fascia.
  for(let i=0;i<3;i++){
    const x=33.857-i*10.043;
    b.in(x,0,z+3.89,Math.PI,()=>{
      const crown=t=>5.3+.82*Math.sin(Math.PI*t);
      for(let j=0;j<12;j++){
        const u=(j-6)*.74,v=u+.74,h=crown(j/12),y=crown((j+1)/12);
        b.face([u,5.2,0],[v,5.2,0],[v,y,0],[u,h,0],0x819fb0,S.lamp);
        b.beam([u,h,.026],[v,y,.026],.095,.12,black);
      }
      b.box(0,5.23,.03,8.94,.087,.15,metal);
      for(const k of both)b.box(4.59*k,5.86,1.24,.24,1.33,2.51,white);
    });
  }
}
function skylightGallery(b){
  const z=-15.8;
  b.box(101.8,4.93,z,56.4,.29,9.8,plaster);
  for(const k of both){
    b.box(101.8,4.68,z+k*4.29,56.4,.18,.38,black);
    b.box(101.8,4.47,z+k*4.29,56.4,.3,.43,white);
    b.box(101.8,4.295,z+k*4.29,56.4,.047,.45,metal);
  }
  for(let i=0;i<8;i++){
    const x=77.12+i*7.04;
    b.box(x,4.747,z,5.94,.09,3.8,metal);
    for(let j=-1;j<=1;j++)strip(b,x+j*1.945,z,1.85,3.65,0xafccdf,4.69,S.lamp);
    for(const k of both)for(const j of both)downlight(b,x+j*1.76,4.76,z+k*3.13);
  }
}
function directions(b){
  // Orange stacked blades face both directions along the mall.
  for(const u of [26.2,89.3])for(const k of both){
    b.in(u-k*.07,4.44,-17.91,k*half,()=>{
      const signs=k===1?['Restauração','SPORT ZONE','Saída  ·  Parque','Continente']:
        ['Restauração','TOYS R US','Saída  ·  Parque','worten'];
      for(const [i,text] of signs.entries()){
        const y=-i*.419;
        b.box(0,y,0,2.33,.392,.113,orange);
        for(const s of both)b.ell(s*1.162,y,0,.194,.194,.057,orange,8,4);
        const ahead=i===1||i===0&&(u<58)===(k>0);
        words(b,-.12,y,.067,1.92,.17,text,white,1);
        words(b,1.04,y,.067,.25,.23,ahead?'↑':i===0?'↓':(i===2)===(k>0)?'→':'←',white,1);
      }
      for(const s of both)b.box(s*.86,5.48-4.44,0,.026,2.05,.026,metal);
    });
  }
}
function lantern(b){
  b.in(court[0],0,court[1],0,()=>{
    const n=48,r=12.02;
    b.cyl(0,9.97,0,r,r,.25,0xf9f4e8,n);
    for(let i=0;i<n;i++){
      const a=i*TAU/n,w=2*r*Math.tan(Math.PI/n);
      b.in(r*Math.sin(a),0,r*Math.cos(a),Math.PI-a,()=>{
        b.box(0,5.99,0,w+.041,2.04,.4,white);
        b.box(0,8.15,0,w+.04,2.34,.4,0x626568);
        b.panel(0,8.138,.208,w-.09,2.08,i%5===0?plaster:i%5===1?0xc0ad98:0x466681,i%5<2?0:S.glass);
        b.box(0,9.54,0,w+.064,.72,.54,white);
        b.box(0,6.943,.23,w+.046,.11,.13,light,S.lamp);
        if(i%2===0)downlight(b,0,4.951,.086);
      });
    }
    b.cyl(0,9.806,0,2.79,2.76,.096,0x696560,8);
    for(let i=0;i<22;i++)b.cyl(9.4*Math.sin(i*TAU/22),9.816,9.4*Math.cos(i*TAU/22),.146,.146,.069,light,8,S.lamp);
    for(let i=-9;i<=9;i++)b.box(i*.258,9.74,0,.041,.046,Math.sqrt(7.46-(i*.258)**2)*1.84,0xc1b8a9);
    for(let i=0;i<10;i++){
      const a=i*TAU/10,x=5.62*Math.cos(a),z=5.62*Math.sin(a),y=i%2?6.26:7.18;
      b.box(x,(9.91+y)/2,z,.023,9.91-y,.023,metal);
      b.ell(x,y,z,.292,.39,.292,light,8,4);
      b.cyl(x,y-.34,z,.15,.15,.055,light,10,S.lamp);
      fitting(b,x,y-.4,z,7);
      for(let j=0;j<4;j++)b.in(x,y,z,j*Math.PI/4,()=>b.arc(0,0,0,.518,.033,.031,0xbd884c,16,.63,0,TAU));
    }
  });
}
function ceilings(b){
  // A cutout in the suspended ceiling reveals the clerestory. Both
  // barrel-vaulted galleries sit below the roof services of the old shell.
  const hole=Array.from({length:48},(_,i)=>[court[0]+12*Math.sin(i*TAU/48),court[1]+12*Math.cos(i*TAU/48)]).flat();
  horizontal(b,[[-33,-51,148,-51,148,-.38,91,-.38,82,4,68,10,46,10,33,5,21,-.38,-33,-.38],hole],7.04,plaster);
  vault(b,-12.95,41.5,-15.8,4.7);
  skylightGallery(b);
  vault(b,-33,148,-46.48,5.28);
  lantern(b);
  for(const [u,v] of entries){
    b.box(u,5.28,-5.51,25.9,.27,11.02,plaster);
    for(let i=0;i<3;i++)for(let j=-2;j<=2;j++)strip(b,u+j*4,v-2-i*3.47,.35,.29,light,5.118,S.lamp);
  }
  for(const {mid,v,top,end} of walks){
    const center=(top+end)/2,len=Math.abs(end-top);
    b.box(center,5.25,v,len,.27,5.5,plaster);
    // Line the inside of the façade up to the shop returns.
    b.box(center,2.57,v+2.7,len,5.1,.16,plaster);
    b.box(center,.15,v+2.57,len,.3,.11,metal);
    b.box(center,4.87,v+2.54,len,.16,.17,black);
    b.box(end,2.57,v,.16,5.1,5.5,plaster);
    for(let i=-2;i<=2;i++)downlight(b,mid+i*4.2,5.11,v);
  }
  for(const u of [0,30.5,57.5,84.5,118.5]){
    const w=u===0||u===118.5?19:u===57.5?11:5;
    b.box(u,5.22,-30.8,w,.28,21,plaster);
    for(let i=0;i<6;i++)strip(b,u,-22-i*3.48,1.66,.142,light,5.057,S.lamp);
  }
}
function shopfront(b,{name,kind,color,ink,u,v,w,d,a}){
  b.in(u,0,v,a,()=>{
    const large=w>14;
    strip(b,0,-d/2,w-.22,d-.24,kind==='fashion'?0xccab87:0xe9e5d9,.027,kind==='fashion'?S.woodDeck:S.marble);
    b.box(0,4.48,-d/2,w,.29,d,0xf1eddf);
    b.box(0,4.68,-.08,w,1.85,.29,white);
    b.box(0,3.803,.087,w-.14,1.072,.207,color);
    b.box(0,3.251,.146,w-.15,.077,.238,black);
    const sw=large?Math.min(11,w*.76):w*.815;
    if(name==='NOS'){
      const bands=[0x107596,0xff8421,0x24afce,0xbd2253,0x8dbb26,0x512680];
      for(let i=0;i<24;i++){
        const x=-2.18+i*.278,t=i/23,dy=.58*Math.sin(Math.PI*t);
        b.beam([x,3.36+dy*.49,.208],[x+.37-.67*t,3.89+dy*.68,.208],.141,.032,bands[i%bands.length]);
      }
      for(let i=0;i<28;i++){
        const a=i*TAU/28;
        const at=r=>[-w*.36+r*Math.sin(a),3.802+r*Math.cos(a),.21];
        b.beam(at(.184),at(.312),.022,.022,ink);
      }
      for(const k of both)words(b,-w*.36+.463*k,3.803,.21,.23,.31,k===1?'S':'N',ink,1);
    }
    if(kind==='toys'){
      const letters='TOYSRUS';
      for(const [i,ch] of [...letters].entries()){
        b.panel((i-3)*1.1,3.8,.196,1.02,1,[0xe45739,0xf5a445,0x639439,0x9953ab,0xffbb29,0x76ad48,0xe1424f][i]);
        words(b,(i-3)*1.1,3.8,.204,.91,.71,ch,white,1);
      }
    }else if(name==='VECCHIO'){
      words(b,0,3.917,.204,sw,.503,name,ink,2);
      words(b,0,3.529,.204,sw,.136,'RELOJOARIA E JOALHARIA',ink,1);
    }else if(name!=='NOS')words(b,0,3.804,.202,sw,large?.78:.507,name,ink,kind==='fashion'?2:1);
    for(const k of both){
      if(name==='SEPHORA'){
        for(let i=0;i<10;i++){
          const c=i%2?white:0x101012;
          b.box(k*(w/2-.23),.161+i*.322,.012,.46,.322,.52,c);
          b.box(k*w*.31,.161+i*.322,0,.32,.322,.46,c);
        }
        strip(b,k*w*.394,-.58,w*.2,1.32,0x201c20,.035,S.marble);
      }else b.box(k*(w/2-.157),1.665,.015,.278,3.33,.285,metal);
      b.box(k*w*.296,1.59,0,.059,3.31,.064,0x777a79);
      b.box(k*w*.394,.157,0,w*.188,.25,.083,metal);
      b.box(k*w*.394,1.298,0,w*.188,.042,.054,0xe7ded4);
      b.box(k*w*.394,3.08,-.42,w*.197,.042,.048,black);
      fitting(b,k*w*.394,2.88,-.42,3.8);
      for(const a of [-.06,0,.06]){
        b.box(w*(k*.394+a),3.01,-.42,.1,.152,.113,black);
        b.box(w*(k*.394+a),2.921,-.42,.096,.028,.114,light,S.lamp);
      }
    }
    for(let x=1.5;x<w;x+=3.14)for(let y=1.2;y<d;y+=3.65)
      strip(b,x-w/2,-y,large?1.19:.236,.196,light,4.306,S.lamp);
    b.panel(0,2.47,-d+.089,w-.42,1.45,color);
  });
}
function clothes(b,w,h,color){
  for(const k of both)b.box(k*(w/2-.045),h/2,0,.056,h,.056,metal);
  b.box(0,h,0,w,.056,.056,metal);
  for(let i=0;i<Math.floor(w/.32);i++){
    const x=.21+i*.32-w/2,c=i%4===0?color:packs[(i+2)%packs.length];
    b.box(x,h-.41,0,.25,.679,.41,c);
    b.box(x,h-.17,0,.276,.138,.52,tint(c,.87));
  }
}
function display(b,f){
  const {w,d,h,kind,style:q}=f;
  if(kind==='wall'){common(b,f);return}
  if(kind==='window'){
    const fashion=q.kind==='fashion'||q.kind==='sport',width=Math.min(w*.8,1.92);
    b.box(0,.176,-.49,width,.32,.798,0xd4cdc0);
    if(fashion){
      const c=f.u>q.u?0x985248:0x47586d;
      for(const k of both){
        b.box(k*.105,.688,-.486,.148,.706,.179,0x494654);
        b.beam([k*.219,1.462,-.49],[k*.307,1.071,-.445],.106,.126,c);
      }
      b.box(0,1.28,-.48,.41,.581,.247,c);
      b.cyl(0,1.611,-.49,.082,.084,.144,plaster,7);
      b.ell(0,1.798,-.49,.142,.181,.144,plaster,8,4);
    }else{
      b.box(0,1.384,-.542,width*.78,2.12,.121,black);
      b.panel(0,1.384,-.476,width*.73,2,white,q.kind==='books'?S.gallery:S.shop);
      b.panel(0,.668,-.46,width*.73,.393,q.color);
    }
    return;
  }
  if(kind==='till'){
    b.box(0,h/2,0,w,h,d,q.color);
    b.box(0,h,0,w+.08,.094,d+.08,white);
    terminal(b,.25,h+.058,.18);
    return;
  }
  const wall=kind==='display',s=wall?Math.sign((f.u-q.u)*Math.cos(q.a)+(f.v-q.v)*Math.sin(q.a)):1;
  b.in(0,0,0,s*half,()=>{
    if(q.kind==='salon'||q.kind==='travel'){
      const hair=q.kind==='salon';
      b.box(0,.41,0,d,.82,w,wood,S.woodDeck);
      for(let j=0;j<Math.floor(d/1.7);j++){
        const x=(j+.5)*1.7-d/2;
        if(wall){
          b.box(x,1.63,0,1.31,1.56,.124,black);
          b.panel(x,1.63,.068,1.23,1.48,hair?0x92acb4:white,hair?S.glass:S.gallery);
        }else if(hair){
          b.ell(x,.838,0,.28,.14,.322,white);
          b.ell(x,.93,0,.227,.072,.235,0x79777a);
          b.box(x,1.031,-.308,.054,.336,.058,metal);
        }else terminal(b,x,.84,0);
      }
      return;
    }
    if(q.kind==='fashion'||q.kind==='sport'){
      clothes(b,d,h,q.color);
      return;
    }
    if(q.kind==='phones'||q.kind==='electrical'){
      b.box(0,.465,0,d,.93,w,white);
      const count=Math.floor(d/(q.kind==='phones'?.54:1.04));
      for(let j=0;j<count;j++){
        const x=d*((j+.5)/count-.5),small=q.kind==='phones',width=small?.168:.878,height=small?.325:.57;
        b.box(x,1.051,0,.054,.21,.115,metal);
        b.box(x,1.144+height/2,0,width,height,.078,black);
        for(const k of both)b.panel(x,1.144+height/2,k*.045,width-.047,height-.078,packs[(j*3+2)%packs.length],S.screen);
      }
      return;
    }
    b.box(0,h/2,0,d,h,w,0xe1dbd0);
    const rows=wall?5:3,n=Math.ceil(d/(q.kind==='toys'?.62:.33));
    for(const k of wall?[1]:both)for(let j=0;j<rows;j++){
      const y=h*(j+.5)/rows;
      b.panel(0,y-h*.45/rows,k*(w/2+.011),d,.05,q.color);
      for(let i=0;i<n;i++){
        const x=d*((i+.5)/n-.5),color=packs[(i+3*j)%packs.length];
        if(q.kind==='shoes'){
          b.ell(x,y-.07,k*(w/2+.033),.134,.063,.089,color,6,3);
          b.panel(x,y-.114,k*(w/2+.12),.269,.032,white);
        }else if(q.kind==='jewellery'){
          b.panel(x,y,k*(w/2+.021),.244,.238,0x393136);
          b.arc(x,y+.017,k*(w/2+.029),.083,.014,.012,0xf8d979,8,.079,Math.PI,TAU);
        }else if(q.kind==='optics'){
          for(const l of both)b.panel(x+l*.052,y,k*(w/2+.02),.086,.072,black);
        }else{
          b.panel(x,y,k*(w/2+.021),d/n*.83,h*(.45+(i%3)*.116)/rows,color);
          if(q.kind==='beauty'||q.kind==='pets'||q.kind==='toys')b.panel(x,y+.015,k*(w/2+.029),d/n*.58,.07,0xf7e4c4);
        }
      }
    }
  });
}

function cafe(b,q){
  const oak=0xd6b588,dark=0x211e1d,pastry=q.kind==='pastry',finish=pastry?oak:dark;
  const {w}=q;
  b.box(0,.51,0,w-.35,1,1.04,finish,pastry?S.woodDeck:0);
  b.box(0,.104,.52,w-.34,.15,.046,dark);
  b.box(0,1.036,0,w-.29,.069,1.12,dark);
  b.box(0,2.1,-3.308,w+.7,3.99,.1,pastry?plaster:dark);
  for(let i=0;i<36;i++){
    const x=(i-17.5)*.148;
    b.box(x,2.98,.1,.104,.41,.19,finish);
    if(pastry&&i>23)b.box(x,1.58,-3.21,.097,3.16,.124,oak);
  }
  for(let i=-2;i<=2;i++){
    const x=i*1.04;
    b.cyl(x,2.72,.24,.012,.012,.82,dark,5);
    b.cyl(x,2.29,.24,.054,.191,.184,dark,12);
    b.cyl(x,2.19,.24,.156,.156,.023,light,12,S.lamp);
    fitting(b,x,2.15,.24,2.8);
    if(pastry&&i<2){
      b.box(x-.28,2.27,-3.22,.93,.84,.05,dark);
      b.panel(x-.28,2.27,-3.18,.87,.78,white,S.bakery);
    }
  }
  // Open, lit pastry case with thin chrome mullions and two tiers of trays.
  for(let j=0;j<3;j++){
    b.box(-.38,1.09+j*.236,0,2.85,.029,.84,metal);
    if(j===2)break;
    b.box(-.38,1.3+j*.236,.36,2.82,.018,.022,light,S.lamp);
    for(let i=0;i<8;i++)b.ell(i*.344-1.58,1.18+j*.236,.14,.139,.081,.164,
      [0xcb843a,0xe5b25e,0x84472d][(i+j)%3],8,4);
  }
  for(let i=-1;i<=1;i++)b.box(-.38+i*1.41,1.325,.414,.028,.49,.032,metal);
  b.box(-.38,1.312,-.401,2.8,.46,.029,0x839495,S.glass);
}
function foodCounter(b,q){
  const {name,u,v,a,w,color,ink}=q;
  b.in(u,0,v,a,()=>{
    const isCafe=q.kind==='pastry'||name==='Mundo do Café';
    const fascia=isCafe?(q.kind==='pastry'?0xb58d68:0x211e1d):color;
    b.box(0,4.42,-1.34,w+1,1.66,3.44,plaster);
    b.box(0,4.83,.394,w+.16,.39,.065,0x4c4946);
    for(let i=-2;i<=2;i++)b.panel(0,4.83+i*.071,.433,w+.13,.018,metal);
    for(const k of both)downlight(b,k*1.57,3.56,-.68);
    b.box(0,3.71,.318,w,1.13,.207,fascia);
    b.box(0,3.114,.144,w,.065,.69,light,S.lamp);
    fitting(b,0,3.06,.53,4.6);
    words(b,q.kiosks?.55:0,3.74,.44,q.kiosks?3.53:4.85,.472,name,ink,1);
    if(q.kiosks)for(const k of both)b.arc(-1.833+k*.21,3.41,.478,.189,.055,.054,ink,10,.613);
    for(const k of both){
      b.box(k*w/2,1.75,0,.392,3.51,1.76,white);
      terminal(b,1.95*k,1.09,.254);
      b.box(k*1.62,.825,-2.841,2.17,1.65,1.12,metal);
      b.box(k*1.62,1.33,-2.258,1.93,.36,.065,black);
      b.in(k*(w/2+.32),0,-1.77,k*.18,()=>b.box(0,1.75,0,.14,3.52,3.66,plaster));
    }
    if(isCafe){cafe(b,q);return}
    b.box(0,.503,0,w,1.04,1.04,color);
    b.box(0,1.046,0,w+.08,.086,1.159,white);
    b.box(0,.147,.535,w,.21,.043,black);
    for(let i=-4;i<=4;i++)b.panel(i*.552,.62,.528,.027,.78,tint(color,1.34));
    if(!q.kiosks){
      b.box(0,1.265,.03,2.92,.351,.69,0x6d7f80);
      for(let i=-3;i<=3;i++)b.box(i*.407,1.306,.388,.369,.177,.054,packs[i+3]);
    }
    for(let j=-1;j<=1;j++){
      const x=j*1.729;
      b.box(x,2.47,-1.12,1.698,.976,.113,black);
      b.panel(x,2.47,-1.056,1.632,.91,0xf6e8cd,j%2?S.bakery:S.cafe);
      b.panel(x,2.153,-1.04,1.626,.232,color);
      words(b,x,2.159,-1.027,1.489,.117,['Menu','Especial','Bebidas'][j+1],white);
    }
  });
}
function table(b,x,z,guest,i){
  b.in(x,0,z,0,()=>{
    const c=i%3===2?0x50443e:0x342e2c;
    // Soft contact shadows in the same stone as the dining floor.
    const u=x-court[0],v=z-court[1];
    for(let j=0;j<12;j++){
      const at=t=>[1.13*Math.sin(t*TAU/12),.03,1.18*Math.cos(t*TAU/12)];
      const p=at(j),q=at(j+1);
      b.tri([0,.03,0],p,q,[0x736657,0xbcb2a2,0xbcb2a2],S.marble,
        [u/3,v/3,(u+p[0])/3,(v+p[2])/3,(u+q[0])/3,(v+q[2])/3]);
    }
    b.box(0,.76,0,.926,.043,.831,c);
    b.cyl(0,.38,0,.048,.048,.73,metal,10);
    b.cyl(0,.053,0,.273,.302,.048,metal,16);
    for(const angle of i%3===1?[0]:[0,half])b.in(0,0,0,angle,()=>{
      for(const k of both){
        const color=i%5?white:0xd9d8d1;
        b.box(0,.45,k*.677,.476,.066,.459,color);
        b.beam([0,.466,k*.866],[0,.927,k*.954],.47,.049,color);
        for(const s of both){
          b.box(s*.23,.644,k*.702,.042,.045,.399,color);
          b.box(s*.23,.55,k*.535,.042,.182,.042,color);
          for(const l of both)b.beam([s*.214,.03,k*.677+l*.193],[s*.17,.431,k*.677+l*.145],.03,.03,metal);
        }
        if(!angle&&k===guest)continue;
        const [x,y,z]=b.xyz(0,0,k*.687);
        (b.benches??=[]).push({x,y,z,c:-k*b.cs,s:-k*b.sn,chair:true});
      }
    });
    if(guest){
      b.box(0,.805,0,.417,.027,.286,red);
      b.cyl(.104,.936,0,.065,.051,.23,white,7);
      b.cyl(-.079,.865,0,.078,.09,.078,0xe7a447,8);
    }
  });
}
function potShadow(b,r){
  for(let i=0;i<16;i++){
    const edge=j=>[r*Math.sin(j*TAU/16),.026,r*Math.cos(j*TAU/16)];
    const p=edge(i),q=edge(i+1);
    b.tri([0,.026,0],p,q,[0x534135,stone,stone],S.marble,[0,0,p[0]/3,p[2]/3,q[0]/3,q[2]/3]);
  }
}
function palm(b){
  potShadow(b,.89);
  b.cyl(0,.42,0,.56,.4,.8,metal,20);
  b.cyl(0,.82,0,.574,.566,.057,0xd4d3d1,20);
  b.cyl(0,.85,0,.515,.515,.016,0x423129,20);
  for(let i=0;i<18;i++)b.cyl(0,.92+i*.123,0,.117,.156,.14,i%2?0x775135:0x62402b,8);
  for(let j=0;j<17;j++)b.in(0,3.05,0,j*2.4,()=>{
    const reach=1.46-j*.055,tip=-.72+j*.094;
    const at=t=>[0,tip*t+2.32*t*(1-t),reach*t];
    for(let i=0;i<8;i++){
      const t=i/8,[,y,z]=at(t);
      b.beam(at(t),at(t+.125),.021,.02,0x58572a);
      for(const k of both)b.tri(at(t),at(t+.125),[k*(.26-.16*t),y-.23,z+.25],
        [0x294425,0x436132,0x355429][(i+j)%3]);
    }
  });
}
function lounge(b,kind){
  if(kind==='tree'){
    potShadow(b,.81);
    b.ell(0,.23,0,.61,.215,.61,white,16,6);
    b.cyl(0,.44,0,.234,.234,.03,0x3c3025,12);
    b.beam([0,.41,0],[-.13,.91,0],.09,.1,0x634733);
    for(let i=0;i<13;i++){
      const x=.38*Math.cos(i*2.4),z=.38*Math.sin(i*2.4),y=1.18+(i%4)*.124;
      b.beam([-.13,.89,0],[x,y,z],.043,.044,0x634733);
      b.ell(x,y,z,.292,.235,.268,i%2?0x36552c:0x24442a,7,4);
    }
  }else if(kind==='readingLamp'){
    b.cyl(0,.048,0,.21,.22,.043,white);
    b.cyl(0,.74,0,.023,.023,1.42,white,8);
    b.cyl(0,1.43,0,.156,.244,.33,white,16,S.lamp);
    fitting(b,0,1.25,0,2.1);
  }else{
    for(const k of both){
      b.box(0,.276,k*.353,1.71,.39,.69,0xede3d2);
      b.ell(0,.446,k*.36,.91,.12,.438,white,16,5);
    }
    b.box(0,.64,0,1.75,.464,.214,0xeee6d6);
  }
}
function kiosk(b){
  b.box(0,.068,0,.68,.113,.39,metal);
  b.box(0,.446,0,.31,.89,.189,black);
  b.box(0,1.362,0,.644,1.233,.227,0x353639);
  b.panel(0,1.408,.117,.554,.959,0xf4eee2);
  b.panel(0,1.751,.12,.554,.272,0x254437);
  for(const k of both)b.arc(k*.061,1.677,.125,.061,.024,.021,0xffcb25,8,.159);
  for(const k of both)for(const j of [0,1,2]){
    const h=1.505-j*.185;
    b.panel(k*.132,h,.124,.234,.149,j%2?0xdeddc8:0xe9dfbd);
    b.panel(k*.132,h,.13,.147,.088,j===1?red:0xdb922c);
  }
  b.panel(0,.997,.125,.44,.096,0x539d54);
  b.box(.172,.877,.132,.157,.194,.071,black);
  b.panel(.172,.91,.174,.119,.078,0x8bc4ce,S.lamp);
}
function directory(b){
  b.box(0,.057,0,1.3,.111,.44,metal);
  b.box(0,1.15,0,1.27,2.23,.311,0xc0ce32);
  for(const a of [0,Math.PI])b.in(0,0,0,a,()=>{
    words(b,0,2.048,.177,1.12,.154,'Minho Center',white,1);
    b.panel(0,1.09,.164,1.156,1.47,0xe7efdc,S.lamp);
    b.panel(0,1.557,.17,1.011,.353,red);
    words(b,0,1.562,.19,.94,.13,'CONTINENTE',white,1);
    for(let i=0;i<10;i++){
      const x=-.461+i*.102;
      for(const y of [.93,1.184])b.panel(x,y,.173,.086,.146,packs[i]);
    }
    words(b,0,.704,.184,.993,.095,'Restauração',black,1);
    words(b,0,.526,.184,.994,.102,'P   ·   Parque',black,1);
  });
}
function services(b,f){
  if(f.kind==='atm'){
    b.box(0,1.126,0,1.31,2.25,.913,0x2a4669);
    b.panel(0,1.98,.463,1.25,.42,white);
    words(b,0,1.98,.467,1.16,.151,'MULTIBANCO',0x2a4669,1);
    b.panel(0,1.066,.465,1.1,1.291,metal);
    b.panel(0,1.35,.47,.676,.411,0x20486b,S.screen);
    b.box(0,.991,.494,.744,.056,.17,black);
    b.panel(0,.793,.477,.463,.089,black);
  }else if(f.kind==='basins'){
    b.box(0,.855,0,f.w,.141,.724,white);
    b.box(0,1.7,-.32,f.w,1.272,.062,black);
    b.panel(0,1.7,-.285,f.w-.14,1.16,0x88afba,S.glass);
    for(const x of [-2,-1,0,1,2]){
      b.ell(x,.92,.032,.321,.043,.249,0xa3bec3,10,3);
      b.box(x,1.006,-.184,.067,.219,.069,metal);
      b.box(x,1.122,-.102,.067,.058,.216,metal);
    }
  }else if(f.kind==='stalls'){
    b.box(0,1.179,0,2.47,2.06,4.19,black);
    for(const z of [-1.4,0,1.4]){
      b.box(1.233,1.167,z,.069,2.034,1.356,0xbb976a,S.woodDeck);
      b.box(1.3,1.061,z+.45,.094,.069,.154,metal);
    }
  }else if(f.kind==='screen'){
    b.box(0,f.h/2,0,f.w,f.h,f.d,plaster);
    for(const a of [0,Math.PI])b.in(0,0,0,a,()=>{
      b.box(0,2.779,.443,1.34,.83,.088,black);
      b.panel(0,2.779,.493,1.272,.749,0x95c6d6,S.screen);
      b.box(0,1.142,.433,.927,1.842,.087,0xc0ce32);
      b.panel(0,1.234,.485,.813,1.36,white,S.gallery);
    });
  }
}
function common(b,f){
  if(f.kind==='column'){
    const till=f.v===-50;
    b.box(0,f.h/2,0,f.w,f.h,f.d,till?red:white);
    b.box(0,.25,0,f.w+.031,.5,f.d+.03,till?stone:metal);
    if(till){
      b.box(0,1.92,0,f.w+.024,1.12,f.d+.024,0xf6c244);
      for(const y of [.57,.64,1.31,2.54])b.box(0,y,0,f.w+.03,.031,f.d+.03,white);
    }
  }else b.box(0,f.h/2,0,f.w,f.h,f.d,plaster);
}
export function gallery(b,w){
  floor(b,w);
  b.in(X,deckY,Z,A,()=>{
    pavement(b);ceilings(b);directions(b);
    hanging(b,-17.29,3.319,wc[1],-half,7.3,'WC   ·   Mulheres         WC   ·   Homens',0x414341);
    strip(b,wc[0],wc[1],15.78,8.7,0xb5b7ad,.026,S.slabs);
    b.box(wc[0],3.774,wc[1],15.8,.22,8.78,white);
    for(const k of both)strip(b,wc[0],wc[1]+k*2.15,12,.179,light,3.65,S.lamp);
    for(const q of units)shopfront(b,q);
    for(const q of counters)if(!q.checkouts)foodCounter(b,q);
    for(const [i,t] of tables.entries())table(b,...t,i);
    for(const f of fixtures){
      if(f.v< -51&&!f.style||f.kind==='counter'||f.kind==='fresh')continue;
      b.in(f.u,0,f.v,f.a,()=>{
        if(f.style)display(b,f);
        else if(f.kind==='palm')palm(b);
        else if(['tree','readingLamp','lounge'].includes(f.kind))lounge(b,f.kind);
        else if(f.kind==='kiosk')kiosk(b);
        else if(f.kind==='directory')directory(b);
        else if(f.kind==='column'||f.kind==='wall'||f.kind==='kitchen')common(b,f);
        else services(b,f);
      });
    }
  });
}

function checkout(b,u,i){
  b.in(u,0,-53.9,0,()=>{
    b.box(0,.519,0,1.41,.992,4.46,0x939699);
    b.box(0,.179,0,1.48,.28,4.49,black);
    b.box(0,1,0,1.56,.127,4.52,metal);
    strip(b,0,-.8,1.25,2.597,black,1.071);
    b.box(0,.852,2.24,1.386,.177,.052,red);
    b.box(-.55,1.88,.67,.092,2.56,.094,black);
    b.box(-.55,3.27,.67,.866,.773,.129,red);
    words(b,-.55,3.28,.742,.63,.4,''+(i+1),white,1);
    b.box(-.55,3.693,.67,.806,.051,.137,i%3?0x88fa95:0xff7c73,S.lamp);
    terminal(b,-.31,1.073,.821);
    b.box(.194,1.588,.29,.464,1.083,.272,black);
    b.panel(.194,1.82,.434,.397,.38,0x81bcc3,S.screen);
    b.cyl(-1.254,.543,0,.284,.272,.096,black,8);
    b.cyl(-1.254,.255,0,.059,.067,.485,metal,6);
  });
}
function trolleys(b){
  for(const k of both)for(let i=0;i<8;i++){
    const x=k*.356,z=1.5-i*.406;
    b.box(x,.632,z,.571,.407,.831,0x848887);
    for(let j=0;j<4;j++)b.panel(x,.476+j*.102,z+.42,.583,.028,0xd7d8d5);
    for(const s of both){
      b.box(x+s*.241,.228,z+.28,.068,.409,.084,black);
      b.beam([x+s*.252,.34,z+.23],[x+s*.272,.98,z+.464],.039,.044,metal);
    }
    b.box(x,.984,z+.464,.594,.057,.063,red);
  }
}
function gondola(b,f,rand){
  const {w,d,h}=f,fridge=f.kind==='cold';
  b.box(0,h/2,0,w,h,d,fridge?0x3d4d56:0x766e60);
  const rows=fridge?4:5;
  const count=Math.ceil(d/.87);
  for(const k of both){
    b.in(k*w/2,0,0,-k*half,()=>{
      for(let row=0;row<rows;row++){
        const y=.18+row*(h-.17)/rows;
        b.panel(0,y,.048,d,.066,white);
        for(let i=0;i<count;i++){
          const x=d*((i+.5)/count-.5);
          b.panel(x,y+(h-.14)/rows*.51,.027,d/count-.019,(h-.17)/rows*(.57+rand()*.28),packs[Math.floor(rand()*packs.length)]);
          if((i+row)%3===0)b.panel(x,y,.057,.206,.075,0xffd654);
        }
      }
      if(fridge){
        b.panel(0,h+.016,.02,d,.086,light,S.lamp);
        for(let i=-4;i<=4;i++)b.panel(i,h/2,.11,.047,h,metal);
      }
    });
    b.in(0,0,k*(d/2+.012),k===1?0:Math.PI,()=>{
      b.panel(0,h/2,0,w-.06,h-.13,white,S.shop);
      b.panel(0,h-.34,.012,w-.1,.396,red);
      words(b,0,h-.347,.026,1.34,.21,'POUPE',white);
    });
  }
}
function produce(b,rand){
  for(const k of both)for(const l of both)b.box(k*1.14,.322,l*1.36,.137,.644,.137,metal);
  b.box(0,.648,0,2.53,.338,2.93,wood,S.woodDeck);
  b.box(0,.816,0,2.64,.113,3.05,0x633f2c);
  const fruit=[0xe7b445,0xa2b540,0xd64431,0xec852a,0x6a9839];
  for(const k of both)for(const l of both){
    const x=.62*k,z=.707*l,c=fruit[Math.floor(rand()*fruit.length)];
    b.box(x,.917,z,1.174,.2,1.344,0x41482f);
    for(let j=0;j<12;j++)b.ell(x+(j%3-1)*.349,1.034+rand()*.052,z+((j/3|0)-1.5)*.303,.188,.161,.169,tint(c,.87+rand()*.21),5,3);
    b.in(x,1.142,z+l*.636,l>0?0:Math.PI,()=>{
      b.box(0,0,0,.453,.236,.028,white);
      b.panel(0,.084,.034,.452,.053,red);
      words(b,0,-.013,.036,.386,.092,rand()<.5?'1,49 €':'2,39 €',black,1);
    });
  }
}
export function hypermarket(b){
  b.in(X,deckY,Z,A,()=>{
    const rand=rng(41680182);
    strip(b,57,-85.5,180,67.5,0xe1e0d9,.024,S.slabs);
    strip(b,54.44,-127.25,174.88,16,0xe1e0d9,.024,S.slabs);
    b.box(57,7.78,-85,181,.25,68,0xb9b5ad);
    b.box(54,7.78,-127.5,176,.25,17,0xb9b5ad);
    for(let z=-55;z> -134;z-=6.4){
      b.box(57,6.92,z,180,.38,.35,0xaba8a1);
      for(let x=-30;x<147;x+=9){
        b.box(x,6.145,z,.038,1.54,.046,metal);
        b.box(x,5.419,z,8.9,.113,.191,metal);
        strip(b,x,z,8.77,.172,light,5.35,S.lamp);
      }
    }
    for(let x=-30;x<146;x+=9.5)b.box(x,7.3,-93,.22,.46,83,plaster);
    // Warm suspended timber rafts and black lighting tracks over fresh food.
    for(let j=0;j<3;j++){
      const z=-62.5-j*5.15;
      b.box(-7,5.08,z,45,.24,4.55,0xb09066,S.woodDeck,5);
      b.box(-7,4.909,z,45,.084,.102,black);
      for(let x=-28;x<15;x+=2.8){
        b.cyl(x,4.752,z,.084,.102,.248,black,7);
        strip(b,x,z,.121,.121,light,4.619,S.lamp);
      }
    }
    for(const x of [0,57.5]){
      hanging(b,x,3.744,-52.7,0,13.63,'CONTINENTE',red,white,.862);
      hanging(b,x,3.7,-56,Math.PI,6.53,'↑  Caixas  ·  Saída',red,white,.406);
    }
    for(const [i,u] of checkouts.entries())checkout(b,u,i);
    for(const [i,text] of ['Frutas e legumes','Mercearia','Bebidas','Higiene','Casa','Animais'].entries()){
      const u=-14+i*20;
      hanging(b,u,3.816,-60,0,7.84,text,i===0?0x547b3a:red,white,.46);
    }
    for(const f of fixtures){
      if(f.v>=-51||f.kind==='checkout'||f.style&&f.kind!=='fresh')continue;
      b.in(f.u,0,f.v,f.a,()=>{
        if(f.kind==='trolleys')trolleys(b);
        else if(f.kind==='produce')produce(b,rand);
        else if(f.kind==='gondola'||f.kind==='cold')gondola(b,f,rand);
        else if(f.kind==='fresh'){
          const name=f.style.name;
          b.box(0,.6,0,f.w,1.2,f.d,metal);
          b.box(0,.79,1,f.w,.58,.122,0x7d9191);
          for(let i=-7;i<=7;i++)b.panel(2*i,.8,1.07,1.86,.493,white,name==='Padaria'?S.bakery:S.cafe);
          b.box(0,3.72,-2.4,f.w,2,.56,wood,S.woodDeck);
          words(b,0,3.74,-2.099,13,.83,name,white,2);
        }else common(b,f);
      });
    }
  });
}
