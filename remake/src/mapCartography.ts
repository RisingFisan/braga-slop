import {world} from './world.js'

// Road classification by width in metres. The overview segments carry only
// width, so tiers approximate the original kind-based styling. Used to size
// the dark casing that separates carriageways at junctions.
export type RoadTier='motorway'|'arterial'|'main'|'residential'|'lane'|'footway'

export function roadTier(width:number):RoadTier{
  if(width>=14) return 'motorway'
  if(width>=9) return 'arterial'
  if(width>=6) return 'main'
  if(width>=3.5) return 'residential'
  if(width>=1.8) return 'lane'
  return 'footway'
}

// Casing extra width in metres per tier. The fill colour stays the existing
// map palette; only the dark outline is new. Wider roads get a proportionally
// wider casing so junctions read cleanly at every zoom.
export const CASING_EXTRA:Record<RoadTier,number>={
  motorway:3,
  arterial:2.4,
  main:1.8,
  residential:1.4,
  lane:1,
  footway:0.6
}

export const CASING_COLOR='#24262a'

// Inferred label centres checked against the original district lookup.
export const DISTRICT_LABELS=world.districtLabels

// Only show district names when zoomed out enough that they add context
// rather than clutter. Above this scale, street labels take over.
export const DISTRICT_LABEL_MAX_SCALE=0.55

// Return district labels whose anchor falls inside the viewport and whose
// rendered text would not collide with an already-placed label.
export function districtLabels(left:number,top:number,right:number,bottom:number,scale:number,
  measure:(text:string)=>number):Array<{name:string;x:number;y:number}>{
  if(scale>=DISTRICT_LABEL_MAX_SCALE) return []
  const w=(right-left)*scale,h=(bottom-top)*scale
  const placed:Array<{x:number;y:number;rx:number;ry:number}>=[]
  const result:Array<{name:string;x:number;y:number}>=[]
  for(const {name,point} of DISTRICT_LABELS){
    const x=(point.x-left)*scale,y=(point.z-top)*scale
    const halfW=measure(name)/2+12,halfH=14
    if(x+halfW<0||y+halfH<0||x-halfW>w||y-halfH>h) continue
    if(placed.some(p=>Math.abs(p.x-x)<p.rx+halfW&&Math.abs(p.y-y)<p.ry+halfH)) continue
    placed.push({x,y,rx:halfW,ry:halfH})
    result.push({name,x,y})
  }
  return result
}

export function drawDistrictLabels(c:CanvasRenderingContext2D,left:number,top:number,scale:number){
  const {width,height}=c.canvas
  const right=left+width/scale,bottom=top+height/scale
  c.save()
  c.font='700 22px system-ui'
  const labels=districtLabels(left,top,right,bottom,scale,s=>c.measureText(s).width)
  if(!labels.length){c.restore();return}
  c.textAlign='center'
  c.textBaseline='middle'
  c.lineJoin='round'
  for(const {name,x,y} of labels){
    c.strokeStyle='#1e2023'
    c.lineWidth=6
    c.strokeText(name,x,y)
    c.fillStyle='#c8ccd2'
    c.fillText(name,x,y)
  }
  c.restore()
}

// Pick a round scale-bar distance whose rendered width falls in a readable
// band, then draw the bar with its label in the bottom-left corner.
export function drawScaleBar(c:CanvasRenderingContext2D,scale:number){
  const {width,height}=c.canvas
  const target=120/scale // aim for ~120px
  const steps=[10,20,50,100,200,500,1000,2000,5000]
  const metres=steps.find(s=>s>=target)??5000
  const barWidth=metres*scale
  const x=24,y=height-36
  c.save()
  c.fillStyle='#1e2023cc'
  c.beginPath()
  c.roundRect(x-8,y-22,barWidth+16,34,6)
  c.fill()
  c.strokeStyle='#f6f3eb'
  c.lineWidth=2
  c.beginPath()
  c.moveTo(x,y-6);c.lineTo(x,y)
  c.lineTo(x+barWidth,y);c.lineTo(x+barWidth,y-6)
  c.stroke()
  c.fillStyle='#f6f3eb'
  c.font='600 13px system-ui'
  c.textAlign='center'
  c.textBaseline='middle'
  const label=metres>=1000?(metres/1000)+' km':metres+' m'
  c.fillText(label,x+barWidth/2,y-13)
  c.restore()
}
