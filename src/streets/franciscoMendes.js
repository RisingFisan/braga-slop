// Rua Francisco Mendes, Rua Doutor Egídio Guimarães, Rua Luís Manuel da Silva,
// Rua Engenheiro Villalobos, Praceta Sebastião Alba, Rua Ambrósio dos Santos,
// Polo de Negócios de Braga (Av. Dom João II) and neighbouring blocks.
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {building,curtain,roofServices,sapling} from '../scenery/modernkit.js';
import {installBlock,apartment,shopBay,snow,ivory,concrete,quartz,anthracite,aluminium,dark} from '../scenery/blocks.js';
import {orangeTree,bench,planter,bollard} from '../scenery/props.js';
import {PAVEMENT,PRECINCT} from '../world/paving.js';
import {clamp} from '../core/math.js';

const both=[-1,1];

// Distinctive horizontal-banded ochre & charcoal facade for 179321421 (between
// Rua Dr. Egídio Guimarães and Rua Francisco Mendes), including the curved
// charcoal bay stack on its northern face and the taller northern step.
export function mendesBarDecorate(b,w,h,d,L,i){
  if(d>2)return;
  const N=h.floors-1,base=h.block.base,rise=h.block.rise;
  // North face (17.4m, facing Rua Luís Manuel da Silva): dark charcoal central bay stack.
  if(i===1&&L>12){
    const W=4.35,H=N*rise;
    b.box(0,base+H*.5,.36,W,H,.72,0xc5b57e,S.ceramic,2.4);
    for(let j=0;j<N;j++){
      const y=base+j*rise;
      b.box(0,y+rise*.36,.68,W+.22,rise*.48,.22,0x272d33);
      if(d<2)b.panel(0,y+rise*.72,.74,W-.42,rise*.36,0x344a58,S.glass);
    }
  }
  // West & East long faces: subtle top coping strip in warm ochre.
  if((i===0||i===2)&&d<2){
    b.box(0,h.height-.08,.09,L+.06,.22,.22,0xb4a470);
  }
}

export function mendesBarCrown(b,w,h,d){
  // The northern 46m of 179321421 steps up by one extra floor above the
  // southern modules, matching the street silhouette on both Egídio Guimarães
  // and Francisco Mendes.
  const top=h.ground+h.height,H=2.95,W=17.25,D=46.0;
  b.in(1948.22,top,732.58,-.1208,()=>{
    b.box(0,H*.5,0,W,H,D,0xc5b57e,S.ceramic,2.5);
    b.box(0,H+.09,0,W+.18,.2,D+.18,0x8a877f);
    if(d<=2){
      for(const s of both){
        b.in(s*(W*.5+.02),0,0,s>0?Math.PI*.5:-Math.PI*.5,()=>{
          b.panel(0,H*.56,.03,D-1.6,H*.52,0x31363c);
          const n=11,span=(D-2.2)/n;
          for(let k=0;k<n;k++){
            const u=(k+.5-n*.5)*span;
            if(k===0||k===5||k===10){
              b.box(u,H*.28,.42,span*.9,H*.48,.82,0x2d3339);
              if(d===0)b.box(u,H*.58,.81,span*.92,.05,.05,0xd8d2be);
            }else{
              b.panel(u,H*.56,.05,span*.74,H*.44,k%3?0xe2e4e1:0x324d5c,k%3?S.blind:S.glass);
            }
          }
        });
      }
      // North end charcoal bay continuation on the stepped floor.
      b.in(0,0,-D*.5-.02,Math.PI,()=>{
        b.box(0,H*.36,.42,4.55,H*.48,.66,0x272d33);
        if(d<2)b.panel(0,H*.72,.76,3.9,H*.34,0x344a58,S.glass);
      });
    }
  });
}

// Golden-yellow stepped fascia accent on the corner wing of 178539765
// (Rua Ambrósio dos Santos / Rua Dr. Egídio Guimarães, above Padaria Dume).
function ambrosioCorner(b,w,h,d,L,i){
  if(d>1)return;
  if((i===4||i===8||i===9)&&L>10){
    const y=h.block.base+.12;
    b.box(0,y,.18,L+.1,.52,.36,0xd9a830);
  }
}

