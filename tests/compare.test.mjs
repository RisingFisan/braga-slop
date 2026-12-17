import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  HELP, parseArgs, parseCoordinates, parseSize, parseTime, formatTime,
  normaliseHeading, validateLatLon, geoToGame, haversineMeters,
  bearingDegrees, chooseHeading, slugify, findApiKey, apiBase,
  metadataUrl, streetViewImageUrl, geocodeAddress, streetViewMetadata,
  fetchStreetViewImage, imageMime, comparisonHtml
} from '../tools/compare.mjs';

const jsonResponse=(data,{status=200,ok=status>=200&&status<300}={})=>({
  ok,status,headers:new Headers({'content-type':'application/json'}),
  async text(){return JSON.stringify(data)},
  async json(){return data}
});
const imageResponse=(bytes,type='image/jpeg')=>({
  ok:true,status:200,headers:new Headers({'content-type':type}),
  async arrayBuffer(){return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}
});

test('parseCoordinates accepts lat,lon, copied Maps URLs and rejects bad values',()=>{
  assert.deepEqual(parseCoordinates('41.526023, -8.441695'),{lat:41.526023,lon:-8.441695});
  assert.deepEqual(parseCoordinates('41.526023;-8.441695'),{lat:41.526023,lon:-8.441695});
  assert.deepEqual(parseCoordinates('https://www.google.com/maps/@41.526,-8.4417,17z'),{lat:41.526,lon:-8.4417});
  assert.deepEqual(parseCoordinates('https://maps.google.com/?q=41.55,-8.425'),{lat:41.55,lon:-8.425});
  assert.deepEqual(parseCoordinates('https://www.google.com/maps/place/X/data=!3d41.5!4d-8.4'),{lat:41.5,lon:-8.4});
  assert.equal(parseCoordinates('Rua do Sol Nascente 33, Braga'),null);
  assert.throws(()=>parseCoordinates('91,0'),/latitude\/longitude/);
  assert.throws(()=>parseCoordinates('41,181'),/latitude\/longitude/);
  assert.throws(()=>validateLatLon(NaN,0),/numeric/);
});

test('parseArgs handles addresses, coordinate pairs and options',()=>{
  const address=parseArgs(['Rua','do','Sol','Nascente','33,','Braga']);
  assert.equal(address.address,'Rua do Sol Nascente 33, Braga');
  assert.equal(address.heading,'auto');
  assert.equal(address.timeMinutes,780);
  assert.equal(address.fov,90);
  assert.equal(address.size,'640x360');
  assert.equal(address.hud,false);
  assert.equal(parseArgs(['Braga','--hud']).hud,true);

  const coords=parseArgs([
    '--coords=41.526,-8.4417','--heading','-90','--pitch','-3.5',
    '--fov','80','--size','600x400','--radius','25','--time','9:05',
    '--out','.cache/custom','--key-file','secret.key'
  ]);
  assert.deepEqual(coords.coords,{lat:41.526,lon:-8.4417});
  assert.equal(coords.heading,270);
  assert.equal(coords.pitch,-3.5);
  assert.equal(coords.fov,80);
  assert.deepEqual([coords.size,coords.sizeWidth,coords.sizeHeight],['600x400',600,400]);
  assert.equal(coords.radius,25);
  assert.equal(coords.time,'09:05');
  assert.equal(coords.timeMinutes,545);
  assert.equal(coords.out,'.cache/custom');
  assert.equal(coords.keyFile,'secret.key');

  const pair=parseArgs(['--lat','41.55','--lon','-8.425']);
  assert.deepEqual(pair.coords,{lat:41.55,lon:-8.425});
  assert.equal(parseArgs(['--help']).help,true);
  assert.match(HELP,/GOOGLE_MAPS_API_KEY/);
});

test('parseArgs rejects conflicting, missing and invalid options',()=>{
  assert.throws(()=>parseArgs([]),/Give an address/);
  assert.throws(()=>parseArgs(['somewhere','--coords','41,-8']),/not both/);
  assert.throws(()=>parseArgs(['--coords','41,-8','--lat','41','--lon','-8']),/not both/);
  assert.throws(()=>parseArgs(['--lat','41']),/both --lat and --lon/);
  assert.throws(()=>parseArgs(['--coords','not-coordinates']),/Could not read coordinates/);
  assert.throws(()=>parseArgs(['--place','Braga']),/Unknown option/);
  assert.throws(()=>parseArgs(['Braga','--heading']),/needs a value/);
  assert.throws(()=>parseArgs(['Braga','--heading','north']),/must be a number/);
  assert.throws(()=>parseArgs(['Braga','--pitch','91']),/between -90 and 90/);
  assert.throws(()=>parseArgs(['Braga','--fov','9']),/between 10 and 120/);
  assert.throws(()=>parseArgs(['Braga','--fov','121']),/between 10 and 120/);
  assert.throws(()=>parseArgs(['Braga','--size','641x360']),/640x640 maximum/);
  assert.throws(()=>parseArgs(['Braga','--size','wide']),/must look like/);
  assert.throws(()=>parseArgs(['Braga','--radius','-1']),/between 0 and 50000/);
  assert.throws(()=>parseArgs(['Braga','--time','24:00']),/between 00:00 and 23:59/);
});

