// Exterior sections observed in KartaView 3646537 (41–61), 3649225
// (286–342) and 3649313 (107–233). Doors below these walls are assigned
// independently so a covered passage never acquires an extra solid shop.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {sash,plate,balcony,slate,black,silver,ivory,white,stone,both} from './santacruzkit.js';

const cream=0xece3d0,milk=0xe9e9df,mortar=0xbcb2a0,orange=0xc76148;
const sign=(b,u,y,z,width,height,base,name,col=ivory,font=0)=>{
  plate(b,u,y,z,width,height,name,base,col,font);
};

// The block at Rua dos Lusíadas is divided vertically into shallow pairs
// of projecting rooms separated by narrow, recessed balcony stacks. The
// stack continues above the canopy of each ground-floor shop.
export function northRow(b,t){
  const {h,c,detail,edge,width:W}=t;
  if(edge!==c.edge||W<10||detail>1)return;
  const low=c.ground,top=h.height-.164,H=top-low,step=H/(h.floors-1);
  const x=W*.254,bay=Math.min(W*.182,2.788);
  // Keep the natural change of grade at the party wall. A continuous
  // overhead course makes each pair of bays read together on the hill.
  b.box(0,low+.058,.335,W-.025,.213,.728,0xd1c9b8);
  b.box(0,top-.041,.301,W+.04,.185,.739,cream);
  b.panel(0,low+H*.5,.014,W-.107,H-.065,c.wall,S.stucco,W/4.64,H/4.64);
  for(const s of both){
    b.box(s*(x+bay*.5+.095),low+H*.5,.202,.176,H,.427,0xe4dac7);
    b.box(s*(x-bay*.5-.083),low+H*.5,.202,.161,H,.427,0xe9e2d2);
    b.panel(s*x,low+H*.5,.029,bay,H-.092,0xb6ab99);
    for(let i=0;i<h.floors-1;i++){
      const g=low+step*i,seed=c.seed+11*i+s+3;
      sash(b,s*x,g+1.173,bay-.395,Math.min(step*.73,2.205),seed,detail,ivory,.046);
      b.box(s*x,g+.041,.588,bay+.029,.168,1.263,c.wall);
      b.box(s*x,g+.272,1.176,bay+.041,.427,.129,milk);
      b.box(s*x,g+1.011,1.167,bay+.034,.062,.07,slate);
      b.panel(s*x,g+.559,1.176,bay,.107,0xc0b29d);
      if(!detail){
        for(let j=0;j<=10;j++)b.panel(s*x+(j/10-.5)*(bay-.058),g+.728,1.203,.031,.553,slate);
        for(const k of both){
          b.box(s*x+k*(bay/2-.039),g+.308,.792,.094,.468,.803,milk);
          b.box(s*x+k*(bay/2-.039),g+1.017,.781,.057,.061,.814,slate);
        }
      }
      for(const [u,w] of [[.087,.133],[.419,.121]]){
        const X=W*u*s,window=Math.min(w*W,1.851);
        if(!i)b.box(X,low+H*.5,.136,window+.514,H,.288,c.wall,S.stucco);
        sash(b,X,g+step*.537,window,step*.518,seed+Math.round(u*10),detail,white,.289);
        if(!detail)b.box(X,g+step*.279,.338,window+.195,.097,.192,milk);
      }
    }
  }
  if(h.id===481697415){
    // Blue health centre surround and yellow security grille, frame 187.
    const u=W*.313;
    b.box(u,low-.242,.316,3.951,.484,.125,0x184477);
    sign(b,u,low-.238,.425,3.634,.423,ivory,'CAMPE',0x604465,1);
    if(!detail)for(let k=-4;k<=4;k++)b.panel(u+k*.385,2.306,.235,.047,1.918,0xc8a337);
  }
  if(h.id===481697448)plate(b,3.592,3.098,.214,.313,.212,'88',slate,white,1,true);
  return true;
}

