import {BoxGeometry,Color,CylinderGeometry,IcosahedronGeometry,Matrix4,Quaternion,Vector3,type BufferGeometry} from 'three'
import {grade,type HeightGrid,type Road} from './terrain.js'
import {bounds} from './district.js'
import {bridgeShell} from './bridges.js'
import {cover,unmapped,encodeGround} from './groundCover.js'
import {Finish} from '../sites/finishes.mjs'
import {tree,treeVariant,type TreeKind} from './tree.js'
import {outdoorMeshes,type OutdoorBlocks} from './outdoors.js'
import {pondBank,type Pond} from '../sites/pond.mjs'
import {world as city} from './world.js'
import {resolveGarden} from './authoring.js'
import {portaNova} from '../sites/portaNova.mjs'
import {vinha} from '../sites/vinha.mjs'
import {hortas} from '../sites/hortas.mjs'
import {centralBandstand} from '../sites/centralBandstand.mjs'
import {republica} from '../sites/republica.mjs'
import {municipalFountain} from '../sites/municipal.mjs'
import {terrace} from '../sites/terraces.mjs'
import {paco} from '../sites/paco.mjs'
import {seChapel} from '../sites/seChapel.mjs'
import {santaBarbara} from '../sites/santaBarbara.mjs'
import {railway} from '../sites/railway.mjs'
import {gateFurniture} from '../sites/gateFurniture.mjs'
import {theatroBeds} from '../sites/theatro.mjs'
import {cell,cellSize} from './cells.js'

export interface Prop {
  kind:'tree'|'classicLamp'|'lamp'|'bench'|'bin'|'bollard'|'parked'|'laneBoard'|'chevrons'|'roundabout'|'zebraSign'|
    'gardenWall'|'gardenGate'|'pool'|'gardenShed'|'planting'
  x:number;z:number;a:number;scale:number
  woodland?:boolean;species?:TreeKind
  model?:number;paint?:number;drop?:number;rings?:number[][]
  length?:number;height?:number;depth?:number;variant?:string;tint?:number;index?:number
}
export type Ground=[number,number[][]][]
export const resolution=512

// A small colour map beneath the precise road and footpath meshes. Packed
// paving includes the dropped kerbs and parking aprons beyond the road edge.
let paintContext:OffscreenCanvasRenderingContext2D|undefined
export function groundCanvas(){
  // Every tile immediately reads its pixels for grass and ground texture
  // generation. Keep that read off the renderer's startup queue.
  return paintContext??=new OffscreenCanvas(resolution,resolution).getContext('2d',{willReadFrequently:true})!
}
export function groundColours(ground:Ground,left:number,top:number){
  const ctx=groundCanvas()
  ctx.resetTransform()
  ctx.fillStyle=unmapped[0]
  ctx.fillRect(0,0,resolution,resolution)
  ctx.scale(resolution/cellSize,resolution/cellSize)
  ctx.translate(-left,-top)
  for(const [index,rings] of ground){
    const paint=cover[index]
    if(!paint) continue
    ctx.beginPath()
    for(const ring of rings){
      ctx.moveTo(ring[0]!,ring[1]!)
      for(let i=2;i<ring.length;i+=2) ctx.lineTo(ring[i]!,ring[i+1]!)
      ctx.closePath()
    }
    ctx.fillStyle=paint[0]
    ctx.fill('evenodd')
  }
  return encodeGround(ctx.getImageData(0,0,resolution,resolution).data)
}

const box=new BoxGeometry(),cylinder=new CylinderGeometry(.5,.5,1,8)
const taper=new CylinderGeometry(.29,.5,1,7)
const crown=new IcosahedronGeometry(1,0)
const shoots=new IcosahedronGeometry(1,1)
const disk=new CylinderGeometry(.5,.5,1,18)
const front=new Vector3(0,0,1)
const up=new Vector3(0,1,0)
const foliage=[0x658842,0x829c47,0x527f51,0x789949,0x598454,0x91a450]
// Source smallTree crown palette (solnascenteGardens.js): one dark tone per
// tree (shades[seed%6]) with alternating branch brightness via tint().
const treeShades=[0x47612e,0x4c6c32,0x587238,0x6a813a,0x467039,0x515e2f]
// Circular pool basin tapers with L (top r, bottom r-.041); cached per length.
const basinCache=new Map<number,BufferGeometry>()
const basinGeo=(L:number)=>{
  let g=basinCache.get(L)
  if(!g){g=new CylinderGeometry(.5,.5-.041/L,1,16,1,true);basinCache.set(L,g)}
  return g
}
const iron=0x304049
// Hex colour scaled by k, mirroring the source geometry.js tint().
const shade=(c:number,k:number)=>{
  const ch=(s:number)=>Math.min(255,Math.round(s*k))
  return (ch((c>>16)&255)<<16)|(ch((c>>8)&255)<<8)|ch(c&255)
}

function indexBuffer(indices:number[],length:number){
  return length/3<=65535?new Uint16Array(indices):new Uint32Array(indices)
}

