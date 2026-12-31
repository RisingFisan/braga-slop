import {Batch} from '../adapters/geometry.mjs'
import {S} from '../adapters/surfaces.mjs'
import {masonry} from './masonry.mjs'

// Coreto da Avenida Central. The granite drum, white panels, iron gallery
// and pierced eaves follow the February 2025 garden views. Dimensions and
// the hidden roof pitch are inferred. See streets/phase3-walks.md.
const ashlar=0x9b8979,lip=0xb9a894,white=0xf2eee3,iron=0x463d3c,trim=0x756964,roof=0x625d5b
const sector=Math.PI/4,s=Math.sin(sector/2),c=Math.cos(sector/2)

export function centralBandstand(site,ground){
  const b=new Batch(),ring=[]
  b.in(site.x,ground,site.z,site.angle,()=>{
    b.cyl(0,.15,0,4.54,4.54,.66,ashlar,8,S.ashlar,sector/2)
    b.cyl(0,1.15,0,4.32,4.32,1.52,white,8,S.stucco,sector/2)
    b.cyl(0,1.89,0,4.49,4.37,.19,ashlar,8,S.ashlar,sector/2)
    b.cyl(0,2.01,0,4.57,4.57,.12,lip,8,S.stone,sector/2)
    const half=4.34*s,z=4.34*c,reach=5.45*c
    b.cyl(0,5.67,0,5.45,5.45,.12,trim,8,0,sector/2)
    for(let i=0;i<8;i++) b.in(0,0,0,i*sector,()=>{
      const [x,,v]=b.xyz(4.54*s,0,4.54*c)
      ring.push(x,v)
      b.box(half,1.1,z,.23,1.55,.18,ashlar,S.ashlar)
      b.box(0,.53,4.32*c,half*2,.15,.08,lip,S.stone)
      // Tapered cast iron uprights and the pierced gallery.
      b.lathe(half,2.07,z,[[0,.126],[.18,.126],[.26,.082],[1.04,.074],
        [1.13,.098],[1.21,.061],[3.25,.056],[3.38,.115],[3.54,.146]],iron,8)
      for(const y of [2.16,2.43,2.94,3.1]) b.box(0,y,z,half*2,.049,.047,iron)
      for(let j=0;j<7;j++){
        const u=(2*j-6)*half/7
        b.arc(u,2.68,z,.19,.031,.042,trim,10,.219,0,Math.PI*2)
        b.box(u,2.29,z,.036,.28,.036,iron)
        b.box(u,3.02,z,.036,.16,.036,iron)
        if(j<6) b.box(u+half/7,2.63,z,.032,.94,.037,iron)
      }
      b.beam([0,5.55,0],[5.45*s,5.55,reach],.094,.108,iron)
      b.box(0,5.57,reach-.04,10.9*s,.14,.08,iron)
      for(let j=0;j<14;j++){
        const u=(j-6.5)*10.9*s/14
        b.poly([[u-.14,5.52],[u,5.32],[u+.14,5.52]],reach-.05,.045,trim)
        b.box(u,5.31,reach-.026,.055,.086,.055,iron)
      }
      b.face([5.45*s,5.73,reach],[.38*s,6.83,.38*c],[-.38*s,6.83,.38*c],[-5.45*s,5.73,reach],roof)
      b.beam([5.45*s,5.73,reach],[.38*s,6.84,.38*c],.056,.058,trim)
    })
    b.cyl(0,6.85,0,.26,.4,.12,iron,8,0,sector/2)
    b.lathe(0,6.9,0,[[0,.16],[.14,.08],[.23,.12],[.36,.05],[.6,.02]],trim,8)
  })
  return {positions:b.p,indices:b.index,colors:b.c.map(v=>v*.72),masonry:masonry(b,[ashlar,lip]),blocks:[{rings:[ring]}]}
}
