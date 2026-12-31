import {masonry} from './masonry.mjs'
// Adapt arcade() in src/landmarks/squares.js. The square, fountain and
// furniture stream separately. See world/arcada.md for placement and evidence.
import {Batch} from '../src/render/geometry.js'
import {both,cap,bell,balusters,cross,herald,hipRoof,iron} from '../src/scenery/architecture.js'

const granite=0xb6a79a,cut=0xd4c6b5,base=0x897d75,ashlar=0xc4b099
const tile=0xaf9e9a,cream=0xfffaeb,plaster=0xf6efde,clay=0xbf6044
const step=2.95,shoulder=4.38,back=-3.87

// The original spandrels rely on two-sided rendering. Extrude a closed
// counterclockwise profile so the soffit and both elevations face outwards.
function arch(b,u,spring,v,r,half,top,depth,color){
  const profile=[[u-half,top],[u-half,spring]]
  for(let i=0;i<=14;i++){
    const a=i*Math.PI/14
    profile.push([u-r*Math.cos(a),spring+r*Math.sin(a)])
  }
  profile.push([u+half,spring],[u+half,top])
  b.poly(profile,v,depth,color)
}

// Tall divided lights in the Lapa and paired French windows on the wings
// have shallow curved heads. The white muntins follow the curve at the top.
function archedWindow(b,u,y,v,w,h,church=false){
  const r=w/2,rise=church ? .22 : .125,head=y+h-rise,trim=church ? .19 : .115
  const frame=church?cut:granite
  const glass=church?0x656772:0x596a70
  b.panel(u,(head+y)/2,v,w,head-y,[glass,glass,0x818b93,0x818b93])
  b.disc(u,head,v,r,0x818b93,10,rise,0,Math.PI)
  for(const s of both){
    b.box(u+s*(r+trim/2),(head+y)/2,v,trim,head-y,.18,frame)
    b.panel(u+s*(r-.04),(head+y)/2,v+.018,.08,head-y,cream)
  }
  b.arc(u,head,v,r,trim,.18,frame,10,rise)
  b.arc(u,head,v+.028,r-.068,.068,.035,cream,10,rise-.068)
  b.box(u,y-.04,v,w+trim*3,.13,.26,cut)
  const n=church?7:2
  for(let j=1;j<n;j++){
    const t=j*2/n-1,H=head+rise*Math.sqrt(1-t*t)-y
    b.panel(u+t*r,y+H/2,v+.025,church ? .032 : .073,H,cream)
  }
  if(church){
    for(let i=0;i<=11;i++) b.panel(u,y+(head-y)*i/11,v+.032,w,i===3 ? .07 : .038,cream)
    b.arc(u,head,v+.022,r+trim+.04,.07,.14,cut,10,rise+trim+.04)
  }else{
    b.panel(u,head-.51,v+.032,w,.091,cream)
    b.panel(u,y+1.23,v+.032,w,.044,cream)
  }
}

