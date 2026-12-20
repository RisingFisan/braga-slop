import {CityAudio,ground} from './cityAudio.js';
import {Radio} from './radio.js';
import {clamp,smoothstep,rng,mod} from '../core/math.js';
export class Sound {
  constructor(data) {
    this.data=data;this.ctx=null;this.master=null;this.drive=null;this.lastImpact=-1;
    this.rand=rng(3654);this.steps=new WeakMap();this.busDoors=new WeakMap();this.paused=false;
  }
  unlock(){
    if(this.data.muted||!window.AudioContext)return;
    if(this.ctx){
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
      return;
    }
    const c=this.ctx=new AudioContext();
    this.master=c.createGain();this.master.gain.value=.33;
    const compressor=c.createDynamicsCompressor();
    compressor.threshold.value=-16;compressor.knee.value=12;
    this.master.connect(compressor).connect(c.destination);
    this.buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
    const d=this.buffer.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=this.rand()*2-1;
    this.radio=new Radio(c,this.master);
    this.effects=c.createGain();this.effects.connect(this.master);
    this.city=new CityAudio(c,this.effects,this.master);
    this.volume();
    const loop=(hz,q,vol,type='lowpass',output=this.effects,offset=0)=>{
      const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
      f.type=type;f.frequency.value=hz;f.Q.value=q;
      s.buffer=this.buffer;s.loop=true;g.gain.value=vol;
      s.connect(f).connect(g).connect(output);s.start(0,offset);return{f,g:g.gain};
    };
    // Mix the fleet into a fixed number of voices, with independent noise phases.
    this.street=c.createStereoPanner();
    this.street.connect(this.city.outside);
    this.rumble=loop(132,1.1,0,'bandpass',this.street,.72);
    this.tyres=loop(920,.68,0,'bandpass',this.street,1.83);
    this.wind=loop(390,.36,.065);
    this.road=loop(645,.9,.001,'bandpass');
    this.slide=loop(2340,1.4,0,'bandpass');
    // Four swishes per main-rotor revolution. Modulating the sound in
    // audio time keeps it even at low rendering frame rates.
    this.rotor=loop(436,1.35,0);
    this.pulse=c.createOscillator();this.depth=c.createGain();
    this.pulse.frequency.value=1;this.depth.gain.value=0;
    this.pulse.connect(this.depth).connect(this.rotor.g);this.pulse.start();
    this.nextRatchet=0;
    this.engine=[.5,1,1.01,2.01,3].map((n,i)=>{
      const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
      f.frequency.value=193;g.gain.value=0;
      o.type=i<2?'sawtooth':i===2?'triangle':'sine';
      o.connect(f).connect(g).connect(this.effects);o.start();return {o,f,g:g.gain,n};
    });
  }
  volume(){
    if(!this.ctx)return;
    this.radio.sync(this.data,this.paused);
    this.master.gain.setTargetAtTime(this.paused||this.data.muted?0:.33,this.ctx.currentTime,.042);
  }
  tone(hz,end,vol,duration,delay=0,kind='sine',hold=.08){
    if(!this.ctx||this.data.muted||this.paused)return;
    const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;
    o.type=kind;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.012,duration*.15));
    g.gain.setValueAtTime(vol,t+duration*hold);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g).connect(this.effects);o.start(t);o.stop(t+duration+.01);
  }
  noise(hz,vol,duration,delay=0,output=this.effects){
    if(!this.ctx||this.data.muted||this.paused)return;
    const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    let t=c.currentTime+delay;
    s.buffer=this.buffer;f.type='lowpass';f.frequency.value=hz;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    s.connect(f).connect(g).connect(output);s.start(t,this.rand());s.stop(t+duration+.015);
  }
  cue(name,value=0){
    if(!this.ctx||this.data.muted||this.paused)return;
    switch(name){
      case 'kick':this.noise(380,.9,.16);this.tone(169,41,.63,.17);break;
      case 'whistle':this.tone(1950,2180,.09,.26,0,'sine',.68);this.tone(2160,2100,.052,.23,.018,'sine',.83);break;
      case 'goal':this.noise(680,.29,1.93);this.noise(1230,.21,1.72,.16);this.tone(449,633,.09,.51);break;
      case 'tick':this.tone(386,386,.27,.15,0,'triangle',.7);break;
      case 'go':this.tone(850,850,.33,.442,0,'triangle',.74);break;
      case 'step': [523,659,784].forEach((a,i)=>this.tone(a,a,.12,.27,i*.072));break;
      case 'finish':[392,493.88,587,784,987,1175].forEach((a,i)=>this.tone(a,a,.19,.63,i*.093));break;
      case 'marker':this.tone(748,788,.098,.29);this.tone(1110,1110,.063,.33,.06);break;
      case 'click':this.tone(690,461,.079,.089);break;
      case 'camera':this.noise(4810,.25,.082);this.noise(3030,.22,.11,.091);this.tone(182,85,.22,.13);break;
      case 'engine':this.tone(45,133,.25,.46,0,'triangle',.56);this.cue('door');break;
      case 'door':if(this.city?.play('door',.56,0,1,false))break;this.noise(462,.62,.139);this.tone(128,49,.24,.16);break;
      case 'horn':{
        if(value==='bicycle'||value==='scooter'){
          for(let dt of [0,.105])for(let n of [1,1.484,2.52]){
            const f=(value==='bicycle'?1363:1581)*n;
            this.tone(f,f*.996,.106/n,.538/n,dt);
          }
        }else if(value==='motorcycle')this.tone(553,542,.158,.228,0,'triangle',.87);
        else if(value==='helicopter')this.tone(884,860,.075,.121);
        else if(value!=='bus'&&this.city?.play('horn',.49,0,1,false))break;
        else for(const f of value==='bus'?[274,330]:[389,489])this.tone(f,f-3,.12,.354,0,'triangle',.82);
        break;
      }
      case 'ignition':this.tone(72,134,.145,.388,0,'triangle',.53);this.noise(345,.236,.203);break;
      case 'power':this.tone(558,558,.069,.17);this.tone(837,837,.06,.237,.137);break;
      case 'doors':this.noise(1306,.212,.595);this.noise(425,.352,.22,.52);break;
      case 'foot': {
        if(this.city?.step(this.city.surface,.43))break;
        const a=.23+this.rand()*.095;
        this.noise(447+this.rand()*287,a,.123);
        this.noise(1840,a*.175,.113,.044);this.tone(102+this.rand()*44,43,.075,.169);break;
      }
      case 'splash':this.noise(1140,.38,.28);this.noise(2920,.24,.47,.064);this.noise(351,.45,.31,.035);break;
      case 'stroke':this.noise(1725,.12,.25);this.noise(918,.086,.36,.069);break;
      case 'land':this.noise(770,.42,.29);this.tone(117,46,.19,.22);break;
      case 'bump':
        if(this.ctx.currentTime-this.lastImpact<.29)break;
        this.lastImpact=this.ctx.currentTime;
        this.noise(893,.686,.24);this.tone(135,36,.34,.326);break;
      case 'crash':
        if(this.ctx.currentTime-this.lastImpact<.34)break;
        this.lastImpact=this.ctx.currentTime;
        this.noise(1710,.78,.31);this.noise(640,.62,.43,.035);
        this.tone(118,31,.42,.47);this.tone(286,73,.19,.35,.02,'triangle');break;
      case 'smash':{
        const wood=value==='wood',plastic=value==='plastic',clay=value==='clay';
        this.noise(wood?1240:plastic?1980:clay?980:2380,wood?.52:plastic?.37:.61,.19);
        this.noise(wood?380:520,.46,.3,.014);
        this.tone(wood?142:plastic?316:clay?190:246,wood?57:plastic?124:clay?72:88,.3,.24);
        break;
      }
      case 'bell':
        for(let v of [1,1.195,2,2.485,3.98])this.tone(349*v,349*v,.103/v,3.65);
        break;
    }
  }
  ambience(game,t){
    const p=game.driver.position,traffic=game.visits.room?null:game.traffic;
    const right=game.camera.matrixWorld.elements;
    const pan=(x,z)=>clamp((right[0]*x+right[2]*z)/Math.hypot(x,z,3),-.85,.85);
    const cabin=game.driver.driving&&!p.spec.bike ? .42 : 1;
    let power=0,side=0,pace=0;
    if(traffic){
      for(const v of traffic.cars){
        if(!v.root.visible||(v.parked&&!v.service)||v.spec.flight||(v.spec.bike&&v.spec.kind!=='motorcycle'))continue;
        const x=v.x-p.x,z=v.z-p.z,d=Math.hypot(x,z,v.y-p.y);
        if(d<36)this.city?.vehicle(v,d,pan(x,z),t);
        if(v.spec.bus){
          const previous=this.busDoors.get(v);
          this.busDoors.set(v,v.doorsOpen);
          if(previous!==undefined&&previous!==v.doorsOpen&&d<26){
            const level=cabin*.082*(1-d/26);
            this.noise(1850,level,.68);
            this.noise(360,level*1.6,.16,.39);
          }
        }
        if(d>=86||!v.speed)continue;
        const speed=Math.min(1,Math.abs(v.speed)/16);
        const weight=(1-smoothstep(42,86,d))*Math.sqrt(speed)/(1+(d/14)**2);
        power+=weight;
        side+=weight*pan(x,z);
        pace+=weight*speed;
      }
      let budget=3;
      for(const person of traffic.people){
        if(!person.root.visible||person.stationary||person.speed<.35)continue;
        const x=person.x-p.x,z=person.z-p.z,d=Math.hypot(x,z,person.root.position.y-p.y);
        if(d>=12)continue;
        const next=this.steps.get(person);
        if(next==null||next<t-1){
          this.steps.set(person,t+this.rand()*.48);
        }else if(t>=next){
          this.steps.set(person,t+.61/person.speed+.035*this.rand());
          if(budget--<=0)continue;
          if(this.city?.step(ground(game.w,person.x,person.z),.178*cabin*(1-d/12)**2,pan(x,z),true))continue;
          const out=this.ctx.createStereoPanner();
          out.pan.value=pan(x,z);out.connect(this.master);
          const level=cabin*(.065+.035*this.rand())*(1-d/12)**2;
          this.noise(370+this.rand()*310,level,.115,0,out);
          this.noise(1800+this.rand()*900,level*.23,.16,.046,out);
        }
      }
    }
    const level=cabin*Math.sqrt(power/(1+power)),speed=power?pace/power:0;
    this.street.pan.setTargetAtTime(power?side/power:0,t,.12);
    this.rumble.g.setTargetAtTime(.26*level,t,.18);
    this.rumble.f.frequency.setTargetAtTime(82+96*speed,t,.21);
    this.tyres.g.setTargetAtTime(.094*level*speed,t,.13);
    this.tyres.f.frequency.setTargetAtTime(540+870*speed,t,.16);
  }
  update(game,dt,inp){
    if(!this.ctx||this.paused||this.data.muted)return;
    const c=this.ctx,car=game.driver.car,on=game.driver.driving;
    const t=c.currentTime,s=Math.abs(car.speed),pull=on?Math.max(inp.forward||0,(inp.back||0)*.62):0;
    const {kind,bus,bike,flight}=car.spec,motor=kind==='motorcycle',pedal=kind==='bicycle';
    const electric=kind==='scooter'||bus;
    const rpm=on&&flight?car.rpm:0,load=rpm?clamp(Math.abs(car.vertical)/16+.46*pull,0,1):0;
    const freq=motor?53+Math.min(66,s*9)+mod(s,8.4)*12.6+pull*24+3*Math.sin(t*17):
      flight?43+88*rpm+load*8:electric?(bus?134+s*14:229+s*54):
      36+Math.min(32,s*4.5)+mod(s,8)*6+pull*13+2*Math.sin(t*17);
    const volume=pedal||!on?0:electric?(.025*pull+.017*Math.min(s/6,1)):
      flight?rpm*.049:.045+.076*pull+.062*s/42;
    for(let e of this.engine){
      e.o.frequency.setTargetAtTime(freq*e.n,t,electric?.164:.087);
      const harmonics=electric?(e.n===1.01?1:.127):1/Math.sqrt(e.n);
      e.g.setTargetAtTime(volume*harmonics,t,.09);
      e.f.frequency.setTargetAtTime(175+freq*(motor?2.54:1.72)+pull*158,t,.12);
    }
    this.pulse.frequency.setTargetAtTime(1+rpm*(25+load*1.62),t,.058);
    const thrum=rpm*(.773+.22*load);
    this.rotor.g.setTargetAtTime(thrum,t,.096);
    this.depth.gain.setTargetAtTime(thrum*.915,t,.096);
    this.rotor.f.frequency.setTargetAtTime(144+rpm*(251+98*load),t,.127);
    this.wind.g.setTargetAtTime((game.visits?.active ? .008 : .044+.015*Math.sin(t*.47))+(on?s*(bike?.0073:.0021):0),t,.54);
    this.city?.update(game,t);
    const wet=game.weather?.wetness||0;
    this.road.g.setTargetAtTime(on&&!flight?s*(bike?.0038:.0025)*(1+.54*wet):0,t,.16);
    if(this.city)this.road.f.frequency.setTargetAtTime(({stone:418,gravel:860,grass:291,indoor:510}[this.city.surface]||645)+wet*310,t,.2);
    this.slide.g.setTargetAtTime(on&&!flight&&inp.brake&&s>4?(bike?.051:.108):0,t,.057);
    if(pedal&&on&&!car.pedalling&&s>.94&&this.nextRatchet<t){
      const step=Math.max(.026,.109/s);
      this.nextRatchet=Math.max(t,this.nextRatchet);
      while(this.nextRatchet<t+.045){
        this.noise(3340,.051,.021,this.nextRatchet-t);this.nextRatchet+=step;
      }
    }
    this.ambience(game,t);
  }
}
