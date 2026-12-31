type Pixel={x:number;y:number}
type Run=Pixel&{u:number;v:number;name:string;width:number}
type Label=Pixel&{name:string;angle:number;rx:number;ry:number}

export function streetLabels(roads:number[][],names:string[],left:number,top:number,scale:number,
  w:number,h:number,reserved:Pixel[],measure:(text:string)=>number){
  const labels:Label[]=[]
  if(scale<2||!names.length) return labels
  const runs:Run[]=[]
  for(const s of roads){
    const name=names[s[5]!]
    if(!name) continue
    const x=(s[0]!-left)*scale,y=(s[1]!-top)*scale,u=(s[2]!-left)*scale,v=(s[3]!-top)*scale
    if(Math.max(x,u)<0||Math.min(x,u)>w||Math.max(y,v)<0||Math.min(y,v)>h) continue
    // Snapshot ways often split a straight street into many short segments.
    const last=runs.at(-1),dx=u-x,dy=v-y
    if(last&&last.name===name&&last.u===x&&last.v===y){
      const a=x-last.x,b=y-last.y
      if(a*dx+b*dy>0&&Math.abs(a*dy-b*dx)<4*Math.hypot(a+dx,b+dy)){
        last.u=u
        last.v=v
        continue
      }
    }
    runs.push({x,y,u,v,name,width:s[4]!})
  }
  const seen=new Set<string>()
  for(const {x,y,u,v,name} of runs.sort((a,b)=>b.width-a.width)){
    if(seen.has(name)) continue
    const dx=u-x,dy=v-y,length=Math.hypot(dx,dy)
    if(length<60) continue
    const half=measure(name)/2+8
    if(length<2*half) continue
    const rx=(Math.abs(dx)*half+Math.abs(dy)*16)/length
    const ry=(Math.abs(dy)*half+Math.abs(dx)*16)/length
    // Centre on the visible portion, leaving room for the entire rotated halo.
    let lo=half/length,hi=1-lo
    for(const [start,delta,min,max] of [[x,dx,rx,w-rx],[y,dy,ry,h-ry]] as const){
      if(!delta){
        if(start<min||start>max) hi=-1
      }else{
        lo=Math.max(lo,((delta>0?min:max)-start)/delta)
        hi=Math.min(hi,((delta>0?max:min)-start)/delta)
      }
    }
    if(lo>hi) continue
    for(const t of [(lo+hi)/2,lo,hi]){
      const px=x+t*dx,py=y+t*dy
      if(reserved.some(p=>Math.abs(p.x-px)<rx+22&&Math.abs(p.y-py)<ry+22)) continue
      if(labels.some(p=>Math.abs(p.x-px)<rx+p.rx&&Math.abs(p.y-py)<ry+p.ry)) continue
      const angle=dx<0?Math.atan2(-dy,-dx):Math.atan2(dy,dx)
      labels.push({name,x:px,y:py,angle,rx,ry})
      seen.add(name)
      break
    }
  }
  return labels
}

export function drawStreetLabels(c:CanvasRenderingContext2D,roads:number[][],names:string[],
  left:number,top:number,scale:number,reserved:Pixel[]){
  c.save()
  c.font='600 18px system-ui'
  c.textAlign='center'
  c.textBaseline='middle'
  c.strokeStyle='#303236'
  c.lineWidth=5
  c.lineJoin='round'
  c.fillStyle='#f6f3eb'
  const {width,height}=c.canvas
  for(const label of streetLabels(roads,names,left,top,scale,width,height,reserved,s=>c.measureText(s).width)){
    c.save()
    c.translate(label.x,label.y)
    c.rotate(label.angle)
    c.strokeText(label.name,0,0)
    c.fillText(label.name,0,0)
    c.restore()
  }
  c.restore()
}
