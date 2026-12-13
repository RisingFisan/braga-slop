import {words} from '../../render/lettering.js';
import {S} from '../../render/surfaces.js';
import {horizontal} from '../../scenery/modernkit.js';
import {hipRoof} from '../../scenery/architecture.js';
import {tint} from '../../render/geometry.js';
import {mount,sidesOf,sides,calc,ink,granite,slate,ground,civicNumber,rail,rollDoor,shrub,solar} from './imaculadaKit.js';

// Individual plots from the 2025 DGT orthophotos and OpenStreetMap. Street
// numbers only appear where a number is mapped. Heights here are eaves, not
// ridges. Materials and fittings between photographed sites are interpretations.
const palettes={
  junta: [0xf3efe4,0xf5f2eb,0x126599,0x42494e],
  anil:  [0x38559d,0xf6f2e7,0x282e4c,0x4c4947],
  pine:  [0x748681,0xf9f4e4,0x3f554e,0x544d46],
  fog:   [0xb6c4ce,0xefe9dc,0x656963,0x575958],
  gray:  [0x94989b,0xf6f3eb,0x46494a,0x62544c],
  cream: [0xe8dec9,0xcac0a6,0x6a645b,0xbf7151],
  pink:  [0xe6b4a2,0xf4e4d3,0x824138,0xb95e43],
  ox:    [0x973b32,0xf3e7d4,0x674847,0x9d715b],
  jade:  [0x445d55,0xf5eedf,0x874737,0xb86447],
  butter:[0xd8bf8c,0xf9f3e5,0x5c5144,0xba6c46],
  oyster:[0xd6d2c2,0xf2eee3,0x5b625d,0xb66e50],
  ivory: [0xf8f2e5,0xbcb2a2,0x40585c,0xcf704a],
  shell: [0xf0dfcd,0xd3c5b2,0x723f34,0xd86f4a],
  maize: [0xe8c688,0xf5ebd7,0x486454,0xde7650],
  blue:  [0xc1dbdc,0xf8f4e9,0x385065,0xc56547],
  sand:  [0xd9c5ae,0xf7eedf,0x584f46,0xca6e50],
  lemon: [0xf4deae,0xf5f2e8,0x3e4e53,0xd77244],
  aqua:  [0xcee0d5,0xfcf7e9,0x39584e,0xd9734d],
  terra: [0xd19b79,0xf4e7d3,0x664941,0xd3764f],
  cobalt:[0xfdfbf5,0xd6c6af,0x2d475b,0xdb7e50,S.blue],
  lime:  [0xf7f6ef,0xcbc8bf,0x474e4f,0x686966],
  chalk: [0xfbf8f0,0x9b938a,0x59463b,0xed8d58],
  cloud: [0xe2dfd8,0xada99f,0x39464d,0x66635f],
  brick: [0xc7835b,0xe5ddd1,0x343f43,0xbb5c42,S.brick],
};
// [way or centre, front edge(s), floors, eaves, palette, composition,
// windows per floor, entrance bay, garden depth, door number, roof type]
// A negative entrance counts from the right-hand corner.
const villas=[
  // West approach, the row returning towards Rua do Caires and the bridge.
  [499109750,4,2,6.87,'ivory','strip',3,-1,6.91],
  [473739978,10,2,6.87,'sand','strip',3,0,6.11],
  [473739979,4,2,7.19,'ivory','pair',3,-1,7.16],
  [499109753,0,2,7.19,'sand','pair',3,0,7.16],
  [473739984,[6,10],2,6.03,'junta','junta',2,0,4.87,'910'],
  [473739985,6,2,7.41,'anil','tiled',4,0,0],
  [473739986,4,2,6.83,'ivory','slab',3,0,3.78,0,'solar'],
  [499109748,0,2,6.83,'cloud','slab',3,-1,3.78],
  [473739988,14,2,6.83,'pine','gable',6,1,0],
  [473739987,6,2,7.58,'ivory','double',6,2,0],
  // Beside the grounds of Instituto Monsenhor Airosa.
  [439181118,[10,6],2,6.58,'ox','stair',3,-1,4.61,'398'],
  [439181120,10,2,6.61,'jade','strip',3,0,4.35,'384'],
  [439181119,8,2,6.41,'jade','strip',3,-1,4.3],
  // South side. Three-storey terrace then paired villas with deep front courts.
  [162945735,0,3,9.38,'butter','block',3,0,5.91,'481'],
  [439164650,4,3,9.41,'butter','block',3,1,6.58,'479'],
  [439164648,4,3,9.43,'butter','block',3,-1,6.5,'471'],
  [162945727,6,3,10.03,'fog','strip',5,1,6.53,'453'],
  [439166597,2,3,9.88,'fog','strip',3,-1,6.42,'445'],
  [162945720,2,3,10.12,'fog','strip',5,2,6.3,'425'],
  [162945745,6,2,6.61,'gray','gable',2,-1,6.04,'399'],
  [440180650,2,2,6.61,'gray','gable',2,0,6.02,'395'],
  [162945733,6,2,6.55,'oyster','strip',3,-1,6.85,'387'],
  [440179239,2,2,6.56,'oyster','strip',3,0,6.92,'385'],
  [440178377,[2,6],2,7.12,'brick','cube',3,-1,6.67,'359','flat'],
  [162945742,6,2,6.27,'oyster','tiled',3,-1,6.85,'345'],
  [440165529,2,2,6.27,'oyster','tiled',3,0,6.76,'343'],
  [162945744,2,2,7.72,'ivory','pair',4,-1,6.86,'317'],
  [162945728,6,2,6.8,'ivory','shop',3,1,0,'309'],
  [440159798,2,2,6.8,'pink','strip',3,-1,6.55,'295'],
  [162945725,6,2,6.72,'shell','tiled',3,-1,6.53,'283'],
  [440182287,2,2,6.72,'ivory','tiled',2,0,6.53,'271'],
  [162945724,[6,2],2,6.59,'cream','strip',3,1,6.11,'257'],
  // South side. Detached houses on the narrower strip alongside the cutting.
  [162945738,2,2,6.17,'shell','pair',3,0,2.1,'239'],
  [162945721,[2,6],2,7.11,'lime','clinic',3,1,0,'213','solarFlat'],
  [162945732,2,2,6.8,'gray','slab',3,0,2.46,0,'flat'],
  [162945740,2,2,7.05,'cloud','arc',4,1,2.38],
  [162945736,2,2,7.06,'lime','strip',3,-1,2.15,0,'flat'],
  [162945726,2,2,7.69,'ivory','slab',3,1,2.19],
  [162945723,2,2,7.15,'ivory','loggia',3,-1,1.93],
  [162945719,[2,6],2,6.88,'ivory','bay',2,0,1.6],
  [162945731,2,2,6.54,'terra','shutter',3,1,1.41],
  [162945730,2,2,7.01,'lime','slab',3,-1,2.07],
  [162945716,2,2,6.54,'chalk','bay',3,0,2.38],
  [162945718,[6,2],2,6.71,'sand','gable',2,-1,3.47],
  // North side, past the filling station.
  [473728974,12,3,8.79,'cream','block',4,0,3.66,0,'flat'],
  [473728979,6,2,6.99,'ivory','pair',4,1,1.31,0,'solarFlat'],
  [473728981,6,2,6.82,'oyster','strip',4,-1,0,0,'solar'],
  [817663691,10,2,7.12,'ivory','agency',5,2,1.32,'200 / 214'],
  [473728983,6,2,6.55,'cream','loggia',4,1,1.55],
  [473728985,6,2,7.12,'ivory','shutter',4,-1,1.08],
  [473728988,14,2,6.62,'gray','round',3,-1,4.68],
  [473728989,6,2,6.49,'ox','loggia',3,0,3.02],
  [473728991,6,3,10.11,'lemon','strip',4,-1,.78],
];

