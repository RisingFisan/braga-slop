// Query Mapillary panoramas and flat photos near any Braga coordinate and
// save thumbnails for local visual study. The token is read from
// .cache/mapillary/token (or MAPILLARY_TOKEN) and is never printed.
//
// Usage:
//   node tools/mapillary.mjs --at -553.1,849.1 --radius 80 --kind any
//   npm run refs -- --at 2169.8,878.7 --limit 8
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const GEO_LAT0=41.55, GEO_LON0=-8.425;
const GEO_MX=83427.9, GEO_MZ=111062.1;
const DEFAULT_BASE='https://graph.mapillary.com';
const DEFAULT_TOKEN_FILE='.cache/mapillary/token';
const FIELDS='id,captured_at,compass_angle,geometry,is_pano,thumb_1024_url,thumb_2048_url,width,height';

export const HELP=`Find Mapillary reference photos near a Braga game coordinate.

Usage:
  npm run refs -- --at <x,z> [options]
  node tools/mapillary.mjs --lat <lat> --lon <lon> [options]

Input:
  --at <x,z>            Game coordinate in metres, e.g. --at -553.1,849.1.
  --lat <deg> --lon <deg>
                        Latitude/longitude instead of game coordinates.

Query:
  --radius <m>          Search radius in metres. Default: 80.
  --kind <any|pano|flat>
                        Filter by panorama or flat photo. Default: any.
  --limit <n>           Download thumbnails for the first n candidates.
                        Default: 12.
  --no-download         Write candidates.json only.
  --out <dir>           Output directory. Default: .cache/refs/<location>.
  --token-file <path>   Mapillary token file. Default: MAPILLARY_TOKEN or
                        .cache/mapillary/token.
  -h, --help            Show this help.

Each candidate records capture date, distance from the target, photo type,
centre compass heading and aim (degrees between the photo heading and the
target). Inspect thumbnails before extracting views: skip tunnel, underpass,
bus-interior or vehicle-mounted frames that hide the street surface. Read a
candidate's heading and choose a bearing for tools/extract_pano.py.
`;

const finite=v=>typeof v==='number'&&Number.isFinite(v);

export function toLatLon(x,z){
  return {
    lat:GEO_LAT0-z/GEO_MZ,
    lon:GEO_LON0+x/GEO_MX
  };
}

export function fromLatLon(lat,lon){
  return {x:(lon-GEO_LON0)*GEO_MX,z:(GEO_LAT0-lat)*GEO_MZ};
}

export function bboxAround(lat,lon,radius){
  const dLat=radius/110574;
  const dLon=radius/(111320*Math.cos(lat*Math.PI/180));
  return [lon-dLon,lat-dLat,lon+dLon,lat+dLat].map(v=>v.toFixed(6)).join(',');
}

export function toGame(lat,lon){
  return fromLatLon(lat,lon);
}

export function normaliseAngle(deg){
  return ((deg%360)+360)%360;
}

function angleDifference(a,b){
  return Math.abs(((a-b+540)%360)-180);
}

