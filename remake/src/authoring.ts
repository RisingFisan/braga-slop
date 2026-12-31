import {units,categories,shopFinishes,shopDisplays,shopFrontages,shopStock,type StoreEdit} from './malls.js'
import {cell,cellSize} from './cells.js'
import {inside} from './district.js'
import {balconies,finishes,roofs,tiles,type Architecture} from './architecture.js'
import {entrance,type EntranceOptions} from './shopfront.js'
import {archetypes,houseFieldIssue,homesFor} from './houseCatalog.js'
import type {Building} from './buildings.js'
import type {Road} from './terrain.js'
import {across,along,end,half,span} from './crossing.js'

export type Feature=Building|Road
export type Opening={kind:'crossing'|'driveway';at:number}
export const openingWidth={crossing:2.4,driveway:4}
export const models=['bench','bin','bollard','tree','lamp','classicLamp',
  'gardenWall','gardenGate','pool','gardenShed','planting'] as const
// Garden prop models carry optional validated dimensions. Legacy street
// furniture (bench/bin/...) never takes these fields. Omitted garden fields
// resolve to the documented bake-time defaults in resolveGarden, so
// decode(encode(record)) always preserves the record's exact shape.
// Variants and defaults follow the original Sol Nascente garden tables
// (walls/forecourt/pools/sheds/smallTree).
export const gardenModels=['gardenWall','gardenGate','pool','gardenShed','planting'] as const
export const gardenVariants:Record<string,readonly string[]>={
  gardenWall:['cream','white','vine','rail','portal','screen','sloped'],gardenGate:['wicket','car','panel'],
  pool:['rectangular','circular'],gardenShed:['leanTo','leanToRibbed'],planting:['tree','shrub']}
export type Placement={kind:'prop';model:typeof models[number];x:number;z:number;heading:number;
  length?:number;height?:number;depth?:number;variant?:string;tint?:number;scale?:number;
  /** Source row argument: the smallTree groups index n*23+i (planting), the
   *  leanTo row i (gardenShed) or the walls[] row id (gardenWall — row 21
   *  drives the source's pale metal panel special case). */
  index?:number}
// Documented bake-time defaults (metres) for optional garden fields. Reviewed
// smoke/pilot records always carry explicit source-derived dimensions; these
// defaults only keep hand-authored drafts finite, deterministic and correctly
// distributed. Shared by the extent sampler below and the furniture bake.
export const gardenDefaults:Record<string,{variant:string;length:number;height?:number;depth?:number}>={
  gardenWall:{variant:'cream',length:4,height:1.4,depth:.19},
  gardenGate:{variant:'wicket',length:1.03,height:1.42},
  pool:{variant:'rectangular',length:6,depth:2.4},
  gardenShed:{variant:'leanTo',length:3,height:2.331,depth:3},
  planting:{variant:'tree',length:0}}