function windowLight(b,x,y,W,H,detail,tall,trim,frame,closed=0,shutters=false){
  if(W<.36)return;
  const mid=y+H*.5;
  if(!detail){
    b.panel(x,mid,.037,W,H,0x697b7d,S.sash);
    return;
  }
  b.panel(x,mid,.04,W+.255,H+.254,trim,S.granite);
  b.panel(x,mid,.053,W+.053,H+.053,0x3e4444);
  b.panel(x,mid,.067,W-.041,H-.041,tall?0xc0cbc8:0xe6e1d6,tall?S.darkWindow:S.sash);
  if(detail===1){b.panel(x,y-.05,.084,W+.339,.111,trim);return}
  b.box(x,y-.064,.108,W+.357,.127,.308,trim,S.granite);
  b.panel(x,mid,.082,.046,H,frame);
  b.panel(x,y+H*.81,.086,W,.04,frame);
  for(const s of sides)b.box(x+s*(W+.139)*.5,mid,.077,.125,H+.12,.133,trim,S.granite);
  b.box(x,y+H+.062,.076,W+.294,.141,.161,trim,S.granite);
  if(closed>0){
    const c=H*closed;
    b.panel(x,y+H-c*.5,.11,W,c,0xd7d3c7);
    for(let i=1;i<c/.107;i++)b.panel(x,y+H-.107*i,.113,W,.018,0xa9a799);
    b.box(x,y+H-c,.125,W+.03,.045,.045,0x8c8a83);
  }
  if(shutters)for(const s of sides){
    const ww=W*.288;
    b.in(x+s*(W+.32)*.5,mid,.068,-s*.246,()=>{
      b.box(s*ww*.5,0,0,ww,H,.058,frame);
      b.panel(s*ww*.5,0,.033,ww-.074,H-.121,tint(frame,.75));
      if(detail===3)for(let k=-6;k<=6;k++)
        b.panel(s*ww*.5,k*H*.068,.043,ww-.083,H*.044,tint(frame,1.116));
    });
  }
}

function door(b,x,y,W,H,col,trim,detail,no){
  const half=W*.5;
  b.panel(x,y+H*.5,.043,W+.392,H+.324,trim,S.granite);
  b.panel(x,y+H*.5,.058,W,H,ink);
  b.panel(x,y+H*.442,.072,W-.075,H*.85,col,S.door);
  b.panel(x,y+H*.938,.075,W-.079,H*.097,0x68828c,S.glass);
  if(detail<2)return;
  for(const s of sides){
    b.box(x+s*(half+.118),y+H*.5,.093,.173,H,.196,trim,S.granite);
    b.box(x+s*(half-.168),y+H*.45,.129,.054,H*.717,.065,tint(col,1.16));
    b.panel(x+s*W*.173,y+H*.618,.141,W*.22,H*.301,0x48616c,S.glass);
  }
  b.box(x,y+H+.11,.111,W+.467,.247,.257,trim,S.granite);
  b.box(x,y+.91,.148,.053,.29,.097,0xc0a270);
  b.box(x+half+.15,y+1.24,.203,.127,.251,.049,slate);
  b.box(x,y+H+.331,.439,W+.639,.134,.96,trim,S.stone);
  if(detail>2)for(const s of sides)
    b.beam([x+s*half,y+H-.12,.135],[x+s*half,y+H+.287,.694],.045,.055,ink);
  if(no)civicNumber(b,x-half-.496,y+1.587,.081,no);
}