export function parseArgs(argv=[]){
  const opts={coords:null,lat:null,lon:null,radius:80,kind:'any',limit:12,download:true,out:null,tokenFile:null,help:false};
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
    if(arg==='-h'||arg==='--help'){opts.help=true;continue}
    if(arg==='--no-download'){opts.download=false;continue}
    if(!arg.startsWith('-'))throw new Error(`Unexpected argument "${arg}". Try --help.`);
    const flag=arg.includes('=')?arg.slice(0,arg.indexOf('=')):arg;
    switch(flag){
      case '--at':case '--coords':i=take(i,'coords');break;
      case '--lat':i=take(i,'lat');break;
      case '--lon':i=take(i,'lon');break;
      case '--radius':i=take(i,'radius');break;
      case '--kind':i=take(i,'kind');break;
      case '--limit':i=take(i,'limit');break;
      case '--out':i=take(i,'out');break;
      case '--token-file':i=take(i,'tokenFile');break;
      default:throw new Error(`Unknown option ${flag}. Try --help.`);
    }
  }
  if(opts.help)return opts;
  const hasCoords=opts.coords!==null,hasPair=opts.lat!==null||opts.lon!==null;
  if(hasCoords&&hasPair)throw new Error('Give either --at or --lat/--lon, not both.');
  if(!hasCoords&&!hasPair)throw new Error('Give a target with --at <x,z> or --lat/--lon. Try --help.');
  if(hasCoords){
    const match=String(opts.coords).trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)$/);
    if(!match)throw new Error(`Could not read --at "${opts.coords}". Use x,z such as -553.1,849.1.`);
    const x=Number(match[1]),z=Number(match[2]);
    opts.target={x,z,...toLatLon(x,z),source:'game'};
  }else{
    if(opts.lat===null||opts.lon===null)throw new Error('Give both --lat and --lon.');
    const lat=numberOpt('--lat',opts.lat),lon=numberOpt('--lon',opts.lon);
    if(lat<-90||lat>90||lon<-180||lon>180)throw new Error('Coordinates are outside valid latitude/longitude ranges.');
    opts.target={...fromLatLon(lat,lon),lat,lon,source:'geo'};
  }
  opts.radius=numberOpt('--radius',opts.radius);
  if(opts.radius<0||opts.radius>20000)throw new Error('--radius must be between 0 and 20000 metres.');
  opts.radius=Math.round(opts.radius);
  opts.limit=numberOpt('--limit',opts.limit);
  if(!Number.isInteger(opts.limit)||opts.limit<0||opts.limit>100)
    throw new Error('--limit must be an integer between 0 and 100.');
  if(!['any','pano','flat'].includes(opts.kind))
    throw new Error('--kind must be any, pano or flat.');
  if(!opts.out){
    const tag=`refs-${Math.round(opts.target.x)}-${Math.round(opts.target.z)}-r${opts.radius}`;
    opts.out=join('.cache','refs',tag.replace(/[^a-z0-9-]+/gi,'-').replace(/^-+|-+$/g,'')||'refs');
  }
  opts.tokenFile=resolve(opts.tokenFile||DEFAULT_TOKEN_FILE);
  return opts;
}

export function findToken(opts={},env=process.env){
  if(env.MAPILLARY_TOKEN&&String(env.MAPILLARY_TOKEN).trim())return String(env.MAPILLARY_TOKEN).trim();
  if(opts.tokenFile&&existsSync(opts.tokenFile)){
    const token=readFileSync(opts.tokenFile,'utf8').trim();
    if(token)return token;
  }
  throw new Error(`Mapillary token not found. Save a read-only client token at .cache/mapillary/token, pass --token-file <path>, or set MAPILLARY_TOKEN. Get one from https://www.mapillary.com/dashboard/developers (Register Application, read scope).`);
}

export function selectCandidates(images,{lat,lon,radius=80,kind='any'}){
  const kx=111320*Math.cos(lat*Math.PI/180),ky=110574;
  const rows=[];
  for(const image of images||[]){
    if(!image||!image.geometry||!Array.isArray(image.geometry.coordinates))continue;
    const pano=!!image.is_pano;
    if(kind==='pano'&&!pano)continue;
    if(kind==='flat'&&pano)continue;
    const [lonP,latP]=image.geometry.coordinates;
    if(!finite(lonP)||!finite(latP))continue;
    const dx=(lonP-lon)*kx,dz=(lat-latP)*ky;
    const dist=Math.hypot(dx,dz);
    if(dist>radius+5)continue;
    const heading=finite(image.compass_angle)?normaliseAngle(image.compass_angle):null;
    const bearingFromCenter=normaliseAngle(Math.atan2(dx,-dz)*180/Math.PI);
    const toward=normaliseAngle(bearingFromCenter+180);
    const aim=heading===null?null:angleDifference(heading,toward);
    const date=image.captured_at?new Date(+image.captured_at).toISOString().slice(0,10):'';
    const {x,z}=fromLatLon(latP,lonP);
    rows.push({
      id:String(image.id),
      date,pano,lat:latP,lon:lonP,
      gameX:Number(x.toFixed(1)),gameZ:Number(z.toFixed(1)),
      dist:Number(dist.toFixed(1)),
      heading:heading===null?null:Number(heading.toFixed(1)),
      toward:Number(toward.toFixed(1)),
      aim:aim===null?null:Number(aim.toFixed(1)),
      width:image.width??null,height:image.height??null,
      thumb:image.thumb_1024_url||image.thumb_2048_url||null
    });
  }
  rows.sort((a,b)=>b.date.localeCompare(a.date)||a.dist-b.dist||a.id.localeCompare(b.id));
  return rows;
}

