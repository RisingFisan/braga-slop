import {centralTunnelMesh,nearCentralTunnel,type Point3} from './centralTunnel.js'
import * as T from 'three'
import {MeshStandardNodeMaterial,type LightsNode,type Node} from 'three/webgpu'
import {abs,attribute,clamp,cos,dot,float,floor,fract,max,mix,positionWorld,screenCoordinate,sin,smoothstep,step,uniform,vec2,vec3,vertexColor} from 'three/tsl'
import {bounds} from './district.js'
import {cellSize} from './cells.js'
import {boundsOverlap,bridgeOverlap,crossingMesh,nearCrossing,openings} from './crossing.js'
import {bakeRoof,farRoof} from './roof.js'
import {world} from './world.js'
import {distantBasilica,distantSanctuary} from './sanctuaryView.js'
import {columns,grade,groundMesh,groundNormal,north,rows,step as terrainStep,west,type HeightGrid} from './terrain.js'
import {plazaBounceNode,skyOcclusionNode,type SkyAO} from './skyOcclusion.js'
import {createTreeImpostors,type TreeStand} from './treeImpostors.js'

export type SkylinePoly = [number[][],number,number,number,number,number,number,number?]
export interface SkylineTile {
  ground?:number[]
  cover?:string
  crowns?:number[]
  wood?:number[]
  blocks:number[][]
  styles?:number[]
  polys?:SkylinePoly[]
  roads?:number[]
}
type Skyline=Record<string,SkylineTile>
type Vertex=[number,number,number]
type FarAttr=readonly [number,number,number,number]
type FarStyle=readonly [number,number,number]
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d?:Vertex)=>void
type FarFace=(tint:number,a:Vertex,b:Vertex,c:Vertex,d?:Vertex,attrA?:FarAttr,attrB?:FarAttr,attrC?:FarAttr,attrD?:FarAttr)=>void
type Buffers={vertices:number[];colors:number[];indices:number[];groundIndices?:number;farWall?:number[]}
export function batch(material:T.Material,draw:(face:Face)=>void,buffers?:Buffers){
  const {vertices,colors,indices,farWall}=buffers??{vertices:[],colors:[],indices:[]}
  const color=new T.Color()
  draw((tint,a,b,c,d)=>{
    const n=vertices.length/3
    vertices.push(...a,...b,...c)
    indices.push(n,n+1,n+2)
    if(farWall) farWall.push(0,0,0,0,0,0,0,0,0,0,0,0)
    if(d){
      vertices.push(...d)
      indices.push(n,n+2,n+3)
      if(farWall) farWall.push(0,0,0,0)
    }
    color.setHex(tint)
    for(let i=0;i<(d?4:3);i++) colors.push(color.r,color.g,color.b)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(farWall) geometry.setAttribute('farWall',new T.Float32BufferAttribute(farWall,4))
  geometry.setIndex(indices)
  // The shared grid supplies its own normals. Only accumulate triangles
  // for the trees and buildings appended after it in this draw call.
  const first=buffers?.groundIndices,index=geometry.index!
  if(first) geometry.setIndex(new T.BufferAttribute(index.array.subarray(first),1))
  geometry.computeVertexNormals()
  if(first) geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return new T.Mesh(geometry,material)
}
const zeroAttr:FarAttr=[0,0,0,0]
const treeAttr:FarAttr=[0,0,0,2]
const masonryAttr:FarAttr=[0,0,0.7,3]
const roofAttr:FarAttr=[0,0,1,4]
const roadAttr:FarAttr=[0,0,0,5]
const gableEndAttr:FarAttr=[0,0,1,3]
function farBatch(material:T.Material,draw:(face:FarFace)=>void,buffers?:Buffers){
  const data=buffers??{vertices:[],colors:[],indices:[]}
  const farWall=data.farWall??new Array<number>((data.vertices.length/3)*4).fill(0)
  const {vertices,colors,indices}=data
  const color=new T.Color()
  const emit:FarFace=(tint,a,b,c,d,aa=zeroAttr,ab=aa,ac=aa,ad=aa)=>{
    const n=vertices.length/3
    vertices.push(...a,...b,...c)
    indices.push(n,n+1,n+2)
    farWall.push(aa[0],aa[1],aa[2],aa[3],ab[0],ab[1],ab[2],ab[3],ac[0],ac[1],ac[2],ac[3])
    if(d){
      vertices.push(...d)
      indices.push(n,n+2,n+3)
      farWall.push(ad[0],ad[1],ad[2],ad[3])
    }
    color.setHex(tint)
    for(let i=0;i<(d?4:3);i++) colors.push(color.r,color.g,color.b)
  }
  draw(emit)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('farWall',new T.Float32BufferAttribute(farWall,4))
  geometry.setIndex(indices)
  const first=data.groundIndices,index=geometry.index!
  if(first) geometry.setIndex(new T.BufferAttribute(index.array.subarray(first),1))
  geometry.computeVertexNormals()
  if(first) geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return new T.Mesh(geometry,material)
}

// The same land kinds as scenery.groundColours, softened at a distance.
const land=[0xc4bda3,0x6799a0,0x73935d,0x9eb771,0xb7bd80,0xc0b8a9,0x96948c,0x80a76d,0x819d53,0x679d9d]
  .map(hex=>new T.Color(hex))
const coverPitch=12
const inGrid=(x:number,z:number)=>x>=west&&x<=west+(columns-1)*terrainStep&&z>=north&&z<=north+(rows-1)*terrainStep

// Only the scenery beyond the detail grid has separate 12 m heights. Split
// its rim at every shared 3 m knot, including on the corners of the apron.
function apron(grid:HeightGrid,left:number,top:number,ground?:number[]){
  const vertices:number[]=[],indices:number[]=[]
  const n=ground?Math.sqrt(ground.length)-1:cellSize/coverPitch,pitch=cellSize/n
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
    const x=left+i*pitch,z=top+j*pitch,k=j*(n+1)+i
    const y=ground&&!inGrid(x,z)?ground[k]!:grade(grid,x,z)
    vertices.push(x,y,z)
  }
  function between(a:number,b:number,t:number){
    const index=vertices.length/3
    const x=vertices[a*3]!*(1-t)+vertices[b*3]!*t
    const z=vertices[a*3+2]!*(1-t)+vertices[b*3+2]!*t
    const y=inGrid(x,z)?grade(grid,x,z):vertices[a*3+1]!*(1-t)+vertices[b*3+1]!*t
    vertices.push(x,y,z)
    return index
  }
  function side(middle:number,a:number,b:number,border:boolean){
    let prev=a
    if(border&&inGrid(vertices[3*a]!,vertices[3*a+2]!)&&inGrid(vertices[3*b]!,vertices[3*b+2]!)){
      for(let d=terrainStep;d<pitch;d+=terrainStep){
        const next=between(a,b,d/pitch)
        indices.push(middle,prev,next)
        prev=next
      }
    }
    indices.push(middle,prev,b)
  }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const a=j*(n+1)+i,b=a+n+1,c=b+1,d=a+1
    if(i&&j&&i<n-1&&j<n-1) indices.push(a,b,c,a,c,d)
    else{
      const m=between(a,c,.5)
      side(m,a,b,i===0)
      side(m,b,c,j===n-1)
      side(m,c,d,i===n-1)
      side(m,d,a,j===0)
    }
  }
  return {vertices,indices}
}

