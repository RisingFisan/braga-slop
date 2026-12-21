// Capture an in-game screenshot at a game coordinate without needing a
// Google Street View key. Supports ground-level, top-down aerial and orbit
// cameras for visual checks.
//
// Usage:
//   node tools/capture.mjs --at 1740,982 --heading 120 --out .cache/capture/spot.png
//   node tools/capture.mjs --at -553.1,849.1 --aerial 40
//   node tools/capture.mjs --at -553.1,849.1 --orbit 24 --heading 180
import {browserChannels} from '../tools/browser-channels.mjs';
import {WEATHER_ORDER} from '../src/settings/weather.js';
import {PRESETS} from '../src/settings/graphics.js';
import {SAVE_KEY} from '../src/progress/profile.js';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const DEFAULT_SIZE='1280x720';

export const HELP=`Capture a Braga Open City screenshot at a game coordinate.

Usage:
  npm run capture -- --at <x,z> [options]
  node tools/capture.mjs <x> <z> [options]

Position (game metres, same as debugGame):
  --at <x,z>            Target coordinate, e.g. --at -553.1,849.1.
  --level <id>          Ground camera's world layer (Braga Parque Piso 2: -2).
  <x> <z>               Two positional numbers are also accepted.

View:
  --heading <deg>       Compass bearing, clockwise from north (0=N, 90=E). Ground
                        camera looks this way. With --orbit it sets where the
                        camera stands around the target. Default: 0.
  --pitch <deg>         Camera pitch, positive up, -80..80. Default: 0.
  --fov <deg>           Horizontal field of view, 10..120. Default: 55.
  --preset <id>         potato, low, balanced, high or ultra.
  --weather <id>        clear, overcast, wet, rain, storm or auto.
  --time <HH:MM>        Time of day. Default: 13:00.
  --size <WxH>          Screenshot size, default ${DEFAULT_SIZE}. Use at least
                        1280x720 for map validation captures.
  --tecmaia             Use the TecMaia campus coordinate frame.
  --aerial <span>       Top-down aerial centred on --at. span is the view span
                        in metres. Cannot be combined with --orbit.
  --orbit <radius>      Orbit camera <radius> m from --at at the compass
                        --heading, looking back at the target. Cannot be
                        combined with --aerial.
  --hud                 Keep the HUD, markers and player character visible.
  --out <path.png>      Output file. Default: .cache/capture/<location>.png.
  -h, --help            Show this help.

Outputs a PNG and prints its path and camera metadata. The browser is the same
installed Chrome, Edge or Chromium used by the browser tests (override with
BROWSER_PATH).
`;

const finite=v=>typeof v==='number'&&Number.isFinite(v);

export function parseTime(text){
  const match=String(text).trim().match(/^(\d{1,2}):(\d{2})$/);
  if(!match)throw new Error(`Time "${text}" must be HH:MM (for example 13:00).`);
  const h=Number(match[1]),m=Number(match[2]);
  if(h>23||m>59)throw new Error(`Time "${text}" must be between 00:00 and 23:59.`);
  return h*60+m;
}

export function formatTime(minutes){
  const m=((Math.floor(minutes)%1440)+1440)%1440;
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}

export function parseSize(text){
  const match=String(text).trim().toLowerCase().match(/^(\d+)x(\d+)$/);
  if(!match)throw new Error(`Size "${text}" must look like ${DEFAULT_SIZE}.`);
  const width=Number(match[1]),height=Number(match[2]);
  if(width<320||height<320||width>3840||height>3840)
    throw new Error(`Size ${text} must be between 320x320 and 3840x3840.`);
  return {width,height,text:`${width}x${height}`};
}

export function normaliseHeading(deg){
  const n=Number(deg);
  if(!finite(n))throw new Error(`Heading "${deg}" must be a number of degrees.`);
  return ((n%360)+360)%360;
}

function parsePair(text){
  const match=String(text).trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)$/);
  if(!match)return null;
  return {x:Number(match[1]),z:Number(match[2])};
}

export function slugify(text){
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'capture';
}