export async function queryImages(target,radius,{token,fetchImpl=fetch,base=DEFAULT_BASE}={}){
  const bbox=bboxAround(target.lat,target.lon,radius);
  let url=`${base.replace(/\/+$/,'')}/images?access_token=${encodeURIComponent(token)}&bbox=${bbox}&fields=${FIELDS}&limit=2000`;
  const all=[];
  while(url){
    const res=await fetchImpl(url);
    if(!res.ok)throw new Error(`Mapillary request failed (HTTP ${res.status}). Check the token scope and network access.`);
    const data=await res.json();
    all.push(...(data?.data||[]));
    const next=data?.paging?.next;
    if(!next)break;
    // The API next URL already includes the token; keep it on our own origin
    // if a test base is supplied.
    url=next;
  }
  return all;
}

export async function run(argv=process.argv.slice(2),{cwd=process.cwd(),env=process.env,fetchImpl=fetch}={}){
  const opts=parseArgs(argv);
  if(opts.help)return {help:true,text:HELP};
  const token=findToken(opts,env);
  const images=await queryImages(opts.target,opts.radius,{token,fetchImpl});
  const candidates=selectCandidates(images,{
    lat:opts.target.lat,lon:opts.target.lon,radius:opts.radius,kind:opts.kind
  });
  const outDir=resolve(cwd,opts.out);
  mkdirSync(outDir,{recursive:true});
  const chosen=candidates.slice(0,opts.limit);
  if(opts.download){
    let index=0;
    for(const row of chosen){
      if(!row.thumb)continue;
      const res=await fetchImpl(row.thumb);
      if(!res.ok)continue;
      const bytes=Buffer.from(await res.arrayBuffer());
      if(!bytes.length)continue;
      row.file=`${String(index).padStart(2,'0')}.jpg`;
      writeFileSync(join(outDir,row.file),bytes);
      index++;
    }
  }
  const meta={
    query:opts.target,
    radiusM:opts.radius,
    kind:opts.kind,
    totalImages:images.length,
    candidates:candidates.map(row=>({...row,thumb:undefined}))
  };
  writeFileSync(join(outDir,'candidates.json'),JSON.stringify(meta,null,2)+'\n');
  const included=candidates.map(row=>({...row,thumb:undefined}));
  return {outDir,candidates:included,downloaded:chosen.filter(row=>row.file),text:
    `Found ${images.length} images, ${candidates.length} within ${opts.radius} m (${opts.kind}).\n`+
    `Wrote ${join(outDir,'candidates.json')} and ${chosen.filter(row=>row.file).length} thumbnails to ${outDir}.\n`+
    `Inspect thumbnails before extracting views. For a panorama, pass its heading as --heading to tools/extract_pano.py and choose a --bearing view direction.`
  };
}

const invokedDirectly=process.argv[1]&&
  resolve(process.argv[1]).toLowerCase()===fileURLToPath(import.meta.url).toLowerCase();

if(invokedDirectly){
  run().then(result=>{
    if(result.help)console.log(result.text);
    else{
      for(const [i,row] of result.candidates.slice(0,50).entries()){
        console.log(`${String(i).padStart(2)} ${row.id} ${row.date||'----------'} ${row.pano?'pano':'flat'} d=${row.dist}m aim=${row.aim??'-'} h=${row.heading??'-'} ${row.file||''}`);
      }
      console.log(result.text);
    }
  }).catch(error=>{
    console.error('refs: '+(error?.message||String(error)));
    process.exitCode=1;
  });
}