function balcony(b,x,y,W,Z,detail,wall,trim,frame,mode,seed=0){
  if(W<.9)return;
  const closed=mode==='loggia'||mode==='slab';
  b.box(x,y-.098,Z*.48,W+.207,.208,Z*1.1,tint(trim,.85));
  b.panel(x,y-.084,Z*1.034,W+.197,.141,wall);
  const c=closed?.588:0;
  if(closed){
    b.box(x,y+c*.5,Z,W,c,.157,wall,S.stucco);
    b.box(x,y+c,Z,W+.055,.087,.198,trim);
    for(const s of sides)b.box(x+s*(W*.5-.064),y+c*.5,Z*.5,.128,c,Z,wall);
  }
  rail(b,x,y+c,Z,W,.972-c,detail,frame,closed||mode==='strip'?1:0);
  if(detail>1)for(const s of sides)b.in(x+s*W*.5,y+c,Z*.5,s*Math.PI/2,()=>rail(b,0,0,0,Z,.972-c,2,frame,1));
  if(detail>1&&Z>.8&&seed%3===0){
    const u=x-W*.259;
    b.box(u,y+c+.21,Z+.073,.954,.191,.218,0xb3674d);
    for(let k=0;k<4;k++){
      const xx=u+(k-1.5)*.212,yy=y+c+.332;
      shrub(b,xx,yy,Z+.077,.153,.143,k%2?0x597745:0x68834c,1);
      if(detail>2)b.ell(xx+.037,yy+.138,Z+.126,.062,.047,.061,seed%2?0xe0b24a:0xc55354,5,3);
    }
  }
}

function gable(b,x,y,width,wall,trim,roof,detail){
  const hw=width*.5,h=Math.min(1.54,width*.257);
  b.poly([[x-hw,y-.06],[x+hw,y-.06],[x,y+h]],.049,.135,wall,S.stucco);
  for(const s of sides){
    const A=[x+s*(hw+.201),y-.003,.282],B=[x,y+h+.13,.282];
    b.beam(A,B,.173,.231,trim);
    const length=Math.hypot(hw,h);
    b.face(A,B,[x,y+h+.13,-2.62],[x+s*(hw+.201),y-.003,-2.62],roof,S.roof,[0,0,length*.53,0,length*.53,1.42,0,1.42]);
    if(detail>1)b.beam([A[0],A[1]+.09,.274],[x,B[1]+.09,.274],.099,.266,roof);
  }
  if(detail){
    b.panel(x,y+h*.394,.124,.794,.49,trim);
    b.panel(x,y+h*.394,.134,.617,.338,slate);
    for(const r of [-1,0,1])b.panel(x,y+h*.394+r*.076,.149,.637,.04,tint(trim,.72));
  }
}