// Polo de Negócios de Braga (155131342) along Avenida Dom João II:
// 4-storey matte charcoal-black modern office & retail complex with tall
// vertical blue-grey curtain-wall strips and a continuous first-floor canopy.
function poloNegocios(b,w,h,level,low,compact){
  const o=h.block,g=h.ground,top=g+h.height;
  const d=level===0&&compact?1:level;
  const charcoal=0x2a2f35,deepMetal=0x20252a,glassBlue=0x334e64,mullion=0x1b2026;
  const base=o.base||4.5,upperH=h.height-base;
  building(b,w,h,g,h.height,charcoal,{trim:0x3a4048,roof:0x5c6066,tex:S.metal,
    face:(L,i,X,Z,A,inner,lo)=>{
      if(inner||L<2.2)return;
      const isEast=i===1||i===2;
      const isStreet=isEast||i===0||i===3||i===6||i===10;
      // Ground-floor dark concrete/glass retail podium.
      const groundH=base-lo;
      b.panel(0,(lo+base)*.5,.02,L+.02,groundH,deepMetal,S.concrete,L/3.5,groundH/3.5);
      if(d<=2&&isStreet&&L>6){
        const bays=Math.max(2,Math.floor(L/5.2)),span=L/bays;
        const winH=clamp(base-.85,2.2,3.4);
        for(let k=0;k<bays;k++){
          const u=(k+.5-bays*.5)*span;
          const [wx,,wz]=b.xyz(u,0,.3);
          const gy=w.floor(wx,wz,null)-g;
          const hWin=clamp(base-.55-gy,1.2,winH);
          if(hWin<1.1)continue;
          b.panel(u,gy+hWin*.5+.18,.09,span-.45,hWin,0x273f50,S.glass);
          if(d===0){
            b.panel(u,gy+hWin+.26,.11,span-.2,.12,0x3c434b);
          }
        }
      }
      // Projecting 1st-floor terrace canopy along the Avenida Dom João II frontages.
      if(isEast&&d<=2){
        const start=b.tex.length;
        const reach=d===0?2.15:1.9;
        b.box(0,base,.5*reach,L+.2,.38,reach,deepMetal);
        if(d<=1){
          b.panel(0,base+.68,reach-.05,L+.1,.95,0x2b4354,S.glass);
          b.box(0,base+1.16,reach-.04,L+.14,.07,.08,0x4c545e);
        }
        b.cutaway(start);
      }
      // Upper 3 storeys: vertical curtain-wall bays separated by matte charcoal piers.
      if(d<=2&&L>7){
        const pattern=isEast?7.6:9.4;
        const n=Math.max(1,Math.floor((L-2.4)/pattern));
        const span=(L-2.0)/n;
        for(let k=0;k<n;k++){
          const u=(k+.5-n*.5)*span;
          const cw=clamp(span*.44,2.2,3.8);
          const cy=base+upperH*.5-.15,ch=upperH-.75;
          if(d===0){
            curtain(b,u,base+.25,.09,cw,ch,Math.max(2,Math.round(cw/1.2)),3,mullion,glassBlue);
          }else{
            b.panel(u,cy,.06,cw,ch,glassBlue,S.glass);
            if(d===1){
              for(let r=1;r<3;r++)b.panel(u,base+.25+r*ch/3,.08,cw,.1,mullion);
            }
          }
        }
        // Subtle horizontal floor joints on the dark cladding.
        if(d===0){
          for(let r=1;r<3;r++)b.panel(0,base+r*o.rise,.04,L,.06,0x1c2026);
        }
      }
      // Recognisable signage on the Avenida Dom João II east fronts.
      if(d<=1&&i===2&&L>40){
        // Fujitsu red/white emblem on the southern glazed bay.
        b.box(14.5,base+upperH*.52,.14,6.4,2.1,.16,0xb6272b);
        words(b,14.5,base+upperH*.52,.24,5.6,.75,'FUJITSU',snow,1,1.15);
      }
      if(d<=1&&i===1&&L>60){
        b.box(-12.0,base+.68,.18,14.5,.88,.14,0x1d2228);
        words(b,-12.0,base+.68,.27,13.2,.44,'POLO DE NEGÓCIOS DE BRAGA',snow,1,1.25);
      }
    }
  });
  // Rooftop mechanical penthouses matching the 2025 orthophoto.
  if(d<2){
    b.in(2098.0,top,640.0,.093,()=>{
      b.box(0,1.2,0,12.5,2.4,19.0,0x454a50,S.metal,3);
      b.box(0,2.45,0,12.8,.18,19.3,0x64686d);
    });
    b.in(2096.0,top,738.0,-.165,()=>{
      b.box(0,1.35,0,18.0,2.7,16.0,0x454a50,S.metal,3);
      b.box(0,2.75,0,18.4,.18,16.4,0x64686d);
    });
    roofServices(b,2098,top,692,-.14,1);
  }
}

