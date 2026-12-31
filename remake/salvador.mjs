import {masonry} from './masonry.mjs'
// Former Convento do Salvador, adapted from src/landmarks/vinha.js.
// Inferred elevations and roof ridges relative to the southwest corner.
import {TAU} from '../src/core/math.js'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {building} from '../src/scenery/modernkit.js'
import {hipRoof,pillar,opening,archRim,belfry,circle,stoneDoor,orb} from '../src/scenery/architecture.js';

const both=[-1,1],rose=0xf5dfcc,plaster=0xf7eed4,limestone=0xd4c4a8,
  granite=0xb3a48d,pale=0xe6d7bf,weathered=0x938774,sash=0xf6f5e9,glass=0x648194,
  iron=0x3e403e,tiles=0xb25133,gilt=0xc4a965;

// Extend the mapped walls to the projecting masonry and closed entrances.
function projectWall(b,blocks,width,depth){
  const ring=[]
  for(const [u,d] of [[-1,-1],[1,-1],[1,depth],[-1,depth]]){
    const [x,,z]=b.xyz(u*width/2,0,d)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

export function salvador(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}]
  // Keep the original stepped storeys, anchored at the Art Nouveau entrance.
  const y=floor(site.x+33.8385*Math.cos(site.angle),site.z+33.8385*Math.sin(site.angle))-4.171
  // The mapped main cloister and two smaller internal courtyards are kept
  // open to the sky. Arches and galleries face the enclosing courtyards.
  building(b,{height:floor},source,y+4.24,11.148,plaster,{
    roof:0xba694e,trim:granite,
    face(width,i,x,z,a,inner){
      if(!inner&&(i===14||i===15||i===16))return;
      const n=Math.max(1,Math.floor(width/3.384));
      if(width<1.713)return;
      if(inner===3){
        for(let j=0;j<n;j++){
          const u=((j+.5)/n-.5)*width,d=width/n-.454;
          opening(b,u,1.574,.052,d,4.69,0x443f3a);
          b.arc(u,6.264-d/2,.081,d/2,.157,.215,granite,11);
          b.box(u-d/2-.157,3.407,.081,.345,3.927,.304,limestone);
          b.panel(u,7.919,.057,d,2.808,0x60594d);
          b.box(u-d/2-.069,7.905,.119,.203,2.812,.204,granite);
          for(let k=0;k<6;k++)b.box(u+d*(k/6-.425),6.973,.123,.08,.793,.129,limestone);
        }
        b.box(0,7.394,.082,width,.173,.162,limestone);
        b.box(0,6.418,.149,width,.205,.448,granite);
      }else for(let j=0;j<n;j++){
        const u=((j+.5)/n-.5)*width;
        for(const y of [2.117,5.51,8.885]){
          b.panel(u,y,.015,1.368,2.105,granite,S.stone);
          b.panel(u,y,.032,1.144,1.902,glass,S.sash);
          b.panel(u,y,.042,.063,1.902,sash);
          b.panel(u,y+.29,.042,1.144,.063,sash);
          b.box(u,y-1.071,.041,1.569,.132,.24,limestone);
        }
      }
      if(!inner&&width>4.33)hipRoof(b,0,11.227,-3.589,width+.269,7.441,1.744,tiles);
    }
  });
  b.in(site.x,y,site.z,site.angle,()=>{
    for(const [x,z,width,depth,a] of [[74.87074,-41.77648,32.6,12.67,0.007980],
      [61.33599,-25.51102,13.254,24.166,0.014980],[20.3249,-32.67918,26.848,10.96,0.043980],
      [32.87132,-31.60021,10.509,43.876,0.012980],[46.7471,-34.01028,16.299,7.028,0.044980]]){
      b.in(x,15.419,z,a,()=>hipRoof(b,0,0,0,width,depth,1.962,tiles));
    }
    b.in(58.25278,14.286,-43.47214,0,()=>{
      b.box(0,1.549,0,5.084,3.124,5.084,limestone,S.stone);
      belfry(b,0,3.117,0,5.138,granite);
    });
    southFacade(b,blocks)
    easternEnd(b,blocks)
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}

// The shallow granite hood stops at the fanlight. The jambs are mostly
// plaster on the long bays and dressed granite on the projecting ones.
function fan(b,x,y,z,width,height,curve=.23,deep=false,tone=glass){
  const half=width/2,spring=y+height-curve;
  b.panel(x,(spring+y)*.5,z,width,spring-y+.012,tone);
  for(let i=0;i<8;i++){
    const p=t=>[x+Math.cos(t)*half,spring+curve*Math.sin(t),z];
    b.tri([x,spring,z],p(i*TAU/16),p((i+1)*TAU/16),tone);
  }
  b.arc(x,spring,z+.017,half,.162,.137,granite,9,curve);
  for(const s of both){
    b.box(x+s*(half+.068),spring-.128,z+.023,.289,.188,.208,limestone);
    const h=deep?spring-y:.288;
    b.box(x+s*(half+.071),spring-h/2,z+.002,.149,h,.157,granite);
    b.panel(x+s*(half-.023),(spring+y)*.5,z+.036,.055,spring-y,sash);
  }
  b.box(x,y-.088,z+.021,width+.48,.163,.355,limestone,S.stone);
  b.panel(x,y+height*.501,z+.031,.069,height,sash);
  b.panel(x,spring-.193,z+.04,width,.067,sash);
  b.panel(x,y+height*.421,z+.039,width,.033,sash);
}
function floral(b,x,y,z,width,h=.334){
  b.panel(x,y,z,width,h,0x914334);
  const n=Math.max(2,Math.floor(width/.62));
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*width,r=.29*h;
    for(let s of both){
      b.tri([u,y,z+.014],[u+s*.273,y-r*.836,z+.014],[u+s*.151,y+r,z+.014],sash);
      b.tri([u,y,z+.014],[u+s*.151,y+r,z+.014],[u+s*.273,y-r*.836,z+.014],sash);
    }
    b.panel(u,y+.039,z+.028,.075,.075,0xffd393);
  }
}
function cornice(b,width,h,frieze=false){
  b.box(0,h-.204,.055,width+.465,.187,.546,weathered,S.stone);
  b.box(0,h-.059,.076,width+.543,.115,.611,pale);
  b.box(0,h+.025,.053,width+.596,.067,.652,tiles);
  if(!frieze)return;
  for(let i of [-1,0,1]){
    const x=i*width*.454;
    for(const s of both)b.box(x+s*.173,h-.513,.137,.157,.586,.225,limestone);
    if(i===0)continue;
    floral(b,x*.5,h-.526,.057,Math.abs(x)-.601);
  }
}
function ashlar(b,width,h=4.625){
  for(const s of both)for(let i=0;i<8;i++){
    const d=i%2?.631:.442;
    b.box(s*(width-d)*.5,h*(i+.5)/8,.006,d,h/8-.032,.11,limestone,S.stone);
  }
}
function portico(b){
  // Separate return pillars, short voussoirs and pierced railings on the
  // round balcony of the Art Nouveau entrance.
  const mahogany=0x5b3931;
  opening(b,0,.604,.044,2.38,3.073,mahogany);
  b.panel(0,1.746,.079,2.127,2.28,0x493327,S.door);
  b.panel(0,2.123,.094,1.937,1.17,0x293f4f,S.glass);
  b.box(0,1.832,.139,.084,2.397,.088,mahogany);
  for(const s of both){
    b.box(1.562*s,2.194,.058,.332,1.619,.064,0x475352,S.glass);
    b.box(1.562*s,2.184,.101,.034,1.691,.038,iron);
    b.ell(.167*s,1.752,.193,.041,.108,.043,gilt,8,4);
    pillar(b,s*1.336,.371,1.633,.203,2.263,limestone,true);
    pillar(b,s*1.943,.33,.673,.245,2.592,limestone);
    b.beam([s*1.338,2.838,1.627],[s*1.974,2.838,.572],.239,.239,limestone);
    b.box(s*1.983,3.407,.584,.248,1.06,.269,granite);
    b.box(s*1.344,3.641,1.646,.204,1.457,.197,limestone);
    b.beam([s*1.344,3.398,1.644],[s*1.831,3.398,.664],.188,.192,limestone);
    b.box(s*1.812,.689,.837,.292,.675,1.629,granite,S.stone);
  }
  b.arc(0,2.838,1.644,1.273,.226,.399,limestone,16,.603);
  b.cyl(0,4.418,.347,2.147,2.006,.251,granite,28,S.stone,0,.827);
  b.cyl(0,4.586,.347,2.242,2.201,.136,pale,28,0,0,.827);
  for(let i=0;i<=24;i++){
    const p=(j,y)=>[Math.cos(j*TAU/48)*2.099,y,.347+Math.sin(j*TAU/48)*1.721];
    b.beam(p(i,4.602),p(i,5.531),i%6?.041:.122,i%6?.043:.134,i%6?iron:limestone);
    if(i)for(let y of [4.752,5.371,5.518])b.beam(p(i-1,y),p(i,y),.048,.053,iron);
    if(i%2&&i<24)b.beam(p(i-1,4.78),p(i,5.32),.036,.039,iron);
    if(!(i%2)&&i)b.beam(p(i-1,5.32),p(i,4.78),.037,.039,iron);
  }
  for(const s of both){
    fan(b,s*.972,4.626,.102,.724,2.535,.112,false,0x536e7d);
    pillar(b,s*1.641,4.627,.285,.178,2.429,limestone,true);
    b.box(s*.596,7.877,.348,.224,1.563,.678,limestone);
  }
  fan(b,0,4.631,.114,1.124,2.718,.181,true);
  floral(b,0,8.118,.054,3.421,.653);
  // Upper serliana, with narrow side lights and a wrought-iron guard.
  for(const s of both){
    fan(b,s*1.129,8.913,.118,.681,1.731,.09,true,0x4c5f6b);
    b.box(s*1.32,8.582,.425,.228,.61,.785,granite);
  }
  fan(b,0,8.918,.108,1.248,2.48,.622,true);
  b.arc(0,10.384,.181,1.618,.342,.425,limestone,16,1.555);
  b.box(0,12.396,.178,.296,.985,.466,granite);
  b.box(0,8.814,.374,3.62,.21,1.037,limestone,S.stone);
  for(const y of [9.126,9.698])b.box(0,y,.843,3.511,.058,.062,iron);
  for(let i=-9;i<=9;i++)b.box(i*.19,9.285,.852,.034,.865,.047,iron);
  for(let i=-4;i<=4;i++)b.arc(i*.38,9.417,.873,.118,.033,.039,iron,9,.216,0,TAU);
}
function larEntrance(b){
  for(const s of both){
    fan(b,s*4.867,1.677,.053,1.095,2.103,.548,false);
    fan(b,s*4.867,5.367,.053,1.092,2.129);
    for(const t of both)fan(b,s*4.867+t*.599,9.667,.053,.913,1.921);
  }
  ashlar(b,14.379,4.52);
  b.box(0,4.495,.063,14.4,.221,.245,limestone);
  portico(b);
  b.poly([[-1.653,13.07],[1.653,13.07],[1.653,14.089],[0,14.557],[-1.653,14.089]],-.053,.607,limestone);
  for(const s of both){
    b.beam([0,14.538,.14],[s*1.695,14.067,.14],.151,.41,granite);
    b.box(s*1.562,13.649,.226,.169,.922,.27,granite);
    b.box(s*1.91,13.411,.093,.473,.611,.416,granite);
    orb(b,s*1.901,13.552,.115,.486,granite);
  }
}
function turret(b,h,eastEnd=false){
  const lower=eastEnd?1.908:1.336;
  for(let i=-1;i<=1;i++){
    fan(b,i*1.526,lower,.077,1.014,eastEnd?2.206:2.435,.189,true);
    fan(b,i*1.526,eastEnd?5.527:5.511,.077,1.248,eastEnd?3.673:2.306,.624,true);
    if(!eastEnd)fan(b,i*1.526,9.584,.077,1.245,2.382,.624,true);
  }
  for(let y of eastEnd?[4.917]:[4.506,8.638])b.box(0,y,.053,8.77,.199,.221,limestone);
  ashlar(b,8.738);
  if(eastEnd){
    b.box(0,h-1.066,.028,8.71,.085,.131,granite);
    for(let i=-1;i<=1;i++)b.box(i*2.424,h-.718,.107,.118,.881,.199,granite);
  }
}
function lateralBay(b,width,h){
  for(let i=-2;i<=2;i++){
    const x=i*(width-.249)/5;
    for(const y of [1.341,5.371,9.374]){
      fan(b,x,y,.041,1.036,2.347,.193);
      b.box(x,y+2.55,.085,.18,.327,.205,granite);
    }
    if(i<2)floral(b,x+(width-.249)/10,11.603,.018,(width-.249)/5-1.529,.219);
  }
  b.box(0,4.461,.029,width,.128,.16,limestone);
  b.box(0,h-.523,.061,width,.116,.173,pale);
}


// Lateral entrance of the convent church. A cross in a stone ring crowns
// the gable. The medallions follow the archivolt over the tripartite window.
function chapel(b){
  const wood=0x5c3c2b;
  b.box(0,5.318,.134,8.676,12.58,.44,rose,S.stucco);
  b.poly([[-4.34,11.47],[4.34,11.47],[0,14.151]],.094,.624,rose,S.stucco);
  b.in(0,0,.389,0,()=>{
    b.box(0,-.077,.042,8.718,2.426,.401,granite,S.stone);
    opening(b,0,.079,.299,3.141,4.413,wood);
    b.panel(0,1.596,.32,3.048,3.342,0x775949,S.door);
    b.box(0,1.658,.368,.067,3.274,.082,iron);
    archRim(b,0,2.937,.432,1.579,.337,.331,granite,16);
    for(const s of both){
      b.box(s*1.739,1.514,.405,.363,2.992,.414,limestone,S.stone);
      for(let i=0;i<8;i++)b.box(s*1.722,i*.322+.326,.532,.425,.276,.243,granite,S.stone);
      b.box(s*2.569,2.917,.426,2.173,.137,.597,limestone);
      pillar(b,s*3.667,-.164,.331,.737,7.828,limestone);
      pillar(b,s*3.691,8.02,.294,.437,2.932,granite,true);
      orb(b,s*3.69,11.269,.352,.642,limestone);
      circle(b,s*2.299,4.026,.295,.451,granite);
      b.arc(s*2.299,4.026,.381,.349,.067,.115,pale,14,.349,0,TAU);
      b.box(s*2.299,4.026,.374,.108,.54,.097,weathered);
      b.box(s*2.299,4.026,.374,.54,.108,.097,weathered);
      b.beam([s*4.29,11.62,.175],[0,14.156,.175],.342,.716,granite);
      b.beam([s*3.988,11.344,.16],[0,13.691,.16],.105,.294,pale);
      b.beam([s*3.102,11.329,.101],[0,13.221,.101],.119,.214,limestone);
    }
    b.box(0,5.217,.252,4.324,.335,.688,granite,S.stone);
    for(let i=-4;i<=4;i++)b.box(i*.445,5.464,.508,.182,.197,.193,limestone);
    b.arc(0,7.581,.21,2.403,.202,.392,granite,24,2.273);
    for(let i=0;i<=6;i++){
      const a=i*TAU/12;
      b.cyl(2.799*Math.cos(a),7.581+2.647*Math.sin(a),.177,.077,.079,.349,limestone,6);
      b.arc(2.79*Math.cos(a),7.581+2.635*Math.sin(a),.192,.243,.088,.192,limestone,10,.243,0,TAU);
    }
    fan(b,0,5.597,.088,1.718,3.554,.849,true,0x485462);
    for(const s of both)fan(b,s*1.448,5.597,.088,.768,2.442,.213,true,0x485462);
    for(let j=0;j<4;j++)b.arc(.187*Math.cos(j*TAU/4),11.74+.187*Math.sin(j*TAU/4),.178,.134,.093,.233,granite,10,.134,0,TAU);
    b.box(0,14.249,.191,.739,.395,.52,granite);
    b.box(0,14.935,.191,.158,1.318,.196,limestone);
    b.box(0,15.067,.191,1.064,.156,.198,limestone);
    b.arc(0,15.068,.186,.399,.121,.192,granite,18,.399,0,TAU);
  });
}
function churchSide(b,width,n){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*width/n;
    const c=0x56493d;
    opening(b,x,3.499,.066,1.117,4.997,c);
    b.arc(x,7.935,.135,.565,.197,.25,limestone,12);
    b.box(x,3.441,.067,1.373,.129,.324,granite);
    for(const s of both)b.box(x+s*.575,5.719,.105,.087,4.428,.121,granite);
    for(let k=1;k<11;k++)b.panel(x,3.538+k*.397,.099,1.019,.032,0x887968);
    b.panel(x,5.852,.103,.057,4.554,iron);
  }
  for(const y of [2.015,7.959,10.11])b.box(0,y,.051,width,.14,.233,limestone);
  for(let j=0;j<n+1;j++)b.box(width*(j/(n+1)-.5)+.791,9.957,.079,.165,.758,.154,granite);
}
function southFacade(b,blocks){
  // The change in grade is more than 3 m between the western end by the
  // Pópulo and the southeast corner. Keep each storey horizontal.
  const fronts=[
    [0,8.823,13.396,.599,'turret'],[8.823,26.649,12.97,.297,'row'],
    [26.649,41.028,13.153,.713,'door'],[41.028,58.825,12.97,.246,'row'],
    [58.825,67.628,13.396,.581,'turret'],[67.628,71.264,10.981,.179,'chapel'],
    [71.264,79.918,11.497,.488,'portal'],[79.918,83.842,10.986,.199,'chapel'],
    [83.842,95.894,11.174,.207,'choir'],[95.894,104.721,11.986,.494,'end']
  ];
  for(const [a,d,h,project,part] of fronts){
    const x=(a+d)*.5,width=d-a;
    // The west block has three registers and the chapel and east block two.
    const church=a>67,level=church?5.739:4.171;
    b.in(x,level,project,0,()=>{
      projectWall(b,blocks,width,part==='portal'?1.09:.17)
      if(part==='door')projectWall(b,blocks,4.32,1.84)
      b.box(0,(h-2.287)*.5,-1.421,width+.014,h+2.287,2.844,part==='chapel'||part==='choir'?rose:plaster,S.stucco,3.792);
      // The foundation is deeper at the Pópulo end.
      const k=part==='end'?1.44:part==='chapel'||part==='choir'?2.04:.795;
      b.box(0,k/2-1.135,.005,width+.027,k+2.27,.146,granite,S.granite);
      b.box(0,k,.063,width+.059,.155,.265,limestone);
      if(part!=='portal')cornice(b,width,h,part==='turret'||part==='door');
      if(part==='door')larEntrance(b);
      if(part==='turret')turret(b,h);
      if(part==='end')turret(b,h,true);
      if(part==='row')lateralBay(b,width,h);
      if(part==='portal')chapel(b);
      if(part==='chapel'||part==='choir')churchSide(b,width,part==='choir'?3:1);
      const depth=part==='door'||part==='turret'?11.31:9.927;
      const roof=part==='turret'||part==='door'||part==='end'||part==='portal';
      if(roof){
        b.box(0,h-1.808,-depth*.5,width,3.587,depth-.077,part==='portal'?rose:plaster,S.stucco);
        hipRoof(b,0,h+.062,-depth*.5,width+.294,depth+.283,part==='portal'?2.331:1.829,tiles);
      }else{
        b.box(0,h-1.01,-depth*.5,width,1.97,depth-.118,plaster,S.stucco);
        hipRoof(b,0,h+.026,-depth*.5,width+.218,depth+.282,1.926,tiles);
      }
    });
  }
}
function easternEnd(b,blocks){
  // The long return towards gnration has its own gateway and two end towers.
  const turn=Math.atan2(-53.1,-3.1)-Math.atan2(-6.8,104.5)
  b.in(104.721,6.21,0,turn,()=>{
    for(const [a,d,type] of [[0,9.01,0],[9.01,20.339,1],[20.339,32.216,2],[32.216,44.141,1],[44.141,53.188,0]]){
      const width=d-a,h=type===1?10.053:11.42;
      b.in((a+d)/2,0,type===1?.113:.455,0,()=>{
        projectWall(b,blocks,width,.16)
        b.box(0,h/2-.843,-.693,width+.023,h+1.686,1.386,plaster,S.stucco);
        b.box(0,.02,.023,width,2.218,.09,granite,S.stone);
        b.box(0,4.481,.071,width,.213,.255,limestone);
        b.box(0,1.147,.074,width,.165,.184,limestone);
        cornice(b,width,h);
        if(type===1){
          for(let i=-1.5;i<2;i++){
            const x=i*width/4;
            fan(b,x,1.573,.054,1.632,2.327,.435,true);
            fan(b,x,5.316,.064,1.753,3.172,.444,true);
            b.box(x,8.867,.019,.157,.488,.144,granite);
          }
          b.box(0,9.24,.058,width,.153,.174,limestone);
        }else if(type===0){
          ashlar(b,width,4.429);
          stoneDoor(b,0,.163,.119,2.168,3.612,granite,true);
          for(let i=-1;i<=1;i++)fan(b,i*1.094,5.06,.091,.804,1.953,.087,true);
          opening(b,0,7.356,.081,3.254,1.783,glass);
          b.arc(0,7.526,.151,1.652,.193,.262,granite,18);
          for(const s of both)b.box(s*.552,8.141,.186,.167,1.691,.191,limestone);
        }else{
          stoneDoor(b,0,.344,.108,1.91,2.914,granite);
          for(const s of both){
            fan(b,s*3.765,1.767,.071,1.134,2.137,.566,true);
            fan(b,s*2.555,5.117,.063,1.268,2.966,.618,true);
            fan(b,s*4.012,8.648,.064,.85,1.688,.188,true);
          }
          fan(b,0,4.704,.051,2.012,3.838,1.002,true);
          for(let i=-1;i<=1;i++)fan(b,i*1.204,8.973,.07,.831,i===0?2.104:1.735,.41,true);
          b.arc(0,10.179,.092,2.291,.306,.461,granite,18,1.858);
          b.box(0,4.548,.401,3.722,.186,.949,granite);
          for(let i=-7;i<=7;i++)b.box(i*.232,5.053,.852,.042,.901,.043,iron);
          b.box(0,5.448,.853,3.44,.062,.059,iron);
        }
        b.box(0,h-1.391,-6.381,width+.015,2.737,12.694,plaster,S.stucco);
        hipRoof(b,0,h+.11,-6.486,width+.293,13.33,1.787,tiles);
      });
    }
  });
}