// Preserve walk-up access. Split the boundary and the planting at the
// entrance path. Each side is sampled separately on the sloping pavement.
function court(b,w,W,depth,gateD,number,detail,wall,trim,frame,style,seed){
  if(depth<.62||!detail||W<2.1)return;
  const left=-W*.5+.116,right=W*.5-.116;
  const modern=['strip','double','slab'].includes(style),stone=style==='gable'||style==='arc';
  const base=stone?0x918a7f:style==='slab'?wall:tint(trim,.89);
  const mid=Math.min(right-1.11,Math.max(left+1.11,gateD));
  const open=depth>4&&W>8.6?1.18:.875;
  const gateA=mid-open,gateB=mid+open;
  const cap=style==='slab'?1.54:stone?.94:modern?.71:.532;
  const room=(x,z)=>{const [X,,Z]=b.xyz(x,0,z);return w.paving.typeAt(X,Z)<0&&!w.blocked(X,Z,.072)};
  const available=(a,c)=>{
    // Never cut across an existing drive aisle or mapped footway.
    for(let x=a;x<c+.24;x+=.29)if(!room(Math.min(x,c),depth))return false;
    return room(c,depth);
  };
  if(depth>1.3&&room(mid,depth-.2)){
    const dz=Math.ceil(depth/1.4);
    for(let j=0;j<dz;j++){
      const lo=.081+j*(depth-.084)/dz,hi=.081+(j+1)*(depth-.084)/dz,u=Math.min(.794,open-.085);
      const point=(x,z)=>[x,ground(b,w,x,z)+.026,z];
      b.face(point(mid-u,lo),point(mid-u,hi),point(mid+u,hi),point(mid+u,lo),0xd6cdb9,S.slabs,[0,0,0,.643,.554,.643,.554,0]);
    }
  }
  for(const [a,c,k] of [[left,gateA,-1],[gateB,right,1]]){
    const d=c-a,u=(a+c)*.5;
    if(d<.33||!available(a,c))continue;
    const y=ground(b,w,u,depth);
    b.box(u,y+cap*.5-.133,depth,d,cap+.266,.206,base,stone?S.stone:S.stucco);
    b.box(u,y+cap,depth,d+.031,.069,.267,tint(trim,1.04));
    if(cap<1.17)rail(b,u,y+cap+.035,depth,d-.096,.721,detail,modern?calc:frame,modern?1:0);
    if(detail>1)for(const x of [a,c]){
      b.box(x,y+.643,depth,.197,1.741,.268,trim,stone?S.granite:S.stucco);
      b.box(x,y+1.502,depth,.24,.086,.319,tint(trim,1.08));
    }
    const at=k<0?c:a;
    if(detail>1&&number&&(k===-1&&d>1||k===1&&gateA-left<1))civicNumber(b,at-k*.323,y+cap-.226,depth+.115,number);
    if(detail>1&&k===1){
      b.box(a+.202,y+1.152,depth+.135,.306,.332,.106,frame);
      b.panel(a+.202,y+1.218,depth+.19,.252,.047,ink);
    }
    if(d<1.27||depth<1.28)continue;
    const r=Math.min((depth-.51)*.421,d*.334,.76),z=depth-r-.225;
    if(!room(u,z))continue;
    if((seed+k)%3===0&&d>2.65&&depth>3.1){
      const X=u+d*.127,top=ground(b,w,X,z);
      b.box(X,top+1.67,z,.163,3.54,.163,0x684d3c);
      shrub(b,X,top+3.073,z,1.092,1.783,0x415e37,detail);
      if(detail>1)shrub(b,X-.356,top+2.877,z+.138,.858,1.313,0x5e733b,detail);
    }else{
      const n=Math.max(1,Math.floor(d/(r*1.83)));
      for(let j=0;j<n;j++){
        const X=a+(j+.5)*d/n;
        shrub(b,X,ground(b,w,X,z)+.44,z,r*1.07,r+.172,(seed+j)%3===0?0x687d37:0x526d42,detail);
      }
    }
  }
}

function sideLight(b,w,d,H,floors,detail,style,trim){
  if(!detail||d<1.74)return;
  const count=Math.max(1,Math.floor(d/3.62)),bw=d/count;
  for(let i=0;i<count;i++){
    const u=(i+.5-count*.5)*bw,[x,,z]=b.xyz(u,0,.47);
    if(w.blocked(x,z,.076))continue;
    for(let j=0;j<floors;j++){
      const y=(j+.555)*H/floors;
      b.panel(u,y,.041,1.529,1.579,trim);
      b.panel(u,y,.054,1.341,1.412,0xf2eee6,style==='slab'?S.darkWindow:S.sash);
      if(detail>1)b.box(u,y-.8,.073,1.613,.143,.21,trim);
    }
  }
}

function roofExtras(b,H,d,detail,form,seed){
  if(!detail)return;
  const solarFlat=form==='solarFlat',flat=form==='flat'||solarFlat;
  if(solarFlat)solar(b,0,H+.072,-3.35,d*.771,5.67,Math.max(3,Math.floor(d*.67)),4,detail);
  if(form==='solar'){
    const a=-d*.43,c=-d*.092,rise=Math.min(d*.168,1.97);
    b.face([a,H+.177,-.56],[c,H+.177,-.56],[c,H+rise,-3.61],[a,H+rise,-3.61],0x384759);
  }
  if(!flat&&seed%3!==0){
    const u=d*(seed%2?-.322:.31);
    b.box(u,H+.711,-2.729,.529,2.117,.642,0xefe9dc,S.stucco);
    b.box(u,H+1.822,-2.729,.63,.142,.739,tint(ink,1.28));
    b.box(u,H+2.001,-2.729,.468,.231,.512,0xbeb9ad);
    b.box(u,H+2.14,-2.729,.637,.088,.706,slate);
  }
  if(detail>1&&seed%4===0){
    const x=-d*.297;
    b.box(x,H+1.874,-1.79,.036,3.82,.036,slate);
    b.box(x,H+3.69,-1.79,1.362,.036,.035,ink);
    for(let i=0;i<5;i++)b.box(x-.593+i*.282,H+3.697,-1.79,.031,.023,.421+i*.14,slate);
  }
}


function upperWindow(b,mode,detail,u,y,pitch,unit,k,j,doorBay,cols,seed,wall,trim,frame){
  const inner=k>0&&k<cols-1;
  const strip=mode==='block'||mode==='strip'||mode==='loggia';
  const open=strip?mode==='block'?k===doorBay||cols>=4&&k===cols-1:k!==doorBay||cols<3:
    mode==='pair'||mode==='bay'||mode==='double'?k===doorBay||mode==='double'&&k===cols-doorBay-1:
    mode==='slab'||mode==='arc'?inner||cols<3:mode==='tiled'?k===doorBay:false;
  const W=Math.min(unit*.693,strip||mode==='slab'?2.63:1.885),H=Math.min(open?2.287:1.464,pitch*(open?.717:.47));
  const low=y+(open?.078:.859);
  if(mode==='block'&&!open&&detail){
    b.panel(u,y+pitch*.493,.02,unit*.929,pitch+.014,calc,S.stucco);
    if(detail>1)for(let k=0;k<4;k++)b.panel(u,y+.074+k*.199,.032,unit*.916,.031,0xd4cabb);
  }
  if(mode==='tiled'&&!open){
    b.panel(u,y+pitch*.5,.027,unit-.017,pitch,tint(wall,1.08),S.rust,unit*.717,pitch*.702);
  }
  if(mode==='bay'&&open&&detail>0){
    b.box(u,y+pitch*.464,.156,unit-.118,pitch*.93,.37,trim,S.stucco);
    b.in(0,0,.343,0,()=>windowLight(b,u,y+.674,Math.min(unit-.68,2.1),1.458,detail,false,calc,frame));
  }else windowLight(b,u,low,W,H,detail,open,trim,frame,(k+j+seed)%4===0?.73:(k+j+seed)%3===0?.24:0,mode==='shutter'&&unit>W*1.72);
  if(!open||strip&&mode!=='block')return;
  const Z=mode==='bay'?1.119:mode==='block'?1.13:mode==='slab'?.73:.902;
  balcony(b,u,y,unit-.246,Z,detail,wall,trim,frame,mode,seed+k+j);
}

