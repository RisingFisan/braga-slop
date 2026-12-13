// Fixed times offered in Settings. The custom slider covers every other minute.

export const DAY_MINUTES=1440;
export const TIME_PRESETS=[
  {id:'morning',label:'Morning',time:480},
  {id:'noon',label:'Noon',time:720},
  {id:'golden',label:'Golden hour',time:1120},
  {id:'night',label:'Night',time:1320}
];
export function normaliseTime(value){
  const minutes=Math.floor(Number(value));
  if(!Number.isFinite(minutes))return 0;
  return ((minutes%DAY_MINUTES)+DAY_MINUTES)%DAY_MINUTES;
}
export function timePresetAt(value){
  const time=normaliseTime(value);
  return TIME_PRESETS.find(p=>p.time===time)||null;
}
export function timePresetById(id){
  return TIME_PRESETS.find(p=>p.id===id)||null;
}

export const asTime=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
export const clockText=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
