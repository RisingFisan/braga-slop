// Inferred carving in the original kit's 1.66 m frame, facing local +Z.
// The same indexed profiles serve the small reliefs high on façades, the
// repeated parapet figures, and the freestanding statues seen at eye level.
import {Quaternion,Vector3} from 'three'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'

// Shoulder positions follow the mantle. Each arm then has an elbow, a
// wrist and the tip of the folded or extended hand, in that order.
const lowered=[[-.237,.921,.044],[-.194,.694,.124],[-.151,.575,.135]]
const gathered=[[.251,.94,.045],[.104,1.032,.176],[-.026,1.102,.184]]
const lifted=[[-.25,.968,.032],[-.377,1.179,.197],[-.396,1.31,.213]]
const gestures={
  gathered:[lowered,gathered],
  teaching:[lifted,gathered],
  reading:[[[-.251,.929,.077],[-.122,.975,.22],[-.016,.962,.246]],gathered],
  prayer:[[[-.206,.949,.06],[-.034,1.147,.208],[0,1.308,.227]],
    [[.221,.941,.06],[.034,1.147,.208],[0,1.303,.218]]],
  open:[[[-.292,.985,.013],[-.416,.89,.172],[-.523,.902,.223]],
    [[.255,.974,.039],[.305,.799,.222],[.354,.765,.326]]],
  staff:[[[-.243,.85,-.017],[-.206,.923,.168],[-.194,1.029,.208]],
    [[.274,.87,-.019],[.246,.958,.142],[.226,1.147,.152]]]
}

function carving(b,x,y,z,scale,colour,mirror=false){
  const first=b.tex.length,begin=b.index.length,sign=mirror?-1:1
  const tau=Math.PI*2
  function vertex(u,h,v,value=1){
    const index=b.tex.length
    b.vert(x+u*scale*sign,y+h*scale,z+v*scale,0,0,0,tint(colour,value),0,0,S.stone)
    return index
  }
  // A shared vertex on each ridge and in each groove keeps the robe smooth.
  // The drop in tone in a recess is baked into the stone's vertex colour.
  function skin(n,rows,point,top,bottom){
    const start=b.tex.length
    for(let k=0;k<rows.length;k++){
      const base=b.tex.length
      for(let i=0;i<n;i++){
        point(rows[k],tau*i/n,i,k)
        if(!k) continue
        const a=base+i,d=base+(i+1)%n
        b.index.push(a-n,d-n,d,a-n,d,a)
      }
    }
    const apex=top(),last=start+(rows.length-1)*n
    for(let i=0;i<n;i++) b.index.push(last+i,last+(i+1)%n,apex)
    if(bottom){
      const base=bottom()
      for(let i=0;i<n;i++) b.index.push(start+(i+1)%n,start+i,base)
    }
  }
  return {vertex,skin,finish:()=>shade(b,first,begin,mirror)}
}

