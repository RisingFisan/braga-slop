import * as T from 'three';
import {Batch} from '../render/geometry.js';

// A distant pedestrian is still simulated by the same walker object, but the
// articulated mesh and its shadow stop drawing beyond the proxy distance. A
// handful of shared instanced silhouettes keep the street populated without
// paying for a skeleton per person.
const OUTFITS=[
  {shirt:0xe76a54,pants:0x48424a,skin:0xe0a47c,hair:0x382520,shoe:0x342e2b,bag:0x243b52},
  {shirt:0x3e7791,pants:0x45556a,skin:0xa56947,hair:0x302423,shoe:0x4f3832},
  {shirt:0xdfb363,pants:0x364755,skin:0xf1ba8c,hair:0x8a583e,shoe:0xe4ddca,bag:0x5d6b3f},
  {shirt:0x39918c,pants:0xbeb195,skin:0xb5774f,hair:0x312c29,shoe:0x342e2b},
  {shirt:0x5e6592,pants:0x52474a,skin:0xcb8d66,hair:0x917451,shoe:0x4f3832},
  {shirt:0x508558,pants:0x5a5770,skin:0x894f37,hair:0x373433,shoe:0x342e2b,bag:0x353942},
];
const POSES=2;
const dummy=new T.Object3D();

function body(b,o,pose){
  const step=pose?1:-1;
  // Contact shadow, shoes and a relaxed walking stride.
  b.ell(0,.012,0,.27,.006,.17,0x1c2226,10,3);
  b.beam([-.085,.8,0],[-.105,.08,.11*step],.115,.105,o.pants);
  b.beam([.085,.8,0],[.105,.08,-.11*step],.115,.105,o.pants);
  b.box(-.105,.045,.11*step,.135,.07,.22,o.shoe);
  b.box(.105,.045,-.11*step,.135,.07,.22,o.shoe);
  b.ell(0,.84,0,.16,.095,.105,o.pants,9,5);
  b.ell(0,1.1,0,.205,.275,.12,o.shirt,10,6);
  b.ell(0,1.3,0,.215,.06,.11,o.shirt,9,5);
  if(o.bag)b.box(0,1.12,.15,.21,.27,.08,o.bag);
  b.beam([-.19,1.3,0],[-.235,.9,-.1*step],.08,.08,o.shirt);
  b.beam([.19,1.3,0],[.235,.9,.1*step],.08,.08,o.shirt);
  b.ell(-.238,.87,-.1*step,.035,.045,.032,o.skin,6,4);
  b.ell(.238,.87,.1*step,.035,.045,.032,o.skin,6,4);
  b.cyl(0,1.36,0,.045,.05,.08,o.skin,7);
  b.ell(0,1.52,0,.095,.115,.09,o.skin,10,6);
  b.ell(0,1.58,.012,.101,.075,.097,o.hair,9,5);
}

function tone(a,b){
  const ar=a>>16&255,ag=a>>8&255,ab=a&255;
  const br=b>>16&255,bg=b>>8&255,bb=b&255;
  return (ar-br)**2+(ag-bg)**2+(ab-bb)**2;
}

function outfitFor(colors){
  if(!colors)return 0;
  let best=0,score=Infinity;
  for(let i=0;i<OUTFITS.length;i++){
    const o=OUTFITS[i];
    const s=tone(colors.shirt,o.shirt)*2.2+tone(colors.pants,o.pants)+
      tone(colors.hair,o.hair)*.3+tone(colors.skin,o.skin)*.25;
    if(s<score){score=s;best=i}
  }
  return best;
}

export class Crowd{
  constructor(material,capacity=160){
    this.capacity=Math.max(1,capacity);
    this.group=new T.Group();
    this.group.name='crowd-proxies';
    this.group.visible=false;
    this.meshes=[];
    const mat=material?._instanced||material;
    for(const o of OUTFITS)for(let pose=0;pose<POSES;pose++){
      const b=new Batch();
      body(b,o,pose);
      const mesh=new T.InstancedMesh(b.build(),mat,this.capacity);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      mesh.castShadow=false;
      mesh.receiveShadow=false;
      mesh.count=0;
      mesh.visible=false;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
  }
  variant(walker){
    return outfitFor(walker.colors)*POSES+(walker.phase<.5?0:1);
  }
  update(people){
    for(const mesh of this.meshes)mesh.count=0;
    let any=false;
    for(const p of people){
      if(!p.root.visible||!p.far||p.proxyVariant===undefined)continue;
      const mesh=this.meshes[p.proxyVariant];
      if(mesh.count>=this.capacity)continue;
      dummy.position.set(p.x,p.proxyY||0,p.z);
      dummy.rotation.set(0,-p.a,0);
      dummy.scale.setScalar(p.body.root.scale.x);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count++,dummy.matrix);
      any=true;
    }
    for(const mesh of this.meshes){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
    this.group.visible=any;
  }
  clear(){
    for(const mesh of this.meshes){mesh.count=0;mesh.visible=false}
    this.group.visible=false;
  }
}