function civicFront(b,w,h,W,H,detail,number){
  const roof=0x343b3c;
  const Y=Math.max(.083,ground(b,w,0)+.13);
  b.panel(0,H*.5,.024,W-.04,H,0xeaecea,S.stucco);
  b.box(0,H-.056,.098,W+.067,.208,.424,0xf4f3ea);
  b.panel(0,H*.481,.036,W*.872,H*.914,0x307bb3,S.stucco);
  b.box(0,H*.498,.073,.255,H+.015,.187,calc);
  const c=W*.248;
  door(b,c,Y,1.55,2.43,0x3f4950,calc,detail,number);
  for(const s of sides)windowLight(b,s*c,H-2.61,1.692,2.134,detail,true,0x3371a2,0xdfded5,.58);
  windowLight(b,-c,Y+.865,1.69,1.63,detail,false,0x3371a2,0xf6f5ee,.54);
  balcony(b,c,H-2.728,W*.415,.927,detail,calc,slate,0xe6e5de,'pair');
  gable(b,0,H,W,0xf4f3ea,0x3f484d,roof,0);
  if(detail){
    words(b,0,H+.792,.172,1.933,.277,'JUNTA',0x1d5281,0,1.2);
    words(b,0,H+.485,.172,.698,.199,'DE',0x1d5281,0,2.3);
    words(b,0,H+.147,.371,W*.794,.286,'FREGUESIA DE MAXIMINOS',0x1d5281,0,1.2);
    for(let i=0;i<4;i++){
      const u=(i-1.5)*1.058;
      b.cyl(u,3.682,2.443,.029,.054,7.838,0xdfdfda,6);
      b.cyl(u,7.618,2.443,.068,.068,.08,0xbcbeb9,6);
    }
    const Y=ground(b,w,0,4.573);
    b.box(0,Y+.244,4.58,W-.054,.661,.26,0x337eb6);
    for(let i=0;i<3;i++){
      const u=(i-1)*W/3;
      rail(b,u,Y+.473,4.589,W/3-.058,1.642,detail,calc,0);
      b.panel(u,Y+.537,4.59,W/3-.048,.067,calc);
      if(detail>1)for(let j=1;j<10;j++)b.panel(u,Y+.54+j*.147,4.596,W/3-.097,.018,calc);
    }
  }
}

function agency(b,w,h,W,H,detail){
  const half=W*.5,Y=ground(b,w,0);
  b.panel(0,H*.541,.042,W-.23,H*.924,0xece5d8,S.stucco);
  for(let i=0;i<9;i++){
    const u=W*(i-4)/9;
    if(i===2)door(b,u,Y,1.53,2.39,slate,calc,detail,'200 / 214');
    else b.panel(u,Y+1.281,.061,W/9-.086,2.323,0x476074,S.glass);
    b.panel(u,H-2.013,.064,W/9-.075,1.878,0x859495,S.glass);
    if(detail>1){
      b.box(u-W/18,H-1.946,.116,.067,2.109,.158,0xb2b1ab);
      b.panel(u,H-1.385,.155,W/9,.066,calc);
    }
  }
  b.box(0,H-3.029,.141,W+.138,.215,.574,0xcac7bf);
  b.box(0,H-3.485,.143,W*.669,.706,.157,0x1166a4);
  if(detail){
    const u=-W*.286;
    b.panel(u,H-3.476,.229,.69,.693,calc);
    words(b,u,H-3.47,.237,.551,.461,'Z',0x1a67a1,2);
    words(b,u+1.992,H-3.469,.236,2.735,.356,'ZURICH',0xffffff,1,1.3);
  }
  if(detail>1){
    for(const s of sides)b.box(half*s*.981,H*.487,.113,.282,H+.125,.294,0xe9e5d8,S.stucco);
    court(b,w,W,1.234,-W*2/9,0,detail,calc,granite,calc,'strip',2);
  }
}

