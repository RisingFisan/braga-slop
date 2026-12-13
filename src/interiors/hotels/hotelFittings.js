import {tint} from '../../render/geometry.js';
import {TAU} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {painting} from './hotelArt.js';
import {cabinet,chrome,frame,ivory,pendant,steel} from '../interiorObjects.js';
import {espresso,plate} from '../interiorFood.js';
import {A,white,ink,stone,brass} from './hotelLayout.js';

// Soft bevels, piping and gently crowned tops distinguish upholstery from
// painted timber without requiring separate materials or mesh subdivisions.
export function cushion(b,x,y,z,w,h,d,c,rad=.057){
  const k=Math.min(rad,w*.16,d*.19),lip=Math.min(.042,h*.33);
  const ring=(Y,size)=>{
    const a=w*.5-size,f=d*.5-size,r=Math.max(.006,k-.36*size);
    return [[-a+r,-f],[a-r,-f],[a,-f+r],[a,f-r],[a-r,f],[-a+r,f],[-a,f-r],[-a,-f+r]]
      .map(([u,v])=>[x+u,y+Y,z+v]);
  };
  const bot=ring(-h*.5,k*.553),low=ring(-h*.5+lip,0),high=ring(h*.5-lip,0),top=ring(h*.5,k*.53);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    b.face(bot[i],low[i],low[j],bot[j],tint(c,.882));
    b.face(low[i],high[i],high[j],low[j],c);
    b.face(high[i],top[i],top[j],high[j],tint(c,1.039));
    b.tri(top[i],top[j],[x,y+h*.5+.011,z],c);
    b.tri(bot[i],bot[j],[x,y-h*.5,z],tint(c,.734));
  }
}

export function flowers(b,x,y,z,color,scale=1){
  b.copy('vase'+color,x,y,z,0,g=>{
    g.lathe(0,0,0,[[0,.079],[.042,.104],[.134,.115],[.212,.063],[.267,.067]],0xe9e5d7,11);
    for(const v of [.208,.239,.257])g.cyl(0,v,0,.07,.07,.012,color,11);
    for(let i=0;i<13;i++){
      const a=i*2.39,r=.136+.062*Math.cos(i*1.41),h=.523+.091*Math.sin(i*1.739);
      const p=[Math.cos(a)*r,h,Math.sin(a)*r];
      g.beam([.012,.21,-.019],p,.011,.013,0x346538);
      g.ell(p[0],h,p[2],.062,.076,.059,[0xb63145,0xf5c49c,0xf5e7cc,0xc96a78][i%4],7,4);
      g.ell(p[0]*.858,h-.093,p[2]*.858,.061,.084,.043,i%2?0x597939:0x375837,6,3);
    }
  },scale);
}

export function light(b,x,y,z,q,scale=1){
  b.copy('lamp',x,y,z,0,g=>{
    const col=q.heritage?brass:q.trim;
    g.cyl(0,.026,0,.14,.151,.052,col,14);
    g.cyl(0,.26,0,.018,.018,.423,col,9);
    if(q.heritage){
      g.lathe(0,0,0,[[.068,.07],[.15,.095],[.209,.077],[.274,.033],[.316,.05]],0x235381,11);
      g.cyl(0,.21,0,.072,.088,.061,ivory,11);
    }
    g.cyl(0,.529,0,.187,.241,.287,0xffdda8,15,S.lamp);
    g.cyl(0,.388,0,.241,.246,.027,col,15);
    g.cyl(0,.674,0,.191,.192,.023,col,15);
    g.ell(0,.698,0,.021,.029,.021,brass,7,4);
  },scale);
}

export function cases(b,x,y,z,w,d,h,color){
  cushion(b,x,y+h*.5,z,w,h,d,color);
  for(const s of [-1,1]){
    b.box(x+s*w*.343,y+h*.5,z,.042,h+.007,d+.008,tint(color,.654));
    b.box(x+s*w*.343,y+h*.543,z+d*.5+.008,.058,.063,.012,brass);
  }
  b.box(x,y+h*.57,z+d*.5+.007,w-.057,.023,.013,brass);
  b.box(x,y+h*.467,z+d*.5+.016,.167,.033,.031,ink);
  b.box(x+w*.144,y+h*.539,z+d*.5+.029,.066,.132,.007,ivory);
}

