import * as T from 'three'
import {MeshStandardNodeMaterial,type LightsNode,type Node} from 'three/webgpu'
import {Finish} from '../sites/finishes.mjs'
import type {GroundDetail} from './groundDetail.js'
import {relief} from './materials.js'
import {addLampLight} from './lampGrid.js'
import {attribute,cos,float,mix,positionLocal,positionWorld,sin,step,texture,uniform,vec2,vec3} from 'three/tsl'
import {identity} from './authoring.js'
import {roadMesh,type HeightGrid,type Point,type Road} from './terrain.js'
import type {bounds} from './district.js'
import {skyOcclusionNode,type SkyAO} from './skyOcclusion.js'
import {world} from './world.js'

// Each strip is one repeat along a street, with spare stone beyond both edges.
// The imported centrelines set the alignment. See world/paving.md for
// the photographs and the inferred dimensions of individual stones and bands.
const slab=0,panel=1,square=2,cathedral=3,carriageway=4,corvo=5,forecourt=6,hortas=7
const size=512,strips=8
const sites=world.historicPaving
const finishes:Record<string,number>={slabs:slab,panels:panel,centreSlabs:cathedral,
  squareSetts:carriageway,rectangularSetts:corvo,herringbone:hortas}
type Course={name:string;strip:number;dx:number;dz:number;line:Point[]}
const courses=new Map<string,Course>()
const endCourses=new Map<string,Course>()
for(const {name,kind,surface,line:points} of sites.streets){
  const strip=finishes[surface]
  if(typeof strip!=='number'||points.length<2||points.some(p=>p.length!==2||!p.every(Number.isFinite)))
    throw Error('Invalid historic paving on '+name)
  const line=points as Point[]
  const [x0,z0]=line[0]!,[x1,z1]=line[line.length-1]!
  const length=Math.hypot(x1-x0,z1-z0)
  // Consecutive stretches can change name or finish inside a junction. Their
  // overlapping caps must project onto one continuous axis on both sides.
  const previous=endCourses.get([kind,x0,z0].join(','))
  const course=previous?{...previous,name,strip}:
    {name,strip,line:line.slice(),dx:(x1-x0)/length,dz:(z1-z0)/length}
  if(previous) course.line.push(...line.slice(1))
  endCourses.set([kind,x1,z1].join(','),course)
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1]!,[u,v]=line[i]!
    // Same directed identity as an editor pavement. A snapshot reordering or
    // a width preview is harmless. A split or a change of way needs review.
    const key=identity({x,z,u,v,kind,id:0,width:0})
    if(!((u-x)*course.dx>0)||courses.has(key)) throw Error('Review historic paving on '+key)
    courses.set(key,course)
  }
}

function courseOf(road:Road){
  if(!road.name) return
  const course=courses.get(identity(road))
  if(course?.name===road.name) return course
}

// Low-contrast polygonal flags immediately west of the arch. A jittered
// lattice wraps in both directions. The nearest two centres define the joint.
function irregularFlags(data:Uint8ClampedArray,random:()=>number){
  const points=Array.from({length:256},()=>({x:4+random()%24,y:4+random()%24,tone:160+random()%22}))
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const a=x>>5,b=y>>5
    let first=Infinity,second=Infinity,tone=0
    for(let j=b-1;j<=b+1;j++) for(let i=a-1;i<=a+1;i++){
      const p=points[(j&15)*16+(i&15)]!
      const dx=x-i*32-p.x,dy=y-j*32-p.y,d=dx*dx+dy*dy
      if(d<first){second=first;first=d;tone=p.tone}
      else if(d<second) second=d
    }
    const joint=second-first<58
    const v=(joint?141:tone)+(random()-128)*.10
    const k=4*((forecourt*size+y)*size+x)
    data[k]=v+6
    data[k+1]=v
    data[k+2]=v-6
    data[k+3]=joint?92:183
  }
}

