import * as T from 'three';
import {Batch} from '../../render/geometry.js';
import {clamp,damp,TAU} from '../../core/math.js';

// The faces and the digit strip are a single fixed atlas. Steering, engine
// speed and the four changing digits never require a new texture upload.
const A=3.817,SWEEP=4.492,atlasWidth=1024,atlasHeight=512,faceH=336;
const glyphs='0123456789DRPN';
const dialStyles=[
  ['#111922','#f6f1dc','#f6543b','#7a2425','#b2cada',200],
  ['#1a373e','#f7f1df','#64f7d8','#195e60','#c2f5ee',140],
  ['#10263d','#ffefd7','#efb778','#755346','#dfc8a9',180],
  ['#211c1a','#fff2c5','#fdb744','#c35220','#efc883',140],
  ['#10171d','#ebf5f7','#e7f745','#af3420','#c7dce5',220]
];
function print(g,x,y,text,size,color,font='Arial',max=900){
  g.font='bold '+size+'px '+font;g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=color;g.fillText(text,x,y,max);
}
function line(g,x,y,X,Y,w,color){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=color;g.stroke();
}
function arc(g,x,y,r,w,c,a=0,b=TAU){
  g.beginPath();g.arc(x,y,r,a,b);
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
}
function scale(g,d,style,model){
  const [ink,white,accent,deep,frost]=style,{x,y,r,speed,max}=d;
  const X=(a,m)=>x+Math.cos(a)*r*m,Y=(a,m)=>y-Math.sin(a)*r*m;
  const base=g.createRadialGradient(x,y-r*.76,0,x,y,r*1.27);
  base.addColorStop(0,model===2?'#3e5a73':'#33404a');base.addColorStop(.79,ink);base.addColorStop(1,'#0a1119');
  arc(g,x,y,r+3,0,'#000a');
  arc(g,x,y,r-2,0,base);
  arc(g,x,y,r,5,model===2?'#dabda0':'#718293');
  arc(g,x,y,r*.944,2,frost);
  arc(g,x,y,r*.829,5,deep,-A,-A+SWEEP);
  arc(g,x,y,r*.828,6,accent,-A,-A+SWEEP*(speed?.69:.79));
  if(!speed)arc(g,x,y,r*.838,13,'#ed4d35',-A+SWEEP*.802,-A+SWEEP);
  const step=speed?20:1,n=max/step;
  for(let i=0;i<=n*5;i++){
    const a=A-SWEEP*i/(n*5),mark=i%5===0;
    const c=!speed&&i>n*4?'#ff785f':mark?white:frost;
    line(g,X(a,.915),Y(a,.915),X(a,mark?.713:.85),Y(a,mark?.713:.85),mark?4.7:2.2,c);
    if(mark)print(g,X(a,.603),Y(a,.603),i*step/5,r*(speed?.145:.181),c,'Arial',r*.257);
  }
  print(g,x,y+r*.304,speed?'km/h':'× 1000',r*.126,frost);
  arc(g,x,y,r*.103,0,'#090e13');arc(g,x,y,r*.064,0,accent);
  // A thin lower fuel or temperature bar in the gap between the stops.
  for(let j=0;j<9;j++){
    const a=4.166+j*.137;
    line(g,X(a,.809),Y(a,.809),X(a,.726),Y(a,.726),9,
      j<(speed?6:5)?(j===0&&speed?'#fd6c3e':accent):'#394654');
  }
  print(g,x,y+r*.554,speed?'L':'°C',r*.125,white);
}

