import {LAMP_GRID_GLSL,outdoorLights} from './lampGrid.js';
import * as T from 'three';
import {gunzipSync} from 'fflate';
import {decode} from './scans.js';

// Streams are views of a single immutable offline pack. UV seams share the
// same bind vertex, weights, morphs and normal.
export function readPeople(bytes){
  const n=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
  const {meshes,tiles,shoulders}=JSON.parse(new TextDecoder().decode(bytes.subarray(4,n+4)));
  const at=(Type,start,count)=>new Type(bytes.buffer,bytes.byteOffset+n+4+start,count);
  for(const p of Object.values(meshes)){
    const {N,U,F}=p;
    p.P=at(Int16Array,p.P,N*3);
    p.D=at(Int16Array,p.D,N*3);
    p.Nrm=at(Int8Array,p.Nrm,N*3);
    p.W=at(Uint8Array,p.W,N*4);
    p.B=at(Uint8Array,p.B,N*4);
    p.V=at(Uint16Array,p.V,U*2);
    p.I=at(Uint16Array,p.I,U);
    p.T=at(Uint16Array,p.T,F*3);
    p.M=p.M.map(m=>at(Int8Array,m,N*3));
    if(p.H!=null)p.H=at(Uint8Array,p.H,Math.ceil(meshes.body.F/8));
  }
  const compact={};
  for(const [name,p] of Object.entries(meshes)){
    if(p.L==null)continue; // Full resolution authoring input
    const triangles=at(Uint16Array,p.L,p.LF*3);
    const T=new Uint16Array(triangles.length),remap=new Uint16Array(p.U);
    let U=0;
    for(let i=0;i<triangles.length;i++){
      const index=triangles[i];
      if(!remap[index])remap[index]=++U;
      T[i]=remap[index]-1;
    }
    const I=new Uint16Array(U),V=new Uint16Array(2*U);
    for(let j=0;j<p.U;j++)if(remap[j]){
      const k=remap[j]-1;
      I[k]=p.I[j];V[2*k]=p.V[2*j];V[2*k+1]=p.V[2*j+1];
    }
    const H=p.LH==null?null:at(Uint8Array,p.LH,Math.ceil(meshes.body.LF/8));
    compact[name]={...p,I,T,V,U,F:p.LF,H};
  }
  return {meshes,tiles,compact,shoulders};
}
let library,street,inside;
export const peopleReady=()=>!!library;
async function atlas(fine){
  const image=new Image();
  image.src='data:image/webp;base64,'+(fine?BRAGA_PEOPLE_FINE:BRAGA_PEOPLE_MAP);
  await image.decode();
  const map=new T.Texture(image);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  map.needsUpdate=true;
  map.userData.fine=fine;
  return map;
}
let wantedFine,loading;
export async function peopleQuality(fine){
  wantedFine=fine;
  if(street.map.userData.fine!==fine&&!loading){
    loading=atlas(fine).then(map=>{
      if(wantedFine!==fine)return map.dispose();
      street.map.dispose();
      street.map=inside.map=map;
    }).finally(()=>{loading=null});
  }
  return loading;
}
export async function loadPeople(fine=false){
  const data=readPeople(gunzipSync(decode(BRAGA_PEOPLE)));
  const map=await atlas(fine);
  street=clothMaterial(map,true);
  inside=clothMaterial(map,false);
  library=data;
}
export function roomMaterial(material,fallback){
  return material===street||material===inside?inside:fallback;
}

let streetLights;
export function bindPeopleLights({lampGrid,daylight,outdoor,headlights,travelDir}){
  streetLights={lampGrid,daylight,outdoor,headlights,travelDir};
}