export function resolveGarden(p:{model:string;variant?:string;length?:number;height?:number;depth?:number;scale?:number}){
  const base=gardenDefaults[p.model]??{variant:'tree',length:0}
  const variant=p.variant??base.variant
  let length=p.length??base.length,height=p.height??base.height,depth=p.depth??base.depth
  if(p.model==='gardenWall')height=p.height??(variant==='white'?1.45:variant==='vine'?1.44:1.4)
  if(p.model==='gardenGate'&&variant==='car'){length=p.length??3.99;height=p.height??1.34}
  if(p.model==='pool'&&variant==='circular'){length=p.length??3.4;depth=undefined}
  if(p.model==='gardenShed'&&variant==='leanToRibbed')height=p.height??2.176
  return {variant,length,height,depth,scale:p.scale??1}
}
// Exact footprint extents of a prop, mirroring the baked visuals and collision
// rings in scenery.ts (capstone, gate frame and handle, coping, ladder, steps,
// roof and chimney overhangs included). Shared by propCells below, the smoke
// proposal generator and the dedup tests so all three agree by construction.
// Over-coverage only keeps a prop live slightly longer; under-coverage would
// pop it at a seam. Legacy furniture and planting are point props.
export type PropFootprint={kind:'point'}|{kind:'disc';r:number}|{kind:'rect';halfL:number;halfT:number}
export function propFootprint(edit:Placement):PropFootprint{
  const {model}=edit
  if(!(gardenModels as readonly string[]).includes(model)||model==='planting')
    return {kind:'point'}
  const g=resolveGarden(edit),s=g.scale,L=g.length
  if(model==='pool'&&g.variant==='circular')
    // Rim beams reach r+.037; the ladder top and the three zinc steps reach
    // their outer corners at hypot(.161, r+.1545) (solnascenteCourts.js
    // pool()). The disc radius covers that corner even at the decode minimum
    // length, with a .01 margin.
    return {kind:'disc',r:(Math.hypot(.161,L/2+.1545)+.01)*s}
  let halfL:number,halfT:number
  if(model==='gardenWall'){
    if(g.variant==='sloped'){
      // forecourt33 slopedWall(): a parallelogram with plumb ends at ±L/2,
      // so the horizontal run is exactly L; the tilted coping beam (.06
      // thick, .22 deep) overhangs the ends by .03*|sin θ| — the .03 margin
      // covers that unconditionally (|sin θ| ≤ 1).
      halfL=(L/2+.03)*s; halfT=.11*s
    }else{
      // partition() sections, end piers (.275 wide with .361-deep caps) and
      // railWall posts (.471-deep caps) overhang the row ends; vine foliage
      // ellipses reach .555 of a section span along the wall and .556 across.
      // Row 21 (index 21) bakes the source's pale metal panel special case
      // instead of vine foliage, so it keeps the plain extents.
      const Tv=g.depth??.19,vine=g.variant==='vine'&&edit.index!==21
      halfL=(L/2+.21+(vine?.06*L:0))*s
      halfT=Math.max(Tv,.48,vine?1.112:0)*s/2
    }
  }else if(model==='gardenGate'){
    // Wicket top rail (L+.045)×.15, stiles at z+.077 and the handle at
    // z+.131; panel frames .085 deep; car frame posts reach L/2+.005.
    halfL=(L+.045)*s/2; halfT=.14*s
  }else if(model==='pool'){
    // Rectangular pool: side coping reaches L/2+.0185, step nozzles D/2+.1545.
    const D=g.depth??2.4
    halfL=(L/2+.0185)*s; halfT=(D/2+.1545)*s
  }else{
    // Shed: roof (L+.187)×(D+.209); the chimney (source rows i<3) reaches
    // local z 1.0215 and x L*.237+.1465.
    const D=g.depth??3,i=edit.index
    const ribbed=i!==undefined?i===3:g.variant==='leanToRibbed'
    const chimney=i!==undefined?i<3:!ribbed
    halfL=Math.max((L+.187)/2,chimney?L*.237+.1465:0)*s
    halfT=Math.max((D+.209)/2,chimney?1.0215:0)*s
  }
  return {kind:'rect',halfL,halfT}
}
// Exact grid-cell coverage of a prop's footprint. The compiler distributes a
// prop record to exactly these cells and the viewer keeps the prop live while
// ANY of these cells is resident, so the two paths are equivalent by
// construction: a prop is live exactly when its record is available in the
// resident window, and it never pops while any part of its footprint is on a
// resident cell.
export function propCells(edit:Placement):string[]{
  const fp=propFootprint(edit)
  if(fp.kind==='point') return [cell(edit.x,edit.z).join(',')]
  if(fp.kind==='disc') return circleCells(edit.x,edit.z,fp.r)
  return rectCells(edit.x,edit.z,edit.heading*Math.PI/180,fp.halfL,fp.halfT)
}

