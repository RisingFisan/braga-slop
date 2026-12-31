import {distance} from './world/itineraries.js'
import {directions} from './navigation.js'
import type {Point} from './lanes.js'
import {world} from './world.js'

type Route=typeof world.explorationRoutes[number]
type Stop={id?:string;point:Point}

// Use the existing place objects so the number, live pin and destination
// remain identical on the chart, minimap and selected route.
export function routeStops<T extends Stop>(route:Route,places:T[],reverse:boolean){
  const stops=route.stops.map(id=>{
    const place=places.find(p=>p.id===id)
    if(!place) throw Error('Missing stop '+id+' on '+route.id)
    return place
  })
  return reverse?stops.reverse():stops
}

export function exploration<T extends Stop>(places:T[],buttons:HTMLButtonElement[],show:(stops:T[])=>void){
  const select=document.querySelector<HTMLSelectElement>('#exploreRoute')!
  const order=document.querySelector<HTMLLabelElement>('#routeOrder')!
  const reverse=order.querySelector('input')!
  const list=document.querySelector<HTMLElement>('#placeResults')!
  for(const route of world.explorationRoutes) select.add(new Option(route.name,route.id))
  let preview:T[]=[],active:T[]=[]
  let trace:Point[]=[]
  let itinerary='',backwards=false
  function display(id:string,reversed=false){
    select.value=id
    reverse.checked=reversed
    const route=world.explorationRoutes.find(r=>r.id===id)
    order.hidden=!route
    if(!route&&!preview.length) return places
    preview=route?routeStops(route,places,reversed):[]
    // Resolve only when switching routes. Keep all bends in the fitted view.
    trace=[]
    for(const [i,stop] of preview.entries()){
      const prior=preview[i-1]
      const leg=prior?directions(prior.point,stop.point):[stop.point]
      if(!leg){trace=[];break}
      trace.push(...leg)
    }
    const visible=route?preview:places
    // Preserve keyboard, screen reader and visual order together.
    for(const place of visible) list.append(buttons[places.indexOf(place)]!)
    return visible
  }
  select.onchange=()=>show(display(select.value))
  reverse.onchange=()=>show(display(select.value,reverse.checked))
  function clear(){active=[];itinerary='';backwards=false}
  return {
    get trace(){return trace},
    reset:()=>display(''),
    reopen:()=>display(itinerary,backwards),
    position:(place:T)=>preview.includes(place)?preview.indexOf(place)+1:0,
    start(place:T){
      clear()
      if(!preview.includes(place)) return
      active=preview
      itinerary=select.value
      backwards=reverse.checked
    },
    next(place:T){
      const index=active.indexOf(place)
      const next=index>=0?active[index+1]:undefined
      if(!next) clear()
      return next
    },
    progress(place:T){
      const index=active.indexOf(place)
      return index<0?'':(index+1)+'/'+active.length+' · '
    },
    clear
  }
}

// Driving routes end on a permitted street. Keep the actual pin for the
// last few metres on foot and never suggest parking at a turn en route.
export function parkForArrival(player:Point,destination:Point,path?:Point[]){
  return !!path&&path.length===1&&distance(player,path[0]!)<=6&&distance(path[0]!,destination)>1.5
}