// Rooftop solar panels, carpark shade canopies and roadside totem for
// Lidl Lamaçães (146338870, Avenida Robert Smith 2).
function lidlExtras(b,w){
  const h=w.byId.get(146338870);
  if(h){
    const top=h.ground+h.height;
    // Neat rows of photovoltaic solar panels on the flat roof (2025 ortho).
    b.in(2083.5,top,816.5,-.12,()=>{
      for(let col=-2;col<=2;col++){
        for(let row=-4;row<=4;row++){
          b.box(col*4.3,0.18,row*5.8,3.6,.22,4.9,snow,S.solar,2.1);
        }
      }
    });
  }
  // Three rows of tensioned white-grey carpark shade canopies east of Lidl.
  const start=b.tex.length;
  for(const [cx,cz,len] of [[2113.5,814.5,48.0],[2123.5,813.2,48.0],[2133.5,812.0,44.0]]){
    const bays=Math.round(len/6.0),step=len/bays;
    const angle=-.11;
    b.in(cx,0,cz,angle,()=>{
      const cos=Math.cos(angle),sin=Math.sin(angle);
      for(let k=0;k<bays;k++){
        const u=(k+.5-bays*.5)*step;
        const wx=cx-u*sin,wz=cz+u*cos;
        if(w.blocked(wx,wz,.6))continue;
        const y=w.floor(wx,wz,null);
        // Slender steel support posts and slightly pitched white-grey shade roof.
        b.cyl(0,y+1.4,u,.075,.09,2.85,0x646b70,6);
        b.box(0,y+2.92,u,5.1,.12,step-.25,0xd8dcde);
        b.box(0,y+2.82,u,4.6,.14,.12,0x586066);
      }
    });
  }
  // Tall Lidl roadside pylon near Avenida Robert Smith (2072.5, 868.5).
  const px=2071.5,pz=868.0;
  if(!w.blocked(px,pz,.5)){
    const py=w.floor(px,pz,null);
    b.in(px,py,pz,-.1,()=>{
      b.cyl(0,4.2,0,.16,.22,8.4,0x49525a,8);
      b.box(0,8.9,0,2.35,2.35,.32,0x0050aa);
      for(const s of both)b.in(0,0,0,s>0?0:Math.PI,()=>{
        b.panel(0,8.9,.163,1.82,1.82,0xfff000);
        b.panel(0,8.9,.169,1.72,.08,0xe60a14);
        words(b,0,8.9,.176,1.65,.62,'LIDL',0x0050aa,1,1.1);
      });
    });
  }
  b.cutaway(start);
}

// Terracotta roof border on the western wing of 179321099 (visible in 2025 ortho).
export function irmaosSouthRoofCrown(b,w,h,d){
  if(d>2)return;
  const top=h.ground+h.height;
  b.in(1838.83,top,762.28,-.250,()=>{
    const W=16.5,D=47.0,t=2.5;
    for(const s of both)b.box(s*(W*.5-t*.5),.42,0,t,.84,D,0xa85f46,S.roof,2.6);
    for(const s of both)b.box(0,.42,s*(D*.5-t*.5),W-t*2,.84,t,0xa85f46,S.roof,2.6);
  });
}

// Municipal grey rounded-top ecoponto recycling cluster seen along Rua
// Francisco Mendes, Rua Dr. Egídio Guimarães and Rua Eng. Villalobos.
function ecoponto(b,w,x,z,a){
  const t=w.paving.typeAt(x,z);
  if(t!==PAVEMENT&&t!==PRECINCT||w.blocked(x,z,.95))return;
  const y=w.floor(x,z,null);
  b.in(x,y,z,a,()=>{
    const accents=[0x2e8555,0x2e6496,0xdfb034];
    for(let i=-1;i<=1;i++){
      const u=i*1.22,cl=accents[i+1];
      b.box(u,.06,0,1.16,.14,1.14,0x8b8e90,S.granite);
      b.box(u,.74,0,1.04,1.22,1.02,0x7d8387);
      b.cyl(u,1.35,0,.51,.51,1.02,0x868c90,10,0,0,Math.PI*.5);
      b.panel(u,.82,.53,.78,.48,0x252c31);
      b.panel(u,.82,.545,.66,.12,cl);
      b.panel(u,1.22,.53,.52,.14,0x1d2328);
      words(b,u,.68,.545,.64,.09,['VIDRO','PAPEL','PLÁSTICO'][i+1],snow,1,1.15);
    }
    // Black-and-yellow corner protector bollard.
    b.cyl(-1.95,.36,.52,.045,.045,.72,0x232629,6);
    b.cyl(-1.95,.55,.52,.048,.048,.16,0xe8c42c,6);
  });
}