function clothMaterial(map,fog){
  const m=new T.MeshStandardMaterial({map,fog,vertexColors:true,side:T.DoubleSide,roughness:.8,alphaTest:.32});
  m.onBeforeCompile=shader=>{
    const varying='varying vec2 vFinish; varying vec3 vBind; varying vec4 vHose;\n';
    shader.vertexShader='attribute vec2 finish; attribute vec4 hosiery; '+varying+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish; vBind=position; vHose=hosiery;');
    shader.fragmentShader=varying+shader.fragmentShader
      .replace('#include <color_fragment>','')
      .replace('#include <opaque_fragment>',`if(vFinish.y< -2.5&&vFinish.y> -3.5){
          float glint=pow(max(0.,dot(normal,normalize(vec3(.24,.38,1.)))),185.);
          outgoingLight+=vec3(.69,.75,.83)*glint;
        }
        #include <opaque_fragment>`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vFinish.x,vHose.a>.95?.62:.87,hose);')
      .replace('#include <map_fragment>',`#include <map_fragment>
        #include <color_fragment>
        float fabric=vFinish.y;
        float hose=0.;
        if(fabric>0.5){
          vec2 cloth=vec2(vBind.x+vBind.z*.42,vBind.y);
          if(fabric>1.5&&fabric<5.5)cloth.x=atan(vBind.x,-vBind.z)*.15915494;
          float fold=sin(117.*vBind.y+3.*sin(vBind.x*23.+vBind.z*8.));
          float drape=1.-smoothstep(.0,.175,abs(vBind.y-1.064));
          diffuseColor.rgb*=1.+drape*.063*fold;
          vec2 p=cloth*780.;
          float fine=1.-smoothstep(.2,1.5,length(fwidth(p)));
          diffuseColor.rgb*=1.+fine*.065*sin(p.x*3.14)*sin(p.y*3.14);
          vec2 cell=cloth*19.;
          vec2 d=fract(cell)-.5;
          float width=clamp(max(fwidth(cell.x),fwidth(cell.y)),.016,.26);
          float detail=1.-smoothstep(.22,.82,max(fwidth(cell.x),fwidth(cell.y)));
          float printInk=0.;
          if(fabric>1.5&&fabric<2.5)printInk=1.-smoothstep(.02,.02+width,abs(d.x));
          if(fabric>2.5&&fabric<3.5)printInk=.62+.28*sign(d.y)+.24*sign(d.x);
          if(fabric>3.5&&fabric<4.5)printInk=1.-smoothstep(.095,.095+width,length(d));
          if(fabric>4.5&&fabric<5.5){
            float petals=cos(5.*atan(d.y,d.x)+floor(cell.y)*2.)*.065+.17;
            printInk=1.-smoothstep(petals,petals+width,length(d));
          }
          if(fabric>5.5&&fabric<6.5)printInk=smoothstep(.22,.22+width,abs(d.y));
          if(fabric>6.5&&fabric<7.5){
            float seam=abs(fract(vBind.y*12.)-.5);
            diffuseColor.rgb*=.75+.27*smoothstep(0.,.31,seam);
          }
          if(fabric>8.5&&vBind.z<-.08){
            // Raised pouch and double row of stitching on the sweatshirt.
            vec2 delta=vec2(abs(vBind.x),abs(vBind.y-1.035));
            float edge=max(delta.y-.087,delta.x-.104+max(0.,vBind.y-1.013)*.51);
            diffuseColor.rgb*=1.-.24*(1.-smoothstep(.001,.005,abs(edge)))+.055*step(edge,0.);
            float cord=abs(delta.x-.042-.009*sin(vBind.y*30.+sign(vBind.x)));
            if(vBind.y>1.258+.012*sign(vBind.x)&&vBind.y<1.444)
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.66,.58),1.-smoothstep(.001,.004,cord));
          }
          if(fabric>7.5&&fabric<8.5&&vBind.z<-.06){
            float zip=1.-smoothstep(.003,.006,abs(vBind.x));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08),zip*.85);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.78,.70)*sampledDiffuseColor.rgb,printInk*detail*.82);
        }else if(fabric< -4.5){
          float pore=fract(sin(dot(floor(vMapUv*16384.),vec2(23.41,117.7)))*43758.54);
          diffuseColor.rgb*=1.+.037*(pore-.5);
          float density=clamp(-5.-fabric,0.,1.);
          float stubble=fract(sin(dot(floor(vMapUv*11300.),vec2(23.41,117.7)))*43758.54);
          diffuseColor.rgb*=1.+density*.29*(stubble-.5);
          if(vHose.a>0.){
            // Cut the welt in bind space so it stays level even on the
            // simplified legs. Keep both dyes independent across the cut.
            float edge=(vHose.a>.9?1.:vHose.a)-vBind.y;
            float aa=max(.0006,.55*fwidth(edge));
            hose=smoothstep(-aa,aa,edge);
            vec3 yarn=sRGBTransferEOTF(vHose).rgb;
            if(vHose.a>.99){
              // Two counter-wound threads, with a whole number of diamonds
              // per turn. Filter towards the average coverage at distance.
              float calf=smoothstep(.38,.66,vBind.y);
              vec2 radial=vec2(abs(vBind.x)-mix(.102,.088,calf),vBind.z-mix(.022,-.025,calf));
              float turn=atan(radial.x,radial.y)*2.864789; // 18 / (2 pi)
              vec2 net=turn+vBind.y*vec2(34.,-34.);
              vec2 d=abs(fract(net+.5)-.5);
              // Differentiate the angle without the discontinuity where
              // atan wraps, otherwise the filtering draws a vertical seam.
              vec2 gradient=2.864789*vec2(radial.y,-radial.x)/max(.0001,dot(radial,radial));
              vec2 pitch=vec2(34.,-34.);
              vec2 w=clamp(abs(dot(gradient,dFdx(radial))+pitch*dFdx(vBind.y))
                +abs(dot(gradient,dFdy(radial))+pitch*dFdy(vBind.y)),.001,1.);
              vec2 line=clamp((.056-d)/w+.5,vec2(0.),min(vec2(1.),.112/w));
              line=mix(line,vec2(.112),smoothstep(.42,.95,w));
              float coverage=1.-(1.-line.x)*(1.-line.y);
              float toe=max(1.-smoothstep(.062,.074,vBind.y),1.-smoothstep(-.138,-.115,vBind.z));
              hose*=mix(coverage,1.,toe);
            }else if(vHose.a>.95){
              float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
              float reinforced=1.-smoothstep(.056,.097,vBind.y);
              float sheer=(.045+.115*facing*facing)*(1.-reinforced*.82);
              yarn=mix(yarn,diffuseColor.rgb,sheer);
            }else if(vHose.a>.9){
              // Opaque knit takes its colour entirely from the dye.
              // Filter fine rows away as the camera moves back.
              float row=vBind.y*1620.;
              yarn*=1.+.035*cos(row)*(1.-smoothstep(1.,3.,fwidth(row)));
            }else{
              float welt=1.-smoothstep(.027-aa,.027+aa,edge);
              float a=atan(abs(vBind.x)-.091,vBind.z)*64.;
              float rib=cos(a)*(1.-smoothstep(.9,3.,fwidth(a)));
              float seam=min(abs(edge-.003),abs(edge-.024));
              float stitch=1.-smoothstep(.0004,.001+aa,seam);
              yarn*=.91-.085*welt+.105*stitch+(.035+.105*welt)*rib*smoothstep(.05,.13,vBind.y);
              diffuseColor.rgb*=.84+.16*smoothstep(.0,.004,abs(edge));
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,yarn,hose);
          }
        }else if(fabric< -2.5){
          float lum=dot(diffuseColor.rgb,vec3(.21,.72,.07));
          diffuseColor.rgb=mix(vec3(lum),diffuseColor.rgb,.48)*.74;
        }else if(fabric< -1.5){
          diffuseColor.rgb*=.79+.21*sin(vMapUv.x*112.);
        }else if(fabric<-.5){
          vec2 strand=vMapUv*vec2(12500.,1500.);
          float hairline=sin(strand.x+sin(strand.y)*.65)*.11+sin(strand.x*.42+strand.y*.18)*.12;
          diffuseColor.rgb*=1.+hairline*(1.-smoothstep(.9,4.,fwidth(strand.x)));
        }`);
    if(fog&&streetLights){
      Object.assign(shader.uniforms,streetLights);
      const position='varying vec3 vSurfacePosition;\n';
      shader.vertexShader=position+shader.vertexShader.replace('#include <project_vertex>',`
        vSurfacePosition=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=position+LAMP_GRID_GLSL+`
        uniform float daylight,outdoor;
        uniform vec4 headlights;
        uniform vec3 travelDir;
      `+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 worldN=inverseTransformDirection(normal,viewMatrix);
        ${outdoorLights(true)}`);
    }
    // Walk-in buildings share the outdoor sky. Give the atlas the same
    // ceiling bounce as indoor surfaces while retaining stronger room lights.
    if(!fog)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 roomN=inverseTransformDirection(normal,viewMatrix);
      vec3 bounce=diffuseColor.rgb*vec3(1.,.96,.90)*(.57+.12*roomN.y);
      outgoingLight+=max(bounce-totalDiffuse,vec3(0.));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>fog?'people-street':'people-room';
  return m;
}
const hairstyles=['tousled','bun','crop','buzz','long','curly','buzz','pony','braid','afro','crest','twin','bob','side'];
const tops=['pullover','varsity','football','tee','quilt','knit','polo','jacket','tank','wind','shirt','coat','pullover','blazer','vest','halter'];
const bottoms=['wool','jeans','shorts','joggers','cargo','pencil','legging','maxi','tier'];
const shoes=['trainer','boots',null,'formal','hightop',null,'flats'];
const dresses=[null,'shift','sun','knee','midi','garden'];
const beards=[null,null,'beard','moustache',null,null];
function select(look,hair){
  if(hair){
    if(look.headwear===1||look.headwear===2)return ['buzz'];
    if(look.cut===3&&!look.headwear)return ['buzz','cap','peak'];
    if(look.cut===11)return ['crop','twin','twin'];
    if(look.cut===10)return ['buzz','crest'];
    if(look.cut===5||look.cut===9)return ['crop',hairstyles[look.cut],look.cut===5?'locks':'coils'];
    return [hairstyles[look.cut]];
  }
  const dress=dresses[look.dress];
  const result=['body','eye','brow','lash'];
  if(beards[look.beard])result.push(beards[look.beard]);
  if(dress)result.push(dress);
  else{
    result.push(tops[look.jacket],bottoms[look.legwear]);
    if(look.jacket===0)result.push('hood');
  }
  if(shoes[look.footwear])result.push(shoes[look.footwear]);
  else for(const s of ['L','R']){
    result.push('sole'+s);
    if(look.footwear===2)result.push('fore'+s,'arch'+s,'back'+s);
    else result.push('slide'+s);
  }
  return result;
}
const dye={top:'shirt',trim:'shirt',strap:'shoe',cap:'hatColour',bottom:'pants',skirt:'pants',dress:'shirt',shoe:'shoe',coil:'hair',brow:'hair',beard:'hair',hair:'hair'};
const finish={skin:.58,eye:.24,hair:.69,coil:.81,beard:.58,shoe:.56,brow:.72};
const skinBase=new T.Color(0xe9a876);
const unit=x=>Math.min(1,Math.max(0,x));
// The first 13 bones are the packed pose rig. Loose panels add two rear
// sides, centre thigh and knee, and centre back. The optional jacket
// waist and trouser cuffs follow those, in the same order as dressActor.
const rearSide=13,frontPleat=rearSide+2,backPleat=frontPleat+2;

// The front panel rides over the kneecap while the back hangs from the
// hip towards the heel. Skin both layers in the same space, including
// the compressed skirt underneath a coat. The bridge between the legs
// has four influences, the same cost as ordinary skinned vertices.
function fitPanel(bone,weight,u,x,y,z){
  const across=Math.round(unit(Math.abs(x)/.103)*255);
  const flex=unit((.637-y)*3.9);
  const back=unit(.5+z/Math.max(.096,Math.abs(x)*2.1-.12));
  const drop=unit((.972-y)*6);
  const start=u*4;
  const side=x>0?1:0;
  if(across===255){
    const thigh=side?8:3;
    bone[start]=0;bone[start+1]=rearSide+side;bone[start+2]=thigh;bone[start+3]=thigh+1;
    const free=Math.round(drop*255),front=Math.round(free*(1-back)),shin=Math.round(front*flex);
    weight[start]=255-free;weight[start+1]=free-front;weight[start+2]=front-shin;weight[start+3]=shin;
    return;
  }
  // Near the centreline the cloth is either in front of both legs
  // or behind both legs. Blend across the opening instead of the side.
  for(let i=0;i<2;i++){
    const q=start+2*i,share=i?across:255-across;
    const thigh=i?(side?8:3):frontPleat;
    if(drop<1||z>0){
      bone[q]=0;bone[q+1]=z>0?(i?rearSide+side:backPleat):thigh;
      weight[q+1]=Math.round(share*drop);
    }else{
      bone[q]=thigh;bone[q+1]=thigh+1;
      weight[q+1]=Math.round(share*flex);
    }
    weight[q]=share-weight[q+1];
  }
}
export function sew(data,look,hair=false,animate=true){
  const meshes=animate?data.meshes:data.compact,tiles=data.tiles;
  const names=select(look,hair);
  const pieces=names.map(name=>meshes[name]);
  const hide=new Uint8Array(Math.ceil(meshes.body.F/8));
  let count=0,total=0;
  for(const p of pieces){
    count+=p.U;total+=p.T.length;
    if(p.H)for(let i=0;i<hide.length;i++)hide[i]|=p.H[i];
  }
  const geo=new T.BufferGeometry();
  const stream=(key,Type,n,norm=false)=>{
    const a=new Type(count*n);geo.setAttribute(key,new T.BufferAttribute(a,n,norm));return a;
  };
  const pos=stream('position',Float32Array,3),norm=stream('normal',Int8Array,3,true);
  const uv=stream('uv',Float32Array,2),colors=stream('color',Float32Array,3),surface=stream('finish',Float32Array,2);
  const hosiery=stream('hosiery',Uint8Array,4,true);
  const bone=hair?null:stream('skinIndex',Uint8Array,4),weight=hair?null:stream('skinWeight',Uint8Array,4,true);
  const indices=count>65535?new Uint32Array(total):new Uint16Array(total);
  const hem=pieces.some(p=>p.kind==='dress'||p.kind==='skirt');
  const fullSkirt=names.some(n=>n==='sun'||n==='garden'||n==='maxi');
  const coat=names.includes('coat');
  const skirt=hem||coat;
  const trousers=!hair&&!hem&&look.legwear!==2;
  const outer=!hair&&!look.dress&&(coat||[0,1,4,7,9,12,13].includes(look.jacket));
  geo.userData.panels=skirt;
  geo.userData.waist=outer&&!coat;
  geo.userData.cuffs=trousers;
  const cuff=(skirt?backPleat+1:rearSide)+(geo.userData.waist?1:0);
  const moves=animate?Array.from({length:hair?1:skirt?5:3},()=>new Float32Array(count*3)):[];
  let sole=0,heel=-Infinity,toe=-Infinity;
  let base=0,end=0;
  const shape=[0,1,.5][look.shape]||0;
  const adjust=[(look.age||0)/2,look.face===1?.7:0,look.face===2?.7:0,look.face===3?.85:0,look.face===4?.85:0,
    [0,.68,-.52][look.nose],[0,.66,-.5][look.mouth],[0,.74,-.6][look.jaw]];
  const skin=new T.Color(look.skin);
  skin.setRGB((skin.r/skinBase.r)**.8,(skin.g/skinBase.g)**.78,(skin.b/skinBase.b)**.72);
  const whiskers=new T.Color(look.hair);
  const beardTone=skin.clone().lerp(whiskers,look.beard===1?.35:.85);
  const buzzTone=look.cut===6?whiskers.clone().lerp(new T.Color(look.skin),.29):whiskers;
  // Values above .9 encode the weave of full-length hosiery. Keep the
  // existing saved indices for sheer tights and fishnets.
  const sockHeight=[0,.146,.436,.69,.97,1,.93][look.socks];
  const lining=new T.Color(0xece7dd);
  const rgb=look.sockColour;
  const hose=new Uint8Array([rgb>>16,rgb>>8,rgb,Math.round(sockHeight*255)]);
  for(const [part,p] of pieces.entries()){
    const mirror=names[part]==='twin'&&part===2;
    const type=p.kind,isSkin=type==='skin',isCloth=!!dye[type]&&!['hair','brow','beard','coil'].includes(type);
    const color=isSkin?skin:new T.Color(look[dye[type]]??0xffffff);
    if(type==='coil')color.multiplyScalar(.52);
    const tile=isSkin?tiles['skin'+((shape>.5?1:0)+(look.age===2?2:0))]:type==='eye'?tiles['iris'+(look.iris||0)]:p.slot;
    const span=isSkin?2:1;
    const factors=[];
    for(let i=0;i<8;i++)if(adjust[i]&&p.M[i])factors.push([p.M[i],adjust[i]/3000]);
    for(let j=0;j<p.U;j++){
      const u=base+j,q=u*3,i=p.I[j],a=i*3;
      for(let k=0;k<3;k++){
        let v=(p.P[a+k]+shape*p.D[a+k])/16000;
        for(let l=0;l<factors.length;l++)v+=factors[l][0][a+k]*factors[l][1];
        pos[q+k]=v;
        norm[q+k]=p.Nrm[a+k];
        if(animate&&!hair&&p.M.length){
          moves[0][q+k]=p.M[8][a+k]/3000;
          moves[1][q+k]=p.M[9][a+k]/3000;
        }
      }
      // Take up the excess flare at the sides of full skirts. Preserve
      // the pleats and enough fabric to clear both knees on a bicycle.
      if(fullSkirt&&(type==='dress'||type==='skirt')&&pos[q+1]<.94){
        const r=Math.hypot(pos[q]/(animate?.224:.247),pos[q+2]/(animate?.165:.196));
        const gather=unit((.94-pos[q+1])*4)*unit((pos[q+1]-.12)*9)*.83*(1-1/Math.max(r,1));
        pos[q]*=1-gather;pos[q+2]*=1-gather;
      }
      if(type==='skirt'&&outer){
        const band=unit((pos[q+1]-(coat?.419:.68))*8);
        const side=Math.max(-.091,Math.min(.091,pos[q]));
        const x=pos[q]-side,z=pos[q+2]+.015;
        const depth=coat?.145:animate?.114:.094;
        const radius=Math.hypot(x/(coat?.119:.069),z/depth);
        const scale=band*Math.max(0,1-1/Math.max(radius,.01));
        pos[q]-=x*scale;pos[q+2]-=z*scale;
      }
      // Extend the tail past the skirt overlap, including at the sides
      // where the coat opens as the rider changes pedals.
      if(coat&&type==='top'&&![6,7,11,12].includes(p.B[i*4])){
        pos[q+1]-=.075*unit((.925-pos[q+1])*4);
      }
      const y=pos[q+1];
      // Fit the supporting points of the shoe when flat, tipped onto
      // the heel and up on the toe. The ankle is 85 mm above bind zero.
      if(type==='shoe'||type==='strap'){
        sole=Math.max(sole,.085-y);
        heel=Math.max(heel,pos[q+2]-y/Math.tan(.265));
        toe=Math.max(toe,-pos[q+2]-y/Math.tan(1.02));
      }
      // Fold the fingers from the knuckles into a loose running grip.
      // The thumb sits higher and in front of this arc. Keep the open
      // bind pose available for swimming, vaulting and holding the bars.
      if(isSkin&&y<.723&&(p.B[i*4]===7||p.B[i*4]===12)){
        const s=Math.sign(pos[q]),z=pos[q+2];
        const length=.723-y,angle=length*24;
        const centre=.16-.023*shape-.26*length;
        const radius=.041+s*pos[q]-centre;
        const curl=unit((z+.101)*40);
        const dx=s*(.16-.023*shape-.041+radius*Math.cos(angle)-s*pos[q])*curl;
        const dy=(length-radius*Math.sin(angle))*curl;
        const dz=-(z+.026)*angle*.115;
        if(animate){
          const grip=moves[moves.length-1];
          grip[q]=dx;grip[q+1]=dy;grip[q+2]=dz;
        }else{
          pos[q]+=.32*dx;pos[q+1]+=.32*dy;pos[q+2]+=.32*dz;
        }
      }
      // The top edge of each leg is overlapped by the skirt. End that
      // overlap before a raised thigh can fold through the stomach.
      if(isSkin&&(hem||look.legwear===2)&&y>.67&&y<.94&&[3,8].includes(p.B[i*4])){
        const front=hem?unit((.066-pos[q+2])*22):1;
        pos[q+1]-=(y-.67)*.69*front;
        if(!hem)pos[q+2]*=1-.23*unit((y-.67)*9);
      }
      if(coat&&type==='bottom'&&pos[q+2]<.04&&y>.69){
        pos[q+1]=.69+(y-.69)*.19;
      }
      // Give the inseam of the shorts room between the two thighs. Let
      // the skin return to its full width just below the cuff.
      if(isSkin&&!look.dress&&look.legwear===2&&y<.83&&y>.608){
        const leg=p.B[i*4];
        if(leg===3||leg===8){
          const s=leg===8?1:-1;
          pos[q]+=s*unit((y-.608)*17)*Math.max(0,.021-s*pos[q])*.78;
        }
      }
      // The compact calf can share a triangle with the ankle. Ease the
      // hidden calf inside the cuff, retaining the heel and visible foot.
      if(isSkin&&trousers&&y<.42&&y>.07){
        const fit=unit((y-.07)*19)*unit((.42-y)*8);
        pos[q]-=(pos[q]-Math.sign(pos[q])*.094)*fit*.46;
        pos[q+2]+=(.012-pos[q+2])*fit*.52;
      }
      if(type==='bottom'&&trousers&&y<.28){
        const ease=unit((.28-y)*9);
        pos[q]+=(pos[q]-Math.sign(pos[q])*.086)*ease*.14;
        pos[q+2]+=pos[q+2]*ease*.09;
      }
      if(mirror){pos[q]*=-1;norm[q]*=-1}
      if(hair){
        pos[q+1]-=1.494;pos[q+2]+=.007;
        if(animate)moves[0][q]=Math.max(0,1.59-y)*.16;
      }else{
        const sum=p.W[4*i]+p.W[4*i+1]+p.W[4*i+2]+p.W[4*i+3];
        let rest=255;
        for(let k=3;k>=0;k--){
          bone[4*u+k]=p.B[4*i+k];
          const w=k?Math.round(p.W[4*i+k]*255/sum):rest;
          weight[4*u+k]=w;rest-=w;
        }
        // A planted shoe must not rock with the shin. Keep the sole
        // rigid, fading back to the original weights around the ankle.
        if(y<.108&&(isSkin||type==='shoe'||type==='strap')){
          const foot=pos[q]<0?5:10;
          const shin=bone[u*4]===foot?weight[u*4+1]:weight[u*4];
          const flex=Math.round(shin*unit((y-.053)/.055));
          bone[u*4]=foot;bone[u*4+1]=foot-1;
          weight[u*4]=255-flex;weight[u*4+1]=flex;weight[u*4+2]=weight[u*4+3]=0;
        }
        // The cropped jogger ends above the ankle. Longer trousers
        // still need the rear of the cuff to move with the heel.
        if(type==='bottom'&&trousers&&y<.36&&(pos[q+2]<.02||look.legwear===3)){
          const toe=unit((.36-y)*5)*unit((.02-pos[q+2])*14);
          bone[4*u]=cuff+(pos[q]>0?1:0);bone[4*u+1]=pos[q]<0?4:9;
          weight[4*u]=Math.round(255*toe);
          weight[4*u+1]=255-weight[4*u];weight[4*u+2]=weight[4*u+3]=0;
        }
        const torso=type==='top'&&![6,7,11,12].includes(p.B[i*4]);
        const panel=y<.99&&(type==='dress'||type==='skirt'||coat&&torso);
        if(panel)fitPanel(bone,weight,u,pos[q],y,pos[q+2]);
        if(geo.userData.waist&&torso&&y<1.22){
          const lift=unit((1.22-y)/.31)*unit((-.052-pos[q+2])/.048);
          const hip=Math.round(255*unit((1.16-y)*6));
          bone[u*4]=skirt?backPleat+1:rearSide;bone[u*4+1]=0;bone[u*4+2]=1;
          weight[u*4]=Math.round(255*lift);
          weight[u*4+1]=Math.round((255-weight[u*4])*hip/255);
          weight[u*4+2]=255-weight[u*4]-weight[u*4+1];weight[u*4+3]=0;
        }
        if(panel){
          const drop=Math.max(0,.945-y);
          const drape=Math.min(1,drop*3);
          const space=type==='skirt'&&outer?unit((.72-y)*8):1;
          const flare=pos[q]*drape*.085*space;
          const spread=Math.tanh(pos[q+2]*12)*Math.min(.065,drop*.24)*space;
          if(animate){
            moves[2][q+2]=drop*.041;
            moves[3][q]=flare;
            moves[3][q+1]=drop*.043;
            moves[3][q+2]=spread;
          }else{
            // Distant pedestrians have no morph buffers. Reserve their
            // stride clearance once when sewing the simplified panel.
            pos[q]+=flare;pos[q+2]+=spread*(type==='top'&&pos[q+2]<0?.38:1);
          }
        }
      }
      if(isSkin&&sockHeight&&y<1.12&&![6,7,11,12].includes(p.B[i*4]))hosiery.set(hose,4*u);
      const varsity=type==='top'&&look.jacket===1&&[6,7,11,12].includes(p.B[i*4]);
      const x=Math.abs(pos[q]),z=pos[q+2];
      const jaw=isSkin&&y>1.506&&y<1.555+x*.8&&z<-.033&&
        (x>.03||y<1.549||y>1.568);
      const stubble=jaw&&(look.beard===1||look.beard===4&&x<.032||look.beard===5&&x>.052&&y>1.563);
      const buzz=names[part]==='buzz';
      (varsity?lining:stubble?beardTone:buzz?buzzTone:color).toArray(colors,q);
      surface[u*2]=finish[type]??.84;
      surface[u*2+1]=stubble?-6:isSkin?-5:type==='eye'?-3:type==='coil'?-2:type==='hair'?-1:type==='dress'?look.fabric+1:
        type==='top'&&look.jacket===12?6:type==='top'&&look.jacket===4?7:
        type==='top'&&look.jacket===9?8:type==='top'&&look.jacket===0?9:isCloth?1:0;
      uv[u*2]=((tile%8)+.004+p.V[j*2]/65535*(span-.008))/8;
      uv[u*2+1]=1-((tile>>3)+.004+(1-p.V[j*2+1]/65535)*(span-.008))/8;
    }
    // Drop only whole faces enclosed by a closed outer layer. Leave a
    // generous overlap along the moving hem and the coat's front vent.
    const under=outer&&(type==='skirt'||type==='bottom');
    const covered=j=>{
      const q=3*(base+j),z=pos[q+2];
      // The jacket lifts at the front. Keep the waistband under it
      // and leave a backing behind the long coat's rear slit.
      if(!coat)return z>0&&pos[q+1]>1.012;
      if(type==='skirt'){
        const side=unit((z+.11)*12);
        return pos[q+1]>.61+.16*side;
      }
      return pos[q+1]>(z>.04?.77:.69);
    };
    for(let f=0;f<p.F;f++){
      if(isSkin&&(hide[f>>3]&(1<<(f&7))))continue;
      if(under&&covered(p.T[3*f])&&covered(p.T[3*f+1])&&covered(p.T[3*f+2]))continue;
      for(let k=0;k<3;k++)indices[end++]=base+p.T[3*f+(mirror?2-k:k)];
    }
    base+=p.U;
  }
  geo.setIndex(new T.BufferAttribute(indices.slice(0,end),1));
  if(animate){
    geo.morphTargetsRelative=true;
    geo.morphAttributes.position=moves.map(a=>new T.BufferAttribute(a,3));
    if(hair){
      geo.computeBoundingSphere();
      if(geo.boundingSphere)geo.boundingSphere.radius+=.18;
    }
  }
  geo.userData.styles=names;
  if(sole)geo.userData.shoe={sole,heel:heel+(.085-sole)/Math.tan(.265),toe:toe+(.085-sole)/Math.tan(1.02)};
  return geo;
}
export function dressActor(actor,bones,look,interior){
  const [a,b]=library.shoulders;
  const shape=[0,1,.5][look.shape];
  const span=a[0]+(b[0]-a[0])*shape;
  const height=a[1]+(b[1]-a[1])*shape;
  for(const {arm,s} of actor.arms){
    arm.position.set(s*span,height-actor.pelvis.position.y-actor.chest.position.y,0);
  }
  // With the joint nearer the ribs the relaxed arm needs a slight outward
  // angle for the hand to clear the hip. The reach solver owns riding poses.
  actor.armRest=.038+shape*.063;
  const material=interior?inside:street;
  const full=actor.hero||interior;
  const body=new T.SkinnedMesh(sew(library,look,false,full),material);
  const hair=new T.Mesh(sew(library,look,true,full),material);
  if(body.geometry.userData.panels){
    const short=!body.geometry.userData.styles.some(n=>['garden','maxi','sun','midi'].includes(n));
    for(const {thigh,shin} of actor.legs){
      const rear=new T.Bone();
      rear.position.copy(thigh.position);
      actor.pelvis.add(rear);bones.push(rear);
      // Sample final joint rotations, even for an external pose such as
      // cycling or sitting. Keep the rear cloth off a folded calf.
      rear.updateMatrixWorld=function(force){
        this.scale.x=1+.64*unit((Math.abs(thigh.rotation.z)-.23)*3.2);
        this.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).slerp(thigh.quaternion,short?.62:.5);
        const limit=short?-.85:-1.18;
        if(this.rotation.x<limit)this.rotation.x=limit;
        T.Bone.prototype.updateMatrixWorld.call(this,force);
      };
    }
    // At full stride, averaging the two thigh transforms collapses the
    // centre pleat through the leading knee. Guide it with the forward
    // leg, easing across as the feet pass each other.
    const front=new T.Bone(),knee=new T.Bone();
    actor.pelvis.add(front);front.add(knee);bones.push(front,knee);
    const [left,right]=actor.legs;
    knee.position.copy(left.shin.position);
    front.updateMatrixWorld=function(force){
      // Riding, workouts and kicks override the walking angles. Read the
      // finished pose here, including the first frame after a transition.
      const stride=right.thigh.rotation.x-left.thigh.rotation.x;
      const spread=right.thigh.rotation.z-left.thigh.rotation.z;
      const pose=body.morphTargetInfluences;
      if(pose?.length)pose[3]=unit(Math.max(Math.abs(stride)*.84,(spread-.13)*1.4));
      const t=unit(.5+stride*1.3);
      this.quaternion.copy(left.thigh.quaternion).slerp(right.thigh.quaternion,t);
      knee.quaternion.copy(left.shin.quaternion).slerp(right.shin.quaternion,t);
      T.Bone.prototype.updateMatrixWorld.call(this,force);
    };
    const back=new T.Bone(),a=bones[rearSide],b=bones[rearSide+1];
    actor.pelvis.add(back);bones.push(back);
    back.updateMatrixWorld=function(force){
      const t=unit(.5+(a.rotation.x-b.rotation.x)*1.3);
      this.quaternion.copy(a.quaternion).slerp(b.quaternion,t);
      T.Bone.prototype.updateMatrixWorld.call(this,force);
    };
  }
  if(body.geometry.userData.waist){
    // Let an untucked jacket gather at the waist when a knee rises.
    // Both LODs use the same joint, without adding per-frame geometry.
    const waist=new T.Bone();
    actor.pelvis.add(waist);bones.push(waist);
    waist.updateMatrixWorld=function(force){
      const pitch=Math.max(actor.legs[0].thigh.rotation.x,actor.legs[1].thigh.rotation.x);
      this.position.y=.294*unit((pitch-.45)/1.2);
      T.Bone.prototype.updateMatrixWorld.call(this,force);
    };
  }
  if(body.geometry.userData.cuffs){
    // Let the toe lift the front of the cuff along the shin. Following
    // the whole ankle rotation would roll the fabric inside the calf.
    for(const {shin,foot} of actor.legs){
      const cuff=new T.Bone();
      shin.add(cuff);bones.push(cuff);
      cuff.updateMatrixWorld=function(force){
        this.position.y=.12*Math.max(0,foot.rotation.x);
        T.Bone.prototype.updateMatrixWorld.call(this,force);
      };
    }
  }
  if(!full){
    const small=[body.geometry,hair.geometry];
    body.userData.compactGeometry=small[0];
    hair.userData.compactGeometry=small[1];
    let detailed=false;
    // Keep the same skeleton, phase, accessories and dyes. Only allocate
    // animated facial and cloth targets when the camera is close enough.
    // Retain the compact geometries in GPU memory so returning to mid-range
    // never reuses a disposed buffer or triggers a re-upload hitch.
    actor.detail=(distanceSquared,low)=>{
      const range=low?3:8;
      const near=distanceSquared<(range+(detailed?2:0))**2;
      if(detailed===near)return;
      detailed=near;
      for(const [index,mesh] of [body,hair].entries()){
        if(!detailed)mesh.geometry.dispose();
        mesh.geometry=detailed?sew(library,look,index===1,true):small[index];
        mesh.morphTargetInfluences=undefined;mesh.morphTargetDictionary=undefined;
        mesh.updateMorphTargets();
      }
      if(detailed&&actor.torso)animatePerson(actor);
    };
  }
  hair.castShadow=!!actor.hero;
  body.castShadow=body.receiveShadow=true;
  actor.pivot.updateMatrixWorld(true);
  actor.pivot.add(body);actor.head.add(hair);
  body.bind(new T.Skeleton(bones),new T.Matrix4());
  body.boundingSphere=new T.Sphere(new T.Vector3(0,.92,0),1.35);
  actor.torso=body;
  actor.shoe=body.geometry.userData.shoe;
  actor.hair=hair;
  actor.expression=look.expression||0;
  actor.hemClearance=body.geometry.userData.panels?.185:.061;
  for(const a of actor.arms)a.upper=a.arm;
}
export function animatePerson(actor){
  const pose=actor.torso.morphTargetInfluences;
  if(!pose?.length)return;
  const t=actor.time,step=actor.phase*Math.PI*2;
  const blink=(t+.23*Math.sin(t*.75))%3.78;
  pose[0]=Math.max(0,1-Math.abs(blink-.12)/.095);
  pose[1]=[.12,.77,0][actor.expression]*(.8+.1*Math.sin(t*2.7));
  if(pose.length>3)pose[2]=actor.blend*Math.sin(step-.56);
  pose[pose.length-1]=actor.blend*(.32+.68*actor.run);
  actor.hair.morphTargetInfluences[0]=.08*Math.sin(t*1.65)+actor.blend*Math.sin(step-.91);
}
// Minimal triangle sharing the outdoor people material so shader warmup
// compiles both main and shadow-pass morph/skinning variants at boot before
// an NPC enters close range or the shadow frustum.
export function peopleWarmup(morphs=5,hair=false){
  if(!street)return null;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
  g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1],2));
  g.setAttribute('color',new T.Float32BufferAttribute([1,1,1,1,1,1,1,1,1],3));
  g.setAttribute('finish',new T.Float32BufferAttribute([.8,1,.8,1,.8,1],2));
  g.setAttribute('hosiery',new T.Uint8BufferAttribute([0,0,0,0,0,0,0,0,0,0,0,0],4,true));
  if(!hair){
    g.setAttribute('skinIndex',new T.Uint8BufferAttribute([0,0,0,0,0,0,0,0,0,0,0,0],4));
    g.setAttribute('skinWeight',new T.Uint8BufferAttribute([255,0,0,0,255,0,0,0,255,0,0,0],4,true));
  }
  g.setIndex([0,1,2]);
  if(morphs>0){
    g.morphTargetsRelative=true;
    g.morphAttributes.position=Array.from({length:morphs},()=>new T.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3));
  }
  let m;
  if(hair){
    m=new T.Mesh(g,street);
  }else{
    m=new T.SkinnedMesh(g,street);
    const bone=new T.Bone();
    m.add(bone);
    m.bind(new T.Skeleton([bone]),new T.Matrix4());
  }
  m.castShadow=m.receiveShadow=true;
  m.frustumCulled=false;
  return m;
}
