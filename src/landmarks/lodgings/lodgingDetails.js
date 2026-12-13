// Details are built in the same frame as the surveyed hotel threshold.
// Local +Z points into the street. Keep the centre line clear at all times.
import {S} from '../../render/surfaces.js';
import {tint} from '../../render/geometry.js';
import {words} from '../../render/lettering.js';
import {both} from '../../scenery/architecture.js';
import {clamp} from '../../core/math.js';

export const ink=0x202c32,gold=0xd4ac62,cream=0xffefc9,pearl=0xf5f2e8,
  glass=0x405e6b,silver=0x999e9b,slate=0x57524b,iron=0x313533,granite=0xb3a693;
const PI=Math.PI;

export function threshold(w,s){
  return w.floor(s.tx-Math.sin(s.a)*.453,s.tz+Math.cos(s.a)*.453,null);
}
export function approach(w,s,h){
  const y=threshold(w,s),p=(s.part!=null?h?.parts?.[s.part]:h?.rings)?.[0];
  const C=Math.cos(s.a),S=Math.sin(s.a);
  const x=i=>(p[i]-s.tx)*C+(p[i+1]-s.tz)*S;
  const edge=s.edge,valid=p&&edge>=0&&edge<p.length;
  const left=valid?x(edge):-s.width*.5,right=valid?x((edge+p.length-2)%p.length):s.width*.5;
  const floor=(u,z=.52)=>w.floor(s.tx+C*u-S*z,s.tz+S*u+C*z,null)-y;
  const width=Math.min(s.width,2*Math.min(-left,right)-.08);
  const H=h?h.height+h.ground-y:4.35;
  return {s,h,y,H,left,right,width:Math.max(2.2,width),floor};
}
export function boxTree(b,x,y,z,planter=slate,flowers=false){
  const start=b.tex.length;
  b.cyl(x,y+.242,z,.298,.205,.604,planter,9);
  b.cyl(x,y+.566,z,.313,.311,.086,tint(planter,1.26),9);
  b.cyl(x,y+.615,z,.268,.268,.026,0x443832,9);
  b.cyl(x,y+.814,z,.027,.049,.429,0x6a4830,6);
  b.ell(x,y+1.178,z,.389,.39,.353,0x32552c,8,5,.25);
  b.ell(x,y+1.308,z,.351,.333,.33,0x4c7339,8,4,.162);
  if(flowers)for(let i=0;i<5;i++){
    const a=PI*.23+i*.586;
    b.ell(x+.337*Math.cos(a),y+1.298+.101*Math.cos(a*7),z+.331*Math.sin(a),.064,.066,.059,i%2?0xdc545e:0xf9b3a5,5,3);
  }
  b.cutaway(start);
}

