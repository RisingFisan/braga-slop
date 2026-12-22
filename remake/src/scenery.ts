import {BoxGeometry,Color,CylinderGeometry,IcosahedronGeometry,Matrix4,Quaternion,Vector3,type BufferGeometry} from 'three'
import {grade} from './terrain.js'
import {cellSize} from './cells.js'

export interface Prop {
  kind:'tree'|'classicLamp'|'lamp'|'bench'|'bin'|'bollard'|'parked'|'laneBoard'
  x:number;z:number;a:number;scale:number
  model?:number;paint?:number;rings?:number[][]
}
export type Ground=[number,number[][]][]
const land=['#d9cdb6','','#699054','#99b568','#b8be76','#c9beb0','#828384','#7faa6b','#709645','',
  '#65696c','#978e82','#c9b698','#cdc5b7','#cdbfa9','#ab7971','#e0d1b9','#b4a998',
  '#89898a','#d9cdb6','#56585b','#aaa292','#bfbcb6','#a78060']
export const resolution=512

// A small colour map beneath the precise road and footpath meshes. Packed
// paving includes the dropped kerbs and parking aprons beyond the road edge.
export function groundColours(ground:Ground,left:number,top:number){
  const ctx=new OffscreenCanvas(resolution,resolution).getContext('2d')!
  ctx.fillStyle='#d5c9b4'
  ctx.fillRect(0,0,resolution,resolution)
  ctx.scale(resolution/cellSize,resolution/cellSize)
  ctx.translate(-left,-top)
  for(const [index,rings] of ground){
    if(!land[index]) continue
    ctx.beginPath()
    for(const ring of rings){
      ctx.moveTo(ring[0]!,ring[1]!)
      for(let i=2;i<ring.length;i+=2) ctx.lineTo(ring[i]!,ring[i+1]!)
      ctx.closePath()
    }
    ctx.fillStyle=land[index]!
    ctx.fill('evenodd')
  }
  return new Uint8Array(ctx.getImageData(0,0,resolution,resolution).data.buffer)
}

const box=new BoxGeometry(),cylinder=new CylinderGeometry(.5,.5,1,8)
const taper=new CylinderGeometry(.29,.5,1,7)
const crown=new IcosahedronGeometry(1,0)
const disk=new CylinderGeometry(.5,.5,1,18)
const front=new Vector3(0,0,1)
const up=new Vector3(0,1,0)
const foliage=[0x658842,0x829c47,0x527f51,0x789949,0x598454,0x91a450]
const iron=0x304049

// A single vertex-coloured mesh per cell. All transforms are baked in the worker.
export function furniture(grid:number[],props:Prop[]){
  const positions:number[]=[],colors:number[]=[],blocks:{rings:number[][]}[]=[]
  const lamps:{x:number;y:number;z:number}[]=[]
  const glass:number[]=[]
  const matrix=new Matrix4(),world=new Matrix4(),v=new Vector3(),color=new Color()
  const rotation=new Quaternion(),size=new Vector3()
  function shape(geo:BufferGeometry,tint:number,x:number,y:number,z:number,w:number,h:number,d:number,
    axis=up,lit=false){
    matrix.compose(v.set(x,y,z),rotation.setFromUnitVectors(up,axis),size.set(w,h,d)).premultiply(world)
    const attr=geo.getAttribute('position')
    color.setHex(tint)
    for(let i=0;i<(geo.index?.count??attr.count);i++){
      v.fromBufferAttribute(attr,geo.index?.getX(i)??i).applyMatrix4(matrix)
      if(lit) glass.push(v.x,v.y,v.z)
      else{
        positions.push(v.x,v.y,v.z)
        colors.push(color.r,color.g,color.b)
      }
    }
  }
  for(const {x,z,a,kind,scale,rings} of props){
    if(kind==='parked'){
      blocks.push({rings:rings!})
      continue
    }
    world.makeRotationY(-a).scale(size.setScalar(scale)).setPosition(x,grade(grid,x,z)+.02,z)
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
    if(kind==='laneBoard'){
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
      const seed=Math.abs(Math.round(31*x+47*z))
      const bark=0x715242
      shape(taper,bark,0,1.93,0,.47,4.28,.47)
      const tint=new Color(foliage[seed%foliage.length]!)
      for(let j=0;j<5;j++){
        const angle=j*2.4,dx=Math.sin(angle),dz=Math.cos(angle)
        const height=3.8+j*.42+(seed%5)*.11
        const axis=new Vector3(dx*1.35,height-2.7,dz*1.35)
        const length=axis.length()
        shape(taper,bark,dx*.675,(height+2.7)/2,dz*.675,.22,length,.22,axis.normalize())
        const r=1.5+((seed+j*3)%7)*.095
        shape(crown,tint.clone().multiplyScalar(.7+j*.13).getHex(),
          dx*1.39,height+.56,dz*1.39,r,r*1.09,r)
      }
      shape(crown,tint.clone().multiplyScalar(1.34).getHex(),0,6.17,0,2.1,2.03,2.05)
    }else if(kind==='bench'){
      for(const side of [-.69,.69]) shape(box,iron,side,.21,0,.1,.56,.52)
      for(let j=0;j<4;j++) shape(box,0xa46036,0,.49,j*.15-.22,1.94,.075,.13)
      for(let j=0;j<2;j++) shape(box,0x925332,0,.67+j*.17,.26,1.94,.15,.075)
      for(const side of [-.69,.69]) shape(box,iron,side,.62,.31,.06,.55,.06)
    }else if(kind==='bin'||kind==='bollard'){
      const d=radius*2
      shape(cylinder,iron,0,.4,0,d,.93,d)
      shape(cylinder,kind==='bin'?0x141d23:0xc2bdb0,0,.78,0,d+.014,.085,d+.014)
      shape(cylinder,0x536165,0,.89,0,d+.025,.07,d+.025)
    }else{
      const classic=kind==='classicLamp',h=classic?3.7:7
      const steel=classic?iron:0x727d80
      v.set(0,classic?3.89:6.9,classic?0:1.55).applyMatrix4(world)
      lamps.push({x:v.x,y:v.y,z:v.z})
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
        shape(box,steel,0,7,0.68,.105,.1,1.52)
        shape(box,iron,0,7,1.55,.44,.17,1.01)
        shape(box,0xffefd0,0,6.9,1.55,.37,.075,.89,up,true)
      }
    }
  }
  return {positions:new Float32Array(positions),colors:new Float32Array(colors),
    glass:new Float32Array(glass),lamps,blocks}
}