let shared:T.DataTexture|undefined
function stoneAtlas(){
  if(shared) return shared
  // The warmest flecks on pale crossing stones can exceed 255. Saturate
  // while baking so a bright red channel can never wrap to cyan.
  const data=new Uint8ClampedArray(size*size*strips*4)
  let seed=873
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed>>>24
  }
  // RGB is sRGB stone, alpha is linear height for the shallow mortar joints.
  // Wrap a whole block across the repeat so its grain and joints meet.
  function block(strip:number,x:number,y:number,w:number,h:number,grey:number,warm=0){
    const small=w<20&&h<20
    const value=grey+(random()-128)*(small?.14:.087)
    const tint=warm+(random()-128)*.032
    const level=184+(random()>>3)
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const a=Math.min(i,w-1-i),b=Math.min(j,h-1-j)
      const joint=i===0||j===0||small&&a+b<1
      const grain=(random()-128)*.11
      const shade=(joint?small?.54:.60:a+b<2?.83:1)
      const k=4*((strip*size+((y+j)&(size-1)))*size+((x+i)&(size-1)))
      data[k]=(value+tint+grain)*shade
      data[k+1]=(value+grain)*shade
      data[k+2]=(value-tint+grain)*shade
      data[k+3]=joint?62:level+grain
    }
  }
  // Random staggered rectangular courses, leaving no partial stone at a repeat.
  function coursesOfStone(strip:number,y:number,rows:number,h:number,unit:number,grey:number,warm:number){
    for(let row=0;row<rows;row++){
      const start=random()%unit
      for(let x=0;x<size;){
        const w=Math.min(size-x,unit*(1+(random()%3)))
        block(strip,start+x,y+row*h,w,h,grey,warm)
        x+=w
      }
    }
  }
  // Split some pairs of flagstones across the course, others lengthways.
  for(let x=0;x<size;x+=64) for(let y=160;y<352;y+=64){
    const across=random()<132
    for(let i=0;i<2;i++) block(slab,x+(across?32*i:0),y+(across?0:32*i),
      across?32:64,across?64:32,177,4)
  }
  for(const side of [0,1]){
    coursesOfStone(slab,side?368:0,4,36,32,175,5)
    coursesOfStone(slab,side?352:144,1,16,48,165,5)
    coursesOfStone(panel,side?352:0,4,40,32,164,1)
  }
  // Warm square panels separated by one grey course towards the Arcada.
  for(let x=0;x<size;x+=32) for(let y=160;y<352;y+=32)
    block(panel,x,y,32,32,x%256===0?166:167,x%256===0?1:24)
  function setts(strip:number,w:number,h:number,grey:number,warm:number){
    for(let y=0;y<size;y+=h){
      const start=random()%w
      for(let x=0;x<size;x+=w) block(strip,x+start,y,w,h,grey,warm)
    }
  }
  setts(square,4,4,204,10)
  for(let k=0;k<size;k+=256){
    block(square,k,0,14,size,102,3)
    block(square,0,k+121,size,14,102,3)
  }
  setts(cathedral,8,8,126,4)
  for(const y of [0,348]) block(cathedral,0,y,14,164,173,4)
  for(const y of [164,336]) coursesOfStone(cathedral,y,1,12,48,164,4)
  coursesOfStone(cathedral,176,5,32,32,188,4)
  setts(carriageway,8,8,127,3)
  setts(corvo,8,16,119,2)
  // The narrow Campo das Hortas lane and zebra bars each fit in half a
  // strip. Turn a 2:1 herringbone bond diagonally as on the garden side.
  for(let y=0;y<size;y+=8) for(let x=0;x<size;x+=8){
    if((x+y)%32===0) block(hortas,x,y,16,8,132,5)
    if((x+y)%32===16) block(hortas,x,y,8,16,132,5)
  }
  const field=new Uint32Array(data.buffer,hortas*size*size*4)
  const bond=field.slice()
  for(let y=size/2;y<size;y++) for(let x=0;x<size;x++)
    field[y*size+x]=bond[((y-x)&(size-1))*size+((x+y)&(size-1))]!
  for(let y=0;y<size/2;y+=8) for(let x=0;x<size;x+=8) block(hortas,x,y,8,8,218,14)
  irregularFlags(data,random)
  const map=new T.DataTexture(new Uint8Array(data.buffer),size,size*strips)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  shared=map
  return map
}

