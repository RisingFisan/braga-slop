// Capela Imaculada Conceição, Espaço Vita. Inferred exterior adapted from
// vita() and the three-storey seminary dressing in src/landmarks/museums.js.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,light,dark,white,iron,gilt,tiles,cap,cross,pillar,opening,archRim,pediment} from '../src/scenery/architecture.js'
import {ShapeUtils,Vector2} from 'three'
import {landmarkMesh,tiledHipRoof} from './masonry.mjs'

const top=13.11,width=22.64,granite=0xae9e87,plaster=0xf5ebd7,glass=0x35485d
const levels=[2.91,7.218,11.02]

function sash(b,x,y,w,h,near=false){
  const z=near ? .113 : .028
  if(near){
    b.box(x,y,-.014,w+.394,h+.395,.234,granite,S.granite)
    b.box(x,y-h/2-.157,.026,w+.642,.158,.268,stone)
    b.moulding(x,y+h/2+.198,.024,w+.53,.137,.29,light)
  }else{
    b.panel(x,y,.012,w+.328,h+.37,granite,S.granite)
    b.panel(x,y-h/2-.146,.024,w+.572,.122,stone)
  }
  b.panel(x,y,z,w,h,glass,S.glass)
  for(const s of [-1,0,1]) b.panel(x+s*(w/2-.034),y,z+.008,.068,h,white,S.door)
  for(let i=0;i<=3;i++) b.panel(x,y+(i/3-.5)*(h-.068),z+.016,w,.068,white,S.woodDeck)
}

function seminary(b,site,rings,y,floor){
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const contours=rings.map((ring,hole)=>{
    const points=[]
    for(let i=0;i<ring.length;i+=2) points.push(new Vector2(ring[i],ring[i+1]))
    // Face the street on the outside and the open court on the inside.
    if(ShapeUtils.isClockWise(points)!==!!hole) points.reverse()
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],d=points[j],w=a.distanceTo(d)
      const x=(a.x+d.x)/2,z=(a.y+d.y)/2
      const front=Math.abs((z-site.z)*c-(x-site.x)*s)<1.4
      const along=(x-site.x)*c+(z-site.z)*s
      const left=floor(a.x,a.y)-y+.73,right=floor(d.x,d.y)-y+.73
      b.in(x,y,z,Math.atan2(d.y-a.y,d.x-a.x),()=>{
        // The ground falls almost five metres across the wings. Follow it
        // with the granite socle, keeping the upper storeys level.
        const l=-w/2,r=w/2,low=Math.min(left,right)-2
        b.face([l,low,0],[r,low,0],[r,right,0],[l,left,0],granite,S.granite)
        b.face([l,left,0],[r,right,0],[r,top,0],[l,top,0],plaster,S.stucco)
        b.box(0,top-.17,0,w,.29,.26,stone)
        b.panel(0,4.994,.015,w,.184,light)
        const count=Math.floor(w/3.65)
        for(let k=0;k<count;k++){
          const t=(k+.5)/count,u=w*(t-.5)
          if(front&&Math.abs(along+u)<width/2+1.13) continue
          for(const mid of levels){
            const sill=Math.max(mid-1.174,left+(right-left)*t+.338)
            sash(b,u,(mid+1.174+sill)/2,1.391,mid+1.174-sill)
          }
        }
      })
    }
    return points
  })
  const vertices=contours.flat().map(p=>[p.x,y+top,p.y])
  for(const [a,d,c] of ShapeUtils.triangulateShape(contours[0],contours.slice(1)))
    b.tri(vertices[a],vertices[c],vertices[d],0xad6546,S.roof)
}

function roofs(b){
  // Inferred tiled ridges inside the imported wings. Leave both the enclosed
  // court and the deep notch in the north elevation open to the sky.
  for(const [x,z,w,d,h,a] of [
    [-2.18,-7.59,54.77,13.68,2.52,-.005],
    [52.99,-6.76,54.68,13.54,2.52,.034],
    [74.25,-15.99,13.33,6.43,1.42,.041],
    [-19.99,-25.99,18.43,22.95,2.82,.027],
    [1.32,-36.06,22.69,43,3.54,.02],
    [18.27,-35.83,11.03,42.71,2.18,.023],
    [32.38,-44.71,15.75,60.87,2.95,.043],
    [-10.01,-60.47,12.92,36.16,2.51,.039],
    [-19.59,-48.1,7.64,6.15,1.51,.034],
    [10.33,-76.13,27.56,5.64,1.16,.071],
    [10.84,-85.16,77.82,12.89,2.66,.039]
  ]) b.in(x,0,z,a,()=>tiledHipRoof(b,0,top,0,w,d,h))
}

// Each ground-level projection supplies its own matching walking footprint.
function plinth(b,blocks,x,w,back,front,base,height,c){
  b.box(x,base+height/2,(back+front)/2,w,height,front-back,c,S.granite)
  const ring=[]
  for(const [s,d] of [[-1,back],[1,back],[1,front],[-1,front]]){
    const [X,,Z]=b.xyz(x+s*w/2,0,d)
    ring.push(X,Z)
  }
  blocks.push({rings:[ring]})
}

function glazedArch(b,x,y,z,w,h){
  // The kit emits both the rectangular pane and its semicircle untagged.
  const start=b.tex.length
  opening(b,x,y,z,w,h,glass)
  b.tex.fill(S.glass,start)
}

