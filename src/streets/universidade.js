import {S} from '../render/surfaces.js';
import {installBlock} from '../scenery/blocks.js';
import {tree} from '../scenery/props.js';
import {clump,sprays} from '../scenery/foliage.js';
import {regular,words} from '../render/lettering.js';
import {rng,hash,frame,mix} from '../core/math.js';
import {divider,parallelLines} from '../scenery/roadpaint.js';
import {universityAngle,universityPoint,universityWalls,barrosInlets,barrosTrees,
  bendAngle,bendPoint,towerBases,towerAngle,towerRadius,sportsTowers,sportsArms,
  liftGate,gateAngle,humpSign,cabinet,blankBoard} from '../world/sites/universidade.js';

// Follow the gradient along both the masonry courses and their coping.
function wallCourse(b,w,length,depth,base,top,col,tex,repeat){
  const end=length/2,v=depth/2;
  const edge=u=>{
    const [x,y,z]=b.xyz(u,0,0),dy=w.floor(x,z,null)-y;
    return [[u,dy+base,-v],[u,dy+base,v],[u,dy+top,v],[u,dy+top,-v]];
  };
  const a=edge(-end),c=edge(end),r=length/repeat,h=(top-base)/repeat;
  const uv=[0,0,r,0,r,h,0,h];
  b.face(a[1],c[1],c[2],a[2],col,tex,uv);
  b.face(c[0],a[0],a[3],c[3],col,tex,uv);
  b.face(a[2],c[2],c[3],a[3],col,tex);
  b.face(a[0],a[1],a[2],a[3],col,tex);
  b.face(c[1],c[0],c[3],c[2],col,tex);
}

function gardenFence(b,w,length,depth,height,gate){
  const paint=gate?0xc1beb1:0xd9d5c9,n=Math.round(length/.149);
  wallCourse(b,w,length,depth,-.23,.99,paint,S.stucco,1.8);
  if(!gate)wallCourse(b,w,length,depth+.07,-.19,.39,0x928e81,S.stone,1.34);
  wallCourse(b,w,length,.037,height-.18,height-.145,paint,S.plain,1);
  for(let i=0;i<n;i++){
    const u=((i+.5)/n-.5)*length,[x,y,z]=b.xyz(u,0,0),dy=w.floor(x,z,null)-y;
    b.box(u,dy+1.48,0,.026,1.02,.026,paint);
    for(const h of [1.01,1.968])b.cyl(u,dy+h+.06,0,.043,.004,.12,paint,4);
  }
  b.box(-length/2,.67,0,.117,1.63,.32,0xbcb9af,S.stucco);
  if(gate)b.box(.28,.88,-.08,.22,.038,.06,0x605e52);
}

function vines(b,length,h,seed){
  const r=rng(seed),first=b.tex.length;
  for(let i=0;i<5;i++){
    const u=length*((i+.5)/5-.5),y=h+.26+r()*.65,k=seed+i;
    const green=[0x4f662f,0x486430,0x63793c,0x354c25][k%4];
    clump(b,u,y,.53,.88,.66+r()*.83,.84,green,k);
    sprays(b,u,y,.5,.94,.83,.94,green,k,13);
    if(r()<.59){
      const drop=.23+r()*.8;
      clump(b,u,h+.12-drop*.56,-.207,.36,drop,.23,green,k+17);
      sprays(b,u,h+.12-drop*.56,-.207,.36,drop,.22,green,k+4);
    }
    if(r()<.22)for(let j=0;j<7;j++)
      b.ell(u+r()*.42,y+r()*.32,-.33,.061,.043,.047,0xbc3c76,4,3);
  }
  b.cutaway(first);
}

function boundaries(b,w){
  for(const [x,z] of barrosTrees)b.in(x,w.floor(x,z,null),z,0,()=>tree(b,Math.round(-z)));
  // Underground recycling containers. Only their silver inlets are visible.
  for(const [x,z] of barrosInlets){
    b.in(x,w.floor(x,z,null),z,.054,()=>{
      b.box(0,.035,0,.94,.13,1.14,0x737676,S.granite);
      b.cyl(0,.19,0,.31,.43,.23,0xa0a5a6,12);
      b.cyl(0,.66,0,.31,.31,.75,0xb6b9b9,12);
      b.cyl(0,1.065,0,.36,.35,.08,0xd5d4cd,12);
      b.box(.302,.83,0,.02,.15,.29,0x48494a);
    });
  }
  walls(b,w,false);
}

