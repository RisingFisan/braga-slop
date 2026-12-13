// Graphics presets are the small set of combinations exposed in Settings.
// Individual controls may still leave the player on a custom combination.
export const RENDER_SCALES=[1,.85,.7,.55];
export const PRESETS={
  low:{low:true,renderScale:.7,shadows:false,effects:false},
  balanced:{low:false,renderScale:.85,shadows:true,effects:false},
  high:{low:false,renderScale:1,shadows:true,effects:true},
};
export const PRESET_ORDER=['low','balanced','high'];
export const PRESET_LABELS={low:'Low',balanced:'Balanced',high:'High'};

export function graphicsDefaults(compact=false){
  return {...(compact?PRESETS.low:PRESETS.high)};
}

export function graphicsPreset(data={}){
  for(const id of PRESET_ORDER){
    const p=PRESETS[id];
    if(data.low===p.low&&data.renderScale===p.renderScale&&
      data.shadows===p.shadows&&data.effects===p.effects)return id;
  }
  return 'custom';
}

export function applyGraphicsPreset(data,id){
  const p=PRESETS[id];
  if(!p)return false;
  data.low=p.low;data.renderScale=p.renderScale;
  data.shadows=p.shadows;data.effects=p.effects;
  return true;
}
