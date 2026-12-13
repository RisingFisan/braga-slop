import {S} from '../render/surfaces.js';
import {horizontal,frontage,slidingDoors,curtain,building,roofServices} from '../scenery/modernkit.js';
import {frame,clamp,mix,dist2,hash,inside} from '../core/math.js';
import {words} from '../render/lettering.js';
import {tariffs} from '../game/refuel.js';

const dark=0x202c34,ink=0x111f2a,white=0xf5f2e7,red=0xc93330,yellow=0xffce32,grey=0x919a9f;
const stripes={
  Galp:[0xf05222,0xff9635,white],BP:[0x159152,0xb6d82a,white],Moeve:[0x0f3959,0x24d2ca,white],
  Shell:[white,0xffc521,red],Repsol:[0xef5d20,0xffae26,white],Cepsa:[0xd51b29,0xf5e3d2,white],
  Freitas:[0x09417b,0xeba936,white],PRIO:[0x115e9d,0xe33862,white],Bxpress:[0x1e2846,0xf3eb55,white],
  Plenergy:[white,0x56b6dd,0x28417e],Intermarché:[0xc82e30,ink,white],'E.Leclerc':[0x1767ad,0xf58022,white],
  'Alves Bandeira':[0x204578,0xef5027,white],'OZ Energia':[0x273753,0x5ca7a9,white],FLUA:[0x075954,0x9fe0c6,white],
  Gestroil:[0x183f64,0x94b542,white],Recheio:[0x063d82,0xda2825,white]
};
function pump(b,top,s,i,colors){
  const [col,accent,text]=colors,price=tariffs(s);
  b.box(0,.026,0,1.139,.203,2.079,0xafa99f,S.stone);
  b.box(0,.133,0,1.17,.064,2.094,white);
  b.box(0,top*.5,-.659,.327,top+.049,.416,grey);
  for(const k of [-1,1]){
    b.box(.173*k,top*.5,-.659,.027,top,.29,white);
    b.box(.492*k,.128,0,.052,.11,2.143,accent);
    for(const z of [-.922,.94]){
      b.cyl(.388*k,.468,z,.054,.062,.77,col,8);
      b.cyl(.388*k,.695,z,.058,.06,.147,white,8);
    }
  }
  b.box(0,.603,.089,.605,.941,1.168,col);
  b.box(0,1.047,.091,.68,.113,1.206,dark);
  b.box(0,1.561,.095,.592,.929,1.198,white);
  b.box(0,2.091,.074,.729,.203,1.324,col);
  b.box(0,2.183,.074,.752,.048,1.355,accent);
  b.box(0,2.202,.074,.763,.019,1.373,grey);
  b.box(0,2.812,-.648,.682,.657,.432,col);
  for(let k of [-1,1]){
    b.in(0,0,.093,-k*Math.PI/2,()=>{
      b.panel(0,1.656,.312,.679,.507,ink);
      b.panel(-.072,1.682,.323,.407,.295,0xb4ddcc,S.screen);
      b.panel(.227,1.675,.324,.083,.177,0xeecc69);
      b.panel(0,1.214,.323,.629,.094,0x455b67);
      words(b,0,2.094,.376,.973,.128,'BOMBA '+(i+1),text,1,1.24);
      words(b,0,.707,.309,.886,.205,i===0?'95   D   E':'95     D',text,1,1.18);
      for(const side of [-1,1]){
        const x=side*.473;
        const nozz=side<0?0x278547:ink;
        b.box(x,1.558,.322,.158,.51,.092,dark);
        b.beam([x,1.643,.385],[x,1.42,.489],.077,.071,nozz);
        b.box(x,1.689,.419,.068,.151,.117,nozz);
        b.beam([x,1.349,.413],[x,1.435,.476],.053,.052,0xadbabe);
        let last=[x,1.366,.457];
        for(let j=1;j<=9;j++){
          const a=Math.PI*j/9;
          const next=[x+side*.209*(1-Math.cos(a)),1.36-1.071*Math.sin(a)+.577*j/9,.451-.145*j/9];
          b.beam(last,next,.039,.037,ink);last=next;
        }
        b.beam(last,[x,1.949,.32],.042,.042,ink);
      }
    });
    b.in(0,0,-.648,k===1?0:Math.PI,()=>{
      words(b,0,2.802,.224,.36,.412,String(i+1),text,1);
    });
  }
  if(i===0){
    // Price totem on the island, leaving the full lane clear on each side.
    for(let k of [-1,1])b.in(0,0,-.879,-k*Math.PI*.5,()=>{
      b.box(0,3.567,.17,1.344,.862,.224,ink);
      b.box(0,3.98,.181,1.376,.06,.238,accent);
      for(const [j,label] of ['95','D','E'].entries()){
        const y=3.815-j*.252;
        words(b,-.421,y,.288,.282,.156,label,[0x81edaf,white,0x81ccf6][j],1);
        words(b,.208,y,.29,.646,.173,price[['Petrol','Diesel','Electric'][j]].toFixed(2),0xffcf65,1);
      }
    });
  }
}
function station(b,w,s){
  const colors=stripes[s.name]||[0x264f68,0x68b4ae,white], [main,stripe,letters]=colors;
  const rings=[s.canopyRing],at=frame(s.canopyX,s.canopyZ,s.canopyA);
  const coords=s.pumps.map(([u,v])=>at(u,v));
  const top=Math.max(...coords.map(([x,z])=>w.floor(x,z,null)))+4.998;
  const brand=s.name.startsWith('Posto de')?'Felicíssimo Campos':s.name;
  horizontal(b,rings,top,0xe1e0d9,S.stone);
  horizontal(b,rings,top+.961,0xc0c5c6,S.stone);
  const numbered=[];
  frontage(b,rings,top,(L,i,X,Z,A)=>{
    b.box(0,.478,0,L+.068,.964,.128,main);
    b.box(0,.184,.073,L+.129,.163,.061,stripe);
    b.box(0,.053,.077,L+.141,.086,.091,s.name==='Shell'?red:white);
    if(L<4.96||numbered.some(a=>Math.cos(A-a)>.347))return;
    numbered.push(A);
    const x=L>11?L*.5-3.82:0;
    words(b,x,.601,.073,Math.min(L-.55,6.17),.469,brand,letters,1,1.239);
  });
  const a=s.canopyA;
  for(const [i,[x,z]] of coords.entries()){
    const y=w.floor(x,z,null);
    b.in(x,y,z,a,()=>{
      pump(b,top-y,s,i,colors);
      for(let k of [-1,1]){
        const u=k*1.35;
        b.box(u,top-y-.048,0,.682,.135,1.021,0xb0bcc0);
        b.box(u,top-y-.122,0,.544,.041,.872,0xfff3c7,S.lamp);
      }
    });
  }
  // Alternate ribs and maintenance pipes under each irregular roof.
  for(let u=-s.canopyW*.5+.67;u<s.canopyW*.5;u+=1.271){
    let last=null;
    for(let v=-s.canopyD*.5;v<=s.canopyD*.5+.001;v+=.672){
      const p=at(u,v);
      if(!inside(...p,rings)){last=null;continue}
      const q=[p[0],top-.027,p[1]];
      if(last)b.beam(last,q,.059,.073,0xb1b5b4);
      last=q;
    }
  }
}
const gyms=[
  [/vivagym/i,0x142764,0xfcd231],[/holmes/i,0x2a3148,0xe5bd8a],[/solinca/i,0x1e3146,0xee5939],
  [/treino|dynamic|tónico/i,0x202731,0xe93840],[/fit|factory/i,0x292d30,0xffce22],
  [/pilates|yoga/i,0x23575d,0xc0e4dd],[/spot|definições/i,0x18242e,0x58c6c6]
];
function gymFront(b,w,s){
  const f=w.floor(s.tx-Math.sin(s.a)*.498,s.tz+Math.cos(s.a)*.498,null);
  const [,col,accent]=gyms.find(([r])=>r.test(s.name))||['',0x1b2a38,0xc7dd54];
  const W=s.width;
  b.in(s.tx,f,s.tz,s.a,()=>{
    b.box(0,1.324,.114,W,2.988,.23,col);
    const door=Math.min(2.124,W-.104);
    const side=(W-door)*.5;
    for(let k of [-1,1]){
      const x=k*(door*.5+side*.5);
      if(side<.165)continue;
      curtain(b,x,.122,.263,side-.054,2.477,Math.max(1,Math.ceil(side/1.26)),1,col,0x324855);
      b.box(x,.65,.319,side-.093,.054,.058,accent);
      if(side>.93){
        b.panel(x,1.642,.322,side-.143,.444,col);
        words(b,x,1.652,.337,side-.331,.214,k===1?'TREINO':'FITNESS',white,1,2.52);
      }
      if(side>2.42){
        for(let i=0;i<5;i++){
          const u=x+(i-2)*side/5.33;
          b.beam([u-.193,.173,.319],[u+.041,.604,.319],.071,.043,accent);
        }
      }
    }
    slidingDoors(b,0,.084,.269,door,2.49,0x9ca6a6);
    b.box(0,2.881,.291,W+.035,.647,.32,col);
    b.box(0,2.598,.441,W+.052,.066,.079,accent);
    b.box(0,3.238,.336,W+.07,.096,.568,0x8a959a);
    const name=s.name.split(' |')[0].replace(' · Antero de Quental','').replace('Pilates com Máquinas','Pilates');
    words(b,0,2.925,.471,Math.max(.809,W-.45),.328,name,white,1,1.137);
    if(W>4.32){
      const x=W*.5-.225;
      b.box(x,2.758,.739,.136,.624,.817,col);
      for(let k of [-1,1])b.in(x,2.76,.746,-Math.PI*k*.5,()=>{
        b.box(0,0,.072,.296,.056,.031,accent);
        for(let j of [-1,1]){
          b.box(.159*j,0,.072,.067,.256,.039,accent);
          b.box(.238*j,0,.072,.063,.17,.039,accent);
        }
      });
    }
  });
}
export function registerServices(w,site){
  for(const s of w.services){
    if(s.hub)continue;
    if(s.kind==='fuel'){
      site(s.canopyX,s.canopyZ,257,(b,w)=>station(b,w,s));
      continue;
    }
    if(s.kind!=='gym')continue;
    if(s.id==='w383799312')continue; // Upper and step-free doors on Imaculada.
    const h=w.allBuildings[s.bIndex];
    if(h)(h.fronts??=new Set()).add(s.edge);
    site(s.tx,s.tz,132,(b,w)=>gymFront(b,w,s));
  }
}