function wing(b,s){
  const mid=s*(shoulder+4*step),width=8*step
  // Continuous stone balcony, metal guard and parapet behind the cornice.
  b.box(mid,5.61,.305,width,.235,1.04,base)
  b.box(mid,5.76,.325,width,.105,1.11,granite)
  for(const y of [5.92,6.52,6.68]) b.box(mid,y,.795,width,.043,.045,iron)
  b.box(mid,9.97,.075,width,.22,.46,base)
  b.box(mid,10.15,.095,width,.15,.61,granite)
  b.box(mid,10.52,-.092,width,.61,.364,s<0?granite:base)
  b.box(mid,10.855,-.092,width,.075,.446,cut)
  for(let i=0;i<8;i++){
    const u=s*(shoulder+(i+.5)*step)
    arch(b,u,3.38,-.375,1.18,step/2,5.57,.89,tile)
    b.arc(u,3.38,.074,1.18,.138,.139,granite,14)
    b.arc(u,3.38,.12,1.303,.042,.098,cut,14)
    archedWindow(b,u,5.93,.115,1.31,3.28)
    // Alternate small pale tiles on a muted red field. Omit tiles behind
    // the glazing and inside the arches, keeping a single vertex-colour mesh.
    const pitch=step/20
    for(let j=0;j<20;j++){
      const dx=(j-9.5)*pitch
      for(let k=j%2;k<43;k+=2){
        const h=3.38+(k+.5)*pitch
        if(h<5.55?Math.hypot(dx,h-3.38)<1.405:h<5.84||(Math.abs(dx)<.77&&h<9.36)) continue
        b.panel(u+dx,h,.077,pitch,pitch,0xcec1b6)
      }
    }
    for(let j=0;j<16;j++){
      const a=u+(j-7.5)*step/16
      b.box(a,6.24,.794,j%4===0 ? .046 : .027,.88,.031,iron)
      if(j%2===0) b.panel(a,6.23,.816,.075,.146,iron)
    }
    // Glazing closes the back of the gallery. No lettering or room beyond.
    b.box(u,2.01,back+.023,2.74,4.14,.085,0x433d38)
    const glass=s<0?0x364950:0x354849
    b.panel(u,2.025,back+.072,2.56,3.57,[glass,glass,0x779096,0x779096])
    b.panel(u,.437,back+.079,2.57,.422,0x473b32)
    b.box(u,.689,back+.096,2.63,.068,.071,0x9d7953)
    for(const a of [-.64,0,.64]) b.box(u+a,2.02,back+.094,.062,3.58,.075,0x272d2d)
    b.box(u,3.09,back+.092,2.62,.078,.09,0x272d2d)
    b.box(u,4.23,back+.056,2.82,.375,.182,s<0?0x275048:0x5b3930)
    b.box(u,4.477,back+.075,2.91,.094,.245,granite)
    if(i%2===0){
      b.cyl(u,5.092,-2.28,.018,.018,.905,iron,6)
      b.cyl(u,4.611,-2.28,.078,.203,.151,iron,8)
      b.ell(u,4.472,-2.28,.146,.168,.146,0xffdb9c,8,4)
    }
  }
}

// Level stone flags stop at the arcade face. The terrain is continuous here,
// within 1 cm of the site datum, so this thin finish needs no walking step.
function gallery(b){
  b.box(0,-.021,-1.769,56.12,.084,4.05,base)
  for(let i=0;i<57;i++) for(let j=0;j<5;j++){
    const u=(i-28.5)*.984,v=-3.782+j*.805
    const shade=[0xc9bbab,0xcac0b1,0xc9bdaf][(i+j*j)%3]
    b.face([u,.024,v],[u,.024,v+.794],[u+.972,.024,v+.794],[u+.972,.024,v],shade)
  }
  b.box(0,5.538,-2.341,56.3,.105,3.051,plaster)
  for(const s of both) for(let j=0;j<8;j++){
    const u=s*(shoulder+j*step)
    b.in(u,0,-2.335,Math.PI/2,()=>arch(b,0,3.399,0,1.439,1.557,5.508,.24,granite))
  }
}

function urn(b,x,y,z,size=1){
  b.lathe(x,y,z,[[0,.25],[.13,.25],[.29,.135],[.51,.241],[.69,.216],[.76,.144],[.84,.218],[1.08,.03]]
    .map(([h,r])=>[h*size,r*size]),granite,8)
}

