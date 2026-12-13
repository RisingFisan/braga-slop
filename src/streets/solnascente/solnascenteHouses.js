import {S} from '../../render/surfaces.js';
import {both} from '../../scenery/architecture.js';
import {horizontal,frontage} from '../../scenery/modernkit.js';
import {tint} from '../../render/geometry.js';
import {clamp} from '../../core/math.js';
import {ivory,slate,zinc,metal,stone,sand,white,windowUnit,porthole,rail,
  entryDoor,garage,sconce,plant,flowers,roofUnit} from './solnascenteDetails.js';
import {forecourt} from './solnascenteGardens.js';

function doorstep(b,x,h,depth,width,q,c=stone,railSide=0){
  if(q>1)return;
  const n=Math.max(2,Math.round(h/.169)),rise=h/n;
  const run=Math.min(.281,(depth-.359)/n);
  const step=Math.max(.083,run);
  if(!q){
    for(let i=0;i<n;i++){
      const y=h-i*rise;
      b.box(x,y-.074,.276+i*step,width,.17,.053+step,c,S.granite);
    }
    // The 2024 elevation mounts the handrail against the stair tower, so
    // house 33 asks for the inboard edge instead of the outboard default.
    const sign=railSide||(x>0?1:-1);
    const u=x+sign*(width*.5-.028),end=.286+(n-1)*step;
    b.beam([u,h+.8,.262],[u,.8+rise,end],.037,.048,zinc);
    for(const [d,k] of [[.263,h],[end,rise]])b.box(u,k+.377,d,.041,.826,.041,metal);
  }
  for(const s of both){
    const u=x+s*(width*.5-.056),d=.322+n*step;
    b.face([u,-.376,0],[u,-.376,d],[u,.102,d],[u,h,.139],c,S.stone,[0,0,d*.5,0,d*.5,.189,0,h*.5]);
  }
  if(q)b.face([x-width*.5,h,.123],[x-width*.5,.101,n*step+.311],
    [x+width*.5,.101,n*step+.311],[x+width*.5,h,.123],c,S.granite);
}

// The descending row opposite the bend has two long recessed balconies,
// a full brick pier with a small round window, and a white garden wall.
function brickFront(b,p,seed,q,tone,d){
  const W=p.lot,H=p.H;
  const pier=Math.min(2.178,W*.287),R=W-pier,door=(pier-W)*.5;
  const base=1.101,storey=(H-base)*.5,depth=Math.min(1.116,d*.439);
  const frame=tint(tone,1.097),middle=pier*.5;
  const back=0xe6dac9;
  b.panel(0,H*.5-.344,.023,W,H+.667,back,S.stucco,W*.255,H*.255);
  b.box(door,H*.745,depth*.5,pier,H*.511,depth+.046,tone,S.brick,2.528);
  if(q<=1)porthole(b,door,H-1.11,depth+.064,.24,q);
  for(let j=0;j<2;j++){
    const lo=base+j*storey,y=lo+storey*.454;
    const g=seed+3*j;
    windowUnit(b,middle+.647,y,.043,R*.49,1.943,g,q,ivory);
    if(q<2){
      windowUnit(b,middle-R*.311,y-.194,.043,R*.201,2.117,g+1,q,ivory);
      sconce(b,middle-R*.161,y+.463,.16,q);
    }
    b.box(middle,lo+.282,depth*.5,R,.831,depth,tone,S.brick);
    b.box(middle,lo+.723,depth,R+.031,.066,.181,frame);
    if(q<2){
      b.box(middle,lo+.968,depth+.047,R,.043,.037,zinc);
      b.panel(middle,lo+.838,depth+.057,R,.029,zinc);
      if(!q)for(const u of [-.44,0,.442])b.box(middle+R*u,lo+.852,depth,.028,.239,.027,metal);
      if(g%6===1)flowers(b,middle+.263,lo+.821,depth+.093,1.319,q);
    }
  }
  b.box(-W*.5+.108,H*.484,depth*.5,.221,H*1.029,depth+.085,tone,S.brick);
  b.box(W*.5-.104,H*.471,depth*.5,.195,H*1.061,depth+.07,tone,S.brick);
  b.box(0,H-.158,.677,W+.053,.287,1.486,ivory);
  b.box(0,base+storey-.104,depth*.477,W,.269,depth+.301,tone,S.brick);
  entryDoor(b,door,base,.053,1.109,2.261,q,0x645957);
  sconce(b,door+.829,base+1.796,.148,q);
  if(!q){
    porthole(b,middle-R*.436,base+1.953,.164,.203,q);
    b.box(-W*.497,H*.472,depth+.076,.066,H*1.059,.063,ivory);
  }
  doorstep(b,door,base,d,1.326,q);
}