// Exact oriented-rectangle vs grid coverage: a separating-axis test per
// candidate cell over the four edge normals (two cell axes, two rect axes).
// Touching counts as intersecting, so coverage only ever over-approximates by
// a shared edge, never under-approximates.
function rectCells(x:number,z:number,a:number,halfL:number,halfT:number):string[]{
  const ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux
  const ex=Math.abs(ux)*halfL+Math.abs(vx)*halfT,ez=Math.abs(uz)*halfL+Math.abs(vz)*halfT
  const hits:string[]=[],axes=[[1,0],[0,1],[ux,uz],[vx,vz]] as const
  // Candidate bounds padded by one cell: a footprint edge landing exactly on
  // a cell boundary still touches the adjacent cell (touching counts), and
  // the SAT below rejects the padded candidates that miss.
  for(let i=Math.floor((x-ex)/cellSize)-1;i<=Math.floor((x+ex)/cellSize)+1;i++)
    for(let j=Math.floor((z-ez)/cellSize)-1;j<=Math.floor((z+ez)/cellSize)+1;j++){
      const dx=x-(i+.5)*cellSize,dz=z-(j+.5)*cellSize
      let separated=false
      for(const [nx,nz] of axes){
        const gap=Math.abs(dx*nx+dz*nz)-cellSize/2*(Math.abs(nx)+Math.abs(nz))-
          (halfL*Math.abs(ux*nx+uz*nz)+halfT*Math.abs(vx*nx+vz*nz))
        if(gap>1e-9){separated=true;break}
      }
      if(!separated) hits.push(i+','+j)
    }
  return hits
}

// Exact disc vs grid coverage: a cell is covered when the disc reaches its
// closest point (touching included).
function circleCells(x:number,z:number,r:number):string[]{
  const hits:string[]=[],reach=r+1e-9
  for(let i=Math.floor((x-r)/cellSize)-1;i<=Math.floor((x+r)/cellSize)+1;i++)
    for(let j=Math.floor((z-r)/cellSize)-1;j<=Math.floor((z+r)/cellSize)+1;j++){
      const dx=Math.max(Math.abs(x-(i+.5)*cellSize)-cellSize/2,0)
      const dz=Math.max(Math.abs(z-(j+.5)*cellSize)-cellSize/2,0)
      if(dx*dx+dz*dz<=reach*reach) hits.push(i+','+j)
    }
  return hits
}
// A house record stores overrides only; everything else resolves from the
// versioned catalogue in world/house-kit.json (see houseCatalog.ts). Keys are
// 'house/<osmId>', or 'house/ring:<x,z,...>' for anonymous snapshot buildings.
// front.angleRad is REVIEW METADATA only (the original plot table's face
// angle); it never drives geometry. Geometry is driven exclusively by
// front.edge, an explicit directed edge [x,z,u,v] copied exactly from the
// snapshot exterior ring (either ring direction is honoured, never mirrored
// silently); the compiler rejects reviewed house records whose edge is
// missing or matches no exterior edge.
export type HouseFront={angleRad?:number;edge?:'auto'|number[]}
export type HouseEdit={kind:'house';archetype:string;variant?:string;front?:HouseFront;
  massing?:{homes?:number;floors?:number;eaves?:number;footprint?:string};
  facade?:{finish?:string;tint?:number;trim?:string;base?:number};
  roof?:{type?:string;rise?:number;overhangFront?:number;overhangSide?:number;colour?:number;
    parapet?:boolean;hipEnds?:boolean;chimney?:boolean;solar?:string};
  openings?:{windowStyle?:string;windowSpacing?:number;door?:string;garage?:boolean;balcony?:string};
  garden?:{wallHeight?:number;wallColour?:number;wallType?:string;gateAlignment?:number;
    gateType?:string;driveway?:boolean;planting?:string};
  entrances?:number[]}