// Keep the worker's NW–SE triangles throughout the handoff. The ramp
// clipper returns triangles. Reuse the original indices at grid knots
// so only newly cut vertices need extra colours and normals.
function terrain(grid:HeightGrid,area:ReturnType<typeof bounds>,{ground}:SkylineTile){
  const {left,top,right,bottom}=area
  if(!inGrid(left,top)||!inGrid(right,bottom)) return {...apron(grid,left,top,ground),groundIndices:0}
  const {positions:vertices,indices}=groundMesh(grid,area)
  if(boundsOverlap(area)){
    const cut=openings(grid,vertices,indices)
    indices.length=0
    for(let k=0;k<cut.length;k+=3){
      const x=cut[k]!,z=cut[k+2]!,i=(x-left)/terrainStep,j=(z-top)/terrainStep
      if(Number.isInteger(i)&&Number.isInteger(j)){
        const knot=j*(cellSize/terrainStep+1)+i
        // Match the interpolated worker height even at signed-zero knots.
        vertices[3*knot+1]=cut[k+1]!
        indices.push(knot)
      }else{
        indices.push(vertices.length/3)
        vertices.push(x,cut[k+1]!,z)
      }
    }
  }
  return {vertices,indices,groundIndices:indices.length}
}

// Beyond the grid, sample one coarse knot on each side of a tile edge.
// Both tiles see the same slope even when only one is currently visible.
function apronNormal(grid:HeightGrid,skyline:Skyline,x:number,y:number,z:number){
  function height(x:number,z:number){
    if(inGrid(x,z)) return grade(grid,x,z)
    // At a corner, up to four tiles can own the knot. Include the last
    // eastern and southern edges where the next tile doesn't exist.
    for(let i=Math.floor(x/cellSize);(i+1)*cellSize>=x;i--)
      for(let j=Math.floor(z/cellSize);(j+1)*cellSize>=z;j--){
        const samples=skyline[i+','+j]?.ground
        if(samples){
          const stride=Math.sqrt(samples.length),pitch=cellSize/(stride-1)
          return samples[(x-i*cellSize+(z-j*cellSize)*stride)/pitch]
        }
      }
  }
  function slope(a?:number,b?:number){
    return ((a??y)-(b??y))/(a===undefined||b===undefined?coverPitch:2*coverPitch)
  }
  const dx=slope(height(x-coverPitch,z),height(x+coverPitch,z))
  const dz=slope(height(x,z-coverPitch),height(x,z+coverPitch))
  return new T.Vector3(dx,1,dz).normalize()
}

// The skyline packs land cover independently of elevation. Interpolate
// the original 9 × 9 colours, even at new vertices on a clipped ramp.
const rock=new T.Color(.33,.31,.28),soil=new T.Color(.35,.29,.22)
function paintTerrain(geometry:T.BufferGeometry,count:number,grid:HeightGrid,skyline:Skyline,key:string){
  const p=geometry.getAttribute('position'),normal=geometry.getAttribute('normal'),color=geometry.getAttribute('color')
  const {left,top}=bounds(key),{cover}=skyline[key]!
  const n=cellSize/coverPitch
  const water=land[1]!.clone(),pool=land[9]!.clone(),tint=new T.Color()
  const palette=cover&&Array.from(cover,c=>c==='1'?water:c==='9'?pool:land[Number(c)]!)
  const hasWater=cover?.includes('1')||cover?.includes('9')
  for(let k=0;k<count;k++){
    const x=p.getX(k),z=p.getZ(k)
    if(inGrid(x,z)){
      const [nx,ny,nz]=groundNormal(grid,x,z)
      normal.setXYZ(k,nx,ny,nz)
    }else if(x%cellSize===0||z%cellSize===0){
      const v=apronNormal(grid,skyline,x,p.getY(k),z)
      normal.setXYZ(k,v.x,v.y,v.z)
    }
    const up=Math.abs(normal.getY(k))
    // Same slope bands as cityFinishes.ground, with the mean granite tint
    // in place of its close-up texture. Flat water keeps its mapped colour.
    if(palette){
      if(hasWater){
        const wet=T.MathUtils.smoothstep(up,.97,.998)
        water.lerpColors(soil,land[1]!,wet)
        pool.lerpColors(soil,land[9]!,wet)
      }
      const u=(x-left)/coverPitch,v=(z-top)/coverPitch
      const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v))
      const a=u-i,b=v-j,q=j*(n+1)+i
      const nw=palette[q]!,se=palette[q+n+2]!,side=palette[q+(a>b?1:n+1)]!
      const l=1-Math.max(a,b),r=Math.min(a,b),s=Math.abs(a-b)
      tint.setRGB(nw.r*l+se.r*r+side.r*s,nw.g*l+se.g*r+side.g*s,nw.b*l+se.b*r+side.b*s)
    }else tint.copy(land[0]!)
    tint.lerp(rock,1-T.MathUtils.smoothstep(up,.62,.85))
    color.setXYZ(k,tint.r,tint.g,tint.b)
  }
}