test('time, size and heading helpers normalise and validate',()=>{
  assert.equal(parseTime('07:30'),450);
  assert.equal(formatTime(450),'07:30');
  assert.equal(formatTime(1440+5),'00:05');
  assert.equal(normaliseHeading(-90),270);
  assert.equal(normaliseHeading(720+45),45);
  assert.deepEqual(parseSize('640x360'),{width:640,height:360,text:'640x360'});
  assert.throws(()=>parseSize('0x360'),/640x640 maximum/);
});

test('coordinates map to the exact packed game projection',()=>{
  assert.deepEqual(geoToGame(41.55,-8.425),{x:0,z:0});
  // OSM house 33 (way 340340880): 41.526023, -8.4416948.
  const house=geoToGame(41.526023,-8.4416948);
  assert.ok(Math.abs(house.x-(-1392.812))<.01);
  assert.ok(Math.abs(house.z-2662.936)<.01);
  const north=geoToGame(41.56,-8.425), east=geoToGame(41.55,-8.415);
  assert.ok(north.z<0,'north is negative z');
  assert.ok(east.x>0,'east is positive x');
});

test('heading auto faces the target from the panorama, or north when coincident',()=>{
  const pano={lat:41.526,lon:-8.4417};
  assert.ok(Math.abs(bearingDegrees(pano,{lat:41.5261,lon:-8.4417}))<.01,'north');
  assert.ok(Math.abs(bearingDegrees(pano,{lat:41.526,lon:-8.4416})-90)<.5,'east');
  assert.ok(Math.abs(bearingDegrees(pano,{lat:41.5259,lon:-8.4417})-180)<.01,'south');
  assert.ok(Math.abs(bearingDegrees(pano,{lat:41.526,lon:-8.4418})-270)<.5,'west');
  const targetEast={lat:41.526,lon:-8.4416};
  const heading=chooseHeading(targetEast,pano,'auto');
  assert.ok(Math.abs(heading-90)<.5);
  assert.equal(chooseHeading(pano,pano,'auto'),0);
  assert.equal(chooseHeading(targetEast,pano,135),135);
  assert.ok(haversineMeters({lat:41.55,lon:-8.425},{lat:41.551,lon:-8.425})>110);
});

test('slugify makes safe directory names from Portuguese addresses',()=>{
  assert.equal(slugify('Rua do Sol Nascente 33, Braga'),'rua-do-sol-nascente-33-braga');
  assert.equal(slugify('Sé de Braga — São João'),'se-de-braga-sao-joao');
  assert.equal(slugify('   '),'location');
  assert.ok(slugify('a'.repeat(100)).length<=64);
});

test('API key lookup reads files and environment without printing the key',()=>{
  const dir=mkdtempSync(join(tmpdir(),'braga-compare-'));
  try{
    writeFileSync(join(dir,'key.txt'),'  file-secret  \n');
    assert.equal(findApiKey({keyFile:'key.txt'}, {}, dir),'file-secret');
    assert.equal(findApiKey({}, {GOOGLE_STREET_VIEW_API_KEY:'env-one',GOOGLE_MAPS_API_KEY:'env-two'}),'env-one');
    assert.equal(findApiKey({}, {GOOGLE_MAPS_API_KEY:'env-two'}),'env-two');
    assert.throws(()=>findApiKey({keyFile:'missing.txt'}, {}, dir),/not found/);
    writeFileSync(join(dir,'empty.txt'),' \n');
    assert.throws(()=>findApiKey({keyFile:'empty.txt'}, {}, dir),/empty/);
    assert.throws(()=>findApiKey({}, {}),/GOOGLE_MAPS_API_KEY/);
  }finally{rmSync(dir,{recursive:true,force:true})}
  assert.equal(apiBase({GOOGLE_STREETVIEW_API_BASE:'http://127.0.0.1:1234/api/'}),'http://127.0.0.1:1234/api');
});

test('Street View URLs carry the panorama, framing and error flag',()=>{
  const meta=new URL(metadataUrl({lat:41.526,lon:-8.4417,radius:50,key:'k',base:'https://example.test/api'}));
  assert.equal(meta.origin+meta.pathname,'https://example.test/api/streetview/metadata');
  assert.equal(meta.searchParams.get('location'),'41.526,-8.4417');
  assert.equal(meta.searchParams.get('radius'),'50');
  assert.equal(meta.searchParams.get('source'),'outdoor');
  assert.equal(meta.searchParams.get('key'),'k');

  const image=new URL(streetViewImageUrl({
    panoId:'pano-123',heading:-90,pitch:-2.5,fov:80,size:'600x400',key:'k',base:'https://example.test/api/'
  }));
  assert.equal(image.origin+image.pathname,'https://example.test/api/streetview');
  assert.equal(image.searchParams.get('pano'),'pano-123');
  assert.equal(image.searchParams.get('heading'),'270');
  assert.equal(image.searchParams.get('pitch'),'-2.5');
  assert.equal(image.searchParams.get('fov'),'80');
  assert.equal(image.searchParams.get('size'),'600x400');
  assert.equal(image.searchParams.get('return_error_code'),'true');
});

