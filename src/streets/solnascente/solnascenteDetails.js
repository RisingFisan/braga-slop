import {S} from '../../render/surfaces.js';
import {tint} from '../../render/geometry.js';
import {both,circle} from '../../scenery/architecture.js';
import {clamp} from '../../core/math.js';

export const ivory=0xf5efe4,slate=0x42484a,metal=0xa7a6a0,zinc=0xd7d8d2,
  stone=0xc4b49f,sand=0xdfd3bf,earth=0x765040,brick=0xb36a48,white=0xf8f8f2;
const shades=[0xf1eddf,0xe9e5d7,0xb5c3c4,0xc2bdb2,0xd1d2c8];
const covers=[.913,.276,.101,.039,.037,.087,.38,.07,.622,.975,.066];

export function windowUnit(b,x,y,z,width,H,seed,q,frame=ivory){
  const k=seed%covers.length;
  const close=covers[k],glass=k%4?S.window:S.darkWindow;
  if(q>1){
    b.panel(x,y,z+.035,width,H,close>.86?0xd4cdc1:ivory,close>.86?S.blind:glass);return;
  }
  b.panel(x+.043,y-.051,z+.015,width+.224,H+.189,0x94897c);
  b.panel(x,y,z+.031,width+.117,H+.122,frame);
  const W=width-.048,Y=H-.069;
  b.panel(x,y,z+.05,W,Y,close>.858?0x38505f:shades[k%5],glass);
  if(width>1.131){
    b.panel(x,y,z+.063,.047,H,frame);
    if(q===0&&width>2.212)for(const a of both)b.panel(x+width*.291*a,y,z+.068,.04,H,frame);
  }
  if(close>.093){
    const value=close*Y;
    b.panel(x,y+(Y-value)*.5,z+.074,W-.016,value,tint(frame,1.047),S.blind,
      width*.402,value*.506);
    b.panel(x,y+Y*.5-value,z+.085,width,.045,tint(frame,.856));
  }
  if(q>0)return;
  b.box(x,y-H*.5-.056,z+.082,width+.226,.091,.22,tint(stone,1.068),S.granite);
  b.box(x,y+H*.5+.047,z+.063,width+.225,.118,.128,frame);
}
export function porthole(b,x,y,z,r,q){
  circle(b,x,y,z,r,ivory,q?8:14);
  circle(b,x,y,z+.019,r*.757,0x506973,q?8:14);
  if(!q)b.panel(x,y,z+.026,r*1.715,.041,ivory);
}

export function rail(b,x,y,z,W,d,q,glass=false,color=metal){
  if(q>1)return;
  if(glass)b.panel(x,y+.471,z,W,.788,0xb5bec0,S.glass);
  if(!glass||q===0)for(let k=1;k<=(glass?1:q?1:3);k++)b.panel(x,y+.168*k+.084,z+.009,W,.024,color);
  if(q>0){
    b.panel(x,y+.879,z+.009,W,.062,color);return;
  }
  const n=Math.max(2,Math.round(W/1.741));
  for(let k=0;k<=n;k++){
    const u=x-W*.5+W*k/n;
    b.box(u,y+.45,z,.036,.919,.037,color);
  }
  b.box(x,y+.91,z,W+.044,.049,.048,color);
  if(d>.054)for(const side of both){
    const u=x+side*(W*.5-.012);
    b.box(u,y+.904,z-d*.5,.047,.046,d,color);
    if(glass)b.box(u,y+.462,z-d*.5,.023,.738,d,0xb4bdbe,S.glass);
    else for(let j=1;j<=3;j++)b.box(u,y+.168*j+.084,z-d*.5,.017,.024,d,color);
  }
}

export function entryDoor(b,x,y,z,width,H,q,shade=0x6a4839){
  b.panel(x,y+H*.5,z,width+.165,H+.119,slate);
  b.panel(x,y+H*.5,z+.025,width,H,shade);
  if(q>1)return;
  b.panel(x+width*.284,y+.541*H,z+.044,width*.179,H*.765,0xb1c3c5,S.glass);
  b.panel(x-width*.126,y+.523*H,z+.038,width*.578,H*.873,tint(shade,1.142));
  if(!q){
    for(let i=1;i<=5;i++)b.panel(x-width*.126,y+H*(.109+i*.133),z+.056,width*.562,.02,shade);
    b.box(x+width*.096,y+1.052,z+.078,.031,.573,.052,zinc);
    b.box(x,y-.04,z+.157,width+.158,.11,.364,stone,S.granite);
  }
}

