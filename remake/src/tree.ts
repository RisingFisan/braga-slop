import {Color,Vector3} from 'three'
import {Finish} from '../sites/finishes.mjs'

const turn=Math.PI*2
// Species from the Câmara Municipal's Guia Verde de Braga, pp. 62–66.
// The silhouettes and dimensions are stylised estimates.
const forms={
  plane:        {wood:0x998969,leaf:0x6e8849,height:8.28,width:1,   fork:3.18},
  elm:          {wood:0x76604d,leaf:0x5b7f4a,height:8.66,width:.96, fork:3.03},
  linden:       {wood:0x71624e,leaf:0x778f4c,height:8.49,width:.87, fork:2.99},
  oak:          {wood:0x6d5542,leaf:0x557443,height:7.91,width:1,   fork:2.98},
  chestnut:     {wood:0x756451,leaf:0x698343,height:8.68,width:.88, fork:3.14},
  horseChestnut:{wood:0x715b46,leaf:0x527b48,height:8.25,width:.98, fork:3.22},
  pine:         {wood:0x795340,leaf:0x45684b,height:9.84,width:1,   fork:3.28},
  stonePine:    {wood:0x815e47,leaf:0x526e4a,height:8.36,width:1,   fork:4.29},
  willow:       {wood:0x72604c,leaf:0x799465,height:7.92,width:1,   fork:3.13},
  orange:       {wood:0x67503f,leaf:0x457647,height:6.35,width:.72, fork:3.21},
}
export type TreeKind=keyof typeof forms

// Horizontal reach and rise from the main fork, followed by the distance
// of the upper branches from the leader and the depth of the crown.
const round={reach:1.57,rise:1.7,upper:1.03,drop:2.06,depth:1.45,tip:1.23}
const crowns:Partial<Record<TreeKind,typeof round & {lowerDepth?:number}>>={
  elm:{...round,reach:1.36,rise:2.18,upper:1.4},
  linden:{...round,upper:.65,tip:1.49},
  horseChestnut:{...round,lowerDepth:1.31},
  stonePine:{...round,reach:1.8,rise:2.16,lowerDepth:.84,drop:1.11,depth:.9,tip:.77},
  willow:{...round,rise:2.45},
  orange:{reach:1.18,rise:1.24,lowerDepth:.88,upper:.72,drop:1.29,depth:.99,tip:.98},
}
const street:TreeKind[]=['plane','elm','linden','plane','horseChestnut','linden','oak','elm']
const grove:TreeKind[]=['oak','pine','oak','chestnut','stonePine','oak','pine','chestnut']
export const treeSpecies:readonly (TreeKind|'pollard')[]=['plane','elm','linden','oak','chestnut','horseChestnut','pine','stonePine','willow','orange','pollard']
const models=new Map<string,ReturnType<typeof grow>>()

export function treeVariant(seed:number,pruned:boolean,woodland:boolean,species?:TreeKind):number{
  const hash=Math.imul(seed,0x9e3779b1)>>>0
  const kind=pruned?'pollard':species??(woodland?grove:street)[hash>>>29]!
  const variant=(hash>>>23)&7
  return (treeSpecies.indexOf(kind)<<3)|variant
}
export function isPineVariant(id:number){
  return treeSpecies[id>>>3]==='pine'
}
export function treeByVariant(id:number){
  const species=treeSpecies[id>>>3]??'plane'
  const variant=id&7
  const pruned=species==='pollard'
  const kind:TreeKind=pruned?'plane':species
  const key=(pruned?'pollard':kind)+variant
  let mesh=models.get(key)
  if(!mesh){
    mesh=grow(variant,kind,pruned)
    models.set(key,mesh)
  }
  return mesh
}

// Local, shared geometry. The scenery pass applies each placement's rotation
// and scale. Bound the worker cache even after travelling across the whole city.
export function tree(seed:number,pruned:boolean,woodland:boolean,species?:TreeKind){
  const hash=Math.imul(seed,0x9e3779b1)>>>0
  const kind=pruned?'plane':species??(woodland?grove:street)[hash>>>29]!
  const variant=(hash>>>23)&7
  const key=(pruned?'pollard':kind)+variant
  let mesh=models.get(key)
  if(!mesh){
    mesh=grow(variant,kind,pruned)
    models.set(key,mesh)
  }
  return mesh
}