type BaseMaterial=T.MeshStandardMaterial|MeshStandardNodeMaterial
function materialFor(base:BaseMaterial,drive:boolean,terrain?:GroundDetail,skyAO?:SkyAO,lampLight?:Node<'vec3'>,outdoorLights?:LightsNode){
  const material=new MeshStandardNodeMaterial()
  const coord=attribute('historicPaving','vec3')
  // The station fork changes to asphalt immediately after the crossing.
  const isDrive=uniform(drive?1:0)
  const course=coord.z.max(0)
  const useStone=mix(course,course.mul(step(sites.stationForkX,positionLocal.x)),isDrive)
  const between=(range:number[])=>step(range[0]!,positionLocal.x).mul(step(positionLocal.x,range[1]!))
  const paving=mix(coord.y,coord.y.fract().add(square),between(sites.soutoSquareX))
  const band=mix(mix(paving,coord.y.fract().add(forecourt),between(sites.forecourtX)),coord.y,isDrive)
  const stone=texture(stoneAtlas(),vec2(coord.x,band.div(strips)))
  let color=mix(texture(base.map!).rgb,stone.rgb,useStone)
  let height=mix(texture(base.bumpMap!).r,stone.a,useStone).mul(uniform(base.bumpScale))
  const rough=base.roughnessMap?texture(base.roughnessMap).g:float(base.roughness)
  let finish=mix(rough,mix(float(.78),float(.89),isDrive),useStone)
  if(terrain){
    // A negative ID carries a mapped road surface. A surveyed historic
    // course always takes precedence, including at a change of finish.
    const id=coord.z.negate(),paint=step(.5,id),detail=terrain.detail(id,coord.xy)
    const is=(n:number)=>step(id.sub(n).abs(),float(.45))
    let tint=mix(vec3(.50,.435,.346),vec3(.34,.235,.157),is(Finish.earth))
    tint=mix(tint,vec3(.155,.164,.175),is(Finish.asphalt))
    tint=mix(tint,vec3(.29,.29,.26),is(Finish.calcada))
    tint=mix(tint,vec3(.505,.49,.445),is(Finish.concrete))
    tint=mix(tint,vec3(.36,.195,.09),is(Finish.board))
    color=mix(color,detail.tone.mul(tint),paint)
    height=mix(height,detail.height,paint)
    finish=mix(finish,detail.rough,paint)
  }
  const macro=sin(positionWorld.x.mul(.11).add(positionWorld.z.mul(.08))).mul(cos(positionWorld.z.mul(.09).sub(positionWorld.x.mul(.06))))
  material.colorNode=color.mul(macro.mul(.055).add(1))
  material.normalNode=relief(height)
  material.roughnessNode=finish.add(macro.mul(.05)).clamp(.35,.98)
  if(skyAO) material.aoNode=skyOcclusionNode(skyAO,{offset:0,strength:.48})
  if(outdoorLights) material.lightsNode=outdoorLights
  addLampLight(material,lampLight)
  // The worker overlaps the rounded ends of intersecting paths. Give the
  // surveyed surface a millimetre of priority over the generic side paths.
  material.positionNode=positionLocal.add(vec3(0,course.mul(.001),0))
  return material
}

// Evaluate the same course on both sides of a cell edge and on overlapping
// end caps. The longitudinal coordinate never restarts at a bend.
function across(course:Course,x:number,z:number){
  const {line,dx}=course
  let i=1
  while(i<line.length-1&&(x-line[i]![0])*dx>0) i++
  const [a,b]=line[i-1]!,[c,d]=line[i]!
  return (z-b-(x-a)*(d-b)/(c-a))*dx
}

