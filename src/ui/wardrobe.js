import * as T from 'three';
import {Walker} from '../game/actors.js';
import {disposeObject} from '../render/geometry.js';
import {choices,wardrobe,appearance} from '../game/looks.js';
import {icon,esc} from './icons.js';

function discard(walker){
  if(!walker)return;
  walker.shadow.material.dispose();
  disposeObject(walker.root);
}

export function changePlayer(g,values){
  const d=g.driver,old=d.walker;
  const next=g.data.appearance=appearance(values);
  const model=new Walker(g.mat.main,true,8,next);
  model.root.position.copy(old.root.position);
  model.root.quaternion.copy(old.root.quaternion);
  model.root.visible=old.root.visible;
  model.phase=old.phase;model.time=old.time;
  if(d.flying)model.hover(0,d.p.v||0);
  else if(d.swimming)model.swim(0,d.p.v||0);
  else{
    model.pose(0,d.p.v||0,d.jump>.05,d.jump);
    model.shadow.visible=!d.wading&&old.shadow.visible;
  }
  // Mission cargo keeps its original geometry and state when changing clothes.
  model.chest.add(g.markers.cargo,g.markers.flowers);
  (g.visits?.room?.scene||g.scene).add(model.root);
  d.walker=model;
  discard(old);
  g.save();
}

