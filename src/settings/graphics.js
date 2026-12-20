export const RENDER_SCALES=[1,.85,.7,.55];
export const ADVANCED={
  textures:['Texture quality','Low','Balanced','High','Ultra'],
  distance:['Draw distance','Short','Near','Standard','Far','Extended'],
  vegetation:['Vegetation','Sparse','Standard','Dense'],
  shadowTier:['Shadow quality','Cached','Cascaded','Fine'],
  reflections:['Reflections','Off','On'],
  rainDetail:['Rain detail','Low','High'],
  occlusion:['Ambient occlusion','Off','Standard','Fine'],
  smoothing:['Anti-aliasing','Off','FXAA','Temporal'],
  adaptive:['Dynamic resolution','Off','On'],
  target:['Target FPS','30','45','60','90','120'],
  limiter:['Frame limit','Off','30','45','60','90','120']
};
export const TARGETS=[30,45,60,90,120];
const high={textures:2,low:false,renderScale:1,shadows:true,effects:true,distance:3,vegetation:2,
  shadowTier:1,reflections:1,rainDetail:1,occlusion:1,smoothing:1,adaptive:0,target:2,limiter:0};
const low={...high,textures:0,low:true,renderScale:.7,shadows:false,effects:false,distance:1,vegetation:1,
  shadowTier:0,reflections:0,rainDetail:0,occlusion:0};
export const PRESETS={
  potato:{...low,distance:0,vegetation:0,renderScale:.55,target:0,adaptive:1},
  low,
  balanced:{...high,textures:1,renderScale:.85,effects:false,distance:2,vegetation:1,shadowTier:0,reflections:0},
  high,
  ultra:{...high,textures:3,distance:4,shadowTier:2,occlusion:2,smoothing:2}
};
export const BENCHMARKS={
  potato:[1280,720,30],low:[1600,900,60],balanced:[1920,1080,60],
  high:[2560,1440,60],ultra:[3840,2160,30]
};
export const PRESET_ORDER=Object.keys(PRESETS);
export const PRESET_LABELS={potato:'Potato',low:'Low',balanced:'Balanced',high:'High',ultra:'Ultra'};
// Classify only unambiguous low-power devices. Drivers may redact the
// renderer name, so a saved preset and the in-game frame sample take priority.
export function graphicsDevice(label='',coarse=false){
  const software=/SwiftShader|llvmpipe|softpipe|software renderer|Microsoft Basic Render|WARP/i.test(label);
  const integrated=/Intel.*(?:U?HD Graphics|Iris)|Radeon(?:\(TM\))? (?:Vega \d+ |\d{3}M )?Graphics|Adreno|Mali-|PowerVR/i.test(label);
  return {software,compact:software||integrated||coarse};
}
export function graphicsDefaults(compact=false){
  return {...(compact?low:high)};
}
export function restoreGraphics(p,s){
  const base=p.low?low:!p.effects&&p.renderScale===.85?PRESETS.balanced:s.distance===4?PRESETS.ultra:high;
  for(const [key,choices] of Object.entries(ADVANCED)){
    const n=s[key];
    p[key]=Number.isInteger(n)&&n>=0&&n<choices.length-1?n:base[key];
  }
}
export function graphicsPreset(data={}){
  return PRESET_ORDER.find(id=>Object.entries(PRESETS[id]).every(([k,v])=>data[k]===v))||'custom';
}
export function applyGraphicsPreset(data,id){
  if(!Object.hasOwn(PRESETS,id))return false;
  Object.assign(data,PRESETS[id]);
  return true;
}
export function pixelCap(s,software,moving){
  if(software)return s.low?(moving?542:804):1220;
  return [1600,2304,2560,2560,3840][s.distance];
}
// Integrate a window of frames so a single streaming hitch cannot resize every buffer.
export function adaptScale(scale,ceiling,ms,fps){
  const load=ms*fps/1000;
  const step=load>1.12?-.075:load<1.015?.05:0;
  return Math.min(ceiling,Math.max(ceiling*.65,Math.round((scale+step)*1000)/1000));
}
export function recommendation(ms,software,compact){
  if(software||ms>38)return 'potato';
  if(ms>23||compact)return 'low';
  return ms>17.5?'balanced':'high';
}
