import {tools,blank,floor,readPlan,create,resize,handles,rotateSelection,snap,round,pivot,enclosed,translate,
  radians,wrap,orientation,selectionFrame,stroke,onStroke} from './plan.js';
import {paint,bounds,ink} from './draw.js';
import {icon} from './icons.js';
import {layouts,selectGuide,populate,reference,symbol,unchanged,wingAngle} from './layout.js';

const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),view={};
const storageKey='braga-critical-office/v1';
const undo=[],redo=[];
let plan=populate(blank()),level=0,selected=[],tool='select',showGuide=true,snapping=true;
let area='building',locked=false,hover=-1;
let gesture=null,space=false,rendered,timer,group=null;
const current=()=>plan.floors[level];
const items=()=>current().items;
const picked=()=>selected.length===1?items()[selected[0]]:undefined;
const additive=e=>e.shiftKey||e.ctrlKey||e.metaKey;
function toggle(i){
  selected=selected.includes(i)?selected.filter(j=>j!==i):[...selected,i];
}
function clearSelection(){
  selected=[];choose('select');refresh();
}
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on));

function notice(message){
  $('notice').textContent=message;
  $('notice').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$('notice').hidden=true,4500);
}
function save(){
  try{
    localStorage.setItem(storageKey,JSON.stringify(reference(plan)));
    $('saved').replaceChildren(icon('check'),'Saved in browser');
  }catch{
    $('saved').textContent='Export to save';
  }
  $('undo').disabled=!undo.length;
  $('redo').disabled=!redo.length;
}
// Selections are replaced, never mutated. Keep their oriented frame through
// consecutive turns so an asymmetric group's pivot doesn't wander.
function frame(){
  if(group?.members!==selected)return selectionFrame(items(),selected);
  const first=items()[selected[0]];
  return {...group,x:first.x+group.dx,z:first.z+group.dz};
}
function spinBy(delta,from=items(),centre=frame()){
  rotateSelection(items(),selected,delta,from,centre);
  if(selected.length>1){
    const first=items()[selected[0]];
    group={members:selected,dx:centre.x-first.x,dz:centre.z-first.z,d:centre.d,
      angle:wrap((centre.angle??0)+delta)};
  }
}
function state(){return {plan:structuredClone(plan),level,selected,group}}
function remember(before){
  undo.push(before);
  if(undo.length>80)undo.shift();
  redo.length=0;
}
function change(action){
  remember(state());
  action();save();refresh();
}
function historyStep(from,to){
  if(gesture||!from.length)return;
  to.push(state());
  const prev=from.pop(),reset=plan.guide!==prev.plan.guide||level!==prev.level||plan.floors.length!==prev.plan.floors.length;
  ({plan,level,selected,group}=prev);
  selectGuide(plan);
  choose(tool==='pen'?'pen':'select');save();refresh();
  if(reset)fit();
}

