// Inferred Bom Jesus approach. The circular court is by the lower pair
// of chapels. Only the narrow central stair crosses Estrada de Bom Jesus.
// The ground grid follows the road, and +Z in the stair frame is downhill.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {frame,TAU,clamp} from '../src/core/math.js'
import {landmarkMesh,finishPlain} from './masonry.mjs'
import {sanctuaryChapel} from './sanctuaryChapel.mjs'
import {solid,barrier,straight,ribbon,post,platform,wall,white,shadow,coping,granite} from './sanctuaryStone.mjs'

const sides=[-1,1],span=2.83,half=5.1,offset=x=>27.1+.51*x
const landing=179.12,top=13.65,front=25.46,back=32.84
const upper=38.41,lower=44.12,end=49.69,centre=59.72,radius=10.63
const width=span-.344
const archLine=(site,x,z)=>{
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  return [(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]
}
function profile({bridge,square},z){
  const flight=(a,d)=>clamp((z-a)/(d-a),0,1)
  return landing+(bridge-landing)*flight(top,front)+(square-bridge)*.5*(flight(back,upper)+flight(lower,end))
}

export function approachFloor(site,x,z){
  const [u,v]=archLine(site,x,z),d=Math.abs(u),{square}=site.approach
  if(v< -1e-7||v>centre+radius+.01) return
  if(v<=top) return d<=9.55?landing:undefined
  if(v>=end) return Math.hypot(u,v-centre)<radius+.022?square:undefined
  if(d<span+.06) return profile(site.approach,v)
}

// Within the portal, retain the previous layer. Approach from the road
// beyond the masonry, never from a step or landing directly overhead.
export function underStairs(site,x,z,wasBelow){
  const [u,v]=archLine(site,x,z),a=Math.abs(u)
  return a<8.18&&Math.abs(v-offset(u))<half&&(a>span||wasBelow)
}

export function abutments(site){
  const at=frame(site.x,site.z,site.angle)
  return sides.map(s=>{
    const lip=s*half,out=s*(half+.64),r=5.79
    return {rings:[[...at(-r,offset(-r)+lip),...at(r,offset(r)+lip),
      ...at(r,offset(r)+out),...at(-r,offset(-r)+out)]]}
  })
}

// Lay each voussoir across the skew road. The inside is a continuous
// half-vault, the separate keys project from the white street elevations.
function underpass(b,levels){
  const y=levels.bridge
  const spring=168.21,lift=y-.63-spring,count=23
  const p=(u,t,h)=>[u,h,offset(u)+t]
  const arc=(u,i,r=0)=>{
    const a=i*Math.PI/count
    return p(u,-(half+r)*Math.cos(a),spring+(lift+r)*Math.sin(a))
  }
  for(const s of sides){
    const t=s*half
    for(const [h,k,color,tag] of [[163.5,166.78,shadow,S.granite],[166.78,spring,0xe6e1d7,S.stucco]])
      b.face(p(s*span,t,h),p(-s*span,t,h),p(-s*span,t,k),p(s*span,t,k),color,tag)
    const x=s*span,c=offset(x)
    const side=(a,j,k,d,color,tag)=>s>0?b.face(a,j,k,d,color,tag):b.face(d,k,j,a,color,tag)
    for(const d of sides){
      const u=x+s*.085
      b.box(u,166.45,c+d*(half+.2),.26,3.98,.406,wall,S.granite)
      b.box(u,spring-.05,c+d*(half+.21),.34,.228,.592,granite,S.stone)
      // Painted diagonal hazard panels on the arch piers.
      b.in(u,167.3,c+d*(half+.19),-s*Math.PI/2,()=>{
        b.box(0,0,.151,.33,1.3,.047,0x292a25,S.rust)
        for(let i=0;i<3;i++){
          const h=-.59+i*.37
          b.face([-.16,h,.18],[.16,h+.204,.18],[.16,h+.371,.18],[-.16,h+.167,.18],0xe8b330,S.rust)
        }
      })
    }
    for(let i=0;i<count;i++){
      const a=arc(x,i),e=arc(x,i+1)
      side(a,[x,profile(levels,a[2]),a[2]],[x,profile(levels,e[2]),e[2]],e,white,S.stucco)
      const reach=i===11?.53:i%2?.376:.415,k=s*.112
      const A=arc(x,i,reach),E=arc(x,i+1,reach)
      const shift=([u,h,z])=>[u+k,h,z]
      const color=tint(granite,.79+(i*7%5)*.064)
      side(shift(a),shift(A),shift(E),shift(e),color,S.stone)
      side(a,shift(a),shift(e),e,shadow,S.stone)
      side(shift(A),A,E,shift(E),color,S.stone)
    }
  }
  for(let i=0;i<count;i++){
    b.face(arc(-span,i),arc(span,i),arc(span,i+1),arc(-span,i+1),0x726f67,S.ashlar)
  }
}

// The lower calçada rose has a dark field, an interlaced light border,
// two ranks of petals and a small whorl in the middle.
function roundCourt(b,blocks,y){
  const cream=0xf5ebd8,black=0x817e78,count=96
  const p=(r,a,h=.012)=>[r*Math.sin(a),y+h,centre+r*Math.cos(a)]
  for(let i=0;i<count;i++){
    const a=TAU*i/count,d=TAU*(i+1)/count
    const l=p(radius,a,0),r=p(radius,d,0)
    b.tri([0,y,centre],l,r,black,S.calçada)
    b.face(p(radius,d,-3),r,l,p(radius,a,-3),wall,S.ashlar)
    for(const [inner,outer] of [[1.38,1.55],[5.574,5.724],[8.923,9.247],[10.082,10.43]])
      b.face(p(inner,a),p(outer,a),p(outer,d),p(inner,d),cream,S.calçada)
  }
  // Stroke each petal on the paving plane. The slight radial offset keeps
  // both sides of each loop legible even at a grazing angle.
  for(const [n,mid,reach,w] of [[8,.749,.538,.27],[32,5.34,3.567,.806],[32,7.193,1.54,.842]]){
    for(let i=0;i<n;i++){
      const a=i*TAU/n+(mid>6?Math.PI/32:0)
      function at(j,k){
        const t=TAU*j/16,u=(w+k)*Math.sin(t),v=mid+(reach+k)*Math.cos(t)
        return p(Math.hypot(u,v),a+Math.atan2(u,v))
      }
      for(let j=0;j<16;j++) b.face(at(j,-.068),at(j,.068),at(j+1,.068),at(j+1,-.068),cream,S.calçada)
    }
  }
  // Coping follows the downhill perimeter. Leave the eastern opening and
  // the south path towards Tenões unobstructed.
  for(let i=0;i<32;i++){
    const a=i*TAU/32,d=(i+1)*TAU/32,t=(a+d)*.5
    if(Math.cos(t)<-.866||Math.sin(t)>.855&&Math.cos(t)>-.06) continue
    const [x,,z]=p(radius-.158,a),[u,,v]=p(radius-.158,d)
    b.in((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x),()=>{
      b.box(0,.176,0,2.1,.417,.312,0xa69f94,S.granite)
      b.box(0,.442,0,2.143,.136,.384,coping,S.stone)
      // The iron lookout rail only follows the downhill arc.
      if(Math.cos(t)>.55){
        const iron=0x2d3e39
        b.box(0,.993,0,2.075,.061,.071,iron,S.rust)
        b.box(0,.606,0,2.068,.033,.039,iron,S.rust)
        for(let j=0;j<8;j++){
          const w=j?.026:.069
          b.box(-1.026+j*.2565,.741,0,w,.471,w,iron,S.rust)
        }
        if(Math.cos(d)<.55) b.box(1.026,.741,0,.069,.471,.069,iron,S.rust)
      }
      barrier(b,blocks,0,0,2.101,.372)
    })
  }
}

// White limestone panels inset in darker calçada on the stair landings.
function panel(b,x,y,z,w,d){
  const pale=0xeee7d9,dark=0x847f77
  b.box(x,y-.185,z,w,.37,d,pale,S.calçada)
  for(const side of sides){
    b.box(x+side*(w*.5-.249),y+.004,z,.129,.009,d-.392,dark,S.calçada)
    b.box(x,y+.004,z+side*(d*.5-.245),w-.388,.009,.129,dark,S.calçada)
  }
  const r=Math.min(w*.41,d*.388)
  const p=(a,k)=>[x+Math.sin(a)*k*r,y+.011,z+Math.cos(a)*k*r]
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.face(p(a,.083),p(a-.265,.564),p(a,.955),p(a+.265,.564),dark,S.calçada)
  }
}