function stairs(b,w,W,H,detail){
  const mid=H*.499,x=W*.425,level=ground(b,w,x)+.09;
  const n=16,depth=Math.min(W*.71,4.92),run=depth/n;
  for(let i=0;i<n;i++){
    const u=x-depth+(i+.5)*run,y=level+(mid-level)*(i+1)/n;
    b.box(-u,y-.105,1.109,run+.008,.216,1.149,0xb66049);
  }
  b.box(-x,mid-.094,.872,1.488,.19,1.731,0xb66049);
  b.beam([depth-x,level-.16,1.182],[-x,mid-.189,1.182],.181,1.139,0xe8e4d6);
  b.beam([depth-x,level+.964,1.657],[-x,mid+.963,1.657],.054,.056,ink);
  for(let i=0;i<n;i+=detail>1?1:3){
    b.box(depth-x-i*run,level+(mid-level)*i/n+.473,1.659,.035,1.031,.034,ink);
  }
}

function villaFront(b,w,h,d,entry,main,detail,colors){
  const [wall,trim,frame,roof]=colors;
  const [,edges,floors,H,,composition,n,doorId,depth,number,form]=entry;
  const mode=main?composition:'pair',cols=main?n:Math.max(1,Math.round(d/3.27));
  const unit=d/cols,doorBay=Math.min(cols-1,Math.max(0,doorId<0?cols+doorId:doorId));
  const doorX=(doorBay+.5-cols*.5)*unit;
  const pitch=H/floors,seed=Math.abs(Math.round(h.x*3+h.z));
  const half=d*.5,compact=detail<2,flat=form==='flat'||form==='solarFlat';
  const y=ground(b,w,doorX,.219);
  const Y=Math.max(.083,y+.123);
  const shell=mode==='cube',block=mode==='block';
  const shop=mode==='shop'||mode==='clinic';
  if(mode==='junta')return civicFront(b,w,h,d,H,detail,number);
  if(mode==='agency')return agency(b,w,h,d,H,detail);
  if(shell){
    b.panel(0,H*.5,.019,d,H,0xbb6d4a,S.brick,d/3,H/3);
    b.panel(-d*.272,H*.5,.04,1.187,H-.069,ink);
    b.panel(-d*.272,H*.5,.052,1.003,H-.188,0x445661,S.glass);
    b.panel(-d*.272,H*.494,.059,1.093,.621,0xc0ad9d);
    b.box(d*.154,H-.065,.062,d*.595,.223,.227,slate);
    b.box(half-.297,H*.507,.101,.592,H,.234,0x414446);
    if(detail>1)door(b,half*.529,Y,1.164,2.628,0x4c4946,slate,detail,number);
    court(b,w,d,depth,half*.529,number,detail,calc,calc,slate,'slab',seed);
    return;
  }
  if(mode==='gable')gable(b,0,H,d*.98,wall,trim,roof,detail);
  if(block)b.panel(0,(pitch-.632)*.5,.028,d+.009,pitch+.69,0x46474a,S.granite,d/3,1.55);
  else if(detail&&!shop)b.panel(0,.039,.022,d,.957,mode==='arc'?0x928475:granite,S.stone,d*.556,.574);
  if(!compact){
    for(const s of sides)b.box(s*(half-.121),H*.505,.068,.205,H-.072,.149,mode==='strip'?trim:tint(wall,.892),S.stucco);
    const pipe=half-.228;
    if(d>3.2){
      b.cyl(pipe,H*.47,.193,.052,.056,H*1.059,0x666967,6);
      b.beam([pipe,H-.23,.193],[pipe,H-.194,.467],.093,.093,slate);
    }
  }
  if(main)roofExtras(b,H,d,detail,form,seed);
  if(mode==='clinic'&&detail){
    b.box(0,H-.132,.414,d+.037,.234,.944,calc);
    for(let i=0;i<8;i++)b.box(-half+.178+i*.336,H-.531,.551,.133,.69,1.196,0xe3e1d8);
    b.box(-half+.156,H*.709,.549,.214,H*.53,1.2,0xefeee9);
    b.panel(0,H*.576,.198,d,.239,0x636b71);
  }
  for(let j=0;j<floors;j++){
    const f=j*pitch;
    if(j&&detail){
      b.box(0,f-.081,.087,d+.093,.197,.274,mode==='strip'||block?trim:tint(wall,.923));
      if(mode==='strip'||mode==='loggia'){
        const cx=d*(doorBay===0?.078:doorBay===cols-1?-.078:0);
        const width=d*(doorBay===0||doorBay===cols-1?.736:.941);
        balcony(b,cx,f,width,.987,detail,wall,trim,frame,mode,seed+j);
      }
    }
    if(!j&&shop)continue;
    for(let k=0;k<cols;k++){
      const u=(k+.5-cols*.5)*unit;
      if(j){
        upperWindow(b,mode,detail,u,f,pitch,unit,k,j,doorBay,cols,seed,wall,trim,frame);
      }else if(main&&k===doorBay){
        const doorH=Math.min(2.415,pitch-Y-.328);
        door(b,u,Y,Math.min(unit*.58,1.464),doorH,frame,trim,detail,depth<2?number:0);
        if(detail&&Y-y>.202){
          const n=Math.ceil((Y-y)/.175);
          for(let a=0;a<n;a++)b.box(u,Y-(a+.5)*.167,.143+a*.312,1.777,.204,.365,granite,S.granite);
        }
      }else{
        const dw=Math.min(unit*.624,block?1.342:2.084);
        windowLight(b,u,Y+(block?1.027:.776),dw,Math.min(block?.955:1.489,pitch-Y-.952),detail,false,trim,frame,(k+seed)%3===0?.66:.19,mode==='shutter'&&dw<unit*.546);
      }
    }
  }
  if(mode==='round'&&detail){
    const x=half*.364,z=.11,H0=pitch+.28;
    for(let j=0;j<7;j++){
      const a=(j-3)*Math.PI/7;
      b.in(x+Math.sin(a)*1.033,H0,z+Math.cos(a)*1.033,-a,()=>{
        b.panel(0,1.11,0,.477,2.226,wall,S.stucco);
        b.panel(0,1.339,.017,.444,.744,0x485d69,S.glass);
        b.box(0,.958,0,.485,.057,.127,calc);
      });
    }
    for(const y of [H0-.054,H0+2.214])b.cyl(x,y,z,1.14,1.14,.167,calc,14);
  }
  if(mode==='stair'&&detail)stairs(b,w,d,H,detail);
  if(mode==='arc'&&detail>1){
    for(let i=0;i<cols;i++){
      const x=(i+.5-cols*.5)*unit;
      const r=unit*.438;
      for(let j=0;j<10;j++){
        const point=k=>[x+Math.cos(Math.PI*k/10)*r,pitch-.616+Math.sin(Math.PI*k/10)*.437,.339];
        b.beam(point(j),point(j+1),.115,.127,trim);
      }
    }
  }
  if(detail&&main&&!shop)court(b,w,d,depth,doorX,number,detail,wall,trim,frame,mode,seed);
  if(shop&&detail>1)civicNumber(b,half-.283,Y+1.481,.126,number);
  if(detail>1&&flat)b.box(0,H+.157,.039,d,.301,.22,wall,S.stucco);
}


