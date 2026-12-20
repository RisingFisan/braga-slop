import {TAU,choose,rng,inside,rect} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words,brand} from '../render/lettering.js';
import {horizontal,roofServices,letters,building,streetLight} from '../scenery/modernkit.js';
import {planter,bollard} from '../scenery/props.js';
import {X,Z,A,xy,base,rise,mall,ikea,crown,tower,cx,cz,ellipse,edges,outline,apron,fixtures,terraceDoors} from '../world/sites/nova.js';
import {gallery,shops,pane,table,palm} from './novaInterior.js';

const steel=0x424957,black=0x242c38,silver=0xb3bfc4,blue=0x175099,light=0xffebbd;
const puzzle=[0xc0ad9c,0x829e8c,0xaab777,0x726885,0xcac1b2,0xa198b7,0xa3aec1,0x737d87,0xdec991,0x6a5967,0xa7beb8,0x503f55];
const both=[-1,1],top=21.6,deck=2*rise;

function logo(b,x,y,z,s,stack=false){
  const c=0x197fd8;
  b.in(x,y,z,0,()=>{
    const u=stack?0:-5.5*s,v=stack?3.9*s:0;
    for(const k of [-1,0,1]){
      const h=k?2.45:3.34,r=u+k*1.35*s;
      b.box(r,v+(h/2-2)*s,.1,.79*s,h*s,.27,c);
      for(const offset of k?[-1.42,0]:[0]){
        const dir=k||-1;
        b.beam([r,v+(h-2+offset)*s,.1],[r+dir*.86*s,v+(h-1.42+offset)*s,.1],.76*s,.27,c);
      }
    }
    for(const [i,t] of ['NOVA','ARCADA'].entries())
      words(b,stack?0:1.75*s,(.97-2.04*i)*s,.16,8.35*s,i?1.55*s:2*s,t,c,1,.1);
  });
}
function pylon(b,w){
  const r=outline(w,tower);
  horizontal(b,[r],36,steel);
  edges(r,(u,v,d,a,i)=>b.in(u,0,v,a,()=>{
    b.box(0,14,0,d,44,.09,0x47546a,S.glass,5);
    for(let j=0;j<4;j++)b.box(d*(j/4-.5),14,.14,.088,44,.11,silver);
    for(let h=-7;h<34;h+=3){
      b.box(0,h,.18,d+.08,.11,.14,silver);
      b.beam([-d/2,h,.17],[d/2,h+3,.17],.083,.095,silver);
    }
    if(i===0||i===4)b.box(0,18,0,.24,44,.24,silver);
  }));
  for(const a of [0,Math.PI])b.in(167,0,4,a,()=>{
    b.box(0,28.2,4.76,11.67,10.4,.44,0x435972);
    logo(b,0,27,5,1.26,true);
    b.box(0,21,5,12,4,.34,0x124485);
    letters(b,0,21,5.19,10.4,2.9,52,0xffd12c);
    b.box(0,14.9,5,10,7.8,.33,0xba102a);
    for(let j=0;j<28;j++){
      const p=t=>[3*Math.cos(t*TAU/28),14.9+3*Math.sin(t*TAU/28),5.24];
      b.beam(p(j),p(j+1),.43,.17,0xffffff);
    }
    words(b,0,14.9,5.24,4,3.8,'C',0xffffff,1);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
      b.box((j-1)*3,9.5-i*2.7,5,2.86,2.55,.25,[0xe7dcd3,0x954239,0x28426a][(j+i*2)%3]);
  });
}
function podium(b,w,id,rand){
  const wing=id===ikea;
  edges(outline(w,id),(u,v,d,a,i)=>{
    if(wing?i===27:i===0)return;
    const mosaic=wing?i>=19||i<=5:i<=4||i>=44;
    const tall=!wing&&i>=9&&i<=19;
    const h=tall?19.9:deck;
    b.in(u,0,v,a,()=>{
      if(!wing&&i===5){
        b.box(0,(h+4)/2,0,d,h-4,.32,black);
        for(const k of both){
          b.box(k*3,2,0,.17,4,.28,silver);
          pane(b,k*2.59,1.92,.1,.78,3.84);
        }
        b.box(0,4,.25,d,.16,.63,light,S.lamp);
        return;
      }
      const c=mosaic?0x505565:wing?blue:steel;
      b.box(0,(h-10)/2,0,d+.1,h+10,.32,c);
      b.box(0,h-.12,.15,d+.12,.28,.39,silver);
      if(mosaic){
        const n=Math.ceil(d/1.49);
        for(let j=0;j<n;j++){
          let y=wing?1.2:-1;
          while(y<h-.3){
            const size=Math.min(h-.25-y,2.3+rand()*5.17);
            b.panel(d*((j+.5)/n-.5),y+size/2,.19,d/n-.032,size-.032,choose(rand,puzzle));
            y+=size;
          }
        }
        b.panel(0,-1.47,.182,d,5.33,black,S.glass);
        b.box(0,1.3,.24,d,.25,.55,black);
      }else{
        const n=Math.ceil(d/1.08);
        for(let j=0;j<n;j++)b.panel(d*((j+.5)/n-.5),h/2-2,.17,d/n-.032,h+3.65,tint(c,.93+rand()*.094));
        for(let y=1;y<h;y+=4)b.box(0,y,.19,d,.052,.082,black);
      }
    });
  });
}
function entrance(b){
  // Broad shallow flights and a level threshold under the curved canopy.
  for(let i=0;i<18;i++){
    const v=8-(i+.5)*22/18;
    const step=-2.7*(1-(i/17)**2*(3-2*i/17));
    b.box(7,step-.23,v,20,.46,22/18+.018,0xd3cfc5);
    b.box(7,step-.03,v+.605,20,.065,.044,0xf5ebd9);
    for(const u of [-2.7,16.7])b.box(u,step-.24,v,.39,1.35,1.28,silver);
  }
  b.box(7,-.14,-18,14,.28,8,0xd1cdc3);
  for(const u of [1.9,12.1]){
    const rail=t=>[u,1-2.7*(1-t*t*(3-2*t)),8-22*t];
    for(let i=0;i<11;i++){
      const p=rail(i/11);
      b.beam(p,rail((i+1)/11),.087,.085,silver);
      b.box(u,p[1]-.57,p[2],.062,1.14,.067,silver);
    }
  }
  for(let i=0;i<20;i++){
    const p=t=>[7+19*Math.cos(t*Math.PI/20),6.17,-14+14*Math.sin(t*Math.PI/20)];
    const L=p(i),R=p(i+1);
    b.tri([7,6.17,-23],L,R,0x9e865d);
    b.beam(L,R,.46,.54,0xc7a260);
    b.beam([L[0],5.94,L[2]],[R[0],5.94,R[2]],.063,.16,light,S.lamp);
    if(!(i%2))b.beam([7,6,-23],[L[0],6,L[2]],.15,.22,steel);
  }
  for(const u of [-3,17])b.cyl(u,1.28,-3,.18,.24,9.6,silver,10);
}
function roof(b,w){
  const r=outline(w,crown),well=ellipse(cx,cz,12.9,12.9);
  const cutouts=[r,well];
  edges(r,(u,v,d,a,i)=>b.in(u,0,v,a,()=>{
    b.box(0,top-.69,0,d+.3,1.42,.51,0xc7c8c8);
    b.box(0,top,.16,d+.29,.13,.32,0xfafafa);
    b.box(0,top-1.49,0,d+.22,.21,.56,black);
    if(terraceDoors.includes(i)){
      b.box(0,17.07,0,d,.16,.29,silver);
      pane(b,0,18.55,0,d,2.88);
      for(const k of both){
        b.box(k*(d/2-.06),16.6,0,.12,6.8,.22,steel);
        b.box(k*(d/2-.14),15.07,.2,.08,3.8,.12,silver);
      }
    }else if(i>=36||i<5||i>21&&i<32){
      const n=Math.ceil(d/2.5);
      pane(b,0,16.61,0,d,6.94);
      for(let j=0;j<n;j++){
        const x=d*(j/n-.5);
        b.box(x,16.61,0,.089,6.94,.11,steel);
        b.beam([x,13.2,.19],[x+d/n/2,20,.22],.093,.125,silver);
        b.beam([x+d/n,13.2,.19],[x+d/n/2,20,.22],.093,.125,silver);
      }
      for(const y of [14.1,16.2,18.3])b.box(0,y,0,d,.066,.12,steel);
    }else b.box(0,16.65,0,d+.19,7,.38,steel);
  }));
  // White border and service paths between banks of photovoltaic modules.
  const vents=[[-28,-36,10,4],[-31,-73,10,4],[-78,-46,5,13],[-145,-23,6,10]];
  for(let u=-151;u<28;u+=6.3)for(let v=-98;v<14;v+=5.2){
    if(Math.hypot(u-cx,v-cz)<21||Math.abs(v+51)<2||vents.some(([x,z,a,d])=>Math.abs(x-u)<a+3&&Math.abs(z-v)<d+3))continue;
    if(!both.every(k=>both.every(j=>inside(u+6*k,v+6*j,[r]))))continue;
    cutouts.push(rect(u,v,5.98,4.91,0));
    b.face([u-2.99,top,v-2.455],[u-2.99,top,v+2.455],[u+2.99,top,v+2.455],[u+2.99,top,v-2.455],
      0xc3cfe8,S.solar,[0,0,0,2,3,2,3,0]);
  }
  horizontal(b,cutouts,top,0xfaf9f4);
  for(const [u,v,a,d] of vents){
    b.ell(u,top+.22,v,a,1.6,d,0x89a6b0,20,6);
    for(let i=-4;i<=4;i++){
      const s=Math.sqrt(1-(i/5)**2);
      b.beam([u+i*a/5,top+.36,v-s*d],[u+i*a/5,top+1.85*s,v],.16,.16,silver);
      b.beam([u+i*a/5,top+1.85*s,v],[u+i*a/5,top+.36,v+s*d],.16,.16,silver);
    }
  }
  edges(well,(u,v,d,a)=>b.in(u,0,v,a,()=>{
    pane(b,0,23.1,0,d,6.2);
    b.box(0,23.1,0,.087,6.2,.16,silver);
    for(const y of [20.4,22,23.5,25,26])b.box(0,y,0,d+.05,.09,.16,silver);
  }));
  b.cyl(cx,26.36,cz,13.74,13.44,.63,0x646e81,48);
}
function terrace(b,w){
  const {rim,deck:floor}=w.nova;
  b.in(0,deck,0,0,()=>{
    horizontal(b,[floor],.012,0xc0ad98,S.woodDeck,4);
    edges(rim,(u,v,d,a,i)=>{
      if(i===rim.length/2-1)return;
      b.in(u,0,v,a,()=>{
        b.box(0,-.32,0,d+.1,.72,.24,steel);
        b.box(0,1.31,0,d+.08,.075,.09,silver);
        pane(b,0,.69,0,d,1.24);
        const n=Math.ceil(d/1.82);
        for(let j=0;j<n;j++){
          const x=d*(j/n-.5);
          b.box(x,.66,0,.073,1.31,.09,silver);
          for(const k of both){
            b.box(x+d/n*.5+k*.19,.39,0,.102,.64,.046,0xf2eee3);
            b.beam([x+d/n*.5+k*.19,.7,0],[x+d/n*.5+k*.34,.87,0],.1,.049,0xf2eee3);
          }
        }
      });
    });
    for(const f of fixtures[2]){
      if(f.kind==='outside')b.in(f.u,0,f.v,f.a,()=>table(b));
      if(f.kind==='pot')b.in(f.u,0,f.v,f.a,()=>palm(b));
    }
  });
}
function exterior(b,w){
  const rand=rng(73172);
  for(const id of [827832126,827832129])building(b,w,id,base,10.8,0xced3d3,{roof:id===827832126?0x599a79:0x858d94});
  b.in(X,base,Z,A,()=>{
    podium(b,w,mall,rand);
    podium(b,w,ikea,rand);
    entrance(b);
    terrace(b,w);
    roof(b,w);
    horizontal(b,[apron],-3.98,0xe1d6c6,S.slabs,6);
    edges(apron,(u,v,d,a,i)=>{
      if(i===apron.length/2-1)return;
      b.in(u,0,v,a+Math.PI,()=>{
        b.box(0,-8.51,0,d+.1,9,.38,0xe8e8e4);
        b.box(0,-3.96,0,d+.1,.33,.41,0xf3efe4);
        if(i%2===0)b.box(0,-8.32,.21,2.5,2,.084,steel);
      });
    });
    b.in(202,-5.56,-44,-Math.PI/2,()=>brand(b,'continente',0,0,.26,17.35,2.1,0xc41b32));
    pylon(b,w);
    horizontal(b,[outline(w,ikea)],deck,0x969da1,S.stone,6);
    horizontal(b,[outline(w,mall).slice(18,42).concat([-96,-4,-66,-9,-38,-14,-21,-9])],19.88,0x8a939e);
    for(const [u,v,n] of [[74,-89,8],[125,-102,6],[150,-64,5],[67,-42,7],[-59,1,7]])roofServices(b,u,u<0?19.9:deck,v,0,n);
    for(let j=0;j<3;j++)b.box(114,deck+.48+j*.08,-89+j*2,91,.58,1.47,silver);
    for(const [u,v,d] of [[123,-57,29],[78,-32,19]]){
      b.box(u,deck+.35,v,11,.74,d,steel);
      b.box(u,deck+.77,v,10.7,.12,d-.32,0x567d98,S.glass);
      for(let j=1;j<d;j+=2)b.box(u,deck+.86,v+j-d/2,10.8,.06,.085,silver);
    }
    b.in(-68,10.9,23.55,-.13,()=>logo(b,0,0,0,1.65));
    b.in(-32,0,12.9,-.409,()=>{
      brand(b,'continente',0,13,.83,23,2.79,0xd92536);
      for(let j=-4;j<=4;j++)b.box(j*2.49,9.6,.65,2.31,2.24,.34,[0xefe9dc,0xc32934,0x30374b,0xf4f3ea][(j+4)%4]);
    });
    b.in(-160,9.1,-24,1.55,()=>brand(b,'continente',0,0,4.3,19,2.4,0xd92536));
    // Individual letters follow the rounded end of the blue anchor.
    for(const [i,t] of [...'IKEA'].entries()){
      const r=outline(w,ikea),j=(17-i)*2;
      const x=r[j],z=r[j+1],dx=r[j+2]-x,dz=r[j+3]-z;
      b.in(x+dx/2,7,z+dz/2,Math.atan2(dz,dx)+Math.PI,()=>words(b,0,0,.31,9.5,7,t,0xffd22a,1));
    }
  });
  for(const u of [-6.9,6.9])for(const v of [10.1,12.27,14.44]){
    const [x,z]=xy(u,v);
    bollard(b,x,w.height(x,z),z);
  }
  for(const u of [-45,12,56,107,146])for(const v of [25.56,44.59,64.237]){
    const [x,z]=xy(u,v);
    if(!w.blocked(x,z,.64)&&!w.nearestRoad(x,z,{maxKind:5,limit:2.9}))streetLight(b,x,w.height(x,z),z,A,7.29);
  }
  for(const u of [-22.68,25.6,51,77,115,146]){
    const [x,z]=xy(u,u>30?16.1:12.423);
    if(!w.blocked(x,z,.81))planter(b,x,w.height(x,z),z,817+u,1.024);
  }
}
export function registerNova(w,site,remove){
  if(!w.nova)return;
  remove(mall,ikea,crown,tower,827832126,827832129,1330426024);
  site(-423,-3194,548,exterior);
  site(...xy(0,-52),306,gallery,true);
  for(let l=0;l<3;l++)site(...xy(l===2?-59:0,-54),284,b=>shops(b,l),true);
}
