// Capture a Google Street View image and the matching Braga Open City view
// for a spot, then write a labelled side-by-side comparison.
//
// Usage:
//   node tools/compare.mjs "Rua do Sol Nascente 33, Braga"
//   node tools/compare.mjs --coords 41.526023,-8.441695 --heading 210
//
// The Google Street View Static API key is read from the environment or from
// .cache/google/maps.key. It is never printed. Street View imagery stays in
// .cache/ (gitignored) and is for local visual study only.
import {browserChannels} from '../tools/browser-channels.mjs';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve, join, relative, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const GEO_LAT0=41.55, GEO_LON0=-8.425;
const GEO_MX=83427.9, GEO_MZ=111062.1;
const DEFAULT_API_BASE='https://maps.googleapis.com/maps/api';
const DEFAULT_NOMINATIM='https://nominatim.openstreetmap.org';
const DEFAULT_KEY_FILES=['.cache/google/maps.key','.cache/google/key'];
const STREET_VIEW_USER_AGENT='BragaOpenCityCompare/1.0 (local visual comparison tool)';

export const HELP=`Compare a Braga spot with Google Street View.

Usage:
  npm run compare -- "<address or place>" [options]
  node tools/compare.mjs --coords <lat,lon> [options]
  node tools/compare.mjs --lat <lat> --lon <lon> [options]

Input:
  <address>             Address or place name, looked up with OpenStreetMap Nominatim.
  --address <text>      Same as a positional address.
  -c, --coords <lat,lon>
                        Latitude,longitude coordinates (also accepts a copied Maps URL).
  --lat <deg>           Latitude with --lon.
  --lon <deg>           Longitude with --lat.

Street View view:
  --heading <deg|auto>  Compass heading, clockwise from north (0=N, 90=E).
                        Default: auto, which faces the searched point from the panorama
                        when it is at least 2 m away, otherwise north.
  --pitch <deg>         Camera pitch, positive up. Default: 0.
  --fov <deg>           Horizontal field of view, 10-120. Default: 90.
  --size <WxH>          Street View image size, each side up to 640. Default: 640x360.
  --radius <m>          Panorama search radius in metres. Default: 50.

Game and output:
  --time <HH:MM>        Time of day for the game screenshot. Default: 13:00.
  --hud                 Keep the game HUD, markers and player character visible.
                        By default they are hidden for an unobstructed view.
  --out <dir>           Output directory. Default: .cache/compare/<location-slug>.
  --key-file <path>     Google API key file. Default: GOOGLE_MAPS_API_KEY or
                        GOOGLE_STREET_VIEW_API_KEY, then .cache/google/maps.key.
  -h, --help            Show this help.

Outputs in the chosen directory: streetview.jpg, game.png, comparison.png and
compare.json. The key must be allowed to use the Street View Static API. Google
imagery is for local study only; .cache/ is gitignored, so do not commit it.
`;

const isObject=v=>v!==null&&typeof v==='object';
const finite=v=>typeof v==='number'&&Number.isFinite(v);

export function normaliseHeading(deg){
  if(!finite(deg))throw new Error('Heading must be a number of degrees or "auto".');
  return ((deg%360)+360)%360;
}

export function parseTime(text){
  const match=String(text).trim().match(/^(\d{1,2}):(\d{2})$/);
  if(!match)throw new Error(`Time "${text}" must be HH:MM (for example 13:00).`);
  const h=Number(match[1]), m=Number(match[2]);
  if(h>23||m>59)throw new Error(`Time "${text}" must be between 00:00 and 23:59.`);
  return h*60+m;
}

export function formatTime(minutes){
  const m=((Math.floor(minutes)%1440)+1440)%1440;
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}

export function parseSize(text){
  const match=String(text).trim().toLowerCase().match(/^(\d+)x(\d+)$/);
  if(!match)throw new Error(`Size "${text}" must look like 640x360.`);
  const width=Number(match[1]), height=Number(match[2]);
  if(width<1||height<1||width>640||height>640)
    throw new Error(`Street View size ${text} is outside the 640x640 maximum (use e.g. 640x360).`);
  return {width,height,text:`${width}x${height}`};
}