function church(b){
  // The three passages share the covered walk. Only the doors at its back
  // are closed, leaving the view from one café to the other uninterrupted.
  for(const i of [-1,0,1]){
    const u=i*2.99,r=i?1.005:1.236,w=i?1.46:2.08
    arch(b,u,3.54,-.185,r,i?1.39:1.60,5.64,1.53,ashlar)
    b.arc(u,3.54,.609,r,.153,.156,cut,14)
    b.arc(u,3.54,.643,r+.155,.047,.165,granite,14)
    archedWindow(b,u,6.14,.656,i?1.46:1.69,i?3.84:4.15,true)
    b.box(u,5.81,.693,w+.27,.151,.328,granite)
    b.box(u,2.13,back+.052,w+.36,4.36,.18,base)
    for(const s of both){
      const a=u+s*w/4
      b.box(a,2.03,back+.15,w/2-.022,4.1,.063,0x56372b)
      for(const h of [.73,1.875,3.237]){
        b.panel(a,h,back+.191,w/2-.164,h>3?1.23:.941,0x382a26)
        b.panel(a,h,back+.199,w/2-.25,h>3?1.136:.846,0x6a4836)
      }
      b.ell(u+s*.134,1.16,back+.245,.05,.058,.052,0xb39352,6,3)
    }
  }
  for(const s of both) for(const offset of [1.60,shoulder]){
    const u=s*offset
    b.box(u,8.29,.621,.505,5.67,.393,ashlar)
    b.box(u,8.55,.833,.37,4.466,.059,granite)
    cap(b,u,10.82,.695,.596,.455,cut)
    b.box(u,5.474,.707,.65,.131,.5,granite)
    for(let i=1;i<=5;i++) b.panel(u,1.14+i*.68,.786,.65,.021,base)
    for(let i=0;i<7;i++) b.panel(u,6.511+i*.68,.869,.37,.017,base)
  }
  b.box(0,5.47,.615,9.43,.107,.316,cut)
  b.box(0,11.01,.636,9.5,.15,.551,granite)
  b.box(0,11.23,.712,3.22,.21,.56,cut)
  // A concave cornice rises to the cross. Its silhouette and the profile
  // of the gable use the same samples, including the two lower shoulders.
  const slope=[[4.78,11.24],[4.36,11.53],[3.58,11.8],[2.5,12.27],[1.52,12.83],[.67,13.47],[0,14.22]]
  const gable=[...slope,...slope.slice(0,-1).reverse().map(([u,h])=>[-u,h])]
  b.poly([[-4.78,11.01],[4.78,11.01],...gable],-.027,1.324,ashlar)
  for(let i=1;i<gable.length;i++){
    const [a,p]=gable[i-1],[u,h]=gable[i]
    b.beam([a,p,.19],[u,h,.19],.292,1.589,base)
    b.beam([a,p+.11,.204],[u,h+.11,.204],.139,1.707,granite)
    b.beam([a,p-.254,.692],[u,h-.254,.692],.085,.301,cut)
  }
  herald(b,0,12.094,.706,1.21)
  for(const s of both) for(const [u,h] of [slope[1],slope[4]]){
    b.box(s*u,h+.308,.4,.456,.648,.47,ashlar)
    b.box(s*u,h+.617,.4,.561,.122,.56,base)
    urn(b,s*u,h+.68,.4,1.077)
  }
  b.box(0,14.547,.256,.542,.731,.59,granite)
  urn(b,0,14.877,.256,.649)
  cross(b,0,15.46,.256,1.412)
}

function tower(b){
  // The bell hangs in an open square stage, with a white octagonal lantern
  // between the corner pinnacles. The tower is set well back from the street.
  b.in(15.1,0,-15.3,0,()=>{
    b.box(0,13,0,4.71,6.2,4.71,plaster)
    cap(b,0,15.76,0,5.033,5.033,granite)
    for(let i=0;i<4;i++) b.in(0,0,0,i*Math.PI/2,()=>{
      const s=2.355
      for(const a of both){
        b.box(a*1.683,17.675,2.018,1.344,3.35,.674,plaster)
        b.box(a*2.081,15.202,s,.561,9.962,.224,granite)
        b.box(a*1.101,17.685,s,.178,3.342,.197,cut)
        cap(b,a*2.081,19.92,s,.607,.488,granite)
      }
      arch(b,0,19.35,2.018,1.011,s,20.781,.674,plaster)
      b.arc(0,19.35,s,1.011,.18,.214,cut,14)
      balusters(b,0,21.21,2.214,4.217,.881,granite,.513)
      urn(b,2.171,22.17,2.171,1.12)
    })
    b.box(0,16.037,0,4.52,.194,4.52,base)
    bell(b,0,16.532,0,.802)
    b.box(0,18.232,0,2.84,.25,.382,0x533b2c)
    b.cyl(0,19.146,0,.059,.059,3.396,iron,8)
    cap(b,0,20.815,0,5.119,5.119,granite)
    b.box(0,21.16,0,5.475,.152,5.475,base)
    b.cyl(0,22.244,0,1.569,1.569,2.105,plaster,8,0,Math.PI/8)
    for(let i=0;i<8;i++) b.in(0,0,0,i*Math.PI/4,()=>{
      b.box(.592,22.272,1.432,.151,2.141,.135,granite)
      b.panel(0,22.424,1.457,.29,.69,base)
      b.disc(0,22.768,1.457,.145,base,8,.145,0,Math.PI)
    })
    b.lathe(0,23.255,0,[[0,1.708],[.18,1.731],[.38,1.462],[.711,1.329],[1.05,.884],[1.243,.413]],0x716963,8)
    urn(b,0,24.49,0,1.15)
    b.cyl(0,26.045,0,.024,.026,1.106,iron,6)
  })
}