export function parseArgs(argv=[]){
  const opts={
    at:null,heading:0,pitch:0,fov:55,time:'13:00',size:DEFAULT_SIZE,
    aerial:null,orbit:null,hud:false,out:null,help:false
  };
  const positional=[];
  const take=(i,name)=>{
    const arg=argv[i],eq=arg.indexOf('=');
    const key=eq>-1?arg.slice(0,eq):arg,inline=eq>-1?arg.slice(eq+1):undefined;
    if(inline!==undefined){opts[name]=inline;return i}
    if(i+1>=argv.length)throw new Error(`Option ${key} needs a value. Try --help.`);
    opts[name]=argv[i+1];return i+1;
  };
  const numberOpt=(name,value)=>{
    const n=Number(value);
    if(!finite(n))throw new Error(`${name} must be a number (got "${value}").`);
    return n;
  };
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(arg==='--'){positional.push(...argv.slice(i+1));break}
    if(arg==='-h'||arg==='--help'){opts.help=true;continue}
    if(!arg.startsWith('-')||/^-\d/.test(arg)){positional.push(arg);continue}
    const flag=arg.includes('=')?arg.slice(0,arg.indexOf('=')):arg;
    switch(flag){
      case '--at':case '--coords':case '--x-z':i=take(i,'at');break;
      case '--heading':i=take(i,'heading');break;
      case '--level':i=take(i,'level');break;
      case '--pitch':i=take(i,'pitch');break;
      case '--fov':i=take(i,'fov');break;
      case '--time':i=take(i,'time');break;
      case '--preset':i=take(i,'preset');if(!Object.hasOwn(PRESETS,opts.preset))throw Error('Unknown preset');break;
      case '--weather':i=take(i,'weather');if(!WEATHER_ORDER.includes(opts.weather))throw Error('Unknown weather');break;
      case '--size':i=take(i,'size');break;
      case '--tecmaia':opts.region='tecmaia';break;
      case '--aerial':i=take(i,'aerial');break;
      case '--orbit':i=take(i,'orbit');break;
      case '--out':i=take(i,'out');break;
      case '--hud':opts.hud=true;break;
      default:throw new Error(`Unknown option ${flag}. Try --help.`);
    }
  }
  if(opts.help)return opts;

  if(opts.at!==null){
    if(positional.length)throw new Error('Give the position with either --at or two positional numbers, not both.');
    const pair=parsePair(opts.at);
    if(!pair)throw new Error(`Could not read --at "${opts.at}". Use x,z such as -553.1,849.1.`);
    opts.x=pair.x;opts.z=pair.z;
  }else if(positional.length===2){
    opts.x=Number(positional[0]);opts.z=Number(positional[1]);
    if(!finite(opts.x)||!finite(opts.z))throw new Error('Positional x and z must be numbers.');
  }else if(positional.length){
    throw new Error('Give the target as --at <x,z> or two positional numbers <x> <z>.');
  }else{
    throw new Error('Give a target position with --at <x,z> or <x> <z>. Try --help.');
  }
  delete opts.at;

  opts.heading=normaliseHeading(numberOpt('--heading',opts.heading));
  if(opts.level!==undefined){
    opts.level=numberOpt('--level',opts.level);
    if(!Number.isInteger(opts.level))throw new Error('--level must be an integer.');
  }
  opts.pitch=numberOpt('--pitch',opts.pitch);
  if(opts.pitch<-80||opts.pitch>80)throw new Error('--pitch must be between -80 and 80 degrees.');
  opts.fov=numberOpt('--fov',opts.fov);
  if(opts.fov<10||opts.fov>120)throw new Error('--fov must be between 10 and 120 degrees.');
  opts.timeMinutes=parseTime(opts.time);
  opts.time=formatTime(opts.timeMinutes);
  const size=parseSize(opts.size);
  opts.size=size.text;opts.sizeWidth=size.width;opts.sizeHeight=size.height;

  if(opts.aerial!==null){
    opts.aerial=numberOpt('--aerial',opts.aerial);
    if(opts.aerial<5||opts.aerial>1200)throw new Error('--aerial span must be between 5 and 1200 metres.');
    // At altitude the walking camera's near plane loses enough depth
    // precision for millimetres of kerb underlay to show through asphalt.
    opts.aerialNear=opts.aerial*.04;
  }
  if(opts.orbit!==null){
    opts.orbit=numberOpt('--orbit',opts.orbit);
    if(opts.orbit<2||opts.orbit>2000)throw new Error('--orbit radius must be between 2 and 2000 metres.');
  }
  if(opts.aerial!==null&&opts.orbit!==null)
    throw new Error('Give either --aerial or --orbit, not both.');
  opts.mode=opts.aerial!==null?'aerial':opts.orbit!==null?'orbit':'ground';
  if(!opts.out){
    const tag=slugify(`${opts.x.toFixed(1)}-${opts.z.toFixed(1)}-${opts.mode}`+
      (opts.mode==='ground'?`-h${Math.round(opts.heading)}`:''));
    opts.out=join('.cache','capture',`${tag}.png`);
  }
  return opts;
}

