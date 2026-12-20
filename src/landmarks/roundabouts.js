// Roundabout islands across Braga.
//
// Geometry and planting follow the 2024/2025 Mapillary street panoramas,
// aerial photography and OpenStreetMap footprints: flower carpets and
// billboards at the two Rua Cidade do Porto roundabouts, daffodil drifts at
// Maximinos, the red tulip border at the Lions roundabout, the cedar grove
// at Largo de Infías, the plane trees at São João da Ponte, the palms and
// stone slab at Associação Jurídica, the hedge and flags at Ibero-Americana,
// and the wrong-paved traffic islands restored to grass.
//
// The island cap is drawn just above the existing ground/paving so each
// site can be rebuilt without regenerating the packed paving tiles.
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,mix,clamp,rng} from '../core/math.js';
import {blossom,broadleaf,clump,sprays,stem} from '../scenery/foliage.js';
import {words} from '../render/lettering.js';
import {ASPHALT,SETTS,CHANNEL,KERB} from '../world/paving.js';

const STOP=new Set([ASPHALT,SETTS,CHANNEL,KERB]);
const GRASS=0x93b258;
const DARK=0x3d5e2c;
const SOIL=0x554636;

// Sample the outer edge of the traffic island along each ray from its
// centre. The scan stops at the circulating carriageway, kerb or gutter so
// interior footpaths and misplaced aprons do not confuse the outline.
export function islandBoundary(w,cx,cz,{rays=72,maxR=48,minR=1.2,step=.3,smooth=4}={}){
  const radii=[],hits=[];
  for(let i=0;i<rays;i++){
    const a=i/rays*TAU,cs=Math.cos(a),sn=Math.sin(a);
    let r=maxR,hit=null;
    for(let d=minR;d<=maxR;d+=step){
      const x=cx+cs*d,z=cz+sn*d;
      const k=w.paving.typeAt(x,z);
      if(STOP.has(k)){r=d;hit=k;break}
    }
    radii.push(r);hits.push(hit);
  }
  // Median-filter one outlier ray (OSM kerb notches, driveway cuts), then
  // round off the straight polygon facets of the packed paving outline while
  // never expanding beyond the surveyed edge.
  let out=radii.slice();
  for(let pass=0;pass<2;pass++){
    const next=out.slice();
    for(let i=0;i<rays;i++){
      const a=out[(i+rays-1)%rays],b=out[i],c=out[(i+1)%rays];
      next[i]=Math.max(Math.min(a,b),Math.min(Math.max(a,b),c));
    }
    out=next;
  }
  if(smooth>0){
    const avg=new Array(rays);
    for(let i=0;i<rays;i++){
      let sum=0,n=0;
      for(let k=-smooth;k<=smooth;k++){sum+=out[(i+k+rays*4)%rays];n++}
      avg[i]=sum/n;
    }
    out=out.map((r,i)=>Math.min(r,avg[i]));
  }
  return {radii:out,raw:radii,hits,rays};
}

function boundaryRadiusAt(boundary,cx,cz,a){
  const t=((a%TAU)+TAU)%TAU;
  const f=t/TAU*boundary.rays;
  const i=Math.floor(f)%boundary.rays,j=(i+1)%boundary.rays;
  return mix(boundary.radii[i],boundary.radii[j],f-Math.floor(f));
}

function interiorLift(w,cx,cz,boundary){
  let top=0;
  const check=(x,z)=>{
    const r=Math.hypot(x-cx,z-cz);
    const a=Math.atan2(z-cz,x-cx);
    if(r<1||r>boundaryRadiusAt(boundary,cx,cz,a)*.94)return;
    const rise=w.floor(x,z,null)-w.height(x,z);
    if(Number.isFinite(rise)&&rise>top)top=rise;
  };
  check(cx,cz);
  for(let i=0;i<boundary.rays;i+=2){
    const a=i/boundary.rays*TAU;
    for(const f of [.22,.44,.66,.84]){
      const r=boundary.radii[i]*f;
      check(cx+Math.cos(a)*r,cz+Math.sin(a)*r);
    }
  }
  // Above the highest existing interior surface, leaving a small clearance.
  return Math.max(.045,top+.03);
}

// Build a grass cap over the island and return helpers for planting on it.
export function islandCap(b,w,cx,cz,{rays=72,maxR=48,minR=1.2,inset=.05,dome=0,color=GRASS,opacity=true,lift=null,smooth=4}={}){
  const boundary=islandBoundary(w,cx,cz,{rays,maxR,minR,smooth});
  const baseLift=lift??interiorLift(w,cx,cz,boundary);
  const radiusAtAngle=a=>Math.max(.4,boundaryRadiusAt(boundary,cx,cz,a)-inset);
  const yAt=(x,z)=>{
    const a=Math.atan2(z-cz,x-cx),d=Math.hypot(x-cx,z-cz);
    const f=clamp(d/Math.max(.5,boundaryRadiusAt(boundary,cx,cz,a)),0,1);
    return w.height(x,z)+baseLift+dome*(1-f*f);
  };
  if(opacity){
    const rings=[.16,.32,.48,.64,.8,1];
    const pts=(f,i)=>{
      const a=i/rays*TAU,r=radiusAtAngle(a)*f;
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      return [x,yAt(x,z),z];
    };
    const uv=p=>[p[0]/2.05,p[2]/2.05];
    const face=(A,B,C,D)=>{
      b.face(A,B,C,D,color,S.grass,[...uv(A),...uv(B),...uv(C),...uv(D)]);
    };
    const center=[cx,yAt(cx,cz),cz];
    for(let i=0;i<rays;i++){
      const a=pts(rings[0],i),c=pts(rings[0],(i+1)%rays);
      b.tri(center,c,a,color,S.grass,[...uv(center),...uv(c),...uv(a)]);
    }
    for(let k=0;k<rings.length-1;k++){
      for(let i=0;i<rays;i++){
        const j=(i+1)%rays;
        face(pts(rings[k],i),pts(rings[k],j),pts(rings[k+1],j),pts(rings[k+1],i));
      }
    }
  }
  return {boundary,radiusAtAngle,y:yAt,lift:baseLift};
}

// A small flower plant. With a groundcover mat the low foliage is shared
// along the bed, so only blossom heads are added.
function flower(b,x,y,z,size,head,leaf,seed,mat){
  const r=rng(seed);
  const tone=tint(leaf,.86+r()*.34);
  if(!mat)b.ell(x,y+.07+size*.11,z,size*.66,size*.32+.03,size*.66,tone,5,2,r()*TAU);
  const n=mat?1+(r()<.55?1:0):2+(r()<.4?1:0);
  const lift=mat?.19:.2;
  for(let i=0;i<n;i++){
    const a=r()*TAU,d=(i?size*.26:0);
    const c=Array.isArray(head)?head[Math.floor(r()*head.length)]:head;
    const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,py=y+lift+size*.06+r()*size*.14;
    const s=size*(.44+r()*.30);
    const petal=tint(c,.89+r()*.15),phase=r()*TAU;
    blossom(b,px,py+.17*s,pz,s,petal,phase);
  }
}

