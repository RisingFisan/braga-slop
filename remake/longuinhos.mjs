// São Longuinhos, Bom Jesus. Confraria inventory CBJM/01/00039 describes
// the 6 m granite monument, horse in piaffe, iron tack, lance and shield.
// The oval footprint, proportions and details are inferred from the terrace
// views. Local +Z points along the horse, with the rider's right at -X.
import {S} from '../src/render/surfaces.js'
import {finishPlain} from './masonry.mjs'
import {carvedHead} from './sculpture.mjs'

const stone=0xb9ad9c,edge=0xd4c4ae,shade=0x938371,carving=0xcabbab
const recess=0x736655,iron=0x413f39,mane=0xab9a84
const both=[-1,1],tau=2*Math.PI

// Indexed elliptical sections following a profile in the YZ plane.
// Each section is [height, forward position, half-width, half-depth, lean].
// The tangent turns from the horizontal barrel into the bowed neck and
// down the face. Keep the end caps flat and the shared flanks smooth.
function form(b,rows,colour,n=8){
  const ends=[]
  for(let k=0;k<rows.length;k++){
    const [y,z,w,d,x=0]=rows[k],a=rows[Math.max(0,k-1)],c=rows[Math.min(rows.length-1,k+1)]
    const dy=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dy,dz)
    const front=dy/length,up=-dz/length,base=b.tex.length
    const rim=[]
    for(let i=0;i<n;i++){
      const u=Math.sin(i*tau/n),v=Math.cos(i*tau/n)
      const p=[x+w*u,y+d*up*v,z+d*front*v]
      const normal=Math.hypot(d*u,w*v)
      b.vert(...p,d*u/normal,w*v*up/normal,w*v*front/normal,colour,0,0,S.stone)
      if(k){
        const j=base+i,l=base+(i+1)%n
        b.index.push(j-n,l-n,l,j-n,l,j)
      }
      if(k===0||k===rows.length-1) rim.push(p)
    }
    if(k===0||k===rows.length-1){
      if(!k) rim.reverse()
      ends.push(rim)
    }
  }
  // Keep the side indices contiguous and the normals sharp at both ends.
  for(const rim of ends) for(let j=1;j<n-1;j++) b.tri(rim[0],rim[j],rim[j+1],colour,S.stone)
}

function pedestal(b,blocks){
  // Two round ends joined by flat sides, on the same perimeter as the
  // walking solid. Only the lowest stone course sinks into the paving.
  const outline=[]
  for(const s of both) for(let i=0;i<=8;i++){
    const a=i*Math.PI/8
    outline.push([s*Math.cos(a),s*Math.sin(a),s*.625])
  }
  const row=(y,r)=>outline.map(([u,v,z])=>[r*u,y,z+r*v])
  const foot=row(-.145,.975)
  blocks.push({rings:[foot.flatMap(p=>{
    const [x,,z]=b.xyz(...p)
    return [x,z]
  })]})
  let prev=foot
  for(const [h,r,c,tag] of [[.135,.975,shade],[.185,.952,edge],[.284,.952,stone],
    [.333,.888,shade],[2.708,.888,stone,S.granite],[2.761,.906,shade],
    [2.803,.942,edge],[2.866,.967,stone],[2.904,.929,shade]]){
    const next=row(h,r)
    for(let i=0;i<prev.length;i++){
      const j=(i+1)%prev.length
      b.face(prev[i],next[i],next[j],prev[j],c,tag??S.stone)
    }
    prev=next
  }
  for(let i=0;i<prev.length;i++) b.tri([0,2.904,0],prev[(i+1)%prev.length],prev[i],stone,S.stone)
  // The tablets are left unlettered. A small raised dial sits above the
  // front one. The long sides have shallow recessed fields.
  for(const s of both) b.in(0,0,0,s*Math.PI/2,()=>{
    for(const side of both) b.box(side*.493,1.52,.896,.055,2.015,.042,edge)
    for(const y of [.515,2.521]) b.box(0,y,.896,.999,.054,.043,stone)
  })
  b.box(0,1.374,1.456,.618,.769,.127,shade)
  b.box(0,1.374,1.515,.561,.731,.048,edge)
  b.box(0,1.374,1.536,.467,.621,.021,stone)
  b.ell(0,2.112,1.503,.263,.258,.047,edge,12,5)
  b.disc(0,2.112,1.553,.216,stone,16)
  b.in(0,0,0,Math.PI/2,()=>finishPlain(b,S.rust,()=>{
    b.poly([[1.534,2.104],[1.592,2.107],[1.534,2.254]],0,.017,iron)
  }))
  // Granite outcrop joining the standing hooves to the dressed cap.
  b.cyl(0,2.987,0,.465,.596,.219,shade,14,0,0,2.04)
  b.cyl(0,3.088,0,.442,.506,.08,stone,14,0,0,2.11)
  for(const s of both) for(const u of [-1,0,1]){
    b.ell(s*(.442-.147*u*u),2.971,.614*u,.166,.142-.014*u*s,.377,u?stone:shade,6,3)
  }
}