function modernLamp(b,w,x,z,a){
  const t=w.paving.typeAt(x,z);
  if(t!==PAVEMENT&&t!==PRECINCT||w.blocked(x,z,.25))return;
  const y=w.floor(x,z,null);
  b.in(x,y,z,a,()=>{
    b.cyl(0,3.35,0,.065,.115,6.8,0x4f5a60,8);
    b.cyl(0,.3,0,.135,.175,.65,0x4e565c,8);
    b.beam([0,5.7,0],[0,6.85,.78],.082,.085,0x454e56);
    b.box(0,6.88,.76,.105,.12,1.52,0x3f474c);
    b.box(0,6.86,1.46,.33,.15,.82,0x3e464a);
    b.box(0,6.76,1.46,.22,.06,.64,0xffe6b8,S.lamp);
    (b.lights??=[]).push(b.xyz(0,6.76,1.46));
  });
}

function streetTree(b,w,x,z,seed){
  const t=w.paving.typeAt(x,z);
  if(t!==PAVEMENT&&t!==PRECINCT||w.blocked(x,z,.65))return;
  const y=w.floor(x,z,null);
  // Granite tree pit kerb around sidewalk street trees.
  b.box(x,y+.035,z,1.34,.09,1.34,0x8e8b82,S.granite);
  b.box(x,y+.045,z,1.08,.08,1.08,0x584b3c,S.earth);
  sapling(b,w,x,z,seed);
}

