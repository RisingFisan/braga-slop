import {clamp,frame,mix} from './math.js';
import {S} from './surfaces.js';
import {arrows,divider,parallelLines} from './roadpaint.js';

// At the Rio Este the two carriageways fan out from a common node. The
// transverse cycle crossings, zebra and both footways share one deck.
// Parapets run along its two outer edges.
const span=[510031084,298882886,1317883992,1325598222,1455370655,
  1455404424,1455404426,1457277290,1457277291,1457318219,1457318220];
const angle=Math.atan2(-10.9,24.1),cs=Math.cos(angle),sn=Math.sin(angle);
const xy=frame(555.7,742.4,angle),end=26.45,west=-12.55,east=13.97;
const rise=t=>.061+.172*clamp(Math.min(t/4.5,(end-t)/2.3),0,1);
const half=t=>mix(7.926,5.92,clamp((t-2)/18,0,1));

// Foot traffic can cross from one mapped way to another anywhere on the
// slab. The ecovia passes below and keeps its own tunnel elevation.
export function liberdadeDeck(x,z,radius=0){
  if(x<543||x>580||z<736||z>773)return null;
  const u=(x-555.7)*cs+(z-742.4)*sn,t=(z-742.4)*cs-(x-555.7)*sn;
  if(t<0||t>end||u<west||u>east)return null;
  const inset=radius&&t>=6.6?radius+.31:0;
  const shift=clamp(u,west+inset,east-inset)-u;
  const delta=rise(t)+(Math.abs(u)>half(t)?.047:0);
  return {x:x+cs*shift,z:z+sn*shift,wall:shift!==0,delta};
}

// On both approaches, two one-way streets converge on a single node.
// Paint one continuous road through those joins. Offsets below follow
// the kerbs in the bridge frame and leave gaps at the side streets.
export function paintApproaches(roads){
  if(roads[14946]?.name!=='Avenida da Liberdade'||roads[14941]?.name!=='Largo São João da Ponte')return;
  const path=points=>({p:points.flatMap(([t,u])=>xy(u,t))});
  const plan=(id,draw)=>{
    const r=roads[id],lines=[],turns=[];
    const line=(points,dashed=false)=>{
      lines.push([path(points),dashed?[[0,.121,2.73,3.54]]:[[0,.123]]]);
    };
    const arrow=(t,u,reverse,lanes,turnsText,width=6.4)=>{
      const guide={...path([[t-3,u],[t+3,u]]),width,lanes};
      turns.push([guide,3,reverse,lanes,turnsText]);
    };
    draw(line,arrow);
    r.laneMarkings=tile=>{
      for(const [road,pattern] of lines)parallelLines(tile,road,pattern);
      if(tile.lod<2)for(const args of turns)arrows(tile,...args);
    };
  };
  // Rua Conselheiro Lobato. Stop the side street's lines at the junction.
  const lobato=roads[1434],side={...lobato,p:lobato.p.slice(0,-2)};
  lobato.laneMarkings=t=>divider(t,side);
  for(const id of [6590,6591,8801,14943])roads[id].laneMarkings=()=>{};
  // The northbound stop line ends at the painted median on the taper.
  roads[14946].stopSpan=5.34;
  plan(14946,(line,arrow)=>{
    line([[-75.28,-3.81],[-70,-2.14],[-60.5,-3.47]]);
    line([[-52,-4.22],[-46.43,-6.06]]);
    line([[-75.28,2.44],[-67,2.25],[-54,1.34],[-46.43,.1]]);
    line([[-75.28,8.69],[-70,6.81],[-66.5,7.44],[-54,6.04],[-46.43,9.42]]);
    line([[-75.28,-.75],[-70,.07],[-61,-.58]],true);
    line([[-75.28,5.64],[-66.5,4.87],[-54,3.72],[-46.43,4.76]],true);
    arrow(-68.1,-.27,false,2,'through|through;right',4.72);
    arrow(-60,4.19,true,2,'through|through;right',4.68);
  });
  plan(14944,(line,arrow)=>{
    line([[-46.43,-6.06],[0,-7.72]]);
    line([[-46.43,-2.99],[0,-3.96]],true);
    line([[-46.43,.1],[-29,-.53],[-13,-.39],[0,0]]);
    line([[-46.43,3.2],[-29,2.64],[-12,1.88]],true);
    line([[-46.43,6.32],[-29,5.7],[-12,4.84],[0,3.96]],true);
    line([[-46.43,9.42],[0,7.72]]);
    arrow(-36,4.46,true,3,'left|through|through',9.36);
  });
  plan(14942,(line,arrow)=>{
    line([[end,-5.68],[46.9,-7.98]]);
    line([[end,-2.96],[47,-4.85]],true);
    line([[end,0],[39,-.56],[47,-1.7]]);
    line([[39,-.56],[48,-.46]]);
    line([[end,2.96],[51,2.68]],true);
    line([[end,5.68],[32.6,5.7]]);
    line([[40.6,5.69],[52.1,5.77]]);
    arrow(41,-4.17,false,2,'through|through;right');
  });
  plan(14941,(line,arrow)=>{
    line([[53,-9.41],[63,-6.93],[68.02,-7.09]]);
    line([[54,-5.89],[63,-4.48],[68.02,-4.16]],true);
    line([[53,-1.01],[63,-1.57],[68.02,-1.02]]);
    line([[53,2.35],[63,.99],[68.02,2.12]],true);
    line([[52.1,5.77],[63,3.43],[68.02,5.24]]);
    arrow(57,1.76,true,2,'through|through;right',5.66);
  });
}