// Random blossom drift in a polar sector of the island. With mat:true a
// continuous low foliage carpet is laid first, as in municipal flower beds.
export function flowerDrift(b,cap,w,cx,cz,{
  seed=1,count=120,a0=0,a1=TAU,r0=.25,r1=.9,size=.15,
  heads=[0xf2c230,0xf6d34f],leaves=[0x4f7a2d,0x5f8b35],scale=1,mat=false,
  matSize=.44,matHeight=.26,matStep=.48
}={}){
  const rnd=rng(seed);
  if(mat){
    const av=(a)=>cap.radiusAtAngle(a);
    const midA=(a0+a1)*.5,midR=av(midA)*(r0+r1)*.5;
    const arcSpan=Math.abs(a1-a0)*midR,radSpan=(r1-r0)*av(midA);
    const na=Math.max(1,Math.ceil(arcSpan/matStep)),nr=Math.max(1,Math.ceil(radSpan/matStep));
    for(let j=0;j<nr;j++)for(let i=0;i<na;i++){
      const a=a0+(i+.5+rnd()*.55-.27)/na*(a1-a0);
      const f=r0+(j+.5+rnd()*.55-.27)/nr*(r1-r0);
      const R=cap.radiusAtAngle(a)*clamp(f,0,1);
      const x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R;
      const y=cap.y(x,z);
      const s=matSize*(.82+rnd()*.42),h=matHeight*(.78+rnd()*.38);
      const c=leaves[Math.floor(rnd()*leaves.length)];
      clump(b,x,y+h*.38,z,s,h,s*.94,tint(c,.9+rnd()*.2),seed*29+i*17+j*31,5,3);
    }
  }
  for(let i=0;i<count;i++){
    const a=mix(a0,a1,rnd());
    const f=Math.sqrt(mix(r0*r0,r1*r1,rnd()));
    const R=cap.radiusAtAngle(a)*f;
    const x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R;
    const y=cap.y(x,z);
    const s=size*scale*(.7+rnd()*.6);
    flower(b,x,y,z,s,heads[Math.floor(rnd()*heads.length)],leaves[Math.floor(rnd()*leaves.length)],seed*17+i*31,mat);
  }
}

// A continuous clipped hedge / leafy border along an arc.
export function hedgeArc(b,cap,w,cx,cz,{
  a0=0,a1=TAU,r0=.8,r1=null,step=.55,size=.45,height=.62,seed=1,
  colors=[0x3f612d,0x4a7033,0x56803a]
}={}){
  const midR=cap.radiusAtAngle((a0+a1)*.5)*(r1===null?r0:(r0+r1)*.5);
  const span=Math.abs(a1-a0)*midR;
  const n=Math.max(2,Math.ceil(span/Math.max(.2,step)));
  const rnd=rng(seed);
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,a=mix(a0,a1,t);
    const rf=(r1===null?r0:mix(r0,r1,t))*cap.radiusAtAngle(a);
    const x=cx+Math.cos(a)*rf,z=cz+Math.sin(a)*rf;
    const y=cap.y(x,z);
    const s=size*(.82+rnd()*.36),h=height*(.84+rnd()*.32);
    const c=colors[Math.floor(rnd()*colors.length)];
    clump(b,x,y+h*.42,z,s,h,s*.92,c,seed*41+i,6,4);
    for(let k=0;k<2;k++){
      const o=rnd()*TAU,rr=s*.72;
      clump(b,x+Math.cos(o)*rr*.5,y+h*.66,z+Math.sin(o)*rr*.5,s*.62,h*.62,s*.58,tint(c,1.06+rnd()*.14),seed*53+i*7+k,5,3);
    }
  }
}

// Round or irregular low bush.
export function shrub(b,x,y,z,r,h,color,seed){
  clump(b,x,y+h*.45,z,r,h,r*.94,color,seed,6,4);
  clump(b,x+r*.32,y+h*.6,z-r*.18,r*.72,h*.7,r*.68,tint(color,1.1),seed*7+1,5,3);
  clump(b,x-r*.34,y+h*.52,z+r*.2,r*.64,h*.58,r*.6,tint(color,.9),seed*13+2,5,3);
}

// Tall columnar cypress.
export function cypressTree(b,w,x,z,height=10,seed=1,color=0x355c36){
  const y=w.floor(x,z,null)+.02;
  const r=rng(seed);
  b.in(x,y,z,r()*TAU,()=>{
    stem(b,[0,-.18,0],[0,height*.82,0],.16,.055,0x5c4a3c,6);
    const c=color;
    clump(b,0,height*.3,0,height*.115,height*.32,height*.11,tint(c,.9),seed*3,6,4);
    clump(b,0,height*.53,0,height*.105,height*.3,height*.1,c,seed*5,6,4);
    clump(b,0,height*.73,0,height*.078,height*.24,height*.075,tint(c,1.06),seed*7,6,4);
    clump(b,0,height*.9,0,height*.04,height*.13,height*.039,tint(c,1.12),seed*9,5,3);
    sprays(b,0,height*.64,0,height*.11,height*.24,height*.1,tint(c,1.05),seed*11,6);
  });
}

// Wide, layered cedar-like conifer for the Infías grove.
export function cedarTree(b,w,x,z,height=14,seed=1,spread=1,color=0x37603a){
  const y=w.floor(x,z,null)+.02;
  const r=rng(seed);
  b.in(x,y,z,r()*TAU,()=>{
    stem(b,[0,-.25,0],[0,height*.74,0],.36,.12,0x5c4a3b,7);
    const tiers=5;
    for(let i=0;i<tiers;i++){
      const t=i/(tiers-1),h=height*(.2+t*.61);
      const w=spread*height*(.155-.105*t)*(.9+.2*r());
      const tone=tint(color,.9+.18*t+(r()-.5)*.1);
      clump(b,0,h,0,w,height*.16,w*.94,tone,seed*13+i*3,7,4);
      for(let k=0;k<3;k++){
        const a=r()*TAU,d=w*(.34+r()*.3);
        clump(b,Math.cos(a)*d,h-height*.035*(.4+r()),Math.sin(a)*d,w*.62,height*.11,w*.58,tint(tone,1.06),seed*17+i*5+k,5,3);
      }
      sprays(b,0,h,0,w*1.03,height*.16,w*.97,tint(tone,1.04),seed*23+i,7);
    }
    clump(b,0,height*.88,0,spread*height*.034,height*.095,spread*height*.032,tint(color,1.12),seed*29,5,3);
  });
}

