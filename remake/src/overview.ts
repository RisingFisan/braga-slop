import {exploration,parkForArrival} from './exploration.js'
import {distance,pickup,walk} from './world/itineraries.js'
import type {Guide} from './delivery.js'
import {world} from './world.js'
import {access,type Venue} from './cafe.js'
import {settings,ui} from './menu.js'
import type {Point} from './lanes.js'
import {inside,west,east,north,south} from './district.js'
import {cityRoutes,type RouteIndex} from './world/routes.js'
import {directions,northMarker,sights} from './navigation.js'
import {spatialLayer,segmentBounds} from './mapIndex.js'
import {drawStreetLabels} from './mapLabels.js'
import {footprintLayer,landcoverLayer,type Landcover} from './mapFootprints.js'
import {roadTier,CASING_EXTRA,CASING_COLOR,drawDistrictLabels,drawScaleBar} from './mapCartography.js'
import {effectiveCategory,categoryColor,categoryLabel} from './mapCategories.js'
import type {Walls} from './walk.js'


type Place={id?:string;name:string;point:Point;venue?:string;category?:string;facing?:number;arrivalPitch?:number}
const fold=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export function placeFilter(category:string,query:string){
  const term=fold(query.trim())
  return (place:Place)=>(category==='all'||category===place.category||category===effectiveCategory(place))&&fold(place.name).includes(term)
}