// A kerb side of 0 edges both sides of the physical segment with one inset.
export type Edit=StoreEdit|Placement|({kind:'facade';tint:number;storeys?:number;height?:number}&EntranceOptions&Architecture)|{kind:'pavement';pavement:number}|{kind:'kerb';side:0|1|-1;inset:number;openings?:Opening[];pavement?:number}|HouseEdit
export type Overrides=ReadonlyMap<string,Edit>
export const storageKey='braga.remake.city-tools.v1'
const houseEditFields=new Set(['kind','archetype','variant','front','massing','facade','roof','openings','garden','entrances'])
const houseGroups=['massing','facade','roof','openings','garden'] as const

// No array indices or cell coordinates in saved edits. A moved or split
// segment needs reconciliation, so retain its old record until reviewed.
export function identity(item:Feature){
  if('rings' in item) return item.store??'building/'+(item.id||item.rings[0]!.join(','))
  return 'road/'+[item.way??0,item.kind,item.x,item.z,item.u,item.v].join(',')
}

// House records address their source the way façade records do: an explicit
// snapshot id, or the exterior ring for anonymous buildings. Translate a house
// key to its spatial-index owner key; every other key passes through unchanged.
export function ownerKey(id:string){
  if(!id.startsWith('house/')) return id
  const rest=id.slice(6)
  return 'building/'+(rest.startsWith('ring:')?rest.slice(5):rest)
}

// The inverse mapping: the house key addressing the same source as a building
// identity. Ring identities (comma-separated coordinates) gain the ring:
// prefix; every other key passes through unchanged.
export function houseKey(id:string){
  if(!id.startsWith('building/')) return id
  const rest=id.slice(9)
  return 'house/'+(rest.includes(',')?'ring:':'')+rest
}

