import {icon} from './icons.js';

// Map, radar, results and discoveries all use the same small vector drawings.
// A single path per glyph keeps the detail readable at minimap scale.
const paths={
  arch:'M2 21h20M4 20V7h16v13M2 7l10-4 10 4M8 20v-6a4 4 0 0 1 8 0v6',
  church:'M12 2v7M9 5h6M3 21h18M5 20V11l7-3 7 3v9M10 20v-5a2 2 0 0 1 4 0v5',
  tower:'M4 3v6l2 2-1 10h14l-1-10 2-2V3h-4v3h-2V3h-4v3H8V3ZM6 11h12M12 16v4',
  fountain:'M12 14V8C12 3 6 2 4 7m8 1c0-5 6-6 8-1M2 12q2 5 10 5t10-5ZM12 17v4M7 21h10',
  museum:'M2 8l10-5 10 5ZM5 12v5m7-5v5m7-5v5M3 21h18',
  tree:'M12 2 5 11h3l-5 6h18l-5-6h3ZM12 17v5',
  mountain:'M1.5 20 9 5l5 9 3-5 6 11ZM6 11l3 2 3-2',
  bridge:'M2 19V5m20 14V5M2 7q10 10 20 0M2 16h20M7 12v4m10-4v4',
  beach:'M3 11a9 9 0 0 1 18 0ZM12 3q-6 8 0 8t0-8m0 8v7M2 21q3-3 6 0t6 0 7 0',
  train:'M5 16V6q0-3 7-3t7 3v10q0 2-2 2H7q-2 0-2-2ZM5 7h14M5 12h14M9 15h.1m5.8 0h.1M8 18l-3 4m11-4 3 4',
  lift:'M2 9 22 2m-11 5v4M4 12h16v9H4ZM9 12v6m6-6v6',
  tunnel:'M2 20v-7a10 10 0 0 1 20 0v7M6 20v-7a6 6 0 0 1 12 0v7M12 16v1m0 4v.1',
  plane:'M12 2q2 0 2 6l8 6v2l-8-3v5l2 3-4-1-4 1 2-3v-5l-8 3v-2l8-6q0-6 2-6Z',
  book:'M12 7Q8 4 2 5v14q6-1 10 2 4-3 10-2V5q-6-1-10 2V21',
  school:'M1 9l11-6 11 6-11 5ZM6 12v5q6 5 12 0v-5M22 10v7',
  hospital:'M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z',
  music:'M9 16V6l11-3v11M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Zm11-3a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0ZM9 10l11-3',
  dig:'M2 10Q7 2 15 7t6 10Q15 8 2 10ZM12 9 5 21',
  ball:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7l5 4-2 5H9l-2-5ZM12 3v4M3 9l4 2m10 0 4-2M7 20l2-4m6 0 2 4',
  bag:'M4 8h16l1.5 13h-19ZM8 10V6a4 4 0 0 1 8 0v4',
  office:'M4 21V3h11v18m0-12h5v12M2 21h20M8 8h3m-3 5h3m-3 5h3',
  factory:'M2 21V10l7 4v-4l6 4 1-11h4l2 18ZM6 17h1m4 0h1m4 0h1',
  street:'M12 2v20M3 5h15l4 3-4 3H3Zm18 9H6l-4 3 4 3h15Z',
  food:'M3 3v6q0 3 4 3t4-3V3M7 3v18M20 3q-5 2-5 10h5ZM20 12v9',
  cafes:'M2 9h15v6q0 6-7.5 6T2 15ZM17 10h2a3 3 0 0 1 0 6h-2M5 3l1 2m5-2 1 2',
  groceries:'M1 4h3l3 12h12l3-9H5M9 20h.5m8.5 0h.5M11 10v2m5-2v2',
  fuel:'M3 21V4h11v17M1 21h15M4 11h9m1 1h2q2 0 2 3v2a2 2 0 0 0 4 0V9l-4-4',
  hotel:'M2 5v15M2 15h20v5m0-5v-2q0-4-4-4h-6v6M9 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  gym:'M1 10v4m4-8v12m3-10v8m0-4h8m0-4v8m3-10v12m4-8v4',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  parcel:'M2 7l10-5 10 5v10l-10 5-10-5ZM2 7l10 5 10-5M12 12v10M7 5l10 5',
  deliver:'M2 7h11v11H2ZM13 10h5l4 5v3h-9M5 19v1m13-1v1M6 3h5',
  camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  car:'M2 12l3-7h14l3 7v6H2ZM2 12h20M5 18v2m14-2v2M6 15h1m10 0h1',
  bus:'M4 19V5q0-3 8-3t8 3v14ZM4 7h16M4 13h16M8 16h.1m7.9 0h.1M7 20v2m10-2v2',
  bicycle:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM5 16l4-8h7l-4 8H5ZM19 16l-4-13h3M6 5h4',
  motorcycle:'M8 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm15 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM4 16l5-7h7M2 7l9 9 4-6m4 6-4-12h-3',
  scooter:'M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm15 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM7 18h6l4-6m2 6L15 3h-4M7 4 4 8h5l-3 4',
  helicopter:'M6 3h15m-8 0v5M2 8v6m0-3 6 2q0-5 5-5h3a6 6 0 0 1 6 6q0 2-4 2h-6q-4 0-4-3M14 16v4m-5 0h12'
};