test('geocodeAddress reads Nominatim and sends a user agent',async()=>{
  let seen;
  const result=await geocodeAddress('Rua do Sol Nascente 33, Braga',{
    base:'https://geo.test',
    fetchImpl:async (url,init)=>{
      seen={url:String(url),init};
      return jsonResponse([{lat:'41.5260230',lon:'-8.4416948',display_name:'33, Rua do Sol Nascente, Braga'}]);
    }
  });
  assert.deepEqual(result,{
    lat:41.526023,lon:-8.4416948,
    label:'33, Rua do Sol Nascente, Braga',source:'OpenStreetMap Nominatim'
  });
  const url=new URL(seen.url);
  assert.equal(url.pathname,'/search');
  assert.equal(url.searchParams.get('format'),'jsonv2');
  assert.equal(url.searchParams.get('limit'),'1');
  assert.equal(url.searchParams.get('q'),'Rua do Sol Nascente 33, Braga');
  assert.match(seen.init.headers['User-Agent'],/BragaOpenCityCompare/);
  await assert.rejects(()=>geocodeAddress('Nowhere',{
    base:'https://geo.test',fetchImpl:async()=>jsonResponse([])
  }),/No address or place found/);
});

test('streetViewMetadata returns panorama location and reports API failures',async()=>{
  const ok=await streetViewMetadata({
    lat:41.526,lon:-8.4417,radius:50,key:'k',
    fetchImpl:async()=>jsonResponse({
      status:'OK',pano_id:'abc',date:'2024-09',copyright:'© 2024 Google',
      location:{lat:41.52601,lng:-8.44165}
    })
  });
  assert.deepEqual(ok,{
    panoId:'abc',lat:41.52601,lon:-8.44165,date:'2024-09',copyright:'© 2024 Google'
  });
  await assert.rejects(()=>streetViewMetadata({
    lat:41.526,lon:-8.4417,key:'k',
    fetchImpl:async()=>jsonResponse({status:'ZERO_RESULTS'})
  }),/No Google Street View panorama within 50 m/);
  await assert.rejects(()=>streetViewMetadata({
    lat:41.526,lon:-8.4417,key:'k',
    fetchImpl:async()=>jsonResponse({status:'REQUEST_DENIED',error_message:'The provided API key is invalid.'})
  }),/Street View Static API enabled/);
  await assert.rejects(()=>streetViewMetadata({
    lat:41.526,lon:-8.4417,key:'k',
    fetchImpl:async()=>jsonResponse({status:'OK',pano_id:'abc',location:{}})
  }),/panorama location and ID/);
});

test('fetchStreetViewImage accepts images and rejects error pages',async()=>{
  const bytes=Uint8Array.from([0xff,0xd8,0xff,0xe0,1,2,3,4]);
  const got=await fetchStreetViewImage({
    panoId:'abc',heading:10,pitch:0,fov:90,size:'640x360',key:'k',
    fetchImpl:async()=>imageResponse(bytes)
  });
  assert.equal(got.contentType,'image/jpeg');
  assert.deepEqual([...got.bytes],[...bytes]);
  await assert.rejects(()=>fetchStreetViewImage({
    panoId:'abc',heading:10,key:'k',
    fetchImpl:async()=>({
      ok:false,status:404,headers:new Headers({'content-type':'application/json'}),
      async text(){return JSON.stringify({status:'NOT_FOUND',error_message:'No imagery'})}
    })
  }),/HTTP 404: NOT_FOUND: No imagery/);
  await assert.rejects(()=>fetchStreetViewImage({
    panoId:'abc',heading:10,key:'k',
    fetchImpl:async()=>imageResponse(Uint8Array.from([1,2]),'text/html')
  }),/did not return an image/);
});

test('imageMime detects common image signatures',()=>{
  assert.equal(imageMime('image/png',new Uint8Array()),'image/png');
  assert.equal(imageMime('',Uint8Array.from([0xff,0xd8,0xff,0])),'image/jpeg');
  assert.equal(imageMime('',Uint8Array.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])),'image/png');
});

test('comparisonHtml escapes labels and embeds both images',()=>{
  const html=comparisonHtml({
    title:'Rua <33> & "Braga"',
    subtitle:'heading 90°',
    streetDataUrl:'data:image/jpeg;base64,abc',
    gameDataUrl:'data:image/png;base64,def',
    streetCaption:'Google Street View · © 2024 Google',
    gameCaption:'<b>Braga Open City</b> (game)'
  });
  assert.match(html,/Rua &lt;33&gt; &amp; &quot;Braga&quot;/);
  assert.match(html,/data:image\/jpeg;base64,abc/);
  assert.match(html,/data:image\/png;base64,def/);
  assert.match(html,/<b>Braga Open City<\/b>/);
  assert.match(html,/grid-template-columns:1fr 1fr/);
});