// The serpent obelisks frame the exit from the circular courtyard.
// Half of each drum bears on the rose, half on its own stone footing.
function spiral(b,blocks,side,y){
  const x=side*3.05,z=end+.16
  b.in(x,y,z,0,()=>{
    b.cyl(0,-.116,0,.956,.974,.572,granite,20,S.granite)
    solid(b,blocks,Array.from({length:12},(_,i)=>[.963*Math.cos(i*TAU/12),.963*Math.sin(i*TAU/12)]))
    // Three courses of the round plinth. Recess each joint instead of
    // drawing dark lines across the face of a rectangular block.
    const dark=0x6c6558,worn=0x8c8272
    b.lathe(0,.154,0,[[0,.808],[.055,.775],[.083,.717],[.434,.717],
      [.443,.695],[.454,.717],[.834,.717],[.844,.695],[.855,.717],[1.231,.717],
      [1.249,.778],[1.311,.78],[1.363,.674],[1.364,.38]],worn,20)
    for(let i=-1;i<=1;i++){
      const points=[]
      for(let j=0;j<=8;j++){
        const a=i*TAU/7+(j-4)*Math.PI/28
        points.push([.715*Math.sin(a),1.103+.235*Math.sin(j*Math.PI/8),.715*Math.cos(a)])
      }
      b.tube(points,.026,dark,5)
    }
    b.lathe(0,1.51,0,[[0,.394],[.08,.369],[.13,.263],[.159,.276],[.231,.271],
      [.262,.208],[2.774,.148],[2.799,.185],[2.857,.188],[2.898,.159]],dark,14)
    // The stone serpent winds out from the curled tail at the stair
    // cheek, touching the tapered shaft for the full eight turns.
    const points=[[-side*.765,1.568,0],[-side*.84,1.631,0],[-side*.831,1.738,0],
      [-side*.737,1.819,0],[-side*.56,1.834,0],[-side*.338,1.817,0]]
    const radius=[.044,.049,.059,.065,.078,.079]
    for(let i=0;i<=104;i++){
      const t=i/104,a=t*TAU*8,r=.249-t*.074
      points.push([-side*Math.cos(a)*r,1.793+t*2.519,Math.sin(a)*r])
      radius.push(.084-t*.026)
    }
    b.tube(points,radius,0x766d5e,6)
    // Fluted capital and the small turned finial in the frontal views.
    b.lathe(0,4.369,0,[[0,.141],[.064,.187],[.369,.219],[.377,.243],[.433,.236],
      [.555,.143],[.599,.125],[.721,.145],[.798,.105],[.854,.123],
      [.896,.083],[.988,.065],[1.045,.014]],worn,14)
    for(let i=0;i<10;i++){
      const a=i*TAU/10
      const p=(r,h)=>[r*Math.cos(a),h,r*Math.sin(a)]
      b.tube([p(.169,4.414),p(.193,4.474),p(.217,4.735)],.027,granite,5)
    }
    b.tube([[-.145*side,4.828,.114],[-side*.132,4.881,.151],[0,4.952,.164],
      [side*.143,5.007,.093],[side*.155,5.074,-.07],[side*.097,5.123,-.141]],
      [.05,.067,.053,.045,.039,.028],granite,7)
  })
}

