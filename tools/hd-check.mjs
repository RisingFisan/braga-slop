import {launchBrowser,waitForGame} from './capture.mjs';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const browser=await launchBrowser(),errors=[];
const out='.cache/graphics-folder';
mkdirSync(out,{recursive:true});
try{
  const page=await browser.newPage({offline:true,viewport:{width:1600,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/INVALID_(ENUM|OPERATION|VALUE)|shader error/i.test(m.text()))errors.push(m.text())});
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  await page.goto(pathToFileURL('index.html').href+'?test&shaderCheck',{timeout:120000});
  await waitForGame(page);
  await page.addStyleTag({content:'#game{display:none!important}'});
  for(const [preset,x,z,bearing,size] of [
    ['Low',246.2,15.1,215,0],['High',-376,-27,90,1024],['Ultra',-425.6,.6,125,2048],
    ['Balanced',-50.12,-157.77,285,512],['Potato',750,-1299.9,82,0],['Ultra',-376,-27,90,2048],['Ultra',246.2,15.1,215,2048]
  ]){
    const state=await page.evaluate(async ({preset,x,z,bearing})=>{
      const g=debugGame;
      g.open('pause');g.command('preset'+preset);g.resume();
      g.setTimeOfDay(987);g.jumpTo({x,z,a:bearing*Math.PI/180});
      await g.texturesReady;
      return {software:g.software,goal:g.scans?.goal,s3tc:g.scans?.supported,
        width:g.mat.uniforms.streetScan.value?.image?.width||0,terrain:!!g.mat.uniforms.hdTerrain.value,
        atlas:g.driver.walker.torso.material.map.image.width,fine:g.finePeople()};
    },{preset,x,z,bearing});
    console.log(preset,state);
    if(!state.software){
      assert.equal(state.terrain,size>0);
      assert.equal(state.atlas,state.fine?4096:2048);
      assert.equal(state.width,state.s3tc?size:Math.min(size,512));
    }
    await waitForGame(page);
    await page.screenshot({path:out+'/'+preset+'-'+x+'.png'});
    assert.deepEqual(errors,[]);
  }
  // Close views catch detached accessories and open bonnet seams that are
  // hard to see from the chase camera. Use the normal temporal renderer.
  for(const name of ['portrait','coupe']){
    await page.evaluate(name=>{
      const g=debugGame,car=name==='coupe';
      const [x,z,a]=car?[750,-1299.9,1.447]:[-50.12,-157.77,.8];
      g.jobs.start(null);
      g.jumpTo({x,z,a});g.setTimeOfDay(car?995:860);
      const d=g.driver;
      if(car)d.car.set(x,z,a,g.w);
      const update=()=>{
        d.walker.root.visible=!car;
        const p=car?d.car:d.p;
        const dist=car?6.35:1.55,angle=p.a+(car?.79:.39);
        g.camera.position.set(p.x+Math.sin(angle)*dist,p.y+(car?1.32:1.61),p.z-Math.cos(angle)*dist);
        g.camera.lookAt(p.x,p.y+(car?.71:1.47),p.z);
        g.camera.fov=car?29:27;
        g.camera.updateProjectionMatrix();g.camera.updateMatrixWorld(true);
      };
      d.updateCamera=update;
      update();
      g.markers.group.visible=false;g.guide.mesh.visible=false;
    },name);
    await waitForGame(page);
    await page.waitForTimeout(500);
    if(name==='portrait'){
      assert.ok(await page.evaluate(()=>{
        const g=debugGame,gl=g.renderer.getContext();
        const {torso,hair}=g.driver.walker;
        return torso.isSkinnedMesh&&torso.material.isMeshStandardMaterial&&
          torso.material.map===hair.material.map&&torso.material.map.image.width===(g.finePeople()?4096:2048)&&
          g.renderer.info.programs.every(p=>gl.getProgramParameter(p.program,gl.LINK_STATUS));
      }),'player must use the selected character atlas and every active shader must link');
    }
    await page.screenshot({path:out+'/'+name+'.png'});
    assert.deepEqual(errors,[]);
  }
}finally{await browser.close()}
