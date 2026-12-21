import {TAU,rng,extents,pointInRing,dSegment2} from '../core/math.js';
import {Spatial} from '../world/spatial.js';
import {S} from '../render/surfaces.js';
import {italic,words} from '../render/lettering.js';
import {gridCut} from './streets.js';
import {stem,clump} from './foliage.js';
import {parasol} from './props.js';
import {h7Sign} from './wayfinding.js';
import {angle,origin,blocks,entranceWall,lanes,fenceRuns,parking,stride,courts,terraces,
  sportsFences,floodlights,ringSigns,streetSigns,zebras,pathLights,courtBeds,bust,spine,shuttleBay,
  northShelter,noEntry,infineonFrame,infineonAngle,parkingSigns,evolutisCrossing,pergola,pergolaPosts,
  recyclingBank,conferenceCrossing,hydrants,infineonArrow} from '../world/sites/tecmaia.js';
import {criticalFrame,criticalAngle,yardHedges,yardSign} from '../world/sites/critical.js';
import {grade,step,left,right,back,front} from '../world/sites/tecmaiaTerrain.js';

const asphalt=0x575e62,paint=0xeee9d9,white=0xf9f8ef,grey=0x929692,concrete=0xc4c3b9,iron=0x384849,steelGrey=0x859391,
  teal=0x03787b,navy=0x182e3b,pi=Math.PI,both=[-1,1];

