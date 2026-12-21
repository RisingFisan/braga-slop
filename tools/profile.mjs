// Performance probe for Braga Open City.
//
// Measures, in headless Chrome/Edge with the real GPU:
//   * startup phases (base64 decode, inflate, JSON parse, first frame)
//   * frame pacing, main-thread frame cost and draw calls while walking,
//     driving and flying
//   * optional CPU profile of the unminified build
//
// Usage:
//   node tools/profile.mjs                # startup + three scenarios
//   node tools/profile.mjs --cpu          # also profile the unminified build
//   node tools/profile.mjs --ablate       # A/B graphics switches on one walk
//   node tools/profile.mjs --ablate --still   # same, from a fixed viewpoint
//   node tools/profile.mjs --activity=busy    # choose the street activity level
//   node tools/profile.mjs --activity-ablate  # A/B quiet, standard and busy
//   node tools/profile.mjs --critical --target  # TecMaia exterior and four indoor views
//   node tools/profile.mjs --seconds=12 --out=.cache/perf
//
// Results are written to .cache/perf/report.json and report.md.
import {browserChannels} from '../tools/browser-channels.mjs';
import {chromium} from 'playwright-core';
import {copyFileSync,mkdirSync,statSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {compile} from './build.mjs';

import {PRESETS,BENCHMARKS} from '../src/settings/graphics.js';
import {SAVE_KEY} from '../src/progress/profile.js';
import {lowerOffice} from '../src/world/sites/critical.js';

export const DRIVE_START={x:750,z:-1299.9,a:1.4423};
// First-person positions on each floor. Keep the outside control in the same
// streamed region, facing the windows of the furnished office.
export const CRITICAL_VIEWS={
  exterior:{x:8143.381,z:1.354,a:2.342,pitch:.16},
  reception:{x:8132.355,z:5.821,a:1.958,pitch:-.034},
  kitchen:{x:8146.363,z:9.070,a:1.417,pitch:-.027},
  workspace:{x:8121.771,z:10.950,a:3.023,pitch:.024},
  downstairs:{x:8146.654,z:5.309,a:1.871,pitch:-.08,level:lowerOffice},
};

// Drop the first frame (which carries setup->loop delta) and the initial 25%
// warm-up window proportionally so short or low-FPS ablation runs never slice
// past the end of the sample buffer.
export function warmSamples(samples){
  const list=samples.slice(1);
  if(list.length<=1)return list;
  return list.slice(Math.floor(list.length*0.25));
}

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const flag=n=>args.includes('--'+n);
const activityAblate=flag('activity-ablate');
const critical=flag('critical');
if(critical&&(flag('ablate')||activityAblate||flag('cpu')))
  throw Error('Run --critical separately from Braga ablation and CPU profiles.');
const opt=(n,d)=>{const a=args.find(v=>v.startsWith('--'+n+'='));return a?a.slice(n.length+3):d};
const preset=opt('preset','high');
if(!Object.hasOwn(PRESETS,preset))throw Error('Unknown graphics preset');
const seconds=+opt('seconds',8);
const activity=opt('activity','');
const outDir=resolve(root,opt('out','.cache/perf'));
const edition='index.html';
const prodHtml=pathToFileURL(join(root,edition)).href;
const [width,height,targetFPS]=flag('target')?BENCHMARKS[preset]:[1280,720,null];
const viewport={width,height};
const profileHtml=pathToFileURL(join(outDir,'index.profile.html')).href;

const launchArgs=[
  '--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-unsafe-swiftshader',
];
// Without this the compositor clamps to the display refresh rate and hides
// how much headroom a frame actually has.
if(!flag('vsync'))launchArgs.push('--disable-frame-rate-limit','--disable-gpu-vsync');

async function launch(){
  if(process.env.BROWSER_PATH)return chromium.launch({executablePath:process.env.BROWSER_PATH,args:launchArgs});
  for(const channel of browserChannels()){
    try{return await chromium.launch({channel,headless:true,args:launchArgs})}catch{}
  }
  throw Error('Install Chrome, Edge or Chromium, or set BROWSER_PATH to its executable.');
}

const pct=(list,p)=>{
  if(!list.length)return null;
  const s=[...list].sort((a,b)=>a-b),i=Math.min(s.length-1,Math.max(0,Math.round((s.length-1)*p)));
  return +s[i].toFixed(2);
};
const mean=list=>list.length?+(list.reduce((a,b)=>a+b,0)/list.length).toFixed(2):null;
const summarize=samples=>{
  const dt=samples.map(s=>s.dt).filter(v=>Number.isFinite(v));
  const calls=samples.map(s=>s.calls).filter(Number.isFinite);
  const tris=samples.map(s=>s.triangles).filter(Number.isFinite);
  return {
    samples:samples.length,
    onePercentLow:dt.length?+(1000/mean([...dt].sort((a,b)=>b-a).slice(0,Math.ceil(dt.length*.01)))).toFixed(1):null,
    fps:dt.length?+(1000/mean(dt)).toFixed(1):null,
    frameMs:{mean:mean(dt),p50:pct(dt,.5),p95:pct(dt,.95),p99:pct(dt,.99),max:pct(dt,1)},
    calls:{p50:pct(calls,.5),p95:pct(calls,.95),max:Math.max(0,...calls)},
    triangles:{p50:pct(tris,.5),p95:pct(tris,.95),max:Math.max(0,...tris)},
    heapMB:{start:+(samples[0]?.heap/1048576||0).toFixed(1),end:+(samples.at(-1)?.heap/1048576||0).toFixed(1)},
    queueMax:Math.max(0,...samples.map(s=>s.queue||0)),
  };
};

async function instrument(page){
  await page.addInitScript(()=>{
    const m=window.__perf={nav:performance.now(),atob:[],parse:[],long:[],marks:{},frames:[]};
    const timeDecode=fn=>function(s,...args){
      const t0=performance.now(),r=fn(s,...args),t1=performance.now();
      if(s.length>100000)m.atob.push({start:+(t0-m.nav).toFixed(1),end:+(t1-m.nav).toFixed(1),mb:+(s.length/1048576).toFixed(2)});
      return r;
    };
    window.atob=timeDecode(window.atob.bind(window));
    if(Uint8Array.fromBase64)Uint8Array.fromBase64=timeDecode(Uint8Array.fromBase64.bind(Uint8Array));
    const parse0=JSON.parse;
    JSON.parse=function(text,...rest){
      const t0=performance.now(),r=parse0.call(this,text,...rest);
      if(typeof text==='string'&&text.length>100000)
        m.parse.push({start:+(t0-m.nav).toFixed(1),end:+(performance.now()-m.nav).toFixed(1),mb:+(text.length/1048576).toFixed(2)});
      return r;
    };
    try{
      new PerformanceObserver(list=>{for(const e of list.getEntries())
        if(e.duration>50)m.long.push({start:Math.round(e.startTime),ms:Math.round(e.duration)})})
        .observe({type:'longtask',buffered:true});
    }catch{}
    addEventListener('DOMContentLoaded',()=>m.marks.dcl=+(performance.now()-m.nav).toFixed(1));
    addEventListener('load',()=>m.marks.load=+(performance.now()-m.nav).toFixed(1));
    const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=function(cb){
      if(!m.firstRaf){m.firstRaf=1;m.marks.firstRaf=+(performance.now()-m.nav).toFixed(1)}
      return raf.call(window,cb);
    };
  });
}

const ready=page=>page.waitForFunction(()=>window.debugGame&&debugGame.city.queue.length===0&&debugGame.info().frames>5,null,{timeout:180000});

async function readyForScenario(page){
  await ready(page);
  if(activity)await page.evaluate(a=>{
    debugGame.data.activity=a;
    debugGame.traffic.reset();
  },activity);
}

async function settle(page){
  await page.waitForFunction(()=>debugGame.city.queue.length===0,null,{timeout:120000});
  await page.waitForTimeout(400);
}

async function startFrames(page){
  await page.evaluate(()=>{
    window.__samples=[];
    const g=debugGame,old=g.loop;
    if(!window.__loopWrapped){
      // Timer queries are asynchronous. Never block the frame for a result,
      // and discard the whole pending interval on a GPU clock discontinuity.
      const gl=g.renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const pending=[];
      // Record expensive stream work without wrapping per-object functions.
      let work;
      // TecMaia doesn't load the Braga skyline streaming layer.
      for(const [object,key] of [[g.city,'install'],[g.city,'request'],[g.city.skyline?.air,'stream'],
        [g.city,'update'],[g.envProbe,'update'],[g,'renderView']]){
        if(!object?.[key])continue;
        const fn=object[key];
        object[key]=function(...args){
          const start=performance.now();
          try{return fn.apply(this,args)}
          finally{
            const ms=performance.now()-start;
            if(ms>4&&work){
              const name=object===g.envProbe?'probe':key==='install'?'site '+args[0].x+','+args[0].z:key;
              work[name]=+ms.toFixed(2);
            }
          }
        };
      }
      g.loop=function(ts){
        let query;
        if(timer){
          const reset=gl.getParameter(timer.GPU_DISJOINT_EXT);
          while(pending.length&&(reset||gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE))){
            const {query:q,sample}=pending.shift();
            if(!reset)sample.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
            gl.deleteQuery(q);
          }
          if(g.frames%8===0&&pending.length<5){
            query=gl.createQuery();
            gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
          }
        }
        work={};
        const a=performance.now(),frame=g.frames;
        try{old(ts)}finally{
          if(query)gl.endQuery(timer.TIME_ELAPSED_EXT);
          if(g.frames!==frame){
            const s=window.__samples,i=g.info();
            s.push({work,t:performance.now(),dt:a-window.__lastLoop||16,cpu:performance.now()-a,
              calls:i.calls,triangles:i.triangles,geometries:i.geometries,textures:i.textures,
              queue:i.queue,heap:performance.memory?.usedJSHeapSize||0});
            window.__lastLoop=a;
            if(query)pending.push({query,sample:s.at(-1)});
          }else if(query)gl.deleteQuery(query);
        }
      };
      window.__loopWrapped=1;
    }
  });
}

