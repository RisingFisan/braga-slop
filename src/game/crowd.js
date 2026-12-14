import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';

// A distant pedestrian is still simulated by the same walker object, but the
// articulated mesh and its shadow stop drawing beyond the proxy distance. A
// handful of shared instanced silhouettes keep the street populated without
// paying for a skeleton per person. Each outfit pairs colours with a
// hairstyle, a sleeve length and a bag, so the silhouette still resembles the
// walker it stands in for.
const OUTFITS=[
  {shirt:0xe76a54,pants:0x48424a,skin:0xe0a47c,hair:0x382520,shoe:0x342e2b,bag:0x243b52,cut:0},
  {shirt:0x3e7791,pants:0x45556a,skin:0xa56947,hair:0x302423,shoe:0x4f3832,cut:2},
  {shirt:0xdfb363,pants:0x364755,skin:0xf1ba8c,hair:0x8a583e,shoe:0xe4ddca,bag:0x5d6b3f,cut:1},
  {shirt:0x39918c,pants:0xbeb195,skin:0xb5774f,hair:0x312c29,shoe:0x342e2b,cut:7,short:true},
  {shirt:0x5e6592,pants:0x52474a,skin:0xcb8d66,hair:0x917451,shoe:0x4f3832,cut:4},
  {shirt:0x508558,pants:0x5a5770,skin:0x894f37,hair:0x373433,shoe:0x342e2b,bag:0x353942,cut:5},
  {shirt:0xf5ebd7,pants:0x283649,skin:0xe9a876,hair:0x19191b,shoe:0xf7edd9,cut:12,short:true},
  {shirt:0xda383b,pants:0x8c8f98,skin:0xad6d49,hair:0x412822,shoe:0x282932,cut:11,short:true},
  {shirt:0x2f6b3a,pants:0xb7a177,skin:0x60392b,hair:0x19191b,shoe:0x923f31,cut:9},
  {shirt:0x3374b6,pants:0x1f2227,skin:0xf2caaa,hair:0xd4a466,shoe:0xe4ddca,cut:13,short:true},
  {shirt:0xf88f9f,pants:0x36554f,skin:0xcb8d66,hair:0xc64778,shoe:0xcc6c96,cut:8,short:true},
  {shirt:0x292c37,pants:0x4a6fa5,skin:0x875338,hair:0x917451,shoe:0x6a4830,cut:3,bag:0x1d1f23},
  {shirt:0xd6a11c,pants:0x793537,skin:0xb5774f,hair:0x2f4f7a,shoe:0x1f6f8c,cut:6,short:true,bag:0xd98fa0},
  {shirt:0x986bc6,pants:0x2d7a4a,skin:0xe0a47c,hair:0xa34b2c,shoe:0x355292,cut:10,short:true},
  {shirt:0x829e70,pants:0xe7d8c0,skin:0x412822,hair:0x19191b,shoe:0xf98b35,cut:4,bag:0xd7a53a},
  {shirt:0xef7f6a,pants:0x52565f,skin:0xf1ba8c,hair:0xf2f0eb,shoe:0x282932,cut:2,short:true},
];
const POSES=2;
const sides=[-1,1];
const dummy=new T.Object3D();

