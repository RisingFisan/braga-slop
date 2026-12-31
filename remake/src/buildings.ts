import {unitRing,units,type Gallery,type Tenant} from './malls.js'
import {containsPoint} from '../sites/mallGeometry.mjs'
import {decorate,storeys,tiles,type Architecture} from './architecture.js'
import {bakeRoof} from './roof.js'
import {Finish} from '../sites/finishes.mjs'
import {Color, ShapeUtils, Vector2} from 'three'
import {ceiling,type Block,type Venue} from './cafe.js'
import {furnish} from './cafeMesh.js'
import {computeNormals,grade,type HeightGrid} from './terrain.js'
import {landmarkKey,siteKey,world} from './world.js'
import {models} from './models.js'
import {cathedral} from '../sites/cathedral.mjs'
import {arcada} from '../sites/arcada.mjs'
import {municipal} from '../sites/municipal.mjs'
import {station} from '../sites/station.mjs'
import {misericordia} from '../sites/misericordia.mjs'
import {hortasHouse} from './hortasHouse.js'
import {mercyHouse} from './mercyHouse.js'
import {pacoFront} from './pacoFront.js'
import {gardenFront} from './gardenFront.js'
import {seAnnex,seTower} from '../sites/seChapel.mjs'
import {castelo} from '../sites/castelo.mjs'
import {keep} from '../sites/keep.mjs'
import {biscainhos} from '../sites/biscainhos.mjs'
import {santiago} from '../sites/santiago.mjs'
import {crivos} from '../sites/crivos.mjs'
import {coimbras,soutoChurch} from '../sites/coimbras.mjs'
import {idolo} from '../sites/idolo.mjs'
import {termas} from '../sites/termas.mjs'
import {brasileira} from '../sites/brasileira.mjs'
import {rolao} from '../sites/rolao.mjs'
import {carmo} from '../sites/carmo.mjs'
import {terceiros} from '../sites/terceiros.mjs'
import {nogueira} from '../sites/nogueira.mjs'
import {vicente} from '../sites/vicente.mjs'
import {caranda} from '../sites/caranda.mjs'
import {domus} from '../sites/domus.mjs'
import {blcs} from '../sites/blcs.mjs'
import {diogo} from '../sites/diogo.mjs'
import {seminary} from '../sites/seminary.mjs'
import {traje} from '../sites/traje.mjs'
import {convertidas} from '../sites/convertidas.mjs'
import {guadalupe} from '../sites/guadalupe.mjs'
import {imaculada} from '../sites/imaculada.mjs'
import {bom} from '../sites/bom.mjs'
import {sameiro} from '../sites/sameiro.mjs'
import {sete} from '../sites/sete.mjs'
import {rodovia} from '../sites/rodovia.mjs'
import {ponte} from '../sites/ponte.mjs'
import {market} from '../sites/market.mjs'
import {gnration} from '../sites/gnration.mjs'
import {salvador} from '../sites/salvador.mjs'
import {memorial} from '../sites/memorial.mjs'
import {amarante,convent} from '../sites/amarante.mjs'
import {raio} from '../sites/raio.mjs'
import {theatro} from '../sites/theatro.mjs'

export interface Building extends Architecture {store?:string;base:number; low:number; row:number; rings:number[][]; height:number; floors:number; roof:boolean;venue?:Venue;id:number;tint?:number
  hiddenEdges?:number[];seed?:number;exterior?:{shape?:string;roof?:number;colour?:number;material?:string}
  // Set only on the derived source of a kit-house packet (the resolved record
  // JSON). Preview cache comparisons use it so a house packet is never mistaken
  // for the generic or facade packet of the same building.
  house?:string}
export interface Packet {mall?:Gallery;tenant?:Tenant|null;source:Building;original?:Building;row:number; rings:number[][]; positions:Float32Array; normals?:Float32Array; colors:Float32Array; indices?:Uint32Array; walk?:Block[]
  masonry?:Uint8Array;ceramic?:Float32Array;outdoors?:boolean;emission?:Float32Array;windowLights?:Float32Array;fixtures?:{x:number;y:number;z:number;indoor?:boolean;mall?:boolean;tint?:number;hero?:boolean}[]
  turns?:{start:number;n:number;turns:number;v:number}[]
  tiles?:{start:number;pattern:number}[]}
