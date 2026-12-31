import type {Point} from './terrain.js'
type Street={p:number[];kind:number;lanes:number;flags:number;info:number;style:number;width:number}
type Zebra={x:number;z:number;dir:number;half:number;length:number}

export function bar(x:number,z:number,a:number,w:number,len:number):Point[]{
  const c=Math.cos(a),s=Math.sin(a)
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
    [x+c*i!*w/2-s*j!*len/2,z+s*i!*w/2+c*j!*len/2])
}

// Keep dash phase across short bends and cell seams. The worker clips the
// resulting rectangles to each tile, including bars that straddle an edge.
export function stripes({p,kind,lanes,flags,info,style,width}:Street,crossings:Zebra[]=[],allowDash?:(dash:Point[])=>boolean){
  const paint:Point[][]=[]
  for(const {x,z,dir,half,length} of crossings){
    const count=Math.max(3,Math.floor((half*2-.16)/.87)),pitch=(half*2-.16)/count
    for(let i=0;i<count;i++){
      const side=(i+.5-count/2)*pitch
      paint.push(bar(x+Math.cos(dir)*side,z+Math.sin(dir)*side,dir,pitch*.54,length))
    }
  }
  if(kind>3||lanes<2||flags&14||info&2||style!==0&&!(info&1)) return paint
  let distance=0
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2]!,z=p[i-1]!,dx=p[i]!-x,dz=p[i+1]!-z
    const length=Math.hypot(dx,dz)
    if(length<.01) continue
    const a=Math.atan2(dx,-dz)
    for(let t=Math.floor(distance/7.5)*7.5;t<distance+length;t+=7.5){
      const start=Math.max(distance,t,2),end=Math.min(distance+length,t+3,
        i===p.length-2?distance+length-2:Infinity)
      if(end-start<.05) continue
      const f=((start+end)/2-distance)/length,X=x+dx*f,Z=z+dz*f
      if(crossings.some(q=>Math.hypot(q.x-X,q.z-Z)<(end-start+q.length)/2+.35)) continue
      for(let j=1;j<lanes;j++){
        const side=width*(j/lanes-.5)
        const dash=bar(X-dz/length*side,Z+dx/length*side,a,.135,end-start)
        if(!allowDash||allowDash(dash)) paint.push(dash)
      }
    }
    distance+=length
  }
  return paint
}