function horse(b){
  form(b,[[1.224,-.926,.11,.159],[1.217,-.807,.272,.296],[1.212,-.592,.33,.346],
    [1.182,-.357,.294,.325],[1.158,-.05,.319,.344],[1.184,.26,.332,.369],
    [1.222,.487,.299,.368],[1.223,.647,.241,.266],[1.207,.725,.155,.191],
    [1.19,.759,.044,.079]],carving,12)
  form(b,[[1.19,.34,.194,.196],[1.36,.453,.264,.307],[1.477,.49,.247,.305],[1.695,.579,.212,.277],
    [1.86,.697,.173,.221],[1.955,.813,.143,.156],[1.999,.909,.125,.109]],carving,10)
  form(b,[[2.008,.868,.099,.106],[1.966,.925,.144,.159],[1.869,.966,.145,.158],
    [1.733,1.016,.108,.13],[1.54,1.08,.087,.089],[1.477,1.102,.1,.102],
    [1.413,1.101,.086,.091],[1.377,1.098,.041,.064]],edge,10)
  // Mane, swept tail and a second strand at the tip.
  b.tube([[0,1.407,.256],[0,1.626,.292],[0,1.853,.38],[0,2.014,.597],[0,2.053,.832]],
    [.142,.146,.119,.11,.064],mane,8)
  form(b,[[1.37,-.828,.086,.083],[1.236,-.994,.112,.127,-.02],
    [.978,-1.034,.105,.121,-.04],[.774,-1.068,.123,.116,.01],
    [.548,-1.13,.101,.116,.038],[.383,-1.182,.058,.081,.075],[.297,-1.157,.01,.015,.1]],mane)
  b.tube([[-.064,1.26,-1.02],[-.129,.967,-1.109],[-.041,.633,-1.21],[.01,.36,-1.209]],
    [.043,.06,.053,.008],shade,5)
  for(const s of both){
    for(let i=0;i<3;i++){
      const y=1.646+i*.107,z=.251+i*.084
      b.tube([[s*.048,y+.075,z-.061],[s*.139,y,z+.009],[s*(.22-.025*i),y-.09,z+.116]],
        [.041,.039,.012],mane,5)
    }
    b.tube([[s*.071,1.989,.876],[s*.101,2.085,.85],[s*.116,2.185,.881]],
      [.046,.045,.009],carving,6)
    b.ell(s*.13,1.891,1.002,.027,.025,.038,recess,6,3)
    b.ell(s*.078,1.481,1.156,.027,.024,.021,recess,6,3)
    b.tube([[s*.116,1.919,.937],[s*.14,1.926,.993],[s*.129,1.89,1.052]],.019,edge,5)
    // The iron cheek pieces descend to the bit. Slack reins return to
    // the rider's hand on either side of the arched neck.
    finishPlain(b,S.rust,()=>{
      b.tube([[s*.122,2.002,.883],[s*.151,1.878,.919],[s*.109,1.532,1.084],
        [s*.073,1.525,1.166],[0,1.524,1.196]],.014,iron,5)
      b.tube([[s*.102,1.51,1.091],[s*.176,1.497,.968],[s*.256,1.567,.7],
        [s*.285,1.747,.389],[s*.277,2.026,.218]],.012,iron,5)
    })
  }
  // The foreleg on the shield side folds up. The opposite hind hoof
  // steps forward, leaving the planted diagonal leg pair unobstructed.
  const hoof=(x,z)=>form(b,[[-.004,z,.077,.095,x],[.028,z,.081,.094,x],
    [.117,z-.033,.054,.056,x]],shade,7)
  for(const s of both){
    const x=s*.175,d=s<0?.29:0
    form(b,[[1.325,-.631,.113,.171,x*.52],[1.203,-.623,.149,.206,x*.88],
      [1.026,-.538+d*.123,.129,.19,x],[.925,-.491+d*.25,.108,.143,x],
      [.764,-.571+d*.4,.094,.11,x],[.554,-.778+d*.56,.073,.066,x],
      [.484,-.764+d*.69,.057,.063,x],[.234,-.748+d,.045,.044,x],
      [.153,-.722+d,.064,.057,x],[.081,-.685+d,.053,.043,x]],carving,7)
    hoof(x,-.637+d)
  }
  form(b,[[1.26,.41,.091,.128,-.107],[1.164,.462,.129,.162,-.163],
    [.934,.52,.11,.139,-.172],[.71,.509,.062,.08,-.172],[.57,.53,.078,.072,-.172],
    [.27,.494,.043,.048,-.172],[.165,.489,.063,.054,-.172],[.08,.521,.056,.049,-.172]],carving,7)
  hoof(-.172,.578)
  form(b,[[1.26,.41,.092,.128,.11],[1.096,.47,.126,.156,.163],
    [.923,.552,.089,.111,.175],[.798,.72,.07,.092,.175],[.728,.843,.075,.08,.175],
    [.639,.893,.078,.073,.175],[.562,.847,.065,.068,.175],[.49,.767,.045,.048,.175],
    [.4,.664,.046,.048,.175],[.368,.628,.06,.06,.175],[.29,.598,.049,.048,.175]],carving,7)
  form(b,[[.326,.62,.053,.054,.175],[.277,.603,.072,.076,.175],[.226,.587,.074,.091,.175]],shade,7)
}