export function wallLamp(b,x,y,z,metal=iron){
  b.box(x,y,z,.111,.254,.213,metal);
  b.box(x,y+.02,z+.135,.14,.399,.132,0xffdca3,S.lamp);
  for(const a of both){
    b.box(x,y+.02+a*.203,z+.133,.19,.055,.197,metal);
    b.box(x+a*.072,y+.02,z+.197,.02,.372,.03,metal);
  }
}
export function stars(b,x,y,z,n,d=.078,color=gold){
  const count=Number.parseInt(n,10);
  if(!(count>0&&count<=5))return;
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)*.5)*d*2.54;
    const pos=(k,r)=>[u+Math.sin(k*PI/5)*r*d,y+Math.cos(k*PI/5)*r*d,z];
    for(let k=0;k<10;k+=2){
      b.tri(pos(k-1,.46),pos(k+1,.46),pos(k,1),color);
      b.tri(pos(k-1,.46),[u,y,z],pos(k+1,.46),color);
    }
  }
}
export function plaque(b,x,y,z,s,color=ink,trim=gold){
  b.box(x,y,z,.594,.738,.084,trim);
  b.panel(x,y,z+.046,.54,.678,color);
  const h=Number.parseInt(s.stars,10)>0;
  words(b,x,y+.104,z+.06,.454,.284,s.type==='motel'?'M':'H',cream,2);
  if(h)stars(b,x,y-.118,z+.055,s.stars,.036,trim);
  words(b,x,y-(h?.232:.16),z+.061,.458,.047,s.type==='motel'?'MOTEL':'HOTEL',pearl,1,5);
}
export function blade(b,x,y,z,color=ink,letters='H',trim=gold){
  const width=.862,length=letters.length*.44+.384;
  for(const a of both){
    b.box(x,y+a*(length*.5-.107),z+.411,.066,.073,.737,iron);
    b.box(x,y+a*(length*.5-.107),z+.035,.124,.173,.089,iron);
  }
  b.box(x,y,z+.978,.163,length,width,trim);
  for(const a of both)b.in(x+.082*a,y,z+.978,-PI*.5*a,()=>{
    b.panel(0,0,.009,width-.049,length-.06,color);
    const step=(length-.278)/letters.length;
    for(let i=0;i<letters.length;i++){
      words(b,0,((letters.length-1)*.5-i)*step,.023,width-.137,letters.length===1?.43:.314,
        letters[i],cream,letters.length===1?2:1);
    }
  });
}
export function canopy(b,x,y,z,width,depth,base,trim=gold,thickness=.207){
  const H=thickness*.5;
  b.box(x,y,z+depth*.5,width,thickness,depth,base);
  b.box(x,y+H,z+depth*.5,width+.118,.04,depth+.07,tint(base,1.29));
  b.box(x,y-H,z+depth*.5,width+.034,.023,depth+.018,trim);
  b.box(x,y-H-.017,z+depth*.5,width-.147,.033,depth-.154,tint(base,.747));
  const n=Math.max(2,Math.round(width/1.49));
  for(let i=0;i<n;i++)b.panel(x+(i-(n-1)*.5)*width/n,y-H*.5,z+depth+.009,.067,.028,0xffeed4,S.lamp);
  for(const sign of both){
    b.box(x,y-H-.041,z+depth*(.51+sign*.262),width-.403,.025,.054,cream,S.lamp);
    const u=x+sign*(width*.5-.493);
    b.beam([u,y+depth*.514,z],[u,y+H*.813,z+depth*.827],.034,.042,trim);
  }
}
export function lobbyGlass(b,x,y,z,width,H,col,frame=gold){
  // Dark glass, brushed metal handles, a broad transom and an interior
  // band. The two leaves meet on the service coordinate.
  b.box(x,y+(H-.204)*.5,z,width+.156,H+.322,.139,col);
  const w=width*.5;
  for(const sign of both){
    const u=x+sign*w*.5;
    b.panel(u,y+H*.49,z+.078,w-.056,H-.171,glass,S.glass,sign,1);
    b.panel(u,y+H*.493,z+.093,w-.056,H-.192,0xd4c3a9,S.shopDoor,sign,1);
    b.box(u,y+.129,z+.121,w-.033,.167,.036,col);
    b.panel(u,y+1.239,z+.109,w-.046,.058,cream);
    b.panel(u,y+1.163,z+.109,w-.046,.019,cream);
    b.box(x+.139*sign,y+1.135,z+.186,.035,.67,.053,frame);
    for(const n of both)b.box(x+.139*sign,y+1.135+.281*n,z+.137,.043,.037,.091,frame);
  }
  b.box(x,y+H*.499,z+.094,.067,H,.079,col);
  b.box(x,y+H*.831,z+.114,width+.051,.077,.093,col);
  b.box(x,y+H+.017,z+.096,width+.232,.113,.171,frame);
  b.box(x,y+H-.047,z+.17,width,.025,.045,0xffe6bf,S.lamp);
  b.box(x,y-.05,z+.126,width+.263,.185,.443,granite,S.granite);
}
export function pane(b,x,bottom,z,W,H,frame=iron){
  const y=bottom+H*.5;
  b.panel(x,y,z,W+.073,H+.052,frame);
  b.panel(x,y,z+.017,W-.121,H-.139,0x5c7480,S.glass);
  b.panel(x,bottom+H*.815,z+.033,W,.048,frame);
  if(W>1.81)b.panel(x,y,z+.034,.051,H,frame);
}
export function sash(b,x,y,z,w,h,stone=granite,trim=iron,dark=false){
  b.panel(x+.044,y-.048,z+.012,w+.475,h+.414,tint(stone,.693));
  b.panel(x,y,z+.026,w+.387,h+.367,stone,S.granite);
  b.panel(x,y,z+.041,w+.143,h+.142,trim);
  b.panel(x,y,z+.059,w,h,dark?0xb7b8ab:0xfef5e8,dark?S.darkWindow:S.sash);
  b.panel(x,y,z+.073,.049,h,trim);
  b.panel(x,y+h*.192,z+.074,w,.053,trim);
  b.box(x,y+h*.5+.17,z+.078,w+.539,.163,.189,tint(stone,1.076));
  b.box(x,y-h*.5-.131,z+.105,w+.499,.14,.244,stone);
}
export function grille(b,x,y,z,width,deep=.486,c=iron){
  b.box(x,y-.056,z+deep*.5,width+.132,.185,deep+.044,granite,S.granite);
  b.box(x,y+.884,z+deep,width,.047,.061,c);
  b.panel(x,y+.136,z+deep,width,.062,c);
  b.panel(x,y+.637,z+deep,width,.031,c);
  const n=Math.max(4,Math.round(width/.128));
  for(let i=1;i<n;i++){
    const u=x+(i/n-.5)*width;
    b.panel(u,y+.449,z+deep+.009,.026,.847,c);
    if(!(i%2))b.panel(u,y+.511,z+deep+.011,.059,.137,c);
  }
  for(const a of both){
    b.box(x+a*width*.5,y+.462,z+deep,.043,.901,.047,c);
    b.box(x+a*width*.5,y+.882,z+deep*.5,.041,.045,deep,c);
  }
}
export function hotelSign(b,x,y,z,width,H,name,color=ink,trim=gold,font=2,textColor=cream){
  b.box(x,y,z,width,H,.103,trim);
  b.panel(x,y,z+.061,width-.083,H-.081,color);
  b.panel(x,y-H*.369,z+.063,width-.181,.013,tint(trim,.747));
  words(b,x,y+.019,z+.077,width-.32,H*.466,name,textColor,font,2.127);
}