// The aerial footprint includes the front garden and, on several plots,
// only that strip. Keep the street gate there and set the roof further back.
const gardens=[
  [[-440.75,769.1],4,0xeeeeea,0xf5f2e7,0],
  [[-398.5,746.65],0,0x91998f,0x353838,1],
  [[-373.8,732.7],8,0xddd9cb,0xe5e2d9,2],
  [[-354.45,718.35],2,0xdfdcd1,0x494947,3,7.05],
  [[-336.1,706.5],4,0xa69c87,0x4a4741,4,7.06],
  [[-314.6,695.7],2,0xddd9ce,0x4a5159,5,7.72],
  [[-288.25,682.25],10,0xdedacc,0x757978,6,8.48],
];

function gardenWall(b,w,d,detail,base,gate,style){
  const half=d*.5,H=style===1||style===2||style===6?1.948:1.393;
  const gateWidth=Math.min(d*.353,3.669),u=half-gateWidth*.5-.557;
  const sill=ground(b,w,0);
  b.box(0,sill+(H-1)*.5,-.136,d+.019,H+1,.266,base,style===4||style===6?S.stone:S.stucco);
  b.box(0,sill+H,-.136,d+.036,.123,.325,tint(base,1.05));
  b.box(u,sill+.98,.029,gateWidth,2.026,.127,gate);
  if(!detail)return;
  rail(b,u,sill+.016,.098,gateWidth,1.946,detail,tint(gate,.797),style%2);
  if(H<1.6)rail(b,-gateWidth*.5-.277,sill+H,-.144,d-gateWidth-.625,.766,detail,gate);
  if(style===2){
    for(let i=0;i<60;i++)b.panel((i-29.5)*d/60,sill+1.482,.007,.062,1.224,0xabaea8);
  }
  if(detail>1){
    for(let s of sides)b.box(u+s*gateWidth*.5,sill+.991,-.022,.239,2.336,.29,base);
    b.box(u-gateWidth*.5-.193,sill+1.449,.081,.224,.28,.112,slate);
    b.panel(u-gateWidth*.5-.193,sill+1.498,.144,.16,.069,0x909897);
  }
  const n=Math.max(2,Math.floor((d-gateWidth-.647)/1.605));
  for(let j=0;j<n;j++){
    const x=-half+1+(d-gateWidth-2.314)*j/Math.max(1,n-1),high=style===1||style===3||style===4;
    shrub(b,x,sill+(high?1.784:1.159),-1.189,.972,high?.927:.736,j%2?0x4a6838:0x56733f,detail);
  }
}