function atlas(k,faces){
  if(typeof document==='undefined'){
    const m=new T.DataTexture(new Uint8Array([231,243,235,255]),1,1);
    m.needsUpdate=true;return m;
  }
  const c=document.createElement('canvas');
  c.width=atlasWidth;c.height=atlasHeight;
  const g=c.getContext('2d',{alpha:false}),style=dialStyles[k.model];
  const [ink,white,accent,deep,frost]=style;
  g.fillStyle=ink;g.fillRect(0,0,c.width,c.height);
  const bg=g.createLinearGradient(0,0,0,faceH);
  bg.addColorStop(0,'#03070c');bg.addColorStop(.4,ink);bg.addColorStop(1,'#080e15');
  g.fillStyle=bg;g.fillRect(0,0,1024,faceH+4);
  if(k.rs||k.van){
    for(let i=-1;i<=1;i+=2){
      line(g,512+i*93,24,512+i*133,66,8,accent);
      line(g,512+i*133,66,512+i*133,275,6,deep);
      line(g,512+i*133,275,512+i*100,307,6,accent);
    }
  }
  for(const d of faces)scale(g,d,style,k.model);
  print(g,512,42,k.spec.name.toUpperCase(),27,frost,'Arial',175);
  line(g,426,68,598,68,3,deep);
  print(g,471,219,'km/h',27,white,'Arial',87);
  g.lineWidth=3.5;g.strokeStyle=deep;
  g.strokeRect(533,183,59,69);
  line(g,421,248,512,248,3,deep);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const X=512+s*(47+12.9*i);
      line(g,X,266,X,282,7.4,i<3?accent:deep);
    }
  }
  if(k.gt||k.rs){
    for(let i=0;i<6;i++)line(g,472+i*15,11,483+i*15,11,5,i<3?deep:accent);
  }
  // Individually addressable atlas cells for the live speed and selector.
  for(const [j,glyph] of [...glyphs].entries()){
    const x=j*48;g.fillStyle=ink;g.fillRect(x,350,48,158);
    print(g,x+24,433,glyph,110,j>=10?accent:white,'Arial',43);
  }
  // A companion display in the centre stack. The little illuminated city
  // silhouette is a drawing of two domed towers and a triangular pediment.
  g.save();g.translate(686,355);
  g.fillStyle=ink;g.fillRect(0,0,334,152);
  g.fillStyle=deep;g.fillRect(0,120,334,3);
  for(const x of [25,75]){
    g.fillStyle=frost;g.fillRect(x,49,20,58);
    arc(g,x+10,47,10,0,frost,Math.PI,TAU);
    line(g,x+10,36,x+10,27,3,frost);
    g.fillStyle=ink;g.fillRect(x+6,53,8,12);g.fillRect(x+7,80,6,8);
  }
  g.beginPath();g.moveTo(44,76);g.lineTo(60,61);g.lineTo(76,76);g.lineTo(76,107);
  g.lineTo(44,107);g.closePath();g.fillStyle=frost;g.fill();
  g.fillStyle=ink;g.fillRect(55,93,10,15);arc(g,60,92,5,0,ink);
  print(g,214,58,'BRAGA',45,white,'Arial',172);
  print(g,214,95,k.van?'CARGO  •  1':'P O R T U G A L',17,accent,'Arial',164);
  for(let j=0;j<20;j++){
    const x=22+15.2*j;
    line(g,x,133,x+8.8,133,4,j<12?accent:deep);
  }
  g.restore();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function needle(r,color,mat){
  const b=new Batch();
  b.poly([[-.0034,-r*.22],[.0034,-r*.22],[.00092,r*.883],[-.00092,r*.883]],0,.001,color);
  b.ell(0,0,.0012,.0065,.0065,.0029,0xc0c6c6,12,4);
  b.ell(0,0,.0036,.0048,.0048,.0012,0x151f26,12,4);
  return b.mesh(mat,false,false);
}
function putDigit(d,j,c){
  if(d.last[j]===c)return;
  d.last[j]=c;
  const at=d.vertices[j]*2,uv=d.screen.geometry.attributes.uv;
  const x=glyphs.indexOf(c)*48/atlasWidth,r=46/atlasWidth;
  uv.array[at]=uv.array[at+6]=x+1/atlasWidth;
  uv.array[at+2]=uv.array[at+4]=x+r;
  uv.needsUpdate=true;
}
export function instruments(k){
  const {model,gt,rs,van}=k,style=dialStyles[model];
  const center=169;
  const leftSpeed=gt||k.city||van;
  const faces=[
    {x:192,y:center,r:k.city?154:144,speed:leftSpeed},
    {x:832,y:center,r:k.city?133:144,speed:!leftSpeed}
  ];
  for(const d of faces)d.max=d.speed?style[5]:van?6:rs?10:8;
  const map=atlas(k,faces);
  const panel=new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide});
  const release=()=>{panel.removeEventListener('dispose',release);map.dispose()};
  panel.addEventListener('dispose',release);
  const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const b=new Batch(),width=k.gaugeWidth,h=width*faceH/atlasWidth;
  b.panel(0,0,0,width,h,0xffffff,0,1,faceH/atlasHeight,0,1-faceH/atlasHeight);
  const d={root:new T.Group(),last:[],vertices:[],speed:0,turns:1};
  const scale=width/atlasWidth;
  for(let j=0;j<4;j++){
    d.vertices.push(b.tex.length);
    const gear=j===3;
    b.panel(gear?50.5*scale:(j-1)*53.8*scale,gear?-49.5*scale:42*scale,.00086,
      (gear?42:53)*scale,(gear?79:133)*scale,0xffffff,0,46/atlasWidth,119/atlasHeight,0,23/atlasHeight);
  }
  d.screen=b.mesh(panel,false,false);
  d.root.add(d.screen);
  d.root.position.set(k.seatX,k.gaugeY,k.gaugeZ);
  d.root.rotation.x=-.363;
  for(const q of faces){
    const color=q.speed?(model===2?0xf9d9a1:k.city?0x9ffff6:0xff5634):(rs?0xe5fe44:van?0xffbe47:0xf7fbf9);
    const mesh=needle(q.r*scale,color,lit);
    mesh.position.set((q.x-512)*scale,(faceH*.5-q.y)*scale,.0028);
    d.root.add(mesh);
    if(q.speed){d.speedNeedle=mesh;d.limit=q.max}
    else{d.revNeedle=mesh;d.redline=q.max}
  }
  const aux=new Batch();
  aux.panel(0,0,0,k.infoW,k.infoW*.445,0xffffff,0,329/atlasWidth,149/atlasHeight,688/atlasWidth,6/atlasHeight);
  d.info=aux.mesh(panel,false,false);
  d.info.position.set(k.infoX,k.infoY,k.infoZ);
  d.info.rotation.order='YXZ';d.info.rotation.set(-.238,-k.infoAngle,0);
  return d;
}

export function updateInstruments(d,car,dt,snap){
  const speed=Math.abs(car.speed),kmh=Math.round(3.6*speed),text=String(kmh).padStart(3,'0');
  if(d.speed!==kmh||!d.last.length){
    for(let i=0;i<3;i++)putDigit(d,i,text[i]);
    d.speed=kmh;
  }
  putDigit(d,3,car.speed<-.13?'R':speed>.13?'D':car.braking?'P':'N');
  const step=speed/car.spec.top*(d.redline===6?5:6),gear=Math.max(0,Math.min(5,Math.floor(step)));
  const target=car.speed<-.12?.14+speed*.046:gear===0?.115+step*.704:.364+.458*(step-gear);
  const rpm=clamp(target,.11,.953);
  d.turns=snap?rpm:damp(d.turns,rpm,11,dt);
  d.revNeedle.rotation.z=A-Math.PI*.5-SWEEP*d.turns;
  d.speedNeedle.rotation.z=A-Math.PI*.5-SWEEP*clamp(speed*3.6/d.limit,0,1);
}