// Slender poplar, used along the newer Avenida Dom João II islands.
export function poplarTree(b,w,x,z,height=12,seed=1,color=0x4f7532){
  const y=w.floor(x,z,null)+.02;
  const r=rng(seed);
  b.in(x,y,z,r()*TAU,()=>{
    stem(b,[0,-.2,0],[0,height*.77,0],.16,.065,0x645343,6);
    clump(b,0,height*.4,0,height*.128,height*.28,height*.122,tint(color,.9),seed*13,7,4);
    clump(b,0,height*.61,0,height*.14,height*.28,height*.135,color,seed*17+5,7,4);
    clump(b,0,height*.79,0,height*.095,height*.18,height*.09,tint(color,1.08),seed*19+9,6,4);
    sprays(b,0,height*.62,0,height*.135,height*.24,height*.13,tint(color,1.05),seed*23,7);
  });
}

// Planted palm: segmented, slightly curved trunk and a crown of arching fronds.
export function palmTree(b,w,x,z,height=7,seed=1,leanX=.05,leanZ=.03,fullCrown=false){
  const y=w.floor(x,z,null)+.02;
  const r=rng(seed);
  const baseA=r()*TAU;
  b.in(x,y,z,0,()=>{
    const segs=12;
    let lx=0,lz=0;
    for(let i=0;i<segs;i++){
      const t0=i/segs,t1=(i+1)/segs;
      const ax=.045*height*(leanX*Math.cos(baseA)+leanZ*Math.sin(baseA))*t0*t0;
      const az=.045*height*(leanX*Math.sin(baseA)-leanZ*Math.cos(baseA))*t0*t0;
      const bx=.045*height*(leanX*Math.cos(baseA)+leanZ*Math.sin(baseA))*t1*t1;
      const bz=.045*height*(leanX*Math.sin(baseA)-leanZ*Math.cos(baseA))*t1*t1;
      const r0=.25-.095*t0,r1=.25-.095*t1;
      b.beam([ax,height*t0,az],[bx,height*t1,bz],r0*2,r0*2,i%2?0x72563f:0x624933,6);
      lx=bx;lz=bz;
    }
    const top=[lx,height,lz];
    b.cyl(lx,height-.05,lz,.19,.24,.35,0x5b4736,8);
    const fronds=fullCrown?33:19;
    for(let j=0;j<fronds;j++){
      const a=j*TAU/fronds+baseA*.4;
      const reach=(fullCrown?3.14:1.55+height*.066)*(j%3===0?.88:1);
      const rise=.62+height*.035+(j%4)*.08;
      const droop=1.15+height*.065;
      const local=[[0,0,0],[reach*.24,rise*.82,reach*.24],[reach*.66,rise*.32,reach*.66],[reach,rise-droop*.62,reach],[reach*1.03,rise-droop,reach*1.03]]
        .map(([u,v,w])=>[lx+u*Math.cos(a)-w*Math.sin(a),height+v,lz+u*Math.sin(a)+w*Math.cos(a)]);
      for(let k=1;k<local.length;k++){
        const p=local[k-1],q=local[k];
        const width=.24*(1-.16*k);
        const sx=-Math.sin(a)*width,sz=Math.cos(a)*width;
        const mid=[(p[0]+q[0])*.5,(p[1]+q[1])*.5-.09,(p[2]+q[2])*.5];
        const col=[0x355b30,0x3f6a36,0x4a763d][(j+k)%3];
        b.tri(p,mid,[mid[0]+sx,mid[1],mid[2]+sz],col,S.leaves);
        b.tri(p,mid,[mid[0]-sx,mid[1],mid[2]-sz],tint(col,.88),S.leaves);
        b.beam(p,q,.035,.035,0x6b6235,5);
        if(fullCrown){
          // Paired leaflets follow the droop of each date palm frond.
          for(let n=0;n<4;n++){
            const t=n/4,len=.46-.052*k;
            const x=mix(p[0],q[0],t),y=mix(p[1],q[1],t),z=mix(p[2],q[2],t);
            for(const side of [-1,1]){
              const tip=[x+len*(.6*Math.cos(a)-side*Math.sin(a)),y-.13-.05*k,
                z+len*(.6*Math.sin(a)+side*Math.cos(a))];
              const base=[x,y,z],end=[x+.14*Math.cos(a),y+.025,z+.14*Math.sin(a)];
              b.tri(base,tip,end,col,S.leaves);
              b.tri(end,tip,base,col,S.leaves);
            }
          }
        }
      }
    }
  });
}

