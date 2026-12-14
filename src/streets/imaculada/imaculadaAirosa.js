// Instituto Monsenhor Airosa occupies the former Convento da Conceição.
// The street sees its high granite enclosure. The lateral entrance, two
// cloisters, south wing and roofs are aligned to its measured courtyard rings.
import {S} from '../../render/surfaces.js';
import {tint} from '../../render/geometry.js';
import {horizontal} from '../../scenery/modernkit.js';
import {hipRoof,pediment,windowArch,cross} from '../../scenery/architecture.js';
import {words} from '../../render/lettering.js';
import {mount,sidesOf,sides,calc,ink,granite,ground,rail,shrub} from './imaculadaKit.js';
import {AIROSA_WALL,HALL} from '../../world/sites/imaculadaBounds.js';

const stucco=0xf5f2e7,tile=0xdc774c,stone=0xb3a99a,moss=0x938776;
function rock(b,d,base,top,detail,section){
  const half=d*.5;
  b.panel(0,(top+base)*.5,.018,d+.139,top-base,0x897a68,S.stone,d/2.712,(top-base)/2.712);
  b.box(0,top-.12,-.044,d+.235,.281,.477,0x9e9484,S.stone,1.8);
  if(!detail)return;
  // Irregular short courses pull individual stones proud of the wall.
  const n=Math.max(2,Math.floor(d/.893));
  for(let i=0;i<n;i++){
    const u=d*((i+.394)/n-.5),f=(i*17+section*23)%37/37;
    const y=base+.81+f*(top-base-1.355);
    b.box(u,y,.017,.452+f*.42,.277+.142*(1-f),.148,tint(moss,.825+f*.34),S.granite);
    if(detail>1&&i%3===0)b.box(u-.337,y+.366,.011,.44,.309,.126,tint(stone,.83),S.granite);
  }
  if(detail>1){
    const c=Math.floor(d/7.763);
    for(let i=0;i<c;i++){
      const u=d*((i+.56)/c-.5),length=2+(i*3+section)%5;
      for(let j=0;j<length;j++){
        const x=u+.356*Math.sin(j+section+i*.511);
        shrub(b,x,top+.033-j*.483,.087,.911-j*.064,.416,j%2?0x4d693a:0x385835,1);
      }
    }
  }
}

function enclosure(b,w){
  for(let i=1;i<AIROSA_WALL.length;i++){
    const [x,z]=AIROSA_WALL[i-1],[X,Z]=AIROSA_WALL[i];
    const d=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x),H=i===1?4.8:5.72;
    // Split the run into short panels so each follows the sloping ground.
    // The wall top tracks the higher end of each panel and the base skirt is
    // carried below the lower end, so no panel floats or is buried at its top.
    const n=Math.max(1,Math.ceil(d/6.5));
    for(let k=0;k<n;k++){
      const t0=k/n,t1=(k+1)/n;
      const px=x+(X-x)*t0,pz=z+(Z-z)*t0,qx=x+(X-x)*t1,qz=z+(Z-z)*t1;
      const sd=Math.hypot(qx-px,qz-pz),mx=(px+qx)*.5,mz=(pz+qz)*.5;
      const y0=w.height(px,pz),y1=w.height(qx,qz);
      const yMid=(y0+y1)*.5,delta=Math.abs(y1-y0)*.5;
      const top=H+delta,bottom=Math.min(y0,y1)-yMid-2.8;
      b.in(mx,yMid,mz,a,()=>{
        b.box(0,(top+bottom)*.5,0,sd+.142,top-bottom,.603,0x867866,S.stone,2.139);
        b.in(0,0,.298,0,()=>rock(b,sd,-1.551-delta,top,2,i));
        if(i===1)return;
        // The ground at the approach falls away towards the pavement.
        for(let j=0;j<Math.ceil(sd/4.7);j++){
          const u=(j+.484)*4.7-sd*.5;
          if(Math.abs(u)>sd*.486)continue;
          const wv=2.173+.343*Math.sin(j*3.061);
          const [wx,,wz]=b.xyz(u,0,wv);
          if(w.paving.typeAt(wx,wz)!==-1)continue;
          shrub(b,u,ground(b,w,u,wv)+.152,wv,.583,.339,j%2?0x637b3e:0x74814d,1);
        }
      });
    }
  }
}