export const plaster = [0xffe6bd,0xecd3ae,0xe9aa88,0xe0b75e,0x99babe,0xfff4da,0xc0c9b3,0xecc5ad]
type Point = [number,number,number]
const exteriors=new Map<number,(source:Building,grid?:HeightGrid)=>ReturnType<typeof cathedral>&Pick<Packet,'masonry'|'normals'|'turns'|'tiles'|'mall'|'emission'>>()
for(const [site,build] of models){
  const key=siteKey(site)
  if(key!==undefined) exteriors.set(key,(source,grid)=>build(site,source,(x,z)=>grid?grade(grid,x,z):source.base))
}
for(const [site,build] of [[world.cathedral,cathedral],[world.municipal,municipal],[world.arcada,arcada],[world.castelo,castelo],[world.keep,keep],
  [world.convent,convent],[world.market,market],
  ...world.station.exteriors.map(s=>[s,station] as const)] as const){
  exteriors.set(site.building,(source,grid)=>build(site,grid?grade(grid,site.x,site.z):source.base))
}
for(const site of [world.populo,world.santaCruz,world.saoMarcos,world.congregados]){
  exteriors.set(site.building,(source,grid)=>amarante(site,grid?grade(grid,site.x,site.z):source.base))
}
for(const [site,build] of [[world.raio,raio],[world.gnration,gnration],[world.salvador,salvador],[world.memorial,memorial],
  [world.biscainhos,biscainhos],[world.santiago,santiago],[world.crivos,crivos],[world.coimbras,coimbras],[world.soutoChurch,soutoChurch],[world.idolo,idolo],[world.termas,termas],
  [world.rolao,rolao],[world.carmo,carmo],[world.terceiros,terceiros],[world.nogueira,nogueira],[world.vicente,vicente],[world.caranda,caranda],
  [world.domus,domus],[world.blcs,blcs],[world.diogo,diogo],[world.traje,traje],[world.convertidas,convertidas],
  [world.guadalupe,guadalupe],[world.imaculada,imaculada],[world.bom,bom],[world.sameiro,sameiro],[world.ponte,ponte]] as const){
  exteriors.set(site.building,(source,grid)=>build(site,source,(x,z)=>grid?grade(grid,x,z):source.base))
}
for(const site of world.sete)
  exteriors.set(site.building,(source,grid)=>sete(site,source,(x,z)=>grid?grade(grid,x,z):source.base))
for(const site of world.rodovia) if(site.building!==undefined)
  exteriors.set(site.building,(source,grid)=>rodovia(site,source,(x,z)=>grid?grade(grid,x,z):source.base))
exteriors.set(world.brasileira.building,(source,grid)=>brasileira(world.brasileira,source,(x,z)=>grid?grade(grid,x,z):source.base))
exteriors.set(world.seminary.building,(source,grid)=>seminary(world.seminary,source,(x,z)=>grid?grade(grid,x,z):source.base))
exteriors.set(world.misericordia.building,misericordia)
exteriors.set(world.seAnnex.building,seAnnex)
exteriors.set(world.seTower.building,seTower)
for(const id of [world.theatro.building,-world.theatro.wingSeed]){
  exteriors.set(id,(source,grid)=>theatro(world.theatro,source,(x,z)=>grid?grade(grid,x,z):source.base,id<0))
}

// Legacy facade helpers pass the fixed kit colours. The wall and roof
// builders supply an explicit finish, independent of user-editable tints.
const details=new Map<number,number>([
  [0x354956,Finish.glass],[0x354e60,Finish.glass],[0x596c73,Finish.glass],
  [0x532e2b,Finish.timber],[0x57453b,Finish.timber],[0x24574c,Finish.timber],
  [0x143c36,Finish.timber],[0x5d483f,Finish.board],
  [0x978c7a,Finish.ashlar],[0xbcb4a5,Finish.carved],[0x897f74,Finish.carved],
  [0xffefd7,Finish.carved],[0xffefcf,Finish.plaster]
])