export function parseCoordinates(text){
  const raw=String(text).trim();
  let match=raw.match(/^(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)$/);
  if(!match){
    match=raw.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)||
      raw.match(/[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i)||
      raw.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  }
  if(!match)return null;
  return validateLatLon(Number(match[1]),Number(match[2]));
}

export function validateLatLon(lat,lon,label='Coordinates'){
  if(!finite(lat)||!finite(lon))
    throw new Error(`${label} must be numeric latitude and longitude values.`);
  if(lat<-90||lat>90||lon<-180||lon>180)
    throw new Error(`${label} ${lat},${lon} are outside valid latitude/longitude ranges.`);
  return {lat,lon};
}

function optionValue(argv,i,name,inline){
  if(inline!==undefined)return {value:inline,next:i};
  if(i+1>=argv.length)throw new Error(`Option ${name} needs a value. Try --help.`);
  return {value:argv[i+1],next:i+1};
}

function numberOption(name,value){
  const n=Number(value);
  if(!Number.isFinite(n))throw new Error(`${name} must be a number (got "${value}").`);
  return n;
}

export function parseArgs(argv){
  const opts={
    address:null,coords:null,lat:null,lon:null,
    heading:'auto',pitch:0,fov:90,size:'640x360',radius:50,
    time:'13:00',hud:false,out:null,keyFile:null,help:false
  };
  const positional=[];
  const take=(i,name)=>{
    const arg=argv[i],eq=arg.indexOf('=');
    const key=eq>-1?arg.slice(0,eq):arg, inline=eq>-1?arg.slice(eq+1):undefined;
    const got=optionValue(argv,i,key,inline);
    opts[name]=got.value;
    return got.next;
  };
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(arg==='--'){positional.push(...argv.slice(i+1));break}
    if(arg==='-h'||arg==='--help'){opts.help=true;continue}
    if(!arg.startsWith('-')||/^-\d/.test(arg)){positional.push(arg);continue}
    const flag=arg.includes('=')?arg.slice(0,arg.indexOf('=')):arg;
    switch(flag){
      case '--address':i=take(i,'address');break;
      case '-c':case '--coords':i=take(i,'coords');break;
      case '--lat':i=take(i,'lat');break;
      case '--lon':i=take(i,'lon');break;
      case '--heading':i=take(i,'heading');break;
      case '--pitch':i=take(i,'pitch');break;
      case '--fov':i=take(i,'fov');break;
      case '--size':i=take(i,'size');break;
      case '--radius':i=take(i,'radius');break;
      case '--time':i=take(i,'time');break;
      case '--hud':opts.hud=true;break;
      case '--out':i=take(i,'out');break;
      case '--key-file':i=take(i,'keyFile');break;
      default:throw new Error(`Unknown option ${flag}. Try --help.`);
    }
  }
  if(positional.length){
    if(opts.address)throw new Error('Give the address either positionally or with --address, not both.');
    opts.address=positional.join(' ');
  }
  if(opts.help)return opts;

  const hasCoords=!!opts.coords;
  const hasPair=opts.lat!==null||opts.lon!==null;
  if(opts.address&&(hasCoords||hasPair))
    throw new Error('Give either an address or coordinates, not both.');
  if(hasCoords&&hasPair)
    throw new Error('Give either --coords or --lat/--lon, not both.');
  if(hasPair&&(opts.lat===null||opts.lon===null))
    throw new Error('Give both --lat and --lon.');
  if(!opts.address&&!hasCoords&&!hasPair)
    throw new Error('Give an address/place or coordinates. Try --help.');
  if(hasCoords){
    const parsed=parseCoordinates(opts.coords);
    if(!parsed)throw new Error(`Could not read coordinates "${opts.coords}". Use "lat,lon", e.g. 41.526,-8.4417.`);
    opts.coords=parsed;
  }
  if(hasPair)opts.coords=validateLatLon(Number(opts.lat),Number(opts.lon),'--lat/--lon');
  delete opts.lat;delete opts.lon;

  if(opts.heading!=='auto')opts.heading=normaliseHeading(numberOption('--heading',opts.heading));
  opts.pitch=numberOption('--pitch',opts.pitch);
  if(opts.pitch<-90||opts.pitch>90)throw new Error('--pitch must be between -90 and 90 degrees.');
  opts.fov=numberOption('--fov',opts.fov);
  if(opts.fov<10||opts.fov>120)throw new Error('--fov must be between 10 and 120 degrees.');
  const size=parseSize(opts.size);opts.size=size.text;opts.sizeWidth=size.width;opts.sizeHeight=size.height;
  opts.radius=numberOption('--radius',opts.radius);
  if(opts.radius<0||opts.radius>50000)throw new Error('--radius must be between 0 and 50000 metres.');
  opts.radius=Math.round(opts.radius);
  opts.timeMinutes=parseTime(opts.time);
  opts.time=formatTime(opts.timeMinutes);
  return opts;
}