// A self-supporting billboard with black steel frame and printed panels.
export function billboard(b,w,x,z,angle,{width=5.8,height=2.9,post=1.55,style='blue'}={}){
  const y=w.paving.typeAt(x,z)<0?w.height(x,z)+.04:w.floor(x,z,null)+.03;
  b.in(x,y,z,angle,()=>{
    for(const s of [-1,1]){
      b.box(s*width*.29,post*.5,0,.17,post,.17,0x242b2c);
      b.box(s*width*.29,.09,0,.47,.18,.47,0x4c5352,S.granite);
      b.beam([s*width*.29,post*.12,.02],[s*width*.29,post+height*.6,-.62],.075,.075,0x2d3435);
    }
    b.box(0,post+height/2,-.018,width+.16,height+.16,.13,0x2f3637);
    const front=.072;
    if(style==='political'){
      // The blue/red "Juntos por Braga" board recorded in the September 2025
      // panorama: three pledges on blue, the candidate portrait, and the red
      // slogan panel at the right.
      const y0=post,z0=front;
      b.panel(-width*.19,y0+height/2,z0,width*.62,height,0x1b53a3);
      b.panel(width*.3125,y0+height/2,z0,width*.375,height,0xcf4b47);
      b.box(0,y0+height-.012,z0+.004,width,.024,.006,0xe9e8e2);
      const tx=-width*.445,lines=[
        [.8,height*.115,'AUMENTO DO ESPAÇO',0xe8eef8,1.06],
        [.69,height*.071,'PEDONAL do Centro Histórico',0xe8eef8,1.2],
        [.565,height*.071,'Plantação de 100.000',0xe8eef8,1.34],
        [.48,height*.108,'ÁRVORES em 4 anos',0xe8eef8,1.02],
        [.35,height*.071,'O bom exemplo da Rodovia:',0xe8eef8,1.28],
        [.26,height*.08,'Novos PARQUES',0xe8eef8,1.06],
        [.15,height*.11,'DESPORTIVOS',0xe8eef8,1.06],
      ];
      for(const [fy,fh,text,col,tr] of lines)
        words(b,tx+width*.155,y0+height*fy,z0+.014,width*.48,fh,text,col,1,tr);
      // Portrait straddling the colour change.
      b.box(width*.02,y0+height*.29,z0+.012,width*.19,height*.5,.008,0x2b303a);
      b.box(width*.02,y0+height*.47,z0+.018,width*.075,height*.22,.006,0xf2efe6);
      b.box(width*.02,y0+height*.44,z0+.02,width*.018,height*.16,.004,0x8f353c);
      b.ell(width*.02,y0+height*.7,z0+.018,width*.045,height*.105,.022,0xd9b294,9,4);
      b.ell(width*.02,y0+height*.79,z0+.02,width*.05,height*.052,.024,0x55463d,8,4);
      words(b,width*.315,y0+height*.65,z0+.014,width*.32,height*.13,'PARA BRAGA,',0xf9f1ea,0,1.04);
      words(b,width*.315,y0+height*.52,z0+.014,width*.32,height*.13,'SÓ O MELHOR.',0xf9f1ea,0,1.02);
      words(b,width*.315,y0+height*.235,z0+.014,width*.2,height*.06,'JUNTOS',0xf9f1ea,0,1.2);
      words(b,width*.315,y0+height*.155,z0+.014,width*.22,height*.06,'POR BRAGA',0xf9f1ea,0,1.14);
    }else if(style==='teal'){
      // Second, paler board behind it: white panel, faded blue lettering and
      // a second portrait. The wording is not legible in the reference, so
      // no invented copy is added.
      b.panel(0,post+height/2,front,width,height,0xeef1ee);
      b.box(-width*.2,post+height*.72,front+.012,width*.44,height*.2,.02,0xa7c2d2);
      for(let i=0;i<3;i++)b.box(-width*.23,post+height*(.66-i*.12),front+.018,width*(.26-i*.03),height*.045,.01,0x86a7bb);
      b.box(width*.22,post+height*.47,front+.016,width*.28,height*.62,.012,0xd8d2c8);
      b.box(width*.22,post+height*.33,front+.022,width*.16,height*.4,.01,0x647485);
      b.ell(width*.22,post+height*.68,front+.024,width*.065,height*.11,.02,0xd8b89e,8,4);
      b.box(0,post+height*.09,front+.014,width,height*.09,.012,0xcdd6d9);
      b.box(-width*.15,post+height*.09,front+.02,width*.24,height*.05,.008,0x5e7f9a);
    }else{
      // Older commercial board with dark photo panel and white footer.
      b.panel(0,post+height/2,front,width,height,0x31424a);
      b.box(0,post+height*.67,front+.012,width*.84,height*.48,.02,0x6b8589);
      b.box(0,post+height*.18,front+.012,width,height*.18,.02,0xf4f1e5);
      words(b,0,post+height*.18,front+.032,width*.78,height*.12,'MICHEL CORAIS',0x364347,0,1.3);
    }
    b.box(0,post+height+.11,0,width*1.02,.06,.26,0x8b9291); // rain cap
  });
}

function shardSculpture(b,w,x,z){
  const y=w.paving.typeAt(x,z)<0?w.height(x,z)+.04:w.floor(x,z,null)+.03;
  b.in(x,y,z,.42,()=>{
    b.box(0,.16,0,1.9,.32,1.5,0x8a8a84,S.granite,2.1);
    b.box(.12,.55,0,1.15,.62,1.1,0xa5a39a,S.stone);
    for(const [a,dx,dz,h,lean] of [[.28,-.23,0,4.9,-.22],[-.24,.08,.2,4.15,.34],[.15,-.02,-.18,3.35,-.16]]){
      b.in(0,1.05,0,a,()=>{
        const tip=[lean*h,h*.32,-.12];
        b.tri([-.69,0,.42],[.67,0,.42],tip,0x85b9c4,S.glass);
        b.tri([.69,0,.42],[.67,0,-.42],tip,0x6e9aa7,S.glass);
        b.beam([0,0,.0],tip,.07,.07,0x98a6a7);
      });
    }
  });
}

