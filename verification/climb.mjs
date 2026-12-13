import assert from 'node:assert/strict';
import {climbCanStart,climbKeepsTop} from '../src/game/parkour.js';

// Explicit lifecycle model for the parkour controller. A state records whether
// a climb is active and whether a solid top is held. Start is offered only
// when the production guard allows it; finish and cancel use the production
// support predicate. The movement and animation themselves are covered by the
// simulated tests, not by this discrete model.
const kinds=['vault','mantle'];
const states=[{climb:null,top:null},{climb:null,top:'solid'}];
const seen=new Set(states.map(state=>JSON.stringify(state)));
let transitions=0;

function visit(state,why){
  assert.ok(!(state.climb!==null&&state.top!==null),
    `${why}: a climb and a solid top cannot both be active`);
  const key=JSON.stringify(state);
  if(!seen.has(key)){seen.add(key);states.push(state)}
}

for(let i=0;i<states.length;i++){
  const state=states[i];
  const active=state.climb!==null?1:0;
  assert.equal(climbCanStart(active,0,0),active?0:1,'grounded start gate');
  assert.equal(climbCanStart(active,1,0),0,'airborne start gate');
  assert.equal(climbCanStart(active,0,1),0,'swimming start gate');

  if(climbCanStart(active,0,0)){
    for(const kind of kinds){
      visit({climb:kind,top:null},`start ${kind}`);
      transitions++;
    }
  }else{
    // A second start while a climb is active must be ignored.
    assert.ok(state.climb);
  }

  if(state.climb){
    const mantle=state.climb==='mantle'?1:0;
    const top=climbKeepsTop(mantle)?'solid':null;
    assert.equal(top==='solid',state.climb==='mantle','top follows the climb kind');
    visit({climb:null,top},`finish ${state.climb}`);
    visit({climb:null,top:null},`cancel ${state.climb}`);
    transitions+=2;
  }
}

assert.ok(states.some(state=>state.climb==='vault'));
assert.ok(states.some(state=>state.climb==='mantle'));
assert.ok(states.some(state=>state.climb===null&&state.top==='solid'));
console.log(`Checked ${states.length} climb states and ${transitions} transitions across vault and mantle.`);