export function geoToGame(lat,lon){
  return {
    x:(lon-GEO_LON0)*GEO_MX,
    z:(GEO_LAT0-lat)*GEO_MZ
  };
}

export function haversineMeters(a,b){
  const R=6371008.8, rad=Math.PI/180;
  const dLat=(b.lat-a.lat)*rad, dLon=(b.lon-a.lon)*rad;
  const s=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLon/2)**2;
  return 2*R*Math.asin(Math.min(1,Math.sqrt(s)));
}

// Compass bearing from a to b: 0 north, 90 east, 180 south, 270 west.
export function bearingDegrees(from,to){
  const rad=Math.PI/180;
  const lat=(from.lat+to.lat)*.5*rad;
  const north=(to.lat-from.lat);
  const east=(to.lon-from.lon)*Math.cos(lat);
  return normaliseHeading(Math.atan2(east,north)/rad);
}

export function chooseHeading(target,pano,requested='auto'){
  if(requested!=='auto')return normaliseHeading(Number(requested));
  if(haversineMeters(target,pano)<2)return 0;
  return normaliseHeading(bearingDegrees(pano,target));
}

export function slugify(text){
  const slug=String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  return (slug||'location').slice(0,64).replace(/-+$/,'');
}

export function apiBase(env=process.env){
  return (env.GOOGLE_STREETVIEW_API_BASE||env.STREETVIEW_API_BASE||DEFAULT_API_BASE).replace(/\/+$/,'');
}

export function findApiKey(opts={},env=process.env,cwd=process.cwd()){
  const clean=value=>{
    const key=String(value??'').trim();
    return key||null;
  };
  if(opts.keyFile){
    const path=resolve(cwd,opts.keyFile);
    if(!existsSync(path))throw new Error(`API key file not found: ${path}`);
    const key=clean(readFileSync(path,'utf8'));
    if(!key)throw new Error(`API key file is empty: ${path}`);
    return key;
  }
  for(const name of ['GOOGLE_STREET_VIEW_API_KEY','GOOGLE_MAPS_API_KEY']){
    const key=clean(env[name]);
    if(key)return key;
  }
  for(const rel of DEFAULT_KEY_FILES){
    const path=join(ROOT,rel);
    if(!existsSync(path))continue;
    const key=clean(readFileSync(path,'utf8'));
    if(key)return key;
  }
  throw new Error('Google Street View API key not found. Enable the Street View Static API, then set GOOGLE_MAPS_API_KEY (or GOOGLE_STREET_VIEW_API_KEY), pass --key-file <path>, or save the key in .cache/google/maps.key.');
}

export function metadataUrl({lat,lon,radius=50,key,base=DEFAULT_API_BASE}){
  const url=new URL(base.replace(/\/+$/,'')+'/streetview/metadata');
  url.searchParams.set('location',`${lat},${lon}`);
  url.searchParams.set('radius',String(radius));
  url.searchParams.set('source','outdoor');
  url.searchParams.set('key',key);
  return url;
}

export function streetViewImageUrl({panoId,heading,pitch=0,fov=90,size='640x360',key,base=DEFAULT_API_BASE}){
  const url=new URL(base.replace(/\/+$/,'')+'/streetview');
  url.searchParams.set('size',size);
  url.searchParams.set('pano',panoId);
  url.searchParams.set('heading',String(Math.round(normaliseHeading(heading)*100)/100));
  url.searchParams.set('pitch',String(pitch));
  url.searchParams.set('fov',String(fov));
  url.searchParams.set('return_error_code','true');
  url.searchParams.set('key',key);
  return url;
}

