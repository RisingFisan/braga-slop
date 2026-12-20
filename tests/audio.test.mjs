import test from 'node:test';
import assert from 'node:assert/strict';
import {Sound} from '../src/game/audio.js';

function scene(){
  const data={clock:720},sound=new Sound(data);
  const position={x:2000,y:0,z:0};
  const game={data,driver:{position,car:{speed:0,spec:{}}},camera:{matrixWorld:{elements:[1,0,0]}},
    visits:{},traffic:{cars:[],people:[]}};
  const param=()=>({setTargetAtTime(value){this.value=value}});
  const layer=()=>({g:param(),f:{frequency:param()}});
  const tones=[],noises=[];
  Object.assign(sound,{ctx:{currentTime:0,createStereoPanner:()=>({pan:{},connect(){}})},
    engine:[],pulse:{frequency:param()},depth:{gain:param()},rotor:layer(),wind:layer(),road:layer(),
    slide:layer(),rumble:layer(),tyres:layer(),street:{pan:param()},
    tone:(...args)=>tones.push(args),noise:(...args)=>noises.push(args)});
  function tick(dt=.1){
    sound.ctx.currentTime+=dt;
    sound.update(game,dt,{});
  }
  return {game,sound,tones,noises,tick};
}

test('quiet daytime streets never schedule synthetic calls',()=>{
  const {tick,tones,noises}=scene();
  for(let i=0;i<1200;i++)tick();
  assert.deepEqual(tones,[]);
  assert.deepEqual(noises,[]);
});

test('passing traffic fades with distance, pans and falls silent indoors or when parked',()=>{
  const {game,sound,tick}=scene();
  const car={x:2005,y:0,z:0,speed:12,root:{visible:true},spec:{}};
  game.traffic.cars.push(car);
  tick();
  const near=sound.tyres.g.value;
  assert.ok(near>0&&sound.street.pan.value>0);
  car.x=1950;
  tick();
  assert.ok(sound.tyres.g.value<near&&sound.tyres.g.value>0&&sound.street.pan.value<0);
  for(const change of [{parked:true},{speed:0},{y:100},{root:{visible:false}}]){
    game.traffic.cars=[{...car,...change}];
    tick();
    assert.equal(sound.rumble.g.value,0);
  }
  game.traffic.cars=[car];
  game.visits.room={};
  tick();
  assert.equal(sound.tyres.g.value,0);
});

test('an in-service bus hisses once per door change and nearby walkers make footsteps',()=>{
  const {game,tick,noises,tones}=scene();
  const bus={spec:{bus:true},parked:true,service:{},root:{visible:true},x:2007,y:0,z:0,speed:0,doorsOpen:false};
  game.traffic.cars.push(bus);
  tick();
  bus.doorsOpen=true;
  tick();tick();
  assert.equal(noises.length,2);
  const person={root:{visible:true,position:{y:0}},x:2003,z:0,speed:1};
  game.traffic.people.push(person);
  tick();tick(.5);
  assert.equal(noises.length,4);
  person.stationary=true;
  tick(.8);
  person.stationary=false;
  person.x=2020;
  tick();
  assert.equal(noises.length,4);
  assert.deepEqual(tones,[]);
});