// The projecting shop slab at Peões appears continuous at walking height.
// Behind it, the tall apartment wings are separated by very low roofs.
export function arcade(b,t){
  const {h,c,edge,width:W,base,detail}=t;
  if(detail>1||W<1.547)return;
  const elevation=c.ground;
  const west=h.id===468956748||h.id===468956745;
  const depth=west?.912:1.034;
  const face=west?0xf2f1e7:0xd9d3c4;
  b.box(0,elevation+.012,depth*.5,W+.082,.253,depth+.045,0x837f76);
  b.box(0,elevation+.124,depth,W+.073,.459,.164,face,S.sidewalk,1.54);
  b.box(0,elevation+.325,depth*.984,W+.097,.111,.226,0xaba69c);
  if(!detail){
    const n=Math.max(1,Math.floor(W/3.232));
    for(let i=0;i<n;i++)b.box(((i+.5)/n-.5)*W,elevation-.133,.631,.741,.062,.19,0xf5c384,S.lamp);
  }
  // Narrow doors already have their own interactive module. Keep the
  // secondary name plates above it, including units with the same address.
  const fascia=(x,width,c,name,ink=white)=>{
    sign(b,x,elevation+.097,depth+.12,width,.368,c,name,ink,1);
  };
  if(h.id===468956754&&edge===4){
    fascia(W*.311,2.43,0x5e6944,'Aloé Mística');
    fascia(W*.062,2.384,0x186c92,'CHIP7');
  }
  if(h.id===468956757&&edge===6)fascia(.86,3.285,black,'ESSENCE DRINKS');
  if(h.id===468956779&&edge===4)fascia(1.121,2.879,0x356077,'2nd Life Mobile');
  if(h.id===468956782&&edge===12)fascia(.278,2.196,0x262525,'ROCK STAR');
  if(west&&h.id===468956748&&edge===4){
    b.box(0,elevation+.416,.336,W,.239,.717,orange);
    for(const s of both)b.box(s*(W*.5-.187),elevation*.5,.365,.316,elevation,.76,white,S.sidewalk);
  }
  if(h.parts||edge===8)return;
  // Tiled posts and lintels at the street end of each structural bay.
  for(const s of both){
    const X=s*(W*.5-.124);
    b.box(X,(base+elevation)*.5,.201,.226,elevation-base,.423,milk,S.sidewalk,1.338);
    b.box(X,elevation-.172,.584,.233,.251,.938,face);
    if(!detail)b.box(X,base+.199,.226,.255,.489,.483,stone,S.granite);
  }
}


// A continuous upper gallery fronts the ground-floor restaurants. Keep
// its lettering on this side and leave entrances at Praceta do Vilar.
export function olympus(b,t){
  const {h,c,detail,edge,width:W}=t;
  if(edge!==4||detail>1)return;
  const g=c.ground,Y=h.height;
  b.panel(0,(g+Y)*.5,.018,W,Y-g,0xb4aea4,S.stone,W/5.4,1.3);
  b.box(0,g+.063,.143,W+.222,.282,.374,0xbdb7aa,S.granite);
  b.box(0,Y-.208,.126,W+.168,.431,.353,0xaaa79f,S.stone);
  const widths=[.157,.13,.175,.184,.174,.18];
  let u=-W/2;
  for(let i=0;i<widths.length;i++){
    const L=widths[i]*W,U=u+L*.5;
    const top=Y-.482,bottom=g+.285,H=top-bottom;
    b.box(u,(g+Y)*.5,.128,.296,Y-g-.207,.255,mortar);
    b.panel(U,bottom+H*.5,.047,L-.158,H,silver);
    const n=Math.max(2,Math.round(L/1.696));
    for(let k=0;k<n;k++){
      const x=u+(k+.5)*L/n;
      b.panel(x,bottom+H*.5,.069,L/n-.078,H-.095,0x49616d,S.glass);
      if(!detail){
        b.panel(x,bottom+H*.71,.081,L/n,.043,white);
        if(k%2===1)b.panel(x,bottom+.29,.083,L/n-.059,.446,0xc0cac4);
      }
    }
    const names=['',"Gota d’Água",'STEPHANE','KROCK BAR','O PRAXA',''];
    if(names[i]){
      const col=[0,0xf2eee3,slate,0x2d2728,0x293737][i];
      sign(b,U,bottom+.364,.136,L-.32,.482,col,names[i],i===1?0x276360:ivory,2);
    }
    u+=L;
  }
  sign(b,8.094,g-.114,.307,2.868,.481,0x358797,'Bela Vista',white,2);
  return true;
}

