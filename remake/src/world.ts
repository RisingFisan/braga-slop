import data from '../world/manifest.json' with {type:'json'}
export const world=data

export function validateWorld(w:typeof data){
  const finite=(...values:number[])=>values.every(Number.isFinite)
  const {district:d,cafe:c,crossing:r,spawn:p,temporaryLayout:t}=w
  if(w.version!==1||w.units!=='metres'||w.axes!=='x-east,z-south,y-up'||w.cellSize!==96||
    !Object.values(d).every(Number.isSafeInteger)||d.east<=d.west||d.south<=d.north||
    !finite(p.x,p.z,p.heading,p.pitch)||p.x<d.west*w.cellSize||p.x>=d.east*w.cellSize||
    p.z<d.north*w.cellSize||p.z>=d.south*w.cellSize) throw Error('Invalid world header or spawn')
  if(!Number.isSafeInteger(c.building)||!Number.isSafeInteger(c.edge)||c.edge<0||
    ![c.halfWidth,c.depth,c.reveal,c.ceiling,c.canopy,r.half,r.span,r.drop,r.end].every(v=>Number.isFinite(v)&&v>0)||
    r.end<=r.span||!finite(r.x,r.z,r.dx,r.north)||!Math.hypot(r.dx,r.north))
    throw Error('Invalid café or underpass')
  const ids=new Set<string>(),hosts=new Set<number>()
  for(const site of [c,...w.venues]){
    if(site.layout!==(site===c?'cafe':'bookshop')||site.front.length!==4||!finite(...site.front)||
      !/^[a-z][a-z0-9-]*$/.test(site.id)||ids.has(site.id)||!site.name||!site.fictional||
      !Number.isSafeInteger(site.building)||site.building<=0||hosts.has(site.building)||
      !Number.isSafeInteger(site.edge)||site.edge<0||
      !finite(site.halfWidth,site.depth,site.service)||site.halfWidth<3||site.depth<4||
      site.service<1.5||site.service>site.depth-1.6) throw Error('Invalid venue')
    ids.add(site.id)
    hosts.add(site.building)
  }
  if(!w.drives.length||w.drives.some(v=>!v.name||!finite(v.x,v.z,v.dx,v.north,v.id)||!Math.hypot(v.dx,v.north))||
    !finite(w.underpassStart.along,w.underpassStart.across,w.underpassStart.id)||!w.underpassStart.name||
    !t.name||!finite(t.fromZ,t.toZ)||t.approach.length!==4||!finite(...t.approach)||
    !finite(...c.lights,...c.seating.rows,c.seating.table,c.seating.chair,t.taper.offset)||
    ![t.taper.length,t.taper.width,t.taper.stroke].every(v=>Number.isFinite(v)&&v>0)||t.fromZ>=t.toZ||t.board.length!==2||!finite(...t.board)||
    t.stripes.some(line=>line.length!==4||!finite(...line))) throw Error('Invalid driving or street record')
}
validateWorld(world)
