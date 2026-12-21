import * as T from 'three';
import {Batch,tint} from '../../render/geometry.js';
import {rng,TAU} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {roomFloorMaterial} from '../../render/roomShadows.js';
import {words} from '../../render/lettering.js';
import {painting} from './hotelArt.js';
import {chrome,frame,ivory,pendant} from '../interiorObjects.js';
import {X,Z,N,F,A,white,ink,stone,brass,css} from './hotelLayout.js';
import {chandelier,frontDesk} from './hotelFittings.js';

const PI=Math.PI,Q=PI/2;

// One atlas for the entire walkable floor. The inlaid borders, rugs, contact
// shadows and light falling through the bedroom windows are baked on entry.
function floorMap(h){
  const q=h.style,r=rng(q.seed),c=document.createElement('canvas');
  c.width=1300;c.height=1264;
  const g=c.getContext('2d',{alpha:false});
  g.scale(c.width/h.width,c.height/h.depth);
  g.translate(X,Z);
  const fill=(x,z,w,d,color)=>{g.fillStyle=color;g.fillRect(x,z,w,d)};
  const rule=(x,z,w,d,size,color)=>{g.lineWidth=size;g.strokeStyle=color;g.strokeRect(x,z,w,d)};
  const tiles=(x,z,w,d,t,col,diamonds=false)=>{
    g.save();g.beginPath();g.rect(x,z,w,d);g.clip();
    fill(x,z,w,d,css(tint(col,.728)));
    for(let i=0;i<w+t;i+=t)for(let j=0;j<d+t;j+=t){
      fill(x+i,z+j,t-.011,t-.011,css(tint(col,.954+.093*r())));
      if(diamonds){
        g.save();g.translate(x+i,z+j);g.rotate(PI/4);
        const m=t*.133;
        fill(-m,-m,m*2,m*2,css(q.trim));fill(-.021,-.021,.042,.042,css(q.accent));g.restore();
      }
    }
    g.restore();
  };
  const floral=(x,z,R,col,accent)=>{
    g.save();g.translate(x,z);
    g.strokeStyle=css(accent);g.fillStyle=css(tint(col,.767));
    g.lineWidth=.024;
    for(let j=0;j<8;j++){
      g.beginPath();g.ellipse(.515*R,0,R*.414,R*.151,0,0,TAU);g.fill();g.stroke();
      g.rotate(PI/4);
    }
    g.fillStyle=css(accent);g.beginPath();g.arc(0,0,R*.18,0,TAU);g.fill();
    g.restore();
  };
  const carpet=(x,z,w,d,col)=>{
    const l=x-w*.5,t=z-d*.5;
    fill(l,t,w,d,css(tint(col,.694)));
    const cream=css(q.accent);
    for(const n of [.067,.134,.244])rule(l+n,t+n,w-2*n,d-2*n,n===.134?.038:.017,cream);
    fill(l+.269,t+.269,w-.538,d-.538,css(tint(col,.912)));
    const repeats=Math.floor(w/Math.min(1.336,d*.716));
    if(q.heritage){
      for(let i=0;i<repeats;i++)floral(l+(i+.5)*w/repeats,z,Math.min(w/repeats,d-.47)*.482,col,q.accent);
    }else{
      for(let i=0;i<w-.46;i+=.413){
        const xx=l+.27+i;
        fill(xx,t+.292,.074,d*.149,cream);fill(xx,t+d-.292-d*.149,.074,d*.149,cream);
      }
    }
    for(let i=0;i<d;i+=.045)fill(l,t+i,w,.014,'#ffeabd16');
  };
  tiles(-X,N,h.width,h.depth,q.heritage?.674:.956,q.palace?0xffe6bd:q.heritage?0xe5ccab:0xd9d3c7,q.heritage);
  for(const n of [.218,.314,.427])rule(n-X,A+n,2*(X-n),Z-A-2*n,n===.314?.067:.022,css(n===.314?q.base:q.wood));
  for(const room of h.rooms){
    const l=room.left,w=room.w;
    const c=q.heritage?0xb9764e:q.compact?0xbf945f:0xc49163;
    fill(l,N,w,F-N,css(tint(c,.73)));
    for(let x=l;x<room.right;x+=.194){
      const size=Math.min(.184,room.right-x);
      for(let z=N;z<F;){
        const depth=Math.min(F-z,(z===N?.18:1.13)+r()*1.156);
        fill(x,z,size,depth-.008,css(tint(c,.942+.117*r())));
        for(let i=0;i<5;i++)fill(x+r()*(size-.01),z+depth*.03,.005,depth*.885,'#39120611');
        z+=depth;
      }
    }
    if(room.suite)carpet(room.x,N+2.01,3.682,3.149,room.color);
    else carpet(room.u(2.169),room.z,2.656,3.643,room.color);
    tiles(Math.min(room.u(0),room.u(2.631)),-4.267,2.631,4.267+F,.403,0xdedacc,true);
    const x=room.door.x;
    fill(x-.751,F-.099,1.502,.2,css(q.metal));
    fill(x-.747,F-.075,1.494,.153,css(q.wood));
  }
  for(const sign of [-1,1])carpet(sign*6.452,6.042,4.02,4.366,q.base);
  carpet(0,-.17,17.549,1.662,q.base);
  for(let i=0;i<6144;i++)fill((r()*2-1)*X,(r()*2-1)*Z,.018,.011,'rgba(91,52,21,.14)');
  const pool=(x,z,m,col)=>{
    const grd=g.createRadialGradient(x,z,0,x,z,m);
    grd.addColorStop(0,col);grd.addColorStop(1,'#ffecb100');
    fill(x-m,z-m,2*m,2*m,grd);
  };
  for(const [x,z] of h.lights)pool(x,z,2.133,'#ffdf922e');
  if(h.daylight>.15){
    const sky=g.createLinearGradient(0,N,0,N+5.687);
    sky.addColorStop(0,'rgba(255,244,211,'+.624*h.daylight+')');
    sky.addColorStop(1,'#fff0c800');g.fillStyle=sky;
    for(const room of h.rooms){
      g.save();
      g.beginPath();g.rect(room.left,N,room.w,F-N);g.clip();
      const l=room.windowX-room.windowW*.5,d=room.windowW*.25;
      for(let j=0;j<4;j++){
        const x=l+d*j;
        g.beginPath();g.moveTo(x,N);g.lineTo(x+d-.067,N);
        g.lineTo(x+d+1.452,N+5.133);g.lineTo(x+1.519,N+5.133);g.closePath();g.fill();
      }
      g.restore();
    }
  }
  for(let i=0;i<13;i++){
    const n=.046*i;
    rule(-X,N,2*X,2*Z,.199+n,'#361c0b09');
    for(const p of h.parts){
      const wall=p.kind==='wall',a=wall?.31*n:.49*n;
      const w=p.x1-p.x0+a,d=p.z1-p.z0+a;
      g.beginPath();g.roundRect(p.x-w*.5,p.z-d*.5,w,d,.076+a*.69);
      g.fillStyle=wall?'#251f1b08':'#25180d0b';g.fill();
    }
  }
  fill(-1.48,Z-1.42,2.96,1.393,css(q.base));
  rule(-1.378,Z-1.332,2.756,1.186,.021,css(q.accent));
  g.save();g.translate(0,Z-.704);g.rotate(PI);g.scale(.011,.011);g.textAlign='center';g.textBaseline='middle';
  g.font='bold 21px Georgia';g.fillStyle=css(ivory);g.fillText('BEM-VINDO',0,0,209);g.restore();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function floor(h){
  const map=typeof document==='undefined'?null:floorMap(h);
  const mat=roomFloorMaterial(new T.MeshLambertMaterial({map}),h.materials?.uniforms);
  const m=new T.Mesh(new T.PlaneGeometry(h.width,h.depth),mat);
  m.rotation.x=-Q;m.userData.ownMat=true;
  m.name='Parquet · pedra · tapetes';
  return m;
}

function finishWall(b,w,H,q,heritage=false,decor=true){
  if(w<.07)return;
  const granite=q.bracara&&decor&&w>2;
  b.panel(0,H*.5,.002,w,H,granite?0xc2aa92:q.wall,granite?S.ashlar:S.stucco,w/1.89,H/1.89);
  b.box(0,.077,.022,w,.151,.044,q.trim);
  b.box(0,.157,.022,w,.019,.042,q.metal);
  b.box(0,H-.082,.041,w,.161,.082,heritage?0xe1caaa:q.wood);
  b.box(0,H-.166,.058,w,.034,.116,heritage?0xb5a290:q.trim);
  if(!decor)return;
  if(heritage){
    b.panel(0,.597,.019,w,.849,white,S.blue,w/1.357,.657);
    b.box(0,1.052,.049,w,.067,.098,0xc0ad95);
    b.box(0,.995,.038,w,.018,.062,brass);
  }else{
    b.panel(0,.467,.009,w,.589,tint(q.wall,.831));
    b.box(0,.753,.021,w,.027,.042,q.wood);
  }
}

function threshold(b,x,z,h,w,color,brass){
  for(const s of [-1,1]){
    b.box(x+s*(w*.5+.038),h*.5,z,.086,h,.277,color);
    if(brass)b.box(x+s*(w*.5+.006),h*.5,z,.018,h,.286,brass);
  }
  b.box(x,h+.056,z,w+.169,.112,.277,color);
  if(brass)b.box(x,h+.01,z,w+.082,.024,.289,brass);
}

function portal(b,x,H,q){
  const w=3.392,r=w*.5,h=2.51;
  if(!q.heritage){
    if(q.melia||q.inside){
      for(const sign of [-1,1])for(let i=0;i<3;i++){
        const u=x+sign*(w*.5+.106+.093*i);
        b.box(u,H*.5,A+.153,.054,H,.091,i===1?q.metal:q.trim);
      }
    }
    b.box(x,(H+h+.16)*.5,A,w,H-h-.16,.224,q.wall);
    threshold(b,x,A,h+.16,w,q.wood,q.compact?chrome:brass);
    b.box(x,h+.127,A,w-.132,.034,.117,ivory,S.lamp);
    return;
  }
  const cap=H-h-.544,steps=22;
  const P=[[-r,H-h],[r,H-h]];
  for(let i=0;i<=steps;i++){
    const a=PI*i/steps;
    P.push([Math.cos(a)*r,cap*Math.sin(a)]);
  }
  b.in(x,h,A,0,()=>{
    b.poly(P,0,.224,q.wall);
    b.arc(0,0,0,r-.029,.195,.345,stone,steps,cap-.029);
    b.arc(0,0,0,r+.158,.043,.384,0x927c69,steps,cap+.158);
    b.arc(0,0,0,r+.013,.026,.354,0xe3d3b6,steps,cap+.013);
    b.poly([[-.089,cap-.046],[.089,cap-.046],[.146,cap+.274],[-.146,cap+.274]],0,.402,0xcbb99d);
    for(const s of [-1,1]){
      const u=s*(r+.069);
      b.box(u,-h*.5,0,.204,h,.321,stone,S.granite);
      for(const y of [-.106,-.027,-h+.065,-h+.234]){
        b.box(u,y,0,.332,.076,.404,y===-.027?0xb1a190:0xd9cbb1);
      }
    }
  });
}

function doorway(b,h,r,mat){
  const {door:d}=r,{x,z,width:w}=d,Y=2.574,H=h.height,q=h.style;
  b.box(x,(Y+H)*.5,z,w,H-Y,.214,q.wall);
  threshold(b,x,z,Y,w,q.trim,q.metal);
  b.box(x,Y+.183,z,w+.206,.064,.305,q.wood);
  b.box(x,.01,z,w,.019,.221,q.metal);
  const u=x+d.sign*(.5*w+.443);
  b.box(u,1.553,z+.152,.494,.526,.063,q.base);
  frame(b,u,1.553,z+.191,.427,.466,q.metal,.013,.018);
  words(b,u,1.61,z+.203,.354,.226,'0'+r.number,q.accent,q.font);
  words(b,u,1.412,z+.204,.379,.039,r.name,ivory,1);
  b.box(u,1.863,z+.147,.303,.045,.112,q.metal);
  b.box(u,1.847,z+.173,.264,.039,.096,0xffd69a,S.lamp);
  for(const sign of [-1,1]){
    b.box(x+sign*(w*.5+.082),Y*.5,z,.04,Y,.247,q.metal);
  }
  const panel=new Batch();
  panel.box(0,Y*.5,0,w+.022,Y,.058,q.wood);
  for(const side of [-1,1])panel.in(0,0,0,side>0?0:PI,()=>{
    const oak=tint(q.wood,q.heritage?.871:1.04);
    panel.panel(0,Y*.5,.031,w-.018,Y-.051,oak);
    const latch=-d.sign*side;
    if(q.heritage){
      for(const v of [.53,1.779]){
        const ht=v<1?.631:1.424;
        panel.panel(0,v,.034,w-.264,ht,tint(oak,.864));
        frame(panel,0,v,.044,w-.275,ht,tint(q.wood,1.115),.043,.028);
        panel.panel(0,v,.047,w-.362,ht-.091,tint(q.wood,.938));
        frame(panel,0,v,.055,w-.417,ht-.152,brass,.012,.008);
      }
    }else{
      for(let j=0;j<7;j++){
        const X=(j-3)*w/7;
        panel.box(X,Y*.5,.036,w/7-.009,Y-.06,.011,tint(oak,1-.041*Math.cos(j*2.15)));
      }
      panel.box(latch*(w*.5-.282),Y*.5,.044,.024,Y-.031,.009,q.metal);
    }
    const a=latch*.556;
    panel.box(a,1.112,.064,.129,.288,.034,ink);
    panel.box(a,1.191,.083,.086,.013,.005,0x5ebd96,S.lamp);
    panel.box(a,1.036,.084,.043,.043,.037,chrome);
    panel.box(a-latch*.053,1.034,.095,.154,.026,.013,q.metal);
    panel.box(0,1.704,.063,.563,.39,.029,r.color);
    frame(panel,0,1.704,.081,.523,.344,q.metal,.012,.012);
    words(panel,0,1.706,.09,.401,.193,'0'+r.number,ivory,q.font);
    if(side>0)panel.box(0,1.384,.063,.035,.035,.016,brass);
  });
  const door=d.mesh=panel.mesh(mat,false,false);
  door.name=r.name+' · porta';
  door.position.set(x,0,z);
  h.root.add(door);
}

function curtains(b,x,w,y,q,color){
  for(const s of [-1,1]){
    const fold=t=>{
      const a=s*(w*.5+.158-.723*t),v=Math.sin(t*7*PI)*.071;
      const d=.251+.061*t+v;
      return [[x+a,.043,d],[x+a*1.028,y*.456,d-.034],[x+a*.956,y,d+.017]];
    };
    let p=fold(0);
    for(let i=1;i<=21;i++){
      const a=fold(i/21);
      const c=tint(color,.936+.121*Math.cos((i-.5)*PI/3));
      for(let k=0;k<2;k++)b.face(p[k],a[k],a[k+1],p[k+1],c);
      p=a;
    }
    b.box(x+s*(w*.5-.128),.067,.284,.706,.039,.094,tint(color,.789));
  }
  b.box(x,y+.017,.342,w+.629,.12,.17,q.wood);
  b.box(x,y-.025,.424,w+.59,.026,.017,q.metal);
}

function windowBay(b,x,w,H,q,{door=false,sill=.316,color=null,balcony=false}={}){
  const high=Math.min(H-.397,door?2.708:2.883),h=high-sill,y=sill+h*.5;
  if(sill)b.box(x,sill*.5,0,w,sill,.193,q.wall);
  b.box(x,(high+H)*.5,0,w,H-high,.193,q.wall);
  const trim=q.heritage?0xf9eacb:q.compact?chrome:0x384347;
  frame(b,x,y,.048,w,h,trim,.087,.19);
  frame(b,x,y,.129,w+.101,h+.119,q.trim,.038,.057);
  if(sill)b.box(x,sill,.031,w+.25,.091,.19,q.heritage?stone:q.wood);
  b.pane(x,y,.021,w,h);
  const n=door?2:q.heritage?4:3;
  for(let i=1;i<n;i++)b.box(x+w*(i/n-.5),y,.065,.037,h,.107,trim);
  if(q.heritage&&!door){
    b.box(x,y+.21,.066,w,.033,.104,trim);
    b.box(x,high-.48,.074,w,.03,.096,trim);
  }else b.box(x,high-.431,.073,w,.034,.079,trim);
  if(color)curtains(b,x,w,high+.075,q,color);
  if(door){
    for(const s of [-1,1])b.box(x+s*.128,1.18,.149,.042,.796,.073,q.metal);
    b.box(x,high+.201,.105,1.401,.314,.087,0x295a4c);
    words(b,x,high+.21,.153,1.201,.147,'SAÍDA',ivory,1,6.3);
    b.box(x,1.302,.069,w,.167,.021,q.base);
    for(const s of [-1,1])words(b,x+s*w*.261,1.311,.088,w*.337,.067,'BRAGA',q.accent,1,6);
  }else if(balcony){
    b.box(x,-.067,-.624,w+.617,.173,1.288,0xcbb6a2);
    b.box(x,1.028,-1.194,w+.452,.044,.052,ink);
    b.box(x,.186,-1.194,w+.429,.033,.042,ink);
    const n=Math.ceil((w+.418)/.184);
    for(let j=0;j<=n;j++){
      const X=x+(w+.418)*(j/n-.5);
      b.box(X,.528,-1.194,.024,1.047,.024,ink);
      if(j%2===0&&q.heritage)b.box(X,.61,-1.194,.04,.113,.039,0xb2764c);
    }
    for(const s of [-1,1]){
      const u=x+s*(w*.5+.209);
      b.box(u,1.028,-.603,.043,.049,1.23,ink);
      for(let j=0;j<6;j++)b.box(u,.521,-j*.2,.024,1.013,.024,ink);
      const p=x+s*w*.316;
      b.box(p,.851,-1.211,w*.29,.22,.209,0xaa5435);
      for(let i=0;i<7;i++){
        const v=p+(i-3)*w*.034;
        b.ell(v,1.012+.051*Math.sin(i*3.93),-1.228,.113,.109,.123,i%3?0x47632e:0x78914b,6,3);
        b.ell(v,1.118+.064*Math.sin(i*3.93),-1.197,.061,.071,.061,i%2?0xd33f53:0xf39ca1,6,3);
      }
    }
  }
}

function windowWall(b,left,right,x,w,H,q,opts){
  for(const [a,d] of [[left,x-w*.5],[x+w*.5,right]]){
    const l=d-a;
    if(l<.036)continue;
    b.box((a+d)*.5,H*.5,0,l,H,.192,q.wall);
    b.in((a+d)*.5,0,.096,0,()=>finishWall(b,l,H,q,q.heritage,false));
  }
  windowBay(b,x,w,H,q,opts);
}

function ceiling(b,q,H){
  b.box(0,H+.057,0,2*X,.115,2*Z,q.heritage?0xffebce:0xf8f2e7);
  const span=2*X/3;
  if(q.palace){
    const r=span*.5,y=H-.872;
    for(const k of [-1,0,1]){
      const x=k*span;
      for(let j=0;j<24;j++){
        const p=(n,z)=>[x+r*Math.cos(n*PI/24),y+.865*Math.sin(n*PI/24),z];
        b.face(p(j,A),p(j+1,A),p(j+1,Z),p(j,Z),0xffe7c1);
      }
      for(const z of [A+.183,3.98,7.095,Z-.169])b.arc(x,y,z,r-.056,.075,.169,0xc2b098,24,.823);
    }
    for(const sign of [-1,1])for(const x of [3.3*sign,9.79*sign]){
      b.box(x,y,(A+Z)*.5,.182,.193,Z-A,stone);
      b.box(x,y-.116,(A+Z)*.5,.249,.042,Z-A,0xb39c82);
      for(const z of [A+.239,Z-.415]){
        b.box(x,y*.5,z,.274,y,.32,0xc0b29e,S.granite);
        b.box(x,y-.23,z,.398,.197,.409,stone);
        b.box(x,.151,z,.38,.294,.388,0xa59687);
      }
    }
  }else{
    for(const side of [-1,0,1]){
      const x=side*6.341,w=5.838,d=7.753;
      b.box(x,H-.021,5.317,w,.037,d,q.heritage?0xe7d2b1:0xe5ddd0);
      for(const s of [-1,1]){
        b.box(x+s*w*.5,H-.086,5.317,.147,.152,d+.127,q.wood);
        b.box(x,H-.086,5.317+s*d*.5,w,.152,.147,q.wood);
        b.box(x+s*(w*.5-.114),H-.061,5.317,.086,.056,d-.159,0xffdfb1,S.lamp);
        b.box(x,H-.061,5.317+s*(d*.5-.116),w-.224,.056,.084,0xffdfb1,S.lamp);
      }
    }
  }
  for(const x of [-7.889,-4.267,-.013,3.979,7.707])pendant(b,x,-.219,H,2.54,q);
  for(const sign of [-1,1])pendant(b,6.423*sign,6.13,H,2.485,q);
}

export function reception(h,b,material){
  const q=h.style,H=h.height;
  // Structural walls are kept separate from the bedroom fittings. They
  // remain visible even when the closed rooms need no draw calls.
  for(const p of h.parts)if(p.kind==='wall'){
    b.box(p.x,H*.5,p.z,p.w,H,p.d,q.wall);
    const horizontal=p.w>p.d;
    for(const s of [-1,1]){
      const a=horizontal?(s<0?PI:0):-s*Q;
      const x=horizontal?p.x:p.x+p.w*.5*s,z=horizontal?p.z+p.d*.5*s:p.z;
      const corridor=horizontal&&(p.z===A&&s<0||p.z===F&&s>0);
      b.in(x,0,z,a,()=>finishWall(b,horizontal?p.w:p.d,H,q,q.heritage&&corridor,corridor));
    }
  }
  for(const s of [-1,1]){
    b.in(X*s,0,0,s*Q,()=>finishWall(b,h.depth,H,q,q.heritage));
    portal(b,s*5.936,H,q);
    painting(b,s*8.784,1.967,A+.147,1.738,1.206,q,s>0?4:1);
    b.in(s*9.841,0,-.196,s*Q,()=>painting(b,0,2.116,0,1.626,.965,q,s>0?1:3));
  }
  b.in(0,0,Z,PI,()=>{
    windowWall(b,-2.11,2.11,0,2.638,H,q,{door:true,sill:0});
    for(const sign of [-1,1])windowWall(b,sign<0?-X:2.11,sign<0?-2.11:X,
      sign*6.112,4.858,H,q,{sill:.416,color:q.heritage?q.base:0xb89c7e});
  });
  b.in(0,0,A-.122,PI,()=>{
    for(const s of [-1,1])painting(b,s*2.722,1.937,.077,2.26,1.158,q,s>0?4:0);
    b.box(0,1.941,.071,2.391,.893,.069,q.base);
    frame(b,0,1.941,.111,2.281,.791,q.metal,.023,.021);
    words(b,0,2.068,.134,2.097,.154,'← RECEÇÃO →',ivory,1);
    words(b,0,1.77,.134,1.434,.128,'SAÍDA',q.accent,1,4.24);
  });
  for(const r of h.rooms){
    doorway(b,h,r,material);
    b.in(0,0,N,0,()=>windowWall(b,r.left,r.right,r.windowX,r.windowW,H,q,
      {balcony:true,sill:q.heritage?.428:.206,color:r.color}));
    const sign=r.door.sign;
    const x=r.door.x+sign*(r.suite?3.671:2.891);
    painting(b,x,1.892,F+.153,r.suite?2.566:1.591,1.091,q,r.number===1?2:r.number===2?3:1);
  }
  ceiling(b,q,H);
  frontDesk(b,h);
  chandelier(b,q,H);
}