async function stopFrames(page){
  return page.evaluate(()=>window.__samples.slice());
}

async function scenario(page,{setup,hold,release}){
  await setup(page);
  await settle(page);
  const where=()=>page.evaluate(()=>{
    const d=debugGame.driver,p=d.driving?d.car:d.p;
    return {x:p.x,z:p.z,speed:d.driving?d.car.speed:null,agl:d.p.agl??null,
      mode:d.flying?'fly':d.driving?'drive':'foot'};
  });
  const before=await where();
  await page.evaluate(()=>{window.__samples=[];window.__lastLoop=0});
  await startFrames(page);
  await hold?.(page);
  await page.waitForTimeout(seconds*1000);
  await release?.(page);
  const samples=await stopFrames(page);
  const after=await where();
  const moved=Math.hypot(after.x-before.x,after.z-before.z);
  if(before.mode==='drive'&&moved<Math.min(50,seconds*seconds*2))throw Error(`Driving route obstructed (moved ${moved.toFixed(1)} m, speed ${after.speed?.toFixed?.(1)??after.speed}, ${samples.length} samples)`);
  const warm=warmSamples(samples);
  if(!warm.length)throw Error('No frames recorded after warm-up');
  return {
    ...summarize(warm),
    slowFrames:warm.filter(s=>s.cpu>16).sort((a,b)=>b.cpu-a.cpu).slice(0,5).map(s=>({cpu:+s.cpu.toFixed(1),...s.work})),
    gpuMs:{p50:pct(warm.map(s=>s.gpu).filter(Number.isFinite),.5),
           p95:pct(warm.map(s=>s.gpu).filter(Number.isFinite),.95)},
    mode:before.mode,
    moved:+Math.hypot(after.x-before.x,after.z-before.z).toFixed(1),
    speed:after.speed==null?null:+after.speed.toFixed(1),
    agl:after.agl==null?null:+after.agl.toFixed(1),
    cpuMs:{p50:pct(warm.map(s=>s.cpu).filter(Number.isFinite),.5),
           p95:pct(warm.map(s=>s.cpu).filter(Number.isFinite),.95)},
  };
}

