import {clamp,dist2,inside,rng,TAU} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {building,horizontal,roofServices,slidingDoors,curtain,metal} from './modernkit.js';
import {parasol,planter,bollard} from './props.js';
import {ASPHALT,CONCRETE,CHANNEL,BIKE,KERB,SETTS} from '../world/paving.js';
import {both} from './architecture.js';

const iron=0x323838,white=0xf5f2e7,cream=0xfff0ce;
const grey=0x989893,wood=0x955734,night=0x263344;
function glass(b,x,w,y,H,style,detail){
  b.panel(x,y+H*.5,.135,w,H+.146,style.base);
  b.panel(x,y+H*.5,.146,w-.133,H,0xfffcf6,style.glass,1);
  if(!detail)return;
  b.box(x,y+.122,.19,w,.231,.124,tint(style.base,.864));
  b.box(x,y+H*.802,.182,w,.065,.11,style.base);
  if(w>1.91)b.box(x,y+H*.413,.18,.051,H*.793,.101,style.base);
  if(w>1.131){
    b.panel(x,y+H*.804,.252,w-.16,.015,style.accent);
    b.box(x,y-.01,.201,w+.073,.081,.176,style.accent);
  }
}
function banner(b,width,y,H,style,small=false){
  const W=width-.048;
  const {name,base,accent,ink,font}=style;
  const isTibias=name==='Tíbias de Braga';
  const face=small?.198:.306;
  const cap=small?.3:Math.min(.389,H*.113);
  const F=small?.612:.704;
  b.box(0,y,face/2,W,F,face,base);
  b.box(0,y+F*.5,face*.59,W+.082,.052,face*1.22,tint(base,1.31));
  if(isTibias){
    b.panel(0,y,face+.003,W-.218,F-.074,0x798795);
    for(let i=0;i<32;i++){
      const point=j=>[Math.cos(j*TAU/32)*2.422,y+Math.sin(j*TAU/32)*.299,face+.021];
      b.beam(point(i),point(i+1),.012,.013,0xfff1d8);
    }
  }else{
    b.panel(0,y-F*.437,face+.013,W-.072,.029,accent);
    for(let s of both)if(width>4.63){
      b.panel(s*(W*.5-.202),y,face+.013,.039,F*.553,accent);
      b.panel(s*(W*.5-.273),y,face+.013,.015,F*.493,accent);
    }
  }
  const title=name.length>34?name.slice(0,34)+'…':name;
  words(b,0,y+.016,face+.028,Math.min(W-.483,isTibias?4.02:7.94),cap,title,ink,font,style.brand?1.26:1.877);
}
function awning(b,y,W,D,style,stripes){
  const n=stripes?Math.max(3,Math.floor(W/.296)|1):1;
  for(let i=0;i<n;i++){
    const a=W*(i/n-.5),c=W*((i+1)/n-.5),col=i%2?white:style.base;
    const rise=Math.min(.48,D*.316);
    b.face([a,y-rise,D],[c,y-rise,D],[c,y,.232],[a,y,.232],col);
    b.panel((c+a)*.5,y-rise-.083,D,c-a,.184,tint(col,.927));
    if(i===n-1||!i){
      const x=i?c:a;
      b.tri([x,y,.235],[x,y-rise,D],[x,y-rise,.235],col);
      b.beam([x,y-.86,.218],[x,y-rise-.063,D-.034],.034,.036,iron);
    }
    b.panel((c+a)*.5,y-rise-.156,D+.011,c-a,.027,style.accent);
  }
  if(!stripes)words(b,0,y-Math.min(.48,D*.316)-.062,D+.031,W*.78,.088,style.name,style.ink,1,2.38);
}
function blade(b,u,y,style,pharmacy=false){
  b.box(u,y+.545,.591,.05,.058,.981,iron);
  b.box(u,y+.221,.217,.132,.846,.073,iron);
  b.beam([u,y+.512,.856],[u,y+.16,.214],.04,.04,iron);
  if(pharmacy){
    b.box(u,y,.981,.157,.754,.272,0x32dc78,S.lamp);
    b.box(u,y,.981,.166,.273,.757,0x32dc78,S.lamp);return;
  }
  b.box(u,y,.963,.109,.8,.754,style.base);
  b.box(u,y+.392,.963,.118,.023,.765,style.accent);
  b.box(u,y-.392,.963,.118,.023,.765,style.accent);
  for(let s of both)b.in(u+s*.063,y,.963,-s*Math.PI*.5,()=>{
    const monogram=style.name.replace(/^(Café |Pastelaria |Restaurante |Loja |de |A |O )/i,'').trim()[0]||'B';
    words(b,0,.045,.009,.531,.315,monogram.toUpperCase(),style.ink,style.font);
    b.panel(0,-.213,0,.398,.018,style.accent);
  });
}
function menuBoard(b,x,y,z,a=0){
  b.in(x,y,z,a,()=>{
    b.box(0,.616,0,.672,.896,.051,wood);
    b.panel(0,.612,.029,.582,.819,0xe9e3ce,S.chalk);
    b.box(0,1.061,0,.724,.045,.081,0x7d492c);
    for(let s of both){
      b.box(s*.305,.524,0,.049,1.064,.068,wood);
      b.beam([s*.305,1.018,-.015],[s*.305,-.04,-.471],.054,.049,wood);
    }
  });
}
export function cart(b,x,y,z,angle=0,col=0xb43b24){
  b.in(x,y,z,angle,()=>{
    b.box(0,.215,0,.477,.042,.742,metal);
    b.box(0,.51,0,.522,.04,.84,0x809293);
    for(let s of both){
      for(let v of [-.32,.32])b.ell(.203*s,.111,v,.053,.089,.092,iron,6,4);
      b.beam([.226*s,.131,.28],[.249*s,.987,.538],.042,.042,metal);
      b.box(s*.261,.767,0,.044,.036,.842,metal);
      for(let i=0;i<8;i++)b.box(s*.26,.644,i*.111-.385,.02,.277,.017,0x9ca49f);
      b.box(0,.757,s*.403,.546,.034,.034,metal);
    }
    b.box(0,.986,.534,.582,.061,.069,col);
  });
}
export function crate(b,x,y,z,index=0,fresh=true){
  b.in(x,y,z,0,()=>{
    const col=[0xf8af22,0xe7462c,0x9bba3b,0x723e64,0xd1a262][index%5];
    b.box(0,.142,0,.628,.284,.444,0x96673f);
    b.box(0,.284,0,.571,.021,.387,0x463626);
    for(let y of [.067,.164,.25])b.box(0,y,.225,.646,.069,.042,0xbd8b52);
    for(let s of both)b.box(s*.28,.135,.257,.042,.295,.024,0xcd925f);
    if(fresh)for(let q=0;q<10;q++)b.ell((q%5-2)*.103,.314+(q%3)*.016,q%2?.083:-.083,.076,.064,.076,col,5,3);
  });
}