function mallFixtures(mall:NonNullable<Packet['mall']>){
  const perimeter=mall.ring
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(let i=0;i<perimeter.length;i+=2){
    const x=perimeter[i]!,z=perimeter[i+1]!
    if(x<minX) minX=x
    if(x>maxX) maxX=x
    if(z<minZ) minZ=z
    if(z>maxZ) maxZ=z
  }
  const out:NonNullable<Packet['fixtures']>=[]
  for(let l=0;l<mall.floors.length;l++){
    const holes=mall.holes[l]??[]
    const storeRings:number[][]=[]
    for(const u of units.values()){
      if(u.mall===mall.id&&u.level===l&&!u.kiosk) storeRings.push(unitRing(u))
    }
    for(let gx=minX+5;gx<=maxX-5;gx+=14) for(let gz=minZ+5;gz<=maxZ-5;gz+=14){
      if(!containsPoint(perimeter,gx,gz)) continue
      if(holes.some(h=>containsPoint(h,gx,gz))) continue
      const inStore=storeRings.some(r=>containsPoint(r,gx,gz))
      out.push({x:gx,y:mall.base+mall.rise*l+4.9,z:gz,indoor:true,mall:true,tint:0xfff0d4,...(!inStore?{hero:true}:{})})
    }
  }
  for(const door of mall.doors){
    out.push({x:door.u,y:mall.base+3.8,z:door.v,indoor:true,mall:true,tint:0xfff0d4,hero:true})
  }
  return out
}