function roofs(b){
  hipRoof(b,-.41,10.06,-14.75,40.86,12.76,2.38,clay)
  hipRoof(b,0,10.015,-7.577,56.59,14.806,1.475,clay)
  // The nave is higher than both wings. A setback attic with five openings
  // stands over the southern end. The opposite parapet screens a low canopy.
  b.box(0,11.38,-9.873,8.94,2.88,18.86,ashlar)
  hipRoof(b,0,12.735,-9.939,9.112,19.159,1.712,clay)
  b.box(-18.774,11.706,-9.981,17.42,3.713,9.869,plaster)
  b.box(-27.276,11.72,-9.981,.475,3.77,9.89,0x964235)
  for(let i=-2;i<=2;i++){
    const u=-18.51+i*3.436
    b.panel(u,11.862,-5.033,1.265,2.233,0x4b5356)
    b.panel(u,11.862,-5.022,.069,2.25,cream)
    b.panel(u,12.59,-5.011,1.278,.071,cream)
  }
  hipRoof(b,-18.774,13.61,-9.941,17.763,10.348,2.343,0xb85d41)
  b.box(-11.34,14.362,-10.312,.426,2.968,.497,base)
  b.box(-11.34,15.863,-10.312,.532,.13,.603,cut)
  b.box(22.035,11.343,-7.016,11.84,2.435,1.381,0x545353)
  b.box(22.035,12.408,-4.886,11.901,.186,6.176,0x786e62)
  for(let j=0;j<=3;j++) b.box(16.137+3.916*j,11.238,-1.899,.087,2.392,.112,cut)
}

export function arcada({x,z,angle},y){
  const b=new Batch(),blocks=[]
  function solid(u,v,w,d,h,color){
    const ring=[]
    for(const [a,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [px,,pz]=b.xyz(u+a*w/2,0,v+f*d/2)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
    b.box(u,(h-.44)/2,v,w,h+.44,d,color)
  }
  b.in(x,y,z,angle,()=>{
    // Keep the original stepped plan. None of the overhanging upper floor
    // belongs in the collision footprint. Ground continues under all 19 bays.
    solid(0,(back-15.21)/2,56.62,back+15.21,9.96,granite)
    solid(-.412,-18.146,40.877,5.992,10.014,plaster)
    solid(0,back+.076,56.58,.166,.212,base)
    b.box(0,7.757,-1.96,56.607,4.374,4.06,tile)
    b.box(0,8.332,-1.407,9.426,5.384,4.054,ashlar)
    for(const s of both){
      solid(s*28.175,-2.015,.264,3.83,5.675,granite)
      for(let j=1;j<=8;j++){
        const u=s*(shoulder+j*step)
        solid(u,-.319,.768,1.167,.812,base)
        b.box(u,.841,-.319,.801,.104,1.194,cut)
        b.box(u,2.113,-.375,.59,2.556,.89,granite)
        cap(b,u,3.082,-.342,.647,.956,granite)
      }
      for(const u of [s*1.60,s*shoulder]){
        solid(u,-.136,.867,1.898,1.154,base)
        b.box(u,1.184,-.136,.912,.125,1.956,cut)
        b.box(u,2.346,-.185,.77,2.44,1.53,ashlar)
        b.box(u,3.335,.676,.649,4.205,.218,granite)
        cap(b,u,3.259,-.169,.775,1.692,granite)
      }
      wing(b,s)
    }
    gallery(b)
    church(b)
    roofs(b)
    tower(b)
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}