export function trolley(b,q){
  b.box(0,.177,0,1.02,.134,.678,brass);
  b.box(0,.243,0,.974,.044,.637,q.base);
  for(const sign of [-1,1]){
    for(const s of [-1,1]){
      const x=sign*.431,z=s*.269;
      b.ell(x,.086,z,.069,.086,.084,ink,8,5);
      b.box(x,.163,z,.062,.133,.071,chrome);
      b.cyl(x,.885,z,.023,.023,1.242,brass,9);
      b.beam([x,1.471,z],[x*.681,1.65,z*.815],.045,.047,brass);
      b.beam([x*.68,1.65,z*.815],[x*.236,1.779,0],.045,.047,brass);
      b.ell(x,1.496,z,.036,.037,.036,brass,7,4);
    }
    b.box(sign*.423,1.24,0,.029,.043,.561,brass);
  }
  b.box(0,1.784,0,.243,.052,.054,brass);
  b.ell(0,1.852,0,.061,.061,.061,brass,10,6);
  cases(b,0,.266,0,.734,.547,.337,0x293d54);
  cases(b,.018,.608,.017,.657,.467,.298,0x925432);
  cases(b,-.063,.904,-.037,.597,.383,.252,0xc48746);
}

export function seat(b,q,w,color){
  const chair=w<1.138,back=tint(color,.91);
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=s*(w*.5-.124),z=t*.343;
    b.cyl(x,.116,z,.036,.026,.228,q.trim,8);
    b.cyl(x,.036,z,.028,.027,.039,q.metal,8);
  }
  cushion(b,0,.241,0,w,.178,.917,back);
  cushion(b,0,.642,-.371,w,.659,.225,back);
  for(const s of [-1,1]){
    const u=s*(w*.5-.088);
    cushion(b,u,.497,.019,.182,.446,.866,color);
    b.box(u,.614,.453,.101,.017,.014,q.metal);
  }
  const n=chair?1:3,L=(w-.342)/n;
  for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*L;
    cushion(b,x,.392,.071,L-.013,.178,.737,tint(color,1.064));
    cushion(b,x,.694,-.186,L-.009,.504,.231,color);
    for(const s of [-1,1])b.ell(x+s*L*.236,.709,-.066,.018,.017,.011,tint(color,.715),7,3);
  }
  if(chair)return;
  for(const s of [-1,1])b.in(s*(w*.5-.426),0,.074,s*.37,()=>{
    cushion(b,0,.668,0,.442,.41,.178,s>0?q.accent:ivory);
    b.panel(0,.659,.092,.326,.293,white,S.blue,.46,.39);
    frame(b,0,.659,.091,.338,.306,q.metal,.015,.013);
  });
}

export function teaTable(b,p,q){
  const r=p.w*.454;
  b.cyl(0,.223,0,r*.58,r*.437,.411,tint(q.wood,.823),16);
  b.cyl(0,.034,0,r*.764,r*.845,.064,q.trim,16);
  b.cyl(0,.389,0,r,r-.021,.069,q.metal,19);
  b.cyl(0,.431,0,r,r,.033,ivory,19,S.marble);
  espresso(b,-.142,.449,.163);
  plate(b,.15,.447,.116,0,'nata');
  b.box(-.104,.458,-.145,.223,.022,.256,q.base);
  b.box(-.092,.469,-.145,.19,.007,.221,0xf3d89e);
  b.box(-.092,.474,-.097,.142,.006,.014,q.base);
  flowers(b,.148,.448,-.186,q.base,.628);
}

export function library(b,q,p){
  const n=7,w=p.w/n;
  b.box(0,.413,0,p.w,.819,.617,q.wood);
  b.box(0,.837,0,p.w+.027,.073,.693,ivory,S.marble);
  for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*w;
    cabinet(b,x,.443,.316,w-.018,.661,.043,q.wood,q.metal);
  }
  light(b,-1.481,.875,-.062,q,1.238);
  flowers(b,1.413,.875,-.048,q.base,1.361);
  for(let j=0;j<3;j++){
    const x=(j-1)*.52;
    b.box(x,.922,0,.384,.093,.356,q.trim);
    for(let i=0;i<4;i++){
      const z=-.125+i*.081,y=1.089+.058*(3-i);
      const c=[0x26546f,0x3c725c,0x924337,0xba7945][(i+j)%4];
      b.box(x,y-.054,z,.286,.276,.037,c);
      words(b,x,y+.042,z+.021,.25,.034,['BRAGA','MINHO','ROMANA'][j],ivory,1);
      b.box(x,y+.014,z+.021,.134,.007,.003,ivory);
    }
  }
  painting(b,0,2.088,-.191,3.019,1.384,q,p.x>0?0:2);
}