function terraceFront(b,p,seed,q,tone,depth,sign){
  const W=p.lot,H=p.H,half=W*.5;
  const {style}=p;
  const bold=style==='terrace'||style==='oxide',whiteHouse=style==='white';
  const trim=bold?0xf0e3cb:ivory,porch=clamp(depth*.337,.623,1.218);
  const whole=W*.681,offset=sign*W*.123;
  const base=style==='ochre'?1.723:2.021;
  const upper=base+(H-base)*.5;
  const matte=bold||whiteHouse?0xc2b4a1:sand;
  const tex=bold?style==='terrace'?S.brick:S.ceramic:S.limestone;
  b.panel(0,H*.5,.012,W,H+.193,whiteHouse?0xefe9dc:matte,S.stucco,W/4,H/4);
  garage(b,sign*W*.224,-.09,.043,Math.min(W*.414,3.376),base+.035,q,
    seed%3===0?0x837a6e:0xd9d3c5);
  const door=-sign*W*.205;
  entryDoor(b,door,.351,.044,1.22,2.237,q,seed%3===1?0x554036:0x5d6663);
  doorstep(b,door,.351,depth,1.4,q);
  if(!q)sconce(b,door+sign*.892,1.983,.136,q);
  const fin=-sign*W*.371;
  b.box(fin,H*.502,porch*.41,W*.182,H+.01,porch*.893,tone,tex,2.278);
  windowUnit(b,fin,H*.534,porch*.872,.674,.674,seed+7,q,trim);
  if(style!=='ochre'){
    b.box(fin,H*.828,porch*.334,W*.262,H*.319,porch*.873,tone,tex,2.12);
    windowUnit(b,fin,H*.799,porch*.821,.614,.782,seed+1,q);
  }
  for(let k=0;k<2;k++){
    const y=k?upper:base,n=seed+k*7;
    const slab=k?porch:porch*.817;
    const long=style==='white'||k===1;
    if(long)windowUnit(b,offset,y+1.441,.062,whole*.617,2.166,n,q,trim);
    else{
      windowUnit(b,offset+whole*.159,y+1.493,.062,whole*.488,1.677,n,q,trim);
      windowUnit(b,offset-whole*.279,y+1.388,.062,whole*.218,1.883,n+1,q,trim);
    }
    const col=bold&&k===1?tone:trim;
    b.box(offset,y+.062,slab*.5,whole+.214,.241,slab+.178,col,tex);
    if(n%3===0&&style!=='white'){
      b.box(offset,y+.493,slab,whole,.778,.153,tone,tex);
      b.panel(offset,y+.989,slab+.039,whole,.058,metal);
    }else rail(b,offset,y+.211,slab+.067,whole-.038,slab-.061,q,(n%3===0&&!bold),whiteHouse?slate:zinc);
    if(n%7===1||whiteHouse&&!k&&n%3===1)flowers(b,offset+sign*.729,y+1.038,slab+.136,1.217,q);
    if(!q&&n%4===0)plant(b,offset-whole*.401,y+.194,slab*.562,.464,n,true);
    if(!q)b.box(offset,y+2.581,.428,.396,.061,.14,0xffe6bd,S.lamp);
  }
  b.box(sign*(half-.125),H*.482,porch*.5,.224,H*1.029,porch,whiteHouse?white:tone,tex);
  b.box(0,H-.141,porch*.5,W+.109,.236,porch+.264,trim);
  if(q<2)b.box(0,H-.079,porch+.151,W+.141,.073,.107,tint(trim,.727));
}

// Limestone overhangs, short ribbon windows, glass screens and white
// projections occur repeatedly on the west-facing villas of the cross lanes.
function privateFront(b,p,seed,q,tone,d,side){
  const W=p.lot,H=p.H,half=W*.5;
  const modern=['glass','quarry','cube','aqua','sunroom'].includes(p.style);
  const body=p.style==='glass'?0xc5b39a:modern?tone:ivory;
  const trim=modern?slate:zinc,finish=modern?S.limestone:S.stucco;
  const depth=clamp(d*.369,.677,1.292);
  const s=-side;
  const fin=s*W*.318;
  const base=H>7.512?1.948:.817,top=base+(H-base)*.5;
  const garageWidth=Math.min(W*.424,3.574);
  const X=-s*W*.207;
  if(H>7.512)garage(b,X,-.059,.044,garageWidth,base+.126,q,seed%4===0?0x8e8d86:0xd0cec6);
  else windowUnit(b,X,1.429,.043,garageWidth*.77,1.792,seed,q);
  b.box(fin,H*.629,depth*.372,W*.326,H*.69,.744*depth,body,finish,2.323);
  if(p.style==='quarry'){
    b.panel(fin,top+.881,depth*.744+.023,W*.218,1.371,0xb4bdbe,S.glass);
    b.box(fin+s*W*.153,H*.528,depth*.5,.147,H*1.072,depth*1.063,slate);
  }else windowUnit(b,fin,top+1.338,depth*.744+.028,W*.208,1.331,seed+1,q);
  const bay=W*.587;
  const u=-s*W*.163;
  for(let k=0;k<2;k++){
    const floor=k?top:base;
    if(k||H>7.512)windowUnit(b,u,floor+1.316,.064,bay*.715,1.973,seed+k*5,q,ivory);
    if(k||H>7.512){
      b.box(u,floor+.048,depth*.532,bay+.212,.223,depth+.159,body,finish);
      rail(b,u,floor+.174,depth+.031,bay-.039,depth,q,modern,modern?metal:zinc);
    }
    if(!q&&k&&seed%5===1)flowers(b,u+.553,floor+1.039,depth+.121,bay*.429,q);
  }
  if(!modern)b.box(-s*(half-.089),H*.684,depth*.5,.187,H*.627,depth,ivory);
  b.box(0,H-.218,depth*.426,W+.156,.283,depth+.481,modern?tint(body,.932):ivory,finish);
  entryDoor(b,fin,.418,.104,1.216,2.018,q,seed%3?slate:0x624736);
  doorstep(b,fin,.418,d,1.4,q);
  if(q===0){
    b.box(fin,2.63,depth*.511,W*.283,.104,depth*1.271,body);
    sconce(b,fin-s*.823,1.941,.283,q);
  }
}

