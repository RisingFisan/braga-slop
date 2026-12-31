import {spatialLayer} from './mapIndex.js'
import {cellSize} from './cells.js'

export type Landcover={green:number[];water:number[];trees:number[];landmarks:number[];cycleTracks?:number[]}
type Batch={path?:Path2D;offsets:number[];left:number;top:number;right:number;bottom:number}
// Defer Path2D allocation (particularly tree arcs) until the viewport
// actually visits the batch. Keep only the packed offsets until then.
function layer(batches:Map<string,Batch>,color:string,createPath:()=>Path2D,append:(path:Path2D,i:number)=>void){
  const visible=spatialLayer([...batches.values()],b=>b)
  return (ctx:CanvasRenderingContext2D,left:number,top:number,scale:number)=>{
    const right=left+ctx.canvas.width/scale,bottom=top+ctx.canvas.height/scale
    ctx.save()
    ctx.scale(scale,scale)
    ctx.translate(-left,-top)
    ctx.fillStyle=color
    for(const b of visible(left,top,right,bottom)){
      if(!b.path){
        const path=createPath()
        for(const offset of b.offsets) append(path,offset)
        b.offsets.length=0
        b.path=path
      }
      ctx.fill(b.path)
    }
    ctx.restore()
  }
}

// Each outer ring and all its holes share a path, even across a cell seam.
// Batch by the first vertex, but cull against the full geometry of each batch.
export function footprintLayer(data:number[],createPath=()=>new Path2D(),color='#484a4e'){
  const batches=new Map<string,Batch>()
  let batch:Batch|undefined
  for(let i=0;i<data.length;){
    const count=data[i++]!,end=i+Math.abs(count)
    if(count>0){
      const key=Math.floor(data[i]!/(10*cellSize))+','+Math.floor(data[i+1]!/(10*cellSize))
      batch=batches.get(key)
      if(!batch){
        batch={offsets:[],left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity}
        batches.set(key,batch)
      }
    }
    if(!batch||Math.abs(count)<6||count%2||end>data.length) throw Error('Invalid map footprint')
    batch.offsets.push(i-1)
    for(;i<end;i+=2){
      const x=data[i]!/10,z=data[i+1]!/10
      batch.left=Math.min(batch.left,x)
      batch.top=Math.min(batch.top,z)
      batch.right=Math.max(batch.right,x)
      batch.bottom=Math.max(batch.bottom,z)
    }
  }
  return layer(batches,color,createPath,(path,start)=>{
    const end=start+1+Math.abs(data[start]!)
    path.moveTo(data[start+1]!/10,data[start+2]!/10)
    for(let i=start+3;i<end;i+=2) path.lineTo(data[i]!/10,data[i+1]!/10)
    path.closePath()
  })
}

export function landcoverLayer(data:Landcover,createPath=()=>new Path2D()){
  const green=footprintLayer(data.green,createPath,'#365147')
  const water=footprintLayer(data.water,createPath,'#396883')
  const batches=new Map<string,Batch>(),radius=1.6
  for(let i=0;i<data.trees.length;i+=2){
    const x=data.trees[i]!/10,z=data.trees[i+1]!/10
    const u=Math.floor(x/cellSize),v=Math.floor(z/cellSize),key=u+','+v
    let b=batches.get(key)
    if(!b){
      b={offsets:[],left:u*cellSize-radius,right:(u+1)*cellSize+radius,
        top:v*cellSize-radius,bottom:(v+1)*cellSize+radius}
      batches.set(key,b)
    }
    b.offsets.push(i)
  }
  const trees=layer(batches,'#527860',createPath,(path,i)=>{
    const x=data.trees[i]!/10,z=data.trees[i+1]!/10
    path.moveTo(x+radius,z)
    path.arc(x,z,radius,0,Math.PI*2)
  })
  return (ctx:CanvasRenderingContext2D,left:number,top:number,scale:number)=>{
    green(ctx,left,top,scale)
    if(scale>=2) trees(ctx,left,top,scale)
    water(ctx,left,top,scale)
  }
}