export function garage(b,x,y,z,W,H,q,body=0xdbd6c9){
  b.panel(x,y+H*.5,z+.012,W+.168,H+.138,0x524e4b);
  b.panel(x,y+H*.5,z+.034,W,H,body,S.blind,1.254,.872);
  if(q>0)return;
  b.box(x,y+H+.116,z+.074,W+.249,.167,.246,sand,S.limestone);
  for(let i=1;i<=4;i++)b.panel(x,y+i*H/5,z+.062,W,.023,tint(body,.698));
  b.box(x,y+.678,z+.077,.163,.053,.057,slate);
}
export function sconce(b,x,y,z,q){
  if(q>0)return;
  b.box(x,y,z,.139,.264,.122,0x4a4741);
  b.panel(x,y,z+.066,.108,.139,0xffdea6,S.lamp);
}

export function plant(b,x,y,z,size,seed,potted=false){
  if(potted){
    b.cyl(x,y+.196,z,.287,.201,.404,0xa75638,7);
    b.cyl(x,y+.395,z,.31,.312,.067,0xc06c48,7);
    y+=.396;
  }
  for(let i=0;i<11;i++){
    const a=seed*.229+i*2.39996,u=Math.cos(a),v=Math.sin(a);
    const R=size*(.81+.189*Math.sin(seed+i*7.143)),t=R*.137;
    const h=size*(.61+.247*Math.cos(8*a));
    const P=[x+u*R*.497,y+h,z+v*R*.497],A=[x,y+.063,z];
    const B=[P[0]-v*t,P[1]-.07,P[2]+u*t],D=[P[0]+v*t,P[1]-.07,P[2]-u*t];
    const shade=i%3===0?0x386639:i%3===1?0x275335:0x507441;
    b.tri(A,B,P,shade);b.tri(A,P,D,tint(shade,1.034));
    const E=[x+u*R,y+h*.573,z+v*R];
    b.tri(B,E,P,tint(shade,1.178));b.tri(P,E,D,tint(shade,1.241));
  }
}

export function flowers(b,x,y,z,len,q){
  if(q>0)return;
  b.box(x,y,z,len,.173,.213,0xa35643);
  const n=Math.ceil(len/.172);
  for(let i=0;i<n;i++){
    const u=x+len*((i+.5)/n-.5),h=y+.117+.047*Math.sin(i*12.01);
    b.ell(u,h,z,.137,.093,.132,i%2?0x587238:0x3c5d32,5,3);
    if(i%3!==0)b.ell(u,h+.071,z+.07,.056,.052,.044,i%2?0xc42841:0xf58967,5,3);
  }
}

function dish(b,x,y,z){
  const d=0xd5d4cb;
  b.beam([x,y,z],[x,y+.704,z],.05,.05,metal);
  b.ell(x,y+.785,z,.454,.434,.112,d,10,5);
  b.beam([x,y+.453,z],[x,y+.537,z+.463],.026,.03,slate);
  b.box(x,y+.551,z+.46,.11,.091,.134,metal);
}
function antenna(b,x,y,z){
  b.beam([x,y,z],[x,y+1.844,z],.03,.024,metal);
  b.beam([x-.44,y+1.701,z],[x+.57,y+1.701,z],.027,.023,slate);
  for(let j=0;j<5;j++)b.box(x-.332+j*.17,y+1.717,z,.017,.016,.594-j*.068,slate);
}
const pv={1354968100:[0],1354968105:[2],1354968114:[2],
  1354968116:[0,1],1354968112:[4],1354968101:[1],1354968111:[1],1354968104:[0]};