export function encode(edits:Overrides){
  return JSON.stringify({version:1,units:'metres',edits:Object.fromEntries(edits)},null,2)
}
export function decode(text:string):Overrides {
  const data=JSON.parse(text)
  if(data?.version!==1||data.units!=='metres'||!data.edits||typeof data.edits!=='object'||Array.isArray(data.edits))
    throw Error('Expected city edits version 1 in metres.')
  const result=new Map<string,Edit>()
  for(const [key,value] of Object.entries(data.edits)){
    const edit=value as Edit
    if(edit?.kind==='store'&&units.has(key)){
      const t=edit.tenant
      if(t===null) result.set(key,{kind:'store',tenant:null})
      else{
        if(!t||typeof t.name!=='string'||!t.name.trim()||t.name.length>52||/[\u0000-\u001f]/.test(t.name)||
          !categories.includes(t.category)||t.finish!==undefined&&!shopFinishes.includes(t.finish)||
          t.display!==undefined&&!shopDisplays.includes(t.display)||t.frontage!==undefined&&!shopFrontages.includes(t.frontage)||
          t.stock!==undefined&&!shopStock.includes(t.stock)||!Number.isInteger(t.tint)||t.tint<0||t.tint>0xffffff)
          throw Error('Invalid store at '+key)
        result.set(key,{kind:'store',tenant:{name:t.name.trim(),category:t.category,tint:t.tint,
          ...t.finish&&{finish:t.finish},...t.display&&{display:t.display},
          ...t.frontage&&{frontage:t.frontage},...t.stock&&{stock:t.stock}}})
      }
    }else if(edit?.kind==='prop'&&/^prop\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key)&&models.includes(edit.model)&&
      Number.isFinite(edit.x)&&Number.isFinite(edit.z)&&inside(edit.x,edit.z)&&
      Number.isFinite(edit.heading)&&edit.heading>=0&&edit.heading<360){
      const {model,x,z,heading}=edit
      const record:Placement={kind:'prop',model,x,z,heading}
      if((gardenModels as readonly string[]).includes(model)){
        // Garden props carry validated dimensions; legacy furniture rejects
        // them outright so old records keep their exact decoded shape.
        const allowed:Record<string,readonly string[]>={
          gardenWall:['length','height','depth','variant','tint','scale','index'],
          gardenGate:['length','height','variant','tint','scale'],
          pool:['length','depth','variant','tint','scale'],
          gardenShed:['length','depth','height','variant','tint','scale','index'],
          planting:['variant','tint','scale','index']}
        const ranges:Record<string,[number,number]>={length:[.4,60],height:[.3,3.5],depth:[.05,30],scale:[.2,4]}
        for(const field of ['length','height','depth','variant','tint','scale','index'] as const){
          const value=(edit as Record<string,unknown>)[field]
          if(value===undefined) continue
          if(!allowed[model]!.includes(field)) throw Error('Prop field '+field+' is not valid for '+model+' at '+key)
          if(field==='variant'){
            if(typeof value!=='string'||!gardenVariants[model]!.includes(value))
              throw Error('Invalid '+model+' variant at '+key)
          }else if(field==='tint'){
            if(!Number.isInteger(value)||(value as number)<0||(value as number)>0xffffff)
              throw Error('Invalid prop tint at '+key)
          }else if(field==='index'){
            // Source row argument: the smallTree groups index n*23+i for
            // planting, the leanTo row i (0..5) for sheds, the walls[] row
            // id for garden walls (row 21 drives the metal panel bake).
            if(!Number.isInteger(value)||(value as number)<0||(value as number)>999)
              throw Error('Invalid '+model+' source index at '+key)
          }else{
            const [lo,hi]=ranges[field]!
            if(!Number.isFinite(value)||(value as number)<lo||(value as number)>hi)
              throw Error('Invalid prop '+field+' at '+key)
          }
          ;(record as Record<string,unknown>)[field]=value
        }
        // Fields are optional: omitted dimensions and variants resolve to the
        // documented bake-time defaults in resolveGarden, and only provided
        // fields are stored so decode(encode(record)) preserves exact shape.
        if(model==='pool'&&record.variant==='circular'&&record.depth!==undefined)
          throw Error('A circular pool takes no depth at '+key)
      }else for(const field of ['length','height','depth','variant','tint','scale','index'] as const)
        if((edit as Record<string,unknown>)[field]!==undefined)
          throw Error('Prop field '+field+' is only valid for garden models at '+key)
      result.set(key,record)
    }else if(edit?.kind==='facade'&&/^building\/[-0-9.,]+$/.test(key)&&Number.isInteger(edit.tint)&&
      edit.tint>=0&&edit.tint<=0xffffff&&(edit.door===undefined||
        (Number.isFinite(edit.door)&&edit.door>=1.2&&edit.door<=2.8))){
      const record:Edit={kind:'facade',tint:edit.tint,door:edit.door}
      const validStoreys=(n:number)=>Number.isInteger(n)&&n>=1&&n<=40
      for(const field of ['ironTint','trimTint'] as const){
        const tint=edit[field]
        if(tint===undefined) continue
        if(!Number.isInteger(tint)||tint<0||tint>0xffffff) throw Error('Invalid façade detail colour.')
        record[field]=tint
      }
      if(edit.frontage!==undefined){
        const f=edit.frontage
        if(!f||!edit.finish||edit.secondFront||!Array.isArray(f.front)||f.front.length!==4||!f.front.every(Number.isFinite)||
          !Number.isSafeInteger(f.bays)||f.bays<1||f.bays>64||
          Math.hypot(f.front[0]!-f.front[2]!,f.front[1]!-f.front[3]!)/f.bays<1.5||
          (f.tiles!==undefined&&!tiles.includes(f.tiles))||(f.pediment!==undefined&&typeof f.pediment!=='boolean')||
          (f.centreRail!==undefined&&(!validStoreys(f.centreRail)||f.centreRail>=(edit.storeys??40)||!(f.bays%2)||
            edit.balconies!=='None'&&f.centreRail===(edit.balconyStorey??1)))) throw Error('Invalid street frontage.')
        const {front,bays,centreRail,pediment,tiles:pattern}=f
        record.frontage={front,bays,centreRail,pediment,tiles:pattern}
      }
      if(edit.balconyStorey!==undefined){
        if(!validStoreys(edit.balconyStorey)||edit.balconyStorey>=(edit.storeys??40)) throw Error('Invalid balcony storey.')
        record.balconyStorey=edit.balconyStorey
      }
      if(edit.height!==undefined){
        if(!Number.isFinite(edit.height)||edit.height<2.5||edit.height>150) throw Error('Invalid building height.')
        record.height=edit.height
      }
      if(edit.storeys!==undefined){
        if(!validStoreys(edit.storeys)||(edit.height!==undefined&&edit.storeys*2.5>edit.height))
          throw Error('Invalid storey count.')
        record.storeys=edit.storeys
      }
      if(edit.secondFront!==undefined){
        const f=edit.secondFront
        if(!f||!edit.finish||!Array.isArray(f.front)||f.front.length!==4||!f.front.every(Number.isFinite)||
          !Number.isFinite(f.fraction)||!Number.isInteger(f.tint)||f.tint<0||f.tint>0xffffff||
          !finishes.includes(f.finish)||!balconies.includes(f.balconies)||!validStoreys(f.storeys)||
          (edit.height!==undefined&&f.storeys*2.5>edit.height)) throw Error('Invalid second frontage.')
        const [x,z,u,v]=f.front
        if(Math.hypot(u!-x!,v!-z!)*Math.min(f.fraction,1-f.fraction)<2.1) throw Error('Frontage too narrow.')
        const {front,fraction,tint,finish,storeys,balconies:rails}=f
        record.secondFront={front,fraction,tint,finish,storeys,balconies:rails}
      }
      if(edit.finish!==undefined){
        if(!finishes.includes(edit.finish)) throw Error('Invalid façade finish.')
        record.finish=edit.finish
      }
      if(edit.balconies!==undefined){
        if(!balconies.includes(edit.balconies)) throw Error('Invalid balcony layout.')
        record.balconies=edit.balconies
      }
      if(edit.roofFinish!==undefined){
        if(!roofs.includes(edit.roofFinish)) throw Error('Invalid roof finish.')
        record.roofFinish=edit.roofFinish
      }
      if(edit.offset!==undefined){
        if(!Number.isFinite(edit.offset)||Math.abs(edit.offset)>.6) throw Error('Invalid door offset.')
        record.offset=edit.offset
      }
      if(edit.steps!==undefined){
        if(![0,1,2].includes(edit.steps)) throw Error('Invalid entrance steps.')
        record.steps=edit.steps
      }
      result.set(key,record)
    }else if(edit?.kind==='pavement'&&/^road\/[-0-9.,]+$/.test(key)&&pavementWidths.includes(edit.pavement)){
      result.set(key,{kind:'pavement',pavement:edit.pavement})
    }else if(edit?.kind==='kerb'&&/^road\/[-0-9.,]+$/.test(key)&&
      (edit.side===1||edit.side===-1||edit.side===0)&&Number.isFinite(edit.inset)&&edit.inset>=.25&&edit.inset<=.85){
      const kerb:Edit={kind:'kerb',side:edit.side,inset:edit.inset}
      if(edit.pavement!==undefined){
        if(!pavementWidths.includes(edit.pavement)) throw Error('Invalid pavement width.')
        kerb.pavement=edit.pavement
      }
      if(edit.openings!==undefined){
        const [,,x,z,u,v]=key.slice(5).split(',').map(Number)
        const length=Math.hypot(u!-x!,v!-z!)
        if(!Array.isArray(edit.openings)||!Number.isFinite(length)) throw Error('Invalid kerb openings.')
        kerb.openings=edit.openings.map(o=>{
          if((o?.kind!=='crossing'&&o?.kind!=='driveway')||!Number.isFinite(o.at)||o.at<0||o.at>length)
            throw Error('Invalid kerb opening.')
          return {kind:o.kind,at:o.at}
        })
      }
      result.set(key,kerb)
    }else if(edit?.kind==='house'){
      const raw=value as Record<string,unknown>
      if(!/^house\/(?:\d+|ring:[-0-9.,]+)$/.test(key)) throw Error('Invalid house key '+key)
      if(key.startsWith('house/ring:')){
        const coords=key.slice(11).split(',').map(Number)
        if(coords.length<6||coords.length%2||coords.some(v=>!Number.isFinite(v))) throw Error('Malformed house ring key '+key)
      }
      const archetype=archetypes.get(raw.archetype as string)
      if(!archetype) throw Error('Unknown house archetype at '+key)
      for(const field of Object.keys(raw))
        if(!houseEditFields.has(field)) throw Error('Unknown house field '+field+' at '+key)
      const record:HouseEdit={kind:'house',archetype:raw.archetype as string}
      if(raw.variant!==undefined){
        if(typeof raw.variant!=='string'||archetype.variants[raw.variant]===undefined)
          throw Error('Unknown house variant at '+key)
        record.variant=raw.variant
      }
      if(raw.front!==undefined){
        const front=raw.front
        if(!front||typeof front!=='object'||Array.isArray(front)) throw Error('Invalid house front at '+key)
        for(const field of Object.keys(front))
          if(field!=='angleRad'&&field!=='edge') throw Error('Unknown house front field '+field+' at '+key)
        const stored:HouseFront={}
        const {angleRad,edge}=front as Record<string,unknown>
        if(angleRad!==undefined){
          if(typeof angleRad!=='number'||!Number.isFinite(angleRad)||Math.abs(angleRad)>2*Math.PI)
            throw Error('Invalid house front angle at '+key)
          stored.angleRad=angleRad
        }
        if(edge!==undefined){
          if(edge!=='auto'&&!(Array.isArray(edge)&&edge.length===4&&
            edge.every(v=>typeof v==='number'&&Number.isFinite(v)))) throw Error('Invalid house front edge at '+key)
          stored.edge=edge as 'auto'|number[]
        }
        record.front=stored
      }
      for(const group of houseGroups){
        const overrides=raw[group]
        if(overrides===undefined) continue
        if(!overrides||typeof overrides!=='object'||Array.isArray(overrides)) throw Error('Invalid house '+group+' at '+key)
        const stored:Record<string,unknown>={}
        for(const [field,fieldValue] of Object.entries(overrides)){
          const issue=houseFieldIssue(group,field,fieldValue)
          if(issue) throw Error('Invalid house edit at '+key+': '+issue)
          stored[field]=fieldValue
        }
        ;(record as unknown as Record<string,unknown>)[group]=stored
      }
      if(raw.entrances!==undefined){
        const entrances=raw.entrances
        const homes=homesFor(archetype,raw.massing as Record<string,unknown>|undefined)
        if(!Array.isArray(entrances)||entrances.length!==homes||entrances.some(v=>v!==-1&&v!==1))
          throw Error('Invalid house entrances at '+key)
        record.entrances=[...entrances]
      }
      result.set(key,record)
    }else throw Error('Invalid building, store, road, prop or house edit.')
  }
  return result
}
export function facade(source:Building,edit:Edit):Building{
  if(edit.kind!=='facade') throw Error('Expected façade')
  const venue=source.venue&&entrance(source.venue,edit)
  // Walk-in sites keep the original envelope used for their room fit check.
  return {...source,venue,tint:edit.tint,finish:edit.finish,balconies:edit.balconies,roofFinish:edit.roofFinish,
    height:venue?source.height:edit.height??source.height,floors:venue?source.floors:edit.storeys??source.floors,
    balconyStorey:edit.balconyStorey,secondFront:venue?undefined:edit.secondFront,frontage:venue?undefined:edit.frontage,
    trimTint:edit.trimTint,ironTint:edit.ironTint}
}

