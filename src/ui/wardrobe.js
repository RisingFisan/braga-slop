import * as T from 'three';
import {Walker} from '../game/actors.js';
import {disposeObject} from '../render/geometry.js';
import {choices,wardrobe,appearance,randomAppearance,startingLook,swatches,dyeColour} from '../game/looks.js';
import {icon,esc} from './icons.js';

const hex=colour=>'#'+colour.toString(16).padStart(6,'0');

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
    this.el.addEventListener('input',e=>{
      const input=e.target,key=input.dataset.dye;
      if(!key||this.h.screen!=='character')return;
      const row=input.closest('.dyePicker');
      const value=input.value.trim().replace(/^#/,'').toLowerCase();
      const valid=/^[a-f\d]{6}$/.test(value);
      input.setAttribute('aria-invalid',String(!valid));
      if(!valid)return;
      const colour='#'+value;
      const match=swatches[key].find(k=>dyeColour(key,k)===parseInt(value,16));
      const previousDress=this.values.dress;
      this.choose(key,match??colour);
      if(key==='dressColour'&&!previousDress){
        // The first dress is put on automatically. Update only its
        // buttons so the open colour dialog keeps its focus.
        const options=this.el.querySelector('[data-feature="dress"]').closest('.optionGroup');
        options.querySelector('small').textContent='2 / '+choices.dress[1].length;
        for(const b of options.querySelectorAll('button')){
          const active=+b.dataset.value===this.values.dress;
          b.classList.toggle('selected',active);
          b.setAttribute('aria-pressed',String(active));
        }
      }
      for(const field of row.querySelectorAll('input')){
        if(field!==input)field.value=colour;
        field.removeAttribute('aria-invalid');
      }
      for(const button of row.parentElement.querySelectorAll('[data-feature]')){
        const selected=+button.dataset.value===match;
        button.classList.toggle('selected',selected);
        button.setAttribute('aria-pressed',String(selected));
        button.innerHTML=selected?icon('check',16):'';
      }
      // Colour dialogs can send many events per frame. Coalesce the
      // geometry rebuilds at the studio's normal preview rate.
      this.dyeChanged=true;
    });
    this.el.addEventListener('focusout',e=>{
      const input=e.target;
      if(input.dataset.dye&&input.type==='text'){
        input.value=input.closest('.dyePicker').querySelector('[type=color]').value;
        input.removeAttribute('aria-invalid');
      }
    });
    this.el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||this.h.screen!=='character')return;
      const {category,feature,value,pose}=b.dataset;
      if(category!==undefined){
        this.category=+category;
        const key=wardrobe[this.category][1][0];
        this.angle=key==='bag'?Math.PI-.38:-.38;
        this.setZoom(key==='cut'||key==='beard'||key==='face');
        this.fields(true);
      }else if(feature!==undefined){
        this.choose(feature,+value);
        this.fields(false,b);this.build();
      }else if(pose){
        if(pose==='apply'){
          changePlayer(this.g,this.values);
          this.g.resume();return;
        }
        if(pose==='default'||pose==='random'){
          this.values=pose==='default'?appearance(startingLook):randomAppearance(Math.random);
          this.fields();this.build();
        }else if(pose==='zoom'){
          this.setZoom(!this.closeUp);
        }else if(pose==='turn')this.angle+=Math.PI;
        this.render();
      }
    });
  }
  choose(feature,value){
    if(['jacket','shirt','pants','legwear'].includes(feature))this.values.dress=0;
    if(['dressColour','fabric'].includes(feature)&&!this.values.dress)this.values.dress=1;
    this.values[feature]=value;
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
      e.preventDefault();this.setZoom(e.deltaY<0);
    },{passive:false});
  }
  setZoom(active){
    this.closeUp=active;
    const button=this.el.querySelector('[data-pose="zoom"]');
    button.setAttribute('aria-pressed',String(active));
    button.innerHTML=icon(active?'minus':'plus',18);
    this.render();
  }
  open(){
    this.category=0;this.angle=-.38;this.closeUp=false;
    this.values=appearance(this.g.data.appearance);
    this.el.innerHTML='<div class="changeTab scroll">'+wardrobe.map(([name],i)=>'<button data-category="'+i+'">'+name+icon('chevron',14)+'</button>').join('')+'</div>'+
      '<div class="mirror">'+
      '<div class="studio"><div class="plinth"></div></div>'+
      '<div class="rotate"><button data-pose="turn" class="iconBtn" aria-label="Rotate character" title="Rotate character">'+icon('restart',18)+'</button><span>Drag to rotate</span><button data-pose="zoom" class="iconBtn" aria-pressed="false" aria-label="Zoom" title="Zoom">'+icon('plus',18)+'</button></div></div>'+
      '<div class="dresser">'+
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
      const palette=swatches[key];
      if(palette){
        const current=hex(dyeColour(key,value)??dyeColour(key,0));
        const title=esc(this.h.lang.text(label));
        const custom=esc(this.h.lang.text('Custom colour'));
        const buttons=palette.map(k=>{
          const colour=dyeColour(key,k),selected=value===k;
          const name=typeof list[k]==='string'?this.h.lang.text(list[k]):hex(colour);
          const style=colour===null?'':' style="background:'+hex(colour)+'"';
          const classes=(colour===null?'emptyDye ':'')+(selected?'selected':'');
          return '<button data-feature="'+key+'" data-value="'+k+'"'+style+' class="'+classes+'" title="'+esc(name)+
            '" aria-label="'+title+' · '+esc(name)+'" aria-pressed="'+selected+'">'+(selected?icon('check',16):'')+'</button>';
        }).join('');
        return '<div class="optionGroup"><h3>'+title+'</h3><div class="swatches dyes" role="group" aria-label="'+title+'">'+buttons+'</div>'+
          '<div class="dyePicker"><label><input type="color" data-dye="'+key+'" value="'+current+'">'+custom+'</label>'+
          '<input type="text" data-dye="'+key+'" value="'+current+'" aria-label="'+title+' HEX" maxlength="7" autocomplete="off" spellcheck="false"></div></div>';
      }
      const isColor=typeof list[0]==='number';
      const name=this.h.lang.text(label);
      return '<div class="optionGroup"><h3>'+esc(label)+'<small>'+(value+1)+' / '+list.length+'</small></h3><div class="'+(isColor?'swatches':'cuts')+'" role="group" aria-label="'+esc(name)+'">'+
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
    this.dyeChanged=false;
    discard(this.actor);
    this.actor=new Walker(this.mat,true,8,this.values);
    this.scene.add(this.actor.root);
    this.actor.pose(.05,0);
    this.render();
  }
  tick(dt){
    if(!this.actor||document.hidden)return;
    this.elapsed=(this.elapsed||0)+dt;
    if(this.elapsed<(this.g.data.low?1/15:1/30))return;
    if(this.dyeChanged)this.build();
    this.actor.pose(this.elapsed,0);
    this.elapsed=0;this.render();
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
    const key=wardrobe[this.category][1][0];
    const [y,distance]=this.closeUp?({
      dress:[.94,3.38],jacket:[1.2,1.9],legwear:[.56,2],footwear:[.2,1.15],socks:[.35,1.55],bag:[1.2,1.95]
    }[key]||[1.57,1.21]):[.936,3.88];
    cam.position.set(0,y+.021,-distance*Math.max(1,(this.closeUp ? .83:.51)/cam.aspect));
    cam.lookAt(0,y,0);
    this.actor.root.rotation.y=this.angle;
    studio.classList.toggle('zoom',this.closeUp);
    r.render(this.scene,cam);
  }
}
