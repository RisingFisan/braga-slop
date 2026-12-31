import data from '../world/manifest.json' with {type:'json'}

export interface LandmarkSite {
  id:string;x:number;z:number;angle:number;inferred:boolean
  building?:number;seed?:number;ring?:number[]
  replace?:number[];replaceSeeds?:number[];replaceRings?:number[][]
}
export const modelGroups=['promenade','collections','monuments','schools','gualtar','athletics','commercial','industry','cavado'] as const
const additions=(w:typeof data)=>modelGroups.flatMap<LandmarkSite>(group=>w[group])
export const landmarkSites=additions(data)
export function siteKey(site:LandmarkSite){
  return site.building??(site.seed===undefined?undefined:-site.seed)
}

const exteriors=(w:typeof data)=>[w.cathedral,w.arcada,w.municipal,w.castelo,w.keep,w.theatro,w.santaCruz,w.saoMarcos,w.congregados,w.raio,
  w.populo,w.convent,w.market,w.gnration,w.salvador,w.memorial,
  w.biscainhos,w.santiago,w.crivos,w.coimbras,w.soutoChurch,w.idolo,w.termas,
  w.brasileira,w.rolao,w.carmo,w.terceiros,w.nogueira,w.vicente,w.caranda,
  w.domus,w.blcs,w.diogo,w.seminary,w.traje,w.convertidas,w.guadalupe,w.imaculada,...w.station.exteriors,
  w.ponte,w.bom,w.sameiro,...w.sete]
const hostsOf=(w:typeof data)=>[
  ...[...exteriors(w),w.misericordia,w.seTower,w.seAnnex].map(s=>s.building),
  ...[...w.rodovia,...additions(w)].flatMap(s=>s.building===undefined?[]:[s.building])
]