function opening(b,x,y,W,H,detail,barred=false){
  b.panel(x,y,.072,W+.389,H+.381,stone,S.granite);
  b.panel(x,y,.086,W,H,barred?0x4a5554:0xd9e1d9,barred?S.darkWindow:S.sash);
  if(!detail)return;
  b.box(x,y-H*.5-.125,.137,W+.566,.217,.344,stone,S.granite);
  b.panel(x,y,.109,.089,H,calc);
  b.panel(x,y+H*.169,.113,W,.071,calc);
  if(barred&&detail>1)for(let k=-2;k<=2;k++)b.panel(x+k*W*.165,y,.129,.036,H,ink);
}

function portico(b,H,detail){
  const W=10.423;
  b.box(0,H-4.049,.142,W,8.769,.341,calc,S.stucco);
  b.box(0,H-7.428,.226,W,5.251,.486,0xc0b5a2,S.granite);
  b.box(0,H-4.764,.341,W+.391,.257,.665,stone,S.granite);
  pediment(b,0,H,.543,W+.218,1.302,.913,stone);
  b.poly([[-4.381,H+.111],[4.381,H+.111],[0,H+1.187]],1.006,.028,calc);
  for(const s of sides){
    b.box(s*5.055,H-4.689,.364,.417,9.886,.449,stone,S.granite);
    opening(b,s*3.388,H-2.548,1.076,2.496,detail);
    opening(b,s*3.433,H-6.731,.759,1.381,detail,true);
  }
  if(detail){
    windowArch(b,0,H-9.691,.626,2.264,4.616,stone,.319,false);
    windowArch(b,0,H-4.096,.549,3.126,3.312,stone,.221,true);
    for(const s of sides){
      b.box(s*.443,H-2.249,.664,.129,2.793,.176,calc);
      b.box(s*.514,H-7.839,.78,.067,.47,.12,0xb38a5c);
    }
    b.box(0,H-4.242,.562,3.829,.236,.713,stone);
    words(b,0,H-4.746,.701,7.912,.178,'INSTITUTO MONSENHOR AIROSA',0x564f43,2,2.24);
  }
}

function cloister(b,d,H,detail,small){
  const cols=Math.max(1,Math.round(d/(small?3.53:3.38)));
  for(let i=0;i<cols;i++){
    const x=(i+.5-cols*.5)*d/cols;
    if(small){
      b.panel(x,H-2.217,.058,d/cols-.041,3.61,0x325149);
      for(let k=-1;k<=1;k++)b.panel(x+k*.958,H-2.097,.077,.751,2.852,0x3e5554,S.glass);
      if(detail>1){
        windowArch(b,x,H-8.661,.143,d/cols-.379,3.411,stone,.213,false);
        b.box(x-d/cols*.5,H-7.293,.084,.331,2.811,.446,stone,S.granite);
      }else b.panel(x,H-7.017,.083,d/cols-.474,3.128,0x504539);
    }else{
      opening(b,x,H-2.694,1.286,2.661,0);
      if(detail>1){
        windowArch(b,x,H-8.08,.192,1.371,2.68,stone,.176,false);
        rail(b,x,H-4.812,.733,d/cols-.026,.875,1,calc);
      }else b.panel(x,H-6.881,.053,1.455,2.594,0x485453,S.sash);
    }
  }
  b.box(0,H-4.49,.145,d+.027,.222,.424,stone);
}