export class Wardrobe{
  constructor(hud){
    this.h=hud;this.g=hud.game;
    this.el=hud.el.subPane;
    this.el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||this.h.screen!=='character')return;
      const {category,feature,value,pose}=b.dataset;
      if(category!==undefined){
        this.category=+category;
        this.fields(true);
      }else if(feature!==undefined){
        this.values[feature]=+value;
        this.fields(false,b);this.build();
      }else if(pose){
        if(pose==='apply'){
          changePlayer(this.g,this.values);
          this.g.resume();return;
        }
        if(pose==='default'||pose==='random'){
          for(let [key,[,list]] of Object.entries(choices)){
            this.values[key]=pose==='default'?0:Math.floor(Math.random()*list.length);
          }
          this.fields();this.build();
        }else if(pose==='zoom'){
          this.closeUp=!this.closeUp;
          b.setAttribute('aria-pressed',String(this.closeUp));
          b.innerHTML=icon(this.closeUp?'minus':'plus',18);
        }else if(pose==='turn')this.angle+=Math.PI;
        this.render();
      }
    });
  }
  setup(){
    if(this.renderer)return;
    const renderer=this.renderer=new T.WebGLRenderer({alpha:true,antialias:!this.g.software,powerPreference:'low-power'});
    renderer.setClearColor(0,0);
    renderer.toneMapping=T.NeutralToneMapping;
    renderer.toneMappingExposure=1.02;
    this.scene=new T.Scene();
    this.mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    this.scene.add(new T.HemisphereLight(0xfffbf4,0xc8c4d4,1.35));
    const key=new T.DirectionalLight(0xffedde,2.6);
    key.position.set(1.64,2.46,-2.14);
    const rim=new T.DirectionalLight(0xbdedff,1.8);
    rim.position.set(-1.32,1.1,2.52);
    this.scene.add(key,rim);
    this.camera=new T.PerspectiveCamera(30,1,.05,30);
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-label','3D character preview');
    canvas.addEventListener('pointerdown',e=>{
      canvas.setPointerCapture(e.pointerId);
      this.turn={id:e.pointerId,x:e.clientX,angle:this.angle};
    });
    canvas.addEventListener('pointermove',e=>{
      if(this.turn?.id!==e.pointerId)return;
      this.angle=this.turn.angle-(e.clientX-this.turn.x)*.017;
      this.render();
    });
    canvas.addEventListener('lostpointercapture',()=>this.turn=null);
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();this.closeUp=e.deltaY<0;
      const button=this.el.querySelector('[data-pose="zoom"]');
      button.setAttribute('aria-pressed',String(this.closeUp));button.innerHTML=icon(this.closeUp?'minus':'plus',18);
      this.render();
    },{passive:false});
  }
  open(){
    this.category=0;this.angle=-.38;this.closeUp=false;
    this.values=appearance(this.g.data.appearance);
    this.el.innerHTML='<div class="mirror"><div class="styling"><div class="eyebrow">'+icon('person',14)+' Player</div><h2>Character</h2></div>'+
      '<div class="studio"><div class="plinth"></div></div>'+
      '<div class="rotate"><button data-pose="turn" class="iconBtn" aria-label="Rotate character" title="Rotate character">'+icon('restart',18)+'</button><span>Drag to rotate</span><button data-pose="zoom" class="iconBtn" aria-pressed="false" aria-label="Zoom" title="Zoom">'+icon('plus',18)+'</button></div></div>'+
      '<div class="dresser"><div class="changeTab">'+wardrobe.map(([name],i)=>'<button data-category="'+i+'">'+icon(i?'outfit':'person',17)+name+'</button>').join('')+'</div>'+
      '<div class="scroll wardrobeFields"></div>'+
      '<div class="changeActions"><button class="action" data-pose="default">'+icon('restart',16)+'Reset</button><button class="action" data-pose="random">'+icon('shuffle',16)+'Randomise</button><button class="action strong" data-pose="apply">'+icon('check',16)+'Apply</button></div></div>';
    this.setup();
    this.el.querySelector('.studio').appendChild(this.renderer.domElement);
    this.h.lang.apply(this.el);
    this.fields(true);this.build();
  }
  fields(reset=false,focus=null){
    const c=this.el.querySelector('.wardrobeFields');
    const scroll=reset?0:c.scrollTop;
    for(let b of this.el.querySelectorAll('[data-category]')){
      b.setAttribute('aria-pressed',String(+b.dataset.category===this.category));
    }
    c.innerHTML=wardrobe[this.category][1].map(key=>{
      const value=this.values[key],[label,list]=choices[key];
      const isColor=typeof list[0]==='number';
      const name=this.h.lang.text(label);
      return '<div class="optionGroup"><h3>'+esc(label)+'</h3><div class="'+(isColor?'swatches':'cuts')+'" role="group" aria-label="'+esc(name)+'">'+
        list.map((item,k)=>{
          const selected=k===value;
          const hex=isColor?'#'+item.toString(16).padStart(6,'0'):'';
          const attrs=isColor?' aria-label="'+esc(name)+' '+(k+1)+'" style="background:'+hex+'"':'';
          return '<button data-feature="'+key+'" data-value="'+k+'" '+attrs+' aria-pressed="'+selected+'" class="'+(selected?'selected':'')+'">'+
            (isColor?selected?icon('check',16):'':esc(item))+'</button>';
        }).join('')+'</div></div>';
    }).join('');
    this.h.lang.apply(c);
    c.scrollTop=scroll;
    if(focus)c.querySelector('[data-feature="'+focus.dataset.feature+'"][data-value="'+focus.dataset.value+'"]')?.focus({preventScroll:true});
  }
  build(){
    discard(this.actor);
    this.actor=new Walker(this.mat,true,8,this.values);
    this.scene.add(this.actor.root);
    this.actor.pose(.05,0);
    this.render();
  }
  render(){
    const studio=this.el.querySelector('.studio');
    if(!studio||!this.actor)return;
    const W=studio.clientWidth,H=studio.clientHeight;
    if(!W||!H)return;
    const r=this.renderer,cam=this.camera;
    const ratio=Math.min(1.7,devicePixelRatio||1,900/H);
    const w=Math.round(W*ratio),h=Math.round(H*ratio);
    if(w!==r.domElement.width||h!==r.domElement.height)r.setSize(w,h,false);
    cam.aspect=W/H;
    cam.updateProjectionMatrix();
    const y=this.closeUp?1.58:.936;
    cam.position.set(0,y+.021,-(this.closeUp?1.39:3.88)*Math.max(1,.51/cam.aspect));
    cam.lookAt(0,y,0);
    this.actor.root.rotation.y=this.angle;
    studio.classList.toggle('zoom',this.closeUp);
    r.render(this.scene,cam);
  }
}