// Rua do Sol Nascente 33. Warm cream render with a projecting terracotta-brick
// stair tower breaking through the hipped eaves, a stacked-stone entry porch
// with stairs up from the pedestrian gate, cantilevered frosted-glass balconies
// on the left 2nd floor and right 1st floor, roller shutters over the openings,
// and a recessed ground-floor garage. Built from the owner's 2024 elevation and
// aerials plus the September 2025 Mapillary pass.
function shutterWindow(b,x,y,z,w,h,close,q,sill=true,splitBottom=false){
  const frame=0xf2efe6,shutter=0xcbc8be,dark=0x76736c;
  if(q>1){
    b.panel(x,y,z+.02,w,h,shutter,S.blind,w*.45,h*.55);
    return;
  }
  b.panel(x,y,z+.012,w+.06,h+.05,dark);
  b.panel(x,y,z+.026,w,h,frame);
  const iw=w-.06,ih=h-.06;
  b.panel(x,y,z+.04,iw,ih,splitBottom?0x728c9c:0x4b5c66,S.window);
  if(splitBottom){
    b.panel(x,y,z+.052,.055,ih,white);
    b.panel(x,y-ih*.5+.04,z+.052,iw,.06,white);
    for(const a of both)b.panel(x+a*(iw*.5-.035),y,z+.052,.055,ih,white);
  }
  if(close>0){
    const sh=ih*close;
    b.panel(x,y+(ih-sh)*.5,z+.062,iw-.01,sh,shutter,S.blind,w*.42,sh*.65);
    b.panel(x,y+ih*.5-sh,z+.072,iw,.042,0xa2a098);
  }
  if(!q&&sill){
    b.box(x,y-h*.5-.042,z+.062,w+.12,.068,.16,0xc8c2b6,S.granite);
  }
}

function glassBalcony(b,x,y,z,W,D,panels,openSide,q){
  const glass=0xbec8ca,post=0x8f9598,slab=0xc6c0b4,lip=0xa8a194;
  // Cantilevered granite/concrete slab with subtle weathered lower edge
  b.box(x,y-.13,D*.5,W,.26,D,slab,S.granite,1.6);
  if(!q)b.box(x,y-.245,D-.015,W+.02,.045,.05,lip);
  if(q>1)return;
  const H=.96,gap=.07,gh=H-gap-.05,fz=z;
  // Frosted glass front + side return (inset slightly behind stainless posts)
  b.box(x,y+gap+gh*.5,fz-.018,W-.08,gh,.022,glass,S.glass);
  b.box(x,y+H,fz,W+.03,.046,.052,post);
  b.box(x,y+gap,fz,W-.04,.028,.036,post);
  const n=q?2:panels;
  for(let i=0;i<=n;i++){
    const u=x-W*.5+.03+(W-.06)*i/n;
    b.box(u,y+H*.5,fz,.042,H,.044,post);
  }
  if(openSide){
    const sx=x+openSide*(W*.5-.025),sd=D-.06;
    b.box(sx-openSide*.016,y+gap+gh*.5,sd*.5,.022,gh,sd,glass,S.glass);
    b.box(sx,y+H,sd*.5,.050,.046,sd+.04,post);
    b.box(sx,y+gap,sd*.5,.036,.028,sd,post);
    if(!q)b.box(sx,y+H*.5,.06,.042,H,.044,post);
  }
}

