import {action,guide,type Trip} from './delivery.js'
import {createSession} from './game/session.js'

export function journey(customStart:boolean,notify:(message:string)=>void){
  const panel=document.querySelector<HTMLElement>('#journey')!
  const heading=panel.querySelector('small')!,label=panel.querySelector('b')!
  const hint=panel.querySelector('p')!
  let store:Storage|undefined
  try{store=localStorage}catch{}
  const session=createSession(customStart,notify,store)
  function display(t:Trip,objective:boolean){
    const {state,storage}=session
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
  return Object.assign(session,{display})
}