const shades=[0x304341,0x72393c,0x2d3948,0x44352c,0x5d5036,0x224557];
export function ordinary(b,f){
  const {s,h,H,width:W,floor}=f;
  const modern=/joão xxi|bom sucesso|são nicolau|dom vilas|basic|palatial|lince|flag hotel|bragatruthotel/i.test(s.name);
  const tone=/basic/i.test(s.name)?0x384459:/flag hotel/i.test(s.name)?0x95313a:shades[(h?.seed||0)%shades.length];
  const trim=modern?silver:gold;
  const Y=clamp(H*.91,2.761,h?.parts?3.856:3.333),steel=modern?ink:tone;
  const w=clamp(W*.302,1.648,2.413),entry=w*.5+.198;
  const curtained=!modern&&(h?.seed%3!==0);
  b.box(0,Y*.409,.102,W-.023,Y*1.122,.224,modern?0x77726c:0xc2b295,modern?S.limestone:S.ashlar,2.117);
  lobbyGlass(b,0,0,.253,w,Y-.631,steel,trim);
  for(const sign of both){
    const available=W*.489-entry;
    const count=Math.floor(available/1.258);
    for(let i=0;i<count;i++){
      const u=sign*(entry+available*(i+.5)/count);
      const lo=floor(u);
      const height=Y-.869-lo;
      if(height<.973)continue;
      const wide=available/count-.153;
      if(curtained&&height>1.75){
        b.panel(u,lo+.133+height*.5,.252,wide,height,steel);
        b.panel(u,lo+.23+height*.5,.267,wide-.123,height-.359,pearl,S.sash);
        b.box(u,lo+.081+height*.217,.294,wide-.05,height*.45,.129,steel);
        b.panel(u,lo+.069+height*.224,.367,wide-.208,height*.342,tint(steel,1.327));
        b.panel(u,lo+.046+height*.773,.277,.054,height*.432,steel);
      }else{
        pane(b,u,lo+.093,.239,wide,height,steel);
        if(modern&&wide>1.36){
          for(let k=0;k<2;k++)b.panel(u,lo+1.037+k*.071,.296,wide-.061,.028,0xbbc5c6);
        }
      }
      b.box(u,lo+.098,.243,available/count-.051,.198,.293,steel);
    }
    const u=(entry-.074)*sign;
    b.box(u,Y*.381,.263,.213,Y*.901,.161,modern?silver:granite,S.stone);
    wallLamp(b,u,1.917,.421,steel);
    if(W>7.523&&!h?.parts)boxTree(b,sign*(entry+.796),floor(sign*(entry+.796),.743),.693,steel,!modern);
  }
  const big=W>5.621;
  const canopyWidth=Math.min(W-.086,Math.max(w+.879,W*.737));
  hotelSign(b,0,Y-.251,.307,W+.031,.634,s.name,tone,trim,modern?1:2);
  if(big){
    canopy(b,0,Y-.666,.259,canopyWidth,modern?1.324:1.101,tone,trim,.129);
    const tall=H>7.862&&!h?.parts;
    blade(b,-W*.478,tall?4.913:Math.max(3.018,Y-.067),.199,tone,tall?'HOTEL':'H',trim);
    plaque(b,W*.406,1.579,.352,s,tone,trim);
  }
}