export function canEdge(r:Road){
  const n=Math.hypot(r.u-r.x,r.v-r.z)
  // Pedestrian walks accept short segments so a kink between long runs stays editable.
  if(n<(r.kind===6?2:4)||r.width<3.8) return false
  // Do not lay a surface kerb across the cut of a ramp.
  const s=[along(r.x,r.z),along(r.u,r.v)],t=[across(r.x,r.z),across(r.u,r.v)]
  if(Math.min(...t)>half+r.width||Math.max(...t)<-half-r.width) return true
  return ![1,-1].some(k=>Math.min(...s.map(a=>k*a))<end+r.width&&Math.max(...s.map(a=>k*a))>span-r.width)
}

// Each pavement uses part of the existing road footprint. Keep the outer
// boundary fixed so a draft cannot require records from a new owner cell.
export const pavementWidths=[1,1.2,1.5,1.8,2,2.5,3]
export function fitsPavement(r:{kind:number;width:number},width:number){
  return r.kind>=2&&r.kind<=4&&r.width-2*width>=3.8-1e-8
}
export function carriageway(r:Road,edit:Edit|undefined){
  const pavement=edit&&'pavement' in edit&&edit.pavement
  if(!pavement||!canEdge(r)||!fitsPavement(r,pavement)) return r
  return {...r,width:Math.max(3.8,r.width-2*pavement),pavement}
}

