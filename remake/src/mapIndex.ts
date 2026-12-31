export type Bounds={left:number;top:number;right:number;bottom:number}

// Use source order for overlapping strokes, polygon holes and contiguous
// street labels. A wide viewport can scan the catalogue without sorting.
export function spatialLayer<T>(items:T[],bounds:(item:T)=>Bounds){
  const pitch=192,buckets=new Map<string,number[]>()
  function visit(box:Bounds,each:(key:string)=>void){
    for(let i=Math.floor(box.left/pitch);i<=Math.floor(box.right/pitch);i++)
      for(let j=Math.floor(box.top/pitch);j<=Math.floor(box.bottom/pitch);j++) each(i+','+j)
  }
  items.forEach((value,i)=>visit(bounds(value),key=>{
    let list=buckets.get(key)
    if(!list) buckets.set(key,list=[])
    list.push(i)
  }))
  return (left:number,top:number,right:number,bottom:number)=>{
    const overlaps=(value:T)=>{
      const b=bounds(value)
      return b.left<=right&&b.right>=left&&b.top<=bottom&&b.bottom>=top
    }
    if(((right-left)/pitch+2)*((bottom-top)/pitch+2)>buckets.size/2)
      return items.filter(overlaps)
    const candidates=new Set<number>()
    visit({left,top,right,bottom},key=>{
      const list=buckets.get(key)
      if(list) for(const id of list) candidates.add(id)
    })
    return [...candidates].sort((a,b)=>a-b).map(i=>items[i]!).filter(overlaps)
  }
}

export function segmentBounds(s:number[]){
  const [x,z,u,v,w]=s as [number,number,number,number,number]
  return {left:Math.min(x,u)-w,top:Math.min(z,v)-w,right:Math.max(x,u)+w,bottom:Math.max(z,v)+w}
}