function brickPanelFront(b,p,seed,q,tone,d,side){
  const W=p.lot,H=p.H,half=W*.5,s=side;
  const body=0xede4d0,brick=0xb56e5c,coping=0xe4ded0,stacked=0xcfcac0;
  const X=f=>s*(f*W-half);
  const f1=2.24,f2=5.24;
  // Center projecting terracotta-brick stair tower (f = 0.245..0.600)
  const tL=.245,tR=.60,tW=(tR-tL)*W,tX=X((tL+tR)*.5),tD=.48;
  const tBot=1.98,tTop=H+.84;
  b.box(tX,(tBot+tTop)*.5,tD*.5,tW,tTop-tBot,tD,brick,S.brick,2.2);
  b.box(tX,tTop+.028,tD*.5,tW+.05,.056,tD+.05,coping);

  // Ground-floor recessed garage under right half of brick tower & right bay
  const garX=X(.665),garW=Math.min(W*.44,3.98);
  garage(b,garX,-.26,.02,garW,2.16,q,0x8c847c);
  if(!q)b.box(garX,1.94,.04,garW+.24,.10,.14,coping);

  // Right bay (f = 0.60..1.00): 1st-floor terrace + 2nd-floor twin-pane window
  const rBayW=(.992-tR)*W,rBayX=X((tR+.992)*.5);
  glassBalcony(b,rBayX,f1,.92,rBayW,.96,3,s,q);
  shutterWindow(b,X(.748),f1+1.14,.02,2.56,2.24,.88,q,false,false);
  shutterWindow(b,X(.724),f2+1.62,.02,1.64,1.38,.70,q,true,true);

  // Left bay (f = 0.00..0.245): stacked-stone entry porch, stairs & 2nd-floor balcony
  const lBayW=tL*W,lBayX=X(tL*.5),porchD=1.12;
  // Stacked-stone cladding inside entry porch + left wing wall supporting 2nd-floor balcony
  b.panel(lBayX,(1.90+4.94)*.5,.024,lBayW-.04,3.04,stacked,S.ashlar,lBayW*.75,4.2);
  const wThick=.22,wX=X(0)+s*(wThick*.5);
  b.box(wX,(4.96-.35)*.5,porchD*.5,wThick,5.31,porchD,stacked,S.ashlar,1.1);
  // Sloped stacked-stone stair parapet descending from porch wall to left street pier
  if(q<2){
    const z0=porchD,z1=Math.max(porchD+.4,d-.06);
    const yTop0=3.15,yTop1=1.52,yBot=-.30;
    const xOut=X(0),xIn=X(0)+s*wThick;
    b.face([xOut,yBot,z0],[xOut,yBot,z1],[xOut,yTop1,z1],[xOut,yTop0,z0],stacked,S.ashlar,[0,0,1.0,0,1.0,2.4,0,3.8]);
    b.face([xIn,yBot,z1],[xIn,yBot,z0],[xIn,yTop0,z0],[xIn,yTop1,z1],stacked,S.ashlar,[0,0,1.0,0,1.0,3.8,0,2.4]);
    b.face([xOut,yTop0,z0],[xOut,yTop1,z1],[xIn,yTop1,z1],[xIn,yTop0,z0],coping,S.granite);
    b.face([xOut,yBot,z1],[xIn,yBot,z1],[xIn,yTop1,z1],[xOut,yTop1,z1],stacked,S.ashlar);
  }
  // Warm chestnut-brown front door on 1st-floor landing
  const doorX=X(.152),doorW=1.02,doorH=2.18;
  b.panel(doorX,f1+doorH*.5,.035,doorW+.11,doorH+.08,0xf2efe6);
  b.panel(doorX,f1+doorH*.5,.052,doorW,doorH,0x66493c);
  if(!q){
    b.box(doorX+s*(doorW*.38),f1+1.04,.078,.028,.34,.045,zinc);
    b.panel(doorX+s*(doorW*.38),f1+.82,.064,.04,.07,metal);
  }
  // Granite entry landing & steps rising from pedestrian gate to front door
  const stairW=lBayW-wThick-.04,stairX=X(0)+s*(wThick+stairW*.5+.02);
  const landD=.56,stepZ0=landD,stepZ1=Math.max(landD+.8,d-.14);
  const botY=p.base(0,d)-p.datum[0]+.26;
  b.box(stairX,(f1+botY)*.5-.15,landD*.5,stairW,f1-botY+.30,landD,0xd8d3c7,S.granite);
  if(q<2){
    const n=q?4:9,rise=(f1-botY)/n,run=(stepZ1-stepZ0)/n;
    for(let i=0;i<n;i++){
      const sz=stepZ0+(i+.5)*run;
      const fillH=f1-i*rise-(botY-.35);
      b.box(stairX,botY-.35+fillH*.5,sz,stairW,fillH,run+.02,0xd8d3c7,S.granite);
    }
    // Stainless-steel diagonal handrail hugging the brick stair tower
    if(!q){
      const rx=X(tL)-s*.07;
      b.beam([rx,f1+.86,stepZ0+.06],[rx,botY+1.02,stepZ1-.08],.032,.038,zinc);
      b.beam([rx,f1+.52,stepZ0+.06],[rx,botY+.68,stepZ1-.08],.020,.024,metal);
      for(const [rz,ry] of [[stepZ0+.08,f1],[stepZ1-.10,botY+.18]]){
        b.box(rx,ry+.43,rz,.032,.86,.032,metal);
      }
    }
  }
  // 2nd-floor left cantilevered balcony & tall shuttered door
  glassBalcony(b,lBayX,f2,porchD-.05,lBayW+.02,porchD,2,-s,q);
  shutterWindow(b,X(.168),f2+1.06,.02,1.28,2.08,.92,q,false,false);

  // Corner rainwater downspouts
  if(!q){
    for(const [fx,fy] of [[.986,0],[.022,f2]]){
      const dx=X(fx),dh=H-fy-.06;
      b.cyl(dx,fy+dh*.5,.065,.038,.038,dh,body,6);
      b.beam([dx,H-.16,.065],[dx,H-.05,.58],.045,.045,body);
    }
  }
}