export function validateWorld(w:typeof data){
  const finite=(...values:number[])=>values.every(Number.isFinite)
  const court=w.hortasStreet.forecourt
  if(!court?.inferred||!Number.isSafeInteger(court.building)||court.ring.length<6||
    court.ring.length%2||!finite(...court.ring)||court.frontage.length<6||
    court.frontage.length%2||!finite(...court.frontage)) throw Error('Invalid Campo das Hortas forecourt')
  const {district:d,cafe:c,crossing:r,spawn:p,temporaryLayout:t}=w
  if(w.version!==1||w.units!=='metres'||w.axes!=='x-east,z-south,y-up'||w.cellSize!==96||
    !Object.values(d).every(Number.isSafeInteger)||d.east<=d.west||d.south<=d.north||
    !finite(p.x,p.z,p.heading,p.pitch)||p.x<d.west*w.cellSize||p.x>=d.east*w.cellSize||
    p.z<d.north*w.cellSize||p.z>=d.south*w.cellSize) throw Error('Invalid world header or spawn')
  const centre=w.terrain?.centre
  if(!w.terrain?.inferred||centre?.length!==4||!finite(...centre)||centre[0]!>=centre[2]!||
    centre[1]!>=centre[3]!||!w.terrain.routes?.length||w.terrain.routes.some(({from,to,kind,profile})=>
      !Number.isInteger(kind)||kind<0||kind>9||from.length!==2||to.length!==2||!finite(...from,...to)||
      profile.length<2||profile.some((p,i)=>p.length!==2||!finite(...p)||p[0]!<0||
        i>0&&p[0]!<=profile[i-1]![0]!))) throw Error('Invalid terrain controls')
  for(const site of [w.portaNova,w.hortas,w.republica,w.centralBandstand,w.municipalFountain,w.paco,w.seChapel,w.santaBarbara,...exteriors(w),...w.vinhaFountains,...w.terraces,...w.gateFurniture,
    w.escadaria,w.picoto,w.liberdadePonte,w.ponteGarden,w.ponteLake,...w.rodovia,...additions(w)]){
    if(!site?.inferred||!finite(site.x,site.z,site.angle)||site.x<d.west*w.cellSize||site.x>=d.east*w.cellSize||
      site.z<d.north*w.cellSize||site.z>=d.south*w.cellSize) throw Error('Invalid landmark placement')
  }
  if(new Set(w.malls.map(m=>m.id)).size!==w.malls.length||w.malls.some(m=>
    !m.inferred||!w.commercial.some(s=>s.id===m.id)||!w.centre.sights.some(s=>s.id===m.id)||
    m.origin.length!==2||!finite(...m.origin,m.sill,m.rotation,m.rise)||m.rise<6||
    m.id==='bragaparque'&&(!Number.isInteger(m.galleryEscalator)||m.stairs[m.galleryEscalator!]?.[0]!==0||
      (m.stairs[m.galleryEscalator!]![5]??0)<3)||
    !Number.isInteger(m.levels)||m.levels<1||m.stairs.some(run=>!(run.length===5||run.length===6&&run[5]!>=1.2)||!finite(...run)||
      !Number.isInteger(run[0])||run[0]!<0||run[0]!>=m.levels-1||Math.hypot(run[3]!-run[1]!,run[4]!-run[2]!)<10)))
    throw Error('Invalid shopping centre plan')
  if(w.sete.length!==7||w.sete.some(s=>!Number.isInteger(s.tint)||s.tint<0||s.tint>0xffffff))
    throw Error('Invalid Sete Fontes water house')
  if(w.rodovia.length!==5||['main','training','east','courts','pavilion'].some(part=>
    !w.rodovia.some(s=>s.part===part&&(s.building!==undefined)===(part==='pavilion'))))
    throw Error('Invalid Rodovia sports ground')
  const lake=w.ponteLake
  const approach=w.guadalupe.approach
  if(approach.source.length!==4||approach.path.length<4||approach.path.length%2||
    !finite(...approach.source,...approach.path)||approach.source.at(-2)!==approach.path.at(-2)||
    approach.source.at(-1)!==approach.path.at(-1)) throw Error('Invalid Guadalupe entrance path')
  const {court:adro}=w.bom,foot=w.escadaria.approach
  for(const plot of [w.bom.apron,...w.bom.woods])
    if(plot.length<3||plot.some(p=>p.length!==2||!finite(...p))) throw Error('Invalid Bom Jesus grounds')
  const pads=w.bom.terraces.flatMap(p=>p.hosts)
  if(pads.length!==new Set(pads).size||pads.some(n=>!Number.isSafeInteger(n))||
    w.bom.terraces.some(p=>!finite(p.level)||!p.hosts.length)) throw Error('Invalid Bom Jesus foundations')
  if(adro.lookout.length!==16||!finite(...adro.lookout)||adro.rider.length!==2||!finite(adro.upper,adro.lower,foot.square,foot.bridge,...adro.rider)||!(foot.square<foot.bridge&&foot.bridge<adro.lower&&adro.lower<adro.upper)||
    adro.chapels.length!==2||foot.chapels.length!==4||new Set([...foot.chapels,...adro.chapels]).size!==6||
    ![...foot.chapels,...adro.chapels].every(Number.isSafeInteger)||
    [foot,adro].some(site=>site.centres.length!==site.chapels.length||
      site.centres.some(p=>p.length!==2||!finite(...p)||Math.hypot(...p)>w.cellSize)))
    throw Error('Invalid Bom Jesus terraces')
  const incline=w.elevador
  const sources=[incline.station,incline.capelaes,...adro.recessedChapels,...adro.chapels,...foot.chapels]
  if(!incline.inferred||new Set(sources).size!==10||!sources.every(n=>Number.isSafeInteger(n)&&n>0)||
    !Number.isFinite(incline.rise)||incline.rise<=0||[incline.lower,incline.upper].some(pt=>pt.length!==2||!finite(...pt))||
    Math.hypot(incline.upper[0]!-w.bom.x,incline.upper[1]!-w.bom.z)>w.cellSize)
    throw Error('Invalid Bom Jesus funicular')
  if(!w.bom.ponds.length||w.bom.ponds.some(p=>!finite(p.x,p.z,p.level)||
    Math.hypot(p.x-w.bom.x,p.z-w.bom.z)>3*w.cellSize))
    throw Error('Invalid Bom Jesus pond')
  for(const [site,point] of [[lake,lake.retiredPad],[w.escadaria,w.escadaria.replacedPool]] as const)
    if(point?.length!==2||!finite(...point)||Math.hypot(point[0]!-site.x,point[1]!-site.z)>w.cellSize)
      throw Error('Invalid park terrain anchor')
  if(w.picoto.boardwalk.length<2||w.picoto.boardwalk.some(p=>p.length!==2||!finite(...p)||
    Math.hypot(p[0]!-w.picoto.x,p[1]!-w.picoto.z)>90)) throw Error('Invalid Picoto boardwalk')
  if(!finite(lake.level,lake.sourceLevel,...lake.bench)||lake.bench.length!==3||lake.rings.length!==2||
    lake.approachPads?.length!==lake.bridges.length||lake.approachPads.some(p=>
      p.from.length!==2||!finite(...p.from,p.flat)||p.flat<0||![0,1].includes(p.end))||
    lake.rings.some(r=>r.length<6||r.length%2||!finite(...r))||lake.bridges.length!==2||
    lake.bridges.some(b=>b.path.length<4||b.path.length%2||b.landing.length!==2||b.width<=0||
      !finite(...b.path,...b.landing,b.width,b.rise))||
    lake.jets.some(p=>p.length!==2||!finite(...p))||
    [...lake.trees,...lake.boats].some(p=>p.length!==3||!finite(...p)))
    throw Error('Invalid Parque da Ponte lake or bridge')
  for(const [church,style] of [[w.populo,'populo'],[w.santaCruz,'santa'],[w.saoMarcos,'marcos'],[w.congregados,'congregados']] as const)
    if(church.style!==style||!finite(church.width,church.depth)||church.width<=0||church.depth<=0)
      throw Error('Invalid church placement')
  for(const basin of w.vinhaFountains)
    if(basin.ring.length!==8||!finite(...basin.ring)) throw Error('Invalid Campo da Vinha basin')
  const {pio}=w.seminary
  if(!pio||!finite(pio.x,pio.z,pio.angle)||Math.hypot(pio.x-w.seminary.x,pio.z-w.seminary.z)>100)
    throw Error('Invalid Museu Pio XII frontage')
  if(!Array.isArray(w.blcs.pollards)||w.blcs.pollards.some(p=>p.length!==2||!finite(...p)||
    Math.hypot(p[0]!-w.blcs.x,p[1]!-w.blcs.z)>25)) throw Error('Invalid library tree placement')
  const facade=w.brasileira.facade
  if(facade.storeys!==3||facade.finish!=='Blue azulejo'||facade.balconies!=='Shared'||
    !finite(facade.height,facade.ironTint,facade.trimTint,facade.tint)||facade.height<=4.4)
    throw Error('Invalid A Brasileira façade')
  const landmarks=hostsOf(w)
  const taken=new Set(landmarks),seeds=new Set([w.theatro.wingSeed])
  for(const s of additions(w)){
    if(!s.id||!s.inferred||!finite(s.x,s.z,s.angle)||s.seed!==undefined&&(!Number.isSafeInteger(s.seed)||s.seed<=0)||
      s.replaceSeeds?.length!==s.replaceRings?.length) throw Error('Invalid landmark source '+s.id)
    for(const id of s.replace??[]){
      if(!Number.isSafeInteger(id)||id<=0||taken.has(id)) throw Error('Duplicate landmark footprint '+id)
      taken.add(id)
    }
    function anonymous(seed:number,ring?:number[]){
      if(!Number.isSafeInteger(seed)||seed<=0||seeds.has(seed)||!ring||ring.length<6||ring.length%2||!finite(...ring))
        throw Error('Invalid anonymous landmark footprint '+seed)
      seeds.add(seed)
    }
    if(!s.building&&s.seed) anonymous(s.seed,s.ring)
    s.replaceSeeds?.forEach((seed,i)=>anonymous(seed,s.replaceRings?.[i]))
  }
  if(!Number.isSafeInteger(w.theatro.wingSeed)||w.theatro.wingSeed<=0||w.theatro.wing.length!==18||
    !finite(...w.theatro.wing)||w.theatro.beds.some(r=>r.length<6||r.length%2||!finite(...r)))
    throw Error('Invalid theatre wing or flower bed')
  if(!Number.isSafeInteger(w.santiago.towerBuilding)||w.santiago.towerBuilding<=0||landmarks.includes(w.santiago.towerBuilding))
    throw Error('Invalid Santiago tower host')
  if(landmarks.some(id=>!Number.isSafeInteger(id)||id<=0)||new Set(landmarks).size!==landmarks.length||
    !w.misericordia.inferred||!w.seTower.inferred||!w.seAnnex.inferred||w.station.exteriors.length!==2)
    throw Error('Invalid landmark building')
  for(const site of [w.hortasHouse,w.mercyHouse]){
    if(!site.inferred||site.front.length!==4||!finite(...site.front)||!Number.isSafeInteger(site.building)||
      site.building<=0||landmarks.includes(site.building)) throw Error('Invalid landmark frontage')
  }
  if(w.paco.court.length!==8||w.paco.garden.length!==14||!finite(...w.paco.court,...w.paco.garden)||
    !Number.isSafeInteger(w.paco.building)) throw Error('Invalid courtyard')
  const wing=w.promenade.find(s=>s.id==='episcopal'),{apron}=w.coimbras
  if(!wing?.building||wing.ring?.length!==28||!finite(...wing.ring)||
    !Number.isSafeInteger(apron.building)||apron.ring.length!==8||!finite(...apron.ring))
    throw Error('Invalid palace or chapel frontage')
  for(const t of w.terraces) if(!Number.isSafeInteger(t.building)||
    !['ivory','linen','sand','taupe','green','bare','folded'].includes(t.style)) throw Error('Invalid terrace')
  if(w.gateFurniture.some(t=>!['granite','olive','hedge','hydrant','table','parasol'].includes(t.kind)))
    throw Error('Invalid gate furniture')
  if(!Number.isSafeInteger(c.building)||!Number.isSafeInteger(c.edge)||c.edge<0||
    ![c.halfWidth,c.depth,c.reveal,c.ceiling,c.canopy,r.half,r.span,r.drop,r.end].every(v=>Number.isFinite(v)&&v>0)||
    r.end<=r.span||!finite(r.x,r.z,r.dx,r.north)||!Math.hypot(r.dx,r.north))
    throw Error('Invalid café or underpass')
  const ids=new Set<string>(),hosts=new Set(landmarks)
  const {walk,stops,loop,turns,fromAvenue,fromCafe,destination,pickup}=w.centre
  const ordered=(indices:number[],line:number[][])=>indices.at(-1)===line.length-1&&
    indices.every((n,i)=>Number.isInteger(n)&&n>=0&&(!i||n>indices[i-1]!))
  const same=(a:number[]|undefined,b:number[]|undefined)=>a?.join()===b?.join()
  if([walk,loop,fromAvenue,fromCafe,w.station.walk,...w.centre.links,...w.centre.sights.map(s=>s.walk)].some(line=>line.length<2||line.some(p=>p.length!==2||
    !finite(...p)||p[0]!<d.west*w.cellSize||p[0]!>=d.east*w.cellSize||p[1]!<d.north*w.cellSize||p[1]!>=d.south*w.cellSize))||
    stops.length!==4||stops[0]?.at!==0||stops.some(s=>!s.name)||!ordered(stops.map(s=>s.at),walk)||
    !turns.length||!ordered(turns,loop)||!same(loop[0],loop.at(-1))||!same(walk.at(-1),fromAvenue[0])||
    !same(fromCafe.at(-1),fromAvenue.at(-1))||destination!==c.id||!pickup.name||!pickup.fictional)
    throw Error('Invalid centre route')
  for(const stop of stops){
    if(!/^[a-z][a-z0-9-]*$/.test(stop.id)||ids.has(stop.id)) throw Error('Invalid centre stop')
    ids.add(stop.id)
  }
  for(const s of w.centre.sights){
    if(!/^[a-z][a-z0-9-]*$/.test(s.id)||ids.has(s.id)||!s.name||!['landmark','park','transport'].includes(s.category)||
      s.arrivalPitch!==undefined&&(!finite(s.arrivalPitch)||Math.abs(s.arrivalPitch)>90)||
      s.explicitTurns&&(!s.lookAt||!Number.isFinite(s.pitch))||
      s.lookAt!==undefined&&(s.lookAt.length!==2||!finite(...s.lookAt)))
      throw Error('Invalid centre landmark')
    ids.add(s.id)
  }
  const station=w.station
  if(!station.inferred||!finite(station.railEnd)||!station.trackRuns.length||
    [...station.trackRuns,...station.crossovers].some(run=>run.length<2||run.some(p=>p.length!==2||!finite(...p)))||
    station.approachGrade.length<2||station.approachGrade.some((p,i)=>p.length!==2||!finite(...p)||
      p[0]!<=(i?station.approachGrade[i-1]![0]!:station.railEnd))||
    station.railBridges.some(p=>p.length!==2||!finite(...p)||p[0]!>=p[1]!)||
    station.abutments.some(p=>p.length!==5||!finite(...p))||
    station.cuttings.some(ring=>ring.length<3||ring.some(p=>p.length!==2||!finite(...p)))||
    !same(station.walk[0],walk[0])||!ordered(station.stops.map(s=>s.at),station.walk))
    throw Error('Invalid station route')
  for(const stop of station.stops){
    if(!/^[a-z][a-z0-9-]*$/.test(stop.id)||ids.has(stop.id)||!stop.name||
      !['transport','landmark'].includes(stop.category)) throw Error('Invalid station destination')
    ids.add(stop.id)
  }
  const routes=new Set<string>()
  for(const route of w.explorationRoutes){
    if(!/^[a-z][a-z0-9-]*$/.test(route.id)||routes.has(route.id)||!route.name||
      route.stops.length<2||new Set(route.stops).size!==route.stops.length||
      route.stops.some(id=>!ids.has(id))) throw Error('Invalid exploration route')
    routes.add(route.id)
  }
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
validateWorld(data)
const anonymousHosts=new Map<number,number[]>(),retired=new Map<number,number[]>(),qualified=new Map<number,number>()
for(const s of landmarkSites){
  if(s.seed&&s.building) qualified.set(s.building,s.seed)
  else if(s.seed) anonymousHosts.set(s.seed,s.ring!)
  s.replaceSeeds?.forEach((seed,i)=>retired.set(seed,s.replaceRings![i]!))
}
function matches(expected:number[]|undefined,ring:number[]|undefined){
  return expected&&ring&&expected.length===ring.length&&expected.every((v,i)=>ring[i]===v)
}
const episcopal=data.promenade.find(s=>s.id==='episcopal')!
// The first edge joins the two wings. All thirteen other edges also occur
// in the larger Paço ring, wrapping across its start in this snapshot.
function courtWing(outer:number[]){
  const wing=episcopal.ring!
  const i=outer.findIndex((v,i)=>!(i%2)&&v===wing[2]&&outer[i+1]===wing[3])
  if(i<0||outer.length<=wing.length) return
  const loop=[...outer.slice(i),...outer.slice(0,i)]
  if(matches([...wing.slice(2),...wing.slice(0,2)],loop.slice(0,wing.length)))
    return [...loop.slice(wing.length-2),...loop.slice(0,2)]
}
function withOutline<T>(source:T,ring:number[]){
  const xs=ring.filter((_,i)=>!(i%2)),zs=ring.filter((_,i)=>i%2)
  return {...source,rings:[ring],minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
}
export const outdoorHosts=new Set([...landmarkSites.flatMap(s=>s.replace??[]),...data.escadaria.approach.chapels,...data.bom.court.chapels,
  ...data.bom.court.recessedChapels,data.elevador.station,data.elevador.capelaes])
// Apply the same footprint adaptations to the street and distant meshes.
// The original gate model includes both Santiago buildings. Across from
// Biscainhos, cut back only the anonymous infill that covers the portal.
export function heritageHost<T extends {id:number;seed?:number;rings:number[][]}>(source:T){
  if(source.id===data.santiago.towerBuilding||outdoorHosts.has(source.id)) return
  if(!source.id&&source.seed&&matches(retired.get(source.seed),source.rings[0])) return
  // The original counts the Coimbras apron among its open plaza features.
  const {apron}=data.coimbras
  if(source.id===apron.building&&source.rings.length===1&&matches(apron.ring,source.rings[0])) return
  if(source.id===data.paco.building&&source.rings.length===1){
    const retained=courtWing(source.rings[0]!)
    return retained?withOutline(source,retained):source
  }
  const {seed,original,ring}=data.biscainhosInfill
  if(source.id||source.seed!==seed||source.rings[0]?.length!==original.length||
    !original.every((v,i)=>source.rings[0]![i]===v)) return source
  return withOutline(source,ring)
}
export const landmarkIds:ReadonlySet<number>=new Set(hostsOf(data))
// A negative render key keeps the surveyed wing distinct from every other
// anonymous footprint. The original source ID and the editor key stay intact.
export function landmarkKey(source:{id:number;seed?:number;rings:number[][]}){
  if(source.id===episcopal.building&&!matches(episcopal.ring,source.rings[0])) return
  // Two separate snapshot polygons share the baths ID. Only the shelter
  // surrounds the excavation. Leave the smaller eastern building editable.
  if(source.id===data.termas.building){
    const ring=source.rings[0]!
    if(!ring.some((v,i)=>i%2===0&&v<data.termas.x)||!ring.some((v,i)=>i%2===0&&v>data.termas.x)) return
  }
  if(qualified.has(source.id)&&source.seed!==qualified.get(source.id)) return
  if(source.id) return landmarkIds.has(source.id)?source.id:undefined
  if(source.seed&&matches(anonymousHosts.get(source.seed),source.rings[0])) return -source.seed
  const {wing,wingSeed}=data.theatro
  const ring=source.rings[0]
  if(source.seed===wingSeed&&ring?.length===wing.length&&wing.every((v,i)=>ring[i]===v)) return -wingSeed
}
export const world={...data,destinations:data.station.stops.map(({at,...stop})=>{
  const [x,z]=data.station.walk[at]!
  return {...stop,point:{x:x!,z:z!}}
})}

// The asphalt apron covers the imported road's angular inner margin.
export const minhoApron=Array.from({length:64},(_,i)=>i*Math.PI/32)
  .flatMap(a=>[data.minhoRoundabout.x+11.8*Math.cos(a),data.minhoRoundabout.z+11.8*Math.sin(a)])