export function registerRoundabouts(w,site){
  const add=(x,z,r,fn)=>site(x,z,r,fn);

  // Rua Cidade do Porto, northern roundabout: raised lawn, two billboards
  // and the white/pink and orange flower drifts at the southern rim.
  add(-716.9,1174,92,(b,world)=>{
    if(world.region!=='braga')return;
    const cap=islandCap(b,world,-716.9,1174,{maxR:24,minR:1.4,dome:.34});
    flowerDrift(b,cap,world,-716.9,1174,{seed:1174,count:230,a0:1.15,a1:2.55,r0:.42,r1:.9,size:.21,mat:true,matStep:.42,
      heads:[0xf3eee2,0xf0c6d1,0xffffff,0xe8a9bd],leaves:[0x517b32,0x648f3d]});
    flowerDrift(b,cap,world,-716.9,1174,{seed:1175,count:190,a0:-.55,a1:.85,r0:.46,r1:.88,size:.2,mat:true,matStep:.42,
      heads:[0xe65b2e,0xf07c32,0xc9382d],leaves:[0x456d2c,0x588336]});
    hedgeArc(b,cap,world,-716.9,1174,{seed:117, a0:1.1,a1:2.6,r0:.94,step:.62,size:.32,height:.34,colors:[0x42662f,0x4f7635]});
    // Two boards on the western half of the island, faces turned towards
    // the eastbound approach and the circulating traffic.
    billboard(b,world,-723.6,1176.4,-1.28,{width:5.3,height:2.7,post:1.62,style:'political'});
    billboard(b,world,-721.4,1170.1,-.96,{width:4.5,height:2.5,post:1.5,style:'teal'});
  });

  // Rua Cidade do Porto, southern roundabout: a dense yellow marigold
  // carpet edged with pale verbena and a low green rim.
  add(-1038.9,1703.2,75,(b,world)=>{
    if(world.region!=='braga')return;
    const cap=islandCap(b,world,-1038.9,1703.2,{maxR:18,minR:1.0,dome:.34});
    flowerDrift(b,cap,world,-1038.9,1703.2,{seed:170,count:520,r0:.05,r1:.71,size:.2,mat:true,matStep:.36,matSize:.36,matHeight:.22,
      heads:[0xf3c22c,0xf7d648,0xe9ad1c,0xffdf63],leaves:[0x3f692b,0x4d7a31,0x5a8838]});
    flowerDrift(b,cap,world,-1038.9,1703.2,{seed:171,count:170,r0:.7,r1:.88,size:.17,mat:true,matStep:.36,matSize:.34,matHeight:.2,
      heads:[0xf3e9e2,0xe9b7c9,0xffffff],leaves:[0x3d642a,0x4a7430]});
    hedgeArc(b,cap,world,-1038.9,1703.2,{seed:172,r0:.95,step:.38,size:.27,height:.34,colors:[0x3e632b,0x4a7432]});
  });

  // Largo de Maximinos: lawn with drifts of yellow spring bulbs.
  add(-690.2,611.8,80,(b,world)=>{
    if(world.region!=='braga')return;
    const cap=islandCap(b,world,-690.2,611.8,{maxR:28,minR:1.4,dome:.16});
    flowerDrift(b,cap,world,-690.2,611.8,{seed:611,count:150,a0:.2,a1:2.6,r0:.48,r1:.86,size:.22,mat:true,matStep:.55,matSize:.34,matHeight:.2,
      heads:[0xf4cb26,0xffe04b,0xeab51d],leaves:[0x4f7c31,0x5d8b39]});
    flowerDrift(b,cap,world,-690.2,611.8,{seed:612,count:80,a0:3.4,a1:5.7,r0:.54,r1:.87,size:.2,mat:true,matStep:.55,matSize:.32,matHeight:.19,
      heads:[0xf4cb26,0xffe04b],leaves:[0x4f7c31,0x5d8b39]});
    for(const [a,r,s] of [[.75,.72,1],[2.2,.68,2],[4.15,.74,3],[5.25,.62,4]]){
      const x=-690.2+Math.cos(a)*r*12,z=611.8+Math.sin(a)*r*12;
      shrub(b,x,cap.y(x,z),z,.52,.4,0x486f31,611+s);
    }
  });

  // Rotunda Lions Clube: gently mounded lawn with a dark-red tulip border
  // beneath the plane trees.
  add(-676.2,3,72,(b,world)=>{
    if(world.region!=='braga')return;
    const cap=islandCap(b,world,-676.2,3,{maxR:22,minR:1.2,dome:.3});
    flowerDrift(b,cap,world,-676.2,3,{seed:301,count:150,a0:2.55,a1:4.95,r0:.62,r1:.84,size:.2,mat:true,matStep:.5,matSize:.3,matHeight:.18,
      heads:[0xbc3238,0xd34242,0xe25b4a],leaves:[0x41692d,0x507b34]});
    flowerDrift(b,cap,world,-676.2,3,{seed:302,count:60,a0:-.35,a1:1.5,r0:.64,r1:.84,size:.19,mat:true,matStep:.5,matSize:.3,matHeight:.18,
      heads:[0xd6494a,0xe06352],leaves:[0x41692d,0x507b34]});
  });

  // Largo de Infías: cedar/cypress grove over clipped dark-purple and green
  // shrubs. The stray diagonal footpath through the old island is buried by
  // the grass cap.
  add(614.5,-860,128,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=614.5,cz=-860;
    const cap=islandCap(b,world,cx,cz,{maxR:40,minR:1.8,dome:.34});
    // Dense belts of dark-purple and green shrubs around the perimeter.
    hedgeArc(b,cap,world,cx,cz,{seed:868,a0:.15,a1:1.9,r0:.8,r1:.9,step:.55,size:.72,height:.8,
      colors:[0x4b2b3d,0x5c3344,0x3d2b3a]});
    hedgeArc(b,cap,world,cx,cz,{seed:869,a0:3.35,a1:5.35,r0:.82,r1:.9,step:.58,size:.68,height:.76,
      colors:[0x472a3c,0x573243,0x3f6130]});
    hedgeArc(b,cap,world,cx,cz,{seed:870,a0:1.95,a1:3.3,r0:.86,r1:.92,step:.56,size:.58,height:.62,
      colors:[0x3f612d,0x4c7135,0x577d3b]});
    hedgeArc(b,cap,world,cx,cz,{seed:871,a0:5.4,a1:6.45,r0:.84,r1:.9,step:.58,size:.6,height:.66,
      colors:[0x3f612d,0x4c7135,0x4d2f40]});
    // Tall, layered cedars and columnar cypresses form the grove that fills
    // almost the whole island in the street views.
    cedarTree(b,world,cx-5.2,cz-3.1,17.8,31,1.18,0x355d39);
    cedarTree(b,world,cx+3.4,cz+3.8,16.4,32,1.14,0x3b643c);
    cedarTree(b,world,cx-1.2,cz+7.4,14.8,33,1.04,0x38603a);
    cedarTree(b,world,cx+10.2,cz-7.2,15.2,37,1.02,0x335b38);
    cedarTree(b,world,cx-11.4,cz+5.6,13.8,40,1.0,0x3a633c);
    cypressTree(b,world,cx+10.8,cz-1.2,14.8,34,0x355c36);
    cypressTree(b,world,cx+13.2,cz+4.4,12.6,35,0x3a6139);
    cypressTree(b,world,cx-12.0,cz+1.4,12.8,36,0x355c36);
    cypressTree(b,world,cx+1.4,cz-10.8,13.2,38,0x336037);
    cypressTree(b,world,cx-11.0,cz-7.2,12.2,39,0x3a6139);
    cypressTree(b,world,cx+9.4,cz+9.4,11.8,41,0x355c36);
    cypressTree(b,world,cx-3.4,cz-11.6,11.2,42,0x336037);
    for(const [dx,dz,r,h,c,s] of [
      [-7.5,3.8,.95,.85,0x3f632e,1],[-5.4,8.6,.84,.74,0x4b7034,2],[4.0,-10.2,1.0,.88,0x41652f,3],
      [8.2,-11.2,.76,.66,0x4f7436,4],[11.4,7.4,.88,.78,0x3f632e,5],[-11.4,-3.2,.96,.84,0x486b32,6],
      [3.0,-4.8,.78,.66,0x4f3a4a,7],[-3.2,-7.8,.92,.78,0x543346,8],[5.4,11.2,.88,.78,0x41652f,9],
      [-1.2,3.2,.82,.7,0x4d7135,10],[9.4,-.8,.8,.7,0x3f632e,11],[-6.8,-8.8,.86,.74,0x4b2b3d,12],
      [8.4,12.8,.82,.72,0x4b2b3d,13],[-10.2,11.4,.78,.68,0x3f632e,14],[13.2,-3.6,.74,.64,0x4b7034,15]
    ]){
      const x=cx+dx,z=cz+dz;
      shrub(b,x,cap.y(x,z),z,r,h,c,800+s);
    }
  });

  // Largo de São João da Ponte: clean lawn and tall plane trees replacing
  // the fragmented footway/apron polygons inside the old island.
  add(612.3,884.9,96,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=612.3,cz=884.9;
    const cap=islandCap(b,world,cx,cz,{maxR:26,minR:1.2,dome:.14});
    const trees=[[-4.4,-2.4,1.06],[-.4,3.8,1.15],[4.6,-2.8,1.0],[-4.7,3.4,.94],[1.4,-6.0,.9]];
    let k=0;
    for(const [dx,dz,scale] of trees){
      const x=cx+dx,z=cz+dz;
      const y=cap.y(x,z)-.06;
      const seed=885+k*37;
      const start=b.tex.length;
      b.in(x,y,z,seed%6.28,()=>{
        const r=rng(seed);
        const c=[0x648739,0x557c3d,0x6d8b40][k%3];
        const H=3.9+.45*r(), trunk=0x967c5c;
        const fork=[(r()-.5)*.23,H,(r()-.5)*.2];
        stem(b,[0,-.28,0],fork,.21,.115,trunk,7);
        for(let i=0;i<4;i++){
          const a=i*TAU/4+r()*.4,rad=(1.55+r()*.55)*scale;
          const L=[Math.cos(a)*rad,H+.78+r()*.32,Math.sin(a)*rad];
          stem(b,fork,L,.118,.045,trunk,3);
          clump(b,L[0],L[1]+.55,L[2],1.5*scale,1.68*scale,1.46*scale,tint(c,.9+.2*r()),seed*43+i,6,4);
          for(const s of [-1,1]){
            const X=L[0]+Math.cos(a+.9*s)*.85*scale,Z=L[2]+Math.sin(a+.9*s)*.85*scale,Y=L[1]+.18+r()*.4;
            stem(b,L,[X,Y,Z],.07,.022,trunk,4);
            clump(b,X,Y,Z,1.02*scale,1.12*scale,1.0*scale,tint(c,1.08),seed*37+i*3+s,6,4);
            sprays(b,X,Y,Z,1.04*scale,1.05*scale,1.02*scale,tint(c,1.1),seed*31+i*3+s,6);
          }
        }
        clump(b,fork[0],H+3.55*scale,fork[2],2.05*scale,1.85*scale,2.0*scale,tint(c,1.15),seed*47,6,4);
      });
      b.cutaway(start);
    }
    hedgeArc(b,cap,world,cx,cz,{seed:886,a0:2.2,a1:4.3,r0:.9,step:.68,size:.32,height:.36,
      colors:[0x456b2e,0x507833]});
  });

  // Rotunda Associação Jurídica de Braga: two date palms, the grey stone
  // slab and rounded shrubs on the lawn.
  add(1821,187.1,84,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=1821,cz=187.1;
    const cap=islandCap(b,world,cx,cz,{maxR:24,minR:1.3,dome:.24});
    palmTree(b,world,cx-3.4,cz-1.0,7.8,401,.36,-.12);
    palmTree(b,world,cx+4.1,cz+3.4,6.2,402,-.32,.15);
    // Tilted grey concrete slab near the eastern kerb.
    const sx=cx+4.0,sz=cz-3.2,sy=cap.y(sx,sz)-.04;
    b.in(sx,sy,sz,-.34,()=>{
      b.box(0,.16,0,1.12,.32,.56,0x8a8a83,S.granite,2.1);
      b.in(0,.24,0,.12,()=>{
        b.box(0,1.35,0,1.45,2.7,.22,0x999d9a,S.stone,2.2);
        b.box(0,1.35,.118,1.12,2.35,.02,0x8e9391,S.granite,2.2);
      });
    });
    for(const [dx,dz,r,h,c,s] of [
      [-5.6,2.8,1.0,.95,0x3f652e,1],[-4.6,4.8,.78,.68,0x4a7134,2],[-1.8,-5.4,.86,.78,0x43692f,3],
      [2.3,6.1,.72,.62,0x4c7335,4],[6.1,1.9,.82,.7,0x3f652e,5],[-6.5,-1.9,.6,.5,0x497035,6]
    ]){
      const x=cx+dx,z=cz+dz;
      shrub(b,x,cap.y(x,z),z,r,h,c,410+s);
    }
    hedgeArc(b,cap,world,cx,cz,{seed:411,a0:.3,a1:2.7,r0:.9,step:.62,size:.32,height:.38,
      colors:[0x42682f,0x4e7534]});
  });

  // Rotunda Ibero-Americana: planted hedge ring, flags and hoarding around
  // the large green roundabout.
  add(2288.4,-720,148,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=2288.4,cz=-720;
    const cap=islandCap(b,world,cx,cz,{maxR:38,minR:1.8,dome:.3});
    hedgeArc(b,cap,world,cx,cz,{seed:720,a0:.3,a1:5.9,r0:.84,step:.72,size:.72,height:.82,
      colors:[0x3e622d,0x496f33,0x557c39,0x3a5c2b]});
    hedgeArc(b,cap,world,cx,cz,{seed:721,a0:1.4,a1:3.2,r0:.55,step:.8,size:.62,height:.68,
      colors:[0x456b31,0x507836]});
    for(const [dx,dz,r,h,s] of [[-7.8,-2.4,1.1,1.05,1],[3.8,5.8,1.2,1.15,2],[7.4,-4.6,.95,.9,3],[-4.2,7.0,1.0,.9,4]]){
      const x=cx+dx,z=cz+dz;
      shrub(b,x,cap.y(x,z),z,r,h,0x436a2f,730+s);
    }
    // White perimeter hoarding with the blue/red brand band on the west
    // and south-west arc. Local +X runs along the tangent, +Z points out.
    const n=18;
    for(let i=0;i<n;i++){
      const a=2.0+(i+.5)/n*2.35;
      const r=cap.radiusAtAngle(a)*.945;
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const y=cap.y(x,z)-.04;
      const len=cap.radiusAtAngle(a)*2.35/n*1.04;
      b.in(x,y,z,a-Math.PI/2,()=>{
        b.box(0,.56,0,len,1.06,.10,0xf0eee6);
        b.box(0,.15,.057,len,.22,.012,0x1f5b9c);
        b.box(0,.27,.057,len,.035,.014,0xd03236);
        b.box(0,1.14,0,len,.06,.16,0x9da3a2);
        if(i%3===0)words(b,0,.64,.07,len*.26,.14,'ACES',0x1f5b9c,0,1.0);
        if(i%3===1)words(b,0,.64,.07,len*.18,.11,'ACES',0xd03236,0,1.0);
      });
    }
    // Flag poles with Brazilian, Portuguese, Spanish and white/blue flags.
    const flags=[
      [2.55,.86,9.6,'br'],[2.05,.87,10.0,'pt'],[1.62,.88,9.5,'es'],
      [1.16,.86,9.8,'bl'],[3.0,.86,9.0,'bl'],[.78,.84,8.8,'pt'],[3.48,.83,8.5,'br']
    ];
    for(const [a,rf,h,kind] of flags){
      const r=cap.radiusAtAngle(a)*rf;
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const y=cap.y(x,z)-.05;
      const yaw=Math.atan2(-Math.cos(a),Math.sin(a));
      b.in(x,y,z,yaw,()=>{
        b.cyl(0,h/2,0,.045,.065,h,0xf0efe8,6);
        b.cyl(0,.09,0,.21,.24,.18,0x8f928c,6);
        b.ell(0,h+.06,0,.09,.09,.09,0xd4af57,6,4);
        const width=2.05,cl=1.34;
        const top=[.09,h-.09,0],base=[.09,h-.09-cl,0];
        const point=(u,v,side=0)=>{
          const wave=Math.sin(u*6.2)*.15*(1+side*.1);
          return [top[0]+u*width+Math.sin(u*4.2)*.06,
            top[1]-v*cl-u*u*.24,
            wave+(side?-.012:.012)];
        };
        const rect=(u0,v0,u1,v1,color,tex,side=null)=>{
          for(const s of side===null?[0,1]:[side]){
            const A=point(u0,v0,s),B=point(u1,v0,s),C=point(u1,v1,s),D=point(u0,v1,s);
            const uv=tex===undefined?undefined:[u0*.5,1-v0,u1*.5,1-v0,u1*.5,1-v1,u0*.5,1-v1];
            if(s===0)b.face(A,B,C,D,color,tex??0,uv);
            else b.face(B,A,D,C,tint(color,.86),tex??0,uv);
          }
        };
        const tri=(u0,v0,u1,v1,u2,v2,color)=>{
          for(const s of [0,1]){
            const p=point(u0,v0,s),q=point(u1,v1,s),r=point(u2,v2,s);
            if(s===0)b.tri(p,q,r,color);
            else b.tri(q,p,r,tint(color,.86));
          }
        };
        if(kind==='br'){
          rect(0,0,1,1,0x1c8b4a);
          tri(.06,.16,.44,.5,.08,.84,0xf0cf32);
          for(const zs of [.165,-.165]){
            b.ell(top[0]+width*.42,top[1]-cl*.55,zs,.19,.2,.025,0x204d9a,7,3,0);
          }
        }else if(kind==='pt'){
          rect(0,0,1,1,0x2a7d45);
          rect(0,0,.42,1,0xc93a34);
          for(const zs of [.16,-.16]){
            b.ell(top[0]+width*.2,top[1]-cl*.5,zs,.22,.22,.025,0xf3d24b,7,3,0);
            b.ell(top[0]+width*.2,top[1]-cl*.5,zs+(zs>0?.035:-.035),.11,.11,.018,0xf6f2e4,6,3,0);
          }
        }else if(kind==='es'){
          rect(0,0,1,1,0xc8372f);
          rect(0,.25,.92,.75,0xf0c436);
        }else{
          rect(0,0,1,1,0xf1f1e9);
          rect(0,.28,.94,.72,0x2a67a1);
          rect(0,.45,.94,.55,0xf1f1e9);
        }
      });
    }
  });

  // Avenida Dom João II roundabouts: the OSM traffic-island polygons were
  // tagged `area:highway=traffic_island` and render as pavement. Restore the
  // grass and plant the trees/flowers recorded in the 2025 panoramas.
  for(const [name,cx,cz,maxR,dome,kind] of [
    ['dj570',2147.5,569.8,26,.24,'young'],
    ['dj879',2169.8,878.7,46,.32,'grove'],
    ['dj1096',2202.7,1097,36,.3,'cypress'],
  ]) add(cx,cz,150,(b,world)=>{
    if(world.region!=='braga')return;
    const cap=islandCap(b,world,cx,cz,{maxR,minR:1.5,dome,smooth:0,inset:0});
    if(kind==='young'){
      flowerDrift(b,cap,world,cx,cz,{seed:571,count:130,a0:2.2,a1:4.7,r0:.56,r1:.88,size:.19,mat:true,matStep:.5,matSize:.32,matHeight:.19,
        heads:[0xf1d65c,0xf3e7cf],leaves:[0x4c7631,0x5a8438]});
      for(const [dx,dz,h,s] of [[-1.4,-.6,4.6,1],[-4.0,1.6,5.2,2],[-.4,4.0,4.2,3],[3.6,1.8,5.0,4],[2.4,-3.7,4.4,5]]){
        const x=cx+dx,z=cz+dz;
        const y=cap.y(x,z)-.04;
        b.in(x,y,z,dx,()=>broadleaf(b,570+s%7,false,b));
      }
    }else if(kind==='grove'){
      flowerDrift(b,cap,world,cx,cz,{seed:880,count:230,a0:.4,a1:5.8,r0:.85,r1:.93,size:.19,mat:true,matStep:.45,matSize:.3,matHeight:.18,
        heads:[0xf2eddf,0xf4e4a4],leaves:[0x4a7330,0x588238]});
      const trees=[[-7,-5,16,'c'],[2,-9,17,'p'],[8,1,15,'p'],[-2,6,16,'c'],[-10,7,13,'p'],[10,-9,14,'c'],[-1,-1,15,'p']];
      let k=0;
      for(const [dx,dz,h,type] of trees){
        const x=cx+dx,z=cz+dz;
        if(type==='c')cypressTree(b,world,x,z,h,880+k,0x345b35);
        else poplarTree(b,world,x,z,h,900+k,0x4f7532);
        k++;
      }
      for(const [dx,dz,r,h,s] of [[-4.5,9.5,.9,.8,1],[7.5,6.0,.85,.75,2],[-9.5,-1.2,.8,.7,3]]){
        const x=cx+dx,z=cz+dz;shrub(b,x,cap.y(x,z),z,r,h,0x436a2f,950+s);
      }
    }else{
      // Cypress cluster and hoarding board on the southern roundabout.
      cypressTree(b,world,cx-3.2,cz+1.4,12.4,1091,0x345b35);
      cypressTree(b,world,cx+2.1,cz+4.1,11.6,1092,0x385e38);
      cypressTree(b,world,cx-6.8,cz-3.5,10.4,1093,0x355c36);
      poplarTree(b,world,cx+5.6,cz-2.4,13.2,1094,0x4d7431);
      for(const [dx,dz,r,h,s] of [[4.1,7.4,.9,.8,1],[-8.0,4.0,.8,.7,2],[-1.1,-7.0,1.0,.9,3]]){
        const x=cx+dx,z=cz+dz;shrub(b,x,cap.y(x,z),z,r,h,0x466d30,1090+s);
      }
      flowerDrift(b,cap,world,cx,cz,{seed:1095,count:170,a0:1.3,a1:4.4,r0:.76,r1:.92,size:.19,mat:true,matStep:.48,matSize:.32,matHeight:.19,
        heads:[0xf2e8d6,0xf4d75a],leaves:[0x4b7430,0x5a8438]});
    }
  });

  // Avenida Dom João II at 331: grass already present; plant the young trees
  // and pale flower border seen in the 2022/2025 street imagery.
  add(2297,331.9,84,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=2297,cz=331.9;
    const cap=islandCap(b,world,cx,cz,{maxR:22,minR:1.2,dome:.2});
    flowerDrift(b,cap,world,cx,cz,{seed:332,count:130,a0:2.8,a1:5.5,r0:.64,r1:.9,size:.19,mat:true,matStep:.5,matSize:.3,matHeight:.18,
      heads:[0xf2ecda,0xf5dc72],leaves:[0x4c7531,0x5b8638]});
    for(let i=0;i<4;i++){
      const a=[.4,1.9,3.6,5.1][i],r=cap.radiusAtAngle(a)*(.34+i%2*.16);
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const y=cap.y(x,z)-.04;
      b.in(x,y,z,a,()=>broadleaf(b,330+i,true,b));
    }
  });

  // Rotunda da Bracalândia: open lawn under cypress spires and tall trees.
  add(2117.5,-333.7,128,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=2117.5,cz=-333.7;
    const cap=islandCap(b,world,cx,cz,{maxR:34,minR:1.8,dome:.22});
    cypressTree(b,world,cx-8.4,cz-5.2,13.6,331,0x345b35);
    cypressTree(b,world,cx-4.2,cz-9.8,12.2,332,0x385e38);
    cypressTree(b,world,cx+7.6,cz-7.4,11.4,333,0x345b35);
    cypressTree(b,world,cx+11.2,cz+2.8,10.6,334,0x385e38);
    cypressTree(b,world,cx-9.8,cz+6.6,11.8,335,0x355c36);
    cypressTree(b,world,cx+1.6,cz+11.4,10.2,336,0x345b35);
    hedgeArc(b,cap,world,cx,cz,{seed:337,a0:.6,a1:5.7,r0:.86,step:.78,size:.5,height:.52,
      colors:[0x3f632e,0x4a7134,0x547b38]});
    for(const [dx,dz,r,h,s] of [[-4.8,3.8,.72,.64,1],[4.2,5.2,.68,.6,2],[-1.4,-4.4,.62,.56,3]]){
      const x=cx+dx,z=cz+dz;shrub(b,x,cap.y(x,z),z,r,h,0x466d30,330+s);
    }
  });

  // Praça da Galiza / Avenida General Norton de Matos: palms and clipped
  // shrubs on the small roundabout beside the square.
  add(30.6,-558.2,74,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=30.6,cz=-558.2;
    const cap=islandCap(b,world,cx,cz,{maxR:18,minR:1.0,dome:.24});
    palmTree(b,world,cx-1.4,cz-.6,6.4,551,.24,.12);
    palmTree(b,world,cx+1.8,cz+1.7,5.2,552,-.18,-.22);
    hedgeArc(b,cap,world,cx,cz,{seed:553,a0:.3,a1:5.7,r0:.68,step:.5,size:.38,height:.42,
      colors:[0x3f652e,0x4c7334]});
    flowerDrift(b,cap,world,cx,cz,{seed:554,count:60,r0:.14,r1:.5,size:.14,
      heads:[0xe4c23e,0xf3e6c0],leaves:[0x4b7430,0x598339]});
    const lx=cx-2.4,lz=cz+2.4,ly=cap.y(lx,lz)-.03;
    // Tall multi-globe avenue lantern seen in the square references.
    b.in(lx,ly,lz,.4,()=>{
      b.cyl(0,.2,0,.2,.26,.4,0x4d5555,8);
      b.cyl(0,3.9,0,.085,.13,7.6,0x707876,8);
      for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
        const u=Math.cos(a)*1.5,v=Math.sin(a)*1.5;
        b.beam([0,7.55,0],[u,7.85,v],.065,.065,0x67706e);
        b.ell(u,7.98,v,.27,.22,.27,0xffefc4,7,4);
      }
      b.ell(0,8.45,0,.28,.25,.28,0xffefc4,7,4);
    });
  });

  // Avenida de São Bento: the old OSM lake polygon over the island is
  // covered with the lawn and the glass-shard sculpture at the centre.
  add(3423.3,-1427.6,128,(b,world)=>{
    if(world.region!=='braga')return;
    const cx=3423.3,cz=-1427.6;
    const cap=islandCap(b,world,cx,cz,{maxR:40,minR:1.5,dome:.26,lift:.11});
    shardSculpture(b,world,cx-1.2,cz+1.4);
    for(const [dx,dz,r,h,s,c] of [[-8.2,-1.3,.95,.85,1,0x426930],[-6.8,5.4,.8,.72,2,0x4a7333],[2.4,-8.3,.9,.8,3,0x40672f],[7.2,-3.9,.75,.66,4,0x4f7736],[6.9,5.9,.85,.76,5,0x456c31]]){
      const x=cx+dx,z=cz+dz;shrub(b,x,cap.y(x,z),z,r,h,c,1420+s);
    }
    flowerDrift(b,cap,world,cx,cz,{seed:1421,count:160,a0:2.6,a1:5.8,r0:.6,r1:.88,size:.19,mat:true,matStep:.5,matSize:.32,matHeight:.19,
      heads:[0xf3e8d4,0xf1d24c],leaves:[0x4b7430,0x588238]});
  });

  // Traffic islands whose interior is filled with pavement by the packed
  // apron polygons (mostly `area:highway=traffic_island` without a grass
  // landuse polygon). Restore the planted centre recorded in the aerial and
  // street surveys. Praça Paulo Vidal is a car park, not a roundabout island.
  for(const [cx,cz,maxR] of [
    [1974.7,1135.3,26],[2155.4,-1632.5,24],[565.8,2713,24],[825.4,2782.8,24],
    [-722.5,-622.8,22],[723.5,2697.6,22],[-1708.8,-460.5,22],[-1402.7,-834.1,24],
    [4702.2,-2611.1,32],[2479.5,-347.6,26],[6044.4,7060.3,32],[-1218.4,-1725.7,34],
    [152.6,-2453.9,30],[4130.1,-5170.2,24],[-6121.7,-4719.9,40],[933,863.8,22],
    [1574.2,1092,22],
  ]) add(cx,cz,140,(b,world)=>{
    if(world.region!=='braga')return;
    const boundary=islandBoundary(world,cx,cz,{maxR,rays:60,minR:1.4,smooth:0});
    const avg=boundary.radii.reduce((s,r)=>s+r,0)/boundary.rays;
    if(avg<3||avg>maxR*.98)return;
    const cap=islandCap(b,world,cx,cz,{maxR,rays:60,minR:1.4,dome:.2,smooth:0,inset:0});
    // A low planted ring and a few shrubs keep the restored islands from
    // reading as bare discs while staying clear of the kerb.
    hedgeArc(b,cap,world,cx,cz,{seed:Math.round(cx*3+cz*7),a0:.4,a1:5.8,r0:.78,step:.72,size:.42,height:.48,
      colors:[0x3f632e,0x4a7134,0x547b38]});
    const rnd=rng(Math.round(cx*13+cz*29));
    const count=clamp(Math.round(avg/5),2,5);
    for(let i=0;i<count;i++){
      const a=(i+rnd()*.6)*TAU/count,r=avg*(.2+rnd()*.35);
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const y=cap.y(x,z)-.04;
      if(rnd()<.5)b.in(x,y,z,a*1.7,()=>broadleaf(b,Math.round(x*7+z*11),true,b));
      else shrub(b,x,y,z,.62+rnd()*.32,.5+rnd()*.28,0x456d30,Math.round(x*3+z*5));
    }
  });
}