function yellowVilla(b,p,q,seed,tone){
  const W=p.lot,H=p.H;
  b.box(0,H-.195,.565,W+.071,.178,1.367,ivory);
  b.box(0,H-.061,1.166,W+.091,.085,.133,0x904635);
  b.box(.02,3.319,.541,W-.122,.176,1.246,tone);
  for(const a of both){
    b.box(a*(W*.5-.121),H*.719,.526,.189,H*.472,1.013,tone);
    windowUnit(b,a*W*.207,4.604,.026,W*.249,2.184,seed+7*a,q,ivory);
  }
  rail(b,0,3.411,1.111,W-.217,1.074,q,false,white);
  garage(b,-1.761,-.03,.026,3.146,2.485,q,0xb7b2aa);
  entryDoor(b,1.626,.292,.039,1.236,2.232,q,slate);
  doorstep(b,1.626,.292,3.444,1.432,q);
}
function endFace(b,p,q,seed,tone,sideEnd=0){
  const {style,D,H}=p;
  const cube=style==='cube'||style==='glass'||style==='aqua';
  if(cube){
    const W=D*.696,glass=style==='glass'||style==='aqua';
    const u=glass?.562:-.627;
    const stone=glass?0xc8b7a4:0xd6c6ab;
    b.panel(0,H*.528,.018,D-.042,H*.954,stone,S.limestone,D/4,H/4);
    b.box(u,H-1.718,.476,W,3.136,1.014,
      glass?0xe3ded3:0xf0eee5,S.stucco);
    b.box(u,H-3.319,.572,W+.365,.256,1.423,0xafa492,S.limestone);
    b.box(-u*2.7,H*.53,.114,.317,H*1.146,.311,stone,S.limestone);
    const v=u+W*(glass?.112:-.168);
    for(const a of both){
      windowUnit(b,v+a*.669,H-1.454,1.008,1.178,.55,seed+1,q,white);
      if(!glass)windowUnit(b,u+a*1.842,2.906,.054,.896,2.033,seed+a*3,q);
    }
    if(glass)windowUnit(b,u-.896,2.886,.054,.878,2.066,seed+7,q,white);
    b.box(u,1.788,.646,W-.082,.187,1.364,sand);
    rail(b,u,1.882,1.266,W-.364,1.229,q,glass,slate);
    if(!q&&glass)b.box(u,1.842,1.183,W-.147,.052,.223,metal);
  }else if(style==='cream'||style==='villa'){
    const W=D*.47,U=-D*.111;
    b.box(U,H*.647,.47,W,H*.686,.959,ivory,S.stucco);
    const v=H*.542;
    windowUnit(b,U,v+1.279,1.012,W*.45,2.073,seed+2,q);
    b.box(U,v+.036,1.051,W,.156,1.322,ivory);
    rail(b,U,v+.114,1.631,W-.137,.64,q,false,zinc);
    windowUnit(b,U,1.579,.052,W*.327,1.621,seed,q);
    windowUnit(b,D*.273,H-.963,.032,.894,1.083,seed+1,q);
    b.box(0,H-.104,.553,D+.149,.229,1.37,ivory);
  }else if(style==='shell'){
    b.box(-D*.148,H*.621,.41,D*.314,H*.694,.896,0xe7dfd2,S.stucco);
    windowUnit(b,-D*.118,1.473,.029,1.417,.981,seed,q);
    windowUnit(b,D*.285,H-2.283,.034,1.004,1.131,seed+3,q);
    windowUnit(b,D*.081,H-.988,.039,.614,.592,seed,q);
    b.box(0,H-.096,.446,D+.26,.192,1.145,ivory);
  }else if(style==='brickpanel'){
    if(sideEnd>0){
      // SW (right) side wall facing pergola & house 35: brick projecting bay near front,
      // cream wall with 1st-floor side openings, upper windows, and AC condenser.
      b.box(-D*.28,1.95,.31,2.25,4.25,.62,0xb56e5c,S.brick,2.2);
      b.box(-D*.28,4.11,.32,2.33,.07,.68,0xc4bdb0,S.granite);
      shutterWindow(b,D*.05,3.30,.02,1.65,1.85,.65,q,true,false);
      shutterWindow(b,D*.26,3.30,.02,1.45,1.85,.50,q,true,false);
      shutterWindow(b,D*.05,6.60,.02,1.10,1.05,.45,q,true,false);
      shutterWindow(b,D*.28,6.60,.02,1.10,1.05,.55,q,true,false);
      if(!q){
        // Small wall-mounted AC condenser visible from SW approach
        b.box(-D*.08,4.65,.22,.78,.54,.36,0xe2dfd7);
        b.panel(-D*.08,4.65,.41,.36,.36,0x525658);
      }
    }else{
      // NE (left) side wall facing uphill lot: clean cream render with two small high windows
      shutterWindow(b,-D*.12,6.65,.02,.95,.90,.35,q,true,false);
      shutterWindow(b,-D*.32,3.45,.02,1.05,1.15,.55,q,true,false);
    }
  }else{
    for(const i of [-1,1]){
      windowUnit(b,i*D*.211,H*.72,.019,1.116,1.32,seed+i*3,q);
      if(!q)windowUnit(b,i*D*.211,H*.376,.019,.983,1.24,seed+i*5+4,q);
    }
  }
  if(q===0){
    for(const a of both)b.cyl(a*(D*.5-.225),H*.387,.134,.045,.045,H*1.178,
      seed%3===1?slate:metal,6);
  }
}