// Clip even the paint to the triangles of the hillside. Sampling only the
// corners of a parking row would bury it where the slope changes.
function pave(b,points,y,color,tex=0,pitch=4){
  const c=Math.cos(angle),s=Math.sin(angle);
  const ox=(b.oX-origin)*c+b.oZ*s,oz=b.oZ*c-(b.oX-origin)*s;
  const C=b.cs*c+b.sn*s,S=b.sn*c-b.cs*s;
  const ring=points.map(([x,z])=>{
    const u=ox+x*C-z*S,v=oz+x*S+z*C;
    return [u,v,u+v];
  });
  if(b.paved && tex && tex!==S.grass){
    const p=ring.flatMap(([u,v])=>[u,v]),bounds=extents(p);
    b.paved.add({...bounds,p},bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ);
  }
  gridCut(ring,0,step,poly=>{
    const uv=[],p=[];
    for(const [u,v] of poly){
      const x=(u-ox)*C+(v-oz)*S,z=(v-oz)*C-(u-ox)*S;
      p.push([x,grade(u,v)+y-b.oY,z]);
      uv.push(x/pitch,-z/pitch);
    }
    if(p.length===4)b.face(...p,color,tex,uv);
    else for(let i=2;i<p.length;i++){
      b.tri(p[0],p[i-1],p[i],color,tex,[uv[0],uv[1],...uv.slice(i*2-2,i*2+2)]);
    }
  });
}
function patch(b,x,z,w,d,y,c,tex,pitch){
  const u=w/2,v=d/2;
  pave(b,[[x-u,z+v],[x+u,z+v],[x+u,z-v],[x-u,z-v]],y,c,tex,pitch);
}
function segments(b,path,draw){
  for(let i=2;i<path.length;i+=2){
    const x=path[i-2],z=path[i-1],dx=path[i]-x,dz=path[i+1]-z;
    b.in(x,0,z,Math.atan2(dz,dx),()=>draw(Math.hypot(dx,dz),i,t=>grade(x+t*dx,z+t*dz)));
  }
}
function disc(b,x,z,r,y,c,tex,n=24){
  const ring=[];
  for(let i=0;i<n;i++)ring.push([x+Math.cos(i*TAU/n)*r,z-Math.sin(i*TAU/n)*r]);
  pave(b,ring,y,c,tex);
}
// Draw each glyph on the local slope. The top of the letters faces -Z.
function roadText(b,x,z,a,width,height,text,tracking){
  b.in(x,0,z,a,()=>{
    const surface=(u,v)=>{
      const [X,,Z]=b.xyz(u,0,v),dx=X-origin,c=Math.cos(angle),s=Math.sin(angle);
      return [u,grade(dx*c+Z*s,Z*c-dx*s)+.071,v];
    };
    words({panel(u,v,_,w,h,col,tex,U,V,p,q){
      b.face(surface(u-w/2,-v+h/2),surface(u+w/2,-v+h/2),
        surface(u+w/2,-v-h/2),surface(u-w/2,-v-h/2),col,tex,[p,q,p+U,q,p+U,q+V,p,q+V]);
    }},0,0,0,width,height,text,paint,1,tracking);
  });
}
function avenue(b){
  for(const [name,width,path,kind=4,oneWay] of lanes){
    const walk=kind===8;
    segments(b,path,(len,i)=>{
      if(walk){
        patch(b,len/2,0,len+.8,width+.27,.031,grey);
        const stone=path===lanes[15][2]||path===lanes[16][2]||path===lanes[17][2];
        patch(b,len/2,0,len+.77,width,.036,0xe0dacf,stone?S.slabs:S.calçada,2.4);
      }else{
        const q=width/2;
        // The wider underlay joins at intersections below the asphalt.
        patch(b,len/2,0,len+2.6,width+3.73,.039,concrete,S.sidewalk,3.8);
        patch(b,len/2,0,len+1.9,width+.47,.045,0xaaa79c);
        patch(b,len/2,0,len+1.52,width,.051,asphalt,S.asphalt,3.7);
        if(i===2)disc(b,0,0,q,.052,asphalt,S.asphalt,12);
        disc(b,len,0,q,.052,asphalt,S.asphalt,12);
        if(kind!==4||len<(oneWay?12:9)||oneWay===1)return;
        for(let x=4.8;x<len-3.1;x+=5.82)patch(b,x,0,2.36,.119,.062,paint);
        if(!oneWay&&name===spine)for(const s of both)patch(b,len/2,s*(q-.23),len-7.5,.117,.062,paint);
      }
    });
  }
  for(const [x,z,a] of zebras){
    b.in(x,0,z,a,()=>{
      for(let j=-3;j<=3;j++)patch(b,j*.914,0,.486,3.02,.066,paint);
    });
  }
  for(const [x,z,a,count=1] of [[11,119,0],[11,74,0,2],[-11,39,pi,2],[-9.5,-82,pi,2],[-.5,-85,0,2],
    [-78,-60,-pi/2],[86,13.2,pi/2+.408],[60,132,pi/2]]){
    b.in(x,0,z,a,()=>{
      for(let lane=0;lane<count;lane++)b.in(-lane*3.02,0,0,0,()=>{
        patch(b,1.51,0,.22,2.8,.064,paint);
        pave(b,[[.92,-1],[2.1,-1],[1.51,-2.61]],.064,paint);
      });
    });
  }
  // Splitter beds stop short of the painted crossings and the two turns.
  for(const [start,end] of [[-99,-65],[-55,-43],[-29,-16]]){
    for(const [width,h,col,tex] of [[2.93,.057,concrete,S.slabs],[2.43,.064,0x809749,S.grass]]){
      patch(b,-5,(start+end)/2,width,end-start,h,col,tex);
      for(const z of [start,end])disc(b,-5,z,width/2,h,col,tex);
    }
  }
  patch(b,4,-60,.38,6.38,.064,paint);
  for(const s of both)roadText(b,4.89,-60+s*1.55,-pi/2,2.38,.92,'STOP',1);
  patch(b,-14,-58.4,.38,3.15,.064,paint);
  // Recessed bus bay and zigzag marking west of the north crossing.
  patch(b,-13.6,-22.3,3.65,15.4,.053,asphalt,S.asphalt);
  patch(b,-16.55,-22.3,2.24,15.5,.044,concrete,S.slabs);
  for(let i=0;i<6;i++)b.in(-13.78,0,-28.3+i*2.35,i%2?.74:-.74,()=>patch(b,0,0,.125,3.25,.065,paint));
  for(const [x,z,n,a] of parking)b.in(x,0,z,a,()=>{
    const cx=(n-1)*stride/2;
    patch(b,cx,0,n*stride,5.63,.046,0x757b7c,S.interlock,3.1);
    for(let i=0;i<=n;i++)patch(b,(i-.5)*stride,0,.088,5.08,.059,paint);
    patch(b,cx,2.46,n*stride,.085,.059,paint);
  });
  // The Rua do Saber parking entrance ends against the uninterrupted
  // north row. Its stop bar faces traffic leaving the court.
  patch(b,52,-7.95,.116,6.6,.062,paint);
  patch(b,50.51,-4.31,2.79,.32,.063,paint);
  // The service apron meets the Conhecimento bend alongside the pale roof.
  pave(b,[[117,141],[140,141],[155,132],[154,116],[117,116],[111,128]],.028,0x818585,S.asphalt);
  pave(b,[[137,138],[151,144],[159,144],[158,138],[149,131]],.029,0x898981,S.interlock);
  b.in(124.3,0,131.3,infineonAngle,()=>patch(b,0,0,10.8,17.1,.035,concrete,S.slabs));
  const [officeX,officeZ]=infineonFrame(0,0);
  b.in(officeX,0,officeZ,infineonAngle,()=>{
    pave(b,[[-62,52],[-43,49],[-12,47],[-12,40.5],[-43,39.5],[-57,35],[-65,42]],.031,0x858985,S.asphalt);
    patch(b,-28.5,53.8,29,13,.033,concrete,S.slabs);
    // Sliding doors behind the lawn, broad paved forecourt and low edging.
    patch(b,4.3,23.85,20.9,11.73,.034,0xcac8c0,S.interlock,2.5);
    patch(b,-.7,23.46,9.25,7.81,.042,concrete,S.slabs);
    patch(b,-.7,23.46,8.96,7.53,.048,0x72933b,S.grass);
    for(let i=0;i<13;i++)patch(b,-45+i*5.8,32.5,2.17,.104,.062,paint);
  });
  // Match the paved approach through the closed northern boundary gate.
  patch(b,-5,-108,13.8,11,.041,concrete,S.slabs);
  patch(b,-5,-108,11,11,.047,asphalt,S.asphalt);
  for(const s of both)patch(b,-5+s*2.7,-110.9,4.62,.24,.062,paint);
  // Portaria and shuttle apron.
  patch(b,12.1,147,9.3,15,.043,asphalt,S.asphalt);
  patch(b,25,141,20.87,14.01,.047,0xcecabe,S.slabs);
  const [bx,bz]=shuttleBay;
  patch(b,bx,bz,9.33,4,.055,navy,S.asphalt);
  for(const s of both)patch(b,bx,bz+1.97*s,9.44,.15,.063,0xf6c244);
  for(let i=0;i<5;i++)patch(b,19+i*.96,136.9,.44,2.9,.063,paint);
}