// Share vertices for smooth normals. Ordinary crowns use 18 vertices.
// Against the open sky above the sanctuary, break up the two shoulders
// and lean the crown away from the stem. No separate foliage draw.
function canopy({vertices,colors,indices,farWall}:Buffers,x:number,y:number,z:number,height:number,r:number,tint:number){
  const pine=height<0,h=Math.abs(height),seed=Math.abs(Math.round(31*x+47*z))
  const color=new T.Color(tint)
  function point(dx:number,rise:number,dz:number,shade:number){
    vertices.push(x+dx,y+rise,z+dz)
    colors.push(color.r*shade,color.g*shade,color.b*shade)
    if(farWall) farWall.push(treeAttr[0],treeAttr[1],treeAttr[2],treeAttr[3])
  }
  const start=vertices.length/3
  const hill=(x-world.bom.x)**2+(z-world.bom.z)**2<256**2
  const count=hill?8:5,lean=hill?r*(pine?.085:.254):0
  point(0,h*(hill?.23:pine?.28:.34),0,.49)
  point(lean*Math.cos(seed),h,lean*Math.sin(seed),1.35)
  for(let i=0;i<count;i++){
    const a=seed-i*Math.PI*2/count,t=a+Math.PI/count
    const lobe=hill?Math.sin(a*3+seed*.79):0
    const k=(pine?.51:.85+Math.sin(a*3)*.085)+lobe*.11
    const w=r*(.95+.05*Math.sin(t*2)+(hill?.112-.131*lobe:0))
    point(w*Math.cos(a),h*((pine?.41:.51)+.035*Math.sin(a)+(hill?.058*lobe-.059:0)),w*Math.sin(a),.78+.077*lobe)
    point(k*r*Math.cos(t),h*((pine?.69:.845)+.045*Math.cos(a*2)+.052*lobe),k*r*Math.sin(t),1.09+.087*lobe)
    const p=start+2+i*2,q=start+2+((i+1)%count)*2
    indices.push(start,q,p,p,q,q+1,p,q+1,p+1,p+1,q+1,start+1)
  }
  color.setHex(0x715242)
  for(let i=0;i<3;i++){
    const a=seed-i*Math.PI*2/3,dx=h*.026*Math.cos(a),dz=h*.026*Math.sin(a)
    point(dx,-.6,dz,.74)
    point(dx*.7,h*.46,dz*.7,1)
    const p=start+2+count*2+i*2,q=start+2+count*2+((i+1)%3)*2
    indices.push(p,q,q+1,p,q+1,p+1)
  }
}

function stands(data:Buffers,grid:HeightGrid,left:number,top:number,{crowns,wood,ground}:SkylineTile){
  if(!crowns&&!wood) return
  const n=ground?Math.sqrt(ground.length)-1:cellSize/coverPitch
  function apronHeight(dx:number,dz:number){
    const at=(i:number)=>data.vertices[3*i+1]!
    const u=dx*n/cellSize,v=dz*n/cellSize
    const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v)),a=u-i,b=v-j,p=j*(n+1)+i
    return at(p)*(1-Math.max(a,b))+at(p+n+2)*Math.min(a,b)+(a>b?at(p+1)*(a-b):at(p+n+1)*(b-a))
  }
  function plant(dx:number,dz:number,height:number,radius:number,tint:number){
    const x=left+dx,z=top+dz
    const y=inGrid(x,z)?grade(grid,x,z):apronHeight(dx,dz)
    canopy(data,x,y,z,height,radius,tint)
  }
  if(crowns) for(let k=0;k<crowns.length;k+=5)
    plant(crowns[k]!/100,crowns[k+1]!/100,crowns[k+2]!/10,crowns[k+3]!/10,crowns[k+4]!)
  if(wood) for(const index of wood){
    const x=index%cellSize,z=Math.floor(index/cellSize)
    const seed=Math.abs(31*(left+x)+47*(top+z))
    plant(x,z,9.8+(seed%47)/10,5.4+(seed%14)/10,0x597c47)
  }
}

// The optional rings after a landmark ID describe drums, domes and lanterns
// in the local frame of the packed footprint. Finish the apex with a fan.
function roundMass(face:FarFace,block:number[]){
  const sides=block[12]!,h=block[8]!,x=(block[0]!+block[4]!)/2,z=(block[1]!+block[5]!)/2
  const ux=(block[6]!-block[0]!)/2,uz=(block[7]!-block[1]!)/2
  const vx=(block[2]!-block[0]!)/2,vz=(block[3]!-block[1]!)/2
  function ring(y:number,r:number){
    const points:Vertex[]=[]
    for(let i=0;i<sides;i++){
      const a=-(i+.5)*2*Math.PI/sides,radius=r/Math.cos(Math.PI/sides)
      const p=radius*Math.cos(a),q=radius*Math.sin(a)
      points.push([x+ux*p+vx*q,y,z+uz*p+vz*q])
    }
    return points
  }
  let prev=ring(block[9]!,1)
  function band(y:number,r:number,tint:number){
    const next=ring(y,r)
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      face(tint,prev[i]!,prev[j]!,next[j]!,r?next[i]:undefined,masonryAttr)
    }
    prev=next
  }
  band(h,1,block[13]!)
  for(let i=14;i<block.length;i+=3) band(h+block[i]!,block[i+1]!,block[i+2]!)
}

function tileHeight(grid:HeightGrid,tile:SkylineTile,left:number,top:number,x:number,z:number){
  if(inGrid(x,z)) return grade(grid,x,z)
  const {ground}=tile
  if(!ground) return grade(grid,x,z)
  const n=Math.sqrt(ground.length)-1
  const u=Math.max(0,Math.min(n,(x-left)*n/cellSize))
  const v=Math.max(0,Math.min(n,(z-top)*n/cellSize))
  const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v))
  const a=u-i,b=v-j,p=j*(n+1)+i
  return ground[p]!*(1-Math.max(a,b))+ground[p+n+2]!*Math.min(a,b)+(a>b?ground[p+1]!*(a-b):ground[p+n+1]!*(b-a))
}

function collectStands(grid:HeightGrid,left:number,top:number,tile:SkylineTile,thin=false):TreeStand[]{
  const out:TreeStand[]=[]
  const {crowns,wood}=tile
  if(crowns) for(let k=0;k<crowns.length;k+=(thin?10:5)){
    const x=left+crowns[k]!/100,z=top+crowns[k+1]!/100
    const y=tileHeight(grid,tile,left,top,x,z)
    const hSigned=crowns[k+2]!/10
    out.push({x,y,z,height:Math.abs(hSigned),radius:crowns[k+3]!/10,tint:crowns[k+4]!,pine:hSigned<0})
  }
  if(wood) for(let idx=0;idx<wood.length;idx++){
    const cellIdx=wood[idx]!
    const lx=cellIdx%cellSize,lz=Math.floor(cellIdx/cellSize)
    if(thin&&((Math.floor(lx/24)+Math.floor(lz/24))%2||idx%2)) continue
    const x=left+lx,z=top+lz
    const y=tileHeight(grid,tile,left,top,x,z)
    const seed=Math.abs(31*x+47*z)
    out.push({x,y,z,height:9.8+(seed%47)/10,radius:(thin?6.6:5.4)+(seed%14)/10,tint:0x597c47,pine:false})
  }
  return out
}

function emitRoads(face:FarFace,grid:HeightGrid,tile:SkylineTile,left:number,top:number,maxKind=5,minWidth=4.2,lift=.08){
  const {roads}=tile
  if(!roads?.length) return
  for(let i=0;i<roads.length;i+=6){
    const kind=roads[i+5]!,width=roads[i+4]!/10
    if(kind>maxKind||width<minWidth) continue
    const ax=left+roads[i]!/10,az=top+roads[i+1]!/10
    const bx=left+roads[i+2]!/10,bz=top+roads[i+3]!/10
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    if(len<.5) continue
    const nx=-dz/len*width*.5,nz=dx/len*width*.5
    const steps=Math.max(1,Math.ceil(len/12))
    const tint=kind<=3?0x575b61:0x7d7a74
    let px=ax,pz=az,py=tileHeight(grid,tile,left,top,px,pz)+lift
    for(let s=1;s<=steps;s++){
      const t=s/steps
      const qx=ax+dx*t,qz=az+dz*t,qy=tileHeight(grid,tile,left,top,qx,qz)+lift
      face(tint,[px-nx,py,pz-nz],[px+nx,py,pz+nz],[qx+nx,qy,qz+nz],[qx-nx,qy,qz-nz],roadAttr)
      px=qx;pz=qz;py=qy
    }
  }
}