function brickPanelRoof(b,W,D,H,q){
  const col=0xc66945,soffit=0xe8e1cf,rise=1.92;
  const overF=q>1?.14:.68,overS=q>1?.10:.54;
  const x0=-W*.5-overS,x1=W*.5+overS,w=x1-x0;
  const zF=overF,zB=-D-overS,d=zF-zB;
  const rF=zF-w*.5,rB=zB+w*.5;
  const FL=[x0,H,zF],FR=[x1,H,zF],BR=[x1,H,zB],BL=[x0,H,zB];
  const RF=[0,H+rise,rF],RB=[0,H+rise,rB];
  // 4-sided equal-slope hipped tile roof with front-to-back ridge
  b.tri(FL,FR,RF,col,S.roof,[0,0,w*.5,0,w*.25,w*.25]);
  b.tri(BR,BL,RB,col,S.roof,[0,0,w*.5,0,w*.25,w*.25]);
  b.face(FR,BR,RB,RF,col,S.roof,[0,0,d*.5,0,(d-w*.5)*.5,w*.25,w*.25,w*.25]);
  b.face(BL,FL,RF,RB,col,S.roof,[0,0,d*.5,0,(d-w*.5)*.5,w*.25,w*.25,w*.25]);
  // Crisp cream overhanging eaves soffit & perimeter gutters
  b.box(0,H-.058,(zF+zB)*.5,w,.115,d,soffit);
  if(q<2){
    for(const z of [zF,zB])b.box(0,H-.11,z+(z>0?.06:-.06),w+.08,.07,.09,0xd5d2c8);
    for(const x of [x0,x1])b.box(x+(x>0?.06:-.06),H-.11,(zF+zB)*.5,.09,.07,d+.08,0xd5d2c8);
    const ridge=tint(col,.86);
    b.beam(RF,RB,.14,.15,ridge);
    for(const [A,B] of [[FL,RF],[FR,RF],[BL,RB],[BR,RB]])b.beam(A,B,.11,.12,ridge);
    // Chimney on the NE/rear ridge side
    const cx=-.85,cz=rB-.35,cy=H+rise;
    b.box(cx,cy-.05,cz,.52,1.25,.58,0xede4d0,S.stucco);
    b.box(cx,cy+.48,cz,.64,.10,.70,slate);
    b.box(cx,cy+.62,cz,.74,.13,.80,col);
  }
  // SW (+x) slope photovoltaic array (2x3 panels)
  const ySW=x=>H+rise*(x1-x)/x1+.12;
  const swA=[3.65,ySW(3.65),-5.45],swB=[3.65,ySW(3.65),-9.15],swC=[.85,ySW(.85),-9.15],swD=[.85,ySW(.85),-5.45];
  b.face(swA,swB,swC,swD,white,S.solar,[0,0,3,0,3,2,0,2]);
  if(!q){
    b.beam(swA,swD,.045,.045,metal);b.beam(swB,swC,.045,.045,metal);
    // Solar thermal collector + cylindrical white tank near front SW ridge
    const tA=[2.05,ySW(2.05),-4.30],tB=[2.05,ySW(2.05),-5.10],tC=[.68,ySW(.68),-5.10],tD=[.68,ySW(.68),-4.30];
    b.face(tA,tB,tC,tD,0x33475c,S.solar,[0,0,1,0,1,1,0,1]);
    b.beam([.52,ySW(.52)+.22,-4.38],[.52,ySW(.52)+.22,-5.02],.36,.36,white);
  }
  // SE (-z) rear slope photovoltaic array (2x4 panels)
  const ySE=z=>H+rise*(z-zB)/(rB-zB)+.12;
  const seA=[1.75,ySE(-13.7),-13.7],seB=[-1.75,ySE(-13.7),-13.7],seC=[-1.75,ySE(-11.4),-11.4],seD=[1.75,ySE(-11.4),-11.4];
  b.face(seA,seB,seC,seD,white,S.solar,[0,0,4,0,4,2,0,2]);
  if(!q){b.beam(seA,seD,.045,.045,metal);b.beam(seB,seC,.045,.045,metal);}
}