export function bake(source:Building,grid?:HeightGrid):Packet {
  const {base,low,row,rings,height:h,floors,venue}=source
  const exterior=exteriors.get(landmarkKey(source)??0)
  if(exterior){
    const mesh=exterior(source,grid)
    const positions=new Float32Array(mesh.positions),indices=new Uint32Array(mesh.indices)
    return {source,row,rings,positions,indices,mall:mesh.mall,emission:mesh.emission,masonry:mesh.masonry,colors:new Float32Array(mesh.colors),
      normals:mesh.normals??computeNormals(positions,indices),turns:mesh.turns,tiles:mesh.tiles,walk:mesh.blocks,
      fixtures:mesh.mall?mallFixtures(mesh.mall):undefined}
  }
  const foundation=low-base-.1
  const positions:number[]=[], colors:number[]=[], indices:number[]=[], finishes:number[]=[]
  const cladding:NonNullable<Packet['tiles']>=[]
  const color=new Color()
  function face(tint:number,a:Point,b:Point,c:Point,d?:Point,finish=details.get(tint)??Finish.plain) {
    color.setHex(tint)
    const n=positions.length/3
    positions.push(...a,...b,...c)
    indices.push(n,n+1,n+2)
    if(d){
      positions.push(...d)
      indices.push(n,n+2,n+3)
    }
    for(let i=0;i<(d?4:3);i++){
      colors.push(color.r,color.g,color.b)
      finishes.push(finish)
    }
  }
  const loops = rings.map(raw=>{
    const points:Vector2[]=[]
    for(let i=0;i<raw.length;i+=2) points.push(new Vector2(raw[i]!,raw[i+1]!))
    return points
  })
  const tint=source.tint??(source.exterior?.colour||plaster[(row*13)%plaster.length]!)
  bakeRoof(source,loops,(tone,a,b,c,d)=>{
    const flat=a[1]===b[1]&&a[1]===c[1]&&(!d||d[1]===a[1])
    const material=tone===tint||tone===0xc4b9a2||flat?Finish.plaster:Finish.roof
    face(tone,a,b,c,d,material)
  },tint)
  for(const [index,loop] of loops.entries()) {
    const sign=ShapeUtils.isClockWise(loop)===(index===0)?1:-1
    for(const [i,p] of loop.entries()) {
      const q=loop[(i+1)%loop.length]!, len=p.distanceTo(q)
      if(len<.01) continue
      const dx=(q.x-p.x)/len,dz=(q.y-p.y)/len
      const at=(s:number,y:number,out:number):Point=>[p.x+dx*s-sign*dz*out,y,p.y+dz*s+sign*dx*out]
      function panel(left:number,right:number,bottom:number,up:number,out:number,tint:number,finish?:number) {
        const a=at(left,bottom,out),b=at(right,bottom,out),c=at(right,up,out),d=at(left,up,out)
        if(sign>0) face(tint,a,b,c,d,finish)
        else face(tint,b,a,d,c,finish)
      }
      // A building's low point can be well downhill of the entrance.
      // Set a level sill above the paving across the width of the reveal.
      function threshold(s:number,headLimit:number){
        const ground=grid
        if(!ground) return foundation
        let highest=-Infinity
        for(let i=-7;i<=7;i++){
          const [x,,z]=at(s+i*.097,0,.08)
          highest=Math.max(highest,grade(ground,x,z))
        }
        const bottom=highest-base+.085
        // Omit a decorative opening if it cannot fit below the next floor.
        if(headLimit-bottom<1.6) return undefined
        panel(s-.68,s+.68,foundation,bottom,.09,0xbcb4a5)
        return bottom
      }
      const shop=index===0&&venue?.edge===i
      const matches=(a?:number[])=>index===0&&a&&a[0]===p.x&&a[1]===p.y&&a[2]===q.x&&a[3]===q.y
      const split=matches(source.secondFront?.front)?source.secondFront:undefined
      const front=matches(source.frontage?.front)?source.frontage:undefined
      const cut=split?len*split.fraction:len
      const hidden=index===0&&!shop&&!split&&!front&&source.hiddenEdges?.includes(i)
      function wall(l:number,r:number,bottom:number,color:number,finish:Architecture['finish']){
        const pattern=front?.tiles??(finish==='Green azulejo'||finish==='Blue azulejo'?'Glazed':undefined)
        if(pattern&&!hidden&&index===0) cladding.push({start:positions.length/3,pattern:tiles.indexOf(pattern)+1})
        panel(l,r,bottom,h,0,color,Finish.plaster)
      }
      if(shop){
        const {halfWidth}=venue
        const top=venue.y-base+ceiling
        wall(0,len,top,tint,source.finish)
        for(const [a,b] of [[0,len/2-halfWidth],[len/2+halfWidth,len]] as const){
          panel(a,b,foundation,top,0,tint,Finish.plaster)
          panel(a,b,foundation,.45,.015,0x978c7a)
        }
      }else{
        wall(0,cut,foundation,tint,source.finish)
        if(split) wall(cut,len,foundation,split.tint,split.finish)
      }
      if(h<2.5||hidden) continue
      if(!shop) panel(0,len,foundation,.45,.015,0x978c7a)
      const n=Math.floor(len/2.5), levels=storeys(h,floors)
      if(source.finish&&index===0){
        const outFace=sign>0?face:(t:number,a:Point,b:Point,c:Point,d:Point)=>face(t,a,d,c,b)
        if(source.id===world.paco.building&&pacoFront(world.paco.court,p,q,h,base,grid,at,outFace)) continue
        if(source.id===world.paco.building&&gardenFront(world.paco.garden,p,q,h,base,grid,at,outFace)) continue
        const site=source.id===world.hortasHouse.building?world.hortasHouse:source.id===world.mercyHouse.building?world.mercyHouse:undefined
        if(site&&h>=9&&p.x===site.front[0]&&p.y===site.front[1]&&q.x===site.front[2]&&q.y===site.front[3]){
          const build=site===world.hortasHouse?hortasHouse:mercyHouse
          build(len,h,threshold,at,outFace)
          continue
        }
        decorate(source.finish,cut,h,levels,threshold,shop?venue.y-base+ceiling:undefined,at,outFace,
          source.balconies,tint,source.balconyStorey,source.ironTint,source.trimTint,front)
        if(split) decorate(split.finish,len-cut,h,storeys(h,split.storeys),(s,limit)=>threshold(cut+s,limit),
          undefined,(s,y,d)=>at(cut+s,y,d),outFace,split.balconies,split.tint,source.balconyStorey,source.ironTint,source.trimTint)
        continue
      }
      panel(0,len,h-.23,h,.035,0xffefcf)
      for(let j=0;j<n;j++) for(let f=shop?1:0;f<levels;f++){
        const s=(j+.5)*len/n, y=f*h/levels, door=f===0&&j===0
        const base=door?threshold(s,h/levels-.35):y+.76
        if(base===undefined) continue
        const lintel=door?Math.min(base+2.32,h/levels-.35):y+Math.min(2.4,h/levels-.35)
        panel(s-.64,s+.64,base,lintel+.12,.045,0xffefd7)
        panel(s-.51,s+.51,base,lintel,.065,door?0x57453b:0x354956)
        if(!door) {
          panel(s-.025,s+.025,base,lintel,.08,0xe6d5bd)
          panel(s-.69,s+.69,base-.09,base+.04,.09,0xbcb4a5)
        }
      }
    }
  }
  for(let i=1;i<positions.length;i+=3) positions[i]=positions[i]!+base
  const room=venue?furnish(venue,rings,face,positions,colors):undefined
  const pos=new Float32Array(positions),idx=new Uint32Array(indices)
  return {source,row,rings,positions:pos,masonry:new Uint8Array(finishes),normals:computeNormals(pos,idx),colors:new Float32Array(colors),indices:idx,
    ...cladding.length?{tiles:cladding}:{},...room}
}