function rotationControl(){
  const spin=$('spin'),reading=$('reading'),rotating=gesture?.mode==='rotate';
  spin.hidden=!selected.length||picked()?.kind==='note'||tool!=='select'||!!gesture&&!rotating;
  reading.hidden=!rotating;
  if(spin.hidden)return;
  const centre=rotating?gesture.frame:frame();
  const angle=(centre.angle??0)+(rotating?gesture.delta:0);
  const distance=centre.d*view.scale/2+36;
  const x=view.ox+centre.x*view.scale+Math.sin(angle)*distance;
  const y=view.oy+centre.z*view.scale-Math.cos(angle)*distance;
  spin.style.left=x+'px';spin.style.top=y+'px';
  spin.style.setProperty('--angle',angle+'rad');
  if(rotating){
    const degrees=round((picked()?orientation(picked()):gesture.delta)/radians);
    $(picked()?'degrees':'degreesMany').value=degrees;
    reading.textContent=degrees+'°';
    reading.style.left=Math.max(0,Math.min(view.width-75,x+20))+'px';
    reading.style.top=Math.max(0,Math.min(view.height-28,y-12))+'px';
  }
}
function draw(highlight=-1){
  hover=highlight;
  rendered=paint(canvas,view,level,showGuide,items(),selected,gesture,hover);
  rotationControl();
  $('percent').textContent=Math.round(100*view.scale/view.base)+'%';
  const metres=[.25,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].findLast(m=>m*view.scale<=100);
  $('scale').style.width=metres*view.scale+'px';
  $('scale').firstElementChild.textContent=metres+' m';
}
function fit(){
  const {width,height}=view;
  const [l,t,r,b]=bounds(level,showGuide&&level<layouts.length,items(),showGuide?area:'building');
  const scale=Math.max(.01,Math.min((width-66)/Math.max(6,r-l),(height-155)/Math.max(6,b-t),75));
  Object.assign(view,{base:scale,scale,ox:(width-(l+r)*scale)/2,oy:(height-(t+b)*scale)/2});
  draw();
}
function measure(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  canvas.width=Math.round(width*devicePixelRatio);canvas.height=Math.round(height*devicePixelRatio);
  Object.assign(view,{width,height});fit();
}
function zoom(factor,x=view.width/2,z=view.height/2){
  const next=Math.min(250,Math.max(view.base/4,view.scale*factor));
  view.ox=x+(view.ox-x)*next/view.scale;
  view.oy=z+(view.oy-z)*next/view.scale;
  view.scale=next;draw();
}
function choose(next){
  tool=next;
  for(const b of $('tools').children)pressed(b,b.dataset.tool===tool);
  canvas.style.cursor=space||tool==='pan'?'grab':tool==='select'?'default':'crosshair';
  const touch=matchMedia('(pointer:coarse)').matches;
  $('hint').textContent=tool==='box'?'Drag around the objects you want to move':
    tool==='pen'?'Draw freely  ·  Lift to start another stroke  ·  Esc to select':
    tool==='select'?(touch?'Drag from empty space to select several objects':'Shift-click to select more  ·  Scroll to zoom  ·  Space to pan'):
    tool==='pan'?'Drag to pan  ·  Esc to select':tool==='note'?'Click to pin a note  ·  Esc to cancel':
    'Drag to draw a '+tools[tool].toLowerCase()+' or click to place  ·  Esc to cancel';
}
function list(){
  $('items').replaceChildren();
  items().forEach((item,i)=>{
    if(unchanged(item,level))return;
    const b=document.createElement('button'),label=document.createElement('span');
    label.textContent=(item.approx?'≈ ':'')+(item.label||tools[item.kind]);
    const symbol=icon(item.kind);symbol.style.color=ink[item.kind];
    b.append(symbol,label);pressed(b,selected.includes(i));
    b.onclick=e=>{
      choose('select');
      if(additive(e)){toggle(i);refresh();return}
      selected=[i];refresh();
      const {x,z}=item;
      view.ox=view.width/2-x*view.scale;
      view.oy=view.height/2-z*view.scale;
      draw();$('properties').scrollIntoView({block:'nearest'});
    };
    $('items').append(b);
  });
  for(const key of current().removed){
    const b=document.createElement('button'),name=document.createElement('span');
    name.textContent=layouts[level]?.get(key)?.label??key;
    name.style.textDecoration='line-through';
    b.append(icon('undo'),name,'Restore');
    b.onclick=()=>change(()=>{
      current().removed.splice(current().removed.indexOf(key),1);
      populate(plan);selected=[];
    });
    $('items').append(b);
  }
  $('count').textContent=$('items').childElementCount;
  $('empty').hidden=!!$('items').childElementCount;
}
function refresh(){
  if((locked||!showGuide)&&selected.some(i=>unchanged(items()[i],level)))
    selected=selected.filter(i=>!unchanged(items()[i],level));
  if(group?.members!==selected)group=null;
  $('floor').replaceChildren(...plan.floors.map((f,i)=>new Option(f.name,i)));
  $('floor').value=level;
  $('guide').disabled=level>=layouts.length;
  $('lock').disabled=level>=layouts.length||!showGuide;
  $('area').hidden=level!==0||!showGuide;
  $('area').value=area;
  pressed($('guide'),showGuide&&level<layouts.length);
  const item=picked();
  $('overview').hidden=!!selected.length;
  $('legacy').hidden=plan.guide!==1;
  $('multiple').hidden=selected.length<2;
  $('selectionCount').textContent=selected.length+' objects selected';
  $('degreesMany').value='';
  $('properties').hidden=!item;
  $('floorNotes').value=current().notes;
  if(item){
    $('kind').textContent=item.source?'Game object':tools[item.kind];
    $('restore').hidden=!layouts[level]?.has(item.source)||unchanged(item,level);
    for(const id of ['label','notes','w','d'])$(id).value=item[id];
    $('approx').checked=item.approx;
    $('alignRow').hidden=item.kind==='note';
    $('align').checked=item.angle===wingAngle;
    $('degrees').value=round(orientation(item)/radians);
    $('size').hidden=$('rotate').hidden=$('angleRow').hidden=item.kind==='note';
  }
  list();draw();
}
function focusLabel(){
  $('label').focus({preventScroll:true});$('label').select();
  $('properties').scrollIntoView({block:'nearest'});
}
function duplicate(){
  if(!selected.length)return;
  change(()=>{
    selected=selected.map(i=>{
      const item={...items()[i]};
      if(item.source){
        item.copyOf=symbol(item);
        delete item.source;
      }
      return items().push(item)-1;
    });
    translate(items(),selected,.5,.5);
  });
}
function remove(){
  if(selected.length)change(()=>{
    for(const i of [...selected].sort((a,b)=>b-a)){
      const [item]=items().splice(i,1);
      if(item.source)current().removed.push(item.source);
    }
    selected=[];
  });
}
function turn(){
  if(selected.length&&picked()?.kind!=='note')change(()=>spinBy(Math.PI/2));
}
for(const button of document.querySelectorAll('[data-icon]')){
  button.prepend(icon(button.dataset.icon));
  if(button.title)button.setAttribute('aria-label',button.title);
}
for(const [kind,name] of Object.entries(tools)){
  const b=document.createElement('button');
  b.dataset.tool=kind;b.append(icon(kind),name);
  if(ink[kind])b.style.setProperty('--ink',ink[kind]);
  b.onclick=()=>{choose(kind);selected=[];refresh()};
  $('tools').append(b);
}
$('undo').onclick=()=>historyStep(undo,redo);
$('redo').onclick=()=>historyStep(redo,undo);
$('duplicate').onclick=$('duplicateMany').onclick=duplicate;
$('delete').onclick=$('deleteMany').onclick=remove;
$('clear').onclick=clearSelection;
$('restore').onclick=()=>change(()=>{
  items()[selected[0]]={...layouts[level].get(picked().source)};
  selected=[];
});
$('rotate').onclick=$('rotateMany').onclick=turn;
for(const id of ['degrees','degreesMany']){
  const field=$(id);
  field.onkeydown=e=>{
    if(e.key==='Escape')field.value='';
    if(e.key==='Enter'||e.key==='Escape')field.blur();
  };
  field.onchange=()=>{
    const angle=(field.valueAsNumber%360)*radians;
    const delta=wrap(angle-(picked()?orientation(picked()):0));
    if(Math.abs(delta)>1e-12)change(()=>spinBy(delta));
    else refresh();
  };
}
$('in').onclick=()=>zoom(1.25);
$('out').onclick=()=>zoom(.8);
function fitFloor(){
  area='building';$('area').value=area;fit();
}
$('fit').onclick=fitFloor;
$('area').onchange=()=>{
  area=$('area').value;$('area').blur();fit();
};
$('guide').onclick=()=>{
  showGuide=!showGuide;
  refresh();
};
$('lock').onclick=()=>{
  locked=!locked;
  pressed($('lock'),locked);
  refresh();
};
$('snap').onclick=()=>{snapping=!snapping;pressed($('snap'),snapping)};
$('floor').onchange=()=>{
  level=Number($('floor').value);$('floor').blur();clearSelection();fit();
};
$('add').onclick=()=>{
  const name=prompt('Name this blank floor');
  if(name?.trim()){
    change(()=>{level=plan.floors.push(floor(name.trim().slice(0,50)))-1;selected=[]});
    choose('select');fit();
  }
};
for(const id of ['label','notes','floorNotes']){
  const input=$(id);
  let editing=false;
  input.onblur=()=>editing=false;
  input.oninput=()=>{
    if(!editing)remember(state());
    editing=true;
    if(id==='floorNotes')current().notes=input.value;
    else picked()[id]=input.value;
    if(picked())$('restore').hidden=!layouts[level]?.has(picked().source)||unchanged(picked(),level);
    save();list();draw();
  };
  if(id==='label')input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
}
for(const id of ['w','d']){
  $(id).onchange=()=>{
    const n=$(id).valueAsNumber;
    if(n>=.1&&n<=500)change(()=>picked()[id]=round(n));
    else $(id).value=picked()[id];
  };
}
$('approx').onchange=()=>change(()=>picked().approx=$('approx').checked);
$('align').onchange=()=>change(()=>{
  const item=picked();
  const angle=$('align').checked?wingAngle:layouts[level]?.get(item.source)?.angle;
  if(angle)item.angle=angle;
  else delete item.angle;
});