export function statue(b,x,y,z,scale,colour,{
  pose='gathered',hair='waves',turn=0,mirror=false,detail='full'
}={}){
  const full=detail==='full',small=detail==='relief'
  const shape=carving(b,x,y,z,scale,colour,mirror)
  const {vertex,skin}=shape
  // One knee advances under the cloth and the weight rests on the other
  // hip. Folds move across the hem, gather at the waist, then fan out.
  const robe=[
    [0,.231,.169,0,0,.034],[.139,.205,.152,.003,.035,.032],
    [.486,.182,.137,.011,.182,.027],[.775,.18,.132,.031,.311,.024],
    [.923,.148,.111,.022,.337,.019],[1.146,.196,.134,-.004,.12,.016],
    [1.278,.208,.111,-.018,-.095,.012],[1.346,.075,.075,-.014,0,.006]
  ]
  const rows=small?[0,2,4,6,7]:full?[0,1,2,3,4,5,6,7]:[0,2,3,4,6,7]
  skin(full?18:small?10:12,rows,(k,a,i)=>{
    const [h,w,d,lean,twist,depth]=robe[k]
    const u=Math.sin(a+twist),v=Math.cos(a+twist)
    const ridge=i%2===0,fold=depth*(ridge?1:-.79)
    const knee=k===2?Math.max(0,-u)*.064:0
    const drape=k===3||k===4?u*.079:k===6?-.031*u:0
    vertex(lean+u*(w+fold),h+drape,(d+fold+knee)*v,
      (ridge?1.015:.86)*(k===0||k===4?.92:1))
  },()=>vertex(-.014,1.397,.005,.78))

  // A folded edge catching the light over the dark return of the mantle.
  function fold(points,width){
    let last
    for(const [u,h,v] of points){
      const j=vertex(u,h-width,v-width,.76)
      vertex(u,h,v,1.065)
      vertex(u,h+width,v-width,.915)
      if(last!==undefined){
        b.index.push(last,j,j+1,last,j+1,last+1,last+1,j+1,j+2,last+1,j+2,last+2)
      }
      last=j
    }
  }
  if(full){
    fold([[-.186,1.266,.018],[-.144,1.235,.106],[-.069,1.164,.158],
      [.046,1.093,.165],[.145,1.075,.111],[.175,1.078,.027]],.049)
    fold([[-.182,1.178,.026],[-.12,1.061,.124],[.006,.979,.152],[.12,.956,.118],[.165,.982,.026]],.044)
    fold([[-.123,.677,.046],[-.086,.704,.155],[.015,.767,.186],
      [.103,.851,.159],[.173,.943,.086],[.174,.976,.011]],.06)
    fold([[-.148,1.294,.037],[-.079,1.246,.129],[-.014,1.227,.156],
      [.071,1.253,.129],[.133,1.28,.049]],.036)
  }else fold([[-.182,1.281,.036],[-.061,1.127,.151],[.06,1.033,.146],[.143,.967,.055]],.043)

  // Transport the sleeve frame round the bend of the elbow. The flared
  // cuff and narrow hand stay connected, even on a raised arm.
  for(const [i,arm] of gestures[pose].entries()){
    const side=i?1:-1
    const shoulder=new Vector3(.162*side-.017,1.239-side*.021,0)
    const [elbow,wrist,tip]=arm.map(p=>new Vector3(...p))
    const between=(a,d,t)=>a.clone().lerp(d,t)
    const sleeve=[[shoulder,.076,.99]]
    const bent=full&&pose!=='prayer'
    if(!small) sleeve.push([between(shoulder,elbow,bent?.51:.41),.081,.939])
    sleeve.push([elbow,.086,.882])
    if(!small) sleeve.push([between(elbow,wrist,.58),.068,1.035])
    if(full) sleeve.push([between(elbow,wrist,.78),.064,.75])
    sleeve.push([wrist,.032,.91],[between(wrist,tip,full?.43:.6),.042,1.01])
    const palm=full?between(wrist,tip,.697):tip
    const radial=new Vector3(0,0,1),previousAxis=new Vector3(0,-1,0)
    const lateral=new Vector3(),rotation=new Quaternion()
    skin(full?6:4,sleeve,([p,r,t],a,j,k)=>{
      if(j===0){
        const next=sleeve[k+1]?.[0]??palm,previous=sleeve[k-1]?.[0]??p
        const axis=next.clone().sub(p).normalize()
        // Bias the crease toward the shorter forearm to clear the cuff.
        if(p===elbow) axis.multiplyScalar(bent?1.28:1.05)
        axis.add(p.clone().sub(previous).normalize()).normalize()
        radial.applyQuaternion(rotation.setFromUnitVectors(previousAxis,axis))
        lateral.crossVectors(axis,radial)
        previousAxis.copy(axis)
      }
      const q=p.clone().addScaledVector(radial,Math.cos(a)*r).addScaledVector(lateral,Math.sin(a)*r)
      vertex(q.x,q.y,q.z,t*(j%2?.935:1))
    },()=>vertex(palm.x,palm.y,palm.z),()=>vertex(shoulder.x*.81,shoulder.y+.073,-.015))
    if(full) fingers(shape,side,wrist,tip,pose,arm===lifted)
  }

  portrait(b,shape,full,hair,turn)
  shape.finish()
}