// A raised edge takes space out of the carriageway. Keep the centre-line
// nodes for connectivity, and move traffic to the centre of the usable width.
export function profile(r:Road,edit:Edit){
  // Side 0 (both sides) is expanded into two single-side profiles by kerbLayout.
  if(edit.kind!=='kerb'||edit.side===0||!canEdge(r)) return
  const {x,z,u,v,width}=r,dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  const at=(s:number,t:number):[number,number]=>[x+(dx*s-dz*t)/len,z+(dz*s+dx*t)/len]
  const outer=edit.side*width/2,inner=outer-edit.side*edit.inset
  const gap=Math.min(2,len*.2)
  const section=(s:number)=>[at(s,inner),at(s,outer)] as const
  const cuts=edit.openings?.map(({kind,at})=>{
    const half=openingWidth[kind]/2
    return {start:at-half,end:at+half}
  })??[]
  for(const crossing of r.crossings??[]){
    // Project the whole kerb strip onto the crossing's longitudinal axis.
    // An oblique zebra meets opposite edges at different stations.
    const sin=Math.sin(crossing.dir),cos=Math.cos(crossing.dir)
    const rate=(sin*dx-cos*dz)/len
    if(Math.abs(rate)<.5) continue
    const positions=section(0).map(([a,b])=>((crossing.x-a)*sin-(crossing.z-b)*cos)/rate)
    const half=(crossing.length/2+.15)/Math.abs(rate)
    const start=Math.min(...positions)-half,end=Math.max(...positions)+half
    if(start<len&&end>0) cuts.push({start,end})
  }
  cuts.sort((a,b)=>a.start-b.start)
  const road={...r,edge:edit.side*edit.inset}
  return {road,section,gap,len,cuts,side:edit.side,inset:edit.inset}
}

export class History {
  private before:Overrides[]=[]
  private after:Overrides[]=[]
  constructor(public edits:Overrides,private preview:(next:Overrides)=>void){}
  get canUndo(){return this.before.length>0}
  get canRedo(){return this.after.length>0}
  set(item:Feature|string,edit?:Edit){
    const key=typeof item==='string'?item:identity(item)
    const next=new Map(this.edits)
    if(edit) next.set(key,edit)
    else next.delete(key)
    this.replace(next)
  }
  replace(next:Overrides){
    this.preview(next)
    this.before.push(this.edits)
    this.after=[]
    this.edits=next
  }
  private restore(from:Overrides[],to:Overrides[]){
    const next=from.at(-1)
    if(!next) return
    this.preview(next)
    to.push(this.edits)
    this.edits=from.pop()!
  }
  undo(){this.restore(this.before,this.after)}
  redo(){this.restore(this.after,this.before)}
}