function chapelRoofs(b,w,h,H,detail){
  b.in(-88,h.ground,588.85,-.1815,()=>{
    const wing=(u,v,W,D,rise,col=tile,a=0,base=H)=>b.in(u,base,v,a,()=>hipRoof(b,0,0,0,W,D,rise,col));
    wing(16.942,-43.1,11.774,86.682,2.873,0xd66e47,.046);
    wing(1.81,-5.7,21.492,12.631,2.717);
    wing(-12.72,-17.451,13.306,34.302,3.084);
    b.in(-13.762,0,-.416,0,()=>{
      b.panel(0,H*.5,.014,11.471,H+.12,stucco,S.stucco,3.625,3.513);
      b.box(0,H-.111,.082,11.575,.247,.397,stone,S.granite);
      b.box(0,H-4.566,.044,11.474,.234,.198,stone,S.granite);
      for(const x of [-3.584,0,3.584])opening(b,x,H-2.29,1.396,2.52,detail);
    });
    wing(-5.601,-32.427,38.349,12.271,2.764,0xd17a4f,.019);
    wing(-34.531,-39.376,32.717,10.725,2.178,0xb4795b);
    wing(-46.253,-22.65,11.233,43.58,2.512,0xdc805a);
    wing(-22.089,-55.243,10.161,41.131,2.331,0xc9774b);
    wing(-4.352,-73.721,45.263,10.876,2.476,0xd97850,.021);
    wing(5.849,-101.86,17.908,44.693,3.882,0xd67547,.081,H+3.473);
    wing(6.142,-126.923,17.31,13.469,3.116,0xd07f5a,.028,H+3.469);
    wing(18.113,-95.721,13.374,6.753,1.302,0xdc7a4c,.03,H+1.23);
    wing(-32.882,3.982,29.469,5.293,1.197,0xd97952,-.193,3.029);
    if(detail){
      // Solar arrays sit on the south slopes of the two long cloister wings,
      // each panel parallel to its roof plane on four short standoffs.
      const arrayWing=(cx,cz,w,d,rise,ang,px0,pz0)=>{
        const th=Math.atan2(rise,d*.5),sn=Math.sin(th),cs=Math.cos(th);
        b.in(cx,H,cz,ang,()=>{
          for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
            const px=px0+i*5.027,pz=pz0+j*1.70,py=rise*(1-pz/(d*.5))+.062;
            const hw=2.235,hs=.79;
            const A=[px-hw,py+hs*sn,pz-hs*cs],B=[px+hw,py+hs*sn,pz-hs*cs],
                  C=[px+hw,py-hs*sn,pz+hs*cs],D=[px-hw,py-hs*sn,pz+hs*cs];
            b.face(A,D,C,B,0x38445b);
            b.beam(A,B,.055,.05,0x8f9699);b.beam(D,C,.055,.05,0x8f9699);
            for(const [sx,sz] of [[-hw+.22,-hs+.16],[hw-.22,-hs+.16],[-hw+.22,hs-.16],[hw-.22,hs-.16]]){
              const zz=pz+sz,yy=rise*(1-zz/(d*.5));
              b.box(px+sx,yy+.036,zz,.095,.085,.095,0x2a3238);
            }
          }
        });
      };
      arrayWing(-5.601,-32.427,38.349,12.271,2.764,.019,.75,1.15);
      arrayWing(-4.352,-73.721,45.263,10.876,2.476,.021,1.68,.72);
      cross(b,5.546,H+6.486,-132.854,1.886,stone);
      for(let s of sides)b.box(5.675+s*6.107,H+3.471,-120.19,.603,1.753,.794,stone);
    }
    if(detail>2){
      // Box parterres and the central stone font in the two courtyards.
      for(const [u,v,R] of [[-2.87,-53.79,9.456],[1.149,-19.038,4.437]]){
        const y=ground(b,w,u,v);
        b.in(u,y,v,0,()=>{
          for(let j=0;j<4;j++)b.in(0,0,0,j*Math.PI*.5,()=>{
            b.box(0,.202,-R,R*2,.511,.612,0x43623a);
            b.box(0,.195,-R*.414,.453,.492,R*.569,0x52733c);
          });
          b.cyl(0,.137,0,R*.237,R*.252,.314,stone,16);
          b.cyl(0,.307,0,R*.184,R*.188,.061,0x658882,16);
          b.lathe(0,.301,0,[[0,.289],[.879,.14],[1.011,.533],[1.217,.236]],stone,10);
        });
      }
    }
  });
}

