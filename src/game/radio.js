import {stations} from '../settings/radio.js';

// One streaming media element per visited station keeps its position without
// decoding a whole song to PCM in memory. All sources are embedded at build time.
export class Radio {
  constructor(context,master){
    this.context=context;
    this.master=master;
    this.players=new Map();
  }
  create(station){
    const audio=new Audio();
    this.context.createMediaElementSource(audio).connect(this.master);
    const player={audio,station,index:0};
    audio.onended=()=>{
      player.index=(player.index+1)%station.tracks.length;
      this.load(player);
      if(this.current===player)this.play();
    };
    this.load(player);
    return player;
  }
  load({audio,station,index}){
    audio.src='data:audio/ogg;base64,'+BRAGA_RADIO[station.tracks[index].file];
  }
  get title(){
    if(!this.current)return;
    const {station,index}=this.current;
    const track=station.tracks[index];
    return track.title+' · '+track.artist;
  }
  play(){
    const {audio}=this.current;
    audio.play().catch(error=>{
      // A quick station switch can interrupt play while a file is loading.
      if(error.name!=='AbortError')console.warn('Radio playback failed',error);
    });
  }
  sync(data,paused){
    const station=stations.find(s=>s.id===data.radio);
    const active=!paused&&!data.muted&&data.radioVolume>0&&station?.tracks.length;
    if(this.current&&(!active||this.current.station!==station)){
      this.current.audio.pause();
      this.current=null;
    }
    if(!active)return;
    if(!this.players.has(station.id))this.players.set(station.id,this.create(station));
    this.current=this.players.get(station.id);
    this.current.audio.volume=data.radioVolume;
    if(this.current.audio.paused)this.play();
  }
}
