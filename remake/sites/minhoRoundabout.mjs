import {world,minhoApron} from '../dist/world.js'


// Mapillary 758915711443729 and 332786838267308. The signs face
// approaching traffic. Spacing and the grass margins are inferred.
export function minhoRoundabout(roads,put,mark,tileAt){
  const {x,z,radius,kerbRadius,ringStarts,approaches,median,eastLawn,vergeTrees,vergeLamp}=world.minhoRoundabout
  const ring=ringStarts.map(([u,v])=>roads.find(r=>r.flags&8&&r.p[0]===u&&r.p[1]===v))
  if(ring.some((r,i)=>!r||r.p.at(-2)!==ringStarts[(i+1)%ring.length][0]||
    r.p.at(-1)!==ringStarts[(i+1)%ring.length][1])) throw Error('Check Minho roundabout against the snapshot')
  // The mapped links are chords with uneven offsets. Keep each dash
  // concentric with the stone rim, even across link boundaries.
  const pitch=Math.PI*2/16
  const pointOnRing=(a,r)=>[x+r*Math.cos(a),z+r*Math.sin(a)]
  for(let i=0;i<16;i++) for(let j=0;j<6;j++){
    const a=pitch*(i+j*.45/6),b=pitch*(i+(j+1)*.45/6)
    mark([pointOnRing(a,radius-.07),pointOnRing(a,radius+.07),
      pointOnRing(b,radius+.07),pointOnRing(b,radius-.07)])
  }
  // Narrow continuous white edge beside the island in the east-facing view.
  for(let i=0;i<128;i++){
    const a=i*Math.PI/64,b=(i+1)*Math.PI/64
    mark([pointOnRing(a,kerbRadius+.13),pointOnRing(a,kerbRadius+.23),
      pointOnRing(b,kerbRadius+.23),pointOnRing(b,kerbRadius+.13)])
  }
  // March 2024, 2 Av. Robert Smith. Only the inner lane's yield
  // triangle is visible. Its point faces back toward the zebra.
  const {from,to,yieldDistance,discTurn}=world.minhoRoundabout.robertSmith
  const dx=to[0]-from[0],dz=to[1]-from[1],len=Math.hypot(dx,dz)
  const point=(along,side)=>[
    from[0]+((along+yieldDistance)*dx+(side+1.7)*dz)/len,
    from[1]+((along+yieldDistance)*dz-(side+1.7)*dx)/len
  ]
  const outer=[point(0,-.8),point(0,.8),point(-2.7,0)]
  const inner=[point(-.24,-.53),point(-.24,.53),point(-2.02,0)]
  for(let i=0;i<3;i++){
    const j=(i+1)%3
    mark([outer[j],outer[i],inner[i],inner[j]])
  }
  for(const [u,v] of approaches){
    const a=Math.atan2(x-u,v-z),c=Math.cos(a),s=Math.sin(a)
    // The east board faces the driver, but the adjacent disc is nearly edge-on.
    const turn=u>x&&v<z?discTurn*Math.PI/180:0
    const avenue=Math.abs(u-x)>Math.abs(v-z)
    if(avenue) put({kind:'chevrons',x:x-8*s,z:z+8*c,a,scale:1})
    const offset=avenue?1.55:0
    put({kind:'roundabout',x:x-8*s+offset*c,z:z+8*c+offset*s,a:a+turn,scale:1})
  }
  // The mapped lawn stops short of the raised stone rim. Both edges
  // lie inside the smallest inscribed circle of the circulating lanes.
  const island=tileAt(x,z)
  const circle=r=>Array.from({length:64},(_,i)=>i*Math.PI/32)
    .flatMap(a=>[x+r*Math.cos(a),z+r*Math.sin(a)])
  if(island){
    // Cover the ragged strip of imported lawn outside the circular kerb.
    island.ground.push([10,[minhoApron]],[3,[circle(9.16)]])
    island.sidewalk.kerbs.push([circle(kerbRadius),circle(9.02)])
  }
  // Leave the existing pedestrian refuge between the two lawns.
  for(const lawn of [median,eastLawn]){
    const tiles=new Set()
    for(let i=0;i<lawn.length;i+=2) tiles.add(tileAt(lawn[i],lawn[i+1]))
    for(const tile of tiles) if(tile) tile.ground.push([3,[lawn]])
  }
  // Mapillary 471291997461788, looking west along the garage. The
  // smaller crowns sit nearer the path, the taller trees by the deck.
  for(const [x,z,scale] of vergeTrees)
    put({kind:'tree',species:scale<.7?'orange':'elm',x,z,a:0,scale})
  put({kind:'lamp',x:vergeLamp[0],z:vergeLamp[1],a:Math.PI-.15,scale:1})
  for(const [x,z] of world.minhoRoundabout.medianLights)
    put({kind:'lamp',variant:'twin',x,z,a:-.14,scale:1.28})
  for(const [x,z,a] of world.minhoRoundabout.crossingSigns)
    put({kind:'zebraSign',x,z,a,scale:1})
}