function local(e){
  const rect=canvas.getBoundingClientRect();
  return {x:e.clientX-rect.left,z:e.clientY-rect.top};
}
function world(p,align=false){
  return {x:snap((p.x-view.ox)/view.scale,align),z:snap((p.z-view.oy)/view.scale,align)};
}
function inside(p,box,pad=0){
  return box&&Math.abs(p.x-box.x)<=box.w/2+pad&&Math.abs(p.z-box.z)<=box.d/2+pad;
}
function hit(p,e){
  const {order,labels,originalCount}=rendered;
  const originalsOnly=e.altKey;
  const contains=(i,pad)=>{
    const point=pivot(items()[i],p,true);
    if(items()[i].kind==='pen')return onStroke(items()[i],point,Math.max(3/view.scale,pad))||inside(point,labels[i]);
    return inside(point,items()[i],pad)||inside(point,labels[i]);
  };
  // A box can select furniture under an unselected room overlay. Let
  // the user grab any highlighted object without dragging that room.
  if(selected.length>1&&!originalsOnly&&!additive(e)){
    const member=selected.find(i=>contains(i,0));
    if(member!==undefined)return member;
  }
  // Prefer an actual intersection over the extra grab area for thin walls.
  for(const pad of [0,4/view.scale]){
    for(let n=(originalsOnly?originalCount:order.length)-1;n>=(locked?originalCount:0);n--){
      const i=order[n];
      if(contains(i,pad))return i;
    }
  }
  return -1;
}
function handleAt(p){
  const item=picked();
  return item&&handles(item).find(h=>inside(pivot(item,p,true),{
    x:item.x+h.x*item.w/2,z:item.z+h.z*item.d/2,w:0,d:0
  },9/view.scale));
}
function bearing(pos,frame){
  return Math.atan2(pos.z-view.oy-frame.z*view.scale,pos.x-view.ox-frame.x*view.scale);
}
$('spin').onclick=e=>{if(e.detail===0)$(picked()?'degrees':'degreesMany').focus()};
$('spin').onpointerdown=canvas.onpointerdown=e=>{
  if(gesture||e.button>1)return;
  e.preventDefault();document.activeElement.blur();
  canvas.setPointerCapture(e.pointerId);
  const start=local(e),p=world(start);
  const g=gesture={id:e.pointerId,start,ox:view.ox,oy:view.oy,mode:tool};
  if(space||e.button===1||tool==='pan'){
    g.mode='pan';canvas.style.cursor='grabbing';return;
  }
  g.before=state();
  if(e.currentTarget===$('spin')){
    g.mode='rotate';
    g.frame=frame();
    g.startAngle=bearing(start,g.frame);
    g.delta=0;
  }else if(tool==='pen'){
    g.path=[p];
    selected=[];
  }else if(tool==='select'||tool==='box'){
    g.add=additive(e);
    g.handle=!g.add&&!e.altKey&&handleAt(p);
    g.target=tool==='box'?-1:hit(p,e);
    if(g.handle){
      g.mode='resize';
    }else if(g.target===-1){
      g.mode='box';
      if(!g.add)selected=[];
      const {order,originalCount}=rendered;
      g.candidates=order.slice(locked?originalCount:0,e.altKey?originalCount:order.length);
    }else{
      g.mode='move';
      if(!selected.includes(g.target))selected=g.add?[...selected,g.target]:[g.target];
    }
  }else{
    g.mode='draw';
    selected=[items().push(create(tool,world(start,snapping)))-1];
  }
  draw();
};
canvas.onpointerleave=()=>{if(hover>=0)draw()};
canvas.onpointermove=e=>{
  const g=gesture,pos=local(e);
  if(!g){
    if(tool==='select'&&!space){
      const p=world(pos),h=!additive(e)&&!e.altKey&&handleAt(p);
      const target=h?-1:hit(p,e);
      if(target!==hover)draw(target);
      canvas.style.cursor=h?(h.x*h.z<0?'nesw-resize':h.x*h.z>0?'nwse-resize':h.x?'ew-resize':'ns-resize'):
        target<0?'default':'move';
    }
    return;
  }
  if(e.pointerId!==g.id)return;
  const dx=pos.x-g.start.x,dz=pos.z-g.start.z;
  if(g.mode==='pen'){
    const samples=e.getCoalescedEvents?.()??[];
    for(const sample of samples.length?samples:[e]){
      const point=world(local(sample)),last=g.path.at(-1);
      if(Math.hypot(point.x-last.x,point.z-last.z)*view.scale>=.75)g.path.push(point);
    }
    draw();return;
  }
  if(!g.dragged&&Math.hypot(dx,dz)<3)return;
  g.dragged=true;
  const p=world(pos,g.mode!=='box'&&snapping);
  if(g.mode==='pan'){
    view.ox=g.ox+dx;view.oy=g.oy+dz;
  }else if(g.mode==='box'){
    const start=world(g.start);
    g.marquee=[Math.min(start.x,p.x),Math.min(start.z,p.z),Math.max(start.x,p.x),Math.max(start.z,p.z)];
    const hits=enclosed(items(),g.candidates,g.marquee);
    selected=g.add?[...new Set([...g.before.selected,...hits])]:hits;
  }else if(g.mode==='draw'){
    items()[selected[0]]=create(tool,world(g.start,snapping),p);
  }else{
    const from=g.before.plan.floors[level].items;
    if(g.mode==='rotate'){
      const delta=wrap(bearing(pos,g.frame)-g.startAngle);
      const step=15*radians;
      g.delta=e.shiftKey?Math.round(delta/step)*step:delta;
      spinBy(g.delta,from,g.frame);
    }else if(g.mode==='resize')items()[selected[0]]=resize(from[selected[0]],g.handle,p);
    else translate(items(),selected,snap(dx/view.scale,snapping),snap(dz/view.scale,snapping),from);
  }
  draw();
};
function finish(cancel){
  const g=gesture;
  if(!g)return;
  gesture=null;
  if(canvas.hasPointerCapture(g.id))canvas.releasePointerCapture(g.id);
  if(g.mode==='pan'){choose(tool);return}
  if(cancel){
    ({plan,selected,group}=g.before);
  }else if(g.mode==='pen'){
    items().push(stroke(g.path));
    remember(g.before);save();
  }else if(g.mode==='move'&&!g.dragged){
    if(!g.add)selected=[g.target];
    else if(g.before.selected.includes(g.target))toggle(g.target);
  }else if(g.mode==='draw'||(g.dragged&&g.mode!=='box')){
    remember(g.before);save();
  }
  choose(g.mode==='pen'&&!cancel?'pen':'select');refresh();
  if(g.mode==='draw'&&!cancel)focusLabel();
}
canvas.onpointerup=e=>{
  if(e.pointerId!==gesture?.id)return;
  canvas.onpointermove(e);finish(false);
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===gesture?.id)finish(true)};
canvas.ondblclick=()=>{if(picked())focusLabel()};
canvas.onwheel=e=>{
  e.preventDefault();
  const {x,z}=local(e);
  if(!gesture)zoom(e.deltaY<0?1.12:1/1.12,x,z);
};
window.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')){
    if(e.key==='Escape')e.target.blur();
    return;
  }
  const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
  if(key==='escape'){
    if(gesture)finish(true);
    else clearSelection();
    return;
  }
  if(gesture)return;
  if(ctrl&&key==='z')e.shiftKey?historyStep(redo,undo):historyStep(undo,redo);
  else if(ctrl&&key==='y')historyStep(redo,undo);
  else if(ctrl&&key==='d')duplicate();
  else if(ctrl&&key==='s')download();
  else if(ctrl||e.altKey)return;
  else if(key===' '){space=true;choose(tool)}
  else if(key==='delete'||key==='backspace')remove();
  else if(key==='r')turn();
  else if(key==='f')fitFloor();
  else if(selected.length&&key.startsWith('arrow')){
    const step=e.shiftKey?1:snapping ? .25 : .05;
    change(()=>translate(items(),selected,step*((key==='arrowright')-(key==='arrowleft')),
      step*((key==='arrowdown')-(key==='arrowup'))));
  }else return;
  e.preventDefault();
});
function releaseSpace(){space=false;choose(tool)}
window.addEventListener('keyup',e=>{if(e.key===' ')releaseSpace()});
window.addEventListener('blur',()=>{finish(true);releaseSpace()});

function download(){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(reference(plan),null,2)],{type:'application/json'}));
  link.download='critical-office.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  notice('Attach critical-office.json in chat to use your sketch as a game reference.');
}
$('export').onclick=download;
$('latest').onclick=()=>{
  if(!confirm('Replace the browser draft with the updated layout? You can undo this.'))return;
  change(()=>{plan=populate(blank());selected=[];level=0;showGuide=true});
  choose('select');fitFloor();
};
$('open').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  $('file').value='';
  try{
    const next=readPlan(await file.text());
    if(!confirm('Replace the browser draft with this reference? You can undo this.'))return;
    change(()=>{plan=populate(next);selected=[];level=0});choose('select');fitFloor();
  }catch{notice('Could not open this reference. Your sketch is unchanged.')}
};

try{
  const text=localStorage.getItem(storageKey);
  if(text)plan=populate(readPlan(text));
  $('saved').replaceChildren(icon('check'),text?'Saved in browser':'Autosave on');
}catch{$('saved').textContent='Export to save'}
$('undo').disabled=$('redo').disabled=true;
choose('select');measure();refresh();
new ResizeObserver(measure).observe(canvas);
