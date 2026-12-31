import {masonry} from './masonry.mjs'
// Campo da Vinha, adapted from src/landmarks/vinha.js. The bust, relief
// and planted border are inferred. Leave the inscription panel blank.
import {Batch} from '../src/render/geometry.js'
import {rng} from '../src/core/math.js'
import {ShapeUtils,Vector2} from 'three'

const both=[-1,1],iron=0x3e403e

export function memorial(site,source,floor){
  const b=new Batch(),y=floor(site.x,site.z)
  const blocks=[{rings:source.rings}],r=source.rings[0],outline=[],top=y+2.644
  // Follow the imported structure all the way around the back of the wall.
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    outline.push(new Vector2(r[i],r[i+1]))
    const dx=r[j]-r[i],dz=r[j+1]-r[i+1],width=Math.hypot(dx,dz)
    b.in(r[i]+dx/2,top,r[i+1]+dz/2,Math.atan2(dz,dx),()=>{
      b.panel(0,-2,0,width,4,0xf7f6ef)
      b.box(0,-.045,0,width,.11,.09,0xf9f9f4)
    })
  }
  const v=i=>[outline[i].x,top,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0xaeada7)
  const bronze=0x323837,verdigris=0x48716b,highlight=0x5e625a
  b.in(site.x,y,site.z,site.angle,()=>{
    const border=[]
    for(const [u,d] of [[-4,-.08],[4,-.08],[4,.8635],[-4,.8635]]){
      const [x,,z]=b.xyz(u,0,d)
      border.push(x,z)
    }
    blocks.push({rings:[border]})
    b.box(0,1.031,.083,7.976,3.181,.153,0xf8f8f3)
    b.box(0,2.643,.05,8.059,.063,.272,0xfafaf2)
    b.box(-3.381,1.871,.184,.539,.539,.071,bronze)
    b.in(-3.381,1.865,.193,0,()=>{
      b.poly([[-.145,.116],[.145,.116],[.121,-.086],[0,-.183],[-.121,-.086]],.033,.054,highlight)
      for(let i=-1;i<=1;i++)b.box(i*.073,0,.074,.032,.087,.022,iron)
      for(let i=-2;i<=2;i++)b.box(i*.057,.146,.069,.032,.069,.046,0x73736a)
    })
    b.box(2.159,1.247,.189,1.747,2.473,.094,bronze)
    const random=rng(90)
    for(const s of both){
      b.box(2.159+.594*s,1.275,.233,.552,2.406,.066,0x38413f)
      for(let i=0;i<24;i++){
        const x=2.159+s*(.348+random()*.443),y=.132+random()*2.192
        b.tri([x-.066,y,.275],[x+.083,y+.058,.276],[x+.019,y+.184,.272],y<.507?verdigris:i%2?0x46514f:0x313d3b)
      }
    }
    b.box(0,.026,.441,7.983,.223,.62,0x75914a)
    b.box(0,.049,.794,7.993,.128,.139,0xbbbaab)
    b.in(2.159,.031,.433,0,()=>{
      b.box(0,.651,0,.588,1.302,.394,bronze)
      for(let i=0;i<5;i++)b.panel(0,.544+i*.146,.201,.56,.052,0x252e2f)
      b.box(0,1.319,0,.621,.043,.388,highlight)
      // Cutaway waistcoat and sash, collar, bow tie, curled moustache.
      b.lathe(0,1.334,0,[[0,.312],[.303,.378],[.424,.323],[.511,.143]],bronze,12,.574)
      for(const s of both){
        b.beam([s*.208,1.746,.11],[0,1.46,.21],.061,.055,highlight)
        b.beam([s*.081,1.804,.123],[s*.105,1.748,.151],.057,.069,0x73766e)
        b.ell(s*.035,1.716,.199,.043,.027,.014,0x232e2e,7,4)
      }
      for(let i=0;i<3;i++)b.beam([-.252+i*.043,1.733,.161],[-.145+i*.037,1.377,.204],.023,.031,0x68665c)
      b.cyl(0,1.829,0,.079,.095,.15,bronze,10)
      b.ell(0,2.015,.026,.153,.197,.153,0x52534e,13,9)
      b.ell(0,2.116,.003,.151,.114,.154,bronze,13,6)
      b.ell(0,1.967,.165,.027,.048,.045,0x757567,8,4)
      for(const s of both){
        b.ell(s*.148,1.988,.029,.026,.049,.025,highlight,7,4)
        b.ell(s*.065,2.015,.16,.031,.013,.012,0x212523,7,4)
        b.ell(s*.035,1.924,.165,.049,.019,.018,bronze,8,5)
        b.beam([s*.021,2.039,.176],[s*.101,2.052,.137],.014,.016,bronze)
      }
    })
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}