// White stone walk between the two low wings, with a darker inset border.
function genesisWalk(b){
  patch(b,50,58.8,61,12.6,.038,0xf6f2e9,S.slabs,1.12);
  for(const s of both)patch(b,50,55+s*1.65,60,.13,.048,grey);
  for(const [x,z,w,d] of courtBeds){
    patch(b,x,z,w+.32,d+.32,.048,concrete,S.slabs);
    patch(b,x,z,w,d,.055,0xcac6af,S.earth);
    const n=Math.floor(Math.max(w,d)/1.16);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5,u=x+(w>d?w*t:0),v=z+(w>d?0:d*t);
      clump(b,u,grade(u,v)+.4,v,.76,i%3?.49:.72,.73,[0x658237,0x4c6c30,0x869d47,0x974f38][i%4],i+39,7,4);
    }
  }
  for(const [x,z] of pathLights)b.in(x,grade(x,z),z,x>75?pi/2:pi,()=>{
    b.box(0,.39,0,.142,.76,.116,iron);
    b.box(0,.076,0,.23,.09,.21,iron);
    b.beam([0,.66,0],[0,.88,.18],.155,.23,iron);
    for(let j=-2;j<=2;j++)b.beam([j*.034,.65,.089],[j*.034,.779,.195],.014,.018,white,S.lamp);
  });
  // Bronze portrait and its cantilevered support, facing the walk.
  b.in(bust[0],grade(...bust),bust[1],.12,()=>{
    const bronze=0x557268;
    b.box(0,.52,-.216,.45,1.04,.296,iron);
    b.box(0,1.04,0,1,.21,.76,iron);
    b.box(-.365,.52,.132,.146,1.04,.39,iron);
    b.box(.02,.941,.204,.697,.036,.347,0x222e30);
    b.cyl(0,1.32,0,.27,.39,.39,bronze,11,0,0,.65);
    b.ell(0,1.5,0,.321,.122,.18,bronze,11,5);
    b.cyl(0,1.6,0,.115,.132,.21,bronze,9);
    b.ell(0,1.76,.033,.146,.204,.163,bronze,12,8);
    b.ell(0,1.66,.105,.126,.118,.108,bronze,11,6);
    for(const s of both){
      b.ell(s*.14,1.735,.015,.029,.054,.03,bronze,7,5);
      b.ell(s*.062,1.77,.165,.032,.011,.013,0x2d443d,6,4);
    }
    b.ell(0,1.73,.186,.035,.042,.049,bronze,7,5);
    for(const s of both){
      b.beam([s*.14,1.56,.127],[0,1.19,.224],.065,.044,0x49685a);
      b.ell(s*.254,1.355,.015,.11,.203,.177,bronze,9,5);
    }
  });
}

function genesisYard(b){
  const [u,v]=criticalFrame(0,0);
  b.in(u,0,v,criticalAngle,()=>{
    // Drop-off outside the three gables and the inset motorcycle bay.
    patch(b,-10.51,24.29,38.34,6.91,.042,concrete,S.slabs,3.8);
    patch(b,9.69,27.05,6.02,1.836,.054,asphalt,S.asphalt,3.7);
    for(const s of both){
      patch(b,9.69,27.05+.867*s,5.91,.108,.063,paint);
      patch(b,9.69+2.903*s,27.05,.112,1.74,.063,paint);
    }
    roadText(b,9.69,27.05,0,4.58,.86,'MOTOS',3.9);
    patch(b,19.65,23.5,9.86,5.59,.025,0x899951,S.grass,3.7);
    patch(b,15.61,23.64,4.65,5.97,.028,0xd1cdc4,S.slabs,2.4);
    for(let i=0;i<6;i++)patch(b,-25.39+5.05*i,22.64,.45,.45,.048,iron,S.ribbed,1);
    // Stone terrace with a continuous slab path under the connecting wing.
    patch(b,13,-20,9.27,8.52,.033,0xcac5b9,S.slabs,3.42);
    patch(b,14.57,-15.42,13.43,2.19,.037,concrete,S.slabs,2.48);
    // Continue the Pátio paving up to the office's rear door.
    patch(b,17.415,-13.47,1.58,1.84,.045,concrete,S.slabs,2.48);
    patch(b,32.25,-9.6,5.51,9.32,.037,concrete,S.slabs,2.48);
    patch(b,32.32,-14.32,6.17,4.28,.038,concrete,S.slabs,2.48);
    const {x,z,width}=yardSign;
    b.in(x,grade(...criticalFrame(x,z)),z,0,()=>{
      for(const s of both)b.box(s*1.21,.51,0,.072,1.35,.094,iron);
      b.box(0,1.03,0,width,.89,.124,navy);
      b.box(0,1.49,0,width+.035,.046,.16,teal);
      words(b,0,1.251,.071,2.42,.156,'↑  PÁTIO DO GÉNESIS',white,1);
      b.panel(0,1.024,.071,2.4,.011,steelGrey);
      words(b,0,.815,.071,2.43,.144,'←  Critical Manufacturing',white,1);
    });
    patch(b,11.86,37.48,10.36,5.41,.03,concrete,S.slabs,2.48);
    // The goods yard is uphill from reception on Rua do Conhecimento.
    pave(b,[[-38,-29.65],[-17.85,-29.65],[-17.85,-44.71],[-38,-36.9]],.026,0x949591,S.interlock,3.8);
    patch(b,-26.4,-30.77,17.2,2.21,.029,concrete,S.slabs,2.36);
    patch(b,-32.67,-34.42,3.94,5.12,.032,0x818586,S.interlock,2.8);
    for(const s of both)patch(b,-32.67+s*2.03,-34.42,.093,5.14,.041,paint);
    for(const [x,z,w,d] of yardHedges){
      const n=Math.ceil(Math.max(w,d)/.74);
      for(let j=0;j<n;j++){
        const k=(j+.5)/n-.5,p=x+(w>d?w*k:0),q=z+(w>d?0:d*k),y=grade(...criticalFrame(p,q));
        b.box(p,y+.143,q,w>d?w/n+.021:w,.463,d>w?d/n+.021:d,0xb7b19c,S.stone);
        clump(b,p,y+.578,q,.55,.461,.545,j%2?0x617f34:0x537336,j+201,7);
      }
    }
    for(const [x,z] of [[26.2,-14.16],[20.7,-14.02],[6.92,-16],[7.34,-24.95],[20.81,-24.65]]){
      clump(b,x,grade(...criticalFrame(x,z))+.483,z,.803,.72,.731,0x607a42,Math.round(82*x),9,4);
    }
  });

}

