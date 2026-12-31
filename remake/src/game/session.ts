import {decodeProfile,emptyLedger,payCafe,profileKey,type Profile} from './profile.js'
import {advance,initial,reward,type Trip} from '../delivery.js'
import {Simulation} from './simulation.js'
import {DistrictClock} from '../clock.js'
type Position=()=>Pick<Profile,'player'|'ria'|'driving'>

export function createSession(customStart:boolean,notify:(message:string)=>void,store:Pick<Storage,'getItem'|'setItem'>|undefined){
  let restored:Profile|undefined,storage=!!store,raw:string|null=null
  try{
    if(store) raw=store.getItem(profileKey)
    if(raw) restored=decodeProfile(raw)
  }catch{storage=false}
  let state=restored?.progress??initial
  let ledger=restored?.ledger??emptyLedger()
  let clock=new DistrictClock(restored?.seconds)
  if(customStart) state={...initial,paid:state.paid}
  let simulation=new Simulation()
  let savedAt=0
  function save(profile:Position){
    if(!store||!storage) return
    const snapshot:Profile={version:3,ledger,seconds:clock.seconds,progress:state,...profile()}
    try{
      // Avoid replacing a newer checkpoint written by another tab.
      if(store.getItem(profileKey)!==raw){storage=false;return}
      const next=JSON.stringify(snapshot)
      store.setItem(profileKey,next)
      raw=next
      savedAt=performance.now()
    }catch{storage=false}
  }
  function change(event:Parameters<typeof advance>[2],t:Trip,profile:Position){
    if(event==='job'&&!delivering()&&!clock.current.open) return false
    const next=advance(state,t,event)
    if(next===state) return false
    const previous=state
    if(next.paid>previous.paid) ledger=payCafe(ledger,next.paid,reward)
    state=next
    const message=state.paid>previous.paid?'Delivered · +€'+reward:
      previous.stage==='walk'&&event==='frame'&&state.stage==='free'?'Centre walk complete':
      event==='use'?'Coffee beans collected':''
    if(message) notify(message)
    save(profile)
    return true
  }
  function delivering(){return state.stage!=='walk'&&state.stage!=='free'}
  return {restored:customStart?undefined:restored,change,
    get state(){return state},
    get simulation(){return simulation},
    wait(until:'hour'|'change'){
      simulation=new Simulation()
      clock.wait(until)
    },
    get storage(){return storage},
    get clock(){return clock},
    get balance(){return ledger.balance},
    get delivering(){return delivering()},
    summary(){
      const activity=state.stage==='free'?'Free roam':state.stage==='walk'?'Centre walk':'Café delivery'
      return clock.current.label+' · '+activity+' · €'+ledger.balance+(storage?'':' · Session only')
    },
    restart(){
      simulation=new Simulation()
      ledger=emptyLedger()
      state=initial
      clock=new DistrictClock()
      storage=!!store
    },
    get active(){return state.stage!=='free'},
    get due(){return performance.now()-savedAt>2000&&storage},
    save}
}