function backs(b,p,q,seed){
  const W=p.lot,H=p.H,s=seed%2?1:-1;
  if(p.style==='brickpanel'){
    // Rear SE elevation: vertical terracotta-brick accent bay + shuttered windows & terrace
    b.box(0,(H-.45)*.5,.14,2.35,H+.45,.28,0xb56e5c,S.brick,2.2);
    shutterWindow(b,-W*.31,3.30,.02,1.75,1.95,.45,q,true,false);
    shutterWindow(b,W*.31,3.34,.02,1.85,2.16,.40,q,false,false);
    for(const a of both)shutterWindow(b,a*W*.31,6.55,.02,1.45,1.25,.55,q,true,false);
    if(q<2){
      glassBalcony(b,W*.31,2.24,.90,W*.36,.94,2,1,q);
    }
    return;
  }
  for(let j=0;j<2;j++){
    const y=H-(j+1)*2.956;
    for(const a of both)windowUnit(b,a*W*.243,y+1.422,.022,W*.257,1.447,seed+3*a+j*2,q);
    if(j===0&&seed%3===2&&q<2){
      b.box(s*W*.219,y,.375,W*.451,.165,.756,ivory);
      rail(b,s*W*.219,y+.09,.759,W*.441,.718,q,false,metal);
    }
  }
}

// Preserve recessed balconies and the coat of brick from a distance.
// At this range the jambs and rails need only a front face.
function distantFront(b,p,seed,q,tone,d,x){
  const W=p.lot,H=p.H;
  if(q>2){
    b.panel(0,H*.702,.036,W*.49,H*.231,ivory,S.window);
    if(p.style==='brick')b.panel(0,H*.53,.049,W-.038,H*.114,tone,S.brick);
    return;
  }
  if(p.style==='brick'){
    const pier=Math.min(2.178,W*.287),R=W-pier,m=pier*.5;
    const z=Math.min(1.116,d*.439);
    b.panel(-(R*.5),H*.746,z,pier,H*.494,tone,S.brick);
    b.panel(-(R*.5),2.185,.047,1.09,2.172,slate);
    for(let i=0;i<2;i++){
      const lo=1.101+i*(H-1.101)*.5;
      windowUnit(b,m,lo+1.549,.051,R*.737,1.781,seed+i*3,q);
      b.panel(m,lo+.31,z,R,.834,tone,S.brick,R*.463,.397);
      b.panel(m,lo+.942,z,R,.068,zinc);
    }
    b.panel(0,H-.112,z+.089,W,.257,white);
    return;
  }
  if(p.style==='brickpanel'){
    const tW=W*.355,tX=x*(.4225*W-W*.5);
    b.panel(tX,(1.98+H+.84)*.5,.055,tW,H+.84-1.98,0xb56e5c,S.brick,tW/2.2);
    if(q>2)return;
    b.panel(x*(.665*W-W*.5),.82,.03,W*.44,2.10,0x867e76,S.blind);
    b.panel(x*(.765*W-W*.5),3.36,.04,2.50,2.15,0xcbc8be,S.blind);
    b.panel(x*(.735*W-W*.5),6.86,.04,1.64,1.35,0xcbc8be,S.blind);
    b.panel(x*(.168*W-W*.5),6.30,.04,1.26,2.04,0xcbc8be,S.blind);
    b.panel(x*(.152*W-W*.5),3.30,.04,1.02,2.10,0x5c4237);
    return;
  }
  const terrace=['terrace','oxide','white','ochre'].includes(p.style);
  const bay=W*.605,offset=x*W*.148;
  const base=terrace?1.955:H>7.512?1.941:.86;
  if(H>7.512)garage(b,x*W*.222,-.05,.034,W*.411,base+.009,q);
  for(let i=0;i<2;i++){
    const y=base+i*(H-base)*.5;
    windowUnit(b,offset,y+1.412,.041,bay*.71,1.886,seed+5*i,q);
    windowUnit(b,-x*W*.337,y+1.567,.043,W*.154,.896,seed+3*i,q);
    b.panel(offset,y+.079,.971,bay+.216,.246,terrace?tone:ivory);
    b.panel(offset,y+1.001,1.016,bay,.057,metal);
  }
  b.panel(0,H-.131,.994,W+.139,.216,ivory);
}

