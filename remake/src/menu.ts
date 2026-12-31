import {qualityOrder,qualityPresets,type QualityLevel} from './quality.js'

const defaults={sensitivity:100,invert:false,mini:true,largeMap:false,rotate:true,objective:true,route:true,controls:false,quality:'high' as QualityLevel,dynamicRes:true,renderScale:100,ao:false,bloom:false,brightness:100,volume:35,sounds:true}
type Key=keyof typeof defaults
const groups:Record<string,[Key,string][]>={
  Gameplay:[['sensitivity','Camera sensitivity'],['invert','Invert vertical look']],
  HUD:[['mini','Minimap'],['largeMap','Minimap size'],['rotate','Auto-rotate minimap'],['objective','Current objective'],['route','Current route'],['controls','Show controls']],
  Video:[['quality','Graphics preset'],['dynamicRes','Dynamic resolution'],['renderScale','Render scale'],['ao','Ambient occlusion'],['bloom','Bloom'],['brightness','Brightness']],
  Audio:[['volume','Menu volume'],['sounds','Menu sounds']]
}
const storage='braga.remake.axis.v1'
const limits={brightness:[50,150],renderScale:[50,100],volume:[0,100],sensitivity:[10,200]} as const
const videoKeys=new Set<Key>(['quality','dynamicRes','renderScale','ao','bloom'])
export const settings={...defaults}
function readSavedSettings(){
  try{
    const data=JSON.parse(localStorage.getItem(storage)??'{}')
    for(const key of Object.keys(defaults) as Key[]){
      const value=data[key]
      if(key==='quality'){
        if(typeof value==='string'&&(qualityOrder as readonly string[]).includes(value))
          settings.quality=value as QualityLevel
        continue
      }
      if(typeof value!==typeof defaults[key]) continue
      if(typeof value==='number'){
        const [min,max]=limits[key as keyof typeof limits]
        if(!(value>=min&&value<=max)) continue
      }
      Object.assign(settings,{[key]:value})
    }
    if(typeof data.post==='boolean'&&typeof data.ao!=='boolean'&&typeof data.bloom!=='boolean'){
      settings.ao=data.post
      settings.bloom=data.post
    }
  }catch{}
}
readSavedSettings()
export const ui=(selector:string)=>document.querySelector<HTMLElement>(selector)!
interface Session {
  showHours:()=>void
  showTitle:boolean
  hasSave:boolean
  summary:()=>string
  checkpoint:()=>void
  restart:()=>void
}
export function menu(canvas:HTMLCanvasElement,map:()=>void,session:Session,onResume:()=>void,onVideo?:(changedKey?:Key)=>void){
  const root=ui('#menu'),home=ui('#home'),back=ui('#back'),play=ui('#play')
  let audio:AudioContext|undefined
  function sound(){
    if(!settings.sounds||!settings.volume||!window.AudioContext) return
    audio??=new AudioContext()
    const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
    tone.frequency.value=620
    gain.gain.setValueAtTime(settings.volume*.001,now)
    gain.gain.exponentialRampToValueAtTime(.0001,now+.085)
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(now+.09)
  }
  root.addEventListener('click',e=>{if(e.target instanceof HTMLButtonElement) sound()})
  function apply(){
    document.body.classList.toggle('help',settings.controls)
    ui('#mini').hidden=!settings.mini
    document.body.classList.toggle('large-map',settings.largeMap)
    canvas.style.filter=settings.brightness===100?'':'brightness('+settings.brightness+'%)'
  }
  apply()
  function update(key:Key,value:boolean|number|string){
    Object.assign(settings,{[key]:value})
    apply()
    try{localStorage.setItem(storage,JSON.stringify(settings))}catch{}
    if(videoKeys.has(key)) onVideo?.(key)
  }
  const tabs=ui('#tabs'),options=ui('#options')
  for(const [name,items] of Object.entries(groups)){
    const tab=document.createElement('button')
    tab.textContent=name
    tabs.append(tab)
    const select=()=>{
      for(const child of tabs.children) child.setAttribute('aria-pressed',String(child===tab))
      options.replaceChildren()
      for(const [key,text] of items){
        const row=document.createElement('label')
        row.textContent=text
        options.append(row)
        if(key==='quality'){
          const cycle=document.createElement('button')
          cycle.textContent=qualityPresets[settings.quality].label
          cycle.onclick=()=>{
            const next=qualityOrder[(qualityOrder.indexOf(settings.quality)+1)%qualityOrder.length]!
            settings.quality=next
            settings.ao=qualityPresets[next].aoDefault
            settings.bloom=qualityPresets[next].bloomDefault
            try{localStorage.setItem(storage,JSON.stringify(settings))}catch{}
            onVideo?.('quality')
            select()
          }
          row.append(cycle)
        }else if(typeof settings[key]==='boolean'){
          const toggle=document.createElement('button')
          const refresh=()=>{
            toggle.textContent=key==='largeMap'?(settings.largeMap?'Large':'Default'):(settings[key]?'On':'Off')
            toggle.setAttribute('aria-pressed',String(settings[key]))
          }
          toggle.onclick=()=>{update(key,!settings[key]);refresh()}
          refresh()
          row.append(toggle)
        }else{
          const slider=document.createElement('input')
          const [min,max]=limits[key as keyof typeof limits]
          Object.assign(slider,{type:'range',min,max,value:settings[key]})
          if(key==='renderScale') slider.step='5'
          slider.oninput=()=>update(key,slider.valueAsNumber)
          slider.onchange=sound
          row.append(slider)
        }
      }
    }
    tab.onclick=select
    if(name==='HUD') select()
  }
  const resume=ui('#continue'),fresh=ui('#newGame')
  let screen='',direct=false,title=session.showTitle,canContinue=session.hasSave
  function open(next:''|'home'|'start'|'replace'|'settings'|'map'){
    const was=!!screen
    screen=next
    root.hidden=!next
    document.body.classList.toggle('menu',!!next)
    root.classList.toggle('home',next==='home'||next==='start'||next==='replace')
    root.classList.toggle('title',next==='start')
    ui('#start').hidden=next!=='start'
    ui('#replace').hidden=next!=='replace'
    home.hidden=next!=='home'
    back.hidden=next!=='map'&&next!=='settings'
    ui('aside').hidden=next!=='map'
    ui('#settings').hidden=next!=='settings'
    if(next==='map') map()
    if(next==='home') session.showHours()
    if(next==='start'){
      resume.hidden=!canContinue
      fresh.classList.toggle('primary',!canContinue)
      ui('#checkpoint').textContent=canContinue?session.summary():'Historic centre · Portugal'
      ;(canContinue?resume:fresh).focus()
    }else if(next==='replace') ui('#cancel').focus()
    else if(next) (next==='home'?play:back).focus()
    else{
      if(document.activeElement instanceof HTMLElement) document.activeElement.blur()
      title=false
      if(was) onResume()
    }
  }
  play.onclick=resume.onclick=()=>open('')
  ui('#returnMenu').onclick=()=>{
    session.checkpoint()
    title=canContinue=true
    open('start')
  }
  function start(){session.restart();open('')}
  fresh.onclick=()=>canContinue?open('replace'):start()
  ui('#confirm').onclick=start
  ui('#cancel').onclick=()=>open('start')
  ui('#openMap').onclick=()=>{direct=false;open('map')}
  ui('#openSettings').onclick=ui('#startSettings').onclick=()=>open('settings')
  function close(){
    if(title){if(screen!=='start') open('start');return}
    open(screen==='home'||(screen==='map'&&direct)?'':'home')
  }
  back.onclick=close
  if(title) open('start')

  return {
    get paused(){return !!screen},
    get atTitle(){return title},
    resume:()=>open(''),
    key(code:string){
      if(root.inert) return
      if(code==='Escape') screen?close():open('home')
      if(code==='KeyM'&&!title){
        if(screen==='map') close()
        else{direct=!screen;open('map')}
      }
    }
  }
}