// Low relief on each finger and a separate thumb give the large figures
// a distinct gesture in profile. The smaller versions keep a single palm.
function fingers({vertex,skin},side,wrist,tip,pose,raised){
  const axis=tip.clone().sub(wrist).normalize()
  const normal=pose==='prayer'?new Vector3(side,0,0):
    pose==='open'?new Vector3(0,1,0):new Vector3(0,0,raised?1:-1)
  const across=new Vector3().crossVectors(axis,normal).normalize()
  normal.crossVectors(across,axis)
  const point=(t,u,v)=>wrist.clone().lerp(tip,t).addScaledVector(across,u).addScaledVector(normal,v)
  const add=({x,y,z},value)=>vertex(x,y,z,value)
  for(let i=0;i<5;i++){
    const thumb=i===4,offset=(i-1.5)*.017*side
    const curl=raised&&i<2?.028:pose==='prayer'?.002:.014
    const end=raised?[.784,.852,1.01,1.13,.733][i]:[.84,.951,1.01,.949,.707][i]
    const root=point(thumb?.245:.424,thumb?side*.016:offset,.001)
    const joint=thumb?point(.607,side*.05,.021):point(end-.105,offset,.004)
    const finger=point(end,thumb?side*.043:offset*.973,thumb?.033:curl)
    skin(3,[root,joint],(q,a)=>{
      const r=(thumb?.018:.014)*(q===root?1:.849)
      add(q.clone().addScaledVector(across,r*Math.sin(a))
        .addScaledVector(normal,r*Math.cos(a)),q===root?.84:.986)
    },()=>add(finger,1.018))
  }
}

// Place a small head on an existing carved body, centred at eye level.
export function carvedHead(b,x,y,z,scale,colour,{detail='full',turn=0}={}){
  const shape=carving(b,x+.014*scale,y-1.494*scale,z,scale,colour)
  portrait(b,shape,detail==='full','curls',turn)
  shape.finish()
}

function portrait(b,{vertex,skin},full,hair,turn){
  // Face carved as a tapered jaw, cheeks, recessed sockets, brow and
  // hairline. Turn the head independently of the shoulders.
  const c=Math.cos(turn),s=Math.sin(turn)
  function head(u,h,v,t){
    return vertex(-.014+c*u-s*v,h,s*u+c*v,t)
  }
  const beard=hair==='beard',veil=hair==='veil'
  const profile=[
    [1.351,.055,.053,.001,.804],[1.411,.058,.068,.046,.93],
    [1.463,.087,.096,.018,1.02],[1.494,.09,.093,.014,.923],
    [1.523,.094,.103,.015,1.055],[1.56,.103,.111,.008,.986],
    [1.625,.078,.09,-.001,.949]
  ]
  skin(full?12:8,full?[0,1,2,3,4,5,6]:[0,2,3,4,6],(k,a,i)=>{
    const [h,w,d,offset,t]=profile[k],u=Math.sin(a),v=Math.cos(a)
    const hairline=k===6||v<.35||(beard&&k===1)
    const depth=hairline?(i%2?.99:1.115):1
    head(w*u*depth,h+(k===6?.018*v:0),d*v*depth+offset,
      hairline?(i%2?.757:.911):k===3&&v>.44&&i!==0?.616:t)
  },()=>head(0,1.662,-.009,.963))
  const nose=head(0,1.465,.147,1.05),brow=head(0,1.528,.116,1.01)
  const left=head(-.023,1.455,.106,.828),right=head(.023,1.455,.106,.828)
  b.index.push(left,nose,brow,nose,right,brow,left,right,nose)
  if(full){
    // Thin undercuts under the lips and brow are part of the sculpture.
    const mouth=head(0,1.433,.122,.52),lip=head(0,1.442,.12,1.02)
    const a=head(-.031,1.429,.105,.64),d=head(.031,1.429,.105,.64)
    const chin=head(0,1.422,.116,1.02)
    b.index.push(a,mouth,lip,mouth,d,lip,a,chin,mouth,mouth,chin,d)
    if(beard) skin(10,[[1.361,.038,.033,.079],[1.416,.062,.047,.069],[1.457,.077,.028,.044]],
      ([h,u,r,v],a,i)=>head(u*Math.sin(a),h,v+r*Math.cos(a)+(i%2?.007:0),i%2?.918:.681),
      ()=>head(0,1.467,.075,.751),()=>head(0,1.331,.103,.747))
    for(const side of [-1,1]){
      const inside=head(.013*side,1.495,.108,.772),corner=head(.066*side,1.497,.079,.76)
      const lid=head(.038*side,1.504,.106,.612),lower=head(.038*side,1.488,.104,.783)
      const ridge=head(.039*side,1.521,.115,1.066)
      const eye=[inside,lower,lid,lower,corner,lid,inside,lid,ridge,lid,corner,ridge]
      b.index.push(...(side<0?eye.reverse():eye))
      if(hair==='curls') continue
      const temple=side*.094
      skin(5,[[1.322,.097,.029,-.035],[1.389,.105,.037,.004],
        [1.477,.098,.029,.006],[1.558,.084,.036,.032],[1.598,.053,.036,.062]],
      ([h,u,r,v],a,i)=>head(side*u+r*Math.sin(a),h,v+r*Math.cos(a)*(veil?2.45:1.42),i%2?.708:.907),
      ()=>head(0,1.624,.078,.888),()=>head(temple*.77,1.279,-.08,.807))
    }
  }else for(const side of [-1,1]){
    const a=head(.009*side,1.497,.108,.727),d=head(.058*side,1.497,.083,.695)
    const upper=head(.034*side,1.508,.106,.573),lower=head(.034*side,1.487,.105,.812)
    if(side>0) b.index.push(a,lower,upper,lower,d,upper)
    else b.index.push(a,upper,lower,lower,upper,d)
  }
}