function portal(b,blocks){
  const r=3.591/2,step=.34,h=5.948,spring=step+h-r
  glazedArch(b,0,step,.807,2*r,h)
  archRim(b,0,spring,.857,r,.336,.36,light,19)
  b.arc(0,spring,.775,r+.336,.098,.34,stone,19)
  b.poly([[-.146,step+h-.044],[.146,step+h-.044],[.228,step+h+.464],[-.228,step+h+.464]],.974,.24,light,S.granite)
  // A radial iron fanlight over two closed, recessed timber leaves.
  for(let i=1;i<12;i++){
    const a=i*Math.PI/12
    b.beam([0,spring,.845],[r*Math.cos(a),spring+r*Math.sin(a),.845],.045,.047,iron)
  }
  for(const radius of [.43,1.31]) b.arc(0,spring,.867,radius,.049,.063,iron,18)
  b.moulding(0,spring,.844,2*r,.184,.171,0x563325,.012,S.woodDeck)
  b.panel(0,(step+spring)/2,.823,2*r,h-r,0x2d211b,S.door)
  for(const s of both){
    b.box(s*(r+.166),(step+spring)/2,.857,.332,h-r,.36,light,S.granite)
    b.box(s*(r+.385),(step+spring)/2,.775,.098,h-r,.34,stone)
    b.moulding(s*(r+.182),spring,.864,.634,.193,.462,stone,.03,S.granite)
    const x=s*r/2
    b.box(x,(step+spring)/2,.793,r-.028,h-r,.09,0x553320,S.door)
    for(const mid of [1.007,2.356,3.705]){
      b.box(x,mid,.856,r-.242,1.187,.063,0x875536,S.door)
      b.box(x,mid,.896,r-.431,1.015,.035,0x633922,S.door)
      b.box(x,mid,.921,r-.568,.876,.033,0x75452b,S.door)
    }
    b.box(s*.17,1.576,.907,.154,.318,.158,iron)
    b.ell(s*.17,1.576,1.027,.073,.082,.061,gilt,8,4)
  }
  plinth(b,blocks,0,4.643,.517,1.39,-.45,step+.45,stone)
}

function chapel(b,blocks){
  // The original site sits 59 cm in front of the snapshot wall. Return the
  // cheeks into that wall and shorten the step clear of Rua de São Domingos.
  b.box(0,5.755,-.546,width,14.61,.932,plaster,S.stucco)
  plinth(b,blocks,0,width,-.862,.16,-1.34,2.361,granite)
  cap(b,0,12.79,-.08,width+.08,.526,stone)
  for(const s of both) for(const u of [6.22,9.48]){
    const x=s*u
    for(const y of levels) sash(b,x,y,1.732,2.654,true)
    for(const f of both) b.box(x+f*.876,2.04,.132,.054,.862,.124,iron)
    for(const y of [1.67,2.394]) b.box(x,y,.165,1.786,.047,.046,iron)
    for(let i=-4;i<=4;i++) b.box(x+i*.203,2.04,.159,.032,.862,.037,iron)
  }
  const eave=14.942,ridge=eave+2.911
  b.box(0,eave/2-.48,-3.32,8.35,eave+.96,7.96,granite,S.granite)
  plinth(b,blocks,0,8.77,-.682,.777,-.82,1.58,stone)
  for(const s of both){
    pillar(b,s*4.183,-.352,.656,.567,15.409,light)
    plinth(b,blocks,s*4.183,.776,-.722,.941,-.764,1.567,stone)
    for(const y of [2.192,4.492,6.75]) b.box(s*3.052,y,.687,1.712,.094,.121,stone)
  }
  portal(b,blocks)
  for(let i=-2;i<=2;i++){
    const x=i*1.243,r=.989/2,y=6.92,h=5.891,t=y+h-r
    glazedArch(b,x,y,.714,2*r,h)
    b.arc(x,t,.746,r,.126,.24,light,12)
    for(const s of both) b.box(x+s*(r+.063),(y+t)/2,.746,.126,t-y,.24,light)
    b.box(x,(t+y+r)/2,.768,.045,h,.054,iron)
    for(let j=1;j<=6;j++) b.box(x,y+(t-y)*j/6,.779,2*r,.04,.054,iron)
    for(const s of both) b.beam([x,t,.779],[x+s*.345,t+.348,.779],.036,.046,iron)
  }
  b.moulding(0,6.844,.728,6.625,.147,.513,light,.026,S.granite)
  b.moulding(0,13.697,.672,7.92,.133,.204,stone,.022,S.granite)
  // Give the raised gable a return and a roof, visible above the host in flight.
  b.poly([[-4.175,eave],[4.175,eave],[0,ridge]],-3.32,7.84,tiles,S.roof)
  b.beam([0,ridge,-7.24],[0,ridge,.53],.18,.21,tint(tiles,.83),S.roof)
  pediment(b,0,eave,.512,9.535,2.911,1.126,stone)
  b.disc(0,15.976,1.083,.511,dark,18)
  b.arc(0,15.976,1.111,.41,.133,.178,light,18,.41,0,2*Math.PI)
  b.ell(0,15.976,1.126,.297,.297,.129,stone,10,6)
  cross(b,0,17.716,.92,2.742)
}

export function imaculada(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  seminary(b,site,source.rings,y,floor)
  b.in(site.x,y,site.z,site.angle,()=>{
    roofs(b)
    chapel(b,blocks)
  })
  return landmarkMesh(b,blocks)
}
