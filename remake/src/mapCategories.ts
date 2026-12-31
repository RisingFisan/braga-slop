import {world} from './world.js'

// Keep the landmark filter working alongside the shopping filter.
export const SHOPPING_IDS:ReadonlySet<string>=new Set(world.malls.map(m=>m.id))

export function effectiveCategory(place:{id?:string;category?:string;venue?:string}):string{
  if(place.venue) return 'venue'
  if(place.id&&SHOPPING_IDS.has(place.id)) return 'shopping'
  return place.category??'landmark'
}

// Pin fill colours per effective category. Selected pins and the player
// arrow keep their existing highlight colours in overview.ts.
export const CATEGORY_COLORS:Record<string,string>={
  landmark:'#f6f3eb',
  park:'#95ebb0',
  street:'#f6f7eb',
  venue:'#f8cb96',
  transport:'#8bd7ff',
  shopping:'#ffb994'
}

export function categoryColor(category:string):string{
  return CATEGORY_COLORS[category]??'#f6f3eb'
}

// Human-readable category labels for the place list and status line.
export const CATEGORY_LABELS:Record<string,string>={
  landmark:'Landmark',
  park:'Park or garden',
  street:'Street or square',
  venue:'Shop or café',
  transport:'Transport',
  shopping:'Shopping centre'
}

export function categoryLabel(category:string):string{
  return CATEGORY_LABELS[category]??category
}
