// Bake 2D indirect plaza ground bounce (B channel) and baroque monument
// architectural uplight (A channel) derived strictly from manifest coordinates.
export function plazaLightmapSources(manifest){
  const plazas=[]
  const monuments=[]
  const add=(list,entry,radius,strength)=>{
    if(entry&&Number.isFinite(entry.x)&&Number.isFinite(entry.z))
      list.push({x:entry.x,z:entry.z,radius,strength})
  }

  // Plazas (warm indirect civic-square stone bounce).
  add(plazas,manifest?.republica,44,.88)
  add(plazas,manifest?.arcada,32,.78)
  for(const entry of manifest?.promenade??[]){
    if(entry?.id==='central') add(plazas,entry,30,.72)
    else if(entry?.id==='episcopal') add(plazas,entry,26,.62)
  }
  add(plazas,manifest?.theatro,30,.68)
  if(manifest?.republica&&manifest?.theatro&&
    Number.isFinite(manifest.republica.x)&&Number.isFinite(manifest.republica.z)&&
    Number.isFinite(manifest.theatro.x)&&Number.isFinite(manifest.theatro.z)){
    plazas.push({
      x:(manifest.republica.x+manifest.theatro.x)*.5,
      z:(manifest.republica.z+manifest.theatro.z)*.5,
      radius:32,
      strength:.56
    })
  }
  add(plazas,manifest?.paco,30,.82)
  add(plazas,manifest?.santaBarbara,28,.72)
  add(plazas,manifest?.municipalFountain,36,.80)
  add(plazas,manifest?.municipal,28,.68)
  add(plazas,manifest?.cathedral,32,.74)
  add(plazas,manifest?.portaNova,26,.74)
  add(plazas,manifest?.hortas,32,.72)
  for(const fountain of manifest?.vinhaFountains??[]) add(plazas,fountain,34,.74)
  add(plazas,manifest?.coimbras,26,.72)
  add(plazas,manifest?.brasileira,26,.74)
  add(plazas,manifest?.castelo,24,.66)
  add(plazas,manifest?.santaCruz,26,.66)
  add(plazas,manifest?.saoMarcos,26,.64)
  add(plazas,manifest?.market,28,.58)
  add(plazas,manifest?.gnration,24,.56)
  add(plazas,manifest?.biscainhos,28,.66)
  add(plazas,manifest?.station?.exteriors?.[0],32,.62)
  add(plazas,manifest?.bom,40,.80)
  add(plazas,manifest?.escadaria,32,.66)
  add(plazas,manifest?.sameiro,44,.78)
  add(plazas,manifest?.ponte,30,.56)
  const commercialPlazas=new Set(['forum','bragaparque','bragashopping','nova','minho'])
  for(const entry of manifest?.commercial??[]){
    if(commercialPlazas.has(entry?.id)) add(plazas,entry,30,.58)
  }

  // Monuments (warm baroque architectural uplight).
  const uplights=[
    ['portaNova',16,.92],['cathedral',32,.95],['municipal',28,.90],['arcada',28,.85],
    ['keep',18,.92],['theatro',28,.90],['raio',22,.90],['congregados',24,.88],
    ['santaCruz',22,.86],['saoMarcos',22,.82],['populo',24,.84],['biscainhos',26,.82],
    ['coimbras',18,.84],['soutoChurch',18,.80],['crivos',16,.76],['brasileira',16,.78],
    ['rolao',18,.74],['carmo',22,.78],['terceiros',20,.78],['nogueira',18,.72],
    ['vicente',22,.80],['santiago',18,.78],['blcs',22,.72],['seminary',24,.76],
    ['guadalupe',20,.80],['imaculada',20,.80],['bom',36,.95],['escadaria',30,.78],
    ['sameiro',36,.95]
  ]
  for(const [key,radius,strength] of uplights) add(monuments,manifest?.[key],radius,strength)
  const monumentIds=new Set(['victor','frutuoso','tibaes','falperra','chica','lamas'])
  for(const entry of manifest?.monuments??[]){
    if(monumentIds.has(entry?.id)) add(monuments,entry,26,.84)
  }

  return {plazas,monuments}
}

export function stampRadialField(sources,width,height,west,east,north,south){
  const out=new Float32Array(width*height)
  const dx=(east-west)/width
  const dz=(south-north)/height
  for(const src of sources??[]){
    if(!src||!(src.radius>0)||!(src.strength>0)) continue
    const {x,z,radius,strength}=src
    const r2=radius*radius
    const x0=Math.max(0,Math.floor((x-radius-west)/dx))
    const x1=Math.min(width-1,Math.floor((x+radius-west)/dx))
    const z0=Math.max(0,Math.floor((z-radius-north)/dz))
    const z1=Math.min(height-1,Math.floor((z+radius-north)/dz))
    if(x0>x1||z0>z1) continue
    for(let iz=z0;iz<=z1;iz++){
      const cz=north+(iz+.5)*dz
      const dz2=(cz-z)*(cz-z)
      if(dz2>=r2) continue
      const row=iz*width
      for(let ix=x0;ix<=x1;ix++){
        const cx=west+(ix+.5)*dx
        const d2=(cx-x)*(cx-x)+dz2
        if(d2>=r2) continue
        const u=1-d2/r2
        const w=Math.min(1,strength*u*u)
        const idx=row+ix
        out[idx]=1-(1-out[idx])*(1-w)
      }
    }
  }
  return out
}
