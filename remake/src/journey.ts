import {action,advance,decodeProfile,guide,initial,profileKey,reward,type Profile,type Trip} from './delivery.js'
import {DistrictClock} from './clock.js'
type Position=()=>Pick<Profile,'player'|'ria'|'driving'>

export function journey(customStart:boolean,notify:(message:string)=>void){
  const panel=document.querySelector<HTMLElement>('#journey')!
  const heading=panel.querySelector('small')!,label=panel.querySelector('b')!
  const hint=panel.querySelector('p')!
  let restored:Profile|undefined,storage=true,raw:string|null=null
  try{
    raw=localStorage.getItem(profileKey)
    if(raw) restored=decodeProfile(raw)
  }catch{storage=false}
  let state=restored?.progress??initial
  let clock=new DistrictClock(restored?.seconds)
  if(customStart) state={...initial,paid:state.paid}
  let savedAt=0
  function save(profile:Position){
    if(!storage) return
    const snapshot:Profile={version:2,seconds:clock.seconds,progress:state,...profile()}
    try{
      // Avoid replacing a newer checkpoint written by another tab.
      if(localStorage.getItem(profileKey)!==raw){storage=false;return}
      const next=JSON.stringify(snapshot)
      localStorage.setItem(profileKey,next)
      raw=next
      savedAt=performance.now()
    }catch{storage=false}
  }
  function change(event:Parameters<typeof advance>[2],t:Trip,profile:Position){
    if(event==='job'&&!delivering()&&!clock.current.open) return false
    const next=advance(state,t,event)
    if(next===state) return false
    const previous=state
    state=next
    const message=state.paid>previous.paid?'Delivered · +€'+reward:
      previous.stage==='walk'&&event==='frame'&&state.stage==='free'?'Centre walk complete':
      event==='use'?'Coffee beans collected':''
    if(message) notify(message)
    save(profile)
    return true
  }
  function delivering(){return state.stage!=='walk'&&state.stage!=='free'}
  function display(t:Trip,objective:boolean){
    const g=guide(state,t),use=action(state,t)
    const hidden=!objective||!g
    if(panel.hidden!==hidden) panel.hidden=hidden
    if(hidden) return {guide:g,use}
    const title=state.stage==='walk'?g.name:use??(state.stage==='park'&&t.driving?g.name:g.hint)
    const info=state.stage==='walk'?g.hint:'Café delivery'
    const caption=info+(storage?'':' · Session only')
    if(heading.textContent!==caption) heading.textContent=caption
    if(label.textContent!==title) label.textContent=title
    const instruction=(state.stage==='walk'?'G':'J')+' · Cancel'
    if(hint.textContent!==instruction) hint.textContent=instruction
    return {guide:g,use}
  }
  return {restored:customStart?undefined:restored,change,display,
    get clock(){return clock},
    get balance(){return state.paid*reward},
    get delivering(){return delivering()},
    summary(){
      const activity=state.stage==='free'?'Free roam':state.stage==='walk'?'Centre walk':'Café delivery'
      return clock.current.label+' · '+activity+' · €'+state.paid*reward+(storage?'':' · Session only')
    },
    restart(){
      state=initial
      clock=new DistrictClock()
      storage=true
    },
    get active(){return state.stage!=='free'},
    get due(){return performance.now()-savedAt>2000&&storage},
    save}
}
