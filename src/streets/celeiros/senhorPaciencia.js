import {S} from '../../render/surfaces.js';
import {installBlock} from '../../scenery/blocks.js';
import {divider,parallelLines} from '../../scenery/roadpaint.js';
import {
  SENHOR_PACIENCIA_SLIPS,
  SOUTH_CORNER_BUILDING_ID,
  NORTH_CORNER_BUILDING_ID,
  senhorWalls,
} from '../../world/sites/celeiros/senhorPaciencia.js';

const white=0xeae6d9;

// Follow the ground slope along each wall or guardrail segment.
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

function westBoundaries(b,w){
  for(const {x,z,length,depth,height,kind,angle} of senhorWalls){
    b.in(x,w.floor(x,z,null),z,angle,()=>{
      if(kind==='guardrail'){
        const steel=0x6f7576;
        for(const u of [-length/2,length/2]){
          const [px,py,pz]=b.xyz(u,0,0),dy=w.floor(px,pz,null)-py;
          b.box(u,dy+height*.5,0,.055,height+.12,.055,steel);
        }
        wallCourse(b,w,length,.055,height-.09,height-.02,steel,S.plain,1);
        wallCourse(b,w,length,.045,height*.52-.035,height*.52+.02,steel,S.plain,1);
        return;
      }
      // Low grey concrete garden wall with coping and square end pier,
      // matching 2019-07-13 frames 377749233739797 and 1187530155067816.
      wallCourse(b,w,length,depth,-.18,height-.08,0x9e9c93,S.stucco,1.6);
      wallCourse(b,w,length,depth+.05,height-.08,height,0xb6b3a8,S.granite,1.8);
      b.box(-length/2,height*.5,0,.22,height+.18,depth+.08,0xa9a69d,S.stucco);
    });
  }
}

export function setup(w,sites){
  if(w.senhorPacienciaSetup)return;
  w.senhorPacienciaSetup=true;

  // Slip links 5982 and 9979: preserve the existing lane arrows via divider()
  // and add crisp solid white kerb edge lines matching 2019-07-13 Mapillary views.
  for(const id of SENHOR_PACIENCIA_SLIPS){
    const r=w.roads[id];
    if(!r||r.ref!=='EM 569')continue;
    const edge=r.width*.5-.22;
    r.laneMarkings=tile=>{
      divider(tile,r);
      parallelLines(tile,r,[
        [-edge,.105,4.37,0,white],
        [edge,.105,4.37,0,white],
      ]);
    };
  }

  sites.push({x:-2150,z:4243,r:72,fn:westBoundaries});

  // South-west corner (164710720): 2019-07-13 frames 331025045375152,
  // 557426952045792, 377749233739797 and 1187530155067816 show a 4-storey
  // sage-green stucco gable-roofed building with cream horizontal floor bands,
  // light balconies and a blue ground-floor commercial fascia (no text guessed).
  installBlock(w,SOUTH_CORNER_BUILDING_ID,{
    floors:4,base:3.3,rise:2.85,parapet:.18,bands:true,
    wall:0x8f9f97,trim:0xd9d6c9,sash:0xe6e4dc,tex:S.stucco,
    roof:0x8c8a85,angle:0.546,pitch:2.1,rail:'iron',balcony:0xc9c6ba,
    shop:[0,3],lintel:0x28568e,
    faces:{0:'bwwbwb',1:'ww-',2:'wwwwww',3:'bwf'},
    decorate(b,w,h,d,L,i){
      if(d>1||(i!==0&&i!==3))return;
      b.box(0,3.26,.14,L+.06,.48,.22,0x28568e);
      b.panel(0,3.52,.252,L+.02,.08,0xd9d6c9);
    }
  });

  // North-west corner (164710192): 2019-07-13 frames 331025045375152,
  // 820546338820766, 1185757131944685 and 256515686296272 show a 3-storey
  // light-grey ribbed stone/tile commercial-residential gable-roofed building
  // with a red projecting overhang fascia above a dark grey marble ground floor
  // and green shopfront lintel band (no truncated lettering guessed).
  installBlock(w,NORTH_CORNER_BUILDING_ID,{
    floors:3,base:3.5,rise:2.95,parapet:.16,
    wall:0xc7c3b8,trim:0xd2cec3,sash:0xe5e3dc,tex:S.stucco,
    podium:0x6f7376,baseTex:S.stone,shop:[4],lintel:0x7fb075,
    roof:0x9b9890,angle:-0.981,pitch:1.95,rail:'iron',balcony:0xbeb9ad,
    faces:{0:'www',3:'ww-',4:'bwb',5:'-ww'},
    decorate(b,w,h,d,L,i){
      if(d>1||i!==4)return;
      b.box(0,3.56,.28,L+.14,.52,.56,0xb3382c);
      b.box(0,2.86,.08,L-.2,.36,.12,0x7fb075);
    }
  });
}