async function readStartup(page,htmlPath){
  const game=await page.evaluate(()=>({
    footprintWorker:debugGame.preparedFootprints,
    start:+debugGame.start.toFixed(1),
    frames:debugGame.frames,
    programs:debugGame.renderer.info.programs.length,
    heapMB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null,
    perf:window.__perf,
    renderer:(()=>{
      const gl=debugGame.renderer.getContext();
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {
        gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
        software:!!debugGame.software,
        dpr:devicePixelRatio,
        size:[innerWidth,innerHeight],drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      };
    })(),
    traffic:debugGame.traffic?{
      activity:debugGame.data.activity,
      people:debugGame.traffic.countPeople,
      cars:debugGame.traffic.countCars,
      visiblePeople:debugGame.traffic.people.filter(p=>p.root.visible).length,
      visibleCars:debugGame.traffic.cars.filter(v=>v.root.visible).length,
    }:null,
  }));
  const bytes=statSync(htmlPath).size;
  return {...game,htmlMB:+(bytes/1048576).toFixed(2)};
}

// ---------------------------------------------------------------------------

async function main(){
mkdirSync(outDir,{recursive:true});
const browser=await launch();
const errors=[];
const report={preset,targetFPS,edition,when:new Date().toISOString(),seconds,activity:activityAblate?'activity-ablate':activity||'standard',build:null};

const newPage=async(html)=>{
  const page=await browser.newPage({offline:true,viewport});
  page.setDefaultTimeout(20000);
  const note=m=>{m=String(m).slice(0,3000);if(errors.length<12&&!errors.includes(m))errors.push(m)};
  page.on('pageerror',e=>note(e.message));
  page.on('console',m=>{if(m.type()==='error')note(m.text())});
  await page.addInitScript(({key,settings})=>localStorage.setItem(key,JSON.stringify({
    version:1,visits:[],cars:[],...settings
  })),{key:SAVE_KEY,settings:PRESETS[preset]});
  await instrument(page);
  await page.goto(html+'?test',{timeout:120000});
  return page;
};

const attempt=async(page,name,s)=>{
  try{report.scenarios[name]=await scenario(page,s)}
  catch(e){
    const msg=String(e.message||e).split('\n')[0];
    errors.push(name+' scenario: '+msg);
    report.scenarios[name]={skipped:true,error:msg};
    await page.keyboard.up('w').catch(()=>{});
    await page.keyboard.up('Shift').catch(()=>{});
    await page.keyboard.up('Space').catch(()=>{});
  }
  console.log(name,JSON.stringify(report.scenarios[name]));
};

const startProfile=async cdp=>{
  await cdp.send('Profiler.setSamplingInterval',{interval:200});
  await cdp.send('Profiler.start');
};
const stopProfile=async cdp=>{
  const {profile}=await cdp.send('Profiler.stop');
  const nodes=new Map(profile.nodes.map(n=>[n.id,n]));
  const self=new Map();
  const samples=profile.samples||[],deltas=profile.timeDeltas||[];
  let totalMs=0;
  for(let i=0;i<samples.length;i++){
    const n=nodes.get(samples[i]);
    const d=(deltas[i]||0)/1000;
    if(!n||!(d>0))continue;
    totalMs+=d;
    const f=n.callFrame,url=f.url.split('/').pop()||'(inline)';
    const key=(f.functionName||'(anonymous)')+'  '+url+':'+(f.lineNumber+1);
    self.set(key,(self.get(key)||0)+d);
  }
  const total=Math.max(1,totalMs);
  return {sampledMs:+totalMs.toFixed(0),
    top:[...self].sort((a,b)=>b[1]-a[1]).slice(0,25).map(([fn,ms])=>({fn,ms:+ms.toFixed(1),share:+(ms/total*100).toFixed(1)}))};
};

try{
  // --- frame and startup probe on the shipped bundle ----------------------
  let page=await newPage(prodHtml);
  await readyForScenario(page);
  const readyAt=await page.evaluate(()=>+performance.now().toFixed(1));
  await settle(page);
  report.build=await readStartup(page,join(root,edition));
  report.build.readyAt=readyAt;

  report.scenarios={};
  const foot={
    setup:async p=>{
      await p.evaluate(()=>{const g=debugGame;g.jobs.start(null);g.jumpTo(g.byId.arco||g.places[0])});
    },
    hold:async p=>{await p.keyboard.down('Shift');await p.keyboard.down('w')},
    release:async p=>{await p.keyboard.up('w');await p.keyboard.up('Shift')},
  };
  const drive={
    setup:async p=>{
      await p.evaluate(()=>{
        const g=debugGame;
        g.data.cash=1000000;
        const spot=g.places.find(q=>/liberdade/i.test(q.name))||g.byId.arco||g.places[0];
        g.jobs.start(null);g.jumpTo(spot);
      });
      await p.keyboard.press('g');
      await p.locator('[data-action="takeCar"]:visible').first().click();
      await p.waitForFunction(()=>debugGame.driver.driving);
      await p.evaluate(start=>{
        const g=debugGame,c=g.driver.car;
        if(g.hud.screen)g.resume();
        g.input.clear();
        // Straight eastbound stretch along Av. Padre Júlio Fragata.
        c.set(start.x,start.z,start.a,g.w);
        g.driver.yaw=start.a;
        g.driver.pitch=-.139;
        g.driver.updateCamera(0,{},true);
        g.city.update(start.x,start.z,true);
        g.traffic.reset();
        const dx=Math.sin(start.a),dz=-Math.cos(start.a);
        for(const v of g.traffic.cars){
          if(!v.root.visible||Math.abs(v.y-c.y)>3)continue;
          const rx=v.x-c.x,rz=v.z-c.z;
          const ahead=rx*dx+rz*dz,side=Math.abs(-rx*dz+rz*dx);
          if(ahead>-8&&ahead<180&&side<4)v.root.visible=false;
        }
        g.canvas.focus();
      },DRIVE_START);
    },
    hold:async p=>{await p.keyboard.down('w')},
    release:async p=>{await p.keyboard.up('w')},
  };
  const fly={
    setup:async p=>{
      await p.evaluate(()=>{const g=debugGame;g.jobs.start(null);g.jumpTo(g.byId.arco||g.places[0])});
      await p.keyboard.press('Escape');
      await p.locator('[data-action="cheats"]').click();
      await p.locator('#personalFly').click();
      await p.locator('[data-action="resume"]:visible').first().click();
      await p.keyboard.down('Space');
      await p.waitForFunction(()=>debugGame.driver.p.agl>45,null,{timeout:30000});
      await p.keyboard.up('Space');
    },
    hold:async p=>{await p.keyboard.down('Shift');await p.keyboard.down('w')},
    release:async p=>{await p.keyboard.up('w');await p.keyboard.up('Shift')},
  };
  // Each scenario gets a fresh page so drag from the previous one (a rolling
  // car, an active flight) cannot change the workload being measured.
  if(critical){
    // Keep the live game loop, including shadows and moving traffic. Allow
    // the campus to finish streaming before the normal scenario warm-up.
    for(const [name,view] of Object.entries(CRITICAL_VIEWS)){
      await attempt(page,name,{
        setup:async p=>{
          await p.evaluate(view=>{
            const g=debugGame;
            g.jobs.start(null);
            g.jumpTo({...view,region:'tecmaia'});
            g.setTimeOfDay(780);g.setWeather('clear');
            g.driver.mode=1;
            g.driver.updateCamera(0,{},true);
            const {x,z,level}=g.driver.p;
            if(g.w.region!=='tecmaia'||Math.hypot(view.x-x,view.z-z)>.1||level!==(view.level??null))
              throw Error('Critical Manufacturing profile position is no longer accessible');
          },view);
          await ready(p);
        },
      });
    }
  }else if(!flag('ablate')&&!activityAblate){
    await attempt(page,'foot',foot);
  }
  await page.close();

  if(!critical&&!flag('ablate')&&!activityAblate){
    page=await newPage(prodHtml);
    await readyForScenario(page);await settle(page);
    await attempt(page,'fly',fly);
    await page.close();

    page=await newPage(prodHtml);
    await readyForScenario(page);await settle(page);
    await attempt(page,'drive',drive);
    await page.close();
  }else if(flag('ablate')){
    // Ablation: one graphics switch at a time, from the same viewpoint.
    page=await newPage(prodHtml);
    await readyForScenario(page);await settle(page);
    report.ablate=[];
    const set=async o=>page.evaluate(o=>{
      const g=debugGame,s=g.atmo.sun.shadow;
      g.data.shadows=o.shadows;g.data.effects=o.effects;g.data.renderScale=o.scale;g.applyGraphics();
      if(o.people!==undefined)for(const p of g.traffic.people)
        p.root.traverse(v=>{if(v.isMesh)v.castShadow=o.people});
      if(o.throttle){g.atmo.low=true;s.autoUpdate=false;g.atmo.shadowAt=null;s.needsUpdate=true}
    },o);
    const conditions=[
      {name:'high',o:{shadows:true,effects:true,scale:1,people:true}},
      {name:'pedestrians cast no shadows',o:{shadows:true,effects:true,scale:1,people:false}},
      {name:'shadows at 5 Hz',o:{shadows:true,effects:true,scale:1,people:true,throttle:true}},
      {name:'pedestrians off + shadows at 5 Hz',o:{shadows:true,effects:true,scale:1,people:false,throttle:true}},
      {name:'high again',o:{shadows:true,effects:true,scale:1,people:true}},
      {name:'half resolution',o:{shadows:true,effects:true,scale:.5,people:true}},
      {name:'no effects',o:{shadows:true,effects:false,scale:1,people:true}},
    ];
    for(const c of conditions){
      await page.evaluate(()=>{const g=debugGame;g.jobs.start(null);g.jumpTo(g.byId.arco||g.places[0])});
      await settle(page);
      // Re-apply the full High state first so a previous condition cannot leak
      // into this one, then apply the switch under test.
      await page.evaluate(()=>{const g=debugGame;g.data.shadows=true;g.data.effects=true;g.data.renderScale=1;g.applyGraphics();
        for(const p of g.traffic.people)p.root.traverse(o=>{if(o.isMesh)o.castShadow=true});
        g.atmo.shadowAt=null;g.atmo.sun.shadow.needsUpdate=true});
      await page.waitForTimeout(300);
      await set(c.o);
      await page.waitForTimeout(400);
      await page.evaluate(()=>{window.__samples=[];window.__lastLoop=0});
      await startFrames(page);
      if(!flag('still')){await page.keyboard.down('Shift');await page.keyboard.down('w')}
      await page.waitForTimeout(seconds*1000);
      if(!flag('still')){await page.keyboard.up('w');await page.keyboard.up('Shift')}
      const s=warmSamples(await stopFrames(page));
      const programs=await page.evaluate(()=>debugGame.renderer.info.programs.length);
      report.ablate.push({name:c.name,programs,...summarize(s),
        cpuMs:{p50:pct(s.map(x=>x.cpu),.5),p95:pct(s.map(x=>x.cpu),.95)}});
    }
    await page.close();
  }

  // --- street activity A/B from one fixed viewpoint -----------------------
  if(activityAblate){
    page=await newPage(prodHtml);
    await readyForScenario(page);
    await page.evaluate(()=>{const g=debugGame;g.jobs.start(null);g.jumpTo(g.byId.arco||g.places[0])});
    await settle(page);
    report.activityAblate=[];
    for(const level of ['off','quiet','standard','busy']){
      await page.evaluate(a=>{debugGame.data.activity=a;debugGame.traffic.reset()},level);
      await settle(page);
      await page.waitForTimeout(800);
      const pool=await page.evaluate(()=>({
        people:debugGame.traffic.countPeople,
        cars:debugGame.traffic.countCars,
        visiblePeople:debugGame.traffic.people.filter(p=>p.root.visible).length,
        visibleCars:debugGame.traffic.cars.filter(v=>v.root.visible).length,
        proxies:debugGame.traffic.people.filter(p=>p.far).length,
      }));
      await page.evaluate(()=>{window.__samples=[];window.__lastLoop=0});
      await startFrames(page);
      await page.waitForTimeout(seconds*1000);
      const s=warmSamples(await stopFrames(page));
      report.activityAblate.push({level,pool,...summarize(s),
        cpuMs:{p50:pct(s.map(x=>x.cpu),.5),p95:pct(s.map(x=>x.cpu),.95)}});
      console.log('activity '+level,JSON.stringify(report.activityAblate.at(-1)));
    }
    await page.close();
  }

  // --- CPU profile on an unminified build ---------------------------------
  if(flag('cpu')){
    const out=join(outDir,'index.profile.html');
    await compile({minify:false,out});
    if(outDir!==root){
      mkdirSync(join(outDir,'hd'),{recursive:true});
      for(const size of [1024,2048]){
        const file='hd/streets-'+size+'.js';
        copyFileSync(join(root,file),join(outDir,file));
      }
    }
    const p=await browser.newPage({offline:true,viewport});
    p.setDefaultTimeout(20000);
    await p.addInitScript(({key,settings})=>localStorage.setItem(key,JSON.stringify({
      version:1,visits:[],cars:[],...settings
    })),{key:SAVE_KEY,settings:PRESETS[preset]});
    await instrument(p);
    const cdp=await p.context().newCDPSession(p);
    await cdp.send('Profiler.enable');

    await startProfile(cdp);
    await p.goto(profileHtml+'?test',{timeout:120000});
    await ready(p);
    const boot=await stopProfile(cdp);
    report.bootCpu=boot.top;
    report.bootSampledMs=boot.sampledMs;

    await settle(p);
    await startProfile(cdp);
    await p.keyboard.down('Shift');await p.keyboard.down('w');
    await p.waitForTimeout(Math.min(12000,seconds*1000));
    await p.keyboard.up('w');await p.keyboard.up('Shift');
    const walk=await stopProfile(cdp);
    report.cpu=walk.top;
    report.walkSampledMs=walk.sampledMs;
    await p.close();
  }
}catch(e){
  errors.push(String(e&&e.stack||e));
}finally{
  await browser.close();
}

report.errors=errors;
writeFileSync(join(outDir,'report.json'),JSON.stringify(report,null,2));

const b=report.build||{},r=b.renderer||{},sc=report.scenarios||{};
const lines=[
  '# Performance probe',
  '',
  `Generated ${report.when} · ${preset} · ${r.gpu||'unknown GPU'} · ${(r.size||[]).join('x')} @ dpr ${r.dpr} ${r.software?'(software)':''} · street activity ${report.activity}`,
  '',
  '## Startup',
  '',
  `- ${edition}: ${b.htmlMB} MiB · JS heap after boot: ${b.heapMB} MB`,
  `- ambient pool: ${b.traffic?`${b.traffic.activity} · ${b.traffic.people} pedestrians/${b.traffic.visiblePeople} visible · ${b.traffic.cars} vehicles/${b.traffic.visibleCars} visible`:'none'}`,
  `- game loop start: ${b.start} ms · first rAF request: ${b.perf?.marks?.firstRaf} ms · world settled: ${b.readyAt} ms`,
  `- base64 decode: ${(b.perf?.atob||[]).map(x=>x.mb+' MiB in '+(x.end-x.start).toFixed(1)+' ms').join(', ')}`,
  `- inflate + JSON parse: ${(b.perf?.parse||[]).map(x=>x.mb+' MiB in '+(x.end-x.start).toFixed(1)+' ms').join(', ')}`,
  `- long tasks: ${(b.perf?.long||[]).slice(0,8).map(x=>x.ms+' ms @'+x.start).join(', ')||'none'}`,
  '',
  '## Scenarios',
  '',
  '| Scenario | mode | moved | speed | fps | 1% low | frame p50 | frame p95 | CPU p50 | CPU p95 | calls p50/p95 | triangles p95 | heap end |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...(Object.keys(sc).length?Object.entries(sc).map(([n,s])=>s.skipped
    ?`| ${n} | skipped: ${s.error} | | | | | | | | | | |`
    :`| ${n} | ${s.mode} | ${s.moved} m | ${s.speed==null?'—':s.speed+' m/s'} | ${s.fps} | ${s.onePercentLow} | ${s.frameMs.p50} | ${s.frameMs.p95} | ${s.cpuMs.p50} | ${s.cpuMs.p95} | ${s.calls.p50}/${s.calls.p95} | ${s.triangles.p95} | ${s.heapMB.end} MB |`):['| — | | | | | | | | | | | |']),
];
if(targetFPS)lines.push('', 'Target of '+targetFPS+' FPS at '+width+'×'+height+' on '+edition);
for(const [name,s] of Object.entries(sc))if(!s.skipped)
  lines.push('',name+' GPU p50/p95 in ms — '+(s.gpuMs.p50==null?'unavailable':s.gpuMs.p50+'/'+s.gpuMs.p95));