function row(b,h,q){
  const p=h.sun,{W,H,D,lot,style}=p;
  const brick=style==='brick',sub=style==='shed';
  for(let i=0;i<p.count;i++){
    const x=(i+.5)*lot-W*.5,y=p.datum[i],seed=31+h.seed%517+i*137;
    const tone=tint(p.paint,.932+.022*(seed%5));
    const lo=Math.min(-1.138,p.base(x,-D)-y-1.344);
    b.in(...pose(p,x,y),()=>{
      const wall=brick?0xe6d6c6:tone;
      b.box(0,(lo+H)*.5,-D*.5,lot+.001,H-lo,D,wall,
        style==='quarry'?S.limestone:S.stucco,4.32);
      roofUnit(b,h,i,q,tone,seed);
      if(sub){
        if(!q)entryDoor(b,0,0,.025,1.102,2.255,1,slate);
        return;
      }
      const d=p.depth(x)||3.762;
      const side=p.doors?.[i]??(brick?1:seed%3===1?1:-1);
      const trim=b.tex.length;
      if(q>1)distantFront(b,p,seed,q,tone,d,side);
      else if(brick)brickFront(b,p,seed,q,tone,d);
      else if(style==='corredoura')yellowVilla(b,p,q,seed,tone);
      else if(style==='brickpanel')brickPanelFront(b,p,seed,q,tone,d,side);
      else if(['terrace','oxide','white','ochre'].includes(style))terraceFront(b,p,seed,q,tone,d,side);
      else privateFront(b,p,seed,q,tone,d,side);
      if(q>2)return;
      if(q<2)b.in(0,0,-D,Math.PI,()=>backs(b,p,q+1,seed));
      if(i===0)b.in(-lot*.5,0,-D*.5,Math.PI*.5,()=>endFace(b,p,q,seed,tone,-1));
      if(i===p.count-1)b.in(lot*.5,0,-D*.5,-Math.PI*.5,()=>endFace(b,p,q,seed+24,tone,1));
      if(q<2&&style!=='brickpanel'){
        b.box(lot*.5-.043,H*.435,.167,.077,H*1.118,.081,metal);
        if(!q)b.box(-lot*.4,H-.483,.092,.183,.638,.166,tint(tone,.963));
      }
      if(p.gate!=null)forecourt(b,p,x,i,y,d,seed,q,side);
      if(!q)b.cutaway(trim);
    });
  }
}
function pose(p,x,y){
  const [u,v]=p.at(x,0);
  return [u,y,v,p.a];
}