function westHome(b,w,h,d,H,detail,style){
  const roof=style===3||style===6?0xa9aba8:0xb96c4b;
  const D=[0,0,0,7.5,9.7,11.31,13.01][style],W=[0,0,0,11.63,12.34,16.16,22.94][style];
  const shift=style===6?5.393:0;
  b.in(shift,0,-D*.5-(style===3?3.381:style===6?3.77:4.372),style===5?-.035:0,()=>{
    b.box(0,H*.5-.36,0,W,H+.72,D,style===5?0x677079:0xe9e6de,S.stucco,3.79);
    if(style===3||style===6)b.box(0,H-.05,0,W+.442,.297,D+.439,0xdfdcd3);
    else hipRoof(b,0,H,0,W+.538,D+.595,1.993,roof);
    if(style===6)solar(b,-W*.227,H+.149,0,W*.293,D*.724,6,6,detail);
    for(let i=0;i<4;i++){
      const side=i%2,L=side?D:W,Z=side?W:D,a=i*Math.PI*.5;
      if(!detail&&i===2)continue;
      b.in(-Math.sin(a)*Z*.5,0,Math.cos(a)*Z*.5,a,()=>{
        const n=Math.max(2,Math.floor(L/3.123));
        if(style===6&&i===0){
          for(let k=0;k<2;k++){
            const cx=(k-.5)*L*.5;
            b.box(cx,H*.535,.364,L*.458,H*.828,.818,0x3c4651);
            for(let f=0;f<3;f++){
              const cy=(.201+f*.304)*H;
              for(let j=0;j<4;j++)b.panel(cx+(j-1.5)*L*.106,cy,.792,L*.106-.092,H*.235,0x607880,S.glass);
              b.box(cx,cy-H*.133,.92,L*.481,.198,1.413,0xbeb9ac);
              if(f>0)rail(b,cx,cy-H*.118,1.594,L*.463,.93,detail,ink,2);
            }
            b.box(cx,H*.86,1.394,L*.483,H*.224,.402,0xd4c9b8,S.stone,2.51);
          }
          b.box(0,H*.531,.73,.996,H*.914,1.709,0x834c38,S.brick);
          return;
        }
        for(let l=0;l<2;l++)for(let j=0;j<n;j++){
          const x=(j+.5-n*.5)*L/n;
          if(!i&&!l&&j===n-1)door(b,x,.158,1.374,2.35,ink,granite,detail,0);
          else windowLight(b,x,H*l*.492+.772,Math.min(2.654,L/n*.676),1.667,Math.min(i?1:2,detail),false,calc,ink,(j+l)%2?.29:0);
        }
        if(i===0&&style>3)balcony(b,-W*.141,H*.488,W*.578,1.12,detail,calc,calc,style===5?0x994f36:ink,'loggia');
        if(style===3||style===5)b.box(0,H*.507,.183,L,.277,.453,calc);
      });
    }
  });
}

function gardenModel(entry){
  const [,edge,base,gate,style,H]=entry;
  return (b,w,h,lod,low,compact)=>{
    const detail=Math.max(0,3-lod-(low||compact?1:0));
    const top=h.ground+.259;
    horizontal(b,h.rings,top,0x7d9151,S.grass);
    sidesOf(b,h,(d,i)=>{
      b.panel(0,-.726,0,d+.014,1.974,0x82745f,S.stone,d/3.45,.748);
      if(i===edge){
        gardenWall(b,w,d,detail,base,gate,style);
        if(H)westHome(b,w,h,d,H,detail,style);
      }else if(d>2&&lod<2)b.box(0,.13,-.058,d,1.199,.158,base,S.stone);
    });
  };
}

function garage(b,w,h,lod,low,compact,house){
  const detail=Math.max(0,2-lod-(low?1:0));
  house(b,w,h,3,low,compact);
  sidesOf(b,h,(d,i)=>{
    const H=h.height;
    if(d>2.65&&detail){
      const [x,,z]=b.xyz(0,0,.625);
      if(!w.blocked(x,z,.1)){
        if(d>7){
          for(const k of sides)b.panel(k*d*.245,H*.675,.043,d*.305,.692,0x5c6969,S.glass);
        }else rollDoor(b,0,ground(b,w,0),.046,Math.min(4.209,d-.491),H*.8,i%4?0x67696a:0xb9b7ac,detail);
      }
    }
    b.box(0,H-.076,0,d+.032,.194,.257,0xb9b2a2);
  });
}

function villaModel(entry){
  const [,side,,H,key]=entry;
  const edges=Array.isArray(side)?side:[side],colors=palettes[key];
  const [wall,trim]=colors;
  return (b,w,h,lod,low,compact,house)=>{
    const detail=Math.max(0,3-lod-(low||compact?1:0));
    house(b,w,h,3,low,compact);
    sidesOf(b,h,(d,i,x,z,inner)=>{
      const front=edges.includes(i)&&!inner;
      if(front||lod<2){
        b.panel(0,H*.481,.009,d+.004,H*1.038,wall,colors[4]||S.stucco,d/3.71,H/3.82);
        if(d>1.14&&entry[5]!=='junta')b.box(0,H-.11,.113,d+.127,.227,.403,tint(trim,.89));
        if(detail>1&&d>1.14&&entry[5]!=='junta')b.box(0,H+.019,.237,d+.151,.109,.274,h.roof?tint(colors[3],.839):slate);
      }
      if(front&&d>2.015)villaFront(b,w,h,d,entry,i===edges[0],detail,colors);
      else if(lod<2)sideLight(b,w,d,H,h.floors,detail,entry[5],trim);
    });
  };
}

export function homes(w){
  for(const entry of villas){
    const [key,,,H,palette,,,,,,form]=entry;
    const c=palettes[palette];
    const h=mount(w,key,entry[2],H,form!=='flat'&&form!=='solarFlat',villaModel(entry));
    if(h)h.style={color:c[0],trim:c[1],roof:c[3],tex:c[4]||S.stucco,shop:-1};
  }
  for(const e of gardens)mount(w,e[0],e[6]?2:1,e[6]||1.46,false,gardenModel(e));
  for(const key of [[-503.55,775.35],[-477.85,779.15],[-17.35,627.25],[5.3,624.05],[31.4,612.2],440180652,[65.45,607.8],440165530,440164781,440164782,383779182,[165.7,570.65],440182894,817663690,1141125507,1141125510,1141125515,1141083247,[381.45,499.05]]){
    const h=mount(w,key,1,3.14,false,garage);
    if(h)h.style={color:0xe9e4d8,trim:0xc2bdb2,roof:0xa8a5a2,shop:-1};
  }
}