function roomOutside(b,w,u,v,r){
  const [x,y,z]=b.xyz(u,0,v);
  if(w.blocked(x,z,r)||w.infra.openCut(x,z))return null;
  if(w.stores.query(x,z,r+.426).length)return null;
  if(w.points.query(x,z,r).some(o=>o.kind===0||o.kind===4||o.kind===1))return null;
  for(let a=0;a<6;a++){
    const X=x+Math.sin(a*TAU/6)*r,Z=z+Math.cos(a*TAU/6)*r;
    const mat=w.paving.typeAt(X,Z);
    if([ASPHALT,CONCRETE,BIKE,CHANNEL,SETTS,KERB].includes(mat)||w.hydro.at(X,Z))return null;
    if(Math.abs(w.floor(X,Z,null)-y)>.29)return null;
  }
  return w.floor(x,z,null)-y;
}
function trimTerrace(b,w,h,s,style,W,low){
  if(h?.id===446995764||h?.id===473728916)return; // hand-placed at the arch
  const side=style.seed%3===0?1:-1;
  const x=side*.344*W;
  let y=roomOutside(b,w,x,1.195,.336);
  if(y==null)return;
  if(style.market){
    if(low)return;
    for(let j=0;j<2;j++){
      const u=x-side*(j-.314)*.724;
      b.box(u,y+.316,.688,.694,.644,.519,0x71614a);
      crate(b,u,y+.637,.69,Math.abs(style.seed+j)%4);
    }
  }else{
    menuBoard(b,x,y,1.213,-.364*side);
    if(!low&&W>=4.69)planter(b,-x,.006,.492,style.seed,.51);
  }
  if(low||s.part!=null||s.proxy||!style.restaurant&&!style.cafe||W<6.07)return;
  if(h?.centre&&W<7.07)return;
  const u=-side*W*.297,v=2.646;
  const f=roomOutside(b,w,u,v,1.31);
  if(f!=null)parasol(b,u,f,v,style.seed%2===0?0xefe8d2:style.base,Math.min(1.404,W*.204));
}
function install(b,w,h,s,style,detail,low){
  const W=Math.max(1.1,s.width);
  const local=h?h.ground-b.oY:0;
  let max=local+(h?.height??3.388);
  const pitch=h&&h.height/h.floors||3.394;
  const H=s.compact?3.134:style.fast&&h?.store?3.377:clamp(Math.min(max-.135,Math.max(2.943,pitch+local-.148)),2.747,h?.store?4.084:3.446);
  const small=W<4.242,doorTop=H-(small?.607:.7);
  const trim=style.name==='Tíbias de Braga'?0xf6f1df:style.base;
  const isAuto=style.market&&W>5;
  const doorW=Math.min(W*.71,isAuto?3.844:W<3?1.232:1.742);
  const each=(W-doorW)*.5,delta=doorW*.5;
  b.box(0,(doorTop-.318)*.5,.047,W,.376+doorTop,.142,trim);
  if(isAuto)slidingDoors(b,0,.024,.141,doorW,Math.max(1.857,doorTop-.216),metal);
  else{
    b.panel(0,doorTop*.497,.149,doorW-.063,doorTop-.04,0xfff9f4,S.shopDoor);
    b.box(0,doorTop*.5,.161,.064,doorTop,.071,trim);
    b.box(0,.03,.277,doorW+.124,.083,.526,0xd4c6af,S.granite);
    b.box(0,doorTop*.79,.165,doorW,.068,.084,trim);
    if(detail)for(let a of both){
      b.box(a*.116,1.099,.25,.033,.462,.035,0xe6cc8d);
      for(let s of both)b.box(a*.116,1.1+s*.195,.2,.031,.038,.123,0xdcbc73);
    }
  }
  for(let sign of both){
    const n=Math.max(1,Math.round(each/2.046));
    const win=each/n;
    for(let i=0;i<n;i++){
      if(win>.522)glass(b,(delta+win*(i+.5))*sign,win-.028,.182,doorTop-.192,style,detail);
      if(detail)b.box((delta+win*i)*sign,(doorTop-.084)*.5,.173,.073,doorTop+.104,.165,trim);
    }
    b.box(sign*(W*.5-.044),(doorTop-.119)*.5,.148,.096,doorTop+.24,.181,trim);
  }
  if(!h?.store){
    if(isAuto)b.box(0,doorTop-.092,.103,W-.102,.236,.241,trim);
    banner(b,W,H-(small?.301:.337),H,style,small);
  }
  else{
    b.box(0,H-.38,.42,W+.48,.655,.996,0xd2cfc0);
    b.box(0,H-.393,.936,W+.449,.527,.082,style.base);
    words(b,0,H-.367,1.017,Math.min(6.361,W-.248),.25,'ENTRADA',white,0,6);
    for(let i=-1;i<=1;i++)b.box(i*W*.331,H-.725,.584,.943,.052,.283,0xffe6b3,S.lamp);
  }
  const arco=h?.id===446995764;
  if(!h?.store&&s.part==null&&W>3.32&&H>3.041&&!small){
    const cloth=arco||style.cafe||style.restaurant&&style.seed%3!==0||s.extra&&style.seed%3!==1;
    if(cloth){
      let stripe=style.seed%2===0&&!style.brand;
      awning(b,doorTop+.013,W-.085,arco?1.655:style.brand?1.234:1.071,style,stripe);
    }
  }
  if(!detail)return;
  if(!s.compact&&!h?.store&&W>=3.452&&(style.seed%3!==1||s.kind==='pharmacy')&&s.part==null)
    blade(b,-W*.5+.09,H+.125,style,s.kind==='pharmacy');
  if(style.isFood&&W>3.2&&!h?.store)trimTerrace(b,w,h,s,style,W,low);
}