function sports(b){
  for(const [index,[x,z,w,d]] of courts.entries())b.in(x,grade(x,z),z,0,()=>{
    const soccer=!index,padel=index===3,u=w/2-(padel?.34:1.6),v=d/2-(padel?.34:1.62);
    patch(b,0,0,w+2,d+2,.026,concrete,S.slabs);
    patch(b,0,0,w,d,.041,soccer?0x315e44:padel?0x50825e:0x898783,soccer||padel?S.grass:S.graniteFloor);
    const line=(x,z,W,D)=>patch(b,x,z,W,D,.051,paint);
    for(const s of both){
      line(s*u,0,.089,v*2);line(0,s*v,2*u,.089);
      if(soccer){
        for(const sign of both)line(s*(u-2.27),sign*4.73,4.54,.094);
        line(s*(u-4.54),0,.09,9.46);
        for(const t of both){
          b.box(s*u,1.16,t*1.94,.127,2.25,.126,paint);
          b.beam([s*u,2.25,t*1.94],[s*(u+1),.05,t*1.94],.059,.06,steelGrey);
        }
        b.box(s*u,2.25,0,.124,.12,3.98,paint);
        for(let j=-7;j<=7;j++)b.beam([s*u,2.21,j*.246],[s*(u+1),.058,j*.246],.024,.023,paint);
      }else{
        if(!padel)line(s*(u-1.43),0,.09,v*2);
        line(0,s*(padel?6.6:7.26),2*u-(padel?0:2.86),.091);
        b.box((u+.32)*s,.62,0,.091,1.22,.09,iron);
      }
    }
    line(0,0,.095,soccer?v*2:padel?13.2:14.5);
    if(soccer){
      const xy=a=>[3.82*Math.cos(a),.048,3.82*Math.sin(a)];
      for(let i=0;i<32;i++)b.beam(xy(i*TAU/32),xy((i+1)*TAU/32),.072,.062,paint);
    }else{
      for(let i=0;i<7;i++)b.box(0,.15+i*.132,0,u*2+.6,.029,.03,iron);
      for(let x=-u;x<=u;x+=.27)b.box(x,.57,0,.021,.9,.025,iron);
      b.box(0,1.04,0,u*2+.67,.08,.063,paint);
    }
  });
  const mesh=0x45675a;
  for(const [x,z,u,v,index] of sportsFences){
    const len=Math.hypot(u-x,v-z),count=Math.ceil(len/3.3);
    b.in(x,grade(x,z),z,Math.atan2(v-z,u-x),()=>{
      const endWall=index===3&&(z===v||len<4);
      if(endWall)b.box(len/2,1.52,0,len,3,.091,0x39614a);
      else{
        for(let j=1;j<12;j++)b.panel(len/2,j*.25,0,len,.018,mesh);
        const n=Math.ceil(len/.29);
        for(let j=1;j<n;j++)b.panel(len*j/n,1.52,0,.017,2.96,mesh);
      }
      b.box(len/2,3,0,len,.055,.055,mesh);
      for(let j=0;j<=count;j++)b.box(len*j/count,1.52,0,.071,3.04,.071,iron);
    });
  }
  for(const [x,z] of floodlights)b.in(x,grade(x,z),z,0,()=>{
    b.cyl(0,4,0,.066,.094,8,steelGrey,7);
    b.box(0,7.98,0,1.52,.083,.086,steelGrey);
    for(const s of both){
      b.box(s*.48,8.14,0,.62,.24,.53,iron);
      b.box(s*.48,8.011,0,.56,.035,.47,white,S.lamp);
    }
  });
}
function roundabout(b){
  disc(b,0,0,7.7,.072,0xd5d3c7,S.slabs,48);
  disc(b,0,0,7.12,.081,0xa18b69,S.earth,48);
  for(let i=0;i<16;i++)b.in(0,0,0,i*TAU/16,()=>{
    patch(b,0,10.94,1.95,.126,.063,paint);
  });
  // Hollow give-way triangles on the two divided arms and Rua do Saber.
  for(const [x,z,a,count] of [[10.87,12.4,-.086,2],[-8.75,-14.1,pi-.152,2],[17.7,-1.62,-pi/2,1]]){
    b.in(x,0,z,a,()=>{
      for(let i=0;i<count;i++)b.in(count===1?0:i?1.5:-1.5,0,0,0,()=>{
        patch(b,0,-.8,1.45,.16,.065,paint);
        for(const s of both)b.in(.335*s,0,.08,.374*s,()=>patch(b,0,0,.16,1.98,.065,paint));
        patch(b,0,-2.16,1.86,.22,.065,paint);
      });
    });
  }
  const start=b.tex.length,r=rng(311);
  stem(b,[0,0,0],[.17,4.6,-.26],.61,.38,0x614436,10);
  for(let i=0;i<12;i++){
    const a=TAU*i/12,x=Math.sin(a),z=Math.cos(a),reach=3.54+r()*2.13,h=7.68+r()*1.25;
    const elbow=[x*reach*.52,5.31+r(),z*reach*.52];
    stem(b,[0,3.23+r(),0],elbow,.264,.155,0x5e4435);
    stem(b,elbow,[x*reach,h,z*reach],.16,.057,0x624735);
    clump(b,x*reach,h,z*reach,3.6,1.84,3.42,i%2?0x52712f:0x48652b,i,9,5);
  }
  clump(b,0,9.57,0,5.2,2.13,5.68,0x63833a,83,12,5);
  b.cutaway(start);
  for(const [x,z,yaw] of ringSigns){
    b.in(x,grade(x,z),z,yaw,()=>{
      b.cyl(0,1.11,0,.041,.046,2.22,steelGrey,7);
      b.ell(0,2.35,0,.471,.471,.058,0x285e9a,16,8);
      for(let j=0;j<3;j++){
        const a=TAU*j/3;
        b.arc(0,2.35,.07,.251,.051,.016,paint,9,.251,a-1.57,a);
        b.tri([.18*Math.cos(a),2.35+.18*Math.sin(a),.09],[.37*Math.cos(a),2.35+.37*Math.sin(a),.09],
          [.28*Math.cos(a+.42),2.35+.28*Math.sin(a+.42),.09],paint);
      }
    });
  }
}
function evolutisForecourt(b){
  b.in(evolutisCrossing[0],grade(...evolutisCrossing),evolutisCrossing[1],-pi/2,()=>h7Sign(b));
  const {x,z,width,depth}=pergola,top=grade(x,z)+2.64,timber=0x663829;
  for(let i=0;i<3;i++){
    const u=-129+i*7.88;
    patch(b,u,-66.8,1.93,1.93,.032,0xaaa79c);
    patch(b,u,-66.8,1.66,1.66,.038,0x8a7554,S.earth);
  }
  for(const [u,v] of pergolaPosts){
    const foot=grade(u,v)-.11;
    b.box(u,(top+foot)/2,v,.153,top-foot,.153,timber);
    b.box(u,foot+.29,v,.19,.56,.19,iron);
  }
  for(const s of both)b.box(x,top,z+s*depth/2,width+.51,.21,.17,timber);
  for(let i=-9;i<=9;i++)b.box(x+i*.369,top+.171,z,.12,.17,depth+.75,0x854832);
  for(const [i,[u,v]] of recyclingBank.entries())b.in(u,grade(u,v),v,0,()=>{
    b.box(0,.67,0,1.31,1.51,1.21,0x61554a);
    b.box(0,1.47,0,1.34,.12,1.24,0x463d36);
    b.box(0,1.15,.62,.94,.33,.06,[0x347457,0x345688,0xb69135][i]);
    b.panel(0,1.15,.656,.72,.125,0x202325);
  });
}
function signs(b){
  b.in(conferenceCrossing[0],grade(...conferenceCrossing),conferenceCrossing[1],0,()=>h7Sign(b));
  for(const [x,z] of hydrants)b.in(x,grade(x,z),z,0,()=>{
    const red=0xb43b32;
    b.cyl(0,.325,0,.104,.12,.69,red,10);
    for(const y of [.072,.58,.735])b.cyl(0,y,0,.145,.145,.056,red,10);
    b.cyl(0,.792,0,.055,.139,.11,red,10);
    for(const s of both){
      b.box(s*.122,.472,0,.14,.12,.123,red);
      b.box(s*.19,.472,0,.037,.14,.14,steelGrey);
    }
  });
  // The straight-ahead sign is visible on the approach. Its far limit
  // cannot be read from this side of the car park.
  const [u,v,heading]=infineonArrow;
  b.in(u,grade(u,v),v,heading,()=>{
    b.cyl(0,1.14,0,.037,.043,2.34,steelGrey,7);
    b.box(0,2.25,0,.68,.85,.047,steelGrey);
    b.panel(0,2.25,.026,.655,.825,white);
    b.panel(0,2.25,.031,.616,.788,0x184e9f);
    b.panel(0,2.179,.035,.086,.423,white);
    b.tri([-.166,2.323,.036],[.166,2.323,.036],[0,2.566,.036],white);
  });
  for(const [x,z,a] of parkingSigns)b.in(x,grade(x,z),z,a,()=>{
    b.cyl(0,1.18,0,.038,.045,2.38,steelGrey,7);
    b.box(0,2.36,0,.65,.854,.06,steelGrey);
    b.panel(0,2.36,.032,.618,.82,white);
    b.panel(0,2.36,.035,.583,.785,0x134396);
    words(b,0,2.36,.04,.48,.595,'P',white,1);
  });
  const stop=northShelter;
  b.in(stop.x,grade(stop.x,stop.z),stop.z,-pi/2,()=>{
    b.box(0,2.68,0,stop.depth+.25,.16,stop.width+.28,steelGrey);
    b.box(0,2.57,.82,stop.depth,.11,.08,iron);
    b.box(0,2.55,0,4.69,.06,.24,white,S.lamp);
    b.box(0,.52,-.39,4.2,.11,.62,iron);
    for(const s of both){
      b.box(s*1.78,.18,-.39,.11,.68,.44,iron);
      b.box(s*3.1,1.31,0,.08,2.6,1.69,steelGrey);
      b.box(s*3.1,1.38,.06,.09,1.91,1.5,0x557886,S.glass);
    }
    for(let i=-1;i<=1;i++)b.box(i*2.05,1.23,-.78,2.01,2.78,.073,0x567179,S.glass);
    for(const x of [-3.1,-1.03,1.03,3.1])b.box(x,1.13,-.78,.105,3.04,.115,iron);
  });
  b.in(noEntry[0],grade(...noEntry),noEntry[1],pi/2,()=>{
    b.cyl(0,1.15,0,.04,.055,2.32,steelGrey,7);
    b.ell(0,2.39,0,.45,.45,.051,white,20,8);
    b.ell(0,2.39,.025,.42,.42,.049,0xd53529,20,8);
    b.panel(0,2.39,.078,.63,.155,white);
  });
  const {x,z,width:w,depth:d,height:h}=entranceWall;
  b.in(x,grade(x,z),z,0,()=>{
    const face=d/2+.033;
    b.box(0,h/2-.23,0,w,h+.46,d,0xa39b91,S.stucco,3.2);
    b.box(0,h+.012,0,w+.04,.42,d+.03,white);
    b.box(0,h+.235,0,w+.08,.06,d+.06,steelGrey);
    for(let i=-4;i<=4;i++)b.panel(i*w/9,1.46,face-.024,.016,3.03,0x948e83);
    // The lower-case name and tilted sweep face Rua Eng. Frederico Ulrich.
    words(b,-3.69,1.96,face,5.25,1.23,'tecmaia',0x542a21,italic,.6);
    const arc=t=>[-1.24+1.13*Math.cos(t)-.44*Math.sin(t),1.51+.87*Math.cos(t)+.54*Math.sin(t),face];
    for(let i=0;i<24;i++)b.beam(arc(-3.48+i*.21),arc(-3.27+i*.21),.061+.12*Math.sin(i*pi/24),.081,iron);
    b.ell(.09,2.84,face,.229,.229,.063,iron,14,7);
  });
  b.in(19,grade(19,111),111,0,()=>{
    b.box(0,2.48,0,3.75,4.93,.74,navy);
    b.box(-1.75,2.48,.382,.23,4.93,.091,teal);
    b.box(0,4.45,0,3.77,.94,.79,teal);
    words(b,0,4.5,.407,3.37,.56,'TECMAIA',paint,1,1);
    words(b,.1,3.65,.39,3.07,.136,'PARQUE DE CIÊNCIA E TECNOLOGIA',paint);
    for(const [i,t] of ['↑  MATCHPOINT','↑  BUSINESS CENTER','→  GÉNESIS','→  CRITICAL','→  INFINEON'].entries()){
      b.panel(.09,3.27-i*.592,.393,3.12,.025,0x778686);
      words(b,.08,2.98-i*.592,.405,2.97,.223,t,white);
    }
    b.box(0,.06,0,4.2,.58,1.49,concrete);
  });
  for(const [x,z,a,name] of streetSigns){
    b.in(x,grade(x,z)+.04,z,a,()=>{
      b.cyl(0,1.33,0,.036,.048,2.74,steelGrey,6);
      b.box(0,2.59,0,3.36,.57,.119,teal);
      words(b,0,2.6,.069,3.11,.26,name,white,1);
    });
  }
}
function fence(b){
  const first=b.tex.length;
  for(const path of fenceRuns)segments(b,path,(len,_,height)=>{
    const n=Math.ceil(len/2.98);
    for(let i=0;i<n;i++){
      const x=i*len/n,u=(i+1)*len/n,y=height(i/n),v=height((i+1)/n);
      b.beam([x,y+.18,0],[u,v+.18,0],.72,.25,0xb3aea3,S.stone);
      for(const h of [.59,1.28,1.97])b.beam([x,y+h,0],[u,v+h,0],.063,.078,iron);
      b.box(x,y+1.12,0,.109,1.97,.126,iron);
      for(let k=1;k<6;k++)b.panel((i+k/6)*len/n,y+(v-y)*k/6+1.24,0,.039,1.53,iron);
    }
  });
  for(const s of both)b.in(-5+s*2.78,grade(-5+s*2.78,-113),-113,0,()=>{
    b.box(s*2.83,1.12,0,.24,2.43,.34,steelGrey);
    for(const h of [.38,2.12])b.box(0,h,0,5.55,.105,.17,iron);
    b.beam([-s*2.74,.38,.07],[s*2.74,2.12,.07],.082,.086,steelGrey);
  });
  b.cutaway(first);
}
export function grounds(b){
  const paved=b.paved=new Spatial();
  for(const {id,x,z,a,width,depth,hall} of blocks)b.in(x,0,z,a,()=>{
    const extra=id.endsWith('Shed')?.58:hall?2:6.6;
    patch(b,0,0,width+extra,depth+extra,.021,0xd4cfc1,S.slabs,3.7);
  });
  for(const x of [-55,42,126])patch(b,x,-68.5,73,11.44,.024,0xcac1ae,S.interlock);
  patch(b,-123,-69,37,14,.024,concrete,S.slabs);
  evolutisForecourt(b);
  patch(b,-47,45,44,21,.041,0xc0b9ab,S.graniteFloor,5.6);
  for(let i=0;i<=7;i++)patch(b,-68.5+i*6.14,45,.28,21,.046,0xe3dece);
  for(const z of [37.4,43.2,49,54.8])patch(b,-47,z,44,.28,.046,0xe3dece);
  patch(b,11.7,148.8,12.23,17,.048,0xc1b8aa,S.interlock,2.9);
  patch(b,24.6,153.16,13.63,3.09,.043,0x899751,S.grass);
  patch(b,54,79,80,54,.024,0xdcd9ca,S.slabs,1.12);
  avenue(b);genesisWalk(b);genesisYard(b);sports(b);signs(b);fence(b);
  roundabout(b);
  for(const [x,z] of terraces)parasol(b,x,grade(x,z)+.04,z,0xf9f4e8,1.76);
  delete b.paved;
  const c=Math.cos(angle),s=Math.sin(angle);
  return (x,z,radius)=>{
    const u=(x-origin)*c+z*s,v=z*c-(x-origin)*s;
    for(const {p} of paved.query(u,v,radius)){
      if(pointInRing(u,v,p))return false;
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if(dSegment2(u,v,p[j],p[j+1],p[i],p[i+1])<=radius*radius)return false;
      }
    }
    return true;
  };
}