// At the Terreiro das Chagas the two chapel platforms turn away
// from the central staircase. The arch itself has plain rendered cheeks.
function banks(b,blocks,s){
  const apron=s<0?[[-16.2,0],[-16.2,11.06],[-13.49,13.87],[-10.35,14.78],
    [-9.546,14.18],[-9.546,0]]:
    [[9.546,0],[9.546,14.18],[11.3,14.94],[16.36,14.94],[18.54,13.47],[18.54,0]]
  apron.reverse()
  platform(b,apron,landing-.028,161,0x759257,S.grass)
  solid(b,blocks,apron)
  for(let i=1;i<apron.length-1;i++){
    const [a,c]=apron[i],[d,f]=apron[i+1],w=Math.hypot(d-a,f-c)
    b.in((a+d)/2,landing,(c+f)/2,Math.atan2(f-c,d-a),()=>{
      b.box(0,-.17,0,w+.09,.213,.35,shadow,S.stone)
      b.box(0,.01,0,w+.14,.158,.494,coping,S.stone)
    })
  }
  const a=width,w=9.55-a
  b.box(s*(a+w/2),landing+.329,top,w,.779,.362,white,S.stucco)
  b.box(s*(a+w/2),landing+.778,top,w+.1,.134,.496,coping,S.stone)
  for(const x of [a+.167,6.135]) post(b,s*x,landing,top,1.045)
  barrier(b,blocks,s*(a+w/2),top,w,.407)
}