// The same hairstyles as the wardrobe, reduced to a few rounded forms.
function hair(b,o){
  const h=o.hair,cap=()=>b.ell(0,1.622,.004,.092,.064,.099,h,8,4);
  switch(o.cut){
    case 3: // Cap
      b.ell(0,1.588,-.002,.098,.074,.104,tint(o.shirt,.85),10,5);
      b.ell(0,1.567,-.086,.094,.01,.07,tint(o.shirt,.8),8,3);
      break;
    case 6:b.ell(0,1.6,-.002,.088,.054,.098,tint(o.skin,.9),8,4);break; // Shaved
    case 0: // Tousled
      cap();
      for(let i=0;i<6;i++){
        const a=i*2.39;
        b.ell(Math.cos(a)*.058,1.652+(i%3)*.008,Math.sin(a)*.058-.012,.04,.034,.042,tint(h,.9+(i%3)*.14),6,4);
      }
      break;
    case 1:cap();b.ell(0,1.6,.112,.054,.05,.052,h,7,4);break; // Bun
    case 4:cap();b.ell(0,1.43,.062,.1,.19,.072,h,8,5);break; // Long
    case 5: // Curls
      for(let i=0;i<14;i++){
        const a=i*2.4,f=(i+.5)/14*1.72;
        b.ell(Math.cos(a)*Math.sin(f)*.1,1.628+Math.cos(f)*.076,Math.sin(a)*Math.sin(f)*.102+.018,.036,.036,.038,tint(h,.85+.12*(i%3)),6,4);
      }
      break;
    case 7: // Ponytail
      cap();b.tube([[0,1.59,.096],[.004,1.5,.134],[0,1.4,.128],[0,1.33,.108]],[.022,.03,.026,.01],h,6);
      break;
    case 8: // Braids
      cap();
      for(const s of sides)b.tube([[s*.075,1.585,.05],[s*.09,1.47,.078],[s*.084,1.36,.078]],[.02,.021,.011],h,5);
      break;
    case 9:b.ell(0,1.648,.012,.116,.108,.12,h,10,6);break; // Afro
    case 10: // Mohawk
      b.ell(0,1.6,-.002,.088,.054,.098,tint(o.skin,.85),8,4);
      for(const [y,z,hh] of [[1.658,-.062,.04],[1.7,0,.058],[1.672,.06,.044]])b.ell(0,y,z,.021,hh,.036,h,6,4);
      break;
    case 11: // Pigtails
      cap();
      for(const s of sides)b.tube([[s*.09,1.6,.012],[s*.132,1.5,.042],[s*.142,1.4,.044]],[.022,.03,.011],h,5);
      break;
    case 12: // Bob: a curtain that opens around the face
      cap();
      b.loft([[1.39,.101,.104,.014],[1.49,.103,.106,.012],[1.575,.096,.102,.01]],h,10,.9,
        a=>Math.abs(Math.atan2(Math.sin(a-Math.PI),Math.cos(a-Math.PI)))<.95);
      break;
    default:cap();b.ell(-.022,1.655,-.018,.082,.034,.084,tint(h,1.14),8,4); // Side part and short
  }
}
function body(b,o,pose){
  const step=pose?1:-1,{skin,shirt,pants,shoe,bag}=o,arm=o.short?skin:shirt;
  // Contact shadow, then a soft tapered body in the proportions of the rig.
  b.ell(0,.012,0,.27,.006,.17,0x1c2226,10,3);
  for(const s of sides){
    const z=-s*.11*step;
    b.tube([[s*.085,.87,0],[s*.096,.47,.012],[s*.105,.1,z]],[.09,.074,.058],pants,8);
    b.ell(s*.105,.052,z-.045,.058,.045,.108,shoe,8,4);
    b.ell(s*.105,.018,z-.05,.062,.012,.112,tint(shoe,.78),8,3);
    // Each arm swings opposite to the leg on the same side.
    const w=s*.1*step;
    b.tube([[s*.192,1.36,0],[s*.214,1.12,w*.6],[s*.234,.9,w]],[.074,.06,.047],arm,8);
    if(o.short)b.tube([[s*.192,1.365,0],[s*.204,1.22,w*.36]],[.082,.069],shirt,8);
    b.ell(s*.237,.868,w,.035,.047,.031,skin,6,4);
  }
  b.loft([
    [.83,.172,.116,.004],[.95,.192,.122,.004],[1.08,.18,.12,.01],[1.24,.2,.13,.012],
    [1.35,.215,.13,.01],[1.41,.196,.118,.012],[1.455,.108,.088,.012]
  ],shirt,12,.86);
  if(bag){
    b.ell(0,1.14,.172,.108,.138,.058,bag,8,5);
    b.ell(0,1.07,.212,.096,.072,.02,tint(bag,1.2),7,4);
  }
  b.cyl(0,1.465,0,.043,.049,.08,skin,8);
  b.ell(0,1.555,-.004,.089,.108,.088,skin,10,6);
  hair(b,o);
}

function tone(a,b){
  const ar=a>>16&255,ag=a>>8&255,ab=a&255;
  const br=b>>16&255,bg=b>>8&255,bb=b&255;
  return (ar-br)**2+(ag-bg)**2+(ab-bb)**2;
}
// The closest outfit by clothing colours. A different hairstyle costs about
// as much as a clearly different shirt, so the cut usually wins.
function outfitFor(colors){
  if(!colors)return 0;
  let best=0,score=Infinity;
  for(let i=0;i<OUTFITS.length;i++){
    const o=OUTFITS[i];
    const s=tone(colors.shirt,o.shirt)*2.2+tone(colors.pants,o.pants)+
      tone(colors.hair,o.hair)*.3+tone(colors.skin,o.skin)*.25+(o.cut===colors.cut?0:6000);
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
