// Launch an installed browser with ordinary privileges and the network
// disabled. The same file can be played directly, without a test server.
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const html=new URL('../index.html',import.meta.url);
const errors=[],requests=[];
const launch=async()=>{
  if(process.env.BROWSER_PATH)return chromium.launch({executablePath:process.env.BROWSER_PATH});
  for(let channel of ['chrome','msedge',undefined]){
    try{return await chromium.launch({channel,headless:true})}catch{}
  }
  throw Error('Install Chrome, Edge or Chromium, or set BROWSER_PATH to its executable.');
};
const browser=await launch();
const url=html.href+'?test';
async function create(options={}){
  const page=await browser.newPage({offline:true,viewport:{width:1250,height:740},...options});
  page.setDefaultTimeout(15000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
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
      renderer:window.debugGame?.info(),hidden:document.hidden
    })).catch(()=>null);
    throw new Error(`City did not become ready: ${JSON.stringify({state,errors})}`,{cause});
  }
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
  await p.close();console.log('Night-time street lighting stayed steady during approach and retreat.');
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
  assert.deepEqual(await get(()=>[debugGame.places.length,debugGame.jobs.list.length,debugGame.driver.driving,debugGame.data.active]),[105,18,false,'courier']);
  assert.ok(await get(()=>debugGame.renderer.getContext() instanceof WebGL2RenderingContext&&debugGame.info().triangles>5000));
  await p.keyboard.down('Shift');await p.keyboard.down('w');
  await wait(()=>debugGame.jobs.canAct(debugGame.driver)?.action==='Collect');
  await p.keyboard.up('w');await p.keyboard.up('Shift');await key('e');
  assert.equal(await stage(),1);await wait(()=>debugGame.markers.cargo.visible);
  await key('k');
  await click('[data-feature="hair"][data-value="3"]');
  await click('[data-feature="cut"][data-value="4"]');
  await click('[data-pose="zoom"]');await click('[data-pose="turn"]');
  await click('[data-category="1"]');await click('[data-feature="shirt"][data-value="1"]');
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
  await key('Escape');await act('presetHigh');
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
  await act('traffic');await act('cycle');await act('clock');await key('Escape');
  await ready(p);await p.reload();await ready(p);
  assert.deepEqual(await get(()=>[debugGame.data.low,debugGame.data.renderScale,debugGame.data.shadows,debugGame.data.effects,debugGame.data.traffic,debugGame.data.cycle,debugGame.album.items.length,debugGame.data.model]),[true,.7,false,false,false,false,4,1]);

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
  await key('Escape');await p.locator('[data-setting="language"]').selectOption('en');await p.locator('#subPane summary').click();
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
  await key('k');await click('[data-feature="hair"][data-value="3"]');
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
  await key('y');assert.ok(await get(()=>!debugGame.driver.flying&&!debugGame.w.blocked(debugGame.driver.p.x,debugGame.driver.p.z,.3)));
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
  await tap('#touchBtns [data-action="toggleFlight"]');await wait(()=>!debugGame.driver.flying);
  await p.close();console.log('Portrait and landscape touch controls passed.');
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
  if(process.argv.includes('--tour'))await tour();
  else if(process.argv.includes('--cheats')){await cheats();await touch()}
  else{await streetLighting();await desktop();await interfaceAndJumps();await touch();await cheats()}
  assert.deepEqual(errors,[],'Unexpected browser errors');
  assert.deepEqual(requests,[],'The game tried to use a remote resource');
  console.log('Offline file verified.');
}finally{
  await browser.close();
}