function flights(b,blocks,site){
  const {bridge,square}=site.approach,halfway=(bridge+square)/2
  straight(b,{z:front,end:top,y:bridge,top:landing,width,count:38,rail:false})
  straight(b,{z:upper,end:back,y:halfway,top:bridge,width,count:19,rail:false})
  straight(b,{z:end,end:lower,y:square,top:halfway,width,count:19,rail:false})
  for(const [a,d,y] of [[front,back,bridge],[upper,lower,halfway]])
    panel(b,0,y,(a+d)/2,(span-.18)*2,d-a)
  // Carry the same limewash and granite cap across every break in the
  // slope. The plaster laps the outside of the vault by one centimetre.
  const breaks=[top,front,back,upper,lower,end]
  for(const s of sides){
    const p=z=>[s*(span-.172),profile(site.approach,z),z]
    for(let i=1;i<breaks.length;i++){
      const l=p(breaks[i-1]),r=p(breaks[i])
      ribbon(b,l,r,-.184,.68,.366,white,S.stucco)
      ribbon(b,l,r,.68,.73,.407,shadow,S.stone)
      ribbon(b,l,r,.73,.854,.457,granite,S.stone)
    }
  }
  for(const side of sides){
    const u=side*span,c=offset(u),first=c-half,last=c+half
    const verts=[top,front,first,last,back,upper,lower,end].sort((a,d)=>a-d)
    for(let i=1;i<verts.length;i++){
      const l=verts[i-1],r=verts[i]
      if(l>=first&&r<=last) continue
      const x=profile(site.approach,l),z=profile(site.approach,r)
      const points=[[u,159,l],[u,x,l],[u,z,r],[u,159,r]]
      if(side<0) points.reverse()
      b.face(...points,white,S.stucco)
    }
    barrier(b,blocks,side*(span-.172),(top+end)/2,.387,end-top)
    spiral(b,blocks,side,square)
  }
}

export function approach(site){
  const b=new Batch(),blocks=[]
  b.in(site.x,0,site.z,site.angle,()=>finishPlain(b,S.stone,()=>{
    const {square}=site.approach
    underpass(b,site.approach)
    flights(b,blocks,site)
    roundCourt(b,blocks,square)
    // The upper landing is a rectangle between the chapels and the first
    // zigzag, with inlaid flower panels and a dark granite frame.
    for(let i=0;i<3;i++) for(let j=0;j<2;j++)
      panel(b,(i-1)*6.364,landing,(j+.5)*top/2,6.364,top/2)
    for(const s of sides){
      banks(b,blocks,s)
      // Close the recess either side of the upper flight down to ground.
      const a=s*span,d=s*9.546
      b.box((a+d)/2,landing-8.31,top-.192,Math.abs(a-d),16.01,.433,wall,S.ashlar)
      b.box(s*8.718,square-1.39,55.325,4.696,2.747,6.66,wall,S.granite)
      b.box(s*13.627,square-1.821,55.256,8.131,3.634,7.99,granite,S.granite)
    }
  }))
  const at=frame(site.x,site.z,site.angle)
  for(const [u,v] of site.approach.centres){
    const [x,z]=at(u,v)
    sanctuaryChapel(b,blocks,{x,z,base:v>50?site.approach.square:landing,
      angle:site.angle+Math.sign(u)*(v>50?1.18:.27),radius:3.74})
  }
  return landmarkMesh(b,blocks)
}