// Streetscape furniture for Rua Francisco Mendes, Rua Dr. Egídio Guimarães,
// Rua Luís Manuel da Silva, Rua Eng. Villalobos and Praceta Sebastião Alba.
function mendesStreetscape(b,w){
  const start=b.tex.length;
  // Pruned street trees along the sidewalks (matching Mapillary views).
  const trees=[
    // East sidewalk of South Rua Dr. Egídio Guimarães (along 179321421).
    [1935.2,718.0],[1936.9,733.0],[1938.6,748.0],[1940.3,763.0],
    [1942.0,778.0],[1943.7,793.0],[1945.4,808.0],[1947.0,822.0],
    // West sidewalk of South Rua Dr. Egídio Guimarães.
    [1922.2,732.0],[1924.2,750.0],[1926.2,768.0],[1928.2,786.0],[1930.2,804.0],
    // East & West sidewalks of North Rua Dr. Egídio Guimarães.
    [1930.2,676.0],[1928.6,656.0],[1927.0,636.0],[1925.4,616.0],[1923.8,596.0],
    [1910.4,660.0],[1908.8,642.0],[1907.2,618.0],[1905.6,595.0],
    // West sidewalk of South Rua Francisco Mendes (along 179321421).
    [1962.2,724.0],[1963.8,740.0],[1966.2,768.0],[1967.8,784.0],
    [1969.4,800.0],[1971.0,816.0],
    // East sidewalk of Rua Francisco Mendes (along 179321422 & 179321428).
    [1981.6,724.0],[1983.2,740.0],[1986.2,776.0],[1987.8,794.0],[1989.4,812.0],
    // North Rua Francisco Mendes (179321419 & 178539763).
    [1971.8,632.0],[1973.2,650.0],[1983.5,593.5],[1997.5,593.5],
    // Rua Engenheiro Villalobos (along 178313003 & 179321425).
    [1978.5,843.5],[1995.5,842.0],[2010.5,840.5],[2035.5,812.0],
    // Rua Luís Manuel da Silva.
    [1840.0,724.5],[1856.0,720.5],[1888.0,711.5],
  ];
  for(const [i,[x,z]] of trees.entries())streetTree(b,w,x,z,311+i);

  // Municipal ecoponto clusters at their real street corners.
  ecoponto(b,w,1961.5,712.0,1.46);
  ecoponto(b,w,1972.2,824.5,1.46);
  ecoponto(b,w,1928.5,684.0,-1.68);
  ecoponto(b,w,1935.5,708.5,-1.68);
  ecoponto(b,w,2014.5,826.5,3.04);

  // Modern street lamps along Rua Francisco Mendes, Rua Dr. Egídio Guimarães
  // and Rua Eng. Villalobos (paired with the outer sidewalk kerbs).
  const lamps=[
    [1962.8,718.0,1.46],[1965.2,748.0,1.46],[1968.2,782.0,1.46],[1971.2,812.0,1.46],
    [1982.0,732.0,-1.68],[1986.8,786.0,-1.68],[1989.4,818.0,-1.68],
    [1958.4,630.0,1.46],[1961.0,658.0,1.46],[1971.6,642.0,-1.68],
    [1936.5,728.0,-1.68],[1940.0,760.0,-1.68],[1943.6,794.0,-1.68],
    [1929.4,672.0,-1.68],[1926.8,640.0,-1.68],[1924.2,608.0,-1.68],
    [1910.4,650.0,1.46],[1907.8,616.0,1.46],
    [1982.0,842.5,3.04],[2006.0,840.0,3.04],
  ];
  for(const [x,z,a] of lamps)modernLamp(b,w,x,z,a);

  // Benches & planters near shopfront terraces and pedestrian corners.
  const benches=[
    [1939.2,742.0,-1.68],[1942.8,784.0,-1.68],
    [1966.8,772.0,1.46],[1987.2,790.0,-1.68],
    [1988.5,843.2,3.04],[2004.5,841.5,3.04],
    [1929.5,664.0,-1.68],[1971.8,658.0,-1.68],
  ];
  for(const [x,z,a] of benches){
    const t=w.paving.typeAt(x,z);
    if((t===PAVEMENT||t===PRECINCT)&&!w.blocked(x,z,.6))bench(b,x,w.floor(x,z,null),z,a);
  }
  const planters=[
    [1972.2,667.5],[1973.0,675.0],[1986.2,844.5],[2002.0,843.0],
    [1924.2,596.0],[1942.0,716.0],[1966.2,720.0],[1983.5,744.0],
    [1990.2,824.5],[1975.0,829.5],
  ];
  for(const [i,[x,z]] of planters.entries()){
    const t=w.paving.typeAt(x,z);
    if((t===PAVEMENT||t===PRECINCT)&&!w.blocked(x,z,.35))planter(b,x,w.floor(x,z,null),z,201+i,.78);
  }
  // Corner kerb bollards guarding zebra approaches on Rua Francisco Mendes & Egídio Guimarães.
  for(const [x0,z0,dx,dz,n] of [
    [1967.2,704.5,1.35,-.14,4],
    [1976.8,703.6,1.35,-.14,4],
    [1978.5,829.5,1.4,-.14,4],
    [1935.5,832.5,1.4,-.14,4],
    [1927.5,691.5,1.4,-.14,3],
  ]){
    for(let k=0;k<n;k++){
      const x=x0+k*dx,z=z0+k*dz;
      const t=w.paving.typeAt(x,z);
      if((t===PAVEMENT||t===PRECINCT)&&!w.blocked(x,z,.2))bollard(b,x,w.floor(x,z,null),z);
    }
  }
  b.cutaway(start);
}