const categories={
  Heritage:'arch',Square:'fountain',Sanctuary:'church',Transport:'train',
  Garden:'tree',Museum:'museum',Sport:'ball',Culture:'music',Archaeology:'dig',
  Education:'school',Shopping:'bag',City:'hospital',Viewpoint:'mountain',Business:'office',
  Street:'street',Waypoint:'pin'
};
const landmarks={
  tecmaia:'bus',
  keep:'tower',santiago:'tower',chica:'tower',municipio:'museum',sete:'fountain',
  funicular:'lift',via:'tunnel',air:'plane',library:'book',blcs:'book',market:'bag',
  brasileira:'cafes',prado:'bridge',beach:'beach',ecovia:'bicycle',circuit:'flag',
  bosch:'factory',aptiv:'factory',confianca:'factory',bandstand:'music',imagem:'camera',
  ...Object.fromEntries('se congregados santa marcos coimbras misericordia populo vicente victor frutuoso ponte imaculada arvore carmo guadalupe convertidas terceiros'.split(' ').map(id=>[id,'church']))
};
const tasks={
  parcel:'parcel',deliver:'deliver',counter:'bag',photo:'camera',ride:'lift',drive:'car',
  gate:'flag',lap:'flag',kick:'ball',depot:'bus',bus:'bus',pedal:'bicycle',cycleGate:'bicycle',
  base:'helicopter',fly:'helicopter',land:'helicopter',foot:'dig'
};
const palette={
  arch:'#ffdf9a',church:'#ffe4b9',tower:'#ffdf9a',museum:'#eed4ff',dig:'#efc198',
  fountain:'#8cdff9',tree:'#95ebb0',beach:'#76ddf6',mountain:'#b5eaab',bridge:'#8cdff9',
  train:'#8bd7ff',lift:'#8bd7ff',tunnel:'#8bd7ff',plane:'#8bd7ff',book:'#b1caff',
  school:'#afc8ff',hospital:'#ff918f',music:'#f1aff4',camera:'#e1bcff',ball:'#ace7c4',
  bag:'#ffb994',office:'#b9d1da',factory:'#f3c198',street:'#f6f7eb',flag:'#ffb693',
  gym:'#97cefd',hotel:'#cdb4fa',fuel:'#f9c177',food:'#ff9b79',cafes:'#f8cb96',groceries:'#a1ebc2'
};
export const glyphColor=name=>palette[name]||'#e4f0ef';
export const placeGlyph=p=>Object.hasOwn(paths,p?.group)?p.group:landmarks[p?.id]||categories[p?.category]||'pin';
export const vehicleGlyph=v=>Object.hasOwn(paths,v?.spec?.kind)?v.spec.kind:'car';
export const targetGlyph=jobs=>jobs.pin?placeGlyph(jobs.pin):jobGlyph(jobs);
export function jobGlyph(jobs){
  const kind=jobs.step?.kind;
  if(kind==='drive'&&jobs.active?.type!=='Taxi')return 'flag';
  return tasks[kind]||placeGlyph(jobs.target);
}
export function glyphSVG(name,size=20){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" width="'+size+'" height="'+size+'"><path d="'+(paths[name]||paths.pin)+'"/></svg>';
}
const cache=new Map();
export function drawGlyph(g,name,color){
  let path=cache.get(name);
  if(!path)cache.set(name,path=new Path2D(paths[name]||paths.pin));
  g.save();g.scale(.697,.697);g.translate(-12,-12);
  g.lineWidth=2.44;g.lineJoin=g.lineCap='round';g.strokeStyle=color;g.stroke(path);g.restore();
}

const placesKey=[
  ['arch','Heritage'],['church','Church'],['tower','Castle or tower'],
  ['fountain','Square'],['museum','Museum'],['dig','Archaeology'],
  ['music','Culture'],['book','Library'],['school','Education'],
  ['hospital','Hospital'],['tree','Garden'],['mountain','Viewpoint'],
  ['beach','River beach'],['ball','Sport'],['flag','Race circuit'],
  ['bridge','Bridge'],['tunnel','Tunnel'],['train','Station'],
  ['lift','Funicular'],['plane','Airfield'],['office','Offices'],
  ['factory','Factory'],['bag','Shopping'],['food','Food'],
  ['cafes','Cafés'],['groceries','Groceries'],['fuel','Fuel'],
  ['gym','Gyms'],['hotel','Hotels'],['street','Street']
];
const jobsKey=[
  ['parcel','Pickup'],['deliver','Delivery'],['camera','Photo'],
  ['car','Taxi'],['bus','Bus stop'],['bicycle','Cycle trail'],
  ['helicopter','Flight'],['flag','Checkpoint'],['ball','Football']
];
export function mapKey(){
  const entries=(rows,job=false)=>rows.map(([glyph,title])=>
    '<span><i style="--symbol:'+(job?'var(--gold)':glyphColor(glyph))+'">'+glyphSVG(glyph,16)+'</i>'+title+'</span>'
  ).join('');
  return '<div class="legendStatus">'+
    '<span><i class="legendJob">'+glyphSVG('parcel',15)+'</i>Active job</span>'+
    '<span><i class="legendPin">'+glyphSVG('pin',15)+'</i>Waypoint</span>'+
    '<span><i>'+icon('check',16)+'</i>Visited</span>'+
    '<span><i>'+glyphSVG('car',16)+'</i>Parked vehicle</span></div>'+
    '<h4>Landmarks and services</h4><div>'+entries(placesKey)+'</div>'+
    '<h4>Job objectives</h4><div>'+entries(jobsKey,true)+'</div>';
}