function walls(b,w,bend){
  for(const {x,z,length,depth,height,kind,angle} of universityWalls){
    if((z< -1416.4)!==bend)continue;
    b.in(x,w.floor(x,z,null),z,angle,()=>{
      if(kind==='picket'||kind==='wicket'){
        gardenFence(b,w,length,depth,height,kind==='wicket');
        return;
      }
      if(kind==='rough'||kind==='ivy'){
        wallCourse(b,w,length,depth,-.27,height,kind==='ivy'?0x928d7c:0xb8b4a7,S.stone,2.38);
        if(kind==='ivy')vines(b,length,height,hash(Math.round(x*10),Math.round(z*10)));
        return;
      }
      if(kind==='ochre'||kind==='iron'){
        const col=kind==='ochre'?0xb8873f:0x393c40;
        wallCourse(b,w,length,depth,-.05,height,col,S.plain,1);
        for(const u of [-.5,0,.5])b.box(u*length,height/2,0,.068,height+.06,.14,0xb6b5ad);
        wallCourse(b,w,length,.141,height-.06,height,0x676863,S.plain,1);
        return;
      }
      const stone=kind==='stone';
      wallCourse(b,w,length,depth,-.22,height-.063,stone?0xaaa19b:0xd9d3c6,stone?S.stone:S.stucco,1.55);
      wallCourse(b,w,length,depth+.046,height-.063,height,stone?0xafa79d:0xb4aca0,S.granite,2);
      if(!stone)b.box(-length/2,height/2,0,.175,height+.08,.261,0xe5e2d9);
    });
  }
}

// Two lattice anchor towers, nodes 1235091562 and 1235091647. Each shoe
// meets the bank individually while the horizontal ties share one level.
function anchorTower(b,w,[x,z],[southX,southZ]){
  const at=frame(x,z,towerAngle),base=w.height(x,z),steel=0x868281;
  const [dx,dz]=frame(0,0,-towerAngle)(southX-x,southZ-z);
  const dy=w.height(southX,southZ)-base;
  b.in(x,base,z,towerAngle,()=>{
    for(const u of [-towerRadius,towerRadius])for(const v of [-towerRadius,towerRadius]){
      const dy=w.height(...at(u,v))-base;
      b.box(u,dy+.37,v,.69,1.15,.69,0xb1a997,S.stone);
      b.beam([u,dy+.84,v],[u,1.54,v],.16,.16,steel);
    }
    for(let i=0;i<10;i++){
      const y=1.54+i*3.1,r=towerRadius-.19*i,t=r-.19,c=i<7?steel:i===8?0xe4e1d7:0xbd4541;
      for(let j=0;j<4;j++)b.in(0,y,0,j*Math.PI/2,()=>{
        b.beam([-r,0,r],[-t,3.1,t],.132,.132,c);
        b.beam([-r,0,r],[r,0,r],.081,.081,c);
        for(const s of [-1,1])b.beam([s*r,0,r],[-s*t,3.1,t],.061,.061,c);
      });
    }
    for(const [index,[h,span]] of [[24,5.9],[28,6.6],[32.5,4.2]].entries()){
      const [y,len]=sportsArms[index];
      b.box(0,h,0,2*span,.19,.3,0xbb413b);
      for(const s of [-1,1]){
        b.beam([s*span,h,0],[s*.86,h-1.6,0],.115,.115,0xe3dfd8);
        const u=s*(span-.32);
        b.cyl(u,h-.54,0,.11,.11,.95,0x535f5b,6);
        // The lines turn towards the north-west here (372275020/28).
        for(const target of [[dx+s*(len/2-.4),dy+y-.9,dz],[u-90,h-6,-160]]){
          let last=[u,h-1,0];
          for(let i=1;i<=12;i++){
            const t=i/12;
            const end=[mix(u,target[0],t),mix(h-1,target[1],t)-19*t*(1-t),target[2]*t];
            b.beam(last,end,.037,.037,0x45484b);
            last=end;
          }
        }
      }
    }
  });
}