// Only the landmark silhouettes are permanent. Detailed cells take over
// in the same frame as the new collision window, including on return.
export type BackdropLod = {lod1Build:number;lod1Keep:number;lod2Build:number;lod2Keep:number;impostorRadius:number}
export type BackdropUpdater = ((window:ReadonlyMap<string,unknown>,detailed:ReadonlySet<number>)=>void) & {tunnelLights:Point3[];tick?:(dt:number)=>void;setLod?:(cfg:BackdropLod)=>void}
export function backdrop(scene:T.Scene,skyline:Skyline,grid:HeightGrid,options?:{lampGain?:Node<'float'>;skyAO?:SkyAO;enhanced?:boolean;lod?:BackdropLod;outdoorLights?:LightsNode}):BackdropUpdater{
  const enhanced=options?.enhanced===true
  let lod1Build=options?.lod?.lod1Build??5
  let lod1Keep=options?.lod?.lod1Keep??6
  let lod2Build=options?.lod?.lod2Build??13
  let lod2Keep=options?.lod?.lod2Keep??15
  let impostorRadius=options?.lod?.impostorRadius??9
  const surface=new MeshStandardNodeMaterial({vertexColors:false,side:T.DoubleSide})
  const baseColor=vertexColor().rgb
  const fw=attribute('farWall','vec4')
  const isWall=step(.5,fw.w).mul(step(fw.w,1.5))
  const isFoliage=step(1.5,fw.w).mul(step(fw.w,2.5))
  const isMasonry=step(2.5,fw.w).mul(step(fw.w,3.5))
  const isRoof=step(3.5,fw.w).mul(step(fw.w,4.5))
  const isRoad=step(4.5,fw.w)
  const isTerrain=float(1).sub(step(.5,fw.w))
  const gridUV=fw.xy
  const aa=clamp(gridUV.fwidth().mul(.65),.035,.38)
  const cellUV=fract(gridUV)
  const d=abs(cellUV.sub(.5))
  const cellId=floor(gridUV)
  const floorMask=smoothstep(.08,.25,gridUV.y)
  const pane=vec2(1).sub(smoothstep(vec2(.22,.25).sub(aa),vec2(.22,.25).add(aa),d))
  const frameOuter=vec2(1).sub(smoothstep(vec2(.29,.32).sub(aa),vec2(.29,.32).add(aa),d))
  const win=pane.x.mul(pane.y).mul(floorMask).mul(isWall)
  const surround=max(float(0),frameOuter.x.mul(frameOuter.y).sub(pane.x.mul(pane.y))).mul(floorMask).mul(isWall)
  const mullion=float(1).sub(smoothstep(float(.024),float(.024).add(aa.x),d.x)).mul(win)
  const sill=float(1).sub(smoothstep(float(.042),float(.042).add(aa.y),abs(cellUV.y.sub(.18)))).mul(frameOuter.x).mul(floorMask).mul(isWall)
  const plinth=smoothstep(.92,.18,gridUV.y).mul(isWall)
  const glass=max(float(0),win.sub(mullion.mul(.82)))
  const seed=fract(sin(dot(cellId.add(floor(positionWorld.xz.mul(.06))),vec2(127.1,311.7))).mul(43758.5453))
  const macro=sin(positionWorld.x.mul(.11).add(positionWorld.z.mul(.07))).mul(cos(positionWorld.z.mul(.13).sub(positionWorld.x.mul(.05))))
  const tileGrain=sin(positionWorld.x.mul(1.8).add(positionWorld.z.mul(.35))).mul(cos(positionWorld.z.mul(1.6))).mul(.055)
  const vertAO=mix(float(.86),float(1.02),smoothstep(0,.85,fw.z))
  let col:Node<'vec3'>=baseColor
  col=col.mul(float(1).add(macro.mul(.035)).mul(isTerrain)
    .add(float(1).add(macro.mul(.07)).mul(isFoliage))
    .add(vertAO.mul(float(1).add(macro.mul(.045))).mul(isWall.add(isMasonry)))
    .add(float(1).add(tileGrain).add(macro.mul(.08)).mul(isRoof))
    .add(float(1).add(macro.mul(.05)).mul(isRoad)))
  col=col.mul(float(1).add(surround.mul(float(1).sub(plinth.mul(.5))).mul(.10)))
  col=col.mul(float(1).sub(sill.mul(.20)))
  col=mix(col,col.mul(vec3(.76,.75,.72)),plinth.mul(.45))
  col=mix(col,vec3(.14,.21,.27).mul(float(.78).add(seed.mul(.35))),glass)
  col=mix(col,vec3(.86,.82,.74),mullion.mul(.55))
  surface.colorNode=col
  surface.roughnessNode=mix(mix(float(.92),float(.84),isRoad),float(.16),glass)
  const lamp=options?.lampGain??uniform(0)
  const dayGlint=vec3(.16,.28,.42).mul(glass).mul(float(1).sub(lamp.clamp(0,1))).mul(.10)
  const nightGlow=mix(vec3(.95,.60,.24),vec3(1,.80,.46),fract(seed.mul(7.3))).mul(glass).mul(step(.68,seed)).mul(lamp).mul(.72)
  surface.emissiveNode=options?.skyAO
    ?dayGlint.add(nightGlow).add(plazaBounceNode(options.skyAO,lamp,{offset:2.2,plazaStrength:.28,uplightStrength:.44}))
    :dayGlint.add(nightGlow)
  if(options?.skyAO) surface.aoNode=skyOcclusionNode(options.skyAO,{offset:2.2,strength:.45})
  if(options?.outdoorLights) surface.lightsNode=options.outdoorLights
  const fadeOutU=uniform(0),fadeInU=uniform(1)
  const ign=fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy,vec2(.06711056,.00583715)))))
  const makeFade=(u:Node<'float'>)=>{
    const m=surface.clone()
    m.opacityNode=ign
    m.alphaTestNode=u
    m.transparent=false
    m.depthWrite=true
    m.polygonOffset=true
    m.polygonOffsetFactor=2
    m.polygonOffsetUnits=2
    return m
  }
  const fadeOutMat=enhanced?makeFade(fadeOutU):surface
  const fadeInMat=enhanced?makeFade(fadeInU):surface
  const impostors=enhanced?createTreeImpostors(scene,options?.skyAO,options?.outdoorLights):undefined
  const crossing=farBatch(surface,face=>crossingMesh(grid,face))
  crossing.receiveShadow=crossing.castShadow=true
  crossing.visible=false
  // Keep the tunnel light field on its own geometry. The surface above
  // never receives a pool from below, even when both share one cell.
  const lining=new MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.92})
  if(options?.outdoorLights) lining.lightsNode=options.outdoorLights
  const fixture=step(1.5,fw.w),outside=clamp(fw.w,0,1).sub(fixture)
  const overhead=fixture.sub(step(2.5,fw.w))
  const marker=step(2.5,fw.w).sub(step(3.5,fw.w))
  const stud=step(3.5,fw.w)
  const phase=cos(fw.x.sub(.5).mul(Math.PI/3)).mul(.5).add(.5)
  const wallTop=smoothstep(.15,4.4,fw.z)
  const paired=smoothstep(2.7,3.35,abs(fw.y))
  const side=mix(smoothstep(-2.2,1.4,fw.y),float(1),paired)
  // Diffuse bounce spreads farther from the lamp near the floor.
  const pool=mix(phase,phase.pow(2),wallTop).mul(side.mul(.7).add(.3))
  const warm=vec3(1,.875,.70).mul(pool.mul(wallTop.mul(.54).add(.25)).add(.34))
  const green=vec3(.025,.43,.16).mul(phase.pow(6)).mul(smoothstep(3.35,3.8,abs(fw.y)))
    .mul(float(1).sub(smoothstep(0,.68,abs(fw.z.sub(1.31)))))
  const road=float(1).sub(smoothstep(.04,.09,fw.z))
  const bounce=vec3(.22,.225,.23).mul(road)
  const lightSpill=float(1).sub(outside)
  const seam=abs(fract(fw.x).sub(.5))
  const joint=smoothstep(.48,.5,seam).mul(smoothstep(.3,1,fw.z)).mul(.16)
  lining.colorNode=baseColor.mul(outside.mul(.98).add(.02))
  lining.emissiveNode=baseColor.mul(warm.add(green).add(bounce)).mul(lightSpill).mul(float(1).sub(joint))
    .add(vec3(4.6,3.75,2.52).mul(overhead))
    .add(vec3(.23,4,1.75).mul(marker)).add(vec3(4,1.32,.08).mul(stud))
  let tunnelLights:Point3[]=[]
  const central=farBatch(lining,face=>{tunnelLights=centralTunnelMesh(grid,face)})
  central.receiveShadow=central.castShadow=true
  central.visible=false
  scene.add(crossing,central)
  const tiles=new Map<string,T.Mesh>()
  const superTiles=new Map<string,{mesh:T.Mesh;mask:number}>()
  const fadingOut=new Set<T.Mesh>(),fadingIn=new Set<T.Mesh>()
  let fadeOutTimer=0,fadeInTimer=0,prevCentre:[number,number]|undefined
  let lod1Queue:{key:string;dist:number}[]=[]
  let superQueue:{si:number;sj:number;key:string;mask:number;dist:number}[]=[]
  let currentWindow:ReadonlyMap<string,unknown>=new Map()
  let lastDetailed:ReadonlySet<number>=new Set()
  const wallBotAttr:FarAttr=[0,0,0,3]
  const wallTopAttr:FarAttr=[0,0,1,3]
  function mass(face:FarFace,block:number[],style?:FarStyle){
    if(block[12]!==undefined&&!block[10]) return roundMass(face,block)
    const wallTint=style?.[0]??0xe4cba7
    const roofTint=style?.[1]
    const packed=style?.[2]??0
    const floors=packed>>>12
    const height=(packed&4095)/10
    const h=block[8]!,base=block[9]!
    const spanH=Math.max(height,2.5)
    const corner=(i:number,y:number):Vertex=>[block[i*2]!,y,block[i*2+1]!]
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      const len=Math.hypot(block[j*2]!-block[i*2]!,block[j*2+1]!-block[i*2+1]!)
      const bays=floors>0&&len>=2.4?Math.max(1,Math.round(len/2.6)):0
      if(bays>0){
        const vTop=floors,vBot=floors-(h-base)*(floors/spanH)
        const zBot=Math.max(0,1-(h-base)/spanH),zTop=1
        face(wallTint,corner(i,base),corner(j,base),corner(j,h),corner(i,h),
          [0,vBot,zBot,1],[bays,vBot,zBot,1],[bays,vTop,zTop,1],[0,vTop,zTop,1])
      }else{
        face(wallTint,corner(i,base),corner(j,base),corner(j,h),corner(i,h),
          wallBotAttr,wallBotAttr,wallTopAttr,wallTopAttr)
      }
    }
    if(block[12]===undefined) return farRoof(block,(tint,a,b,c,d)=>face(tint,a,b,c,d,roofAttr),roofTint)
    // Pitched extensions carry the rise and colour of a two-sided gable.
    const a=corner(0,h),b=corner(1,h),c=corner(2,h),d=corner(3,h)
    const peak=(p:Vertex,q:Vertex):Vertex=>[(p[0]+q[0])/2,h+block[12]!,(p[2]+q[2])/2]
    const front=peak(b,c),rear=peak(a,d)
    face(0xf5ebd7,b,c,front,undefined,gableEndAttr)
    face(0xf5ebd7,d,a,rear,undefined,gableEndAttr)
    face(block[13]!,a,b,front,rear,roofAttr)
    face(block[13]!,rear,front,c,d,roofAttr)
  }
  const roofShapeNames=['flat','hipped','gabled','skillion','pyramidal','dome','round'] as const
  function orientLoop(ring:number[],outer:boolean){
    const pts:T.Vector2[]=[]
    for(let i=0;i<ring.length;i+=2){
      const x=ring[i]!,z=ring[i+1]!
      if(pts.length&&pts.at(-1)!.x===x&&pts.at(-1)!.y===z) continue
      pts.push(new T.Vector2(x,z))
    }
    if(pts.length>1&&pts[0]!.equals(pts.at(-1)!)) pts.pop()
    if(pts.length<3) return
    return T.ShapeUtils.isClockWise(pts)===outer?pts:pts.reverse()
  }
  function polyMass(face:FarFace,poly:SkylinePoly,simpleRoof=false){
    const [rings,h,base,roofCode,wallTint,roofTint,packed]=poly
    const loops:T.Vector2[][]=[]
    for(let ri=0;ri<rings.length;ri++){
      const loop=orientLoop(rings[ri]!,ri===0)
      if(loop) loops.push(loop)
    }
    if(!loops.length) return
    const floors=packed>>>12
    const height=(packed&4095)/10
    const spanH=Math.max(height,2.5)
    const vTop=floors,vBot=floors-(h-base)*(floors/spanH)
    const zBot=Math.max(0,1-(h-base)/spanH),zTop=1
    for(const loop of loops){
      for(let i=0;i<loop.length;i++){
        const p=loop[i]!,q=loop[(i+1)%loop.length]!
        const len=Math.hypot(q.x-p.x,q.y-p.y)
        if(len<.01) continue
        const bays=floors>0&&len>=2.4?Math.max(1,Math.round(len/2.6)):0
        const a:Vertex=[p.x,base,p.y],b:Vertex=[q.x,base,q.y],c:Vertex=[q.x,h,q.y],d:Vertex=[p.x,h,p.y]
        if(bays>0){
          face(wallTint,a,b,c,d,[0,vBot,zBot,1],[bays,vBot,zBot,1],[bays,vTop,zTop,1],[0,vTop,zTop,1])
        }else{
          face(wallTint,a,b,c,d,wallBotAttr,wallBotAttr,wallTopAttr,wallTopAttr)
        }
      }
    }
    if(roofCode===0||simpleRoof){
      const tris=T.ShapeUtils.triangulateShape(loops[0]!,loops.slice(1))
      const pts=loops.flat()
      for(const [ia,ib,ic] of tris){
        const a=pts[ia!]!,b=pts[ib!]!,c=pts[ic!]!
        face(roofTint,[a.x,h,a.y],[c.x,h,c.y],[b.x,h,b.y],undefined,roofAttr)
      }
      return
    }
    const shift=h<=1?10-h:0
    bakeRoof({id:0,height:h+shift,roof:true,exterior:{shape:roofShapeNames[roofCode]??'hipped',roof:roofTint}},loops,(tone,a,b,c,d)=>{
      face(tone,[a[0],a[1]-shift,a[2]],[b[0],b[1]-shift,b[2]],[c[0],c[1]-shift,c[2]],
        d?[d[0],d[1]-shift,d[2]]:undefined,tone===wallTint?gableEndAttr:roofAttr)
    },wallTint)
  }
  function buildTile(key:string,tile:SkylineTile,visible:boolean){
    const area=bounds(key),{left,top}=area
    const ground=terrain(grid,area,tile),count=ground.vertices.length/3
    const data:Buffers={...ground,colors:new Array<number>(ground.vertices.length).fill(0),farWall:new Array<number>(count*4).fill(0)}
    if(enhanced) impostors!.setTile(key,collectStands(grid,left,top,tile,false),visible)
    else stands(data,grid,left,top,tile)
    const mesh=farBatch(surface,face=>{
      if(enhanced&&tile.roads) emitRoads(face,grid,tile,left,top,5,4.2,.08)
      for(let k=0;k<tile.blocks.length;k++){
        const block=tile.blocks[k]!
        if(block[11]===undefined){
          const style=tile.styles?[tile.styles[k*3]!,tile.styles[k*3+1]!,tile.styles[k*3+2]!] as const:undefined
          mass(face,block,style)
        }
      }
      if(tile.polys) for(const poly of tile.polys) if(poly[7]===undefined) polyMass(face,poly,false)
      distantSanctuary(face,key)
    },data)
    paintTerrain(mesh.geometry,count,grid,skyline,key)
    mesh.userData.skyline=key
    mesh.visible=visible
    scene.add(mesh)
    tiles.set(key,mesh)
    return mesh
  }
  function superMask(si:number,sj:number,ci:number,cj:number,lod2Keep:number){
    let mask=0
    for(let dj=0;dj<3;dj++) for(let di=0;di<3;di++){
      const ti=si*3+di,tj=sj*3+dj,subKey=ti+','+tj
      if(!skyline[subKey]||currentWindow.has(subKey)||tiles.has(subKey)) continue
      if(Math.max(Math.abs(ti-ci),Math.abs(tj-cj))<=lod2Keep) mask|=1<<(dj*3+di)
    }
    return mask
  }
  function buildSuperTile(si:number,sj:number,key:string,mask:number,ci=si*3+1,cj=sj*3+1){
    const old=superTiles.get(key)
    if(old){
      scene.remove(old.mesh)
      old.mesh.geometry.dispose()
      old.mesh.dispose()
      superTiles.delete(key)
    }
    const allStands:TreeStand[]=[]
    const data:Buffers={vertices:[],colors:[],indices:[],farWall:[]}
    const tint=new T.Color(),n=4,pitch=cellSize/n
    const ys:number[]=new Array((n+1)*(n+1))
    const mesh=farBatch(surface,face=>{
      for(let dj=0;dj<3;dj++) for(let di=0;di<3;di++){
        if(!(mask&(1<<(dj*3+di)))) continue
        const ti=si*3+di,tj=sj*3+dj,subKey=ti+','+tj
        const tile=skyline[subKey]
        if(!tile) continue
        const left=ti*cellSize,top=tj*cellSize
        const base=data.vertices.length/3
        const cover=tile.cover
        for(let y=0;y<=n;y++) for(let x=0;x<=n;x++){
          ys[y*(n+1)+x]=tileHeight(grid,tile,left,top,left+x*pitch,top+y*pitch)
        }
        for(let y=0;y<=n;y++) for(let x=0;x<=n;x++){
          const wx=left+x*pitch,wz=top+y*pitch
          const edge=x===0||x===n||y===0||y===n
          const wy=ys[y*(n+1)+x]!-(edge?.12:0)
          data.vertices.push(wx,wy,wz)
          const cIdx=cover?(y*2)*9+(x*2):0
          const code=cover?Number(cover[cIdx]??'0'):0
          const x0=Math.max(0,x-1),x1=Math.min(n,x+1)
          const y0=Math.max(0,y-1),y1=Math.min(n,y+1)
          const hL=ys[y*(n+1)+x0]!,hR=ys[y*(n+1)+x1]!
          const hU=ys[y0*(n+1)+x]!,hD=ys[y1*(n+1)+x]!
          const slope=Math.hypot((hR-hL)/((x1-x0)*pitch),(hD-hU)/((y1-y0)*pitch))
          const up=1/Math.hypot(1,slope)
          tint.copy(land[code]??land[0]!).lerp(rock,1-T.MathUtils.smoothstep(up,.62,.85))
          data.colors.push(tint.r,tint.g,tint.b)
          data.farWall!.push(0,0,0,0)
        }
        for(let y=0;y<n;y++) for(let x=0;x<n;x++){
          const a=base+y*(n+1)+x,b=a+n+1,c=b+1,d=a+1
          data.indices.push(a,b,c,a,c,d)
        }
        if(tile.roads) emitRoads(face,grid,tile,left,top,2,6.5,.16)
        for(let k=0;k<tile.blocks.length;k++){
          const block=tile.blocks[k]!
          if(block[11]!==undefined) continue
          const cx=(block[0]!+block[4]!)/2,cz=(block[1]!+block[5]!)/2
          const groundY=tileHeight(grid,tile,left,top,cx,cz)
          const diag=Math.hypot(block[4]!-block[0]!,block[5]!-block[1]!)
          if(block[8]!-groundY<5.5&&diag<14) continue
          const style=tile.styles?[tile.styles[k*3]!,tile.styles[k*3+1]!,tile.styles[k*3+2]!] as const:undefined
          mass(face,block,style)
        }
        if(tile.polys) for(const poly of tile.polys){
          if(poly[7]!==undefined) continue
          const outer=poly[0][0]
          if(!outer||outer.length<6) continue
          let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
          for(let m=0;m<outer.length;m+=2){
            const px=outer[m]!,pz=outer[m+1]!
            if(px<minX) minX=px
            if(px>maxX) maxX=px
            if(pz<minZ) minZ=pz
            if(pz>maxZ) maxZ=pz
          }
          const groundY=tileHeight(grid,tile,left,top,(minX+maxX)/2,(minZ+maxZ)/2)
          const span=Math.hypot(maxX-minX,maxZ-minZ)
          if(poly[1]-groundY<5.5&&span<14) continue
          polyMass(face,poly,true)
        }
        distantSanctuary(face,subKey)
        if(Math.max(Math.abs(ti-ci),Math.abs(tj-cj))<=impostorRadius){
          for(const s of collectStands(grid,left,top,tile,true)) allStands.push(s)
        }
      }
    },data)
    mesh.userData.superTile=key
    scene.add(mesh)
    superTiles.set(key,{mesh,mask})
    impostors!.setTile(key,allStands,true)
  }
  const distant=new Map<number,{block:number[];style?:FarStyle}[]>()
  const distantPolys=new Map<number,SkylinePoly[]>()
  for(const {blocks,styles,polys} of Object.values(skyline)){
    for(let i=0;i<blocks.length;i++){
      const block=blocks[i]!,id=block[11]
      if(id===undefined) continue
      const style=styles?[styles[i*3]!,styles[i*3+1]!,styles[i*3+2]!] as const:undefined
      let list=distant.get(id)
      if(!list) distant.set(id,list=[])
      list.push({block,style})
    }
    if(polys) for(const poly of polys){
      const id=poly[7]
      if(id===undefined) continue
      let list=distantPolys.get(id)
      if(!list) distantPolys.set(id,list=[])
      list.push(poly)
    }
  }
  const landmarks=new Map<number,{mesh:T.Mesh;i:number;j:number}>()
  const landmarkKeys=new Set<number>([...distant.keys(),...distantPolys.keys()])
  for(const id of landmarkKeys){
    const entries=distant.get(id)??[]
    const polyEntries=distantPolys.get(id)??[]
    const mesh=farBatch(surface,face=>{
      for(const {block,style} of entries) mass(face,block,style)
      for(const poly of polyEntries) polyMass(face,poly,false)
      if(id===world.bom.building) distantBasilica(face,grade(grid,world.bom.x,world.bom.z))
    })
    let sx=0,sz=0,count=0
    for(const {block} of entries){
      sx+=(block[0]!+block[2]!+block[4]!+block[6]!)/4
      sz+=(block[1]!+block[3]!+block[5]!+block[7]!)/4
      count++
    }
    for(const poly of polyEntries){
      const outer=poly[0][0]!
      let px=0,pz=0,n=outer.length/2
      for(let k=0;k<outer.length;k+=2){px+=outer[k]!;pz+=outer[k+1]!}
      if(n>0){sx+=px/n;sz+=pz/n;count++}
    }
    const i=Math.floor(sx/Math.max(1,count)/cellSize)
    const j=Math.floor(sz/Math.max(1,count)/cellSize)
    mesh.userData.landmark=id
    landmarks.set(id,{mesh,i,j})
    scene.add(mesh)
  }
  function cellCovered(i:number,j:number){
    const key=i+','+j
    if(currentWindow.has(key)||tiles.has(key)) return true
    const si=Math.floor(i/3),sj=Math.floor(j/3)
    const entry=superTiles.get('s:'+si+','+sj)
    if(!entry) return false
    return (entry.mask&(1<<((j-sj*3)*3+(i-si*3))))!==0
  }
  function syncLandmarks(){
    if(prevCentre){
      const [ci,cj]=prevCentre
      for(const [id,{mesh,i,j}] of landmarks){
        mesh.visible=!lastDetailed.has(id)&&Math.max(Math.abs(i-ci),Math.abs(j-cj))<=14&&cellCovered(i,j)
      }
    }else{
      for(const [id,{mesh}] of landmarks) mesh.visible=!lastDetailed.has(id)
    }
  }
  function update(window:ReadonlyMap<string,unknown>,detailed:ReadonlySet<number>){
    currentWindow=window
    lastDetailed=detailed
    const centre=window.keys().next().value
    if(!enhanced){
      for(const [id,{mesh}] of landmarks) mesh.visible=!detailed.has(id)
      const radius=6,keep=new Set<string>()
      if(centre){
        const [ci,cj]=centre.split(',').map(Number) as [number,number]
        for(let i=ci-radius;i<=ci+radius;i++) for(let j=cj-radius;j<=cj+radius;j++){
          const key=i+','+j,tile=skyline[key]
          if(!tile) continue
          keep.add(key)
          const old=tiles.get(key)
          if(old) old.visible=!window.has(key)
          else if(!window.has(key)) buildTile(key,tile,true)
        }
      }
      central.visible=nearCrossing(window.keys(),nearCentralTunnel)||nearCrossing(keep,nearCentralTunnel)
      crossing.visible=nearCrossing(window.keys(),bridgeOverlap)||nearCrossing(keep,bridgeOverlap)
      for(const [key,mesh] of tiles) if(!keep.has(key)){
        scene.remove(mesh)
        mesh.geometry.dispose()
        mesh.dispose()
        tiles.delete(key)
      }
      return
    }
    const keepLod1=new Set<string>(),keepSuper=new Set<string>()
    const nextLod1Queue:{key:string;dist:number}[]=[]
    const nextSuperQueue:{si:number;sj:number;key:string;mask:number;dist:number}[]=[]
    if(centre){
      const [ci,cj]=centre.split(',').map(Number) as [number,number]
      const smooth=prevCentre!==undefined&&Math.abs(ci-prevCentre[0])<=1&&Math.abs(cj-prevCentre[1])<=1
      if(!smooth){
        for(const m of fadingOut){m.visible=false;m.material=surface}
        for(const m of fadingIn) m.material=surface
        fadingOut.clear();fadingIn.clear()
      }
      for(let i=ci-lod1Keep;i<=ci+lod1Keep;i++) for(let j=cj-lod1Keep;j<=cj+lod1Keep;j++){
        const key=i+','+j,tile=skyline[key]
        if(!tile) continue
        const cheb=Math.max(Math.abs(i-ci),Math.abs(j-cj))
        const existing=tiles.get(key)
        if(cheb>lod1Build&&!existing) continue
        keepLod1.add(key)
        const hidden=window.has(key)
        if(existing){
          const wasVisible=existing.visible&&!fadingOut.has(existing)
          impostors!.setVisible(key,!hidden)
          if(hidden&&wasVisible){
            if(smooth){
              fadingIn.delete(existing)
              existing.material=fadeOutMat
              existing.visible=true
              fadingOut.add(existing)
              fadeOutTimer=0
              fadeOutU.value=0
            }else{
              fadingOut.delete(existing);fadingIn.delete(existing)
              existing.material=surface
              existing.visible=false
            }
          }else if(!hidden&&!existing.visible){
            if(smooth){
              fadingOut.delete(existing)
              existing.material=fadeInMat
              existing.visible=true
              fadingIn.add(existing)
              fadeInTimer=0
              fadeInU.value=1
            }else{
              existing.material=surface
              existing.visible=true
            }
          }
        }else if(!hidden){
          if(cheb<=(smooth?2:3)) buildTile(key,tile,true)
          else nextLod1Queue.push({key,dist:(i-ci)**2+(j-cj)**2})
        }
      }
      const sMinI=Math.floor((ci-lod2Build)/3),sMaxI=Math.floor((ci+lod2Build)/3)
      const sMinJ=Math.floor((cj-lod2Build)/3),sMaxJ=Math.floor((cj+lod2Build)/3)
      const sKeepMinI=Math.floor((ci-lod2Keep)/3),sKeepMaxI=Math.floor((ci+lod2Keep)/3)
      const sKeepMinJ=Math.floor((cj-lod2Keep)/3),sKeepMaxJ=Math.floor((cj+lod2Keep)/3)
      for(let sj=sKeepMinJ;sj<=sKeepMaxJ;sj++) for(let si=sKeepMinI;si<=sKeepMaxI;si++){
        const sKey='s:'+si+','+sj
        const inBuild=si>=sMinI&&si<=sMaxI&&sj>=sMinJ&&sj<=sMaxJ
        const mask=superMask(si,sj,ci,cj,lod2Keep)
        if(mask===0) continue
        const existing=superTiles.get(sKey)
        if(!inBuild&&!existing) continue
        keepSuper.add(sKey)
        if(!existing||existing.mask!==mask){
          if(!smooth&&Math.max(Math.abs(si*3+1-ci),Math.abs(sj*3+1-cj))<=6) buildSuperTile(si,sj,sKey,mask,ci,cj)
          else nextSuperQueue.push({si,sj,key:sKey,mask,dist:(si*3+1-ci)**2+(sj*3+1-cj)**2})
        }
      }
      nextLod1Queue.sort((a,b)=>a.dist-b.dist)
      nextSuperQueue.sort((a,b)=>a.dist-b.dist)
      prevCentre=[ci,cj]
    }else{
      prevCentre=undefined
    }
    lod1Queue=nextLod1Queue
    superQueue=nextSuperQueue
    central.visible=nearCrossing(window.keys(),nearCentralTunnel)||nearCrossing(keepLod1,nearCentralTunnel)
    crossing.visible=nearCrossing(window.keys(),bridgeOverlap)||nearCrossing(keepLod1,bridgeOverlap)
    for(const [key,mesh] of tiles) if(!keepLod1.has(key)){
      fadingOut.delete(mesh);fadingIn.delete(mesh)
      scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.dispose()
      tiles.delete(key)
      impostors!.removeTile(key)
    }
    for(const [key,{mesh}] of superTiles) if(!keepSuper.has(key)){
      scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.dispose()
      superTiles.delete(key)
      impostors!.removeTile(key)
    }
    syncLandmarks()
    impostors!.flush()
  }
  function tick(dt:number){
    if(!enhanced) return
    if(fadingOut.size){
      fadeOutTimer+=dt
      if(fadeOutTimer>=.2){
        for(const m of fadingOut){m.visible=false;m.material=surface}
        fadingOut.clear()
        fadeOutU.value=0
      }else fadeOutU.value=fadeOutTimer/.2
    }
    if(fadingIn.size){
      fadeInTimer+=dt
      if(fadeInTimer>=.18){
        for(const m of fadingIn) m.material=surface
        fadingIn.clear()
        fadeInU.value=1
      }else fadeInU.value=1-fadeInTimer/.18
    }
    const deadline=performance.now()+2.5
    let built=0
    while(lod1Queue.length&&(built===0||performance.now()<deadline)){
      const item=lod1Queue.shift()!
      const tile=skyline[item.key]
      if(tile&&!tiles.has(item.key)&&!currentWindow.has(item.key)){
        buildTile(item.key,tile,true)
        if(prevCentre){
          const [ti,tj]=item.key.split(',').map(Number) as [number,number]
          const si=Math.floor(ti/3),sj=Math.floor(tj/3),sKey='s:'+si+','+sj
          if(superTiles.has(sKey)&&!superQueue.some(q=>q.key===sKey)){
            const mask=superMask(si,sj,prevCentre[0],prevCentre[1],lod2Keep)
            if(mask===0){
              const old=superTiles.get(sKey)!
              scene.remove(old.mesh)
              old.mesh.geometry.dispose()
              old.mesh.dispose()
              superTiles.delete(sKey)
              impostors!.removeTile(sKey)
            }else superQueue.unshift({si,sj,key:sKey,mask,dist:0})
          }
        }
        built++
      }
    }
    while(superQueue.length&&(built===0||performance.now()<deadline)){
      const item=superQueue.shift()!
      const cur=superTiles.get(item.key)
      if(!cur||cur.mask!==item.mask){
        buildSuperTile(item.si,item.sj,item.key,item.mask,prevCentre?.[0],prevCentre?.[1])
        built++
      }
    }
    if(built>0) syncLandmarks()
    impostors!.flush()
  }
  function setLod(cfg:BackdropLod){
    if(cfg.lod1Build===lod1Build&&cfg.lod1Keep===lod1Keep&&cfg.lod2Build===lod2Build&&cfg.lod2Keep===lod2Keep&&cfg.impostorRadius===impostorRadius) return
    lod1Build=cfg.lod1Build
    lod1Keep=cfg.lod1Keep
    lod2Build=cfg.lod2Build
    lod2Keep=cfg.lod2Keep
    impostorRadius=cfg.impostorRadius
    if(enhanced&&currentWindow.size>0){
      prevCentre=undefined
      update(currentWindow,lastDetailed)
    }
  }
  return Object.assign(update,{tunnelLights,tick:enhanced?tick:undefined,setLod:enhanced?setLod:undefined})
}
