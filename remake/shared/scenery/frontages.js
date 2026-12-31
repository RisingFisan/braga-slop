import {tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {UV_SCALE} from '../render/scale.js';
import {TAU,clamp,dist2,hash,choose,rng} from '../core/math.js';
import {words} from '../render/lettering.js';

export function frontOnRoad(b,w,style,L,h){
  const max=h.centre?15:Math.min(25,L*.29+13);
  const x=b.oX,z=b.oZ;
  const near=w.nearestRoad(x-b.sn*3,z+b.cs*3,{maxKind:6,limit:max});
  if(!near)return false;
  const dx=near.x-x,dz=near.z-z;
  const normal=-dx*b.sn+dz*b.cs;
  if(normal<.4||normal<Math.hypot(dx,dz)*.468)return false;
  if(normal>5.1&&w.blocked(x-b.sn*3.48,z+b.cs*3.48,.133))return false;
  return true;
}

// Unmapped shopfronts carry no lettering: the real businesses are rendered
// from the packed directory (retail.js livery). A plain sign fascias with
// small trim ornaments avoids inventing names on generic buildings.
export function storeSign(b,id,y,width,col){
  if(width>5.739){
    for(let s of [-1,1]){
      b.panel(s*(width*.5-.454),y,.287,.058,.324,0xbfa075);
      b.panel(s*(width*.5-.57),y,.287,.031,.256,0xbfa075);
    }
  }
  if(id%3===0){
    const w=Math.min(1.32,width*.28);
    b.panel(0,y,.289,w,.035,tint(col,1.55));
  }
}
function airConditioner(b,x,y) {
  b.box(x,y,.228,.674,.417,.412,0xe3e1d7);
  b.box(x+.24,y,.451,.151,.323,.052,0xbabcd0);
  for(let i=0;i<6;i++)b.panel(x+.24,y-.134+i*.053,.481,.114,.019,0x737670);
  for(let i=0;i<16;i++){
    const pt=t=>[x-.061+Math.sin(t*TAU/16)*.176,y+Math.cos(t*TAU/16)*.176,.449];
    b.tri([x-.061,y,.449],pt(i),pt(i+1),0x6a6f6b);
  }
  for(let i=-3;i<4;i++){
    const s=(1-i*i*.073)*.32;
    b.panel(x-.061,y+.042*i,.456,s,.013,0xd3d2c7);
    b.panel(x-.061+.042*i,y,.456,.013,s,0xd3d2c7);
  }
  b.panel(x-.061,y,.473,.077,.077,0xe4ddca);
  b.beam([x+.292,y-.12,.071],[x+.443,y-.436,.067],.079,.054,0xb7b2a7);
}
function loggia(b,x,y,ww,kind,style,lod,seed){
  const detail=!lod&&!style.low;
  const wide=kind===2||kind===5;
  const mix=kind===1;
  const cap=style.trim;
  const D=kind===3?.675:kind===4?.271:wide?1.163:.852;
  const width=ww-(wide?.013:.265);
  const frame=style.green;
  if(!lod)b.box(x,y-.07,D*.479,width+.078,.198,D+.16,cap,S.stucco);
  else b.panel(x,y-.053,D,width,.206,cap);
  const h=kind===3?.38:mix?.117:.248;
  const rail=tint(cap,.9);
  if(h>.2)b.panel(x,y+h*.5,D,width,h,kind===3?style.soffit:rail);
  if(kind===1||kind===4||kind===2){
    b.panel(x,y+.535,D,width-.053,.812,kind!==1?0x627d8b:0x859799,S.glass,2.1,1);
    const n=Math.max(2,Math.round(ww/1.26));
    if(detail)for(let k=1;k<n;k++)b.panel(x+width*(k/n-.5),y+.533,D+.009,.024,.809,0xd9e1df);
  }else if(kind===5){
    b.panel(x,y+.49,D,width-.031,.703,style.trim,S.stucco);
    if(!lod)b.panel(x,y+.871,D,width,.068,style.soffit);
  }else{
    if(!lod){
      for(let j=0;j<4;j++)b.panel(x,y+.419+j*.146,D,width,.038,frame);
      const n=Math.max(2,Math.round(width/.43));
      for(let i=1;i<n;i++)b.panel(x+width*(i/n-.5),y+.644,D+.014,.032,.701,frame);
    }else b.panel(x,y+.671,D,width,.052,frame);
  }
  b.panel(x,y+1.013,D+.016,width,.065,frame);
  if(!detail)return;
  for(let s of [-1,1]){
    let u=x+s*(width*.5-.018);
    b.box(u,y+.511,D,.041,1.04,.05,frame);
    if(!wide){
      b.box(u,y+.52,D*.5,.035,.914,D,style.trim);
      b.box(u,y+1.017,D*.5,.05,.058,D,frame);
    }
  }
  if(seed<.12&&width>=2.224&&D>.43){
    const u=x+width*.143;
    b.box(u,y+.933,D+.018,.665,.175,.245,0xb05e39);
    for(let i=-2;i<=2;i++){
      let v=u+.117*i;
      b.ell(v,y+1.078,D+.024,.106,.157,.13,i%2?0x486933:0x5c8436,5,3);
      if(i%2)b.ell(v,y+1.142,D+.138,.095,.082,.078,0xea4556,5,3);
    }
  }
}
function blinds(b,u,y,W,H,grade,col,detail){
  const h=H*grade;
  b.panel(u,y+(H-h)*.5,.146,W,h,col);
  if(!detail)return;
  b.panel(u,y+H*.5-h,.15,W,.042,0x686767);
  const n=Math.ceil(h/.096);
  for(let i=1;i<n;i++)b.panel(u,y+H*.5-h*i/n,.149,W,.013,tint(col,.787));
}
function glassDoor(b,x,y,width,h,col,level){
  b.panel(x,y+h*.5,.08,width,h,col);
  b.panel(x,y+h*.5,.098,width-.142,h-.22,0x2d3f48,S.glass,1,1);
  b.panel(x,y+h*.5,.127,.072,h,col);
  b.panel(x,y+h-.48,.126,width-.10,.057,col);
  for(let s of [-1,1]){
    b.box(x+.132*s,y+1.087,.14,.037,.521,.098,0xc0c1b6);
    b.panel(x+width*.251*s,y+1.461,.133,.373,.046,0xe4e4cb);
  }
  if(level>0)return;
  b.box(x,y+.019,.204,width+.19,.077,.497,0xc1aa91,S.ashlar);
  b.box(x,y+h+.09,.246,width+.325,.133,.59,0xc5c4ba,S.stone);
}
export function apartmentFace(b,w,h,style,L,lod,ground,outer,i,baseShop,front){
  const {color,trim,green:frame,soffit}=style;
  const seed=hash(h.seed,112+i*7);
  const r=rng(seed);
  const k=style.gallery;
  const H=h.height,H0=H+ground,rows=h.floors;
  const low=style.low;
  const pitched=H/rows;
  const pad=k===1||k===4?.34:.566;
  const n=clamp(Math.round((L-pad*2)/(k===4?3.74:k===0?3.143:3.446)),1,20);
  let bay=(L-pad*2)/n;
  const pane=Math.min(bay*.74,k===4?2.672:2.259);
  if(L<2.64||!outer||bay<1.28||rows<1)return;
  const high=k===1||k===2||k===5;
  const line=k===2||k===5||k===3;
  const dark=k===1||k===4||k===3;
  const steel=0x505150;
  const frontage=front||L>9&&r()>.426;
  const detail=lod===0&&!low;
  if(lod<2){
    if(!h.parts&&!baseShop){
      b.panel(0,pitched*.479-1,.019,L-.01,pitched+.006+2,tint(k>2?soffit:color,.851),k===3?S.brick:S.ashlar,L/UV_SCALE.ashlar.u,(pitched+.006+2)/UV_SCALE.ashlar.v);
      b.box(0,pitched+ground-.034,.114,L+.144,.19,.319,trim);
    }
    b.panel(0,H0-.184,.156,L+.12,.32,high?soffit:trim);
    if(!lod)b.box(0,H0+.055,.125,L+.25,.153,.438,trim,S.stone);
    if((k===0||k===1||k===5)&&L>4.4&&!h.parts){
      for(let s of [-1,1]) {
        const u=(L/2-.114)*s;
        if(!lod)b.box(u,(H0+pitched)*.5,.064,.24,H0-pitched,.212,dark?soffit:trim);
        else b.panel(u,(H0+pitched)*.5,.05,.215,H0-pitched,dark?soffit:trim);
      }
    }
  }
  // Narrow continuous glass bays belong to the concrete stairs and lifts.
  const stair=front&&L>14.2&&n>3&&r()>.45?Math.floor(n*r()):-1;
  let door=stair>=0?stair:Math.floor(n*.5);
  for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*bay;
    if(j===stair){
      let lower=h.parts?4.278+ground:Math.max(pitched,ground+pitched);
      b.panel(x,(lower+H0)*.5,.085,bay-.108,H0-lower,frame);
      if(lod<2){
        b.panel(x,(lower+H0)*.5,.101,bay-.328,H0-lower-.102,0x304353,S.glass,1,(H0-lower)/2.13);
        b.panel(x,(lower+H0)*.5,.121,.092,H0-lower,0xc9cbc5);
        for(let l=1;l<rows;l++)if(ground+pitched*l>lower)b.panel(x,ground+pitched*l,.127,bay-.105,.178,soffit);
      }
    }
    if(!h.parts&&!baseShop&&H0>2.42){
      const U=b.xyz(x,0,0),doorY=w.floor(U[0]-b.sn*.17,U[2]+b.cs*.17,null)-b.oY;
      if(j===door){
        glassDoor(b,x,doorY-.097,Math.min(1.924,bay*.832),clamp(ground+pitched-doorY-.212,2.126,3.15),frame,lod);
      }else if(frontage&&h.type!==3){
        const motor=(h.type===2||k===3||k===1)&&r()>.56;
        const height=clamp(pitched+ground-doorY-.374,1.81,2.494);
        const W=bay-.217;
        if(motor){
          b.panel(x,doorY+height*.5-.042,.044,W,height+.239,steel);
          b.panel(x,doorY+height*.5-.062,.06,W-.126,height+.056,0xaeaaa2);
          if(!lod)for(let j=0;j<13;j++)
            b.panel(x,doorY+(j+.53)*height/13,.074,W-.13,.022,0x757675);
        }else{
          b.panel(x,doorY+height*.5,.036,W,height,frame);
          b.panel(x,doorY+height*.5,.057,W-.112,height-.127,0x364b59,S.glass);
          if(!lod)b.panel(x,doorY+height*.5,.088,.045,height,frame);
        }
      }else{
        const y=ground+pitched*.527;
        if(y>.7)b.panel(x,y,.065,pane,1.384,0xeaeae6,S.window);
      }
    }
    if(j===stair)continue;
    const balcony=frontage&&n>1&&bay>2.03&&(k===2||k===5||k===4||k===1&&j%3!==0||k===3&&j%2===0||k===0&&(j===0||j===n-1));
    const W=balcony?Math.min(bay-.412,pane+.307):pane;
    const lift=k===4?.234:0;
    for(let f=h.parts?Math.max(1,Math.ceil(4.21/pitched)):1;f<Math.min(rows,19);f++){
      const origin=ground+f*pitched;
      const windowH=Math.min(pitched*(balcony?.694:.528),balcony?2.34:1.748);
      const y=origin+windowH*.5+(balcony?.192+lift:pitched*.221);
      const blind=r(),shade=r(),suspended=r(),plant=r();
      if(line&&j===0&&lod<2)b.panel(0,origin-.063,.017,L,.239,tint(trim,.85));
      if(k===4&&lod<2)b.panel(x,y,.023,bay+.004,windowH+.378,tint(soffit,1.025));
      if(lod===0)b.box(x,y+windowH*.5+.109,.151,W+.236,.141,.327,trim,S.stone);
      b.panel(x,y,.068,W+.147,windowH+.141,frame);
      b.panel(x,y,.091,W,windowH,blind>=.24&&(k===2||k===4)?0x324a57:balcony?0xe4ebeb:0xf9f8ed,blind<.24?S.darkWindow:k===2||k===4?S.glass:S.window);
      if(lod<2&&(k===2||k===4||blind<.24))b.panel(x,y,.123,.064,windowH,frame);
      if(lod<2&&blind>.693){
        blinds(b,x,y,W,windowH,blind>.942?.985:shade*.53+.109,shade>.348?0xd4cdc4:0xcbc8bb,detail);
      }else if(!balcony&&!lod){
        b.box(x,y-windowH*.5-.117,.134,W+.31,.085,.363,trim,S.stone);
        if(detail&&suspended>.834)airConditioner(b,x-W*.213,y-windowH*.5-.399);
      }
      if(balcony&&lod<2)loggia(b,x,origin+.025,bay,k,style,lod,plant);
    }
  }
  if(detail&&L>7&&!h.parts&&H0>5.4&&r()>.422){
    // Broadband entry conduit and wall-mounted service cabinet.
    const u=L*.5-.271;
    b.cyl(u,H0*.5,.193,.032,.032,H0+.024,steel,5);
    b.box(u,1.18,.172,.349,.53,.315,0xd7d6cf);
    b.panel(u,1.238,.333,.157,.115,0x555753);
    b.panel(u,1.251,.34,.087,.07,0xdcdccb);
  }
}