if(report.ablate){
  lines.push('','## Ablation (one graphics switch at a time)','',
    '| Condition | mean | p50 | p95 | p99 | CPU p50 | calls p50 | triangles p50 | programs |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...report.ablate.map(a=>`| ${a.name} | ${a.frameMs.mean} | ${a.frameMs.p50} | ${a.frameMs.p95} | ${a.frameMs.p99} | ${a.cpuMs.p50} | ${a.calls.p50} | ${a.triangles.p50} | ${a.programs} |`));
}
if(report.activityAblate){
  lines.push('','## Street activity (same page and viewpoint)','',
    '| Activity | pool | proxies | fps | 1% low | frame p50 | frame p95 | CPU p50 | calls p50 | triangles p50 |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...report.activityAblate.map(a=>`| ${a.level} | ${a.pool.visiblePeople}/${a.pool.people} people · ${a.pool.visibleCars}/${a.pool.cars} vehicles | ${a.pool.proxies} | ${a.fps} | ${a.onePercentLow} | ${a.frameMs.p50} | ${a.frameMs.p95} | ${a.cpuMs.p50} | ${a.calls.p50} | ${a.triangles.p50} |`));
}
if(report.bootCpu){
  lines.push('',`## CPU self time during startup (unminified build, ${report.bootSampledMs} ms sampled)`,'',
    '| Function | ms | % |','| --- | ---: | ---: |',
    ...report.bootCpu.map(x=>`| \`${x.fn}\` | ${x.ms} | ${x.share} |`));
}
if(report.cpu){
  lines.push('',`## CPU self time while walking (unminified build, ${report.walkSampledMs} ms sampled)`,'',
    '| Function | ms | % |','| --- | ---: | ---: |',
    ...report.cpu.map(x=>`| \`${x.fn}\` | ${x.ms} | ${x.share} |`));
}
lines.push('',`Errors: ${errors.length?errors.join('; '):'none'}`,'');
writeFileSync(join(outDir,'report.md'),lines.join('\n'));
console.log(lines.join('\n'));
if(errors.length)process.exitCode=1;
}

const invokedDirectly=process.argv[1]&&
  resolve(process.argv[1]).toLowerCase()===fileURLToPath(import.meta.url).toLowerCase();
if(invokedDirectly)await main();