// A single vertex-coloured mesh per cell. All transforms are baked in the worker.
export function furniture(grid:HeightGrid,props:Prop[],key?:string,tracks?:number[][],deck?:(x:number,z:number)=>number|undefined,ponds?:Pond[],roads?:Road[],large?:OutdoorBlocks,instanced=false){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],blocks:{rings:number[][]}[]=[]
  const tags:{first:number;data:Uint8Array}[]=[]
  const lamps:{x:number;y:number;z:number;classic?:boolean}[]=[]
  const glass:number[]=[],glassIndices:number[]=[]
  const treeInstances:number[]=[],propInstances:number[]=[]
  const matrix=new Matrix4(),world=new Matrix4(),v=new Vector3(),color=new Color()
  const rotation=new Quaternion(),size=new Vector3()
  function shape(geo:BufferGeometry,tint:number,x:number,y:number,z:number,w:number,h:number,d:number,
    axis=up,lit=false,finish?:number){
    matrix.compose(v.set(x,y,z),rotation.setFromUnitVectors(up,axis),size.set(w,h,d)).premultiply(world)
    const attr=geo.getAttribute('position')
    color.setHex(tint)
    const base=(lit?glass.length:positions.length)/3
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i).applyMatrix4(matrix)
      if(lit) glass.push(v.x,v.y,v.z)
      else{
        positions.push(v.x,v.y,v.z)
        colors.push(color.r,color.g,color.b)
      }
    }
    if(!lit){
      const tag=finish??(geo===shoots?Finish.foliage:tint===0x817561||tint===0x645845?Finish.bark:
        tint===0xa46036||tint===0x925332?Finish.board:tint===0x948b7d?Finish.carved:tint===0x69583d?Finish.earth:0)
      if(tag) tags.push({first:base,data:new Uint8Array(attr.count).fill(tag)})
    }
    const target=lit?glassIndices:indices
    if(geo.index) for(let i=0;i<geo.index.count;i++) target.push(base+geo.index.getX(i))
    else for(let i=0;i<attr.count;i++) target.push(base+i)
  }
  // A flat four-point face in prop-local coordinates (world transform
  // applied), for source b.face/b.panel surfaces that boxes cannot represent
  // (slopedWall parallelograms with plumb ends, zero-thickness baluster
  // panels). Point order sets the winding, exactly as the source face calls.
  function quad(pts:number[][],tint:number,finish?:number){
    color.setHex(tint)
    const base=positions.length/3
    for(const p of pts){
      v.set(p[0]!,p[1]!,p[2]!).applyMatrix4(world)
      positions.push(v.x,v.y,v.z)
      colors.push(color.r,color.g,color.b)
    }
    indices.push(base,base+1,base+2,base,base+2,base+3)
    if(finish) tags.push({first:base,data:new Uint8Array(4).fill(finish)})
  }
  let outdoors=false
  function append(mesh:{positions:number[];colors:number[];indices:number[];blocks:typeof blocks;masonry?:Uint8Array;lamps?:typeof lamps}){
    if(mesh.lamps) lamps.push(...mesh.lamps)
    const offset=positions.length/3
    if(mesh.masonry){
      tags.push({first:offset,data:mesh.masonry})
      // Sculptures and other stone-only additions can stay in the cheaper
      // street shader. Use the complete palette only if a tag needs it.
      outdoors||=mesh.masonry.some(id=>id!==Finish.plain&&id!==Finish.carved&&
        id!==Finish.timber&&id!==Finish.board&&id!==Finish.foliage&&id!==Finish.bark)
    }
    for(const n of mesh.positions) positions.push(n)
    for(const n of mesh.colors) colors.push(n)
    for(const n of mesh.indices) indices.push(offset+n)
    blocks.push(...mesh.blocks)
  }
  if(tracks) append(railway(tracks,key))
  if(key&&roads?.some(r=>r.deck)) append(bridgeShell(roads,bounds(key)))
  for(const [site,build] of [[city.portaNova,portaNova],[city.hortas,hortas],[city.republica,republica],
    [city.municipalFountain,municipalFountain],[city.paco,paco],[city.seChapel,seChapel],
    [city.santaBarbara,santaBarbara],[city.centralBandstand,centralBandstand]] as const){
    if(key===cell(site.x,site.z).join(',')) append(build(site,grade(grid,site.x,site.z)))
  }
  for(const site of city.vinhaFountains) if(key===cell(site.x,site.z).join(','))
    append(vinha(site,(x,z)=>grade(grid,x,z)))
  for(const site of city.terraces) if(key===cell(site.x,site.z).join(','))
    append(terrace(site,(x,z)=>grade(grid,x,z)))
  for(const site of city.gateFurniture) if(key===cell(site.x,site.z).join(','))
    append(gateFurniture(site,(x,z)=>grade(grid,x,z)))
  if(key===cell(city.theatro.x,city.theatro.z).join(','))
    append(theatroBeds(city.theatro,(x,z)=>grade(grid,x,z)))
  for(const {x,z,a,kind,scale,rings,woodland,species,length,height,depth,variant,tint:propTint,index} of props){
    if(kind==='parked'){
      blocks.push({rings:rings!})
      continue
    }
    const paving=deck?.(x,z)
    world.makeRotationY(-a).scale(size.setScalar(scale)).setPosition(x,paving??grade(grid,x,z)+.02,z)
    if(kind==='chevrons'||kind==='roundabout'){
      const board=kind==='chevrons',metal=0x868e93,white=0xf7f8ec
      for(const post of board?[-.71,.71]:[0]){
        const h=board?1.8:2.55
        shape(cylinder,metal,post,h/2,0,.082,h,.082)
        const ring:number[]=[]
        for(let i=0;i<8;i++){
          v.set(post+.065*Math.cos(i*Math.PI/4),0,.065*Math.sin(i*Math.PI/4)).applyMatrix4(world)
          ring.push(v.x,v.z)
        }
        blocks.push({rings:[ring]})
      }
      if(board){
        shape(box,metal,0,1.58,.05,2.16,.68,.06)
        shape(box,0x26282a,0,1.58,.09,2.12,.64,.025)
        for(const x of [-.8,-.27,.26,.79]) for(const sign of [-1,1])
          shape(box,0xffcb22,x,1.58+sign*.137,.116,.17,.4,.018,new Vector3(-sign,.99,0).normalize())
      }else{
        shape(disk,metal,0,2.49,.05,.86,.06,.86,front)
        shape(disk,white,0,2.49,.09,.84,.025,.84,front)
        shape(disk,0x1261bb,0,2.49,.11,.8,.02,.8,front)
        for(let i=0;i<3;i++){
          const end=i*2*Math.PI/3
          for(let j=0;j<7;j++){
            const t=end-.2-j*.2
            shape(box,white,.28*Math.cos(t),2.49+.28*Math.sin(t),.13,.061,.067,.012,
              new Vector3(-Math.sin(t),Math.cos(t),0))
          }
          for(const side of [-1,1]){
            const t=end+side*.77
            shape(box,white,.28*Math.cos(end)+.056*Math.sin(t),2.49+.28*Math.sin(end)-.056*Math.cos(t),
              .14,.05,.137,.012,new Vector3(-Math.sin(t),Math.cos(t),0))
          }
        }
      }
      continue
    }
    if(kind==='gardenWall'||kind==='gardenGate'||kind==='pool'||kind==='gardenShed'||kind==='planting'){
      // Garden props (stage 3A1 smoke): parameterized walls, gates, pools,
      // sheds and planting adapted from the original Sol Nascente garden
      // tables. Visuals and collision rings are emitted together; each ring
      // matches its visual footprint. Local +X runs along `a`, +Z across.
      // Omitted fields resolve to the shared documented defaults so drafts
      // and reviewed records bake identically from either path.
      const g=resolveGarden({model:kind,variant,length,height,depth,scale})
      // shape() receives UNSCALED local dimensions: the world matrix above
      // already applies `scale`. Collision rings are built in world space
      // manually, so they take the scaled dimensions.
      const v=g.variant,L=g.length,D=g.depth??0
      const ca=Math.cos(a),sa=Math.sin(a)
      const rect=(halfL:number,halfT:number)=>{
        const pts:number[]=[]
        for(const [u,t] of [[-1,-1],[1,-1],[1,1],[-1,1]] as const)
          pts.push(x+ca*halfL*u-sa*halfT*t,z+sa*halfL*u+ca*halfT*t)
        return pts
      }
      if(kind==='gardenWall'){
        const Tv=g.depth??.19,Hh=g.height??1.4
        const body=propTint??(v==='white'?0xf2efe7:v==='vine'?0xc9c1aa:
          v==='rail'||v==='portal'?0xf2dfa8:v==='screen'?0xe2e1d7:0xe4dac3)
        if(v==='sloped'){
          // forecourt33 slopedWall() meter walls (authoritative source
          // src/streets/solnascente/solnascenteGardens.js): a parallelogram
          // with PLUMB ends — front/back faces from lo-.45 to lo+H with
          // sloped top/bottom edges, a granite top face, a coping beam
          // (.06 x .22) at top+.03 and a thin rail at top+.11. Plumb end caps
          // are added (the source hides them behind the forecourt piers).
          // The recessed meter doors stay follow-up props.
          const cap=0xc7c0b2,base=grade(grid,x,z),worldL=L*scale
          const lo0=(grade(grid,x-ca*worldL/2,z-sa*worldL/2)-base)/scale
          const lo1=(grade(grid,x+ca*worldL/2,z+sa*worldL/2)-base)/scale
          const dLo=lo1-lo0,len=Math.hypot(L,dLo),tilt=Math.atan2(dLo,L)
          const axis=new Vector3(-Math.sin(tilt),Math.cos(tilt),0)
          const u0=-L/2,u1=L/2,b0=lo0-.45,b1=lo1-.45,t0=lo0+Hh,t1=lo1+Hh,zs=.09
          const wall=propTint??0xede6d5,midTop=(t0+t1)/2
          quad([[u0,b0,zs],[u1,b1,zs],[u1,t1,zs],[u0,t0,zs]],wall,Finish.plaster)
          quad([[u1,b1,-zs],[u0,b0,-zs],[u0,t0,-zs],[u1,t1,-zs]],wall,Finish.plaster)
          quad([[u0,t0,zs],[u1,t1,zs],[u1,t1,-zs],[u0,t0,-zs]],cap,Finish.ashlar)
          quad([[u0,b0,-zs],[u0,b0,zs],[u0,t0,zs],[u0,t0,-zs]],wall,Finish.plaster)
          quad([[u1,b1,zs],[u1,b1,-zs],[u1,t1,-zs],[u1,t1,zs]],wall,Finish.plaster)
          shape(box,cap,0,midTop+.03,0,len,.06,.22,axis,false,Finish.ashlar)
          shape(box,0xd7d6cf,0,midTop+.11,.02,Math.max(len-.12,.04),.055,.045,axis,false,Finish.metal)
          blocks.push({rings:[rect(L*scale/2,.11*scale)]})
          continue
        }
        // One whole-row collision ring at the record depth: the source uses
        // .187 for shared boundary walls, .174 for frontage strips and .132
        // for rear walls (solnascentePlots.js), carried per record.
        blocks.push({rings:[rect(L*scale/2,Tv*scale/2)]})
        // partition() (solnascenteGardens.js): ceil(worldLength/5.276)
        // terrain-following sections with alternating heights, an end pier
        // per section and vine foliage; rail/portal/screen rows bake as
        // railWall(). Section anchors sample the terrain grid.
        const worldL=L*scale,n=Math.max(1,Math.ceil(worldL/5.276))
        const localSpan=L/n,base=grade(grid,x,z)
        const anchor=(t:number)=>grade(grid,x+ca*worldL*t,z+sa*worldL*t)
        for(let i=0;i<n;i++){
          const tm=(i+.5)/n,lx=(tm-.5)*L
          const ly=(anchor(tm)-base)/scale,next=(anchor((i+1)/n)-anchor(tm))/scale
          if(v==='rail'||v==='portal'||v==='screen'){
            // railWall(): pale metal rail, portal leaves or glass screen.
            const gate=v==='portal',screen=v==='screen'
            const baseH=screen?Hh-.627:Hh,height=screen?.816:gate?.672:.513
            const y0=gate?1.622:baseH,c=screen?0x42484a:body
            if(gate){
              const W=localSpan*.479
              for(const k of [-1,1]){
                shape(box,0xa7a6a0,lx+k*W*.5,ly+.546,0,W-.043,2.19,.103,up,false,Finish.metal)
                shape(box,0x535e5b,lx+k*(W-.11),ly+.623,0,.063,2.07,.116,up,false,Finish.metal)
              }
            }else{
              shape(box,body,lx,ly+(baseH-.542)/2,0,localSpan+.047,baseH+.543,.184,up,false,Finish.plaster)
              shape(box,shade(body,.836),lx,ly+baseH,0,localSpan+.11,.079,.226,up,false,Finish.ashlar)
            }
            if(screen){
              shape(box,0x94a1a0,lx,ly+y0+.397,0,localSpan,.814,.045,up,false,Finish.glass)
              shape(box,0x42484a,lx,ly+y0+.818,0,localSpan,.045,.086,up,false,Finish.metal)
            }else{
              for(const vv of [.077,height-.107])
                shape(box,0xf8f8f2,lx,ly+y0+vv,0,localSpan,.041,.067,up,false,Finish.metal)
              const nb=Math.max(1,Math.floor(localSpan/.194))
              for(let j=0;j<nb;j++){
                const u=localSpan*((j+.5)/nb-.5)
                shape(box,0xf5efe4,lx+u,ly+y0+height*.48,0,.027,height,.028,up,false,Finish.metal)
                if(gate) shape(cylinder,0xf5efe4,lx+u,ly+y0+height+.05,0,.078,.127,.078,up,false,Finish.carved)
              }
            }
            for(const k of [-1,1]){
              const Y=y0+height+next*k+.166,W=screen?.069:gate?.382:.221
              const px=lx+k*(localSpan*.5-.035)
              shape(box,c,px,ly+Y*.5-.337,0,W,Y+.674,W,up,false,Finish.plaster)
              if(!screen){
                shape(box,0xf8f8f2,px,ly+Y,0,W+.09,.106,W+.089,up,false,Finish.ashlar)
                shape(cylinder,0xf5efe4,px,ly+Y+.166,0,W*1.1,.254,W*1.1,up,false,Finish.carved)
              }
            }
            continue
          }
          if(index===21){
            // source partition() special case (authoritative src/streets
            // version): walls[] row 21 is house 33's SW side-yard fence —
            // pale cream horizontally-divided metal panels (0xe7e1d1)
            // framed by brushed grey steel posts (0x767b7e) at pH=1.34,
            // skipping fence, piers and vine foliage entirely.
            const pf=0xe7e1d1,st=0x767b7e,pH=1.34
            shape(box,pf,lx,ly+pH*.5-.18,0,localSpan-.04,pH+.36,.075,up,false,Finish.metal)
            for(const dy of [.02,pH*.48,pH])
              shape(box,st,lx,ly+dy,0,localSpan+.02,.055,.105,up,false,Finish.metal)
            for(const s2 of [-1,1])
              shape(box,st,lx+s2*localSpan*.5,ly+pH*.5+.02,0,.085,pH+.12,.115,up,false,Finish.metal)
            continue
          }
          const section=Hh-.069*(i%2)
          // fence(): stucco body with granite coping.
          shape(box,body,lx,ly+(section-.542)/2,0,localSpan+.04,section+.543,.184,up,false,Finish.plaster)
          shape(box,shade(body,.836),lx,ly+section,0,localSpan+.103,.079,.226,up,false,Finish.ashlar)
          // End pier with cap, stepped by the terrain delta to the next anchor.
          const px=lx+localSpan*.5
          shape(box,body,px,ly+Hh*.369+next,0,.275,Hh+.603,.31,up,false,Finish.ashlar)
          shape(box,shade(body,.814),px,ly+Hh*.869+.311+next,0,.31,.095,.361,up,false,Finish.ashlar)
          // Vine rows carry three foliage ellipses per section (source
          // partition()); the wall colour alone is not the whole row.
          if(v==='vine')for(let j=0;j<3;j++)
            shape(shoots,j%2===0?0x446132:0x586636,lx+(j-1)*localSpan*.312,
              ly+Hh+.231-j*.063,.095,localSpan*.243,.464,.461,up,false,Finish.foliage)
        }
        continue
      }
      if(kind==='gardenGate'){
        const car=v==='car',Hh=g.height??(car?1.34:1.42)
        const leaf=propTint??(car?0xb1b7bc:v==='panel'?0xd7d2c5:0xf2eee3),frame=0x767b7e
        if(car){
          // forecourt33 sliding driveway gate: leaf spans [glo+.04, glo+gH]
          // (bottom raised .04, top inset .04 below the post tops), faces at
          // z=±.042, three frame beams at dy and three posts centred
          // gH*.5+.02 (authoritative src/streets source).
          shape(box,leaf,0,Hh/2+.02,0,L,Hh-.04,.084,up,false,Finish.metal)
          for(const dy of [.05,Hh*.47,Hh]) shape(box,frame,0,dy,0,L,.06,.095,up,false,Finish.metal)
          for(const u of [-L/2+.03,0,L/2-.03])
            shape(box,frame,u,Hh/2+.02,0,.07,Hh+.04,.095,up,false,Finish.metal)
        }else if(v==='panel'){
          // forecourt33 pedestrian gate: a SOLID framed panel — pgW x pgH
          // x .065 leaf (0xd7d2c5) with three vertical and two horizontal
          // frame bars (0x767b7e). Not an open wicket.
          shape(box,leaf,0,Hh/2,0,L,Hh,.065,up,false,Finish.metal)
          for(const u of [-L/2+.025,-L*.19,L/2-.025])
            shape(box,frame,u,Hh/2,0,.045,Hh+.02,.085,up,false,Finish.metal)
          for(const dy of [.03,Hh-.02])
            shape(box,frame,0,dy,0,L,.045,.085,up,false,Finish.metal)
        }else{
          // Generic forecourt() wicket() at near level: a SOLID slab
          // (W x H*1.135 x .083) with decorative baluster overlays, stiles,
          // handle and top rail — the source wicket is solid at every LOD.
          shape(box,leaf,0,Hh*.443-.043,0,L,Hh*1.135,.083,up,false,Finish.metal)
          // Balusters are zero-thickness panels at z+.049 (source b.panel),
          // vertical branch n=floor(W/.168); the horizontal branch (concrete
          // styles) is not ported to the prop bake.
          const n=Math.floor(L/.168)
          for(let i=1;i<n;i++){
            const bx=-L/2+L*i/n,by=Hh*.446,bh=Hh*1.087
            quad([[bx-.006,by-bh/2,.049],[bx+.006,by-bh/2,.049],[bx+.006,by+bh/2,.049],[bx-.006,by+bh/2,.049]],
              shade(leaf,.772),Finish.metal)
          }
          for(const s2 of [-1,1])
            shape(box,shade(leaf,1.083),s2*L*.483,Hh*.451,.051,.056,Hh*1.13,.052,up,false,Finish.metal)
          shape(box,0xa7a6a0,L*.5-.184,.861,.102,.044,.194,.058,up,false,Finish.metal)
          shape(box,shade(leaf,.832),0,Hh,0,L+.045,.043,.15,up,false,Finish.metal)
        }
        blocks.push({rings:[rect(L*scale/2,.075*scale)]})
        continue
      }
      if(kind==='pool'){
        // Source pool (authoritative src/streets/solnascente/solnascenteCourts.js):
        // h=.846 circular / .622 rectangular; BOTH variants carry the same
        // metal ladder (three boxes per side) and three zinc steps.
        const aqua=propTint??0x5ebed8,ivory=0xf5efe4,metal=0xa7a6a0,zinc=0xd7d8d2
        const circular=v==='circular',h=circular?.846:.622,edge=circular?L/2:D/2
        if(circular){
          const r=L/2
          // Tapered basin (top r, bottom r-.041) spanning -.4025...8605 with
          // the water plane top at .762, 16 ivory rim beams at .846 and 8
          // zinc support beams down to -.189 — water below the rim.
          shape(basinGeo(L),0x417e9f,0,.229,0,L,1.263,L,up,false,Finish.ashlar)
          shape(disk,0x417e9f,0,-.3925,0,L-.082,.02,L-.082,up,false,Finish.ashlar)
          shape(disk,aqua,0,.742,0,L,.04,L,up,false,Finish.water)
          for(let i=0;i<16;i++){
            const t=i*Math.PI/8,nt=t+Math.PI/8
            const ax=Math.cos(t)*r,az=Math.sin(t)*r,bx=Math.cos(nt)*r,bz=Math.sin(nt)*r
            const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
            shape(box,ivory,(ax+bx)/2,.846,(az+bz)/2,.073,len,.059,new Vector3(dx/len,0,dz/len),false,Finish.carved)
            if(i%2===0) shape(box,zinc,ax,.3285,az,.063,1.035,.055,up,false,Finish.metal)
          }
          const ring:number[]=[]
          for(let i=0;i<14;i++){const t=i*Math.PI/7;ring.push(x+Math.cos(t)*r*scale,z+Math.sin(t)*r*scale)}
          blocks.push({rings:[ring]})
        }else{
          // Rectangular pool: stone side walls, 0xcfc8b5 end walls, ivory
          // coping centred .654 and the water plane top at .503.
          shape(box,0xc4b49f,-L/2+.115,h*.5-.279,0,.224,h+.582,D,up,false,Finish.ashlar)
          shape(box,0xc4b49f,L/2-.115,h*.5-.279,0,.224,h+.582,D,up,false,Finish.ashlar)
          shape(box,0xcfc8b5,0,h*.5-.279,-D/2+.11,L-.32,h+.582,.222,up,false,Finish.ashlar)
          shape(box,0xcfc8b5,0,h*.5-.279,D/2-.11,L-.32,h+.582,.222,up,false,Finish.ashlar)
          shape(box,aqua,0,.483,0,L-.37,.04,D-.362,up,false,Finish.water)
          for(const s2 of [-1,1]){
            shape(box,ivory,s2*(L/2-.115),h+.032,0,.267,.083,D+.07,up,false,Finish.carved)
            shape(box,ivory,0,h+.032,s2*(D/2-.11),L-.471,.083,.253,up,false,Finish.carved)
          }
          blocks.push({rings:[rect(L*scale/2,D*scale/2)]})
        }
        // Ladder (both variants): rail, top and bottom boxes per side.
        for(const k of [-1,1]){
          const u=k*.159
          shape(box,metal,u,h*.5+.127,edge+.106,.033,h+.361,.034,up,false,Finish.metal)
          shape(box,metal,u,h+.305,edge-.077,.034,.034,.416,up,false,Finish.metal)
          shape(box,metal,u,h+.064,edge-.269,.034,.51,.034,up,false,Finish.metal)
        }
        // Three zinc steps at the centre front (source zinc, not metal).
        for(let i=0;i<3;i++) shape(box,zinc,0,.154+i*.219,edge+.121,.322,.03,.067,up,false,Finish.metal)
        continue
      }
      if(kind==='gardenShed'){
        // Source leanTo (solnascenteCourts.js) is driven by the row index i:
        // H=i>2?2.176:2.331, body i%2?0xd4c4a8:0xe1dfd5, ribbed roof only
        // i===3, chimney only i<3. Reviewed records carry i; drafts keep the
        // variant behaviour.
        const i=index,ribbed=i!==undefined?i===3:v==='leanToRibbed'
        const Hh=height??(i!==undefined?(i>2?2.176:2.331):(ribbed?2.176:2.331))
        const body=propTint??(i!==undefined?(i%2?0xd4c4a8:0xe1dfd5):(ribbed?0xd4c4a8:0xe1dfd5))
        const chimney=i!==undefined?i<3:!ribbed
        shape(box,body,0,Hh*.5-.365,0,L,Hh+.741,D,up,false,Finish.plaster)
        shape(box,ribbed?0xcbc8bc:0xb95939,0,Hh+.051,0,L+.187,.176,D+.209,up,false,Finish.roof)
        shape(box,0x636866,-L*.208,1.005,D/2+.021,L*.298,1.926,.04,up,false,Finish.timber)
        shape(box,0x475f6e,L*.243,1.397,D/2+.015,L*.285,.643,.03,up,false,Finish.glass)
        if(chimney) shape(box,0x42484a,L*.237,Hh+.186,.881,.293,.531,.281)
        blocks.push({rings:[rect(L*scale/2,D*scale/2)]})
        continue
      }
      // planting: young tree or shrub. Reviewed records carry the source
      // smallTree argument i (groups row n*23+i): seed=i*31+7 and crown angle
      // i*.361 exactly as solnascenteGardens.js smallTree; bare drafts fall
      // back to the position hash so they stay deterministic.
      // Trunk collision matches remake trees; size formulas follow the source.
      const seed=index!==undefined?index*31+7:Math.abs(Math.round(31*x+47*z))
      if(v==='shrub'){
        for(let k=0;k<3;k++){
          const t2=seed+k*7,r=.55+.25*Math.abs(Math.sin(t2*1.7))
          shape(shoots,propTint??foliage[(seed+k)%foliage.length]!,(k-1)*.45,.55+.2*k,k%2?.3:-.3,
            r,r*.85,r*.9,up,false,Finish.foliage)
        }
        blocks.push({rings:[rect(.3*scale,.3*scale)]})
        continue
      }
      const Ht=2.741+.31*Math.sin(.63*seed),r=1.341+.302*Math.cos(seed*9.993)
      const lean=.31*Math.sin(seed),tone=treeShades[seed%6]!
      shape(box,0x524332,0,.026,0,.876,.082,.699,up,false,Finish.earth)
      for(const s3 of [-1,1]) shape(box,0x89847e,0,.057,s3*.374,.968,.083,.067)
      // Source smallTree: a leaning trunk beam (0,-.041,0)->(lean,H*.806,-.106)
      // and four branch beams from (lean,H*.602,-.057) to the crown centres.
      const limb=(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,w:number,d:number,c:number)=>{
        const dx=x1-x0,dy=y1-y0,dz=z1-z0,len=Math.hypot(dx,dy,dz)
        shape(box,c,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,w,len,d,new Vector3(dx/len,dy/len,dz/len),false,Finish.bark)
      }
      limb(0,-.041,0,lean,Ht*.806,-.106,.151,.146,0x675342)
      for(let k=0;k<4;k++){
        const t2=(index!==undefined?index*.361:seed*.361)+k*Math.PI*.5,c2=Math.cos(t2),s3=Math.sin(t2)
        // Crown blob radii follow the source smallTree multipliers (r*.762 etc.)
        // against the unit-radius shoots geometry.
        const cx=c2*r*.572,cy=Ht+.508+.251*Math.cos(t2*4.82),cz=s3*r*.583
        limb(lean,Ht*.602,-.057,cx,cy,cz,.081,.072,0x705238)
        shape(shoots,propTint??shade(tone,k%2===0?.954:1.117),cx,cy,cz,
          r*.762,r*.843,r*.764,up,false,Finish.foliage)
      }
      shape(shoots,propTint??shade(tone,1.153),lean,Ht+1.313,.031,r*.894,r*.932,r*.851,up,false,Finish.foliage)
      shape(shoots,propTint??shade(tone,1.24),.069,Ht+1.498,-.411,r*.617,r*.734,r*.614,up,false,Finish.foliage)
      const trunk:number[]=[]
      for(let i=0;i<8;i++){const t2=i*Math.PI/4;trunk.push(x+Math.cos(t2)*.22*scale,z+Math.sin(t2)*.22*scale)}
      blocks.push({rings:[trunk]})
      continue
    }
    const ring:number[]=[]
    const radius=kind==='tree'?.22:kind==='bin'?.24:kind==='classicLamp'?.2:kind==='laneBoard'?.45:.13
    for(let i=0;i<(kind==='bench'?4:8);i++){
      const angle=i*Math.PI/4
      const u=kind==='bench'?(i<2?-.97:.97):Math.cos(angle)*radius
      const t=kind==='bench'?(i===0||i===3?-.32:.32):Math.sin(angle)*radius
      v.set(u,0,t).applyMatrix4(world)
      ring.push(v.x,v.z)
    }
    blocks.push({rings:[ring]})
    if(kind==='zebraSign'){
      const white=0xf5f2e8,ink=0x202c38
      shape(cylinder,0x899093,0,1.33,0,.075,2.66,.075)
      shape(box,white,0,2.46,.05,.79,.79,.047)
      shape(box,0x1558aa,0,2.46,.08,.74,.74,.023)
      for(let j=0;j<20;j++) shape(box,white,0,2.75-j*.029,.099,.031+j*.033,.031,.011)
      shape(disk,ink,.045,2.541,.121,.077,.016,.077,front)
      shape(box,ink,.018,2.422,.12,.064,.162,.014,new Vector3(.26,.97,0).normalize())
      for(const sign of [-1,1]){
        shape(box,ink,sign*.057,2.302,.122,.042,.154,.014,new Vector3(-sign,1,0).normalize())
        shape(box,ink,.024+sign*.068,2.427,.122,.033,.146,.014,new Vector3(-sign,.44,0).normalize())
      }
      for(let j=-2;j<=2;j++) shape(box,ink,j*.096,2.209,.121,.066,.029,.012)
    }else if(kind==='laneBoard'){
      const ink=0x202c3b
      for(const post of [-.38,.38]) shape(cylinder,0x858886,post,1.31,0,.068,2.88,.068)
      shape(box,ink,0,2.63,0,1.78,1.44,.084)
      shape(box,0xf2ad29,0,2.63,.045,1.72,1.38,.018)
      for(const side of [-1,0,1]){
        const x=side*.51,dir=side===-1?-1:1
        const h=side===-1?.64:1.04
        shape(box,ink,x,2.12+h/2,.063,.074,h,.022)
        const y=dir===1?3.18:2.08
        for(let i=0;i<8;i++)
          shape(box,ink,x,y-dir*i*.027,.064,.035+i*.034,.03,.021)
      }
      shape(disk,0x265baf,.51,2.56,.092,.424,.03,.424,front)
      shape(box,0xfffcde,.51,2.56,.113,.316,.128,.012)
      for(let j=0;j<4;j++) shape(box,ink,.405+.07*j,2.58,.121,.046,.048,.009)
      for(const x of [.41,.61]) shape(disk,ink,x,2.493,.121,.052,.009,.052,front)
    }else if(kind==='tree'){
      // Inferred flush granite surrounds only where the whole pit fits.
      const radius=.59
      if(paving!==undefined&&[1,-1].every(s=>[1,-1].every(t=>{
        const h=deck?.(x+s*radius,z+t*radius)
        return h!==undefined&&Math.abs(h-paving)<.04
      }))){
        shape(disk,0x948b7d,0,.008,0,1.16/scale,.056,1.16/scale)
        shape(disk,0x69583d,0,.026,0,.98/scale,.027,.98/scale)
      }
      const seed=Math.abs(Math.round(31*x+47*z))
      // Three short pollards on Rua de São Paulo frame the library's
      // sunshades. Retain the imported trunk positions and collision.
      if(city.blcs.pollards.some(([u,v])=>x===u&&z===v)){
        const bark=0x817561
        world.makeRotationY(-a).setPosition(x,paving??grade(grid,x,z)+.02,z)
        shape(taper,bark,0,1.26,0,.44*scale,2.7,.44*scale)
        for(let i=0;i<5;i++){
          const angle=(i+(seed%7)*.035)*2*Math.PI/5
          const dx=Math.cos(angle)*.765,dz=Math.sin(angle)*.765
          const y=2.6+(seed+3*i)%7*.09
          const axis=new Vector3(dx,y-2.08,dz),length=axis.length()
          shape(cylinder,bark,dx*.5,(y+2.08)*.5,dz*.5,.205,length,.205,axis.normalize())
          shape(crown,0x645845,dx,y,dz,.21,.2,.22)
          shape(taper,bark,dx,y+.32,dz,.09,.7,.09)
          shape(shoots,foliage[(seed+i)%foliage.length]!,dx,y+.83,dz,.74,.82,.74)
        }
        continue
      }
      // The pollarded trees around Campo das Hortas have a high, narrow
      // crown. Keep the mapped trunk and its collision footprint unchanged.
      const [west,north,east,south]=city.hortasStreet.garden
      const pruned=x>=west!&&x<=east!&&z>=north!&&z<=south!
      if(instanced){
        treeInstances.push(x,paving??grade(grid,x,z)+.02,z,-a,scale,treeVariant(seed,pruned,!!woodland,species))
        continue
      }
      const mesh=tree(seed,pruned,!!woodland,species),first=positions.length/3
      for(let i=0;i<mesh.positions.length;i+=3){
        v.fromArray(mesh.positions,i).applyMatrix4(world)
        // Keep the trunk upright. Stretch just the buried root skirt where
        // a downhill point would otherwise emerge on a steep bank.
        if(mesh.positions[i+1]!<0) v.y=Math.min(v.y,grade(grid,v.x,v.z)-.08)
        positions.push(v.x,v.y,v.z)
        colors.push(mesh.colors[i]!,mesh.colors[i+1]!,mesh.colors[i+2]!)
      }
      for(const i of mesh.indices) indices.push(first+i)
      tags.push({first,data:mesh.masonry})
    }else if(kind==='bench'){
      if(instanced){propInstances.push(x,paving??grade(grid,x,z)+.02,z,-a,scale,0);continue}
      for(const side of [-.69,.69]) shape(box,iron,side,.21,0,.1,.56,.52)
      for(let j=0;j<4;j++) shape(box,0xa46036,0,.49,j*.15-.22,1.94,.075,.13)
      for(let j=0;j<2;j++) shape(box,0x925332,0,.67+j*.17,.26,1.94,.15,.075)
      for(const side of [-.69,.69]) shape(box,iron,side,.62,.31,.06,.55,.06)
    }else if(kind==='bin'||kind==='bollard'){
      if(instanced){propInstances.push(x,paving??grade(grid,x,z)+.02,z,-a,scale,kind==='bin'?1:2);continue}
      const d=radius*2
      shape(cylinder,iron,0,.4,0,d,.93,d)
      shape(cylinder,kind==='bin'?0x141d23:0xc2bdb0,0,.78,0,d+.014,.085,d+.014)
      shape(cylinder,0x536165,0,.89,0,d+.025,.07,d+.025)
    }else{
      const classic=kind==='classicLamp',h=classic?3.7:7
      const steel=classic?iron:0x727d80
      v.set(0,classic?3.89:6.9,classic?0:1.55).applyMatrix4(world)
      lamps.push({x:v.x,y:v.y,z:v.z,classic})
      if(instanced&&variant!=='twin'){propInstances.push(x,paving??grade(grid,x,z)+.02,z,-a,scale,classic?4:3);continue}
      shape(taper,steel,0,h/2-.05,0,.18,h+.2,.18)
      shape(taper,steel,0,.29,0,classic?.4:.26,.76,classic?.4:.26)
      if(classic){
        shape(cylinder,iron,0,3.54,0,.27,.11,.27)
        shape(box,0xffedb5,0,3.89,0,.43,.57,.43,up,true)
        for(const u of [-.22,.22]) for(const t of [-.22,.22])
          shape(box,iron,u,3.89,t,.038,.6,.038)
        shape(taper,iron,0,4.27,0,.88,.25,.88)
        shape(cylinder,iron,0,4.45,0,.09,.19,.09)
      }else{
        for(const side of variant==='twin'?[1,-1]:[1]){
          shape(box,steel,0,7,.68*side,.105,.1,1.52)
          shape(box,iron,0,7,1.55*side,.44,.17,1.01)
          shape(box,0xffefd0,0,6.9,1.55*side,.37,.075,.89,up,true)
          if(side<0){
            v.set(0,6.9,-1.55).applyMatrix4(world)
            lamps.push({x:v.x,y:v.y,z:v.z})
          }
        }
      }
    }
  }
  // Share the furniture draw call across street trees, benches and park structures.
  if(key){
    for(const mesh of outdoorMeshes(grid,key,!!large)) append(mesh)
    const solids=large?.get(key)
    if(solids) blocks.push(...solids)
  }
  if(ponds) for(const pond of ponds) append(pondBank(pond))
  const masonry=tags.length?new Uint8Array(positions.length/3):undefined
  for(const {first,data} of tags) masonry!.set(data,first)
  return {positions:new Float32Array(positions),colors:new Float32Array(colors),indices:indexBuffer(indices,positions.length),masonry,outdoors,
    glass:new Float32Array(glass),glassIndices:indexBuffer(glassIndices,glass.length),lamps,blocks,
    ...(instanced?{treeInstances:new Float32Array(treeInstances),propInstances:new Float32Array(propInstances)}:{})}
}