export async function launchBrowser(){
  const {chromium}=await import('playwright-core');
  const args=['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'];
  if(process.platform==='win32')args.push('--use-angle=d3d11');
  if(process.env.BROWSER_PATH){
    try{return await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args})}
    catch(cause){throw new Error(`Could not launch BROWSER_PATH (${process.env.BROWSER_PATH}): ${cause.message}`,{cause})}
  }
  for(const channel of browserChannels()){
    try{return await chromium.launch({channel,headless:true,args})}catch{}
  }
  throw new Error('Could not launch Chrome, Edge or Chromium. Install one or set BROWSER_PATH to its executable.');
}

export async function waitForGame(page){
  try{
    await page.waitForFunction(()=>window.debugGame&&debugGame.info().frames>3&&debugGame.city.queue.length===0,null,{timeout:90000});
  }catch(cause){
    const state=await page.evaluate(()=>({
      status:document.getElementById('status')?.textContent||'',
      renderer:window.debugGame?.info?.()||null,
      hidden:document.hidden
    })).catch(()=>null);
    throw new Error(`The game did not become ready: ${JSON.stringify(state)}`,{cause});
  }
}

export async function capture(opts,{cwd=process.cwd()}={}){
  const outPath=resolve(cwd,opts.out);
  mkdirSync(dirname(outPath),{recursive:true});
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({
      viewport:{width:opts.sizeWidth,height:opts.sizeHeight},deviceScaleFactor:1
    });
    page.setDefaultTimeout(20000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    if(opts.preset)await page.addInitScript(({key,settings})=>localStorage.setItem(key,
      JSON.stringify({version:1,visits:[],cars:[],...settings})),{key:SAVE_KEY,settings:PRESETS[opts.preset]});
    const url=pathToFileURL(join(ROOT,'index.html')).href+'?test';
    await page.goto(url,{timeout:60000});
    await waitForGame(page);
    await page.evaluate(()=>debugGame.texturesReady);
    const headingRad=opts.heading*Math.PI/180,pitchRad=opts.pitch*Math.PI/180;
    const setup=await page.evaluate(({opts,headingRad,pitchRad})=>{
      const g=debugGame;
      g.setTimeOfDay(opts.timeMinutes);
      g.setWeather(opts.weather||'clear');
      const pos={region:opts.region,x:opts.x,z:opts.z,a:headingRad,level:opts.level};
      if(!g.jumpTo(pos))throw new Error('The game refused to jump to the requested spot.');
      const clean=!opts.hud;
      const hide=(g,during)=>{
        const hidden=[];
        for(const obj of [g.driver.walker.root,g.markers.group,g.markers.ring,g.markers.light,g.guide.mesh,g.football.reticle]){
          if(!obj)continue;
          hidden.push([obj,obj.visible]);
          if(during===undefined)obj.visible=false;
        }
        return hidden;
      };
      if(opts.mode==='ground'){
        g.driver.pitch=Math.max(-.73,Math.min(.91,pitchRad));
        g.driver.updateCamera(0,{},true);
        const vertical=2*Math.atan(Math.tan(opts.fov*Math.PI/360)/g.camera.aspect)*180/Math.PI;
        const originalUpdate=g.driver.updateCamera.bind(g.driver);
        g.driver.updateCamera=(dt,input,snap)=>{
          originalUpdate(dt,input,snap);
          g.camera.fov=vertical;
          g.camera.updateProjectionMatrix();
        };
        if(clean){
          const originalRender=g.renderView.bind(g);
          g.renderView=(scene,camera)=>{
            const hidden=hide(g);
            try{originalRender(scene,camera)}
            finally{for(const [obj,visible] of hidden)obj.visible=visible}
          };
        }
      }else if(clean){
        hide(g);
      }
      g.city.update(g.driver.position.x,g.driver.position.z,true);
      return {x:g.driver.position.x,z:g.driver.position.z,y:g.driver.position.y};
    },{opts,headingRad,pitchRad});
    if(!opts.hud)await page.addStyleTag({content:'#game{display:none!important}'});
    await page.waitForFunction(()=>debugGame.info().frames>3&&debugGame.city.queue.length===0,null,{timeout:60000});
    await page.waitForTimeout(500);

    let placed=setup;
    if(opts.mode==='ground'){
      await page.screenshot({path:outPath});
    }else{
      const result=await page.evaluate(({opts,headingRad})=>{
        const g=debugGame,w=g.w;
        const cam=g.camera.clone();
        cam.aspect=opts.sizeWidth/opts.sizeHeight;
        cam.fov=2*Math.atan(Math.tan(opts.fov*Math.PI/360)/cam.aspect)*180/Math.PI;
        if(opts.mode==='aerial')cam.near=opts.aerialNear;
        cam.updateProjectionMatrix();
        const floorY=w.floor(opts.x,opts.z,null);
        if(opts.mode==='aerial'){
          const span=opts.aerial;
          const y=floorY+span*1.35;
          cam.position.set(opts.x,y,opts.z-span*.65);
          cam.lookAt(opts.x,floorY,opts.z);
        }else{
          const a=headingRad;
          const px=opts.x+Math.sin(a)*opts.orbit,pz=opts.z-Math.cos(a)*opts.orbit;
          const eye=w.floor(px,pz,null)+1.7;
          const pitch=opts.pitch*Math.PI/180;
          cam.position.set(px,eye,pz);
          cam.lookAt(opts.x,floorY+1+Math.tan(pitch)*opts.orbit,opts.z);
          g.__capturePos={x:px,z:pz,y:eye};
        }
        cam.updateMatrixWorld(true);
        g.atmo.update(cam,g.__capturePos||{x:cam.position.x,y:cam.position.y,z:cam.position.z},g.data.clock,0);
        const hidden=[];
        if(!opts.hud){
          for(const obj of [g.driver.walker.root,g.markers.group,g.markers.ring,g.markers.light,g.guide.mesh,g.football.reticle]){
            if(!obj)continue;
            hidden.push([obj,obj.visible]);obj.visible=false;
          }
        }
        try{g.renderer.render(g.scene,cam)}
        finally{for(const [obj,visible] of hidden)obj.visible=visible}
        const data=g.renderer.domElement.toDataURL('image/png');
        return {data,placed:g.__capturePos||null};
      },{opts,headingRad});
      writeFileSync(outPath,Buffer.from(result.data.split(',')[1],'base64'));
      if(result.placed)placed={x:result.placed.x,y:result.placed.y,z:result.placed.z};
    }
    if(errors.length)throw Error('Game page reported errors: '+errors.slice(0,3).join('; '));
    return {outPath,meta:{
      x:placed.x,z:placed.z,y:placed.y,mode:opts.mode,
      headingDeg:opts.heading,pitchDeg:opts.pitch,fovDeg:opts.fov,
      time:opts.time,size:opts.size,hud:opts.hud,
      aerialSpan:opts.aerial,orbitRadius:opts.orbit
    }};
  }finally{
    await browser.close();
  }
}

const invokedDirectly=process.argv[1]&&
  resolve(process.argv[1]).toLowerCase()===fileURLToPath(import.meta.url).toLowerCase();

if(invokedDirectly){
  try{
    const opts=parseArgs(process.argv.slice(2));
    if(opts.help){
      console.log(HELP);
    }else{
      const result=await capture(opts);
      console.log(JSON.stringify({out:result.outPath,...result.meta},null,2));
    }
  }catch(error){
    console.error('capture: '+(error?.message||String(error)));
    process.exitCode=1;
  }
}
