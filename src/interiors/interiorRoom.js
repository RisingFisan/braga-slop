import * as T from 'three';
import {rng,hash,TAU} from '../core/math.js';
import {tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {roomFloorMaterial} from '../render/roomShadows.js';
import {brand,words} from '../render/lettering.js';
import {steel,ivory,gold,chrome,frame,panorama,potPlant,bottleShelf,bottle,pendant} from './interiorObjects.js';
import {chalk} from './interiorFood.js';
import {paving,viannaFloor,biraWall} from './interiorHeritage.js';
import {sagaEntry} from '../landmarks/santaBarbara.js';

const css=c=>'#'+c.toString(16).padStart(6,'0');

// Floor finishes and the soft contact shadows are baked once per visit. They
// remain readable on mobile and software renderers with shadow maps disabled.
export function floorSurface(room,materials){
  const {sizeX:X,sizeZ:Z,width:w,depth:d,style:q}=room;
  const r=rng(q.seed),canvas=document.createElement('canvas');
  const scale=Math.min(106,1330/Math.max(w,d));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(d*scale);
  const g=canvas.getContext('2d',{alpha:false});
  g.scale(canvas.width/w,canvas.height/d);
  g.translate(X,Z);
  const oak=q.belga||q.asian||!q.modern&&!q.tile||q.fast&&q.seed%2===1;
  if(q.vianna)viannaFloor(g,w,d);
  else if(oak){
    const c=q.belga?0xe1a05b:q.asian?0x9b5638:0xb47c51;
    g.fillStyle=css(tint(c,.641));g.fillRect(-X,-Z,w,d);
    for(let i=-X;i<X;i+=.219){
      for(let j=-Z-1.6*r();j<Z;){
        const length=1.433+r()*.858;
        g.fillStyle=css(tint(c,.89+.179*r()));g.fillRect(i,j,.209,length-.013);
        for(let k=0;k<8;k++){
          g.fillStyle=k%2?'rgba(75,38,12,.089)':'rgba(255,244,218,.066)';
          g.fillRect(i+.19*r(),j+.04+r()*.374,.008+r()*.015,.388+.52*length*r());
        }
        j+=length;
      }
    }
  }else{
    const size=q.market?.764:q.white?.619:q.heritage?.427:q.fast?.594:.486;
    const c=q.white?0xeeddb7:q.cantinho?0x4c5353:q.market?0xc4c6bf:q.fast?0xa9a5a0:q.heritage?0xd4b68a:0xc2a483;
    g.fillStyle=css(tint(c,.746));g.fillRect(-X,-Z,w,d);
    for(let i=-Math.floor(X/size)-1;i<X/size;i++)for(let j=-Math.floor(Z/size)-1;j<Z/size;j++){
      const x=i*size,z=j*size;
      g.fillStyle=css(tint(c,.967+r()*.073));g.fillRect(x,z,size-.009,size-.009);
      if(q.tile||q.heritage){
        g.save();
        g.translate(x,z);g.rotate(Math.PI*.25);
        g.fillStyle=q.heritage?'#774b31':'#484b49';g.fillRect(-.073,-.073,.146,.146);
        g.fillStyle=css(c);g.fillRect(-.021,-.021,.042,.042);
        g.restore();
      }
    }
    for(let i=0;i<6200;i++){
      g.fillStyle=i%2?'rgba(93,56,28,.101)':'rgba(255,248,213,.174)';
      g.fillRect((r()-.5)*w,(r()-.5)*d,.011+.011*r(),.016);
    }
    if(q.heritage||q.white){
      for(let j=0;j<3;j++){
        g.lineWidth=j===1?.057:.018;g.strokeStyle=q.white?'#b18c4f':'#593725';
        const s=.269+.087*j;
        g.strokeRect(s-X,s-Z,w-2*s,d-2*s);
      }
    }
  }
  function pool(x,z,radius,fill){
    const v=g.createRadialGradient(x,z,0,x,z,radius);
    v.addColorStop(0,fill);v.addColorStop(1,'#ffecb100');
    g.fillStyle=v;g.fillRect(x-radius,z-radius,2*radius,2*radius);
  }
  for(const [x,z] of room.lights)pool(x,z,q.market?3.77:2.06,'#fff0c233');
  if(room.daylight>.36){
    const light=g.createLinearGradient(0,Z,0,Z-5.237);
    light.addColorStop(0,'#fffbdd58');light.addColorStop(1,'#ffecba00');
    g.fillStyle=light;
    for(let i=-X;i<X;i+=1.508){
      g.beginPath();g.moveTo(i,Z);g.lineTo(i+1.408,Z);g.lineTo(i-.224,Z-5.237);g.lineTo(i-1.633,Z-5.237);
      g.closePath();g.fill();
    }
  }
  for(let i=0;i<19;i++){
    const v=.092+.556*i/19;
    g.lineWidth=.195+.039*i;g.strokeStyle='rgba(43,26,16,.028)';
    g.strokeRect(-X-v*.1,-Z-v*.1,w+.2*v,d+.2*v);
  }
  for(const p of room.parts){
    const W=p.x1-p.x0,D=p.z1-p.z0;
    if(p.kind==='table'){
      for(const s of [-1,1])for(const u of p.seats===1?[0]:[-.318,.318]){
        const v=g.createRadialGradient(p.x+u,p.z+s*.667,0,p.x+u,p.z+s*.667,.489);
        v.addColorStop(0,'#1c130e61');v.addColorStop(1,'#23170e00');
        g.fillStyle=v;g.fillRect(p.x+u-.49,p.z+s*.667-.49,.98,.98);
      }
    }
    for(let i=0;i<13;i++){
      const w=W-.31+i*.064,d=D-.31+i*.064;
      g.fillStyle=p.kind==='table'?'rgba(38,23,18,.018)':'rgba(33,22,18,.05)';
      g.beginPath();g.roundRect(p.x-w*.5,p.z-d*.5,w,d,.076+i*.014);g.fill();
    }
  }
  const matWidth=Math.min(2.31,w*.397);
  g.fillStyle=css(tint(q.base,.766));g.fillRect(room.exit.x-matWidth/2,Z-1.373,matWidth,1.31);
  if(!q.saga){
    g.lineWidth=.014;g.strokeStyle=css(q.accent);
    g.strokeRect(room.exit.x-matWidth/2+.065,Z-1.308,matWidth-.13,1.18);
    g.save();g.translate(room.exit.x,Z-.716);g.rotate(Math.PI);
    g.fillStyle=css(q.ink);g.textAlign='center';g.textBaseline='middle';
    g.font='bold 22px Georgia, serif';g.scale(.011,.011);g.fillText(q.name,0,0,(matWidth-.344)/.011);g.restore();
  }

  const t=new T.CanvasTexture(canvas);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=materials?.software?1:16;
  const refl=q.tile||q.heritage||q.white?.20:.10;
  const floorMat=new T.MeshPhongMaterial({
    map:t,shininess:q.tile||q.heritage||q.white?48:24,
    specular:q.tile||q.heritage||q.white?0x464037:0x26201a
  });
  if(materials?.dummyCube){
    floorMat.envMap=materials.dummyCube;
    floorMat.combine=T.MixOperation;
    floorMat.reflectivity=0;
  }
  const floor=new T.Mesh(paving(room),roomFloorMaterial(floorMat,materials?.uniforms));
  floor.userData.ownMat=true;
  room.floorMesh=floor;
  room.floorReflectivity=refl;
  return floor;
}

function dado(b,w,q){
  const classic=q.heritage||q.tile;
  if(q.vianna)b.panel(0,.622,.016,w,1.044,0xe5d1b3,S.marble,w/1.631,1.611);
  else if(q.tile)b.panel(0,.622,.016,w,1.044,0xffffff,q.heritage?S.rust:S.blue,w/1.211,.86);
  else{
    b.panel(0,.563,.011,w,1.046,q.wood);
    const count=Math.floor(w/(q.fast?.162:q.white?.742:.514));
    for(let i=0;i<count;i++){
      const x=w*((i+.5)/count-.5);
      b.box(x,.562,.026,w/count-.023,.97,.033,tint(q.wood,1.034+.058*Math.sin(i*1.52)));
    }
  }
  b.box(0,1.101,.043,w,.063,.078,q.trim);
  b.box(0,1.026,.041,w,.023,.05,classic?gold:tint(q.wood,.822));
  b.box(0,.093,.041,w,.161,.076,tint(q.wood,.674));
}

function gallery(b,w,H,q){
  const count=Math.max(2,Math.floor(w/2.697));
  const span=w/count;
  for(let i=0;i<count;i++){
    const X=((i+.5)/count-.5)*w;
    if(q.heritage){
      const R=span*.32;
      b.panel(X,1.805,.041,R*2,1.23,0x80969b,S.glass);
      b.panel(X,2.403,.042,R*2,.124,0xb5b39a);
      b.ell(X,2.398,.035,R,R*.577,.007,0x80959c,20,7);
      b.arc(X,2.417,.109,R,.076,.089,gold,20,R*.565);
      b.arc(X,2.417,.102,R+.078,.095,.134,q.wood,20,R*.565+.078);
      for(const s of [-1,1]){
        b.box(X+s*(R+.038),1.809,.098,.077,1.238,.11,gold);
        b.box(X+s*(R+.126),1.81,.071,.11,1.243,.11,q.wood);
      }
      b.box(X,1.193,.092,R*2+.287,.103,.119,q.wood);
      b.box(X,1.251,.111,R*2,.018,.116,gold);
      if(i%2===1)panorama(b,X,1.933,.151,R*1.719,1.023,q);
      else{
        b.ell(X,1.956,.138,.416,.417,.027,0x754028,16,6);
        b.arc(X,1.956,.171,.414,.027,.037,gold,21,.414,0,TAU);
        const monogram=/vianna/i.test(q.name)?'CV':/brasileira/i.test(q.name)?'AB':'FC';
        words(b,X,1.971,.184,.593,.273,monogram,0xffdb94,2);
      }
    }else if(q.fast){
      const c=i%2?q.base:q.accent;
      const ink=i%2?q.ink:q.base;
      b.box(X,2.024,.056,span*.831,1.317,.056,c);
      const text=i%3===0?q.name:i%3===1?'BOM APETITE':'BRAGA';
      words(b,X,2.166,.094,span*.702,.214,text,ink,i%3===0?q.font:1);
      const bar=span*.624;
      for(let k=0;k<7;k++)b.box(X+bar*((k+.5)/7-.5),1.727,.099,bar*.096,.152+Math.cos(k*1.31)*.101,.018,ink);
    }else if(q.asian){
      b.panel(X,1.993,.043,span*.56,1.413,0xf5dfb2,S.stucco);
      b.ell(X+.13,2.257,.051,.327,.327,.006,0xc63e29,18,8);
      for(let j=-1;j<=1;j++){
        b.beam([X-.234+j*.22,1.372,.073],[X-.453+j*.113,2.531,.073],.028,.017,0x384239);
        for(let k=0;k<5;k++)b.ell(X-.321+j*.136+.082*Math.cos(k*3),1.717+.172*k,.088,.109,.037,.011,0x597545,7,3);
      }
      for(const s of [-1,1])b.box(X,1.993+s*.724,.067,span*.619,.033,.059,q.trim);
    }else if(i%3===1&&!q.saga)chalk(b,X,1.939,.081,Math.min(span*.651,1.681),1.389,q);
    else panorama(b,X,1.969,.052,Math.min(span*.78,2.321),1.215,q);
    if(i>0){
      const x=X-span*.5;
      b.box(x,H*.5,.073,q.heritage?.223:.132,H,.128,q.wood);
      for(const y of [.217,H-.263])b.box(x,y,.086,q.heritage?.286:.18,.156,.148,q.trim);
    }
  }
}

function nameBoard(b,x,y,z,w,h,q){
  if(q.saga){
    brand(b,'saga',x,y,z+.055,1.238,.74,0x302525);
    return;
  }
  b.box(x,y,z,w,h,.064,q.base);
  frame(b,x,y,z+.04,w-.138,h-.131,q.accent,.017,.024);
  words(b,x,y+.087,z+.055,w-.511,h*.243,q.name,q.ink,q.font,2.6);
  words(b,x,y-h*.221,z+.056,w-.716,h*.069,q.belga?'FRANCESINHAS':q.pastry?'PASTELARIA':'BRAGA',q.accent,1,7.17);
}

// Lit cubbyholes with gift boxes, bottles and cake stands behind a glass wall.
function pastryCupboards(b,w,H,q){
  const N=Math.max(4,Math.round(w/.893)),W=(w-.2)/N;
  b.box(0,H*.5,.084,w,H,.173,0xe5d6b7);
  for(let i=0;i<N;i++){
    const x=(i+.5-N*.5)*W;
    b.panel(x,1.592,.179,W-.031,2.179,0xffffed,S.lamp);
    b.box(x-W*.5,H*.5,.229,.025,H,.279,0xb29d74);
    for(let j=0;j<5;j++){
      const Y=.486+j*.436;
      b.box(x,Y,.252,W,.026,.284,0xd3c2a0);
      b.box(x,Y-.013,.389,W,.019,.016,0x927c55);
      if((i+j)%3===1){
        for(let k=0;k<3;k++)bottle(b,x+(k-1)*.172,Y+.014,.269,i+j+k,1.21);
      }else if((i+j)%3===2){
        for(let k=0;k<2;k++){
          const X=x+(k-.5)*.331;
          b.box(X,Y+.091,.274,.261,.151,.164,k?0xa6b8bf:0xe6be97);
          b.box(X,Y+.17,.281,.284,.034,.178,ivory);
          b.box(X,Y+.105,.37,.036,.191,.011,gold);
          b.box(X,Y+.19,.284,.034,.011,.182,gold);
        }
      }else{
        b.cyl(x,Y+.107,.312,.153,.144,.171,0xa46b3a,11);
        b.cyl(x,Y+.201,.312,.157,.157,.028,ivory,11);
        b.cyl(x,Y+.251,.312,.14,.121,.093,0xd99c45,10);
      }
    }
    b.box(x,.246,.276,W-.012,.468,.206,ivory);
    b.box(x,H-.386,.277,W-.01,.752,.207,ivory);
  }
  b.pane(0,1.65,.406,w,2.13);
  nameBoard(b,0,2.176,.464,Math.min(w*.673,4.031),.874,q);
}

function bottleGallery(b,w,q){
  const count=Math.ceil(w/2.923),span=w/count;
  for(let i=0;i<count;i++){
    const x=((i+.5)/count-.5)*w;
    bottleShelf(b,x,1.452,.153,span-.073,2.352,6,q);
    b.box(x,2.691,.223,span-.041,.101,.379,0x90623a);
    b.box(x,.157,.206,span-.037,.251,.312,0x7d4a2c);
    b.box(x+span*.5,1.433,.275,.047,2.751,.108,chrome);
  }
}

function wall(b,w,H,q,service,back){
  b.panel(0,H*.5,-.002,w+.032,H,q.wall,S.stucco,w/2,H*.5);
  b.box(0,H-.111,.053,w,.211,.106,q.white?ivory:q.wood);
  b.box(0,H-.236,.072,w,.043,.144,q.trim);
  if(q.market){
    b.box(0,H-.737,.037,w,.781,.092,q.base);
    b.box(0,H-1.16,.038,w,.054,.096,q.accent);
    if(back&&q.big)words(b,0,H-.732,.093,w*.51,.398,q.name,q.ink,q.font);
    if(!back&&q.big)for(let i=-1;i<=1;i++)words(b,i*w*.313,H-.736,.096,w*.259,.259,
      ['FRESCOS','MERCEARIA','BEBIDAS'][i+1],q.ink,1,4.2);
    return;
  }
  if(service)return;
  if(back&&q.white){pastryCupboards(b,w,H,q);return}
  if(!back&&q.belga){bottleGallery(b,w,q);return}
  if(!back&&q.bira){biraWall(b,w,H);return}
  dado(b,w,q);
  if(back){
    const center=1.103*(Math.sign(q.side||0)*-1);
    nameBoard(b,center,2.104,.126,Math.min(w*.52,4.371),1.236,q);
    for(const s of [-1,1]){
      const x=center+s*w*.338;
      if(Math.abs(x)>w*.5-.668)continue;
      if(s>0)chalk(b,x,1.931,.129,1.133,1.337,q);
      else panorama(b,x,1.984,.061,1.633,1.149,q);
    }
  }else gallery(b,w,H,q);
}

function street(b,room){
  const {s,style:q,sizeX:X,daylight}=room;
  const centre={minho:'MINHO CENTER',bragaparque:'BRAGA PARQUE',nova:'NOVA ARCADA',market:'MERCADO MUNICIPAL'}[s.hub];
  const tone=centre?1:.31+.715*daylight;
  const light=c=>tint(c,tone);
  b.box(0,-.116,-5.985,62,.211,12.611,light(0xe4ddca),centre?S.marble:S.calçada,2.1);
  if(!centre&&!q.heritage&&!q.white)b.box(0,-.022,-5.944,61,.021,5,light(0x838388),S.asphalt);
  for(let i=-4;i<=4;i++){
    const x=i*6.63;
    const c=centre?0xe5ddce:[0xffead1,0xecc288,0xffedc4,0xc3dac9,0xf0c6b1][hash(q.seed,i)%5];
    b.box(x,6.136,-11.617,6.619,12.292,.627,light(c),S.stucco);
    for(let j=0;j<4;j++)b.box(x,3.54+j*2.797,-11.114,6.623,.206,.572,light(0xc9beaa),S.granite);
    for(let j=0;j<3;j++){
      const X=x+(j-1)*2.156;
      b.panel(X,1.52,-11.276,1.919,2.854,0xffffff,j===1?S.shopDoor:centre?S.gallery:S.shop);
      b.box(X+1.052,1.588,-10.874,.228,3.186,.821,light(0xcac0b1),S.granite);
      for(let k=0;k<3;k++){
        const Y=4.951+k*2.801;
        b.box(X,Y,-11.221,1.38,1.954,.196,light(0xe1ddce),S.granite);
        b.panel(X,Y,-11.12,1.121,1.741,light(0xffffff),S.sash);
        b.box(X,Y-.984,-10.963,1.52,.109,.561,light(0xe1dbcb));
        if((i+j+k)%2===0){
          b.box(X,Y-.239,-10.669,1.511,.043,.039,0x35312d);
          for(let l=-4;l<=4;l++)b.box(X+l*.172,Y-.541,-10.669,.017,.716,.03,0x3a3835);
        }
      }
    }
  }
  if(centre){
    b.box(0,4.918,-5,57,.124,11,ivory);
    b.box(0,2.932,-7.327,5.044,.773,.182,tint(q.base,.769));
    words(b,0,2.95,-7.215,4.59,.316,centre,ivory,1);
    for(let i=-4;i<=4;i++)b.box(i*2.644,4.812,-5,.196,.091,10.437,0xfffce4,S.lamp);
  }else if(q.white||q.heritage){
    for(let i=-3;i<=3;i++){
      const x=i*3.761;
      b.arc(x,2.062,-8.84,1.659,.211,.881,light(0xdec9ac),16,1.242);
      b.box(x+1.879,1.048,-8.84,.456,2.088,.885,light(0xcab8a3),S.granite);
      b.box(x+1.879,2.023,-8.84,.641,.194,1.053,light(0xcab8a3),S.granite);
      b.box(x,3.641,-8.84,3.781,.319,1.153,light(0xcab8a3),S.granite);
    }
  }
  if(!centre){
    for(const sign of [-1,1]){
      const x=sign*(X+.22);
      b.cyl(x,1.697,-2.576,.051,.092,3.38,steel,8);
      b.cyl(x,3.477,-2.576,.211,.093,.376,0xffdec0,6,S.lamp);
      b.cyl(x,3.725,-2.576,.011,.259,.196,steel,6);
      b.cyl(x+2,1.273,-2.689,.097,.141,2.512,light(0x60432f),8);
      b.ell(x+2,3.456,-2.689,1.624,1.731,1.688,light(0x6e8d44),8,5,.178);
      b.ell(x+1.247,3.211,-2.964,1.443,1.074,1.167,light(0x789949),8,5,.148);
    }
  }
  for(const sign of [-1,1])potPlant(b,-room.exit.x+sign*2.286,0,-1.056,1.513,light(0x8c644d));
}

function entry(b,room){
  if(room.style.saga)return sagaEntry(b,room);
  const {height:H,sizeX:X,style:q}=room;
  const x=-room.exit.x,w=q.market?2.553:2.141,h=2.471;
  const frameColor=q.heritage?q.wood:q.white?ivory:steel;
  street(b,room);
  b.box(0,(h+H)*.5,-.116,2*X,H-h,.26,q.wall,S.stucco);
  b.box(0,h,-.007,2*X,.132,.197,frameColor);
  b.box(0,H-.104,.026,2*X,.177,.238,q.wood);
  const mid=x;
  for(const s of [-1,1]){
    const L=mid+s*w*.5,R=s*(X-.217),span=Math.abs(R-L);
    const n=Math.max(1,Math.floor(span/1.26));
    b.box((L+R)*.5,.257,-.078,span,.525,.272,q.wall,S.stucco);
    b.box((L+R)*.5,.528,.003,span,.071,.149,frameColor);
    b.box((L+R)*.5,.108,.073,span,.213,.057,q.wood);
    for(let j=0;j<=n;j++){
      const X=L+s*j*span/n;
      b.box(X,1.515,-.019,.063,1.976,.137,frameColor);
      if(j===0)continue;
      b.pane(X-s*.5*span/n,1.517,-.008,span/n,1.904);
      if(q.heritage||q.white){
        b.box(X-s*.5*span/n,2.122,.017,span/n,.039,.096,q.trim);
        b.box(X-s*.5*span/n,2.269,.013,.024,.314,.058,q.trim);
      }
    }
    b.box(s*(X-.105),H*.5,-.035,.243,H,.341,q.wall,S.granite);
    b.box(mid+s*w*.494,h*.5,.018,.11,h,.217,frameColor);
    b.pane(mid+s*w*.246,h*.5,0,w*.5,h);
    b.box(mid+s*w*.25,.118,.007,w*.5,.187,.052,frameColor);
    b.box(mid+s*w*.25,1.106,.013,w*.5,.092,.057,q.base);
    b.box(mid+s*.116,1.124,.107,.041,.656,.049,q.trim);
    for(const y of [.862,1.391])b.box(mid+s*.115,y,.063,.029,.035,.075,q.trim);
  }
  b.box(mid,h*.5,.001,.044,h,.088,frameColor);
  b.box(mid,h+.174,.036,1.152,.282,.112,0x1b7950);
  words(b,mid,h+.171,.097,.948,.152,'SAÍDA',0xfffdf3,1,6);
}

function ceiling(b,room){
  const {sizeX:X,sizeZ:Z,width:w,depth:d,height:H,style:q}=room;
  const c=q.white?0xd4ac51:q.brasileira?0x719487:q.heritage?0xfff0d7:q.asian?0x69402f:q.belga?0xe6d4bb:0xf1eddf;
  b.box(0,H+.071,0,w+.124,.139,d+.12,c,S.stucco);
  if(q.big){
    for(let i=0;i<6;i++){
      const z=Z*((i+.5)/3-1);
      b.box(0,H-.172,z,w,.314,.141,0x8d9598);
      b.box(0,H-.313,z,w,.077,.384,0xe2e1d8);
    }
    for(const x of [-X+.822,X-.822]){
      b.box(x,H-.655,0,.313,.311,d,0x868885);
      for(let i=0;i<10;i++)b.box(x,H-.656,Z*((i+.5)/5-1),.341,.351,.067,chrome);
    }
  }
  if(q.market||q.belga){
    const rows=q.big?6:q.belga?2:3,Y=q.big?H-.629:H-.056;
    for(let i=0;i<rows;i++){
      const x=((i+.5)/rows-.5)*w;
      b.box(x,Y,0,.233,.094,d-.529,0xb5b6b1);
      b.box(x,Y-.056,0,.134,.021,d-.589,0xfff6df,S.lamp);
      if(q.big)for(const z of [-Z+.934,0,Z-.934])b.box(x,H-.319,z,.031,.684,.034,steel);
    }
    if(q.belga){
      for(const z of [-3.319,3.144]){
        b.box(0,H-.047,z,.936,.094,.938,0xf9ead2);
        for(let j=-4;j<=4;j++)b.box(0,H-.102,z+j*.063,.593,.018,.024,0x756559);
      }
    }
    return;
  }
  if(q.heritage||q.asian||q.tile&&!q.white){
    const n=Math.ceil(d/2.836);
    for(let i=0;i<n;i++)b.box(0,H-.072,d*((i+.5)/n-.5),w,.142,q.brasileira?.25:.118,q.brasileira?ivory:q.wood);
    if(q.heritage)for(const s of [-1,1]){
      b.box(X*.48*s,H-.052,0,q.brasileira?.241:.104,.104,d,q.brasileira?ivory:q.wood);
      b.box(X*.48*s,H-.106,0,.037,.018,d,gold);
    }
  }
  if(q.white){
    // Gilded central recess with a floral medallion.
    const C=q.gelato?0x4d9588:0x9c5a36;
    b.box(0,H-.052,0,2.491,.093,3.174,0xf7de9a);
    b.box(0,H-.103,0,2.334,.031,3.023,C);
    for(let i=0;i<16;i++)b.in(0,H-.13,0,i*TAU/16,()=>{
      b.ell(.639,0,0,.414,.021,.103,i%2?0xd9b552:0xe7985f,9,4);
      b.ell(.979,-.011,0,.072,.022,.059,ivory,7,4);
    });
    b.cyl(0,H-.154,0,.412,.398,.028,0x7f3930,18);
    b.cyl(0,H-.179,0,.268,.268,.024,0xeeca66,16);
  }else{
    for(const [x,z] of room.lights)pendant(b,x,z,H,Math.min(H-.61,q.heritage?2.426:2.196),q);
  }
  const n=Math.ceil(d/2.281);
  for(let i=0;i<n;i++)for(const s of [-1,1]){
    const x=s*(X-.928),z=((i+.5)/n-.5)*d;
    b.cyl(x,H-.018,z,.113,.113,.036,q.white?gold:steel,10);
    b.cyl(x,H-.042,z,.087,.089,.015,0xfff3cf,10,S.lamp);
  }
}

export function architecture(b,room){
  const {sizeX:X,sizeZ:Z,width:w,depth:d,height:H,style:q}=room;
  const service=room.parts.find(p=>p.kind==='service');
  const side=Math.sign(service.a);
  b.in(0,0,-Z,0,()=>wall(b,w,H,{...q,side},!side,true));
  for(const s of [-1,1])b.in(s*X,0,0,s*Math.PI*.5,()=>wall(b,d,H,q,side===s,false));
  b.in(0,0,Z,Math.PI,()=>entry(b,room));
  ceiling(b,room);
}