function grow(key:number,kind:TreeKind,pruned:boolean){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],tags:number[]=[]
  const form=forms[kind]
  let state=Math.imul(key+form.leaf,0x85ebca6b)
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const pine=kind==='pine',umbrella=kind==='stonePine',willow=kind==='willow'
  const orange=kind==='orange',elm=kind==='elm',oak=kind==='oak'
  const phase=random()*turn
  const wood=new Color(form.wood)
  const leaf=new Color(form.leaf).offsetHSL((random()-.5)*.034,0,(random()-.5)*.049)
  const fruit=new Color(0xe98e28)
  const width=pruned?.54:form.width*(.93+.09*random())
  const fork=(pruned?3.51:form.fork)+.19*random()
  const height=form.height+(random()-.5)*(pine?1.54:.63)
  const lean=(random()-.5)*(oak?.42:.23)
  function vertex(p:Vector3,shade:number,color=leaf){
    positions.push(p.x,p.y,p.z)
    colors.push(color.r*shade,color.g*shade,color.b*shade)
    return tags.push(color===leaf?Finish.foliage:color===wood?Finish.bark:Finish.plain)-1
  }
  function band(low:number,high:number,n:number){
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      indices.push(low+i,high+i,low+j,low+j,high+i,high+j)
    }
  }
  function cap(ring:number,point:number,n:number,top:boolean){
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      indices.push(point,ring+(top?j:i),ring+(top?i:j))
    }
  }

  // Alternate broad roots and deep flutes in the same continuous trunk.
  // The flare tapers to the collision radius just above the paving.
  const joint=new Vector3(lean,fork,-lean*.7)
  const leader=new Vector3(-lean,pine?height-1.3:fork+1.49,lean)
  const roots=Array.from({length:8},(_,i)=>i%2?.16+.08*random():.014*random())
  function trunk(p:Vector3,r:number,flare:number,shade:number){
    const start=tags.length
    for(let i=0;i<8;i++){
      const a=i*turn/8+phase,radius=r+flare*roots[i]!
      vertex(new Vector3(p.x+radius*Math.cos(a),p.y,p.z+radius*Math.sin(a)),
        shade*(i%2?1.12:.84),wood)
    }
    if(start) band(start-8,start,8)
  }
  trunk(new Vector3(0,-.23,0),.24,1,.56)
  trunk(new Vector3(0,.085,0),.23,.9,.72)
  trunk(new Vector3(0,.53,0),.205,.18,1)
  trunk(new Vector3(-lean*.4,1.56,lean*.33),.188,.02,1.04)
  trunk(joint,.155,0,.91)
  trunk(leader,pine?.054:.097,0,.74)
  cap(tags.length-8,vertex(new Vector3(0,pine?height-.45:height-1.14,0),.68,wood),8,true)

  // Tapered bends and their smaller forks. Keep the two cross sections
  // perpendicular to the overall growth direction, including low pine limbs.
  function limb(a:Vector3,b:Vector3,c:Vector3,r:number,n:number){
    const axis=c.clone().sub(a).normalize()
    const side=new Vector3(-axis.z,0,axis.x).normalize()
    const up=axis.clone().cross(side)
    const base=tags.length
    for(const p of [a,b]) for(let i=0;i<n;i++){
      const angle=i*turn/n,radius=p===a?r:r*.58
      vertex(p.clone().addScaledVector(side,radius*Math.sin(angle))
        .addScaledVector(up,radius*Math.cos(angle)),.71+.28*random(),wood)
    }
    band(base,base+n,n)
    cap(base+n,vertex(c,.73,wood),n,true)
  }

  // Stagger the rings to round the shoulder of each mass. Sharing vertices
  // across the seam lets the cell's normal pass smooth the foliage. Smaller
  // off-centre clusters break up the outline of each broadleaf crown.
  function leaves(p:Vector3,angle:number,r:number,h:number,tone:number){
    const base=tags.length,start=random()*turn
    const dx=Math.cos(angle),dz=Math.sin(angle)
    const reach=width*r
    function at(a:number,d:number,y:number){
      const bend=(pine?-.28:elm?.31:.09)*y
      return new Vector3(p.x+reach*(Math.cos(a)*d+dx*bend),p.y+h*y,
        p.z+reach*(Math.sin(a)*d+dz*bend))
    }
    for(let row=-1;row<=1;row++) for(let i=0;i<5;i++){
      const a=start+turn*(i+row*.46)/5
      const d=(row===0?.91:.64)+.21*random()-(pine?.14*row:0)
      const y=row*.64+(random()-.5)*.27
      vertex(at(a,d,y),tone*(.71+.245*row+.32*random()))
    }
    band(base,base+5,5)
    band(base+5,base+10,5)
    cap(base,vertex(at(angle,0,-.92),tone*.49),5,false)
    cap(base+10,vertex(at(angle,.12,1),tone*1.38),5,true)
    if(!willow&&!pine&&!orange){
      const a=angle+(random()-.5)*1.7,t=random()*.7-.53,size=.42+.17*random()
      const origin=at(a,.78,t),off=tags.length
      for(const row of [-1,1]) for(let i=0;i<4;i++){
        const side=a+(i+row*.23)*turn/4,d=size*reach*(.84+.24*random())
        vertex(new Vector3(origin.x+d*Math.cos(side),origin.y+h*size*row*.47,
          origin.z+d*Math.sin(side)),tone*((row<0?.59:.96)+random()*.32))
      }
      band(off,off+4,4)
      cap(off,vertex(origin.clone().setY(origin.y-h*size*.92),tone*.63),4,false)
      cap(off+4,vertex(origin.clone().setY(origin.y+h*size*.98),tone*1.27),4,true)
    }

    // Keep ordinary crowns closed. The shared cutouts supply individual
    // leaves up close. Only the willow has long hanging branches in silhouette.
    if(willow) for(let i=0;i<7;i++){
      const a=angle+(i-3.25+random()*.5)*4.16/7
      const shade=tone*((i%2?1.02:.8)+.22*random()),span=.11+random()*.09
      const root=vertex(at(a,.58,.42),shade*.78)
      // Even a small mapped tree (scale .78) clears 2.8 m over a path.
      const drop=Math.min(p.y-3.6-.42*random(),1.38+random()*1.53)/h
      vertex(at(a+span,.95,-.22),shade)
      vertex(at(a-span,.93,-.33),shade*.89)
      vertex(at(a+span*.49,1.1,-.69*drop),shade*.86)
      vertex(at(a-span*.48,1.06,-.81*drop),shade*.69)
      vertex(at(a+.02,1.13,-drop),shade*.75)
      indices.push(root,root+1,root+2,root+1,root+3,root+2,
        root+2,root+3,root+4,root+3,root+5,root+4)
    }
    if(orange&&p.y<fork+1.63){
      for(let i=0;i<2;i++){
        const q=new Vector3().fromArray(positions,(base+i*2)*3)
        const ring=tags.length
        for(let j=0;j<4;j++) vertex(new Vector3(q.x+.064*Math.cos(j*turn/4),q.y-.04,
          q.z+.064*Math.sin(j*turn/4)),1,fruit)
        cap(ring,vertex(q.clone().setY(q.y+.027),1.2,fruit),4,true)
        cap(ring,vertex(q.clone().setY(q.y-.107),.73,fruit),4,false)
      }
    }
  }

  function branch(a:number,d:number,y:number){
    return new Vector3(Math.cos(a)*d*width,y,Math.sin(a)*d*width)
  }
  if(pine){
    // Separate, down-swept whorls spiral around a single tall leader.
    for(let i=0;i<11;i++){
      const t=i/11,a=phase+i*2.4+.23*random()
      const y=fork+1.24+t*(height-fork-2.27)
      const r=1.31-.8*t
      const p=branch(a,r*.79,y)
      const root=joint.clone().lerp(leader,(y+.18-fork)/(leader.y-fork))
      limb(root,branch(a+.14,r*.51,y-.19),p,.081-.043*t,3)
      leaves(p,a,r,.88+.2*random(),.8+.34*t)
    }
    leaves(branch(phase,0,height-.92),phase,.58,.92,1.18)
  }else{
    // Long upright elm forks flare into a vase. Oaks divide earlier, with
    // crooked, spreading limbs. Stone pines carry a high, flat parasol.
    const crown=crowns[kind]??round
    const bottom=fork+(pruned?1.83:crown.rise)
    const depth=pruned?1.07:crowns[kind]?.lowerDepth
    const arms=orange||willow||elm||kind==='chestnut'?4:5
    for(let i=0;i<arms;i++){
      const a=phase+i*turn/arms+.28*random()
      const y=bottom+(oak?.99:orange||umbrella?.35:.74)*random()
      const d=crown.reach+.26*random()
      const p=branch(a,d,y)
      const root=joint.clone().lerp(leader,(oak?.42:.18)*random())
      const elbow=branch(a-(oak?.52:.17),d*(elm?.43:.62),root.y+(y-root.y)*(.2+.21*random()))
      const twig=branch(a+.39,d*.91,y-(orange?.5:1.04))
      limb(root,elbow,p,oak?.137:.117,4)
      limb(elbow,twig,branch(a+.46,d+.34,y-.28),.064,3)
      limb(twig,branch(a+.56,d+.07,y-(orange?.36:.84)),branch(a+.69,d+.16,y-.29),.027,3)
      const h=depth??.95+.27*random()
      leaves(p,a,(orange?1.06:1.16)+.14*random(),h,.82+.23*random())
    }
    const high=elm||kind==='chestnut'?4:3
    for(let i=0;i<high;i++){
      const a=phase+(i+.34)*turn/high
      const d=crown.upper+.23*random(),y=height-crown.drop-.22*random()
      leaves(branch(a,d,y),a,(orange?1:1.33)+.21*random(),crown.depth,1+.19*random())
    }
    leaves(branch(phase,.3,height-crown.tip),phase,kind==='linden'?1.07:1.42,crown.tip,1.19)
  }
  return {positions,colors,indices,masonry:new Uint8Array(tags)}
}