export function chandelier(b,q,h){
  const base=h-(q.heritage?.972:.669),n=q.heritage?12:9;
  b.in(0,0,5.934,0,()=>{
    b.cyl(0,h-.039,0,.364,.318,.08,q.metal,24);
    b.cyl(0,(base+h)*.5,0,.029,.029,h-base,q.metal,9);
    for(const [rad,y] of [[.85,base+.159],[.611,base-.043]]){
      const N=32;
      for(let j=0;j<N;j++){
        const point=i=>[rad*Math.cos(i*TAU/N),y,rad*Math.sin(i*TAU/N)];
        b.beam(point(j),point(j+1),.059,.063,q.metal);
        const a=point(j),c=point(j+1);a[1]-=.033;c[1]-=.033;
        b.beam(a,c,.033,.041,0xffdf98,S.lamp);
      }
    }
    for(let i=0;i<n;i++)b.in(0,0,0,TAU*i/n,()=>{
      if(i%3===0)b.beam([.151,h-.041,0],[.834,base+.156,0],.014,.016,q.metal);
      b.beam([.0,base,0],[.615,base-.04,0],.046,.044,q.metal);
      if(q.heritage){
        b.cyl(.854,base+.221,0,.081,.036,.098,brass,9);
        b.cyl(.854,base+.337,0,.046,.048,.161,0xffdfa1,9,S.lamp);
        b.ell(.854,base+.447,0,.026,.063,.026,ivory,7,4);
        b.ell(.613,base-.131,0,.041,.093,.041,0xf4deab,7,4);
      }else{
        b.cyl(.611,base-.151,0,.026,.026,.204,q.metal,8);
        b.ell(.611,base-.256,0,.059,.059,.059,ivory,8,4);
      }
    });
    b.ell(0,base-.033,0,.184,.146,.184,q.metal,12,6);
  });
}

export function emblem(b,x,y,z,r,c,q){
  b.arc(x,y,z,r,.032,.024,c,24,r,0,TAU);
  if(q.moon){
    b.ell(x-.093*r,y,z,r*.72,r*.73,.015,ivory,16,5);
    b.ell(x+.17*r,y+.108*r,z+.019,r*.661,r*.661,.015,q.base,16,5);
    b.ell(x+.176*r,y,z+.035,r*.257,r*.257,.009,c,10,5);
    return;
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8,point=(d,off)=>[x+r*d*Math.cos(a+off),y+r*d*Math.sin(a+off),z+.006];
    b.face(point(.194,0),point(.518,.287),point(.814,0),point(.518,-.287),i%2?c:ivory);
  }
  b.ell(x,y,z+.014,r*.143,r*.143,.009,c,9,4);
}