export function fitLiberdadeBridge(byOsm){
  for(const id of span){
    const r=byOsm.get(id);
    if(!r)continue;
    r.liberdadeDeck=true;
    for(const p of r.points){
      const x=p.x-555.7,z=p.z-742.4,t=z*cs-x*sn;
      p.delta=rise(t);
      p.h=p.ground+p.delta;
      // Include the outer lanes even at the unsplit end of the road.
      if(!r.walk)p.half=half(t)-Math.abs(x*cs+z*sn);
    }
  }
}

export function liberdadeBridge(b,w,s,detail){
  if(s.route.osm!==span[0]||!s.start)return;
  const paint=0xfffaeb,steel=0x46534f,red=0xa94435;
  const pt=(u,t,h=0)=>{
    const [x,z]=xy(u,t);
    return [x,w.height(x,z)+rise(t)+h,z];
  };
  const strip=(a,c,l,r,L,R,h,col,tex=0,d=3.54)=>{
    b.face(pt(l,a,h),pt(L,c,h),pt(R,c,h),pt(r,a,h),col,tex,
      [l/d,a/d,L/d,c/d,R/d,c/d,r/d,a/d]);
  };
  const slices=[0,2,4.5,6.6,8.7,11,13,15,17,19,20,22,24.15,end];
  for(let i=1;i<slices.length;i++){
    const a=slices[i-1],c=slices[i],l=half(a),L=half(c);
    strip(a,c,-l,l,-L,L,0,0x585a60,S.asphalt);
    if(c<=17)strip(a,c,-.064,.064,-.064,.064,.017,paint);
    for(const k of [-1,1]){
      const outer=k<0?west:east;
      const bike=t=>k<0?-9.28-.024*t:mix(8.381,10.177,clamp((t-3)/6,0,1));
      const v=bike(a),V=bike(c);
      if(k<0)strip(a,c,west,-l,west,-L,.047,0xe3d9c5,S.sidewalk,1.687);
      else strip(a,c,l,east,L,east,.047,0xe3d9c5,S.sidewalk,1.687);
      b.face(pt(k*l,a),pt(k*L,c),pt(k*L,c,.047),pt(k*l,a,.047),0xaba8a1);
      strip(a,c,Math.max(v-1.09,k<0?outer:l),v+1.09,Math.max(V-1.09,k<0?outer:L),V+1.09,.061,red,S.asphalt);
      if(c<=17){
        strip(a,c,k*(l-.27),k*(l-.16),k*(L-.27),k*(L-.16),.017,paint);
        if(i%2)strip(a,c,k*l*.5-.063,k*l*.5+.063,k*L*.5-.063,k*L*.5+.063,.017,paint);
      }
      if(a<6.6)continue;
      b.face(pt(outer,a,-.53),pt(outer,c,-.53),pt(outer,c,.13),pt(outer,a,.13),0xb9afa1,S.granite);
      const u=outer-k*.147;
      b.beam(pt(u,a,.134),pt(u,c,.134),.341,.209,0xcac1b2,S.stone);
      for(const h of [.427,.736,1.091])b.beam(pt(u,a,h),pt(u,c,h),.071,.071,steel);
      for(let j=0;j<(detail?6:1);j++){
        const t=mix(a,c,j/6),d=j?.027:.081;
        b.beam(pt(u,t,.173),pt(u,t,1.112),d,d,steel);
      }
      if(c===end)b.beam(pt(u,c,.173),pt(u,c,1.112),.081,.081,steel);
    }
    if(a>=6.6)strip(a,c,west,east,west,east,-.53,0x858681);
  }
  // Two red crossings flank the pedestrian stripes above the ecovia.
  for(const t of [18.021,25.104]){
    for(let i=-5;i<5;i++){
      const x=i*1.993;
      strip(t-.941,t+.941,x,x+1.993,x,x+1.993,.079,red,S.asphalt);
      for(const k of [-1,1]){
        const z=t+k*.988;
        for(const u of [x,x+.996])strip(z-.112,z+.112,u,u+.478,u,u+.478,.091,paint);
      }
    }
  }
  for(let i=-6;i<=6;i++){
    const u=i*.909;
    strip(19.912,23.236,u-.244,u+.244,u-.244,u+.244,.029,paint);
  }
  strip(15.197,15.502,-6.29,-.172,-6.257,-.172,.019,paint);
}
