// Launch an installed browser with ordinary privileges and the network
// disabled. The same file can be played directly, without a test server.
import {browserChannels} from '../tools/browser-channels.mjs';
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {A,xy,walks,deckY,drop,GARAGE} from '../src/world/sites/minhocenter.js';
import {court,kiosks} from '../src/world/sites/minhoRetail.js';

const html=new URL('../index.html',import.meta.url);
const errors=[],requests=[];
const launch=async()=>{
  if(process.env.BROWSER_PATH)return chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(let channel of browserChannels()){
    try{return await chromium.launch({channel,headless:true})}catch{}
  }
  throw Error('Install Chrome, Edge or Chromium, or set BROWSER_PATH to its executable.');
};
const browser=await launch();
const url=html.href+'?test&shaderCheck';
async function create(options={},init){
  const page=await browser.newPage({offline:true,viewport:{width:1250,height:740},...options});
  page.setDefaultTimeout(15000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
  // Only scripted inputs should move the player in these keyboard/touch tests.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]});
    window.contextLosses=0;
    document.addEventListener('webglcontextlost',e=>{
      if(e.target.id!=='view')return;
      window.contextLosses++;
      if(!window.forcingLoss)console.error('Unexpected WebGL loss '+JSON.stringify({
        message:e.statusMessage,elapsed:performance.now(),status:document.getElementById('status')?.textContent,
        renderer:window.debugGame?.info(),screen:window.debugGame?.hud.screen
      }));
    },true);
  });
  if(init)await page.addInitScript(init);
  await page.goto(url,{timeout:60000});
  await ready(page);
  return page;
}
async function ready(page){
  try{
    await page.waitForFunction(()=>window.debugGame&&debugGame.info().frames>3&&debugGame.city.queue.length===0,null,{timeout:65000});
  }catch(cause){
    const state=await page.evaluate(()=>({
      status:document.getElementById('status')?.textContent,
      renderer:window.debugGame?.info(),hidden:document.hidden,screen:window.debugGame?.hud.screen,
      contextLost:window.debugGame?.context.lost,losses:window.contextLosses
    })).catch(()=>null);
    throw new Error(`City did not become ready: ${JSON.stringify({state,errors})}`,{cause});
  }
}
async function contextRecovery(){
  const p=await create({viewport:{width:720,height:480}},()=>{
    window.forcingLoss=true;
    // Interrupt loading before the game's first asynchronous boot step.
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){
      const gl=getContext.apply(this,args);
      if(this.id==='view'&&args[0]==='webgl2'&&gl){
        HTMLCanvasElement.prototype.getContext=getContext;
        // Check real transfers on boot and after context restoration.
        window.tileUploads=[];
        window.tileStorage=[];
        const storage=gl.texStorage3D.bind(gl);
        gl.texStorage3D=(target,levels,format,width,height,depth)=>{
          if(target===gl.TEXTURE_2D_ARRAY&&width===512&&height===512)
            tileStorage.push({depth,levels,srgb:format===gl.SRGB8_ALPHA8});
          return storage(target,levels,format,width,height,depth);
        };
        const upload=gl.texSubImage3D.bind(gl);
        gl.texSubImage3D=(...args)=>{
          if(args[5]===512&&args[6]===512&&args[10]?.byteLength>=1024*1024)
            tileUploads.push([args[4],args[7]]);
          return upload(...args);
        };
        const ext=gl.getExtension('WEBGL_lose_context');
        this.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),100),{once:true});
        queueMicrotask(()=>ext.loseContext());
      }
      return gl;
    };
    // Intercept the first frame synchronously, before streaming finishes.
    Object.defineProperty(window,'debugGame',{configurable:true,set(g){
      Object.defineProperty(window,'debugGame',{value:g});
      window.initialQueue=g.city.queue.length;
      window.restores=0;
      g.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>g.renderer.forceContextRestore(),100));
      g.canvas.addEventListener('webglcontextrestored',()=>window.restores++);
      g.renderer.forceContextLoss();
    }});
  });
  const healthy=()=>p.evaluate(()=>{
    const g=debugGame,gl=g.renderer.getContext();
    return !gl.isContextLost()&&gl.getError()===gl.NO_ERROR&&g.info().triangles>0&&
      g.renderer.info.programs.every(program=>gl.getProgramParameter(program.program,gl.LINK_STATUS));
  });
  assert.deepEqual(await p.evaluate(()=>({losses:contextLosses,streaming:initialQueue>0,restores,screen:debugGame.hud.screen})),
    {losses:2,streaming:true,restores:1,screen:''});
  assert.ok(await healthy(),'the restored scene must draw with linked shaders and no GL errors');
  const before=await p.evaluate(()=>{debugGame.renderer.forceContextLoss();return debugGame.frames});
  await p.waitForFunction(()=>restores===2);
  assert.equal(await p.evaluate(()=>debugGame.hud.screen),'pause');
  await p.keyboard.press('Escape');
  await p.waitForFunction(n=>debugGame.frames>n+3,before);
  assert.ok(await healthy(),'resuming after a second loss must render a fresh frame');
  const {depths,uploads,storage}=await p.evaluate(()=>({
    depths:['tiles','tilesHigh'].map(key=>debugGame.mat.uniforms[key].value.image.depth),
    uploads:tileUploads,storage:tileStorage
  }));
  assert.deepEqual(depths,[49,48]);
  for(const depth of depths){
    const atlas=storage.filter(s=>s.depth===depth);
    assert.ok(atlas.length>=3&&atlas.every(s=>s.srgb&&s.levels===10),
      'both sRGB arrays must retain their mip chains on boot and after both restorations');
  }
  assert.ok(storage.every(s=>s.depth<=49),'never allocate the oversized surface array');
  assert.ok(uploads.length>=3*97,'incomplete surface upload');
  assert.ok(uploads.every(([,depth])=>depth===1),'large arrays must transfer one layer per call');
  await p.close();console.log('WebGL recovered during initial streaming and paused safely during play.');
}
async function streetLighting(){
  const p=await create({viewport:{width:720,height:480}});
  const readings=await p.evaluate(()=>{
    // Keep the camera fixed on a Porta Nova lantern while the player
    // approaches and retreats, so the same pixels show its glow and paving.
    const g=debugGame,cam=g.camera.clone(),gl=g.renderer.getContext();
    const [x,y,z]=g.city.sites.find(s=>s.x===-362&&s.z===-25).lights[0];
    cam.position.set(x,y-1.94,z+5.5);cam.lookAt(x,y-1.94,z);
    g.atmo.setShadows(false);g.atmo.update(cam,g.driver.position,0,0);
    g.mat.uniforms.followTarget.value.w=0;
    function warmth(X,Y,Z){
      const pt=cam.position.clone().set(X,Y,Z).project(cam),rgba=new Uint8Array(9*9*4);
      gl.readPixels(Math.round((pt.x+1)*gl.drawingBufferWidth/2)-4,Math.round((pt.y+1)*gl.drawingBufferHeight/2)-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      let sum=0;
      for(let i=0;i<rgba.length;i+=4)sum+=rgba[i]-rgba[i+2];
      return sum/81;
    }
    return [101,51,46,8,66].map(distance=>{
      g.driver.p.x=x-distance;g.driver.p.z=z;
      g.city.scenery.update(x-distance,z,g.data.low,true,g.city.compact);
      g.lamps.update(g);
      g.renderer.render(g.scene,cam);
      return {halo:warmth(x+.52,y,z),paving:warmth(x+.87,y-4.092,z+.32)};
    });
  });
  for(const key of ['halo','paving']){
    const values=readings.map(r=>r[key]);
    assert.ok(Math.min(...values)>10&&Math.max(...values)-Math.min(...values)<6,`${key} should stay lit: ${values}`);
  }
  await collisions(p);
  await p.close();console.log('Night-time street lighting stayed steady during approach and retreat.');
}
async function collisions(existing=null){
  const p=existing||await create(),get=(fn,arg)=>p.evaluate(fn,arg);
  const close=!existing;
  const setup=await get(()=>{
    const g=debugGame,w=g.w;
    const kinds=new Set(['bin','bench']);
    const candidates=[...w.propsByKey.values()].filter(o=>
      o.destructible&&o.active!==false&&kinds.has(o.kind)&&!g.city.bakedSites.has(o.key));
    let chosen=null;
    for(const o of candidates){
      for(let k=0;k<16&&!chosen;k++){
        const angle=k*Math.PI/8,dist=7;
        const sx=o.x+Math.sin(angle)*dist,sz=o.z+Math.cos(angle)*dist;
        const a=Math.atan2(o.x-sx,-(o.z-sz));
        if(w.water(sx,sz)||w.blocked(sx,sz,.98))continue;
        let clear=true;
        for(let f=0;f<=.72;f+=.08){
          const x=sx+(o.x-sx)*f,z=sz+(o.z-sz)*f;
          if(w.blocked(x,z,.9)){clear=false;break}
        }
        if(!clear||Math.abs(w.floor(sx,sz)-w.floor(o.x,o.z))>1.1)continue;
        chosen={key:o.key,kind:o.kind,x:o.x,z:o.z,sx,sz,a,base:w.floor(sx,sz)};
      }
      if(chosen)break;
    }
    if(!chosen)return {error:'no reachable destructible prop'};
    g.city.scenery.update(chosen.x,chosen.z,false,true);
    const type=g.city.scenery.types[chosen.kind];
    const beforeInstances=type?type.instances.length:0,hadKey=!!type?.keys?.includes(chosen.key);
    g.driver.spawn(0,0xe83225,{x:chosen.sx,z:chosen.sz,a:chosen.a,level:null,y:chosen.base},true);
    return {chosen,beforeInstances,hadKey};
  });
  assert.ok(setup.chosen,setup.error||'destructible prop setup');
  assert.ok(setup.hadKey,'the chosen prop has a live scenery instance');
  assert.ok(setup.beforeInstances>0,'the chosen prop is streamed');
  const destroyed=await get(chosen=>{
    const g=debugGame,w=g.w,d=g.driver;
    let hit=false;
    for(let i=0;i<220;i++){
      d.update(1/60,{forward:1,back:0,turn:0,brake:0});
      if(w.propDestroyed(chosen.kind,chosen.x,chosen.z)){hit=true;break}
    }
    const type=g.city.scenery.types[chosen.kind];
    return {hit,debris:g.city.debris.items.length,still:!!type?.keys?.includes(chosen.key),
      moved:d.car.mileage,speed:d.car.speed};
  },setup.chosen);
  assert.ok(destroyed.hit,'driving into the bin or bench destroys it');
  assert.ok(destroyed.debris>0,'destroying a prop leaves debris');
  assert.equal(destroyed.still,false,'the destroyed instance is removed from the scenery');
  assert.ok(destroyed.moved>1,'the test car actually drove into the prop');

  const baked=await get(()=>{
    const g=debugGame;
    const key=[...g.city.bakedSites.keys()].find(k=>{
      const o=g.w.propsByKey.get(k),s=g.city.bakedSites.get(k);
      return o&&o.active&&o.destructible&&s?.mesh;
    });
    if(!key)return null;
    const obj=g.w.propsByKey.get(key),site=g.city.bakedSites.get(key);
    const before={key,kind:obj.kind,verts:site.mesh.geometry.attributes.position.count};
    g.w.destroyProp(obj,{impact:9});
    return before;
  });
  assert.ok(baked,'a streamed landmark prop is available');
  await p.waitForFunction(key=>{
    const g=debugGame,site=g.city.bakedSites.get(key);
    return !g.city.dirtySites.size&&site?.mesh&&
      ![...(site.mesh.userData.props||[])].some(p=>p.key===key);
  },baked.key,{timeout:8000});
  const rebuilt=await p.evaluate(key=>{
    const site=debugGame.city.bakedSites.get(key);
    return site.mesh.geometry.attributes.position.count;
  },baked.key);
  assert.ok(rebuilt<baked.verts,'the rebuilt landmark batch omits the destroyed geometry');

  const mass=await get(()=>{
    const g=debugGame,d=g.driver,w=g.w;
    let other=g.traffic.cars.find(v=>v.root.visible&&!v.spec.flight);
    if(!other){g.traffic.reset();other=g.traffic.cars.find(v=>v.root.visible&&!v.spec.flight)}
    if(!other)return {error:'no ambient vehicle'};
    const base=w.openAt(d.position.x,d.position.z,2.2);
    d.spawn(0,0xe83225,{x:base.x,z:base.z,a:0,level:null,y:w.floor(base.x,base.z)},true);
    const car=d.car;
    for(const v of g.traffic.cars)if(v!==other)v.root.visible=false;
    car.speed=10;car.kx=car.kz=0;car.spin=0;
    other.x=base.x;other.z=base.z-(car.spec.len+other.spec.len)*.5*.8;
    other.a=Math.PI;other.speed=0;other.kx=other.kz=0;other.spin=0;
    other.root.visible=true;other.y=car.y;other.level=car.level;
    const before={car:car.speed,other:other.speed,carMass:car.spec.mass,otherMass:other.spec.mass};
    g.traffic.resolveContacts(1/60);
    const dvCar=Math.abs(before.car-car.speed),dvOther=Math.abs(other.speed-before.other);
    return {before,car:car.speed,other:other.speed,dvCar,dvOther};
  });
  assert.ok(mass.before,mass.error||'ambient vehicle collision setup');
  assert.ok(mass.dvCar>0&&mass.dvOther>0,'both vehicles exchange momentum');
  assert.ok(Math.abs(mass.dvCar*mass.before.carMass-mass.dvOther*mass.before.otherMass)<1e-3,
    'equal and opposite weighted impulses');
  if(mass.before.carMass<mass.before.otherMass)assert.ok(mass.dvCar>mass.dvOther,'the lighter car changes more speed');
  else if(mass.before.otherMass<mass.before.carMass)assert.ok(mass.dvOther>mass.dvCar,'the lighter car changes more speed');

  // Drive live frames into both a moving traffic car and an off-centre parked car
  // on the open airfield apron to verify multi-frame response and visual pose sync.
  const live=await get(()=>{
    const g=debugGame,d=g.driver,w=g.w;
    const moving=g.traffic.cars.find(v=>!v.parked&&!v.spec.flight&&!v.spec.bus);
    const parked=g.traffic.cars.find(v=>v.parked&&!v.spec.flight&&!v.spec.bus&&!v.spec.bike);
    if(!moving||!parked)return {error:'missing traffic cars'};
    const ax=-1555,az=-4095,ay=w.floor(ax,az);
    const road={kind:2,width:8};
    // 1. Rear-end a moving traffic car
    d.spawn(0,0xe83225,{x:ax,z:az,a:0,level:null,y:ay},true);
    for(const v of g.traffic.cars)v.root.visible=false;
    d.car.speed=16;d.car.kx=d.car.kz=d.car.spin=0;
    moving.set(ax,az-5.2,0,w,null);moving.root.visible=true;
    moving.speed=5;moving.cruise=1;moving.wait=0;moving.stuck=0;moving.knocked=0;moving.needsRejoin=false;
    moving.segment={road,ax,az,bx:ax,bz:az-200,len:200,dir:0};
    moving.to={x:ax,z:az-200,edges:[]};moving.target={x:ax,z:az-200};
    const mStartZ=moving.z;
    for(let i=0;i<45;i++)g.tick(1/60,{forward:0,back:0,turn:0,brake:0},false);
    const movingDelta=mStartZ-moving.z;
    const movingPoseErr=Math.hypot(moving.root.position.x-moving.x,moving.root.position.z-moving.z);
    // 2. T-bone the front-left corner of a stationary parked car
    d.spawn(0,0xe83225,{x:ax-3.4,z:az-1.2,a:Math.PI/2,level:null,y:ay},true);
    for(const v of g.traffic.cars)v.root.visible=false;
    d.car.speed=15;d.car.kx=d.car.kz=d.car.spin=0;
    parked.set(ax,az,0,w,null);parked.root.visible=true;
    parked.speed=0;parked.kx=parked.kz=parked.spin=0;
    for(let i=0;i<45;i++)g.tick(1/60,{forward:0,back:0,turn:0,brake:0},false);
    const parkedDx=parked.x-ax,parkedAngle=parked.a;
    const playerPoseErr=Math.hypot(d.car.root.position.x-d.car.x,d.car.root.position.z-d.car.z);
    return {movingDelta,movingSpeed:moving.speed,movingPoseErr,parkedDx,parkedAngle,playerPoseErr};
  });
  assert.ok(!live.error,live.error);
  assert.ok(live.movingDelta>6&&live.movingSpeed>6,'moving traffic car surged forward on rear-end hit: '+JSON.stringify(live));
  assert.ok(live.parkedDx>2.5,'parked car slid eastward on T-bone: '+JSON.stringify(live));
  assert.ok(live.parkedAngle>.4,'front-left T-bone spun parked car clockwise: '+JSON.stringify(live));
  assert.ok(live.movingPoseErr<.05&&live.playerPoseErr<.05,'rendered transforms stay synced with physics');
  if(close)await p.close();
  console.log('Collision, destruction and weighted-vehicle browser checks passed.');
}
async function desktop(){
  const p=await create(),key=s=>p.keyboard.press(s);
  const click=s=>p.locator(s).first().click();
  const act=s=>click('[data-action="'+s+'"]:visible');
  const get=fn=>p.evaluate(fn);
  const wait=fn=>p.waitForFunction(fn);
  const jump=async id=>{await p.evaluate(id=>debugGame.jumpTo(debugGame.byId[id]),id);await ready(p)};
  const stage=()=>get(()=>debugGame.data.stage);
  const setup=async id=>{
    await p.evaluate(id=>{const g=debugGame;g.jobs.start(id);g.jumpTo(g.jobs.step.point)},id);
    await ready(p);
  };
  assert.deepEqual(await get(()=>[debugGame.places.length,debugGame.jobs.list.length,debugGame.driver.driving,debugGame.data.active]),[106,22,false,'courier']);
  assert.ok(await get(()=>debugGame.renderer.getContext() instanceof WebGL2RenderingContext&&debugGame.info().triangles>5000));
  for(const id of ['classical','pop','lofi','jazz','rock','strings']){
    await key('t');
    await p.waitForFunction(id=>{
      const player=debugGame.audio.radio.current;
      return player?.station.id===id&&!player.audio.paused&&player.audio.currentTime>0;
    },id);
  }
  await key('b');
  assert.ok(await get(()=>[...debugGame.audio.radio.players.values()].every(p=>p.audio.paused)));
  await key('b');await key('t');
  assert.equal(await get(()=>debugGame.data.radio),'off');
  await p.keyboard.down('Shift');await p.keyboard.down('w');
  await wait(()=>debugGame.jobs.canAct(debugGame.driver)?.action==='Collect');
  await p.keyboard.up('w');await p.keyboard.up('Shift');await key('e');
  assert.equal(await stage(),1);await wait(()=>debugGame.markers.cargo.visible);
  await key('k');
  await click('#tab-character');
  assert.equal(await p.locator('#tabs [aria-selected="true"]').getAttribute('id'),'tab-character');
  await key('ArrowRight');
  assert.equal(await p.locator('#tabs :focus').getAttribute('id'),'tab-help');
  await key('ArrowLeft');
  await click('[data-category="1"]');
  await click('[data-feature="hair"][data-value="3"]');
  await click('[data-feature="cut"][data-value="4"]');
  await click('[data-pose="zoom"]');await click('[data-pose="turn"]');
  await click('[data-category="3"]');await click('[data-feature="shirt"][data-value="1"]');
  await click('[data-pose="apply"]');
  assert.ok(await get(()=>debugGame.markers.cargo.parent===debugGame.driver.walker.chest&&debugGame.markers.cargo.visible));
  const at=await get(()=>[debugGame.driver.p.x,debugGame.driver.p.z]);
  await p.reload();await ready(p);
  assert.equal(await stage(),1);
  assert.deepEqual(await get(()=>[debugGame.driver.walker.style,debugGame.data.appearance.hair,debugGame.data.appearance.shirt]),[4,3,1]);
  const delta=await p.evaluate(([x,z])=>Math.hypot(debugGame.driver.p.x-x,debugGame.driver.p.z-z),at);
  assert.ok(delta<.8,'resume the courier at the saved point');

  await key('m');
  await click('#mapLegend summary');
  assert.ok(await get(()=>debugGame.hud.el.mapLegend.open&&document.querySelectorAll('#mapLegend i').length>35));
  await key('Escape');
  assert.ok(await get(()=>debugGame.hud.screen==='map'&&!debugGame.hud.el.mapLegend.open));
  assert.ok(await get(()=>new Set(Array.from(document.querySelectorAll('[data-place] .rowIcon path'),p=>p.getAttribute('d'))).size>10));
  await p.locator('#search').fill('se de braga');await p.locator('#search').press('Enter');
  assert.equal(await get(()=>debugGame.hud.selection?.id),'se');
  await act('travel');await ready(p);await key('e');
  assert.equal(await get(()=>debugGame.data.done.courier),1);
  assert.ok(await get(()=>debugGame.data.cash>=95));
  await key('j');await click('[data-job="match"]');await act('takeJob');
  await key('m');await act('missionMap');
  assert.ok(await get(()=>{
    const {jobs,hud}=debugGame;
    const goal=hud.map.pins.find(a=>a.active);
    return goal.l===jobs.step.point&&goal.focused;
  }));
  await act('travel');await ready(p);
  await key('f');await key('e');
  assert.deepEqual(await get(()=>[debugGame.driver.driving,debugGame.jobs.locked,debugGame.data.stage]),[true,true,1]);
  await p.keyboard.down('w');await wait(()=>debugGame.driver.car.speed>3);
  const angle=await get(()=>debugGame.driver.car.a);
  await p.keyboard.down('d');await p.waitForFunction(a=>Math.abs(debugGame.driver.car.a-a)>.037,angle);
  await p.keyboard.up('d');await p.keyboard.up('w');
  await p.keyboard.down('Space');await wait(()=>Math.abs(debugGame.driver.car.speed)<.28);await p.keyboard.up('Space');
  await key('l');await wait(()=>debugGame.lamps.on);await key('l');await wait(()=>!debugGame.lamps.on);
  await key('h');await key('c');assert.equal(await get(()=>debugGame.driver.mode),1);
  await key('Escape');const before=await get(()=>debugGame.frames);
  await p.waitForTimeout(140);assert.equal(before,await get(()=>debugGame.frames));
  await key('Escape');await p.reload();await ready(p);
  assert.deepEqual(await get(()=>[debugGame.driver.driving,debugGame.jobs.active.id,debugGame.data.stage]),[true,'match',1]);
  await key('j');await act('roam');await key('f');
  assert.equal(await get(()=>debugGame.driver.driving),false);
  await key('m');await p.locator('#search').fill('Santa Barbara');await click('[data-place="garden"]');await act('route');
  assert.ok(await get(()=>debugGame.jobs.target.id==='garden'&&debugGame.nav.route.length>1));
  await key('m');await act('unpin');
  assert.equal(await get(()=>debugGame.jobs.target),null);
  await key('m');await p.locator('#search').fill('Rua do Souto');await p.locator('#search').press('Enter');
  assert.equal(await get(()=>debugGame.hud.selection?.name),'Rua do Souto');
  await act('travel');await ready(p);
  assert.ok(await get(()=>!debugGame.w.blocked(debugGame.driver.p.x,debugGame.driver.p.z,.32)));

  for(const id of ['sprint','tibaes','ridge','lap']){
    await setup(id);await key('f');await key('e');
    assert.ok(await get(()=>debugGame.jobs.locked),id+' failed to start');
  }
  await p.keyboard.down('w');await wait(()=>debugGame.data.lapDistance>5);await p.keyboard.up('w');
  await p.reload();await ready(p);
  assert.ok(await get(()=>debugGame.jobs.racing&&debugGame.driver.driving&&debugGame.data.lapDistance>4));
  await key('r');assert.ok(await get(()=>debugGame.data.elapsed>=5));
  await key('j');await act('roam');

  await setup('heights');await key('e');await wait(()=>!!debugGame.driver.ride&&debugGame.driver.ride.elapsed>.61);
  await key('e');await wait(()=>!debugGame.driver.ride&&debugGame.driver.p.x>3900);
  assert.equal(await stage(),1);
  await setup('angles');
  for(const id of ['raio','garden','republica']){await jump(id);await key('e')}
  assert.equal(await get(()=>debugGame.data.done.angles),1);
  assert.equal(await get(()=>debugGame.album.items.length),3);
  await key('Escape');await act('album');assert.equal(await p.locator('.shots img').count(),3);
  let file=p.waitForEvent('download');await click('.shots a');const jpeg=await file;
  assert.ok(jpeg.suggestedFilename().endsWith('.jpg'));assert.equal(await jpeg.failure(),null);
  await key('Escape');file=p.waitForEvent('download');await key('p');const png=await file;
  assert.ok(png.suggestedFilename().endsWith('.png'));assert.equal(await png.failure(),null);
  await key('g');await click('[data-model="1"]');await click('[data-paint="1"]');await act('takeCar');
  assert.deepEqual(await get(()=>[debugGame.driver.driving,debugGame.data.model,debugGame.data.paint]),[true,1,1]);
  await key('f');
  await key('Escape');
  await click('[data-section="2"]');
  await wait(()=>document.querySelector('[data-section="2"]').getAttribute('aria-current')==='location');
  assert.ok(await p.locator('.quickBar [data-action="resume"]').evaluate(el=>el.getBoundingClientRect().top>0));
  await act('presetPotato');
  assert.equal(await get(()=>debugGame.city.compact),true);
  await act('presetUltra');
  await p.locator('.advancedGraphics summary').click();
  await p.locator('[data-setting="target"]').selectOption('1');
  assert.equal(await get(()=>debugGame.data.target),1);
  assert.equal(await p.locator('.advancedGraphics').evaluate(e=>e.open),true);
  await act('presetHigh');
  assert.deepEqual(await get(()=>[debugGame.data.low,debugGame.data.renderScale,debugGame.data.shadows,debugGame.data.effects]),[false,1,true,true]);
  if(!(await get(()=>debugGame.software))){
    await act('shadows');
    assert.deepEqual(await get(()=>[debugGame.data.shadows,debugGame.renderer.shadowMap.enabled]),[false,false]);
    await act('shadows');
    assert.deepEqual(await get(()=>[debugGame.data.shadows,debugGame.renderer.shadowMap.enabled]),[true,true]);
    if(await get(()=>debugGame.post.supported)){
      await act('effects');
      assert.deepEqual(await get(()=>[debugGame.data.effects,debugGame.post.enabled]),[false,false]);
      await act('effects');
      assert.deepEqual(await get(()=>[debugGame.data.effects,debugGame.post.enabled]),[true,true]);
    }
  }
  await p.locator('[data-setting="renderScale"]').selectOption('0.85');
  assert.equal(await get(()=>debugGame.data.renderScale),.85);
  await act('presetLow');
  assert.deepEqual(await get(()=>[debugGame.data.low,debugGame.data.renderScale,debugGame.data.shadows,debugGame.data.effects]),[true,.7,false,false]);
  assert.deepEqual(await get(()=>[debugGame.traffic.countPeople,debugGame.traffic.countCars]),await get(()=>debugGame.software?[10,14]:[20,24]));
  await p.locator('[data-setting="activity"]').selectOption('off');
  assert.deepEqual(await get(()=>[debugGame.traffic.countPeople,debugGame.traffic.countCars,debugGame.traffic.activity]),[0,0,0]);
  await act('cycle');await act('clock');await key('Escape');
  await ready(p);await p.reload();await ready(p);
  assert.deepEqual(await get(()=>[debugGame.data.low,debugGame.data.renderScale,debugGame.data.shadows,debugGame.data.effects,debugGame.data.activity,debugGame.data.cycle,debugGame.album.items.length,debugGame.data.model]),[true,.7,false,false,'off',false,4,1]);

  await setup('penalties');
  for(let i=0;i<2;i++){
    if(i===1){await p.evaluate(()=>debugGame.jumpTo(debugGame.jobs.step.point));await ready(p)}
    await key('e');await wait(()=>debugGame.football.active);
    await p.keyboard.down('d');await wait(()=>debugGame.football.aim>2.24);await p.keyboard.up('d');
    await wait(()=>debugGame.football.keeperX<-.3);await key('e');
    await wait(()=>!debugGame.football.active);
  }
  assert.equal(await get(()=>debugGame.data.done.penalties),1);
  await key('Escape');await p.locator('[data-setting="language"]').selectOption('pt');
  assert.equal(await p.locator('html').getAttribute('lang'),'pt-PT');
  await key('m');await p.locator('#search').fill('Santa Barbara');await p.locator('#search').press('Enter');
  assert.equal(await get(()=>debugGame.hud.selection?.id),'garden');
  assert.ok((await p.locator('#placeCard').innerText()).includes('Viagem rápida'));
  await p.reload();await ready(p);
  assert.equal(await get(()=>debugGame.data.language),'pt');
  await key('Escape');await p.locator('[data-setting="language"]').selectOption('en');
  await p.getByText('About the city & credits',{exact:true}).click();
  assert.equal(await p.locator('.advancedGraphics').evaluate(e=>e.open),false);
  for(const action of ['database','licenses']){
    const download=p.waitForEvent('download');await act(action);
    const file=await download;assert.equal(await file.failure(),null);
    const body=readFileSync(await file.path());
    if(action==='database')assert.deepEqual(body,readFileSync(new URL('../assets/city.json.gz',import.meta.url)));
    else assert.ok(body.toString('utf8').includes('Open Database License'));
  }
  assert.equal(await get(()=>debugGame.renderer.getContext().getError()),0);
  await p.close();console.log('Desktop gameplay, jobs, persistence and downloads passed.');
}
async function firstLaunch(){
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  p.on('pageerror',err=>errors.push(err.message));
  const welcome=()=>p.waitForSelector('.welcomeContent [data-action="startGame"]',{timeout:65000});
  await p.goto(url+'&welcome');
  await welcome();
  for(const key of ['Escape','m','j','g','r','p'])await p.keyboard.press(key);
  assert.equal(await p.evaluate(()=>debugGame.hud.screen),'welcome');
  await p.click('.welcomeContent [data-action="character"]');
  await p.click('[data-feature="frame"][data-value="2"]');
  await p.click('[data-pose="apply"]');
  await p.click('.welcomeContent [data-action="options"]');
  await p.click('[data-action="cycle"]');
  await p.locator('[data-setting="language"]').selectOption('pt');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>debugGame.t),0);
  await p.reload();await welcome();
  const choices=()=>p.evaluate(()=>[debugGame.data.appearance.frame,debugGame.data.cycle,debugGame.data.language]);
  assert.deepEqual(await choices(),[2,false,'pt']);
  assert.equal(await p.locator('[data-action="startGame"]').innerText(),'Jogar');
  await p.keyboard.press('Enter');await ready(p);
  await p.keyboard.press('Escape');
  const pausedState=()=>p.evaluate(()=>[debugGame.t,debugGame.driver.p.x,debugGame.driver.p.z,debugGame.data.active,debugGame.data.stage]);
  const before=await pausedState();
  await p.click('.quickBar [data-action="welcome"]');
  await welcome();
  assert.equal(await p.locator('[data-action="startGame"]').innerText(),'Continuar jogo');
  await p.click('.welcomeContent [data-action="character"]');
  await p.click('[data-pose="apply"]');
  await welcome();
  await p.click('.welcomeContent [data-action="options"]');
  await p.keyboard.press('Escape');
  await welcome();
  assert.deepEqual(await pausedState(),before);
  await p.click('.welcomeContent [data-action="startGame"]');
  await p.waitForFunction(t=>debugGame.t>t,before[0]);
  await p.reload();await ready(p);
  assert.deepEqual(await choices(),[2,false,'pt']);
  assert.equal(await p.evaluate(()=>debugGame.hud.screen),'');
  await p.close();console.log('First launch, interrupted setup and returning player passed.');
}
async function controllerMenus(){
  const p=await create();
  const result=await p.evaluate(()=>{
    const input=debugGame.input,pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],
      buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,pad]});
    let now=0;
    const poll=()=>input.controller.poll(input,now+=16);
    const press=button=>{
      pad.buttons[button].pressed=true;poll();
      pad.buttons[button].pressed=false;poll();
      return debugGame.hud.screen;
    };
    const focused=selector=>document.activeElement.matches(selector);
    const tabs=[9,5,5,5,5,5,5,4,4].map(press);
    pad.axes[1]=1;poll();pad.axes[1]=0;poll();
    const hair=focused('[data-category="1"]');
    press(0);
    const entered=focused('[data-feature="cut"]');
    press(15);press(0);
    const changed=focused('[data-feature="cut"][data-value="1"][aria-pressed=true]');
    const top=document.activeElement.getBoundingClientRect().top;
    press(13);
    const nextRow=document.activeElement.getBoundingClientRect().top>top;
    press(14);press(14);
    const returned=focused('[data-category="1"]');
    press(5);press(5);
    pad.axes[3]=1;poll();pad.axes[3]=0;poll();
    const scrolled=document.querySelector('.preferences').scrollTop>0;
    for(let i=0;i<15&&!focused('[data-section="2"]');i++)press(13);
    press(0);
    const graphics=focused('.graphicsSection button');
    const resumed=!press(1);
    return {tabs,hair,entered,changed,nextRow,returned,scrolled,graphics,resumed};
  });
  assert.deepEqual(result,{tabs:['pause','map','jobs','garage','character','help','pause','help','character'],
    hair:true,entered:true,changed:true,nextRow:true,returned:true,scrolled:true,graphics:true,resumed:true});
  await p.close();console.log('Controller menu navigation passed.');
}
async function interfaceAndJumps(){
  const p=await create(),key=s=>p.keyboard.press(s);
  const click=s=>p.locator(s).first().click();
  assert.equal(await p.locator('#play .brand,#play .crest').count(),0);
  await p.waitForFunction(()=>debugGame.t>5&&getComputedStyle(document.getElementById('hints')).visibility==='hidden');
  for(const s of ['#assignment','.tools','#roadLabel','#hints','#interact','#aim']){
    assert.ok(!await p.locator(s).isVisible(),s+' should fade at rest');
  }
  assert.ok(await p.locator('.radar').isVisible());
  await p.keyboard.down('Tab');await p.locator('#assignment').waitFor({state:'visible'});
  await p.keyboard.up('Tab');
  await key('u');
  for(const [opt,value] of [['size','2'],['north','1'],['dots','0'],['delay','2']])await p.locator('[data-hud="'+opt+'"]').selectOption(value);
  await click('[data-hud="minimal"]');
  await key('Escape');await key('f');await key('f');
  await p.keyboard.down('d');await key('Space');
  await p.waitForFunction(()=>debugGame.driver.jump>1.1);
  await p.waitForFunction(()=>Math.hypot(debugGame.driver.p.x-debugGame.driver.car.x,debugGame.driver.p.z-debugGame.driver.car.z)<.43);
  await p.keyboard.up('d');
  await p.waitForFunction(()=>debugGame.driver.support===debugGame.driver.car);
  await p.reload();await ready(p);
  assert.deepEqual(await p.evaluate(()=>[debugGame.driver.support===debugGame.driver.car,debugGame.data.hud.size,debugGame.hud.radar.north,
    debugGame.hud.radar.landmarks,debugGame.data.hud.speed]),[true,2,true,false,false]);
  await p.keyboard.down('d');await p.waitForFunction(()=>debugGame.driver.jump>.08);
  await p.waitForFunction(()=>!debugGame.driver.support&&!debugGame.driver.jump);await p.keyboard.up('d');
  await key('Escape');await click('[data-action="hud"]');await click('[data-hud="reset"]');
  assert.ok(await p.evaluate(()=>debugGame.data.hud.speed&&debugGame.hud.radar.landmarks));
  await p.close();console.log('Dynamic HUD and keyboard roof jumps passed, including reload.');
}
async function cheats(){
  const p=await create(),key=s=>p.keyboard.press(s);
  const click=s=>p.locator(s).first().click(),get=fn=>p.evaluate(fn);
  const wait=fn=>p.waitForFunction(fn);
  await key('Escape');await click('[data-action="cheats"]');
  await p.locator('#runSpeed').focus();await key('End');
  await p.locator('#cashAmount').fill('999999999');await click('#funds button');await click('[data-funds="1000"]');
  assert.ok(await get(()=>debugGame.data.cash===999999999&&document.querySelector('#cashAmount').checkValidity()));
  await p.locator('#cashAmount').fill('43210');await click('#funds button');
  await click('[data-funds="1000"]');await click('#personalFly');
  assert.deepEqual(await get(()=>[debugGame.driver.runSpeed,debugGame.driver.flying,debugGame.data.cash]),[8,true,44210]);
  await click('[data-action="resume"]:visible');
  await p.keyboard.down('Space');await p.keyboard.down('Shift');
  await wait(()=>debugGame.driver.p.agl>33);
  assert.ok(await get(()=>{
    const c=debugGame.hud.el;
    return !c.dial.hidden&&!c.dial.classList.contains('faded')&&c.fuelBar.hidden&&parseInt(c.gear.textContent)>25&&Number(c.speed.textContent)>80;
  }));
  await p.keyboard.up('Space');await p.keyboard.down('w');
  await wait(()=>debugGame.driver.p.v>55);
  await p.keyboard.up('w');await p.keyboard.up('Shift');
  await p.reload();await ready(p);
  assert.deepEqual(await get(()=>[debugGame.driver.flying,debugGame.driver.runSpeed,debugGame.data.cash]),[true,8,44210]);
  assert.ok(await get(()=>debugGame.driver.p.agl>27));
  for(const k of ['e','Enter','f']){
    await key(k);
    assert.ok(await get(()=>debugGame.driver.flying),'interaction should leave flight active');
  }
  await key('k');await click('[data-category="1"]');await click('[data-feature="hair"][data-value="3"]');
  assert.ok(await get(()=>{
    const old=debugGame.driver.walker;
    document.querySelector('[data-pose="apply"]').click();
    const d=debugGame.driver;
    return old!==d.walker&&d.flying&&!d.walker.shadow.visible;
  }));
  await key('u');await click('[data-hud="flight"]');await key('Escape');
  await p.keyboard.down('Space');
  await wait(()=>debugGame.driver.vy>5&&debugGame.hud.el.dial.classList.contains('faded'));
  await p.keyboard.up('Space');
  assert.ok(await get(()=>debugGame.data.hud.speed&&!debugGame.data.hud.flight));
  await key('u');await click('[data-hud="flight"]');await key('Escape');
  await p.keyboard.down('q');await wait(()=>debugGame.driver.vy< -7);await p.keyboard.up('q');
  await key('y');await wait(()=>!debugGame.driver.flying);assert.ok(await get(()=>!debugGame.driver.flying&&!debugGame.w.blocked(debugGame.driver.p.x,debugGame.driver.p.z,.3)));
  await get(()=>debugGame.jumpTo(debugGame.byId.arco));await ready(p);
  await p.keyboard.down('w');await p.keyboard.down('Shift');await wait(()=>debugGame.driver.p.v>38);
  await p.keyboard.up('w');await p.keyboard.up('Shift');
  await key('Escape');await p.locator('[data-setting="language"]').selectOption('pt');await click('[data-action="cheats"]');
  assert.equal(await p.locator('.cheats h2').textContent(),'Truques');
  await click('#clearMovement');
  assert.deepEqual(await get(()=>[debugGame.driver.runSpeed,debugGame.data.cash>=44210]),[1,true]);
  await p.close();console.log('Cheats, flight controls, saved altitude, balance and sprint speed passed.');
}
async function touch(){
  const p=await create({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1});
  const tap=s=>p.locator(s).first().tap();
  const wait=fn=>p.waitForFunction(fn);
  assert.ok(await p.evaluate(()=>debugGame.input.touch&&debugGame.data.low));
  await tap('#interact');await wait(()=>debugGame.driver.driving);
  await tap('#touchBtns [data-action="vehicle"]');await wait(()=>!debugGame.driver.driving);
  await tap('.radar');await tap('#mapLegend summary');
  assert.ok(await p.evaluate(()=>{
    const key=debugGame.hud.el.mapLegend;
    return key.open&&key.scrollWidth===key.clientWidth&&key.getBoundingClientRect().right<document.querySelector('.mapTools').getBoundingClientRect().left;
  }));
  await tap('#mapLegend summary');
  await p.locator('#search').fill('Bom Jesus');await tap('[data-place="bom"]');
  await tap('[data-action="travel"]');await wait(()=>debugGame.driver.p.x>3900);await ready(p);
  const pad=await p.locator('#pad').boundingBox();
  const session=await p.context().newCDPSession(p);
  const touch=async (type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const walked=await p.evaluate(()=>debugGame.driver.walked);
  const jumpBtn=await p.locator('#touchBtns [data-action="jump"]').boundingBox();
  await touch('touchStart',[{x:pad.x+pad.width*.5,y:pad.y+pad.height*.23,id:1}]);
  await p.waitForFunction(walked=>debugGame.driver.walked>walked+.85,walked);
  // A second finger on Jump must work while the movement pad is held.
  await touch('touchStart',[{x:pad.x+pad.width*.5,y:pad.y+pad.height*.23,id:1},{x:jumpBtn.x+jumpBtn.width/2,y:jumpBtn.y+jumpBtn.height/2,id:2}]);
  await wait(()=>debugGame.driver.jump>.2);
  await touch('touchEnd',[{x:jumpBtn.x+jumpBtn.width/2,y:jumpBtn.y+jumpBtn.height/2,id:2}]);
  await touch('touchEnd',[]);
  await p.setViewportSize({width:852,height:393});await tap('.radar');
  const m=await p.locator('#bigMap').boundingBox(),x=m.x+m.width/2,y=m.y+m.height/2;
  const zoom=await p.evaluate(()=>debugGame.hud.map.zoom);
  await touch('touchStart',[{x:x-39,y,id:1},{x:x+39,y,id:2}]);
  await touch('touchMove',[{x:x-86,y,id:1},{x:x+86,y,id:2}]);
  await touch('touchEnd',[]);
  assert.ok(await p.evaluate(()=>debugGame.hud.map.zoom)>zoom*1.6);
  await tap('#tabs [data-action="jobs"]');await tap('[data-job="gardener"]');await tap('[data-action="takeJob"]');
  assert.equal(await p.evaluate(()=>debugGame.jobs.active.id),'gardener');
  await tap('#touchBtns [data-action="camera"]');assert.equal(await p.evaluate(()=>debugGame.driver.mode),1);
  await tap('.radar');await tap('#tabs [data-action="options"]');await tap('[data-action="cheats"]');
  await tap('#personalFly');await tap('[data-action="resume"]:visible');
  assert.equal(await p.evaluate(()=>debugGame.driver.flying),true);
  const up=await p.locator('#touchBtns [data-hold="Space"]').boundingBox();
  await touch('touchStart',[{x:up.x+up.width/2,y:up.y+up.height/2}]);
  await wait(()=>debugGame.driver.vy>5);await touch('touchEnd',[]);
  await tap('#touchBtns [data-action="toggleFlight"]');
  assert.ok(await p.evaluate(()=>!debugGame.driver.flying||!!debugGame.driver.landing),
    'one tap on Land must not cancel landing after the HUD replaces the button');
  await wait(()=>!debugGame.driver.flying);
  await p.close();console.log('Portrait and landscape touch controls passed.');
}
async function campus(){
  const p=await create(),key=s=>p.keyboard.press(s);
  const click=s=>p.locator(s).first().click();
  const travel=()=>click('#placeCard [data-action="travel"]');
  await p.evaluate(()=>debugGame.jumpTo(debugGame.jobs.step.point));
  await key('e');
  assert.equal(await p.evaluate(()=>debugGame.data.stage),1);
  await key('m');await click('[data-region="tecmaia"]');
  assert.ok(await p.evaluate(()=>debugGame.w.region==='braga'&&!debugGame.hud.map.local&&
    debugGame.hud.map.pins.every(p=>p.l.region==='tecmaia')));
  assert.ok(await p.isVisible('#campusSources')&&!await p.isVisible('#bragaSources'));
  const [x,y]=await p.evaluate(()=>{
    const map=debugGame.hud.map;
    return map.project(map.w.byId.get('critical'));
  });
  await p.locator('#bigMap').click({position:{x,y}});
  assert.equal(await p.evaluate(()=>debugGame.hud.selection?.id),'critical');
  await p.locator('#search').fill('critical');
  await click('[data-place="critical"]');
  assert.equal(await p.locator('#placeCard [data-action="route"]').count(),0);
  await travel();
  await p.waitForFunction(()=>debugGame.jobs.visits.has('critical'));
  assert.ok(await p.evaluate(()=>{
    const g=debugGame;
    return g.w.region==='tecmaia'&&!g.jobs.target&&!g.nav.route.length&&g.hud.radar.w===g.w&&
      g.info().triangles>5000&&g.w.contains(g.driver.car.x,g.driver.car.z);
  }));
  // Hold time and camera fixed. Both the local lights and the furniture
  // shadow map must contribute to actual pixels, even without post effects.
  const lighting=await p.evaluate(()=>{
    const g=debugGame,d=g.driver,prev={...d.p},cam=g.camera.clone(),gl=g.renderer.getContext();
    const fixtures=g.city.sites.flatMap(s=>s.indoorLights||[]);
    const {drawingBufferWidth:w,drawingBufferHeight:h}=gl;
    const read=()=>{
      g.renderer.render(g.scene,cam);
      const pixels=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return pixels;
    };
    const darker=(a,b)=>{
      let n=0;
      for(let i=1;i<a.length;i+=4)if(a[i]+8<b[i])n++;
      return n/(w*h);
    };
    const cars=g.traffic.carBatch;
    const checkParking=(x,y,z,heading)=>{
      cam.position.set(x,y,z);
      cam.lookAt(x+Math.sin(heading),y,z-Math.cos(heading));
      cam.updateMatrixWorld();
      const count=()=>Array.from(cars.far.values()).reduce((sum,m)=>sum+m.count,0);
      const before=count(),full=read();
      try{
        cars.selectView(cam);
        const culled=read();
        if(count()>=before)return false;
        for(let i=0;i<full.length;i++)if(full[i]!==culled[i])return false;
      }finally{cars.restoreView()}
      return count()===before;
    };
    try{
      d.travel(8136.084,6.869,Math.PI,false);
      d.walker.root.visible=false;
      cam.position.set(d.p.x,d.p.y+1.57,d.p.z);
      cam.lookAt(d.p.x,d.p.y+1.36,d.p.z+1);
      cam.fov=63;cam.updateProjectionMatrix();cam.updateMatrixWorld();
      g.renderView(g.scene,cam);
      const lit=read();
      g.mat.uniforms.roomStrength.value=0;
      const unshaded=read();
      g.mat.indoor.setFixtures([]);
      const result={shaded:darker(lit,unshaded),lit:darker(read(),unshaded)};
      g.mat.indoor.setFixtures(fixtures);
      // The view out of the lower office and back towards the building
      // must both match rendering every parked car, down to the pixel.
      result.parking=checkParking(8146.654,8.42,5.309,1.871)&&checkParking(8143.381,8.97,1.354,2.342);
      return result;
    }finally{
      g.mat.indoor.setFixtures(fixtures);
      d.travel(prev.x,prev.z,prev.a,false,prev.level);
    }
  });
  assert.ok(lighting.shaded>.002&&lighting.lit>.03,'office lighting '+JSON.stringify(lighting));
  assert.ok(lighting.parking,'campus parking must remain visible through windows and from outside');
  await key('m');await click('[data-place="patio"]');await click('#placeCard [data-action="route"]');
  assert.ok(await p.evaluate(()=>debugGame.nav.target.id==='patio'&&debugGame.nav.route.length>2));
  await key('m');await click('[data-place="patio"]');await travel();
  await p.waitForFunction(()=>debugGame.jobs.visits.has('patio'));
  assert.ok(await p.evaluate(()=>{
    const g=debugGame,q=g.byId.patio;
    return Math.hypot(g.driver.p.x-q.x,g.driver.p.z-q.z)<1;
  }));
  await key('m');await click('[data-place="adidas"]');await click('#placeCard [data-action="route"]');
  assert.ok(await p.evaluate(()=>debugGame.nav.target.id==='adidas'&&debugGame.nav.route.length>2));
  await key('m');await click('[data-place="adidas"]');await travel();
  await p.waitForFunction(()=>debugGame.jobs.visits.has('adidas'));
  await p.reload();await ready(p);
  assert.ok(await p.evaluate(()=>{
    const g=debugGame,q=g.byId.adidas;
    return g.w.region==='tecmaia'&&Math.hypot(g.driver.p.x-q.x,g.driver.p.z-q.z)<1&&
      g.data.stage===1&&g.jobs.visits.has('critical')&&!g.jobs.target;
  }));
  await key('m');await click('[data-region="braga"]');
  assert.ok(await p.isVisible('#bragaSources')&&!await p.isVisible('#campusSources'));
  await p.locator('#search').fill('shuttle');await click('[data-place="shuttle"]');await travel();
  await p.waitForFunction(()=>debugGame.shuttle?.destination==='TecMaia');
  await key('f');await p.waitForFunction(()=>debugGame.w.region==='tecmaia');
  assert.ok(await p.evaluate(()=>{
    const g=debugGame,p=g.driver.p,entry=g.byId.tecmaia;
    return !g.driver.driving&&Math.hypot(p.x-entry.x,p.z-entry.z)<1&&!g.jobs.target;
  }));
  await p.evaluate(()=>{
    const g=debugGame,{door,a}=g.regions.tecmaia.stop;
    g.driver.travel(door.x+Math.cos(a),door.z+Math.sin(a),a,false);
  });
  await p.waitForFunction(()=>debugGame.shuttle?.destination==='Minho Center');
  await key('e');await ready(p);
  assert.ok(await p.evaluate(()=>{
    const g=debugGame,p=g.driver.p,q=g.byId.minho;
    return g.w.region==='braga'&&Math.hypot(p.x-q.x,p.z-q.z)<10&&
      g.data.stage===1&&g.jobs.target===g.jobs.step.point&&g.nav.route.length>2;
  }));
  await p.close();console.log('TecMaia map, local routes, saved location, both shuttles and resumed job passed.');
}
async function minho(){
  const p=await create();
  const [x,z]=xy(-41,28);
  const parked=await p.evaluate(({x,z,a,distance})=>{
    const g=debugGame,d=g.driver;
    g.jobs.start(null);
    d.spawn(0,0x3377aa,{x,z,a,level:null},true);
    g.city.update(x,z,true);
    g.traffic.reset();
    const input={back:0,turn:0,brake:0};
    for(let i=0;i<700&&d.car.mileage<distance;i++)
      d.update(1/60,{...input,forward:d.car.speed<5?1:0});
    g.command('vehicle');
    g.save();
    return [d.driving,d.p.level,d.car.level,d.nearby===d.car];
  },{x,z,a:A+Math.PI/2,distance:41+walks[0].door});
  assert.deepEqual(parked,[false,GARAGE,GARAGE,true]);
  await p.reload();await ready(p);
  const trip=await p.evaluate(({a,lower,turn})=>{
    const g=debugGame,d=g.driver,scene=g.scene;
    const start=[d.p.level,d.car.level,d.p.y];
    let turned=false;
    for(let i=0;i<650;i++){
      const dx=turn[0]-d.p.x,dz=turn[1]-d.p.z;
      if(Math.hypot(dx,dz)<.38)turned=true;
      d.yaw=turned?a-Math.PI/2:Math.atan2(dx,-dz);
      d.update(1/60,{forward:1,sprint:true});
      if(g.visits.active||scene!==g.scene||!Number.isFinite(g.camera.position.y))throw Error('interrupted ascent');
      if(d.p.level!==lower)break;
    }
    return [...start,d.p.level,d.p.y,d.car.level];
  },{a:A,lower:GARAGE,turn:xy(walks[0].door,walks[0].v-.94)});
  assert.deepEqual(trip,[GARAGE,GARAGE,deckY-drop,null,deckY,GARAGE]);
  // Keep the same player and car while crossing the building from the
  // lower landing via the food court to the opposite exterior doorway.
  const [u,v]=court,k=kiosks[0];
  const walk=async points=>p.evaluate(points=>{
    const g=debugGame,d=g.driver,scene=g.scene;
    for(const [x,z] of points){
      for(let i=0;i<800&&Math.hypot(x-d.p.x,z-d.p.z)>.34;i++){
        d.yaw=Math.atan2(x-d.p.x,d.p.z-z);
        d.update(1/60,{forward:1,sprint:true});
      }
      for(let i=0;i<20;i++)d.update(1/60,{});
      if(Math.hypot(x-d.p.x,z-d.p.z)>.5||d.p.level!==null||scene!==g.scene||g.visits.active)
        throw Error('gallery walk stopped at '+JSON.stringify(d.p));
    }
    g.city.update(d.p.x,d.p.z,true);g.visits.updateDoor(true);
  },points.map(([x,z])=>xy(x,z)));
  await walk([[0,walks[0].v-.94],[0,-17],[u-3,-17],[u-3,v-4.5]]);
  await ready(p);
  // Sample the same patch of polished gallery floor with the sun high,
  // at midnight, and with the local fittings disconnected.
  const [day,night,unlit]=await p.evaluate(([x,z,y])=>{
    const g=debugGame,cam=g.camera.clone(),gl=g.renderer.getContext();
    cam.position.set(x,y+1.6,z);cam.rotation.set(-Math.PI/2,0,0);
    const fixtures=g.city.sites.flatMap(s=>s.indoorLights||[]);
    const sample=hour=>{
      g.atmo.update(cam,g.driver.position,hour*60,0);
      g.renderer.render(g.scene,cam);
      const pixels=new Uint8Array(16*16*4);
      gl.readPixels((gl.drawingBufferWidth>>1)-8,(gl.drawingBufferHeight>>1)-8,16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let sum=0;
      for(let i=1;i<pixels.length;i+=4)sum+=pixels[i];
      return sum/256;
    };
    const day=sample(12),night=sample(0);
    try{
      g.mat.indoor.setFixtures([]);
      return [day,night,sample(0)];
    }finally{g.mat.indoor.setFixtures(fixtures)}
  },[...xy(82,-17.4),deckY]);
  assert.ok(Math.abs(day-night)<3&&night>unlit+10,`gallery illumination: ${day}, ${night}, ${unlit}`);
  assert.ok(await p.evaluate(()=>{
    const g=debugGame;
    g.command('use');
    const seated=g.driver.seated&&g.driver.p.chair;
    g.command('use');
    return seated&&!g.driver.seated;
  }),'sit and stand at a free chair');
  await walk([[u,v-4.5],[u,v],[k.u-Math.sin(k.a),k.v+Math.cos(k.a)]]);
  assert.ok(await p.evaluate(()=>{
    const g=debugGame;
    g.command('use');
    const kiosk=g.visits.atKiosk&&g.hud.screen==='counter';
    g.command('buy-0');
    return kiosk&&!g.hud.screen&&!g.visits.active;
  }),'order without changing rooms');
  await walk([[u,v],[u,-17],[117.46,-17],[117.46,13]]);
  assert.equal(await p.evaluate(()=>debugGame.driver.car.level),GARAGE);
  const interactions=await p.evaluate(()=>{
    const g=debugGame,d=g.driver;
    g.data.cash=20;
    const stops=g.visits.food.hubs.get('minho');
    for(const shop of stops){
      g.jumpTo(shop);
      const {x,z}=d.p,n=g.data.refreshments;
      g.visits.updateDoor(true);g.command('use');
      if(g.hud.el.counterPane.querySelector('#counterName')?.textContent!==shop.name)throw Error(shop.name);
      g.command('buy-0');
      if(g.visits.active||n+1!==g.data.refreshments||x!==d.p.x||z!==d.p.z)throw Error('purchase at '+shop.name);
    }
    g.command('use');g.command('acceptOrder');
    const accepted=g.jobs.step?.kind;
    g.jobs.start(null);g.jobs.start('takeaway');g.command('use');
    return [stops.length,accepted,g.jobs.step?.kind,g.visits.active];
  });
  assert.deepEqual(interactions,[9,'deliver','deliver',false]);
  await p.close();console.log('Minho Center garage, saved levels, continuous ascent, ordering and pickups passed.');
}
async function tour(){
  const p=await create();
  const ids=await p.evaluate(()=>debugGame.places.map(q=>q.id));
  await p.evaluate(()=>debugGame.jobs.start(null));
  for(const id of ids){
    await p.evaluate(id=>debugGame.jumpTo(debugGame.byId[id]),id);
    await p.waitForFunction(id=>debugGame.jobs.visits.has(id)&&!debugGame.city.queue.length,id);
    const [error,tris,coords]=await p.evaluate(()=>{
      const g=debugGame;
      return [g.renderer.getContext().getError(),g.info().triangles,g.camera.position.toArray()];
    });
    assert.ok(error===0&&tris>1000&&coords.every(Number.isFinite),id);
  }
  assert.deepEqual(await p.evaluate(()=>[debugGame.jobs.visits.size,debugGame.data.cash]),[ids.length,(ids.length-1)*5+50*Math.floor(ids.length/10)]);
  await p.close();console.log('All '+ids.length+' landmarks rendered and were discovered.');
}
try{
  if(process.argv.includes('--menus')){await firstLaunch();await controllerMenus()}
  else if(process.argv.includes('--context'))await contextRecovery();
  else if(process.argv.includes('--tour'))await tour();
  else if(process.argv.includes('--minho'))await minho();
  else if(process.argv.includes('--campus'))await campus();
  else if(process.argv.includes('--cheats')){await cheats();await touch()}
  else if(process.argv.includes('--collisions'))await collisions();
  else{await firstLaunch();await controllerMenus();await contextRecovery();await streetLighting();await desktop();await interfaceAndJumps();await touch();await cheats();await campus();await minho()}
  assert.deepEqual(errors,[],'Unexpected browser errors');
  assert.deepEqual(requests,[],'The game tried to use a remote resource');
  console.log('Offline file verified.');
}finally{
  await browser.close();
}
