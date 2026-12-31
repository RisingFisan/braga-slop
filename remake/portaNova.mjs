// Adapt the gateway from src/landmarks/landmarks.js without registering the
// original district, its street furniture or its atlas materials.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {stone,light,dark,iron,gilt,both,cap,archRim,herald} from '../src/scenery/architecture.js'
import {plinthCap,statue} from './sculpture.mjs'
import {landmarkMesh} from './masonry.mjs'
import {TAU} from '../src/core/math.js'

export function portaNova({x,z,angle},y){
  const b=new Batch(),blocks=[]
  b.in(x,y,z,angle,()=>{
    const r=2.076,spring=4.64,top=7.76
    const baseWidth=1.54,baseCentre=2.82,columnDepth=.41,face=1.135
    const inner=baseCentre-baseWidth/2,outer=baseCentre+baseWidth/2,depth=face+columnDepth/2
    for(let s of both){
      // Include the projecting columns, leaving the central passage open.
      const ring=[]
      for(const [u,v] of [[inner,-depth],[outer,-depth],[outer,depth],[inner,depth]]){
        const [px,,pz]=b.xyz(s*u,0,v)
        ring.push(px,pz)
      }
      blocks.push({rings:[ring]})
      b.box(s*2.83,top*.5-.24,0,1.52,top+.48,2.24,stone,S.granite,2.69);
      b.box(s*baseCentre,.548,0,baseWidth,1.25,2.54,dark,S.ashlar);
      b.box(s*2.855,1.24,0,1.55,.18,2.54,light);
      for(let f of both){
        const d=face*f;
        for(let off of [-.32,.30]){
          b.box(s*2.884+off,4.282,d,.424,5.78,columnDepth,stone,S.stone,1.92);
          b.box(s*2.884+off,1.587,d,.53,.27,.54,dark);
          b.box(s*2.884+off,1.764,d,.52,.094,.515,light);
          b.box(s*2.884+off,6.937,d,.514,.237,.558,dark);
          b.box(s*2.884+off,7.089,d,.586,.14,.622,light);
          b.box(s*2.884+off,7.219,d,.643,.15,.677,stone);
        }
        b.box(s*2.128,2.345,d,.159,4.64,.177,light,S.stone);
        b.box(s*2.174,4.608,d,.452,.173,.266,light);
        b.box(s*2.295,4.43,d,.3,.108,.122,dark);
      }
    }
    // The original spandrel assumes a double-sided material. Extrude a
    // closed profile so both approaches work with back-face culling.
    const profile=[[-r,top],[r,top]]
    for(let i=0;i<=24;i++){
      const a=i*Math.PI/24
      profile.push([r*Math.cos(a),spring+r*Math.sin(a)])
    }
    b.poly(profile.reverse(),0,2.241,stone,S.granite)
    for(let f of both){
      b.in(0,0,0,f>0?0:Math.PI,()=>{
        archRim(b,0,spring,1.177,r,.204,.172,light,21);
        b.arc(0,spring,1.231,r+.20,.071,.104,dark,27);
        b.arc(0,spring,1.259,r-.048,.069,.112,stone,30);
        b.poly([[-.129,6.52],[-.237,7.26],[.237,7.26],[.129,6.52]],1.261,.235,light);
        b.box(0,7.46,1.251,7.28,.157,.56,dark);
        b.box(0,7.604,1.272,7.52,.111,.617,light);
        b.box(0,7.721,1.265,7.44,.137,.606,stone);
        for(let s of both) {
          b.box(s*2.793,7.83,1.281,1.82,.182,.71,light);
          b.poly([[s*3.59,7.91],[s*1.53,7.91],[s*1.43,8.747]],1.171,.61,stone,S.stone);
          b.beam([s*3.59,7.934,1.219],[s*1.383,8.87,1.219],.128,.831,light);
          b.beam([s*3.38,7.921,1.49],[s*1.42,8.726,1.49],.093,.167,dark);
          b.arc(s*1.268,8.906,1.298,.422,.114,.216,stone,11,.497,Math.PI,TAU);
        }
        b.poly([[-1.27,7.749],[-1.17,8.14],[-.882,8.68],[-.93,9.37],[0,9.95],[.93,9.37],[.882,8.68],[1.17,8.14],[1.27,7.749]],1.038,.71,stone,S.granite);
        b.beam([-1.183,9.317,1.262],[0,9.992,1.262],.169,.651,light);
        b.beam([1.183,9.317,1.262],[0,9.992,1.262],.169,.651,light);
        herald(b,0,8.63,1.493,1.08);
      });
    }
    b.box(0,7.57,0,7.19,.41,2.56,stone,S.granite);
    b.box(0,8.469,0,1.715,1.943,2.36,stone,S.stone);
    for(let s of both)for(let f of both){
      b.box(s*2.89,8.228,f*.964,.714,.572,.71,stone,S.granite);
      cap(b,s*2.89,8.542,f*.964,.817,.755);
      b.cyl(s*2.89,9.747,f*.964,.134,.391,2.055,stone,4,S.stone,Math.PI/4);
      b.ell(s*2.89,10.869,f*.964,.135,.172,.135,light,7,4);
    }
    plinthCap(b,0,9.84,0,1.125,1.265,stone);
    b.box(0,10.458,0,.76,.807,.877,dark,S.granite);
    b.box(0,10.893,0,.928,.165,.986,stone);
    statue(b,0,10.974,0,.914,stone,{detail:'parapet',pose:'staff',turn:.159});
    b.cyl(.217,12.147,.134,.02,.025,2.498,iron,6);
    b.ell(.217,13.43,.134,.056,.139,.058,gilt,6,3);
  });
  // Weathered granite in linear colour space, without the original atlas.
  return landmarkMesh(b,blocks,{gain:.64})
}