function apiReason(data,fallback=''){
  if(isObject(data)){
    const parts=[data.status,data.error_message].filter(Boolean);
    if(parts.length)return parts.join(': ');
  }
  return fallback;
}

async function readErrorBody(res){
  try{
    const text=(await res.text()).trim();
    if(!text)return '';
    try{
      const data=JSON.parse(text);
      return apiReason(data)||text.slice(0,240);
    }catch{return text.slice(0,240)}
  }catch{return ''}
}

export async function geocodeAddress(address,{fetchImpl=fetch,base=DEFAULT_NOMINATIM,env=process.env}={}){
  const url=new URL(base.replace(/\/+$/,'')+'/search');
  url.searchParams.set('format','jsonv2');
  url.searchParams.set('limit','1');
  url.searchParams.set('q',address);
  const res=await fetchImpl(url,{headers:{
    'User-Agent':env.NOMINATIM_USER_AGENT||STREET_VIEW_USER_AGENT,
    'Accept':'application/json'
  }});
  if(!res.ok)throw new Error(`Address lookup failed (HTTP ${res.status}).`);
  const data=await res.json();
  if(!Array.isArray(data)||!data.length)throw new Error(`No address or place found for "${address}".`);
  const first=data[0];
  const {lat,lon}=validateLatLon(Number(first.lat),Number(first.lon),'Address lookup result');
  return {lat,lon,label:first.display_name||address,source:'OpenStreetMap Nominatim'};
}

export async function streetViewMetadata({lat,lon,radius=50,key,fetchImpl=fetch,base=DEFAULT_API_BASE}){
  const url=metadataUrl({lat,lon,radius,key,base});
  const res=await fetchImpl(url,{headers:{Accept:'application/json'}});
  const text=await res.text();
  let data=null;
  try{data=JSON.parse(text)}catch{}
  if(!res.ok)throw new Error(`Street View metadata request failed (HTTP ${res.status}${apiReason(data)?': '+apiReason(data):''}).`);
  const status=data?.status||'UNKNOWN_ERROR';
  if(status!=='OK'){
    if(status==='ZERO_RESULTS'||status==='NOT_FOUND')
      throw new Error(`No Google Street View panorama within ${radius} m of ${lat.toFixed(6)},${lon.toFixed(6)}. Try a larger --radius or street-level coordinates.`);
    if(status==='REQUEST_DENIED'||status==='OVER_QUERY_LIMIT'||status==='INVALID_REQUEST')
      throw new Error(`Street View request rejected (${apiReason(data,status)}). Check that GOOGLE_MAPS_API_KEY has the Street View Static API enabled and accepts this request.`);
    throw new Error(`Street View metadata failed (${apiReason(data,status)}).`);
  }
  const loc=data.location||{};
  const panoLat=Number(loc.lat??loc.latitude), panoLon=Number(loc.lng??loc.longitude??loc.lon);
  const panoId=data.pano_id||data.panoId;
  if(!panoId||!finite(panoLat)||!finite(panoLon))
    throw new Error('Street View metadata did not include a panorama location and ID.');
  validateLatLon(panoLat,panoLon,'Street View panorama location');
  return {
    panoId,
    lat:panoLat,
    lon:panoLon,
    date:data.date||null,
    copyright:data.copyright||null
  };
}

export async function fetchStreetViewImage({panoId,heading,pitch,fov,size,key,fetchImpl=fetch,base=DEFAULT_API_BASE}){
  const url=streetViewImageUrl({panoId,heading,pitch,fov,size,key,base});
  const res=await fetchImpl(url);
  if(!res.ok){
    const reason=await readErrorBody(res);
    throw new Error(`Street View image request failed (HTTP ${res.status}${reason?': '+reason:''}).`);
  }
  const type=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  const bytes=Buffer.from(await res.arrayBuffer());
  if(!type.startsWith('image/')||!bytes.length)
    throw new Error(`Street View did not return an image (content-type ${type||'unknown'}).`);
  return {bytes,contentType:type};
}