function bendFixtures(b,w){
  walls(b,w,true);
  const place=([x,z],a,draw)=>b.in(x,w.floor(x,z,null),z,a,draw);
  place(blankBoard,.08,()=>{
    for(const u of [-1.25,1.25])b.box(u,1.48,0,.091,3.14,.091,0x62584d);
    b.box(0,2.18,0,3.4,1.94,.085,0xd7d3c7);
  });
  place(liftGate,gateAngle,()=>{
    b.box(2.07,.55,0,.36,1.11,.38,0xc65332);
    b.box(0,.95,0,4.44,.14,.088,0xf2eee3);
    for(let i=-2;i<=2;i++)b.box(i*.807,.95,0,.35,.148,.096,0xc74437);
  });
  place(cabinet,bendAngle,()=>{
    b.box(0,.443,0,.93,.91,.34,0x918e85);
    for(const s of [-1,1])b.box(s*.221,.47,.174,.425,.81,.039,0xd0cec6);
  });
  // Only the southbound face carries the uneven-road warning and blue 30.
  place(humpSign,bendAngle-Math.PI/2,()=>{
    b.cyl(0,1.27,0,.037,.037,2.55,0x878884,8);
    b.box(0,1.91,.056,.55,.69,.048,0x818486);
    b.panel(0,1.91,.084,.54,.68,0x193966);
    words(b,0,1.91,.09,.43,.315,'30',0xf3f1e9,regular);
    b.poly([[-.37,2.275],[.37,2.275],[0,2.91]],.053,.026,0x828580);
    b.tri([-.37,2.275,.069],[.37,2.275,.069],[0,2.91,.069],0xb63128);
    b.tri([-.287,2.323,.074],[.287,2.323,.074],[0,2.815,.074],0xf6f3eb);
    b.poly([[-.2,2.353],[.2,2.353],[.15,2.437],[.1,2.455],[.049,2.44],
      [0,2.397],[-.049,2.44],[-.1,2.455],[-.15,2.437]],.08,0,0x2d3031);
  });
  for(const d of [14,21,30,36]){
    const [x,z]=bendPoint(d,5.72);
    b.in(x,w.height(x,z),z,bendAngle,()=>{
      clump(b,0,2.13,0,2.1,1.83,1.48,0x47612e,d,8,5);
      sprays(b,0,2.13,0,2.12,1.96,1.53,0x58783c,d,24);
    });
  }
}

export function setupUniversidade(w,site){
  const road=w.roads[15686];
  if(road?.name!=='Rua da Universidade')return;
  const south={...road,p:road.p.slice(0,4)};
  const parallel={p:[2639.04,-1402.8,2639.36,-1415]};
  road.crossingSide=-1;
  const parking={p:[...universityPoint(4.8,0),...universityPoint(78.5,0)]};
  const campus={p:[...universityPoint(0,0),...universityPoint(72,0)]};
  road.laneMarkings=tile=>{
    divider(tile,south);
    parallelLines(tile,parallel,[[2.99,.105,1.1,1.6,0xcac6b9]]);
    parallelLines(tile,parking,[[2.91,.115,.89,1.51,0xe4dfd1]]);
    parallelLines(tile,campus,[[-3.09,.12,3,0,0xe4b642]]);
  };
  site(2628,-1321,155,boundaries);
  site(2640,-1440,148,bendFixtures);
  site(2624,-1437,378,(b,w)=>{
    for(const [i,p] of towerBases.entries())anchorTower(b,w,p,sportsTowers[i]);
  });
  const edge={p:[...bendPoint(4.6,0),...bendPoint(33.1,0)]};
  const entrance={p:[...bendPoint(33.1,0),...bendPoint(42.86,0)]};
  w.roads[15687].laneMarkings=tile=>{
    parallelLines(tile,edge,[[2.91,.104,3,0,0xdad7ca]]);
    parallelLines(tile,entrance,[[2.91,.104,.81,1.32,0xdad7ca]]);
  };
  installBlock(w,220410947,{floors:2,base:2.86,rise:2.78,parapet:.13,
    wall:0xeee9dd,trim:0xddd8cb,sash:0xe9e5d8,tex:S.stucco,roof:0xa26145,
    angle:Math.atan2(-14.4,2.1),pitch:1.75,entry:{7:1},faces:{7:'wwww',0:'-ww',6:'ww-'}});

  // Three residential pairs, south to north. Face 3 overlooks the setts.
  const base={floors:2,base:3.15,rise:3.05,parapet:.24,tex:S.stucco,angle:universityAngle,
    trim:0xdedbd2,sash:0x494848,entry:{3:1},rail:'iron',roof:0x8c5142};
  installBlock(w,365700631,{...base,wall:0xe6e1d4,rail:'solid',balcony:0xd2cfc0,
    roof:0x96948f,faces:{3:'bwwb',0:'-n-',2:'-n-'}});
  installBlock(w,365700623,{...base,wall:0xeee9df,pitch:2.26,balcony:0x625e56,
    faces:{3:'bwwb',0:'-n-',2:'-n-'}});
  installBlock(w,365700638,{...base,wall:0xe7d2be,pitch:2.35,balcony:0xae6555,
    faces:{3:'wffw',0:'-n-',2:'-n-'}});
}