export function setupFranciscoMendes(w,sites){
  const find=(x,z)=>w.allBuildings.find(h=>!h.id&&!h.special&&Math.abs(h.x-x)<.25&&Math.abs(h.z-z)<.25);

  // 1. Rua Dr. Egídio Guimarães — West terrace (north of Rua Luís Manuel da Silva).
  const egidioWest={wall:0xcbbda4,trim:0xdfd8c8,tex:S.ceramic,podium:0x8e8980,baseTex:S.stone,
    balcony:0xc0b49c,accent:0xb9aa90,rail:'solid',topBar:true,sash:snow,
    base:3.6,rise:2.96,roof:0x8d5b49,reach:.88};
  installBlock(w,find(1893.20,584.25),{...egidioWest,floors:7,wall:0xd0c4ae,roof:0x86837c,
    faces:{0:'bwwbww',1:'-',2:'wwbwwb',3:'bwwb'},shop:[0,3],entry:{0:2}});
  installBlock(w,find(1896.10,614.25),{...egidioWest,floors:7,
    faces:{1:'wwbwwbww',2:'-',3:'bwwbwwbwwbww',4:'-',5:'wwbww'},shop:[3],garage:[1],entry:{3:5}});
  installBlock(w,find(1901.25,644.40),{...egidioWest,floors:6,
    faces:{0:'wwbwwb',1:'-',2:'bwwbww',3:'-'},shop:[2],garage:[0],entry:{2:3}});
  installBlock(w,find(1906.70,673.95),{...egidioWest,floors:6,wall:0xc9bb9e,
    faces:{0:'wwbwwbwwb',1:'-',2:'bwwbwwbwwb',7:'bw',9:'wb',11:'bw',12:'ww'},
    shop:[2,7,9,11],garage:[0],entry:{2:4}});

  // 2. Rua Dr. Egídio Guimarães East / Rua Francisco Mendes West terrace
  // (north of Rua Luís Manuel da Silva).
  const egidioEastNorth={wall:0xd5d1c8,trim:0xe6e3dc,tex:S.ceramic,podium:0x97948e,baseTex:S.stone,
    balcony:0xc9c4b8,accent:0xbdb8ac,rail:'solid',topBar:true,sash:snow,
    base:3.6,rise:2.96,roof:0x9ea09d,reach:.86};
  installBlock(w,find(1944.45,589.70),{...egidioEastNorth,floors:7,
    faces:{0:'wwb',3:'bww',4:'wwbwwb',5:'bwwb',6:'-',7:'bwwbwwb'},shop:[4,7],entry:{5:1,7:2}});
  installBlock(w,find(1943.75,611.40),{...egidioEastNorth,floors:7,
    faces:{0:'bww',1:'-',3:'bww',4:'bww',5:'-',8:'bww',9:'ww'},shop:[0,8],entry:{4:1}});
  const egidioEastSouth={...egidioEastNorth,wall:0xd0c4ae,balcony:0xc3b7a0,roof:0x8c5c4a};
  installBlock(w,find(1944.90,633.90),{...egidioEastSouth,floors:6,
    faces:{0:'w',1:'-',2:'bw',3:'bwwbww',4:'-',5:'bwwbww'},shop:[5],entry:{3:2}});
  installBlock(w,find(1943.70,655.40),{...egidioEastSouth,floors:6,
    faces:{0:'bw',1:'-',2:'bwwbwwb',3:'-',4:'bwwbww',5:'w'},shop:[4],entry:{2:3}});
  installBlock(w,find(1943.80,677.50),{...egidioEastSouth,floors:6,
    faces:{0:'bww',1:'-',2:'bwwbwwb',3:'bww',5:'wwb',6:'bww'},shop:[0,3,5,6],entry:{2:3}});

  // 3. Rua Francisco Mendes — North & East apartment blocks.
  installBlock(w,178539763,{floors:6,base:3.5,rise:2.96,wall:0xd1c1a3,trim:0xe3dcd0,
    tex:S.ceramic,podium:0xb2aa9b,baseTex:S.stone,balcony:0x9fa39c,rail:'solid',topBar:true,
    sash:snow,roof:0x8e614e,reach:.86,
    faces:{0:'bwwbw',1:'wwbwwbwwbwwbwwbwwbwwb',3:'wwb',5:'bww',6:'bwwbwwbwwbwwbwwbwwbwwb'},
    shop:[1,6],entry:{1:[7,12],6:4},
    shops:{1:[[.18,6.2,'I2M  ·  CONTABILIDADE',0x3b4d42,snow,0x8ca68e,0]]}});

  installBlock(w,179321419,{floors:6,base:3.6,rise:2.96,wall:0xc9b08e,trim:0xdfd7ca,
    tex:S.ceramic,podium:0x8f8a80,baseTex:S.stone,balcony:0x989c94,accent:0xb89e7c,
    rail:'solid',topBar:true,sash:snow,roof:0x9a6049,reach:.88,
    faces:{0:'bwwbwwbwwbwwbwwbwwb',1:'ww',3:'bww',5:'wwbwwbww',6:'bwwbw',
      7:'wwbwwbw',10:'bw',12:'bwwbwwbwwbwwb',13:'bwwbw'},
    shop:[0,13],garage:[5,12],entry:{0:[4,24],12:6}});

  installBlock(w,179321422,{floors:5,base:3.65,rise:2.95,wall:0xc2a882,trim:0xd8d3c8,
    tex:S.ceramic,podium:0x7d7a73,baseTex:S.stone,balcony:0x939890,lintel:0x8d928c,
    accent:0xa69b86,rail:'solid',topBar:true,sash:snow,roof:0x8a5b48,bands:true,reach:.9,
    faces:{0:'bwwbwwbwwbwwbwwbwwbwwb',1:'bwwbwwbwwbwwb',2:'bwwb',3:'wwbwwbw',
      4:'brrrbrrrbrrrbrrrbr',5:'bwwbw'},
    shop:[1,2],garage:[0,4],entry:{1:5,4:8}});

  installBlock(w,179321428,{floors:5,base:3.45,rise:2.98,wall:0xc4b384,trim:0xdcd4c0,
    tex:S.ceramic,podium:0x999282,baseTex:S.stone,balcony:0x8d9288,rail:'solid',topBar:true,
    sash:snow,roof:0x8c5d49,reach:.88,
    faces:{0:'bwwb',1:'bwwbwwbwwbwwbwwbww',2:'bwwb',3:'bwwbwwbwwbwwbwwbww'},
    shop:[2,3],garage:[1],entry:{3:[5,18]}});

  // 4. Praceta Sebastião Alba, Rua Engenheiro Villalobos & Av. Robert Smith.
  installBlock(w,179321536,{floors:6,base:3.55,rise:2.96,wall:0xc29e78,trim:0xded6c8,
    tex:S.ceramic,podium:0x8e8980,baseTex:S.stone,balcony:0x9a9c94,rail:'solid',topBar:true,
    sash:snow,roof:0x8e5c48,reach:.88,
    faces:{0:'bwwb',1:'bwwbwwbwwbwwb',2:'bwwb',3:'bwwbwwbwwbwwb'},
    shop:[1],garage:[3],entry:{1:6,3:6}});

  installBlock(w,179321425,{floors:6,base:3.45,rise:2.98,wall:0xcab282,trim:0xdfd8c6,
    tex:S.ceramic,podium:0x908c82,baseTex:S.stone,balcony:0x959992,rail:'solid',topBar:true,
    sash:snow,roof:0x8c5d49,reach:.88,
    faces:{0:'bwwbww',1:'bwwbwwbw',2:'bwwbww',3:'bwwbwwbw'},
    garage:[0,3],entry:{2:3}});

  installBlock(w,178313003,{floors:6,base:3.75,rise:2.96,wall:0xc2a87e,trim:0xd9d2c2,
    tex:S.ceramic,podium:0xa29c90,baseTex:S.stone,balcony:0x8e9390,rail:'solid',topBar:true,
    sash:snow,roof:0x928c82,reach:.92,
    faces:{0:'bwwppwwbwwppwwb',1:'bwwbw',2:'bwwppwwbwwppwwb',3:'bwwbw'},
    shop:[0,2,3],entry:{0:[7,10]},
    attic:[1993.2,855.7,26.0,8.5,-.098,1.5],atticColor:0xc2a87e});

  installBlock(w,178313016,{floors:8,base:3.75,rise:2.98,wall:0xc9b086,trim:0xdfd8c8,
    tex:S.ceramic,podium:0x8f8a80,baseTex:S.stone,balcony:0x626768,rail:'solid',topBar:true,
    sash:snow,roof:0x969188,reach:.95,
    faces:{0:'bwwb',5:'bw',10:'bw',12:'bwwb',14:'bw',15:'bwwbw',16:'bw'},
    shop:[0,15],garage:[5],entry:{0:2},
    attic:[2046.0,860.8,12.0,13.5,-.115,2.2],atticColor:0xdad4c6});

  // 5. Polo de Negócios de Braga (Av. Dom João II) & Lidl site details.
  installBlock(w,155131342,{floors:4,base:4.5,rise:3.75,parapet:.45,
    wall:0x2a2f35,podium:0x20252a,trim:0x3a4048,roof:0x5c6066,tex:S.metal,
    baseTex:S.concrete,sash:0x252b31,balcony:0x22272d,rail:'smoke',
    multiTenant:true,model:poloNegocios});
  sites.push({x:2102,z:824,r:240,fn:lidlExtras},{x:1960,z:720,r:250,fn:mendesStreetscape});

  // 6. Rua Ambrósio dos Santos (north bounding row).
  installBlock(w,1585093945,{floors:6,base:3.6,rise:2.98,wall:0xd4d7d8,trim:0xe6e8e8,
    tex:S.ceramic,podium:0xafb3b4,baseTex:S.stone,balcony:0xe2e4e4,rail:'solid',topBar:true,
    sash:snow,roof:0x9a9d9e,reach:.85,
    faces:{0:'bwwbwwbwwbwwbwwbwwb',1:'bwwbw',2:'bwwbwwbwwbwwbwwbwwb',3:'bwwbw'},
    shop:[0],garage:[2],entry:{0:9}});

  const ambTerra={floors:6,base:3.6,rise:2.96,wall:0xcfb79b,trim:0xe2d8ca,
    tex:S.ceramic,podium:0x999186,baseTex:S.stone,balcony:0xc6b095,rail:'solid',topBar:true,
    sash:snow,roof:0x945b47,reach:.85};
  installBlock(w,178539410,{...ambTerra,
    faces:{0:'bwwb',1:'wwbw',2:'bww',3:'-',4:'bwwbwwbww',5:'bwwbwwbww'},shop:[4],entry:{4:4}});
  installBlock(w,178539411,{...ambTerra,
    faces:{0:'bww',1:'-',2:'bw',3:'-',4:'bwwbww',5:'-'},shop:[4],entry:{4:2}});

  installBlock(w,178539412,{floors:6,base:3.6,rise:2.96,wall:0xd8d6d0,trim:0xe8e6e0,
    tex:S.ceramic,podium:0xa8a69f,baseTex:S.stone,balcony:0xd0cec8,rail:'solid',topBar:true,
    sash:snow,roof:0x9ea09d,reach:.84,
    faces:{0:'bwwb',1:'bwwbwwbwwbwwb',2:'bww',3:'-',4:'-',5:'bwwbwwbww',7:'ww'},
    shop:[1,2],garage:[5],entry:{1:6}});

  installBlock(w,178539765,{floors:6,base:3.65,rise:2.96,wall:0xc8b9a3,trim:0xded6c8,
    tex:S.ceramic,podium:0x958f84,baseTex:S.stone,balcony:0xbcb09e,accent:0xd9a830,
    rail:'solid',topBar:true,sash:snow,roof:0x948d83,reach:.86,
    faces:{0:'bwwbww',1:'wwbw',2:'bwwbwwbwwbw',3:'bwwbw',4:'bwwbwwbwwbww',6:'bw',7:'bw',8:'bww',9:'bwwbw'},
    shop:[4,8,9],garage:[0,2],entry:{4:5,9:2},decorate:ambrosioCorner});

  // 7. Terraced apartment blocks across Avenida Frei Bartolomeu dos Mártires
  // (outer 1-storey retail podiums + inner 6-storey apartment slabs).
  const westPodium={floors:1,base:3.65,wall:0xd0c6b8,trim:0xe2dcd2,tex:S.stone,
    podium:0xbdb5a8,roof:0x98948c,sash:snow};
  for(const id of [179456468,179456471,179456469,179456472]){
    installBlock(w,id,{...westPodium,shop:[1,3,5],blank:[0,2,4,6]});
  }
  const westTower={floors:6,base:3.65,rise:2.98,wall:0xc89e7c,trim:0xe0d6c8,
    tex:S.ceramic,podium:0xb6957b,balcony:0xd6c7b4,rail:'solid',topBar:true,
    sash:snow,roof:0x965e4a,reach:.85};
  installBlock(w,179454756,{...westTower,faces:{0:'bwwbw',1:'bwwbwwbwwb',2:'bwwbw',3:'bwwbwwbwwb'}});
  installBlock(w,179454762,{...westTower,wall:0xcfb492,faces:{0:'bwwbw',1:'bwwbwwbwwb',2:'bwwbw',3:'bwwbwwbwwb'}});
  installBlock(w,179454759,{...westTower,wall:0xc48f6e,faces:{0:'bwwbwwbwwb',1:'bwwbw',2:'bwwbwwbwwb',3:'bwwbw'}});
  installBlock(w,179454760,{...westTower,wall:0xd2c0a4,faces:{0:'bwwbw',1:'bwwbwwbwwb',2:'bwwbw',3:'bwwbwwbwwb'}});
}