export function historicPaving(base:BaseMaterial,drive=false,terrain?:GroundDetail,skyAO?:SkyAO,lampLight?:Node<'vec3'>,outdoorLights?:LightsNode){
  let material:MeshStandardNodeMaterial|undefined,mixed:MeshStandardNodeMaterial|undefined
  return (geometry:T.BufferGeometry,roads:Road[],grid:HeightGrid,area:ReturnType<typeof bounds>,ends?:number[]):T.Material=>{
    const vertices=geometry.getAttribute('position').array
    let coords:Float32Array|undefined
    let cursor=0,mapped=false,index=0
    for(const road of roads){
      if((road.kind<6)!==drive||road.kind===7) continue
      let start=cursor
      if(ends) cursor=ends[index++]!
      const course=courseOf(road)
      if(!course&&!(road.finish&&terrain)) continue
      if(!ends){
        // Standalone meshes made with roadMesh have no worker run table.
        const strip=roadMesh(grid,[road],0,area)
        if(!strip.length) continue
        search: for(;start+strip.length<=vertices.length;start+=9){
          for(let i=0;i<strip.length;i++) if(vertices[start+i]!==Math.fround(strip[i]!)) continue search
          break
        }
        if(start+strip.length>vertices.length) continue
        cursor=start+strip.length
      }
      if(cursor<=start) continue
      coords??=new Float32Array(vertices.length)
      const repeat=drive?8:6.4
      if(!course){
        mapped=true
        const dx=road.u-road.x,dz=road.v-road.z,len=Math.hypot(dx,dz)
        for(let i=start;i<cursor;i+=3){
          const x=vertices[i]!,z=vertices[i+2]!
          coords[i]=(x*dx+z*dz)/(1.4*len)
          coords[i+1]=(z*dx-x*dz)/(2.8*len)
          coords[i+2]=-road.finish!
        }
        continue
      }
      for(let i=start;i<cursor;i+=3){
        const x=vertices[i]!,z=vertices[i+2]!
        coords[i]=(x*course.dx+z*course.dz)/repeat
        coords[i+1]=course.strip+(course.strip===hortas?.75:.5)+across(course,x,z)/repeat
        coords[i+2]=1
      }
    }
    if(!coords) return base
    geometry.setAttribute('historicPaving',new T.BufferAttribute(coords,3))
    if(terrain||mapped) return mixed??=materialFor(base,drive,terrain,skyAO,lampLight,outdoorLights)
    return material??=materialFor(base,drive,undefined,skyAO,lampLight,outdoorLights)
  }
}

// Keep the compiler's zebra bars and their existing draw. Only those inside a
// photographed crossing use light setts. Other white markings share this layer.
const crossingKey=(x:number,z:number)=>[Math.round(10*x),Math.round(10*z)].join(',')
const crossings=new Set(sites.paleCrossings.map(([x,z])=>crossingKey(x!,z!)))
export function historicCrossings(base:BaseMaterial,skyAO?:SkyAO,lampLight?:Node<'vec3'>,outdoorLights?:LightsNode){
  let material:MeshStandardNodeMaterial|undefined
  return (geometry:T.BufferGeometry,roads:Road[]):T.Material=>{
    const p=geometry.getAttribute('position').array
    let coords:Float32Array|undefined
    const seen=new Set<string>()
    for(const road of roads){
      if(!road.crossings||!courseOf(road)) continue
      for(const {x,z,dir,length} of road.crossings){
        const key=crossingKey(x,z)
        if(!crossings.has(key)||seen.has(key)) continue
        seen.add(key)
        const c=Math.cos(dir),s=Math.sin(dir)
        triangles: for(let i=0;i<p.length;i+=9){
          for(let j=i;j<i+9;j+=3){
            const dx=p[j]!-x,dz=p[j+2]!-z
            // Compiler rounds each corner to centimetres before clipping.
            if(Math.abs(dx*s-dz*c)>length/2+.01||Math.abs(dx*c+dz*s)>road.width/2+.01)
              continue triangles
          }
          coords??=new Float32Array(p.length)
          for(let j=i;j<i+9;j+=3){
            const dx=p[j]!-x,dz=p[j+2]!-z
            coords[j]=(dx*c+dz*s)/8
            coords[j+1]=(hortas+.25+(dx*s-dz*c)/8)/strips
            coords[j+2]=1
          }
        }
      }
    }
    if(!coords) return base
    geometry.setAttribute('historicPaving',new T.BufferAttribute(coords,3))
    if(!material){
      const coord=attribute('historicPaving','vec3')
      const stone=texture(stoneAtlas(),coord.xy)
      const {r,g,b}=base.color
      material=new MeshStandardNodeMaterial({roughness:base.roughness})
      material.colorNode=mix(vec3(r,g,b),stone.rgb,coord.z)
      material.normalNode=relief(stone.a.mul(coord.z).mul(.028))
      if(skyAO) material.aoNode=skyOcclusionNode(skyAO,{offset:0,strength:.48})
      if(outdoorLights) material.lightsNode=outdoorLights
      addLampLight(material,lampLight)
    }
    return material
  }
}