export function triangle(b,t){
  const {h,c,edge,width:W,detail}=t;
  if(edge<12||edge>28||W<2.113||detail>1)return;
  const base=c.ground,top=h.height;
  const n=Math.max(1,Math.round(W/3.176)),w=W/n,step=(top-base)/(h.floors-1);
  const curved=edge===12||edge===14||edge===16;
  b.box(0,base-.057,.42,W+.08,.222,.88,0xbeb9ac,S.granite);
  b.box(0,base+.181,.564,W+.118,.485,.662,milk,S.stone);
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*w;
    if(i===0&&W>3.1)b.cyl(x-w*.5+.197,base*.5,.321,.159,.178,base+.093,0xaaa597,9);
    for(let j=0;j<h.floors-1;j++){
      const y=base+step*j,upper=j>0;
      const col=curved?0xb75c47:upper?0xe5e6e5:0xead8b2;
      b.panel(x,y+step*.5,.024,w,step,col,curved?S.brick:S.sidewalk,w/2.5,step/2.5);
      const width=w*.768;
      sash(b,x,y+.527*step,width,step*.625,c.seed+7*j+3*i,detail,white,.042);
      if(!upper){
        b.box(x,y+.828,.242,width,.762,.058,0xbecbc8);
        for(const s of both)b.panel(x+s*width*.5,y+.838,.278,.047,.789,slate);
      }
    }
  }
  for(let j=1;j<h.floors-1;j++){
    const y=base+j*step;
    b.box(0,y+.151,.288,W+.163,1.143,.72,curved?0xb3614c:0xe9ebea);
    b.box(0,y+.736,.619,W+.248,.071,.129,0xadb4b5);
  }
  return true;
}

// The northern tyre workshop retains the yellow and black-and-white entry
// motif. A set of small enamel panels wraps both sides of the actual door.
export function tyrePosts(b,t){
  if(t.h.id!==484633353||t.edge!==0||t.detail>1)return;
  const store=t.w.stores?.query(t.x,t.z,9).find(s=>s.h===t.h&&s.s.edge===t.edge);
  if(!store)return;
  const {s}=store;
  const x=(s.tx-t.x)*Math.cos(t.a)+(s.tz-t.z)*Math.sin(t.a);
  const ground=t.w.floor(s.tx-Math.sin(s.a)*.387,s.tz+Math.cos(s.a)*.387,null)-t.h.ground;
  for(const k of both){
    const u=x+k*(s.width*.5-.129);
    b.box(u,ground+1.49,.258,.284,3.051,.183,0xe6a429);
    b.box(u,ground+.314,.309,.374,.636,.223,0xe4a122);
    for(let i=0;i<12;i++){
      const color=i%2?white:black;
      b.panel(u-.071,ground+.786+i*.139,.358,.142,.139,color);
      b.panel(u+.071,ground+.786+i*.139,.358,.142,.139,i%2?black:white);
    }
    if(!t.detail)for(let i=-2;i<=2;i++)b.panel(u+.054*i,ground+.283,.432,.032,.347,black);
  }
}

// The rendered bounds of shop blade signs and canopies are cut away only
// along the small camera-to-walker corridor. Their walls remain opaque.
export function awningName(b,u,y,text,c,ink){
  b.in(u,y,.549,Math.PI*.5,()=>{
    b.box(0,0,0,.948,.72,.103,c);
    for(const dir of [0,Math.PI])b.in(0,0,0,dir,()=>{
      words(b,0,0,.064,.827,.117,text,ink,1);
    });
  });
}

