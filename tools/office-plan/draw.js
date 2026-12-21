import {linkStair} from '../../src/world/sites/criticalLink.js';
import {gardenOffice,longRooms,flights,lightwell,vestibule,entranceDoors,yardBridge,yardWalk,criticalLocal} from '../../src/world/sites/critical.js';
import {extent,handles,isLine,tools} from './plan.js';
import {originalGuide,layouts,bankParts,officeAreas,wings,symbol,stepCounts,unchanged} from './layout.js';

const upper=[...officeAreas,gardenOffice,longRooms];
const lower=[longRooms,{left:flights.well,right:flights.start,back:flights.divider,front:flights.front}];
const entry=entranceDoors[1];
export const ink={room:'#2962cd',wall:'#264064',window:'#0890ab',door:'#bd6916',desk:'#087b77',
  furniture:'#8352ba',stairs:'#536898',note:'#c16a14',pen:'#c02f69'};
export function bounds(level,guide,items,area='building'){
  if(level===0&&area==='patio')return [0,-43,43,-7];
  if(level===0&&area==='office')return originalGuide()?[-28,-12.6,29.6,25.2]:[-35,-29.8,29.6,25.2];
  const boxes=items.filter(item=>!unchanged(item,level)).map(extent);
  if(level===2&&layouts[2]&&(guide||!boxes.length)){
    for(const item of layouts[2].values())boxes.push(extent(item));
  }else if(guide||!boxes.length){
    const areas=level===1?(originalGuide()?[longRooms]:lower):upper;
    if(level===1&&guide&&!originalGuide())for(const item of layouts[1].values())boxes.push(extent(item));
    for(const {left,back,right,front} of areas)boxes.push([left,back,right,front]);
    if(level!==1)boxes.push([entry.x,entry.z,entry.x,entry.z+5]);
    if(level===0&&guide)for(const {points,outer} of wings){
      if(!outer||area==='all')for(const [x,z] of points)boxes.push([x,z,x,z]);
    }
  }
  return boxes.reduce(([l,t,r,b],[x,z,u,v])=>[Math.min(l,x),Math.min(t,z),Math.max(r,u),Math.max(b,v)]);
}
function box(c,x,z,w,d,fill,stroke){
  if(fill){c.fillStyle=fill;c.fillRect(x-w/2,z-d/2,w,d)}
  if(stroke){c.strokeStyle=stroke;c.strokeRect(x-w/2,z-d/2,w,d)}
}
function line(c,x,z,u,v){
  c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke();
}
function circle(c,x,z,r,fill,stroke){
  c.beginPath();c.arc(x,z,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function caption(c,x,z,name,scale,color,bg,size=11){
  c.save();c.translate(x,z);c.scale(1/scale,1/scale);
  c.font='600 '+size+'px "Segoe UI",sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  const w=c.measureText(name).width+12;
  if(bg){
    c.fillStyle=bg;c.beginPath();c.roundRect(-w/2,-10,w,20,4);c.fill();
  }
  c.fillStyle=color;c.fillText(name,0,.5);c.restore();
  return w;
}

// Fixed campus outlines and paving are context for movable objects. The
// unmodelled parts of the halls are left clear for the user's sketch.
function courtyard(c,s){
  c.save();
  c.lineWidth=1/s;
  c.fillStyle='#e3f2eb';
  c.beginPath();
  for(const [x,z] of [[2.4,-12.6],[2.4,-33.8],[17,-40],[21.71,-27.9],[25.28,-19.64],
    [30.79,-22.02],[34.9,-12.6]])c.lineTo(x,z);
  c.closePath();c.fill();
  box(c,13,-20,9.27,8.52,'#f8f6ef','#d1dcd4');
  box(c,17.415,-13.47,1.58,1.84,'#fff');
  c.beginPath();
  for(let i=2;i<yardWalk.length;i+=2)c.lineTo(...criticalLocal(yardWalk[i],yardWalk[i+1]));
  c.lineWidth=2.08;c.strokeStyle='#fff';c.stroke();
  for(const {id,name,points,outer} of wings){
    c.beginPath();
    for(const [x,z] of points)c.lineTo(x,z);
    c.closePath();
    c.fillStyle=outer?'#eef3f8':'#fbfdff';c.fill();
    c.lineWidth=Math.max(.22,1.5/s);c.strokeStyle=outer?'#b9cadb':'#849db7';c.stroke();
    if(s<4||id==='labReturn'&&s<10)continue;
    const [[x,z],[u,v],[a,b]]=points;
    c.save();c.translate((x+a)/2,(z+b)/2);
    if(id==='expeditors')c.translate(-3,-6);
    if(['link','dispatch','labReturn'].includes(id))c.rotate(Math.atan2(v-z,u-x));
    else if(!['expeditors','loading','southLink'].includes(id))c.rotate(Math.atan2(b-v,a-u));
    if(c.getTransform().a<0)c.rotate(Math.PI);
    caption(c,0,0,name.toUpperCase(),s,outer?'#8a9db3':'#637d99',null,s<9?10:11);
    c.restore();
  }
  const {x,z,width,depth}=yardBridge;
  c.lineWidth=1.5/s;c.setLineDash([4/s,3/s]);
  box(c,x,z,width,depth,'#dbe6f5ad','#8ca3bc');
  if(s>11)caption(c,x,z,'Bridge',s,'#526e90','#f7fbff');
  if(s>4)caption(c,8,-31.2,s>=10?'Pátio do Génesis':'Large patio',s,'#276d58','#daf0e5',s>=12?13:10);
  c.restore();
}

function guide(c,level,s){
  if(level===2){
    box(c,13,2.375,7.5,5.25,'#fff');
    box(c,25.925,2.375,7.35,5.25,'#fff');
    box(c,19.5,3.8,5.5,2.4,'#fff');
    return;
  }
  c.save();
  if(!level)courtyard(c,s);
  for(const {left,back,right,front} of level?(originalGuide()?[longRooms]:lower):upper)
    box(c,(left+right)/2,(back+front)/2,right-left,front-back,'#fff');
  if(!level){
    box(c,vestibule.x,vestibule.z,vestibule.side,vestibule.side,'#fff');
    box(c,lightwell.x,lightwell.z,lightwell.width,lightwell.depth,'#e2f2eb');
  }
  c.restore();
}

function guideLabels(c,level,s){
  if(level===2){
    if(s>14)caption(c,19.5,3.8,'LANDING',s,'#596f8c','#fffffff0');
    return;
  }
  if(level===1){
    if(s>14)caption(c,-13,18.9,'LOWER OFFICE',s,'#596f8c','#fffffff0');
    return;
  }
  const names=[
    [originalGuide()?19.5:18,originalGuide()?.9:10.8,'OPEN OFFICE'],[-14,18.05,'KITCHEN'],[11,16.9,'RECEPTION'],
    [5.8,3.8,'LIGHTWELL'],
    ...(originalGuide()?[[-2.2,6.6,'TRAINING'],[12.4,-9.6,'MEETING'],[22.5,17,'LOUNGE']]:
      [[-12,11,'TRAINING'],[-22,11,'TRAINING'],[-31,11,'TRAINING'],[13,2.4,'MEETING'],[26,2.4,'MEETING'],
        [-2,1.1,'LOUNGE'],[5.8,-7,'SERVER ROOM'],[26,-25,'OPEN SPACE'],[21.6,-35,'OPEN SPACE'],[8.5,-41.8,'REC ROOM']])
  ];
  for(const [x,z,name] of names){
    if(s<6||(s<11&&['TRAINING','MEETING','LOUNGE','LIGHTWELL'].includes(name)))continue;
    caption(c,x,z,name,s,'#576f8b','#ffffffeb',s<13?9:11);
  }
  const {x,z}=entry;
  c.strokeStyle='#225fd0';c.lineWidth=2/s;
  line(c,x,z+2.9,x,z+.25);line(c,x,z+.25,x-.42,z+.83);line(c,x,z+.25,x+.42,z+.83);
  caption(c,x,z+3.1+11/s,'Entrance',s,'#235ac7','#edf4ff');
}

// Reuse the same drawing for an original, a moved object and a copy.
function fitting(c,item,s,edited){
  const type=symbol(item);
  const {x,z,w,d,turn,approx,label}=item;
  const a=turn%2?d:w,b=turn%2?w:d;
  c.save();c.translate(x,z);c.rotate(turn*Math.PI/2);
  if(['parasol','plant','tree','stool','round','spiral'].includes(type))c.scale(1,b/a);
  c.lineWidth=1/s;
  const fill=edited?'#e4efff':'#e9eff6',edge=edited?'#477bd4':'#aabed2';
  if(type==='work'){
    const desk=bankParts[0];
    const sx=a/desk.w,sz=b/Math.max(...bankParts.map(p=>2*Math.abs(p.z)+p.d));
    for(const p of bankParts){
      const {x,z,w,d,kind}=p;
      if(kind==='backrest')continue;
      if(kind==='monitors'){
        for(const u of [-1.56,0,1.56]){
          box(c,u*sx,0,1.05*sx,.2*sz,edge);
          if(u> -1)line(c,(u-.78)*sx,-.76*sz,(u-.78)*sx,.76*sz);
        }
      }else box(c,x*sx,z*sz,w*sx,d*sz,kind==='work'?fill:'#d9e6f4',edge);
    }
  }else if(type==='parasol'){
    circle(c,0,0,a/2,'#fff','#97acb7');
    c.strokeStyle='#c2d0d5';
    for(let i=0;i<8;i++){line(c,0,0,a/2,0);c.rotate(Math.PI/4)}
    circle(c,0,0,a*.065,'#90a5b6');
  }else if(type==='hedge')box(c,0,0,a,b,'#9ccbb0','#7cae97');
  else if(['plant','tree'].includes(type)){
    circle(c,0,0,a*.55,'#c8e3d6','#9ecab5');
    circle(c,0,0,a*.27,'#add5c1');
  }else if(item.kind==='wall')box(c,0,0,a,b,edited?'#376cc7':'#758da9');
  else if(item.kind==='window')box(c,0,0,a,b,'#b4e8fb','#79afc9');
  else if(['stool','round','spiral'].includes(type)){
    circle(c,0,0,a/2,fill,edge);
    if(type==='spiral')for(let i=0;i<14;i++){line(c,0,0,a/2,0);c.rotate(Math.PI/7)}
  }else if(type==='meetingStair'){
    const n=stepCounts.meetingStair;
    for(let i=0;i<n;i++)box(c,0,b*((i+.5)/n-.5),a,b/n,fill,edge);
  }else if(type==='linkStair'){
    const {turn,start,end,count}=linkStair;
    const run=b*(turn-start)/(end-start);
    box(c,0,run/2,a,b-run,fill,edge);
    for(const side of [-1,1])for(let i=0;i<count;i++)
      box(c,side*a/4,-b/2+(i+.5)*run/count,a/2,run/count,fill,edge);
  }else if(type==='up'||type==='down'){
    const n=stepCounts[type];
    for(let i=0;i<n;i++)box(c,a*((i+.5)/n-.5),0,a/n,b,fill,edge);
  }else if(['chair','conference','trainingChair'].includes(type)){
    c.beginPath();c.roundRect(-a/2,-b/2,a,b,.18);
    c.fillStyle='#dae5f0';c.fill();c.strokeStyle=edge;c.stroke();
  }else box(c,0,0,a,b,fill,edge);
  c.restore();
  if(edited){
    c.save();
    if(approx)c.setLineDash([5/s,3/s]);
    c.lineWidth=1.6/s;box(c,x,z,w,d,null,'#3069d2');
    c.restore();
    if(label&&w*s>label.length*7+18&&d*s>28)caption(c,x,z,(approx?'≈ ':'')+label,s,'#2559b1','#ffffffe6');
  }
}

function penLine(c,path,s){
  c.strokeStyle=ink.pen;c.lineWidth=2.7/s;c.lineJoin=c.lineCap='round';
  c.beginPath();
  for(const [x,z] of path)c.lineTo(x,z);
  if(path.length===1)c.lineTo(...path[0]);
  c.stroke();
}

function shape(c,item,selected,s){
  const {kind,x,z,w,d,turn,approx,label}=item,color=ink[kind];
  c.save();c.translate(x,z);c.rotate(turn*Math.PI/2);
  const a=turn%2?d:w,b=turn%2?w:d;
  c.lineWidth=(selected?2.5:1.75)/s;
  c.strokeStyle=color;
  if(approx)c.setLineDash([6/s,4/s]);
  if(kind==='pen'){
    penLine(c,item.points.map(([u,v])=>[u*a,v*b]),s);
  }else if(kind==='note'){
    circle(c,0,0,8/s,color,'white');
  }else{
    box(c,0,0,a,b,kind==='wall'?color:kind==='room'?color+'22':'#ffffffed',color);
    if(kind==='door'){
      c.beginPath();c.moveTo(-a/2,0);c.lineTo(-a/2,-a);c.stroke();
      c.lineWidth=1/s;
      c.beginPath();c.arc(-a/2,0,a,-Math.PI/2,0);c.stroke();
    }else if(kind==='window')line(c,-a/2,0,a/2,0);
    else if(kind==='desk'){
      box(c,0,-b*.25,a*.52,b*.12,color);
      box(c,0,b*.25,a*.3,b*.23,color+'66');
    }else if(kind==='stairs'){
      c.lineWidth=1/s;
      for(let i=1;i<9;i++)line(c,-a/2,b*(i/9-.5),a/2,b*(i/9-.5));
      line(c,0,b*.4,0,-b*.4);line(c,0,-b*.4,-a*.17,-b*.2);line(c,0,-b*.4,a*.17,-b*.2);
    }else if(kind==='furniture')box(c,0,0,a,b,color+'24');
  }
  c.restore();
  if(kind==='pen'&&label===tools.pen)return;
  const name=(approx?'≈ ':'')+label;
  const show=kind==='note'||(name&&(!isLine(kind)||label!==tools[kind]||approx));
  if(show){
    const short=name.length>26?name.slice(0,25)+'…':name;
    const inside=kind!=='note'&&!isLine(kind)&&w*s>short.length*7+14&&d*s>25;
    if(inside||selected||kind==='note'||label!==tools[kind]||approx){
      const y=inside?z:z-d/2-14/s;
      const span=caption(c,x,y,short,s,color,'#fffffff2',12);
      return {x,z:y,w:span/s,d:20/s};
    }
  }
}

function align(c,{x,z,angle}){
  c.save();
  if(angle){c.translate(x,z);c.rotate(angle);c.translate(-x,-z)}
}

export function paint(canvas,view,level,showGuide,items,selection,gesture,hover){
  const {marquee,path}=gesture??{};
  const {width,height,scale:s,ox,oy}=view,c=canvas.getContext('2d');
  c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  c.fillStyle='#f4f7fb';c.fillRect(0,0,width,height);
  c.save();c.translate(ox,oy);c.scale(s,s);
  const step=s<1?Math.ceil(10/s):s<5?5:s>48?.25:1;
  const left=-ox/s,top=-oy/s,right=(width-ox)/s,bottom=(height-oy)/s;
  c.lineWidth=1/s;
  for(let x=Math.ceil(left/step)*step;x<right;x+=step){
    c.strokeStyle=x%5===0?'#dce5ef':'#eaf0f6';line(c,x,top,x,bottom);
  }
  for(let z=Math.ceil(top/step)*step;z<bottom;z+=step){
    c.strokeStyle=z%5===0?'#dce5ef':'#eaf0f6';line(c,left,z,right,z);
  }
  if(showGuide&&layouts[level])guide(c,level,s);
  if(showGuide&&layouts[level]&&s>=11){
    for(let x=Math.ceil(left);x<right;x++)for(let z=Math.ceil(top);z<bottom;z++)
      box(c,x,z,1.5/s,1.5/s,'#57779930');
  }
  const order=[],rooms=[],details=[],labels=[];
  for(const [i,item] of items.entries()){
    if(unchanged(item,level)){
      if(showGuide){
        align(c,item);
        fitting(c,item,s,false);
        c.restore();
        order.push(i);
      }
    }else if(item.kind==='room')rooms.push(i);
    else details.push(i);
  }
  if(showGuide&&layouts[level])guideLabels(c,level,s);
  const originalCount=order.length;
  for(const i of [...rooms,...details]){
    order.push(i);
    align(c,items[i]);
    if(symbol(items[i]))fitting(c,items[i],s,true);
    else labels[i]=shape(c,items[i],selection.length===1&&i===selection[0],s);
    c.restore();
  }
  const picked=selection.length===1&&!marquee&&items[selection[0]];
  if(items[hover]&&!selection.includes(hover)){
    const {x,z,w,d,label}=items[hover];
    align(c,items[hover]);
    c.lineWidth=1.5/s;
    box(c,x,z,w,d,'#245bda12','#477bd4');
    if(label)caption(c,x,z-d/2-15/s,label.slice(0,30),s,'white','#365376');
    c.restore();
  }
  if(marquee||selection.length>1){
    c.lineWidth=2/s;
    for(const i of selection){
      const item=items[i];
      align(c,item);
      box(c,item.x,item.z,item.w,item.d,'#245bda22','#1955da');
      c.restore();
    }
    if(marquee){
      const [l,t,r,b]=marquee;
      c.save();c.lineWidth=1.5/s;c.setLineDash([6/s,3/s]);
      box(c,(l+r)/2,(t+b)/2,r-l,b-t,'#245bda12','#245bda');
      c.restore();
      caption(c,(l+r)/2,t-16/s,selection.length+' selected',s,'white','#245bda');
    }
  }
  if(picked){
    align(c,picked);
    const {x,z,w,d}=picked;
    c.lineWidth=1.5/s;
    box(c,x,z,w,d,null,'#1955da');
    for(const h of handles(picked))box(c,x+h.x*w/2,z+h.z*d/2,9/s,9/s,'white','#1955da');
    if(gesture?.dragged&&gesture.mode!=='rotate'&&picked.kind!=='note'){
      const metres=n=>Number(n.toFixed(2));
      caption(c,x,z+d/2+19/s,metres(w)+' × '+metres(d)+' m',s,'white','#245bda');
    }
    c.restore();
  }
  if(path)penLine(c,path.map(p=>[p.x,p.z]),s);
  c.restore();
  return {order,labels,originalCount};
}
