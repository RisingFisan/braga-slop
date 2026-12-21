// Exercise live quality switches in one offline browser, including GPU resource teardown.
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {launchBrowser,waitForGame} from './capture.mjs';
import {PRESETS,PRESET_LABELS} from '../src/settings/graphics.js';
import {xy} from '../src/world/sites/minhocenter.js';

const out='.cache/graphics';
mkdirSync(out,{recursive:true});
const scenes=[
  ['centre',-376,-27,90],
  ['avenue',750,-1299.9,82],
  ['garden',-50.12,-157.77,285],
  ['neighbourhood',-425.6,.6,125],
  ['traffic',246.2,15.1,215,'clear',1010],
  ['rain',191.2,-85.7,155,'rain',1280],
  ['gallery',...xy(82,-17.4),172],
  ['tunnel',418.0594,457.867,247],
  ['aerial',-50.12,-157.77,85]
];
const browser=await launchBrowser(),errors=[],results=[];
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(pathToFileURL('index.html').href+'?test&shaderCheck',{timeout:90000});
  await waitForGame(page);
  assert.ok(await page.evaluate(()=>debugGame.preparedFootprints),'offline worker should build skyline outlines');
  // Check UI events, preset persistence and fractional temporal reconstruction.
  await page.keyboard.press('Escape');
  await page.locator('[data-action="presetUltra"]').click();
  await page.locator('.advancedGraphics summary').click();
  await page.locator('[data-setting="renderScale"]').selectOption('0.7');
  assert.ok(await page.locator('.advancedGraphics').evaluate(e=>e.open));
  await page.locator('[data-setting="limiter"]').selectOption('1');
  await page.locator('.advancedGraphics').screenshot({path:out+'/advanced.png'});
  await page.locator('[data-action="resume"]:visible').first().click();
  await page.waitForTimeout(750);
  const state=await page.evaluate(()=>{
    const g=debugGame;
    return {limit:g.data.limiter,enabled:g.post.enabled,internal:g.post.w,output:g.post.history?.width};
  });
  assert.equal(state.limit,1);
  if(state.enabled)assert.deepEqual([state.internal,state.output],[896,1280]);
  await page.addStyleTag({content:'#game{display:none!important}'});
  for(const [name,x,z,bearing,weather='clear',minutes=780] of scenes){
    await page.evaluate(({x,z,bearing,weather,minutes,name})=>{
      const g=debugGame;
      g.jobs.start(null);g.setWeather(weather);g.setTimeOfDay(minutes);
      g.data.activity=name==='traffic'?'busy':'standard';
      const level=name==='tunnel'?g.w.infra.byOsm.get(132951672).id:undefined;
      if(!g.jumpTo({x,z,a:bearing*Math.PI/180,level}))throw Error('Failed to place camera');
      if(level!=null&&g.driver.p.level!==level)throw Error('Tunnel probe landed on the surface');
      if(name==='aerial'){
        g.driver.updateCamera=()=>{
          g.camera.position.set(x,145,z+88);
          g.camera.lookAt(x,0,z);g.camera.updateMatrixWorld(true);
        };
        g.driver.updateCamera();
      }
    },{x,z,bearing,weather,minutes,name});
    for(const [id,preset] of Object.entries(PRESETS)){
      await page.evaluate(label=>{
        const g=debugGame;
        g.open('pause');g.command('preset'+label);g.resume();
      },PRESET_LABELS[id]);
      await page.evaluate(()=>debugGame.texturesReady);
      await page.waitForTimeout(300);
      await waitForGame(page);
      const stats=await page.evaluate(async keys=>{
        const g=debugGame,frames=[];
        let last=performance.now();
        for(let i=0;i<24;i++){
          await new Promise(requestAnimationFrame);
          const now=performance.now();frames.push(now-last);last=now;
        }
        const {calls,triangles,geometries,textures}=g.info();
        // Count linked samplers, including every element of shadow arrays.
        // Unused declarations such as tilesHigh on terrain cost no units.
        const gl=g.renderer.getContext();
        const samplerTypes=new Set([gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_3D,gl.SAMPLER_2D_ARRAY,
          gl.SAMPLER_2D_SHADOW,gl.SAMPLER_CUBE_SHADOW,gl.SAMPLER_2D_ARRAY_SHADOW]);
        let surfaceUnits=0,unlinked=0;
        for(const {program} of g.renderer.info.programs){
          if(!gl.getProgramParameter(program,gl.LINK_STATUS))unlinked++;
          if(gl.getUniformLocation(program,'tiles')===null)continue;
          let units=0;
          const count=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
          for(let i=0;i<count;i++){
            const u=gl.getActiveUniform(program,i);
            if(samplerTypes.has(u.type))units+=u.size;
          }
          surfaceUnits=Math.max(surfaceUnits,units);
        }
        return {settings:Object.fromEntries(keys.map(k=>[k,g.data[k]])),calls,triangles,geometries,textures,surfaceUnits,unlinked,
          fps:24000/frames.reduce((sum,ms)=>sum+ms,0),max:Math.max(...frames),
          p95:frames.sort((a,b)=>a-b)[22],heap:performance.memory?.usedJSHeapSize,
          temporal:!!g.post.history,post:g.post.enabled,software:g.software};
      },Object.keys(preset));
      assert.deepEqual(stats.settings,preset);
      assert.equal(stats.temporal,stats.post&&id==='ultra');
      assert.ok(stats.calls>0&&stats.triangles>0);
      assert.equal(stats.unlinked,0,`${name} ${id} had ${stats.unlinked} unlinked shader program(s)`);
      assert.ok(stats.surfaceUnits>0&&stats.surfaceUnits<=10,
        `${name} ${id} used ${stats.surfaceUnits} surface texture units`);
      assert.deepEqual(errors,[]);
      const png=await page.screenshot({path:out+'/'+name+'-'+id+'.png'});
      // Measure the presented image, including the final temporal resolve.
      // Successful draw calls alone cannot detect an all-black frame.
      const display=await page.evaluate(async data=>{
        const img=new Image();
        img.src='data:image/png;base64,'+data;
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=img.width;canvas.height=img.height;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0);
        const rgb=ctx.getImageData(0,0,img.width,img.height).data;
        let sum=0,squares=0,count=0;
        for(let i=0;i<rgb.length;i+=4*13){
          const l=.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2];
          sum+=l;squares+=l*l;count++;
        }
        const mean=sum/count;
        return {mean,contrast:Math.sqrt(squares/count-mean*mean),width:img.width,height:img.height};
      },png.toString('base64'));
      assert.deepEqual([display.width,display.height],[1280,720]);
      assert.ok(display.contrast>3&&display.mean>2&&display.mean<253,'blank frame in '+name+' '+id);
      stats.display=display;
      results.push({name,id,...stats});
      writeFileSync(out+'/report.json',JSON.stringify(results,null,2));
      console.log(name,id,stats.calls,stats.triangles);
    }
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
