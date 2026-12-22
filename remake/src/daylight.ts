import * as T from 'three'

// The horizon and fog share a colour so distant streets fade into the sky.
export function daylight(scene:T.Scene){
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:410})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.055
  sun.shadow.bias=-.00032
  const skyLight=new T.HemisphereLight(0xfffaff,0xe5d5c1,1.8)
  const fog=scene.fog=new T.Fog(0xcbe1ec,66,424)
  const direction=new T.Vector3(),zenith=new T.Color()
  const sky=new T.Mesh(new T.SphereGeometry(465,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{horizon:{value:fog.color},zenith:{value:zenith},sun:{value:direction}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader:`
      uniform vec3 horizon,zenith,sun;
      varying vec3 ray;
      void main(){
        vec3 view=normalize(ray);
        float glow=max(0.,dot(view,sun));
        vec3 sky=mix(horizon,zenith,smoothstep(0.,.78,max(0.,view.y)));
        sky+=vec3(1.,.73,.4)*(.33*pow(glow,20.)+.45*pow(glow,320.)+smoothstep(.99984,.99992,glow));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=100
  scene.add(sky,sun,sun.target,skyLight)
  const glass=new T.MeshStandardMaterial({color:0xffefd0})
  const lights=Array.from({length:4},()=>new T.PointLight(0xffbf73,0,13))
  scene.add(...lights)
  let lamps:{x:number;y:number;z:number}[]=[]
  function nearby(x:number,z:number){
    if(!glass.emissiveIntensity) return
    const distance=(p:typeof lamps[number])=>Math.hypot(p.x-x,p.z-z)
    lamps.sort((a,b)=>distance(a)-distance(b))
    lights.forEach((light,i)=>{
      const p=lamps[i]
      if(p) light.position.set(p.x,p.y-.32,p.z)
      light.intensity=p?Math.min(1,Math.max(0,(22-distance(p))/12))*42:0
    })
  }
  function centre(x:number,y:number,z:number){
    sun.target.position.set(x,y,z)
    sun.position.copy(sun.target.position).addScaledVector(direction,195)
  }
  function set(late:boolean){
    glass.emissive.setHex(0xffcf80)
    glass.emissiveIntensity=late?1.6:0
    for(const light of lights) light.visible=late
    direction.set(-.83,late?.32:1.28,late?-.54:.71).normalize()
    zenith.setHex(late?0x647ca1:0x569bcd)
    fog.color.setHex(late?0xffd5ac:0xd9e8ed)
    sun.color.setHex(late?0xffbc79:0xfff0d7)
    sun.intensity=late?3.15:2.34
    skyLight.color.setHex(late?0xc2cced:0xdce9ff)
    skyLight.groundColor.setHex(late?0xe4b69c:0xeddbc6)
    skyLight.intensity=late?1.69:1.95
    const {x,y,z}=sun.target.position
    centre(x,y,z)
  }
  return {centre,set,glass,nearby,publish(points:typeof lamps){lamps=points}}
}