// The Rua José Vidal da Costa block closes the view down the street. Its
// Sol Nascente side has three horizontal ribbon windows and two white lift
// overruns. On the other side the arcade has a different ground footprint,
// including the public approach to Pastelaria Rasuari.
function ribbon(b,w,h,q){
  const p=h.sun,y=p.datum[0],H=p.H,skirt=2.914;
  const col=0xe6e5de,trim=0xc9cbc5,graphite=0x32383f;
  horizontal(b,h.rings,y+H,0xd1d2cc,S.stone,5.4);
  horizontal(b,h.rings,y+skirt,0xa9aba8,S.stone,4.6);
  const glazing=(W,x0,z,bottom,height,n)=>{
    const step=W/n;
    b.panel(x0,bottom+height*.5,z,W,height,graphite);
    for(let i=0;i<n;i++){
      const X=x0+(i+.5)*step-W*.5;
      const color=i%11===5?0x749094:i%5===3?0x6a716c:0x506775;
      b.panel(X,bottom+height*.5,z+.022,step-.076,height-.12,color,
        (i+Math.round(bottom*2))%7===1?S.darkWindow:S.glass);
      if(!q&&i%3===0)b.box(X-step*.5,bottom+height*.5,z+.058,.036,height,.086,graphite);
    }
    if(q>1)return;
    for(const dy of [.233,.421])b.box(x0,bottom+dy,z+.117,W,.041,.046,metal);
    if(q===0)for(let i=0;i<=n;i+=2)b.box(x0+(i/n-.5)*W,bottom+.267,z+.117,.031,.491,.032,zinc);
  };
  for(const part of h.parts)frontage(b,part,y,(d,i,x,z,a)=>{
    const face=Math.cos(a-p.a);
    const lo=w.height(x,z)-y-2.167;
    b.panel(0,(lo+skirt)*.5,0,d+.014,skirt-lo,col,S.stucco,d/4,(skirt-lo)/4);
    if(face>.977){
      const step=d/8;
      for(let j=0;j<8;j++){
        const X=(j-3.5)*step;
        const low=w.height(x+Math.cos(a)*X,z+Math.sin(a)*X)-y;
        if(j>=6){
          b.panel(X,.876,.059,step+.009,4.144,0xd7b171,S.stucco);
          windowUnit(b,X,.562,.082,2.528,1.836,151+j,q,ivory);
        }else glazing(step-.442,X,.051,Math.max(-.293,low+.189),1.517,q>1?2:6);
        b.box(X-step*.5,(skirt+lo)*.5,.126,.31,skirt-lo,.354,trim);
      }
    }else if(d>3.18){
      const width=d/(Math.max(1,Math.round(d/4.29)));
      for(let j=0;j<d/width-.5;j++){
        const u=(j+.5)*width-d*.5;
        const l=w.height(x+Math.cos(a)*u,z+Math.sin(a)*u)-y;
        // Recessed glass is fully behind streamed shop signage.
        b.panel(u,(l+skirt)*.5,.025,width-.191,skirt-l-.269,0x405158,S.glass);
        b.panel(u,l+.736,.047,width-.191,.073,trim);
        if(!q)b.box(u-width*.47,(l+skirt)*.5,.066,.094,skirt-l,.137,trim);
      }
    }
  });
  frontage(b,h.rings,y,(d,i,x,z,a)=>{
    const face=Math.cos(a-p.a),end=face<.7&&face>-.7;
    const sections=Math.max(1,Math.round(d/8.14));
    const W=d/sections;
    for(let j=0;j<sections;j++){
      const X=W*((j+.5)-sections*.5);
      const yellow=face>.967?j>=6:face<-.97&&i===1;
      b.panel(X,(H+skirt)*.5,0,W+.016,H-skirt+.01,yellow?0xd9b570:col,S.stucco,W*.255,1.837);
      for(const k of [0,1]){
        const v=skirt+.536+3.428*k;
        if(yellow){
          windowUnit(b,X,v+.887,.04,2.516,1.774,133+j*3+k,q);
          b.box(X+W*.443,(v+1.714),.076,.221,3.664,.237,0xb96552);
        }else if(!end)glazing(W-.428,X,.053,v,1.911,q>1?2:6);
        else if(j===0&&i!==4)windowUnit(b,X,v+.745,.031,1.556,1.516,171+j+k,q);
      }
      if(q>1)continue;
      b.box(X-W*.5,(H+skirt)*.5,.114,.277,H-skirt,.281,trim);
      if(!q)for(const v of [3.454,6.917])b.panel(X+.41,v,.081,W-.969,.038,tint(col,.862));
    }
    b.box(0,H-.049,.043,d+.142,.174,.247,trim);
  });
  b.in(p.x,y,p.z,p.a,()=>{
    for(const x of [-21.757,-4.12]){
      b.box(x,H+.881,-8.406,5.441,1.79,4.996,col,S.stucco);
      b.box(x,H+1.867,-8.406,5.79,.179,5.387,metal);
      if(q<2){
        b.panel(x,H+.712,-5.885,.867,1.41,slate);
        b.cyl(x+1.112,H+2.538,-7.726,.034,.037,1.312,slate,6);
        b.box(x+1.112,H+3.139,-7.726,1.611,.04,.034,metal);
      }
    }
    if(q<2)for(let i=0;i<6;i++)b.cyl(1.47+2.48*i,H+.315,-5.058,.173,.168,.67,metal,7);
    b.box(23.632,H+.166,-8.367,19.661,.368,16.817,0xa94736,S.roof);
    if(q<2)for(let i=0;i<8;i++){
      const X=-31.162+i*6.341;
      plant(b,X,p.base(X,.569)-y,.593,.59,i+4);
    }
  });
}

export function homeExterior(b,w,h,level,low,compact){
  const q=level===0&&compact?1:level;
  if(h.sun.style==='ribbon')ribbon(b,w,h,q);
  else row(b,h,q);
}