function rider(b){
  b.ell(0,1.458,-.116,.332,.144,.37,shade,10,5)
  for(const s of both){
    const x=s*.355
    form(b,[[1.567,-.175,.121,.133,s*.104],[1.514,-.081,.144,.146,s*.229],
      [1.398,.079,.098,.127,s*.307],[1.319,.153,.102,.107,s*.34],
      [1.244,.153,.098,.091,x],[1.133,.104,.081,.075,x],[1.046,.044,.077,.087,x],
      [.916,.034,.054,.066,x]],stone,7)
    b.ell(x,.881,.089,.073,.067,.141,shade,8,4)
    b.cyl(x,1.188,.141,.099,.098,.042,edge,8)
    finishPlain(b,S.rust,()=>{
      b.tube([[x*.72,1.482,-.126],[x*1.126,1.219,-.015],[x*1.173,.936,.033],[x*1.183,.82,.078],
        [x*.899,.813,.078]],.014,iron,5)
    })
    form(b,[[2.12,-.114,.088,.096,s*.181],[2.04,-.167,.103,.11,s*.214],
      [1.923,-.169,.079,.075,s*.257],[1.854,-.096,.075,.061,s*.28],
      [1.871,-.01,.073,.063,s*.289],[1.933,.064,.071,.074,s*.299],
      [2.02,.185,.054,.053,s*.292]],carving,7)
    b.ell(s*.287,2.027,.208,.061,.077,.067,edge,7,4)
    b.ell(s*.198,2.089,-.102,.105,.097,.123,edge,7,4)
  }
  form(b,[[1.493,-.136,.249,.253],[1.61,-.139,.208,.205],[1.765,-.134,.148,.134],
    [1.836,-.127,.163,.139],[2.042,-.099,.213,.162],[2.126,-.106,.215,.143],
    [2.177,-.089,.135,.117],[2.247,-.087,.088,.093]],carving,10)
  b.cyl(0,1.757,-.135,.161,.175,.064,shade,10,0,0,.91)
  b.tube([[-.152,2.145,-.028],[0,2.063,.073],[.152,2.145,-.028]],.024,edge,6)
  for(let i=0;i<10;i++){
    const a=i*tau/10,u=Math.sin(a),v=Math.cos(a)
    b.beam([u*.16,1.74,v*.15-.135],[u*.285,1.48,v*.294-.135],.085,.047,edge)
  }
  carvedHead(b,0,2.376,-.068,1.132,edge,{turn:.114})
  // Brim, cheek guards and a swept crest on the helmet.
  b.ell(0,2.473,-.082,.141,.148,.158,stone,10,5)
  b.cyl(0,2.439,-.072,.166,.171,.026,shade,12,0,0,1.165)
  for(const s of both) b.box(s*.113,2.357,-.09,.038,.183,.118,stone)
  b.in(0,0,0,Math.PI/2,()=>b.poly([[-.212,2.515],[-.271,2.66],[-.342,2.742],
    [-.364,2.824],[-.265,2.817],[-.151,2.738],[-.051,2.556]],0,.073,shade))
  // Carved shield with a raised rim and boss on the rider's left.
  b.in(.357,1.945,.061,-1.327,()=>{
    b.ell(0,0,0,.258,.33,.068,shade,12,5)
    b.arc(0,0,.021,.232,.028,.052,edge,14,.299,0,tau)
    b.ell(0,0,.06,.082,.093,.047,edge,8,4)
  })
  finishPlain(b,S.rust,()=>{
    b.tube([[-.297,2.859,-.963],[-.297,1.163,1.423]],.018,iron,6)
    b.in(-.297,0,0,Math.PI/2,()=>b.poly([[1.361,1.207],[1.448,1.21],
      [1.594,1.043],[1.396,1.135]],0,.024,iron))
  })
}

export function longuinhos(b,blocks,{x,z,base,angle}){
  b.in(x,base,z,angle,()=>finishPlain(b,S.stone,()=>{
    pedestal(b,blocks)
    b.in(0,3.126,0,0,()=>{
      horse(b)
      rider(b)
    })
  }))
}
