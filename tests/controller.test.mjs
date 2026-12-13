import test from 'node:test';
import assert from 'node:assert/strict';
import {Controller,sample} from '../src/input/controller.js';
import {Input} from '../src/input/input.js';
import {connectDualSense} from '../src/input/dualsense.js';

function pad(){
  return {connected:true,index:1,mapping:'standard',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
}

test('sticks reject drift and preserve direction; pedals take over on the road',()=>{
  const p=pad();
  p.axes=[.1,-.1,.1,-.1];
  const idle=sample(p,{});
  assert.ok(!idle.forward&&!idle.turn&&!idle.pan&&!idle.tilt);
  p.axes=[.6,-.8,0,-1];
  const foot=sample(p,{});
  assert.ok(Math.abs(foot.forward-.8)<1e-6&&Math.abs(foot.turn-.6)<1e-6);
  assert.equal(foot.tilt,1);
  p.buttons[7]={pressed:true,value:.525};
  p.buttons[5].pressed=true;
  const driver={driving:true,car:{spec:{}}};
  const road=sample(p,driver);
  assert.ok(Math.abs(road.forward-.5)<1e-6);
  driver.car.spec.flight=true;
  const heli=sample(p,driver);
  assert.equal(heli.forward,foot.forward);
  assert.equal(heli.sprint,1);
  assert.equal(heli.strafe,1);
});

test('a held button fires once, and disconnect releases only controller movement',t=>{
  const p=pad(),commands=[];
  const game={driver:{},command:cmd=>commands.push(cmd),hud:{display:{touch(){}}},audio:{unlock(){}}};
  const input={game,controller:new Controller(),controllerHints(active){this.usingController=active},
    keys:new Set(['KeyW']),joy:{x:0,z:0}};
  const read=()=>{input.controller.poll(input,0);return Input.prototype.state.call(input)};
  const documentBefore=Object.getOwnPropertyDescriptor(globalThis,'document');
  const navigatorBefore=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  t.after(()=>{
    for(const [key,descriptor] of [['navigator',navigatorBefore],['document',documentBefore]]){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
    }
  });
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[null,p]}});
  globalThis.document={hasFocus:()=>true};
  p.axes[0]=1;p.buttons[3].pressed=true;
  assert.equal(read().turn,1);
  read();
  assert.deepEqual(commands,['vehicle']);
  p.buttons[3].pressed=false;read();
  p.buttons[3].pressed=true;read();
  assert.deepEqual(commands,['vehicle','vehicle']);
  p.connected=false;
  const state=read();
  assert.equal(state.turn,0);
  assert.equal(state.forward,1);
  assert.equal(input.usingController,false);
});

test('gameplay rumble respects controller use, pause and the vibration setting',()=>{
  const controller=new Controller(),effects=[];
  controller.motor={playEffect:(...args)=>effects.push(args)};
  const input={controller,usingController:true,game:{data:{vibration:true},hud:{screen:''}}};
  const hit=()=>Input.prototype.rumble.call(input,120,.7,.3);
  hit();
  input.game.data.vibration=false;hit();
  input.game.data.vibration=true;input.game.hud.screen='pause';hit();
  input.game.hud.screen='';input.usingController=false;hit();
  assert.deepEqual(effects,[['dual-rumble',{startDelay:0,duration:120,strongMagnitude:.7,weakMagnitude:.3}]]);
});

test('pulse-only and unsupported controllers keep working when effects fail',async()=>{
  const controller=new Controller(),pulses=[];
  controller.motor={pulse:(...args)=>pulses.push(args)};
  assert.equal(await controller.rumble(90,.2,.6),'Browser reported success');
  controller.stopRumble();
  assert.deepEqual(pulses,[[.6,90],[0,0]]);
  controller.motor={playEffect:()=>Promise.reject(new Error('unsupported')),reset(){throw new Error('disconnected')}};
  assert.equal(await controller.rumble(90,.2,.6),'Vibration request failed');
  controller.stopRumble();
});

test('rumble distinguishes missing hardware and retries a rejected effect via pulse',async()=>{
  const c=new Controller(),calls=[];
  assert.equal(await c.rumble(1000,1,1),'No controller detected');
  c.index=0;
  assert.equal(await c.rumble(1000,1,1),'Vibration unavailable');
  c.motor={playEffect:async()=>{throw new Error('not supported')}};
  c.pulseMotor={pulse:async(...args)=>{calls.push(args);return true}};
  assert.equal(await c.rumble(1000,1,1),'Browser reported success');
  assert.deepEqual(calls,[[1,1000]]);
  const pending=c.rumble(1000,1,1);
  c.stopRumble();
  assert.equal(await pending,'Vibration interrupted');
  assert.deepEqual(calls,[[1,1000],[0,0]]);
});

test('wired DualSense works without Gamepad rumble and stops after the pulse or on reset',async()=>{
  const reports=[];
  const device={
    collections:[{outputReports:[{reportId:2,items:[{reportSize:8,reportCount:47}]}]}],
    async open(){this.opened=true},
    async sendReport(id,data){reports.push([id,...data])}
  };
  const c=new Controller();
  c.usb=await connectDualSense({requestDevice:async()=>[device]});
  assert.equal(await c.rumble(1,1,.5),'Browser reported success');
  assert.deepEqual(reports[0],[2,3,0,128,255,...Array(43).fill(0)]);
  assert.deepEqual(reports[1],[2,3,...Array(46).fill(0)]);
  const playing=c.rumble(1000,1,1);
  await Promise.resolve();
  c.stopRumble();
  assert.equal(await playing,'Vibration interrupted');
  assert.deepEqual(reports.at(-1),reports[1]);
});

test('USB chooser cancellation and Bluetooth descriptors do not open a device',async()=>{
  assert.equal(await connectDualSense({requestDevice:async()=>[]}),'No DualSense selected.');
  const device={collections:[{outputReports:[{reportId:49}]}]};
  assert.equal(await connectDualSense({requestDevice:async()=>[device]}),'Connect the DualSense with a USB data cable.');
});
