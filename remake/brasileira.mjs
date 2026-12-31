// Café A Brasileira, adapted from src/landmarks/brasileira.js. The inferred
// diamond inlays and grille remain in relief over the shared finishes.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {gilt} from '../src/scenery/architecture.js'
import {finishPlain,landmarkMesh} from './masonry.mjs'

const ivory=0xf5efdd

function windowBay(b,x,y,w,h){
  b.panel(x,y,.035,w+.24,h+.24,0xcbbfaa,S.stone)
  b.panel(x,y,.05,w+.1,h+.1,ivory,S.door)
  b.panel(x,y,.065,w,h,0x33424c,S.glass)
  b.panel(x,y,.08,.045,h,ivory,S.door)
  for(const f of [-.25,0,.25])b.panel(x,y+h*f,.085,w,.04,ivory,S.woodDeck)
  finishPlain(b,S.stone,()=>{
    b.box(x,y-h/2-.075,.08,w+.34,.11,.2,ivory)
    b.box(x,y+h/2+.085,.065,w+.28,.13,.15,ivory)
  })
}

function frontage(b,width,n,{ironTint:iron,trimTint:stone,tint},tiles){
  // Positive pattern IDs follow the city glaze atlas (Cobalt, Ochre, Glazed).
  tiles.push({start:b.tex.length,pattern:3})
  b.panel(0,7.8,.009,width,6.99,tint,S.stucco)
  const bay=width/n
  b.panel(0,1.9,.015,width,4.8,0x24322f,S.door)
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*bay
    b.panel(x,1.98,.045,bay-.34,3.15,0x89a69c,S.glass)
    b.panel(x,3.88,.05,bay-.3,.62,0x35423c,S.glass)
    for(let j=-5;j<=5;j++)b.panel(x+j*(bay-.4)/12,3.88,.065,.035,.61,0x788876,S.door)
    b.panel(x,3.88,.07,bay-.3,.035,0x788876,S.woodDeck)
    finishPlain(b,S.woodDeck,()=>b.box(x,2.24,.06,bay-.4,.07,.05,0x39483f))
    b.panel(x,1.98,.08,.055,3.15,iron,S.door)
    if(i===Math.floor(n/2)){
      finishPlain(b,S.rust,()=>{
        for(const side of [-1,1])b.box(x+side*.12,1.35,.105,.04,.68,.06,gilt)
      })
    }
    for(const y of [6.145,9.645])windowBay(b,x,y,1.12,2.45)
  }
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*bay
    finishPlain(b,S.door,()=>b.box(x,2.15,.07,.3,4.3,.22,0x1b2522))
    finishPlain(b,S.rust,()=>b.ell(x,4.12,.19,.085,.085,.04,gilt,8,3))
    const u=x*(width-.5)/width
    tiles.push({start:b.tex.length,pattern:1})
    b.panel(u,7.8,.018,.5,6.6,0xc2d0d5,S.stucco)
    for(let j=0;j<20;j++){
      const y=4.66+j*.33
      b.face([u-.17,y,.025],[u,y-.14,.025],[u+.17,y,.025],[u,y+.14,.025],0x54779a,S.stone)
    }
  }
  finishPlain(b,S.stone,()=>{
    b.box(0,4.32,.06,width,.2,.24,0xb5aa98)
    b.box(0,7.8,.03,width,.09,.11,stone)
    b.box(0,4.69,.29,width-.1,.17,.62,stone)
  })
  finishPlain(b,S.rust,()=>{
    for(const y of [4.9,5.7])b.box(0,y,.58,width-.2,.055,.07,iron)
    const bars=Math.round((width-.2)/.17)
    for(let i=0;i<=bars;i++)b.panel((i/bars-.5)*(width-.2),5.3,.58,.028,.84,iron)
    for(const side of [-1,1])b.box(side*(width-.2)/2,5.7,.3,.055,.055,.56,iron)
  })
}

export function brasileira(site,source,floor){
  const top=site.facade.height, b=new Batch(),tiles=[],r=source.rings[0],y=floor(site.x,site.z)
  // Snapshot corners run clockwise from the west end of the Largo frontage.
  const corners=[0,2,4,6].map(i=>[r[i],y+top,r[i+1]])
  for(let i=0;i<4;i++){
    const [x,,z]=corners[i],[u,,v]=corners[(i+1)%4]
    const width=Math.hypot(x-u,z-v)
    b.in((x+u)/2,y,(z+v)/2,Math.atan2(z-v,x-u),()=>{
      b.panel(0,(top-3)/2,0,width,top+3,0xb3a48c,S.stucco)
      finishPlain(b,S.stone,()=>b.box(0,top-.12,0,width+.1,.24,.31,0xe0d2b4))
      if(i<2)frontage(b,width,3+i,site.facade,tiles)
      else{
        const n=Math.round(width/3.1)
        for(let j=0;j<n;j++)for(const h of [6.19,9.69])windowBay(b,(j+.5-n/2)*width/n,h,.88,1.25)
        windowBay(b,0,2.24,1.1,1.5)
      }
    })
  }
  // Stretch the two upper levels to the reviewed cornice height.
  for(let i=1;i<b.p.length;i+=3){
    const h=b.p[i]-y
    if(h>4.4&&h<11.31) b.p[i]=y+4.4+(h-4.4)*(top-4.4)/6.9
  }
  // Fit the hips to the tapered parcel so the roof meets all four cornices.
  const [a,c,d,e]=corners
  const ridge=t=>[0,1,2].map(k=>k===1?y+top+1.9:((a[k]+c[k])*(1-t)+(d[k]+e[k])*t)/2)
  const p=ridge(.35),q=ridge(.65)
  finishPlain(b,S.roof,()=>{
    b.tri(c,a,p,0xb2603f)
    b.tri(e,d,q,0xb2603f)
    b.face(a,e,q,p,0x985139)
    b.face(d,c,p,q,0xbd6a47)
    b.beam(p,q,.19,.22,0x984a32)
  })
  return {...landmarkMesh(b,[{rings:source.rings}]),tiles}
}