function shade(b,first,begin,mirror){
  // Supply normals for adapters that preserve Batch.n. Most workers derive
  // them directly from these same indexed triangles after Float32 packing.
  const {p,n,index}=b
  for(let i=begin;i<index.length;i+=3){
    if(mirror) [index[i],index[i+1]]=[index[i+1],index[i]]
    const a=3*index[i],d=3*index[i+1],e=3*index[i+2]
    const u=p[d]-p[a],v=p[d+1]-p[a+1],w=p[d+2]-p[a+2]
    const r=p[e]-p[a],t=p[e+1]-p[a+1],q=p[e+2]-p[a+2]
    for(const j of [a,d,e]){
      n[j]+=v*q-w*t
      n[j+1]+=w*r-u*q
      n[j+2]+=u*t-v*r
    }
  }
  for(let i=first*3;i<n.length;i+=3){
    const d=127/Math.hypot(n[i],n[i+1],n[i+2])
    n[i]*=d;n[i+1]*=d;n[i+2]*=d
  }
}

// Original church builders enter a local frame for each figure. Replace
// just that frame and give the raised hem a projecting stone shelf.
export function niche(b,x,y,z,scale,colour,pose){
  b.box(x,y-.07*scale,z-.11*scale,.73*scale,.15*scale,.695*scale,colour,S.stone)
  statue(b,x,y,z,scale,colour,{detail:'relief',mirror:x<0,turn:.24,pose})
}

// Keep the height of the kit's three-tier cap, but overlap each course.
// The original upper tier starts 5 mm above the lower one, visible from
// the foot of the stairs or just below a raised pedestal.
export function plinthCap(b,x,y,z,w,d,colour){
  const start=b.tex.length
  b.box(x,y,z,w,.182,d,colour)
  b.box(x,y+.15,z,w+.21,.13,d+.13,tint(colour,1.08))
  b.box(x,y+.245,z,w+.1,.071,d+.061,tint(colour,.87))
  b.tex.fill(S.stone,start)
}

// The two 'garden' fountains in squares.js use the same local statue
// frame. Keep the original basin, stem, staff and held object intact.
export class GardenBatch extends Batch {
  in(x,y,z,angle,draw){
    if(x===0&&y===3.575&&z===0&&angle===0){
      return statue(this,x,y,z,.958,0xe0cdb0,{pose:'staff',turn:-.17})
    }
    return super.in(x,y,z,angle,draw)
  }
}