function convent(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0));
  const H=8.336;
  horizontal(b,h.rings,h.ground+2.818,0x806b57,S.roof);
  chapelRoofs(b,w,h,H,detail);
  sidesOf(b,h,(d,i,x,z,inner)=>{
    const south=!inner&&i>=46&&i<62;
    const high=!inner&&i>=14&&i<=22;
    const top=south?3.022:high?H+3.589:!inner&&(i===24||i===26||i===28)?H+1.273:H;
    const lo=Math.min(-5.586,ground(b,w,0)-1.053);
    if(south){
      rock(b,d,lo,top,detail,i);
      if(i===48&&detail){
        b.box(0,top-.134,-.428,d+.138,.283,.639,stone,S.granite);
        b.box(-d*.322,top-.043,-.119,1.56,.226,.609,0xa69683);
      }
      return;
    }
    b.panel(0,(lo+top)*.5,0,d+.018,top-lo,stucco,S.stucco,d/3.82,(top-lo)/3.82);
    if(d>1.3)b.box(0,top-.149,.073,d+.162,.257,.388,stone,S.granite);
    if(!detail&&inner)return;
    if(inner){cloister(b,d,top,Math.max(0,detail-1),inner===2);return}
    const y=ground(b,w,0);
    if(d<1.46)return;
    const lowY=top-4.556;
    b.panel(0,(lo+lowY)*.5,.021,d+.014,lowY-lo,0xe6e1d4,S.stucco,d/3.716,(lowY-lo)/3.716);
    b.box(0,lowY,.049,d+.088,.193,.266,stone);
    b.panel(0,(lo+y+.564)*.5,.046,d+.006,y+.564-lo,stone,S.granite,d/3.31,1.417);
    for(let s of sides)b.box(s*(d*.5-.155),(y+top)*.5,.073,.301,top-y,.176,stone,S.granite);
    if(i===34)b.in(-13.752,0,0,0,()=>portico(b,top,detail));
    const n=Math.max(1,Math.floor(d/3.781));
    for(let j=0;j<n;j++){
      const u=(j+.5-n*.5)*d/n;
      if(d<2.541||i===34&&Math.abs(u+13.752)<5.711)continue;
      if(!detail){
        b.panel(u,top-2.421,.048,1.452,2.658,0x7d817a,S.sash);
        b.panel(u,top-6.913,.049,1.392,2.038,0x515e5c,S.darkWindow);
        continue;
      }
      opening(b,u,top-2.388,1.482,2.739,detail);
      const base=ground(b,w,u);
      if(lowY-base>2.219)opening(b,u,Math.max(base+1.833,top-6.951),1.324,Math.min(1.989,lowY-base-.356),detail,true);
    }
    if(i===34&&detail>1){
      for(const u of [40.421,31.797,1.644,-23.254]){
        const v=1.557,[X,,Z]=b.xyz(u,0,v);
        if(w.paving.typeAt(X,Z)>=0)continue;
        const Y=ground(b,w,u,v);
        b.cyl(u,Y+1.861,v,.087,.134,3.892,0x604e40,7);
        shrub(b,u,Y+4.621,v,1.316,4.117,0x395433,3);
      }
    }
  });
}

function gardenHouse(b,w,h,lod,low,compact,house){
  house(b,w,h,3,low,compact);
  const H=h.height;
  sidesOf(b,h,(d,i)=>{
    const n=Math.floor(d/3.57);
    b.panel(0,H*.513,.021,d,H*.982,stucco,S.stucco,d/3.533,H/3.53);
    b.box(0,H-.091,0,d+.088,.221,.378,stone);
    for(let j=0;j<n;j++)for(let f=0;f<3;f++)opening(b,(j+.5-n*.5)*d/n,H-1.719-f*2.761,1.173,1.605,lod<1?1:0,f===2);
  });
}