// The ridge follows each private dwelling. End houses keep the masonry in
// the gable, and a stepped party wall closes every change in roof height.
export function roofUnit(b,h,i,q,paint,seed){
  const {lot:W,D,H,style,count}=h.sun;
  if(style==='brickpanel'){brickPanelRoof(b,W,D,H,q);return;}
  const flat=!h.roof,shed=style==='shed';
  const ends=style==='cream'||style==='villa'||style==='white'||style==='shell'||style==='corredoura'||style==='brickpanel';
  const col=style==='brick'?tint(0xba6346,.8+i*.026):tint(0xca6e4a,.872+.029*(seed%6));
  const over=q>1?.086:.292;
  const back=-D-over,front=style==='brick'?1.457:style==='brickpanel'?.694:over;
  const d=front-back,w=W+.041;
  const rise=flat?0:clamp(D*.12,.481,1.866);
  const x0=-w*.5,x1=w*.5,mid=-D*.5;
  if(flat||shed){
    const m=style==='aqua'?0x9ec9cb:shed?0x865848:0xaba79e;
    b.box(0,H-.103,mid,w,.206,d,m,flat?S.stone:S.roof);
    if(q<2&&!shed){
      for(const sign of both){
        b.box(0,H+.071,mid+sign*D*.5,W+.131,.26,.236,paint,S.stone);
        b.box(sign*(W*.5-.066),H+.136,mid,.137,.299,D+.047,ivory);
      }
      if(style==='quarry'){
        b.box(W*.2,H+.252,mid-1.11,1.118,.472,1.326,metal);
        b.box(W*.2,H+.523,mid-1.11,1.255,.097,1.435,slate);
      }
    }
  }else{
    const frontRise=front-mid;
    const hip=ends?Math.min(W*.375,rise*1.739):0;
    const l=x0+(i===0?hip:0),r=x1-(i===count-1?hip:0);
    const A=[x0,H,back],B=[x1,H,back],M=[x0,H,front],N=[x1,H,front];
    const E=[l,H+rise,mid],F=[r,H+rise,mid];
    const uv=[0,0,w*.5,0,(r-x0)*.5,frontRise*.5,(l-x0)*.5,frontRise*.5];
    b.face(M,N,F,E,col,S.roof,uv);
    b.face(B,A,E,F,col,S.roof,[0,0,w*.5,0,(x1-l)*.5,d*.25,(x1-r)*.5,d*.25]);
    for(const side of both){
      const hipEnd=hip&&(side<0?i===0:i===count-1);
      const points=side>0?[N,B,F]:[A,M,E];
      b.tri(...points,hipEnd?col:paint,hipEnd?S.roof:S.stucco,[0,0,D*.496,0,D*.243,rise*.503]);
      if(q>1)continue;
      const lip=side>0?front:back;
      const underside=style==='brick'&&side>0?ivory:tint(col,.712);
      b.box(0,H-.082,lip,w,.174,.198,underside);
      b.box(0,H-.134,lip+side*.087,w,.062,.107,metal);
      if(!hipEnd)for(const p of points.slice(0,2))b.beam(p,points[2],.109,.112,tint(col,.926));
    }
    if(q<2){
      b.beam(E,F,.133,.154,tint(col,.861));
      const x=style==='brick'?-W*.311:W*.309;
      const y=H+rise;
      b.box(x,y-.013,mid-.887,.526,1.423,.614,tint(paint,.946),style==='brick'?S.brick:S.stucco);
      b.box(x,y+.56,mid-.887,.684,.112,.738,slate);
      b.box(x,y+.72,mid-.887,.785,.142,.866,col);
      if(!q&&seed%3===1)antenna(b,-x,y-.196,mid-.771);
      if(!q&&seed%7===2)dish(b,-x,y-.368,mid+1.603);
    }
  }
  if(!pv[h.id]?.includes(i)&&!(style==='quarry'&&h.id))return;
  // Photovoltaic panels are separate from the roof, parallel to its slope.
  const a=Math.min(W*.282,2.1),u=style==='quarry'?.381:-.45;
  const point=(side,t)=>{
    const v=.932+t*Math.min(2.545,D*.302);
    return [side*a+u,H+rise*(1-v/(front-mid))+.113+(flat?.34*(1-t):0),mid+v];
  };
  b.face(point(-1,1),point(1,1),point(1,0),point(-1,0),white,S.solar,[0,0,3,0,3,2,0,2]);
  if(q===0)for(let s of both)b.beam(point(s,1),point(s,0),.046,.048,metal);
}