export function frontDesk(b,h){
  const q=h.style,top=1.126,H=h.height;
  const y=q.palace?2.537:q.heritage?2.472:2.361;
  b.in(0,0,A+.114,0,()=>{
    b.box(0,H*.5,.035,5.668,H,.071,q.base);
    if(q.heritage){
      for(const s of [-1,1]){
        b.box(s*2.821,H*.436,.154,.172,H*.864,.294,stone,S.granite);
        b.box(s*2.826,.25,.19,.261,.494,.36,0xc0ad8e);
        b.box(s*2.826,H*.858,.19,.314,.215,.381,0xd3c0a3);
      }
    }else{
      for(let i=-21;i<=21;i++)b.box(i*.13,H*.5,.094,.069,H,.093,tint(q.wood,1+.054*Math.sin(i)));
    }
    b.box(0,y+.064,.181,5.291,1.341,.152,q.base);
    frame(b,0,y+.066,.267,5.187,1.26,q.metal,.024,.021);
    frame(b,0,y+.067,.265,5.09,1.16,q.accent,.012,.014);
    emblem(b,0,y+.344,.285,.144,q.accent,q);
    words(b,0,y-.006,.292,4.658,.241,q.name,q.heritage?0xffe6be:white,q.font,2.1);
    words(b,0,y-.322,.299,3.349,.082,'BRAGA  ·  PORTUGAL',q.accent,1,7.23);
    for(const s of [-1,1]){
      const x=1.903*s;
      b.box(x,1.369,.167,1.127,.701,.199,q.trim);
      for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
        const X=x+i*.216,Y=1.163+j*.211;
        b.box(X,Y,.264,.198,.192,.076,q.wood);
        b.box(X,Y,.308,.112,.053,.017,brass);
        b.box(X,Y,.319,.082,.026,.008,ivory);
        if((i+j)%3!==1){
          b.box(X+.036,Y-.061,.331,.016,.081,.013,chrome);
          b.ell(X+.035,Y-.089,.337,.027,.039,.013,q.base,7,3);
        }
      }
      const u=s*5.936;
      b.box(u,2.593,.142,1.956,.358,.081,q.base);
      const arrow=s>0?'QUARTOS  02 · 03':'QUARTOS  01 · 02';
      words(b,u,2.602,.191,1.781,.125,arrow,ivory,1);
      b.box(u,2.426,.189,1.939,.021,.015,q.metal);
      if(q.heritage)for(const side of [-1,1]){
        b.box(u+side*.748,2.566+(H-2.54)*.5,.117,.016,H-2.569,.019,q.metal);
      }else b.box(u,2.856,.078,1.923,.236,.214,tint(q.trim,.793));
    }
    b.box(0,.485,.221,5.46,.965,.443,q.wood);
    b.box(0,.949,.238,5.572,.083,.466,ivory,S.marble);
    for(let i=-1;i<=1;i++)cabinet(b,i*1.666,.494,.442,1.625,.678,.047,q.wood,q.metal);
  });
  const w=5.386;
  b.in(0,0,3.188,0,()=>{
    b.box(0,.554,0,w,1.062,.748,q.wood);
    b.box(0,.091,.012,w+.055,.176,.789,q.trim);
    for(let i=0;i<43;i++){
      const x=w*((i+.5)/43-.5);
      b.box(x,.587,.397,w/43-.023,.817,.066,tint(q.wood,1.057+.066*Math.sin(1.712*i)));
    }
    b.box(0,1.001,.037,w+.091,.057,.809,q.metal);
    b.box(0,1.08,-.003,w+.139,.092,.872,white,S.marble);
    b.box(0,.969,.435,w,.019,.014,0xffd5a3,S.lamp);
    b.box(0,.585,.443,2.94,.584,.071,q.base);
    frame(b,0,.585,.488,2.834,.498,q.metal,.019,.017);
    words(b,0,.603,.505,2.468,.197,'RECEÇÃO',ivory,1,5.94);
    light(b,-2.115,top,-.08,q,1.153);
    flowers(b,2.118,top,-.059,q.base,1.303);
    // Concierge bell, booking folio, pen and key card.
    const u=.875;
    b.cyl(u,top+.018,.161,.109,.117,.037,ink,18);
    b.ell(u,top+.041,.161,.093,.083,.093,q.metal,16,6);
    b.cyl(u,top+.132,.161,.011,.011,.046,chrome,9);
    b.cyl(u,top+.157,.161,.027,.027,.012,q.metal,11);
    b.in(.197,top,.046,-.186,()=>{
      b.box(0,.016,0,.475,.033,.357,0x793d2b);
      for(const sign of [-1,1]){
        b.box(.109*sign,.036,0,.211,.024,.321,ivory);
        for(let i=0;i<8;i++)b.box(.116*sign,.049,-.129+i*.023,.142,.002,.003,0x848682);
      }
      b.box(.236,.043,.019,.016,.016,.177,ink);
      b.box(.236,.043,.098,.017,.017,.029,brass);
    });
    b.box(-.321,top+.006,.181,.178,.011,.108,q.base);
    b.box(-.321,top+.012,.21,.172,.003,.018,brass);
    // Thin reception monitor and contactless payment terminal.
    b.box(-.858,top+.018,-.133,.399,.036,.241,ink);
    b.box(-.858,top+.147,-.191,.046,.263,.077,steel);
    b.box(-.858,top+.312,-.163,.581,.342,.053,0x252938);
    emblem(b,-.858,top+.316,-.131,.044,q.accent,q);
    b.box(-.858,top+.047,.121,.186,.094,.196,steel);
    b.box(-.858,top+.096,.097,.128,.004,.093,0x8dbfb6,S.lamp);
    b.box(1.383,top+.117,-.063,.416,.214,.052,q.base);
    words(b,1.383,top+.162,-.032,.367,.046,'BRAGA',ivory,1);
    words(b,1.383,top+.09,-.032,.377,.032,'BEM-VINDO',q.accent,1);
  });
  for(const x of [-1.829,1.829])pendant(b,x,2.89,H,2.638,q);
}