// Keep the numbers stable across both maps, even when some labels are hidden.
export function nearbyPins(places:Place[],player:Point,scale:number,radius:number,car?:Point,pin?:Point,
  frame?:{angle:number;width:number;height:number}){
  const reserved=[player]
  if(car) reserved.push(car)
  if(pin) reserved.push(pin)
  const indices:number[]=[]
  places.forEach(({point},i)=>{
    if(distance(player,point)*scale>radius||reserved.some(p=>distance(point,p)*scale<36)) return
    if(frame){
      const dx=(point.x-player.x)*scale,dz=(point.z-player.z)*scale
      const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
      if(Math.abs(dx*c+dz*s)>frame.width/2-17||Math.abs(dz*c-dx*s)>frame.height/2-17) return
    }
    indices.push(i)
    reserved.push(point)
  })
  return indices
}
export function overview(roads:number[][],venues:()=>Venue[],footprints:number[],travelReason:()=>string,streetNames:string[]=[],walls?:()=>Walls,landcover?:Landcover,
  routing?:RouteIndex,approaches:()=>Readonly<Record<string,Point[]|undefined>>=()=>({}),isDriving=()=>false){
  let streets:ReturnType<typeof cityRoutes>|undefined
  const visibleRoads=spatialLayer(roads,segmentBounds)
  const cycles=landcover?.cycleTracks??[]
  const visibleTracks=spatialLayer(Array.from({length:cycles.length/5},(_,i)=>cycles.slice(i*5,i*5+5)),segmentBounds)
  const drawFootprints=footprintLayer(footprints)
  const drawLandcover=landcover&&landcoverLayer(landcover)
  const drawLandmarks=landcover&&footprintLayer(landcover.landmarks)
  const mini=ui('#mini') as HTMLCanvasElement,map=ui('#chart canvas') as HTMLCanvasElement
  const compass=ui('#north')
  const gps=ui('#gps'),parked=ui('#chart strong'),list=ui('#places')
  const search=list.querySelector('input')!
  const category=ui('#placeCategory') as HTMLSelectElement,results=ui('#placeResults')
  const centre:Place[]=[
    ...world.centre.stops.map(({at,name,id})=>({id,name,point:walk[at]!,
      category:/^(Praça|Avenida|Rua) /.test(name)?'street':'landmark'})),
    {name:world.centre.pickup.name,point:pickup,category:'street'},
    ...venues().map(v=>({name:v.name,point:access(v).threshold,venue:v.id,category:'venue'}))
  ]
  // Keep the existing numbers for the centre, venues and station.
  const places:Place[]=[...centre,...world.destinations,...sights]
  let matches=places
  const player={x:world.spawn.x,z:world.spawn.z}
  let car:Point|undefined,yaw=0,guide:Guide|undefined,selected=places[0]!,target:Place|undefined
  let scale=1,left=0,top=0,lastRoute=-Infinity
  const X=(x:number)=>(x-left)*scale,Z=(z:number)=>(z-top)*scale
  let dirty=true
  function showCar(next?:Point){car=next;dirty=true;lastRoute=-Infinity}
  function refresh(){
    for(const place of places) if(place.venue){
      const site=venues().find(v=>v.id===place.venue)!
      place.point=access(site).threshold
    }
  }
  function route(place:Place){
    const routes=approaches(),live=place.venue?routes[place.venue]:undefined
    if(place.venue&&Object.hasOwn(routes,place.venue)&&!live) return []
    const end=live?.[1]??place.point,car=isDriving()
    const curated=car?undefined:directions(player,end,walls?.())
    if(!curated&&routing) streets??=cityRoutes(roads,routing)
    const path=curated??streets?.(player,end,car,walls?.(),!!window.lower)
    if(path&&live&&!car) path.push(live[2]!)
    return path
  }
  let view:{x:number;z:number;scale:number}|undefined
  let drag:{id:number;x:number;y:number;origin:Point;moved:boolean}|undefined
  let pins:{x:number;y:number;place:Place}[]=[]
  const controls:{x:number;y:number}[]=[]
  function reserveControls(){
    controls.length=0
    const rect=map.getBoundingClientRect(),sx=map.width/rect.width,sy=map.height/rect.height
    // Cover each actual button with the same exclusion points as map pins.
    // A point protects 22 pixels on each side, so leave a small outer margin.
    for(const button of ui('#mapZoom').querySelectorAll('button')){
      const box=button.getBoundingClientRect()
      const cols=Math.ceil(box.width*sx/32),rows=Math.ceil(box.height*sy/32)
      for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) controls.push({
        x:(box.left-rect.left+box.width*(i+.5)/cols)*sx,
        y:(box.top-rect.top+box.height*(j+.5)/rows)*sy
      })
    }
  }
  // The imported base layer is fixed for the session. Bound its resolution
  // independently of the monitor and keep close-up views in vector form.
  const atlasLeft=west-world.cellSize,atlasTop=north-world.cellSize
  const atlasScale=Math.min(1.5,4096/Math.max(east+world.cellSize-atlasLeft,south+world.cellSize-atlasTop))
  let atlasCanvas:HTMLCanvasElement|undefined
  function baseMap(){
    if(atlasCanvas) return atlasCanvas
    const atlas=document.createElement('canvas')
    atlas.width=(east+world.cellSize-atlasLeft)*atlasScale
    atlas.height=(south+world.cellSize-atlasTop)*atlasScale
    const ctx=atlas.getContext('2d')!
    ctx.lineCap=ctx.lineJoin='round'
    drawStreets(ctx,atlasLeft,atlasTop,atlasScale)
    atlasCanvas=atlas
    return atlas
  }
  // A square containing the viewport diagonal fits every heading. Leave
  // room to move before rebuilding the local layer at minimap resolution.
  const local=document.createElement('canvas'),miniScale=3.6
  const radius=Math.ceil(Math.hypot(mini.width,mini.height)/2)
  const margin=128
  local.width=local.height=2*(radius+margin)
  let centreX=Infinity,centreZ=Infinity
  function localStreets(c:CanvasRenderingContext2D){
    const dx=player.x*miniScale,dz=player.z*miniScale
    if(Math.max(Math.abs(dx-centreX),Math.abs(dz-centreZ))>=margin){
      centreX=Math.round(dx)
      centreZ=Math.round(dz)
      const ctx=local.getContext('2d')!
      ctx.clearRect(0,0,local.width,local.height)
      ctx.lineCap=ctx.lineJoin='round'
      drawStreets(ctx,(centreX-local.width/2)/miniScale,(centreZ-local.height/2)/miniScale,miniScale)
    }
    c.drawImage(local,centreX-dx+(mini.width-local.width)/2,centreZ-dz+(mini.height-local.height)/2)
  }
  function drawStreets(c:CanvasRenderingContext2D,minX:number,minZ:number,scale:number){
    const X=(x:number)=>(x-minX)*scale,Z=(z:number)=>(z-minZ)*scale
    const right=minX+c.canvas.width/scale,bottom=minZ+c.canvas.height/scale
    drawLandcover?.(c,minX,minZ,scale)
    drawFootprints(c,minX,minZ,scale)
    // Two passes keep casing from covering a neighbouring fill at junctions:
    // every dark outline first, then every street fill on top.
    const visible=visibleRoads(minX,minZ,right,bottom)
    c.lineCap='round'
    c.lineJoin='round'
    c.strokeStyle=CASING_COLOR
    for(const s of visible){
      const size=s[4]!,extra=CASING_EXTRA[roadTier(size)]
      c.lineWidth=Math.max(2,(size+extra*2)*scale)
      c.beginPath()
      c.moveTo(X(s[0]!),Z(s[1]!))
      c.lineTo(X(s[2]!),Z(s[3]!))
      c.stroke()
    }
    for(const s of visible){
      const size=s[4]!
      c.strokeStyle=size>5?'#818388':'#626468'
      c.lineWidth=Math.max(2,size*scale)
      c.beginPath()
      c.moveTo(X(s[0]!),Z(s[1]!))
      c.lineTo(X(s[2]!),Z(s[3]!))
      c.stroke()
    }
    // The full map and minimap use the same directed links as the scene.
    c.strokeStyle='#c37d71'
    for(const track of visibleTracks(minX,minZ,right,bottom)){
      c.lineWidth=Math.max(1,track[4]!*scale)
      c.beginPath()
      c.moveTo(X(track[0]!),Z(track[1]!))
      c.lineTo(X(track[2]!),Z(track[3]!))
      c.stroke()
    }
    // Broad street strokes must leave narrow gateway and gallery piers visible.
    drawLandmarks?.(c,minX,minZ,scale)
  }
  type IndoorPlan=(c:CanvasRenderingContext2D,X:(x:number)=>number,Z:(z:number)=>number)=>void
  let indoor:IndoorPlan|undefined
  function paint(full:boolean,line:Point[],pin?:Point,fitAll=false){
    const canvas=full?map:mini
    if(full){
      const w=Math.round(map.clientWidth*1.5),h=Math.round(map.clientHeight*1.5)
      if(map.width!==w||map.height!==h||!controls.length){
        map.width=w
        map.height=h
        reserveControls()
      }
    }
    const {width:w,height:h}=canvas,c=canvas.getContext('2d')!
    scale=miniScale
    left=player.x-w/2/scale
    top=player.z-h/2/scale
    if(full){
      const bounds=!fitAll&&!trips.trace.length&&category.value==='all'&&!search.value.trim()?centre:matches
      const points=[...(bounds.length?bounds:centre).map(p=>p.point),player,...line,...trips.trace,...(matches.includes(selected)?[selected.point]:[]),
        ...(target?[target.point]:[]),...(car?[car]:[])]
      const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
      const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
      view??={x:(l+r)/2,z:(t+b)/2,scale:Math.min(8,(w-70)/(r-l),(h-70)/(b-t))}
      view.x=Math.max(west,Math.min(east,view.x))
      view.z=Math.max(north,Math.min(south,view.z))
      scale=view.scale
      left=view.x-w/(2*scale)
      top=view.z-h/(2*scale)
      if(car){
        // Keep the entire 25px parking badge inside the map at 1.5× resolution.
        const x=X(car.x),y=Z(car.z),inset=20
        parked.hidden=x<inset||y<inset||x>w-inset||y>h-inset
        parked.style.left=x/w*100+'%'
        parked.style.top=y/h*100+'%'
      }else parked.hidden=true
    }
    c.fillStyle='#303236'
    c.fillRect(0,0,w,h)
    c.lineCap=c.lineJoin='round'
    const angle=!full&&settings.rotate?yaw:0
    c.save()
    c.translate(w/2,h/2)
    c.rotate(-angle)
    c.translate(-w/2,-h/2)
    if(!full) localStreets(c)
    else if(scale<=atlasScale){
      const atlas=baseMap()
      c.drawImage(atlas,X(atlasLeft),Z(atlasTop),atlas.width*scale/atlasScale,atlas.height*scale/atlasScale)
    }else{
      drawStreets(c,left,top,scale)
    }
    if(!full||scale>=2) indoor?.(c,X,Z)
    if(full) drawDistrictLabels(c,left,top,scale)
    if(full&&trips.trace.length){
      c.save()
      c.beginPath()
      for(const p of trips.trace) c.lineTo(X(p.x),Z(p.z))
      c.strokeStyle='#ffdcab'
      c.lineWidth=4
      c.setLineDash([8,8])
      c.stroke()
      c.restore()
    }
    c.beginPath()
    c.moveTo(X(player.x),Z(player.z))
    for(const p of line) c.lineTo(X(p.x),Z(p.z))
    c.lineWidth=full?6:9
    c.strokeStyle='#f7b05b'
    c.stroke()
    function dot(p:Point,color:string,r:number,text=''){
      c.fillStyle=color
      c.beginPath()
      c.arc(X(p.x),Z(p.z),r,0,Math.PI*2)
      c.fill()
      c.fillStyle='#292b2e'
      c.font=text.length>2?'bold 14px system-ui':'bold 19px system-ui'
      c.textAlign='center'
      c.textBaseline='middle'
      c.save()
      c.translate(X(p.x),Z(p.z))
      c.rotate(angle)
      c.fillText(text,0,0)
      c.restore()
    }
    if(full){
      // Clear hit targets on every zoom. Hide place numbers once a badge
      // would cover more than 40 m. The route and manual waypoints remain.
      pins=[]
      const reserved=[player,...(car&&!parked.hidden?[car]:[])].map(p=>({x:X(p.x),y:Z(p.z)}))
      reserved.push(...controls)
      if(scale*40>=32){
        const free=(x:number,y:number)=>x>18&&y>18&&x<w-18&&y<h-18&&
          reserved.every(q=>(q.x-x)**2+(q.y-y)**2>37**2)
        // Give the selection priority. Only it can use a short leader if
        // its true position is covered by the player or a map control.
        const visible=matches.includes(selected)?[selected,...matches.filter(p=>p!==selected)]:matches
        for(const place of visible){
          const x=X(place.point.x),y=Z(place.point.z)
          if(x<0||y<0||x>w||y>h) continue
          let px=x,py=y
          if(!free(x,y)){
            if(place!==selected) continue
            for(let n=0;n<8;n++){
              px=x+Math.sin(n*Math.PI/4)*40
              py=y-Math.cos(n*Math.PI/4)*40
              if(free(px,py)) break
            }
            if(!free(px,py)) continue
            c.beginPath()
            c.moveTo(x,y)
            c.lineTo(px,py)
            c.strokeStyle='#f7b05b'
            c.lineWidth=2
            c.stroke()
          }
          reserved.push({x:px,y:py})
          pins.push({x:px,y:py,place})
        }
      }
      for(const {x,y,place} of pins)
        dot({x:left+x/scale,z:top+y/scale},place===selected?'#f7b05b':categoryColor(effectiveCategory(place)),16,String(places.indexOf(place)+1))
      if(!places.includes(selected)){
        dot(selected.point,'#f7b05b',12)
        reserved.push({x:X(selected.point.x),y:Z(selected.point.z)})
      }
      if(scale>=2) drawStreetLabels(c,visibleRoads(left,top,left+w/scale,top+h/scale),streetNames,left,top,scale,reserved)
    }else{
      for(const i of nearbyPins(places,player,scale,radius,car,pin,{angle,width:w,height:h}))
        dot(places[i]!.point,categoryColor(effectiveCategory(places[i]!)),16,String(i+1))
      if(car) dot(car,'#fff',14,'P')
    }
    if(pin) dot(pin,'#b6a8dd',9)
    c.save()
    c.translate(X(player.x),Z(player.z))
    c.rotate(yaw)
    c.beginPath()
    c.moveTo(0,-17);c.lineTo(13,14);c.lineTo(0,9);c.lineTo(-13,14);c.closePath()
    c.lineWidth=3;c.strokeStyle='#292b2e';c.stroke();c.fillStyle='white';c.fill()
    c.restore()
    c.restore()
    if(full) drawScaleBar(c,scale)
    if(!full){
      const n=northMarker(angle,w,h)
      compass.style.left=n.x/w*100+'%'
      compass.style.top=n.y/h*100+'%'
    }
  }
  const buttons=places.map((p,i)=>{
    const button=document.createElement('button')
    button.textContent=(i+1)+'　'+p.name
    button.title=categoryLabel(effectiveCategory(p))
    button.onclick=()=>selectPlace(p)
    results.append(button)
    return button
  })
  const trips=exploration(places,buttons,stops=>{
    search.value=''
    category.value='all'
    matches=stops
    results.scrollTop=0
    selectPlace(stops[0]!)
  })
  // Panning and zooming only change the viewport. Keep the route and
  // sidebar intact and coalesce high-frequency pointer events.
  let preview:Point[]=[],pending=0
  function schedulePaint(){
    if(!pending) pending=requestAnimationFrame(()=>{
      pending=0
      if(map.clientWidth) paint(true,preview,guide?.pin)
    })
  }
  function drawMap(fitAll=false){
    cancelAnimationFrame(pending)
    pending=0
    refresh()
    buttons.forEach((b,i)=>{
      b.hidden=!matches.includes(places[i]!)
      b.setAttribute('aria-pressed',String(!b.hidden&&places[i]===selected))
    })
    const empty=!matches.length&&places.includes(selected)
    const stop=trips.position(selected)
    ui('#placeCount').textContent=stop?'Stop '+stop+' of '+matches.length+' · Start at any stop':matches.length===0?'No matching places':matches.length===1?'1 place':matches.length+' places'
    const line=empty?[]:route(selected)
    const reason=!inside(selected.point.x,selected.point.z,2)?'Outside playable area':travelReason()
    const travel=ui('#travel') as HTMLButtonElement
    travel.disabled=!!reason||line?.length===0
    travel.title=reason
    ui('#mapActions span').textContent=empty?'Change the filters or choose a point on the map':selected.name+(line?.length===0?' · Entrance blocked':
      isDriving()?(line?' · Drive, then walk':' · Direct bearing'):
      reason?' · '+reason:!line?' · Direct bearing':'')
    ui('#clearPin').hidden=!target
    const pin=ui('#setPin') as HTMLButtonElement
    pin.textContent=stop?'Start route':'Set waypoint'
    pin.disabled=line?.length===0||!inside(selected.point.x,selected.point.z,2)
    preview=guide?.map??line??[]
    paint(true,preview,guide?.pin,fitAll)
  }
  function selectPlace(place:Place){
    selected=place
    // Fit the whole route on selection, including bends past the last stop.
    view=undefined
    drawMap()
  }
  function openMap(){
    view=undefined
    drag=undefined
    search.value=''
    category.value='all'
    matches=guide?trips.reset():trips.reopen()
    results.scrollTop=0
    const active=places.find(place=>guide?.venue?place.venue===guide.venue:place.name===guide?.name)
    selected=active??target??places[0]!
    drawMap()
    buttons[places.indexOf(selected)]?.scrollIntoView({block:'nearest'})
  }
  search.oninput=category.onchange=()=>{
    matches=trips.reset().filter(placeFilter(category.value,search.value))
    results.scrollTop=0
    selectPlace(matches[0]??places[0]!)
  }
  // Convert CSS pixels to backing pixels before applying the map transform.
  function offset(e:MouseEvent){
    const rect=map.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*map.width/rect.width-map.width/2,
      z:(e.clientY-rect.top)*map.height/rect.height-map.height/2}
  }
  function zoom(factor:number,anchor:Point={x:0,z:0}){
    if(!view||drag) return
    const minimum=Math.min(map.width/(east-west),map.height/(south-north))
    const next=Math.max(minimum,Math.min(32,view.scale*factor))
    if(next===view.scale) return
    const shift=1/view.scale-1/next
    view={x:view.x+anchor.x*shift,z:view.z+anchor.z*shift,scale:next}
    schedulePaint()
  }
  map.onwheel=e=>{
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1)
    zoom(Math.exp(-Math.max(-300,Math.min(300,delta))*.002),offset(e))
  }
  ui('#zoomIn').onclick=()=>zoom(1.5)
  ui('#zoomOut').onclick=()=>zoom(1/1.5)
  ui('#resetMap').onclick=()=>{view=undefined;drawMap()}
  ui('#fitPlaces').onclick=()=>{
    search.value=''
    category.value='all'
    matches=trips.reset()
    view=undefined
    drawMap(true)
    buttons[places.indexOf(selected)]?.scrollIntoView({block:'nearest'})
  }
  map.onpointerdown=e=>{
    if(!view||drag||e.button!==0) return
    map.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:view,moved:false}
  }
  map.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||!view) return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<4) return
    drag.moved=true
    view={x:drag.origin.x-dx*map.width/map.clientWidth/view.scale,
      z:drag.origin.z-dy*map.height/map.clientHeight/view.scale,scale:view.scale}
    schedulePaint()
  }
  map.onlostpointercapture=e=>{if(drag?.id===e.pointerId) drag=undefined}
  map.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId||!view) return
    const {moved,x,y}=drag
    drag=undefined
    if(moved||Math.hypot(e.clientX-x,e.clientY-y)>4) return
    const delta=offset(e)
    const point={x:view.x+delta.x/view.scale,z:view.z+delta.z/view.scale}
    selected=pins.find(p=>Math.hypot(p.x-X(point.x),p.y-Z(point.z))<19)?.place??{name:'Waypoint',point}
    drawMap()
    buttons[places.indexOf(selected)]?.scrollIntoView({block:'nearest'})
  }
  ui('#clearPin').onclick=()=>{target=undefined;trips.clear();dirty=true;drawMap()}
  function setPin(){trips.start(selected);target=selected;lastRoute=-Infinity}
  const arrow=gps.querySelector('i')!,metres=gps.querySelector('b')!,destination=gps.querySelector('span')!
  let waypointPath:Point[]|undefined,routeX=NaN,routeZ=NaN
  let rotated=false,visible=false,routed=false
  function showMap(x:number,z:number,a:number,g?:Guide,plan?:IndoorPlan){
    const moved=x!==player.x||z!==player.z,turned=a!==yaw
    const changed=dirty||indoor!==plan||rotated!==settings.rotate||visible!==settings.mini||routed!==settings.route
    const previous=guide
    indoor=plan
    player.x=x;player.z=z;yaw=a;guide=g
    if(document.body.classList.contains('clean')) return
    dirty=false
    rotated=settings.rotate
    visible=settings.mini
    routed=settings.route
    let redraw=changed||moved||turned||previous?.name!==g?.name
    if(!g&&target){
      if(distance(player,target.point)<1.5){
        target=trips.next(target)
        lastRoute=-Infinity
        redraw=true
      }
      if(target&&(previous||lastRoute===-Infinity||(performance.now()-lastRoute>=80&&
        (x!==routeX||z!==routeZ)))){
        refresh()
        waypointPath=route(target)
        lastRoute=performance.now()
        routeX=x;routeZ=z
        redraw=true
      }
    }
    if(!redraw) return
    const path=g?g.line:target?waypointPath:undefined
    const park=!g&&target&&isDriving()&&parkForArrival(player,target.point,path)
    const next=park?target?.point:path?.[0]??(!path?target?.point:undefined)
    gps.hidden=!routed||!next
    if(next&&routed){
      arrow.style.transform='rotate('+(Math.atan2(next.x-x,z-next.z)-yaw)+'rad)'
      const label=Math.round(distance(player,next))+' m'+(park?' · Park and walk':!path?' · Bearing':path.length>1?' · Next turn':'')
      const name=g?.name??(trips.progress(target!)+target!.name)
      if(metres.textContent!==label) metres.textContent=label
      if(destination.textContent!==name) destination.textContent=name
    }
    if(visible) paint(false,routed?path??[]:[],routed?(g?g.pin:target?.point):undefined)
  }
  return {showMap,showCar,openMap,setPin,drawMap,
    nearbyPlace:(p:Point)=>{
      let nearest=12,name
      for(const place of places) if(!place.venue){
        const d=distance(place.point,p)
        if(d<nearest){nearest=d;name=place.name}
      }
      return name
    },
    destination:()=>selected,
    arrived:()=>{target=undefined;trips.clear();dirty=true}}

}