function kiosk(b,w,s,style,lod){
  if(!s.compact){
    b.box(0,1.034,0,1.116,2.13,.176,style.base);
    b.panel(0,1.048,.09,1,.946,white,S.chalk);
    words(b,0,1.778,.106,1.006,.178,style.name,style.ink,style.font);
    b.box(0,2.102,.045,1.262,.136,.368,style.accent);
    return;
  }
  const W=s.width,D=s.depth;
  b.box(0,1.183,-D*.5,W,4.004,D,0xf5ebd7,S.stucco);
  b.box(0,3.246,-D*.5,W+.19,.174,D+.302,tint(style.base,.965));
  b.box(0,3.349,-D*.5,W+.239,.076,D+.358,style.accent);
  b.box(0,.153,-D*.5,W+.034,.462,D+.046,tint(style.base,.873));
  if(lod===0)for(let k of both){
    b.in(k*(W*.5-.128),0,-D*.5,-k*Math.PI*.5,()=>{
      const n=Math.max(1,Math.floor(D/2.144));
      for(let j=0;j<n;j++)
        glass(b,(j+.5-n*.5)*D/n,D/n-.22,.919,1.455,style,true);
    });
  }
}
function storeBrand(b,w,s,h,style,lod,low){
  const small=style.fast,top=h.height+h.ground-b.oY;
  const H=small?1.204:Math.min(1.913,top-4.47),W=s.width-.144;
  const u=small?Math.min(W,8.589):Math.min(W,14.143);
  const y=top-H*.605-.062;
  let col=style.base;
  const logo=style.name;
  if(logo==='MERCADONA'||logo==='Intermarché'||logo==='E.Leclerc')col=white;
  b.box(0,y,.226,u,H,.461,col);
  b.box(0,y-.493*H,.254,u+.111,.084,.524,style.accent);
  b.box(0,y+.501*H,.289,u+.12,.097,.625,style.accent);
  if(logo==='LIDL'||logo==='ALDI'){
    const c=logo==='LIDL'?0xffd031:0x1b6799;
    b.panel(0,y,.474,u-.162,.821*H,c);
    words(b,0,y,.506,Math.min(u-.327,6.972),H*.584,logo,logo==='LIDL'?0x0d4891:0xffffff,1,6.291);
    if(logo==='ALDI')b.box(0,y-.479*H,.489,u-.033,.062,.025,0xe68c3b);
  }else{
    words(b,0,y,.483,u-.416,H*.513,logo,col===white?style.base:style.ink,style.font,2.552);
  }
  if(lod>0)return;
  // Tubular posts and a trolley corral on an unoccupied portion of the apron.
  for(let k of both){
    for(let i=0;i<2;i++){
      const u=k*(2.524+1.822*i),dy=roomOutside(b,w,u,1.286,.211);
      if(dy!=null)bollard(b,u,dy,1.286);
    }
    const x=(W/2-1.339)*k,Y=roomOutside(b,w,x,2.61,1.23);
    if(Y==null)continue;
    if(small){
      if(!low)parasol(b,x,Y,2.62,style.base,1.437);
      continue;
    }
    b.in(x,Y,2.563,0,()=>{
      for(let i of both){
        for(let j of both)b.cyl(i*1.124,.463,j*.746,.036,.044,1.011,metal,6);
        b.box(i*1.124,.933,0,.058,.052,1.593,metal);
        b.box(i*1.124,.813,0,.071,.188,1.557,style.base);
        if(!low)for(let l=0;l<3;l++)cart(b,i*.474,.003,l*.333-.511,0,style.base);
      }
    });
    break;
  }
}