function terrace(b,w,h,lod){
  const y=h.ground+.342;
  horizontal(b,h.rings,y,0x718445,S.grass);
  sidesOf(b,h,(d,i)=>{
    b.panel(0,-.418,0,d+.031,1.572,0x827561,S.stone,d/2.783,.782);
    if((i===4||i===8)&&lod<3){
      b.box(0,.271,-.081,d+.037,.727,.252,stone,S.stone);
      for(let j=0;j<Math.ceil(d/2);j++)
        shrub(b,-d*.5+.887+j*1.963,.965,-1.233,1.284,.872,j%2?0x4d713e:0x56753d,1);
    }
  });
}

function canopiedCourt(b,w){
  const {x,z,a,width:W,depth:D}=HALL;
  const Y=w.height(x,z);
  b.in(x,Y,z,a,()=>{
    const edge=W*.5+.206,end=D*.5+.076,H=8.633,peak=10.869;
    for(let s of sides){
      b.face([0,peak,-end],[0,peak,end],[s*edge,H,end],[s*edge,H,-end],s===-1?0x717e8b:0x83909c,S.stone,[0,0,0,D/5.833,W/10,D/5.833,W/10,0]);
      b.box(s*edge,H-.157,0,.24,.359,D+.233,0xced0cc);
      b.box(s*edge,H-1.41,0,.124,2.316,D-.151,0x667885);
      b.box(0,H-.147,s*end,W+.491,.277,.327,0xd1d0c7);
      b.in(0,0,s*end,0,()=>b.poly([[-edge,H],[edge,H],[0,peak]],0,.156,0x9ca5a6,S.stone));
      for(let i=0;i<7;i++){
        const X=s*(W*.5-.164),Z=(i-3)*(D-.36)/6,g=ground(b,w,X,Z)-.196;
        b.box(X,(H+g)*.5,Z,.291,H-g,.353,0x919ba1);
        b.beam([X,H-.339,Z],[0,peak-.117,Z],.181,.312,0xb6b8af);
        b.beam([X,H-2.128,Z],[X*.729,H+.178,Z],.157,.179,0xc0c2b9);
        b.box(X,g+.219,Z,.46,.751,.512,granite,S.granite);
      }
    }
    for(let i=0;i<13;i++)b.box(0,peak-.042,(i-6)*3.317,.442,.164,2.928,0xc3c4bd);
    // The survey ring has a rounded north end over the secondary court.
    const C=-end-8.422,R=W*.5;
    b.box(0,H-.11,C+4.194,W,.311,8.483,0x8b96a1,S.stone);
    for(let i=0;i<24;i++){
      const point=(k,y)=>[Math.cos(k*Math.PI/24)*R,y,C-Math.sin(k*Math.PI/24)*R];
      b.tri([0,H,C],point(i,H),point(i+1,H),0x8b96a1);
      b.face(point(i,H),point(i,H-1.156),point(i+1,H-1.156),point(i+1,H),0xc1c4c0);
    }
  });
}

function hallEdge(b,w,h,lod){
  // The mapped L is the ledge between the side of the covered court and
  // the south enclosure, not a row of houses.
  horizontal(b,h.rings,h.ground+.341,0x7b8751,S.grass);
  sidesOf(b,h,(d,i)=>{
    b.panel(0,-1.865,0,d+.013,4.413,0x817462,S.stone,d/3.248,1.12);
    if(lod<2&&i===6)rail(b,0,.393,-.071,d,1.315,1,ink,1);
  });
}

export function airosa(w,sites){
  mount(w,5441752,2,11.852,true,convent);
  const h=mount(w,365912461,3,9.082,true,gardenHouse);
  if(h)h.style={color:stucco,trim:stone,roof:tile,shop:-1};
  mount(w,[-30.9,564.5],1,.777,false,terrace);
  mount(w,[-192.3,589.2],1,3.81,false,hallEdge);
  sites.push({x:-190,z:617,r:263,fn:enclosure},{x:HALL.x,z:HALL.z,r:288,fn:canopiedCourt});
}