export function imageMime(contentType,bytes){
  if(contentType&&contentType.startsWith('image/'))return contentType;
  if(bytes.length>3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return 'image/jpeg';
  if(bytes.length>7&&bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47)return 'image/png';
  return 'image/jpeg';
}

function htmlEscape(value){
  return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

export function comparisonHtml({
  title,subtitle,streetDataUrl,gameDataUrl,streetCaption,gameCaption
}){
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${htmlEscape(title)}</title>
<style>
  :root{color-scheme:dark}
  *{box-sizing:border-box}
  html,body{margin:0;background:#121316;color:#f0f1f4}
  body{font-family:"Segoe UI",Arial,sans-serif;padding:20px 24px 24px}
  header{display:flex;align-items:baseline;justify-content:space-between;gap:24px;margin:0 2px 16px}
  h1{font-size:26px;line-height:1.2;margin:0;font-weight:650;letter-spacing:.1px}
  .sub{font-size:14px;color:#9da3ae;white-space:nowrap}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
  figure{margin:0;min-width:0}
  .frame{background:#08090b;border:1px solid #2a2d34;line-height:0;overflow:hidden}
  img{display:block;width:100%;height:auto}
  figcaption{padding:10px 2px 0;font-size:16px;line-height:1.35;color:#dfe2e8}
  figcaption b{font-weight:650;color:#fff}
</style></head><body>
<header><h1>${htmlEscape(title)}</h1><div class="sub">${htmlEscape(subtitle)}</div></header>
<section class="grid">
  <figure><div class="frame"><img src="${streetDataUrl}" alt="Google Street View"></div><figcaption>${streetCaption}</figcaption></figure>
  <figure><div class="frame"><img src="${gameDataUrl}" alt="Braga Open City game screenshot"></div><figcaption>${gameCaption}</figcaption></figure>
</section></body></html>`;
}

async function launchBrowser(){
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

async function waitForGame(page){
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

export async function captureGame({
  x,z,headingRad,pitch=0,fov=90,timeMinutes=780,clean=true,
  outPath,viewport={width:1280,height:720},settle=1800
}){
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport,deviceScaleFactor:1});
    page.setDefaultTimeout(20000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const url=pathToFileURL(join(ROOT,'index.html')).href+'?test';
    await page.goto(url,{timeout:60000});
    await waitForGame(page);
    const state=await page.evaluate(({x,z,a,pitch,timeMinutes,fov,clean})=>{
      const g=debugGame;
      g.setTimeOfDay(timeMinutes);
      g.setWeather('clear');
      if(!g.jumpTo({x,z,a}))throw new Error('The game refused to jump to the requested spot.');
      g.driver.pitch=Math.max(-.73,Math.min(.91,pitch));
      g.driver.updateCamera(0,{},true);
      const vertical=2*Math.atan(Math.tan(fov*Math.PI/360)/g.camera.aspect)*180/Math.PI;
      const originalUpdate=g.driver.updateCamera.bind(g.driver);
      g.driver.updateCamera=(dt,input,snap)=>{
        originalUpdate(dt,input,snap);
        g.camera.fov=vertical;
        g.camera.updateProjectionMatrix();
      };
      if(clean){
        const originalRender=g.renderView.bind(g);
        g.renderView=(scene,camera)=>{
          const hidden=[];
          for(const obj of [g.driver.walker.root,g.markers.group,g.markers.ring,g.markers.light,g.guide.mesh,g.football.reticle]){
            if(!obj)continue;
            hidden.push([obj,obj.visible]);
            obj.visible=false;
          }
          try{originalRender(scene,camera)}
          finally{for(const [obj,visible] of hidden)obj.visible=visible}
        };
      }
      g.city.update(g.driver.position.x,g.driver.position.z,true);
      return {
        x:g.driver.position.x,z:g.driver.position.z,y:g.driver.position.y,
        heading:g.driver.yaw,pitch:g.driver.pitch
      };
    },{x,z,a:headingRad,pitch,fov,timeMinutes,clean});
    if(clean)await page.addStyleTag({content:'#game{display:none!important}'});
    await page.waitForFunction(()=>debugGame.info().frames>3&&debugGame.city.queue.length===0,null,{timeout:60000});
    if(settle>0)await page.waitForTimeout(settle);
    await page.screenshot({path:outPath});
    await page.close();
    if(errors.length)console.warn('compare: game page reported errors:',errors.slice(0,3).join('; '));
    return state;
  }finally{
    await browser.close();
  }
}

async function composeImage({streetBytes,streetType,gameBytes,streetCaption,gameCaption,title,subtitle,outPath}){
  const {chromium}=await import('playwright-core');
  const args=['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'];
  let browser;
  if(process.env.BROWSER_PATH){
    browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args});
  }else{
    for(const channel of browserChannels()){
      try{browser=await chromium.launch({channel,headless:true,args});break}catch{}
    }
  }
  if(!browser)throw new Error('Could not launch a browser to compose the comparison image.');
  try{
    const page=await browser.newPage({viewport:{width:1920,height:800},deviceScaleFactor:1});
    const streetDataUrl=`data:${imageMime(streetType,streetBytes)};base64,${streetBytes.toString('base64')}`;
    const gameDataUrl=`data:${imageMime('image/png',gameBytes)};base64,${gameBytes.toString('base64')}`;
    const html=comparisonHtml({
      title,subtitle,streetDataUrl,gameDataUrl,
      streetCaption,gameCaption
    });
    await page.setContent(html,{waitUntil:'load'});
    await page.waitForFunction(()=>Array.from(document.images).every(image=>image.complete&&image.naturalWidth>0));
    const height=await page.evaluate(()=>Math.ceil(document.body.getBoundingClientRect().height));
    await page.setViewportSize({width:1920,height:Math.max(240,height)});
    await page.screenshot({path:outPath});
    await page.close();
  }finally{
    await browser.close();
  }
}

function gameBounds(){
  const city=JSON.parse(gunzipSync(readFileSync(join(ROOT,'assets','city.json.gz'))));
  if(!Array.isArray(city.bounds)||city.bounds.length<4)throw new Error('assets/city.json.gz has no world bounds.');
  return city.bounds;
}

function insideBounds({x,z},bounds){
  return x>bounds[0]&&z>bounds[1]&&x<bounds[2]&&z<bounds[3];
}

function displayPath(path,cwd=process.cwd()){
  const rel=relative(cwd,path);
  return rel&&!rel.startsWith('..')?rel:path;
}

export async function runCompare(argv=process.argv.slice(2),{
  cwd=process.cwd(),env=process.env,fetchImpl=fetch
}={}){
  const opts=parseArgs(argv);
  if(opts.help)return {help:true,text:HELP};
  const key=findApiKey(opts,env,cwd);
  const base=apiBase(env);

  let target,title;
  if(opts.coords){
    target={...opts.coords,label:`${opts.coords.lat.toFixed(6)}, ${opts.coords.lon.toFixed(6)}`,source:'coordinates'};
    title=target.label;
  }else{
    console.log(`Looking up "${opts.address}"…`);
    const geocoded=await geocodeAddress(opts.address,{fetchImpl,env});
    target={lat:geocoded.lat,lon:geocoded.lon,label:geocoded.label,source:geocoded.source};
    title=opts.address||geocoded.label;
  }
  console.log(`Target: ${target.label} (${target.lat.toFixed(6)}, ${target.lon.toFixed(6)})`);

  const pano=await streetViewMetadata({lat:target.lat,lon:target.lon,radius:opts.radius,key,fetchImpl,base});
  const panoDistance=haversineMeters(target,pano);
  const heading=chooseHeading(target,pano,opts.heading);
  console.log(`Street View: panorama ${pano.panoId}, ${panoDistance.toFixed(1)} m from target, heading ${heading.toFixed(1)}°`);

  const game=geoToGame(pano.lat,pano.lon);
  const bounds=gameBounds();
  if(!insideBounds(game,bounds)){
    throw new Error(`The Street View panorama at ${pano.lat.toFixed(6)},${pano.lon.toFixed(6)} is outside the Braga game world (${game.x.toFixed(0)}, ${game.z.toFixed(0)}).`);
  }

  const street=await fetchStreetViewImage({
    panoId:pano.panoId,heading,pitch:opts.pitch,fov:opts.fov,size:opts.size,
    key,fetchImpl,base
  });

  const outDir=opts.out?resolve(cwd,opts.out):join(cwd,'.cache','compare',slugify(opts.address||`${target.lat.toFixed(5)}-${target.lon.toFixed(5)}`));
  mkdirSync(outDir,{recursive:true});
  const streetPath=join(outDir,'streetview.jpg');
  const gamePath=join(outDir,'game.png');
  const comparisonPath=join(outDir,'comparison.png');
  const metaPath=join(outDir,'compare.json');
  writeFileSync(streetPath,street.bytes);

  // The game's yaw/a uses the same convention as compass heading: clockwise
  // from north, 0 = north, with +x east and +z south.
  const headingRad=heading*Math.PI/180;
  const pitchRad=opts.pitch*Math.PI/180;
  console.log(`Capturing game at x=${game.x.toFixed(1)}, z=${game.z.toFixed(1)}…`);
  const gameState=await captureGame({
    x:game.x,z:game.z,headingRad,pitch:pitchRad,fov:opts.fov,
    timeMinutes:opts.timeMinutes,clean:!opts.hud,outPath:gamePath
  });
  const gameBytes=readFileSync(gamePath);

  const streetBits=[
    'Google Street View',
    pano.date?pano.date:null,
    pano.copyright?pano.copyright:null
  ].filter(Boolean).join(' · ');
  const gameBits=[
    '<b>Braga Open City</b> (game)',
    `${opts.time} · heading ${heading.toFixed(0)}°`
  ].join(' · ');
  const subtitle=`panorama ${pano.lat.toFixed(5)}, ${pano.lon.toFixed(5)} · heading ${heading.toFixed(1)}° · fov ${opts.fov}°`;
  await composeImage({
    streetBytes:street.bytes,streetType:street.contentType,
    gameBytes,
    streetCaption:htmlEscape(streetBits),
    gameCaption:gameBits,
    title,subtitle,outPath:comparisonPath
  });

  const metadata={
    query:opts.address||`${target.lat},${target.lon}`,
    target:{lat:target.lat,lon:target.lon,label:target.label,source:target.source},
    streetView:{
      panoId:pano.panoId,lat:pano.lat,lon:pano.lon,date:pano.date,copyright:pano.copyright,
      distanceToTargetM:Number(panoDistance.toFixed(2)),
      headingDeg:Number(heading.toFixed(2)),headingMode:opts.heading,
      pitchDeg:opts.pitch,fovDeg:opts.fov,size:opts.size,radiusM:opts.radius,
      note:'Google Street View imagery is for local study only. Do not commit or publish it.'
    },
    game:{
      x:Number(game.x.toFixed(2)),z:Number(game.z.toFixed(2)),
      placedX:Number(gameState.x.toFixed(2)),placedZ:Number(gameState.z.toFixed(2)),
      placedY:Number(gameState.y.toFixed(2)),
      headingDeg:Number(((((gameState.heading*180/Math.PI)%360)+360)%360).toFixed(2)),
      pitchDeg:Number((gameState.pitch*180/Math.PI).toFixed(2)),
      time:opts.time,hud:opts.hud,viewport:'1280x720'
    },
    files:{
      streetView:'streetview.jpg',game:'game.png',
      comparison:'comparison.png',metadata:'compare.json'
    }
  };
  writeFileSync(metaPath,JSON.stringify(metadata,null,2)+'\n');

  const paths=[comparisonPath,streetPath,gamePath,metaPath].map(path=>displayPath(path,cwd));
  console.log('Wrote:\n'+paths.map(path=>'  '+path).join('\n'));
  const inCache=outDir.startsWith(join(cwd,'.cache')+sep)||outDir.startsWith(join(ROOT,'.cache')+sep);
  if(!inCache)
    console.warn('compare: output is outside .cache/; Google Street View imagery is study-only and must not be committed.');
  return {outDir,files:{comparison:comparisonPath,streetView:streetPath,game:gamePath,metadata:metaPath},metadata};
}

const invokedDirectly=process.argv[1]&&
  resolve(process.argv[1]).toLowerCase()===fileURLToPath(import.meta.url).toLowerCase();

if(invokedDirectly){
  runCompare().then(result=>{
    if(result.help)console.log(result.text);
  }).catch(error=>{
    console.error('compare: '+(error?.message||String(error)));
    process.exitCode=1;
  });
}