// Extend the boundary rows to the horizon without tessellating kilometres
// of empty background. The playable surface has one vertex per grid sample.
function hillside(b){
  const cols=(right-left)/step+3,rows=(front-back)/step+3;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=!i?-4000:i===cols-1?4000:left+(i-1)*step;
    const z=!j?-4000:j===rows-1?4000:back+(j-1)*step;
    const dx=(grade(x-step,z)-grade(x+step,z))/(2*step);
    const dz=(grade(x,z-step)-grade(x,z+step))/(2*step);
    const k=1/Math.hypot(dx,1,dz),n=b.tex.length;
    b.vert(x,grade(x,z)+.012,z,dx*k,k,dz*k,0x91a656,x/5.1,z/5.1,S.grass);
    if(i&&j)b.index.push(n-cols-1,n-1,n-cols,n-cols,n-1,n);
  }
}

// Low-detail scenery outside the park. These streets and industrial lots
// have no nodes or destinations in the playable network.
function perimeterRoads(b){
  for(const path of [[-690,235,-211,185,-81,163,27,161,192,159,378,150,424,125,640,123],
    [-640,-196,-330,-192,-175,-125,-160,-122,421,-119,660,-119],
    [-181,-125,-182,75,-173,105,-166,177],[-69,163,-69,92],
    [11,153,11,174,17,278,416,271],[-5,-121,-5,-111],[199,40,340,102,396,127,406,136]]){
    segments(b,path,len=>{
      patch(b,len/2,0,len+3,14,.023,concrete,S.slabs);
      patch(b,len/2,0,len+2.6,9.4,.032,asphalt,S.asphalt);
      for(let i=1;i<len;i+=8)patch(b,i,0,3.68,.17,.047,paint);
    });
  }
  disc(b,189,35,10.98,.034,asphalt,S.asphalt);
  disc(b,189,35,6.32,.041,concrete,S.slabs);
  disc(b,189,35,5.51,.049,0x809144,S.grass);
}
function neighbours(b){
  patch(b,61,177,49,17,.022,grey,S.interlock,4);
  patch(b,-73,217,58,54,.022,0x928977,S.earth,4);
  patch(b,-104,154,124,10,.022,grey,S.interlock,4);
  b.in(274,0,63,.414,()=>patch(b,0,0,130,12,.022,grey,S.interlock,4));
  // The roofline steps down along Rua Engenheiro Sabino Marques.
  const a=.414;
  for(let i=0;i<10;i++){
    const x=221.1+11.85*i,z=31.6+5.21*i,d=8.2+i*4.86;
    b.in(x,grade(x,z),z,a,()=>{
      const h=7.1+(i%3)*.52;
      b.box(0,h/2-1.6,-d/2,12.95,h+3.2,d,0xcac9c2,S.ribbed,4);
      b.box(0,h,-d/2,12.98,.23,d+.25,i%2?0xa5aaab:0xbfc4c1);
      b.panel(-2.09,2.1,.063,5.49,4.52,0x797e7e,S.blind);
      b.panel(3.54,3.07,.063,3.62,1.98,0x486873,S.glass);
      b.box(0,h-.19,.095,12.96,.52,.33,iron);
    });
  }
  // Near the entrance the staggered JOM halls, solar roof across the
  // road and three white storage tanks break up the warehouse skyline.
  for(const [x,z,w,d,h] of [
    [-148,121,32,58,8],[-105,119,40,60,8],[-25.5,128,53,42,8.34],
    [-26,100,26,14.2,7.23],[-45,95,20,24,7.49],[-21,182,24,22,6.58],
    [61,219,43,76,11.31],[142,222,25,64,7.7],[235,204,82,50,9.3],
    [-143,-174,70,71,7.59],[-88,-154,31,37,8.71],[-30,-196,53,117,8.16],
    [72,-161,59,39,9.1],[291,-37,41,88,9.5],[357,-44,59,93,13.07]
  ]){
    const south=z>160,solar=x===61,jom=x===-25.5;
    b.in(x,grade(x,z),z,south?pi:0,()=>{
      b.box(0,h/2-2,0,w,h+4,d,solar?0x797f80:0xc9c9c4,S.ribbed,5.4);
      b.box(0,h,0,w+.57,.37,d+.57,0xd7d8d1);
      const spans=Math.ceil(w/12),pitch=w/spans;
      for(let j=0;j<spans;j++){
        const u=(j+.5)*pitch-w/2;
        b.box(u,h+.226,0,pitch-.43,.22,d-.78,solar?0x414f5d:j%2?0xcdcec8:0xb4bdbe,solar?S.solar:S.ribbed,4);
        b.panel(u,2.39,d/2+.065,pitch*.58,5.3,solar?0x345464:0x708287,solar?S.glass:S.blind);
      }
      b.box(0,h-1.29,d/2+.07,w,1.47,.31,0x596875);
      if(solar||jom){
        b.box(0,h-.44,d/2+.26,16.9,3.15,.42,solar?iron:0xa93f31);
        words(b,0,h-.46,d/2+.492,13.28,1.88,solar?'PROZIS':'JOM',white,1,1);
      }
      if(jom)b.in(w/2,0,0,-pi/2,()=>{
        for(let i=-3;i<=3;i++){
          b.box(6*i,5.95,.069,5.57,1.24,.15,steelGrey);
          for(let j=-1;j<=1;j++)b.panel(6*i+j*1.83,5.96,.156,1.77,1.1,0x395359,S.glass);
          b.box(6*i+2.94,3.35,.122,.161,9.78,.207,white);
        }
      });
    });
  }
  for(let i=0;i<6;i++){
    const z=110+i*6.79,y=grade(4.37,z);
    stem(b,[4.37,y-.2,z],[4.37,y+5.23,z],.18,.114,0x5c4236);
    clump(b,4.37,y+4.82,z,2.4,3.14+i%3*.56,2.9,0x537239,56+i,8,5);
  }
  for(const [u,v] of [[-85,205],[-61,205],[-73,227]])b.in(u,grade(u,v),v,0,()=>{
    b.cyl(0,4.2,0,10.92,10.92,11.6,0xb7b9b8,24);
    b.cyl(0,10.41,0,2.35,11.07,.96,white,24);
    for(let i=0;i<4;i++)b.cyl(0,1.6+i*2.7,0,11.06,11.06,.18,white,24);
  });
  const r=rng(232);
  for(const [x,z,w,d,n] of [[184,-169,146,69,55],[-225,48,37,111,19],[349,119,56,17,8],[111,210,28,63,12]]){
    for(let i=0;i<n;i++){
      const u=x+(r()-.5)*w,v=z+(r()-.5)*d,y=grade(u,v),h=7+r()*8;
      stem(b,[u,y-.3,v],[u,y+h*.68,v],.32,.18,0x584236);
      clump(b,u,y+h*.68,v,5.86,h*.51,5.64,i%2?0x466433:0x607a3b,i+170,6);
    }
  }
}
export function surroundings(b){
  hillside(b);perimeterRoads(b);neighbours(b);
  const r=rng(2134);
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    if(i>=-2&&i<=2&&j>=-2&&j<=2||i===3&&Math.abs(j)<=1)continue;
    const x=i*113+52,z=j*110;
    if(r()<.34){
      for(let k=0;k<8;k++){
        const u=x+r()*80-40,v=z+r()*81-40;
        clump(b,u,grade(u,v)+4,v,9,6.5+r()*7,8,0x526d3e,i*64+j+k,6);
      }
      continue;
    }
    const h=7+r()*8,w=49+39*r(),d=48+r()*31;
    b.in(x,grade(x,z),z,j>0?pi:0,()=>{
      b.box(0,-1.47,0,w+2,3,d+2,grey,S.stone);
      b.box(0,h/2,0,w,h,d,r()<.5?0xc1bcb3:0x919ba2,S.ribbed,6);
      b.box(0,h,0,w+.8,.37,d+.8,0xd0cec5);
      b.box(0,h-.84,0,w+.24,.89,d+.26,[teal,0x99473b,0x384b65,white][Math.floor(r()*4)]);
      for(let k=-2;k<=2;k++)b.panel(k*8.01,2.5,d/2+.02,4,5,0x4d565d,S.blind);
    });
  }
  for(let i=0;i<98;i++){
    const a=i/98*TAU,d=870+r()*970;
    b.ell(Math.sin(a)*d,-43,Math.cos(a)*d,440,90+r()*82,397,0x647f59,8,5);
  }
}