export function warehouse(b,w,h,lod,low){
  const {s,style}=h.store;
  const g=h.ground,height=h.height,small=style.fast;
  const warm=style.name==='BURGER KING'||style.name==='McDonald’s';
  const col=warm?0x544e42:/LIDL|ALDI/.test(style.name)?0xdddddc:0xe9e5d7;
  const skin=warm?0x764828:0xc8cacb,ink=style.base;
  building(b,w,h,g,height,col,{trim:ink,roof:0xaaa79f,tex:warm?S.brick:S.stone,
    face:(L,i,X,Z,A,inner,lo)=>{
      if(inner||lod===3)return;
      const front=Math.abs(Math.sin((A-s.a)*.5))<.32;
      const up=height-.492;
      b.panel(0,up,.066,L,.873,ink);
      b.panel(0,up-.479,.078,L,.127,style.accent);
      const base=w.height(X,Z)-g;
      b.panel(0,base+.433,.032,L,1.299,skin,S.stone,L/2,.624);
      if(L<4.6||lod>1)return;
      const main=Math.sin(s.a)*Math.sin(A)+Math.cos(s.a)*Math.cos(A);
      const distance=Math.hypot(X-s.tx,Z-s.tz);
      if(small||front||Math.abs(main)<.58&&L>14.1){
        const H=clamp(height-2.423-base,1.733,3.438);
        let N=clamp(Math.round(L/2.623),2,28);
        for(let j=0;j<N;j++){
          const a=(j+.5-N*.5)*L/N;
          const [x,y,z]=b.xyz(a,0,0);
          const d=w.floor(x-Math.sin(A)*.346,z+Math.cos(A)*.346,null)-g;
          if(front&&dist2(x,z,s.tx,s.tz)<(s.width*.5+.467)**2)continue;
          if(j%8===7||d>up-2.486||j>2&&!front&&j>N*.69&&!small)continue;
          const hh=Math.min(H,up-.722-d);
          b.panel(a,d+.266+hh*.5,.047,L/N-.061,hh,iron);
          b.panel(a,d+.273+hh*.5,.068,L/N-.155,hh-.102,tint(0x314654,1+.113*(j%3)),S.glass);
          b.panel(a,d+.337+hh*.64,.079,L/N-.071,.062,0xa7abaf);
          if(!lod)b.box(a,d+.276+hh,.123,L/N,.119,.321,skin);
        }
      }
      if(!lod&&L>9){
        const n=Math.floor(L/(warm?.504:2.55));
        for(let j=1;j<n;j++){
          let u=(j/n-.5)*L;
          let [x,y,z]=b.xyz(u,0,0);
          if(front&&dist2(x,z,s.tx,s.tz)<(s.width*.5+.336)**2)continue;
          if(warm&&j/n>.717)b.box(u,height*.465,.141,.129,height-.286,.268,0x936448);
          else if(!warm)b.panel(u,height*.491,.012,.052,height-1.007,0xb0a79b);
        }
      }
      if(main<.48&&L>=11.4&&height>4.25&&distance>6.04){
        const W=Math.min(13.71,L*.73);
        b.box(0,height-1.097,.136,W,1.792,.29,ink);
        words(b,0,height-1.035,.316,W-.564,.731,style.name,style.ink,style.font);
      }
    }
  });
  if(lod<2&&inside(h.x,h.z,h.rings))roofServices(b,h.x,g+height+.042,h.z,s.a,small?2:4);
}
export function* storefrontTileSteps(b,w,tx,tz,lod,low=false,levels=null,over=null){
  if(!w.stores)return;
  let done=0;
  for(let form of w.stores.at(tx,tz)){
    const {s,h,style}=form;
    if(h?.modelledDoor===s||s.extra&&h?.modelledOutlet===s.name)continue;
    // Use the owning building pack's level when available; kiosks and other
    // proxies fall back to the tile LOD.
    const d=h&&levels?.has(h)?levels.get(h):lod;
    if(d===3&&!s.compact||d===2&&!s.compact&&!h?.store)continue;
    const floor=w.floor(s.tx-Math.sin(s.a)*.494,s.tz+Math.cos(s.a)*.494,null);
    b.in(s.tx,floor,s.tz,s.a,()=>{
      if(s.proxy)kiosk(b,w,s,style,d);
      if(s.proxy&&!s.compact)return;
      if(d<2)install(b,w,h,s,style,d===0,low);
      if(h?.store?.s===s)storeBrand(b,w,s,h,style,d,low);
    });
    if(++done>=4&&over?.()){done=0;yield;}
  }
}
export function storefrontTile(b,w,tx,tz,lod,low=false,levels=null){
  for(const _ of storefrontTileSteps(b,w,tx,tz,lod,low,levels)){}
}

