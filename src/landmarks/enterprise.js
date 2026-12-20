import {eastSteps} from '../world/sites/irmaos.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,clamp,dist2,rng,mix,frame} from '../core/math.js';
import {words} from '../render/lettering.js';
import {building,curtain,slidingDoors,roofServices,horizontal,railing,streetLight} from '../scenery/modernkit.js';
import {registerFactories} from './factories.js';

const both=[-1,1],white=0xf2f1e9,steel=0x9ca4a7,metal=0x3e484e,slate=0x242f3d;
const prima=184825092,shops=184824979;
const cx=1920.73,cz=873.07;

// The elliptical office tower joins a lower, rounded commercial building
// under one thin canopy. Model its outer screen separately from the lobby.
function entranceSteps(b){
  const {front,back,north,south,count,tread,rise,base}=eastSteps;
  const z=(north+south)/2,width=south-north,top=base+count*rise;
  for(let i=0;i<count;i++){
    const end=front-i*tread,start=i===count-1?back:end-tread;
    const y=base+(i+1)*rise,low=base-.65;
    b.box((start+end)/2,(y+low)/2,z,end-start,y-low,width,0xb7aa96,S.stone,2.1);
    b.box(end-.038,y-.022,z,.081,.044,width+.01,0xd7cfba);
    for(let j=1;j<5;j++)b.box(end-.004,y-rise*.5,north+j*width/5,.013,rise-.046,.015,0x897e70);
  }
  for(const edge of [north,south]){
    const landing=front-count*tread;
    for(const [a,y,c,h] of [[back,top,landing,top],[landing,top,front-tread,base+rise]]){
      const A=[a,y+.85,edge],C=[c,h+.85,edge],B=[a,y+.01,edge],D=[c,h+.01,edge];
      b.face(A,B,D,C,0x94b6b8,S.glass);
      b.face(C,D,B,A,0x94b6b8,S.glass);
      b.beam(A,C,.049,.048,steel);
      b.beam(B,D,.096,.112,steel);
      b.beam(C,D,.053,.051,steel);
    }
  }
}

function primavera(b,w){
  entranceSteps(b);
  const floor=w.floor(cx,cz+17.9),cantilever=12.88,ledge=13.748;
  const height=40.11;
  const skin=0x7094b8;
  const fascia=[1836,872,1837.42,866.1,1842.8,856.69,1850.2,850.7,1856.5,847.49,1864.29,846.8,
    1884,849.3,1906,852.28,1918,853.23];
  const west=w.byId.get(shops);
  building(b,w,west,cantilever-9.69,9.69,0xb6b8b7,{
    trim:steel,tex:S.stone,roof:0x9ca2a0,
    face:(L,i,X,Z,A)=>{
      if(L<.61)return;
      const base=w.floor(X,Z,null)-(cantilever-9.69);
      b.box(0,base-1.026,.041,L+.018,3.271,.112,0xa4a09a,S.ashlar);
      const n=Math.max(2,Math.ceil(L/1.716));
      // On the north side a curved concrete skirt faces the school. The
      // row of smaller, recessed high windows starts near the corner.
      if(i>=2&&i<=12){
        const grey=0xc4c1b9,high=i<=7?6.017:6.784;
        b.panel(0,(high+base-1.6)*.5,.137,L+.123,high-base+1.6,grey,i<=8||i===12?S.stucco:S.limestone,L/5.31,(high-base+1.6)/4.539);
        if(i<=8){
          for(let y=high-2;y>base;y-=2)b.panel(0,y,.153,L,.024,0x99978f);
          if(i===6||i===8){
            const width=i===8?5.1:3.3;
            b.box(0,base+1.44,.19,width,2.94,.13,0x898983);
            for(const s of both){
              b.panel(s*width*.24,base+1.41,.271,width*.47,2.82,i===8?0x595b5e:0xd9d8d1);
              if(i===8)for(let k=1;k<22;k++)b.panel(s*width*.24,base+k*.126,.28,width*.47,.019,0x404346);
            }
          }
        }
        b.box(0,high,.071,L+.126,.246,.352,0xd1d2cd);
        for(let j=1;j<n;j++){
          b.panel(L*(j/n-.5),high*.5,.151,.02,high,0x888883);
        }
        curtain(b,0,high+.169,.153,L-.015,9.43-high,n,1,0x788589,0x335361);
        if(i===12){
          // School-facing garage mouth. The small copy on the green board
          // is obscured in the August 2021 view. Keep only the parking symbol.
          const y=w.floor(1875.8,849.75,null)-(cantilever-9.69);
          b.in(5.8,y,0,0,()=>{
            for(const side of both){
              b.box(side*4.86,1.31,.2,3.04,3.27,.09,0x646b6b);
              for(let j=0;j<25;j++)b.box(side*4.86,j*.13-.21,.263,3,.081,.081,0xb7b9b6);
              b.box(side*3.13,1.41,.295,.397,3.56,.31,0xd1d2cd);
            }
            b.panel(0,1.43,.228,5.94,3.37,0x182225);
            b.box(0,3.15,.297,6.65,.34,.33,0xe0ded8);
            b.panel(-.61,1.3,.248,4.14,3.13,0x174535);
            b.panel(-.61,1.25,.269,4.14,.36,0xc0c3be);
            b.panel(-.61,2.1,.274,1.08,.121,0xb53034);
            b.panel(-1.92,2.14,.285,.799,.923,white);
            b.panel(-1.92,2.14,.294,.73,.856,0x20447c);
            words(b,-1.92,2.185,.31,.479,.568,'P',white,1);
            b.box(.98,.766,.382,.43,1.534,.196,0x486598);
            b.box(1.47,.05,.402,2.31,.158,.22,0xe3b143);
          });
          b.box(-L*.367,high-.978,.243,6.873,1.719,.25,0xad302c);
          words(b,-L*.365,high-.791,.391,6.479,.671,'SUPERCOR',white,1);
          words(b,-L*.365,high-1.409,.389,5.454,.236,'SUPERMERCADOS',white,1,3.546);
          for(let j=0;j<4;j++)b.cyl(-7.038+j*5.87,8.059,.341,.132,.137,2.898,white,10);
        }
        if(i===7){
          b.box(0,base+1.941,.219,3.893,2.127,.261,0x939392);
          for(let j=0;j<12;j++)b.box(0,base+1.076+j*.159,.363,3.77,.106,.11,0x535b5c);
        }
        return;
      }
      // Leave the actual Supercor, VivaGym and Numau doors unobstructed.
      if(i===13){
        for(const [x0,x1] of [[-L/2,1.44],[12.239,L/2]])curtain(b,(x0+x1)/2,base+.211,.087,x1-x0,4.521-base,Math.ceil((x1-x0)/1.628),1,steel,0x457786);
        b.box(0,5.803,.416,L,.26,1.111,0xb5b3aa);
        for(let j=0;j<5;j++)b.cyl((j-2)*9.25,7.697,.637,.116,.14,3.862,white,10);
      }else if(i!==14&&i!==15)curtain(b,0,base+.231,.087,L-.092,4.52-base,n,1,steel,0x457786);
      b.box(0,4.919,.106,L+.068,.633,.31,0xb9b8b6,S.stone);
      curtain(b,0,5.287,.127,L-.084,4.355,n,1,0xc0c7ca,0x516e79);
      for(let j=0;j<n;j++){
        const X=(j+.5-n*.5)*L/n;
        if((i+j)%3===1)b.panel(X,7.525,.159,L/n-.14,3.938,0xd4cdc0,S.stone);
        if((i+j)%5===0)b.box(X,7.182,.113,.221,4.517,.261,white);
      }
    }
  });
  const ellipse=(theta,s=1,y=0)=>[cx+Math.sin(theta)*12.489*s,y,cz+Math.cos(theta)*17.503*s];
  const N=76;
  // A continuous curtain wall. The upper glass skin exposes each mounting
  // joint and a different reflection across each pane.
  for(let i=0;i<N;i++){
    const a=TAU*i/N,d=TAU*(i+1)/N;
    const P=(u,y,s=1)=>ellipse(u,s,y);
    const X=P(a,0),Z=P(d,0);
    const bottom=Math.min(w.height(X[0],X[2]),w.height(Z[0],Z[2]))-1.94;
    const x=(X[0]+Z[0])*.5,z=(X[2]+Z[2])*.5;
    const angle=Math.atan2(Z[2]-X[2],Z[0]-X[0]);
    const L=Math.hypot(X[0]-Z[0],X[2]-Z[2]);
    b.in(x,0,z,angle,()=>{
      const y=w.floor(x,z,null);
      b.box(0,(y+bottom)*.5,-.076,L+.051,y-bottom+.35,.24,steel,S.stone);
      b.panel(0,(y+cantilever)*.5,0,L+.03,cantilever-y+.191,0x2a4d5a,S.glass);
      b.box(-L/2,(y+cantilever)*.5,.039,.053,cantilever-y+.214,.119,steel);
      b.box(0,y+.751,.028,L+.018,.048,.049,white);
      b.box(0,9.755,.04,L+.035,.188,.161,steel);
      if(i%3===0)b.box(0,11.948,.029,L,.15,.087,0xd4dce6,S.lamp);
    });
    const h=height-1.932;
    b.face(P(a,ledge,.989),P(d,ledge,.989),P(d,h,1.005),P(a,h,1.005),tint(skin,.95+.064*Math.sin(i*.731)),S.mirrorGlass,[i,0,i+1,0,i+1,21,i,21]);
    b.face(P(a,h,1.005),P(d,h,1.005),P(d,height,.997),P(a,height,.997),0x92acbc,S.mirrorGlass,[i,21,i+1,21,i+1,23,i,23]);
    for(let v of [ledge,h,height])b.beam(P(a,v,1.004),P(d,v,1.004),.063,.078,v===height?steel:slate);
    if(!(i%2)){
      b.beam(P(a,h,.984),P(a,height,.977),.078,.081,steel);
      b.beam(P(a,h,.984),P(a,height-.069,.807),.053,.052,steel);
    }
    b.tri([cx,h-.16,cz],P(a,h-.164),P(d,h-.164),0xd6d5ca,S.stone,[0,0,1.7,-.41,2.1,1.49]);
  }
  // An extended aluminum eyebrow over the entrance continues west,
  // joining the tower to the broad roof dotted with round skylights.
  for(let i=-1;i<34;i++){
    const a=Math.PI*i/32;
    fascia.push(1918.112+19.621*Math.sin(a),873.854-20.59*Math.cos(a));
  }
  fascia.push(1899.52,900.719,1871.27,906.6,1862.99,906.791,1854.746,904.833,1846.458,899.808,
    1840.91,892.49,1838.02,886.356,1836.449,878.926);
  for(let y of [cantilever,ledge])horizontal(b,[fascia],y,y===ledge?0xb4b8b8:0xced3d3,S.stone,5);
  for(let j=0;j<fascia.length;j+=2){
    let k=(j+2)%fascia.length;
    const x=fascia[j],z=fascia[j+1],u=fascia[k],v=fascia[k+1];
    b.face([x,cantilever,z],[u,cantilever,v],[u,ledge,v],[x,ledge,z],0xdde1e0,S.stone);
    b.beam([x,ledge,z],[u,ledge,v],.056,.087,white);
    if(j>=18&&j<82&&j%4===0){
      const X=mix(x,cx,.051),Z=mix(z,cz,.051);
      b.cyl(X,cantilever-.018,Z,.227,.221,.042,0xffe6bb,10,S.lamp);
      if(j%16===0){
        const y=w.floor(X,Z,null);
        b.cyl(X,(y+cantilever)*.5,Z,.127,.144,cantilever-y+.19,steel,10);
      }
    }
  }
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const x=1849+i*8.15,z=855.948+j*8.176+(i%2?1.364:0);
    if((i===0&&(j===0||j===5))||(j===2&&i<5)||(i>1&&i<4&&j===0))continue;
    b.cyl(x,ledge+.285,z,1.118,1.2,.626,steel,15);
    b.cyl(x,ledge+.666,z,.836,1.019,.202,0xeff4f1,15);
  }
  b.box(1864,ledge+.1,875.13,39.6,.59,4.741,white);
  curtain(b,1864,ledge+.085,877.551,38.909,.714,24,1,steel,0x6e8d92);
  roofServices(b,1870,ledge,858.53,0,4);
  b.box(cx,height-.381,cz,10.48,3.296,16.366,0xd4d8d6,S.stone);
  for(let j=0;j<4;j++)roofServices(b,cx,height+1.301,cz-5.369+j*3.384,0,3);
  const a=-.144;
  for(let t of [a,1.281]){
    const [x,,z]=ellipse(t,1.008);
    const facing=Math.atan2(-17.51*Math.sin(t),12.49*Math.cos(t));
    b.in(x,0,z,facing,()=>{
      slidingDoors(b,0,w.floor(x,z,null)+.062,.204,4.32,3.55,0xbcc3c9);
      b.box(0,10.042,.239,5.226,.57,.372,0x153768);
      words(b,0,10.063,.434,3.884,.269,'Cegid',0xffffff,1,1);
    });
  }
  // Project each raised letter onto its own tangent. From a distance
  // the two signs read along the curve instead of floating above it.
  for(const a of [-1.25,1.019]){
    const glyphs=[['C',-3.267,1.864],['e',-1.382,1.716],['g',.429,1.926],['i',1.814,.708],['d',3.263,1.839]];
    for(let [char,offset,width] of glyphs){
      const t=a+offset/16.203,p=ellipse(t,1.013),A=Math.atan2(-17.503*Math.sin(t),12.489*Math.cos(t));
      b.in(p[0],35.609,p[2],A,()=>{
        words(b,.061,-.108,.039,width,2.208,char,0x13203d,1,.21);
        words(b,0,0,.149,width,2.22,char,0xeffbff,1,.21);
      });
    }
  }
  b.in(1931.94,w.floor(1931.94,887),887.06,-.654,()=>{
    b.box(0,1.026,0,1.648,2.498,.231,0x12356c);
    b.box(0,2.193,0,1.663,.087,.257,0xe57940);
    words(b,0,1.789,.13,1.24,.311,'Cegid',white,1);
    words(b,0,.61,.131,1.417,.136,'PRIMAVERA',white,0,2.76);
    words(b,0,.239,.131,1.217,.107,'74  •  BRAGA',white,1);
  });
}

export function registerEnterprise(w,site,remove){
  remove(prima,shops);
  const tower=w.byId.get(prima);
  tower.height=35.402;tower.style={color:0x47739d};tower.roof=false;
  w.byId.get(shops).height=9.78;
  site(cx,cz,443,primavera);
  registerFactories(w,site,boschSign,solarRows);
}

function boschSign(b,x,y,z,k=1){
  const u=x-6.121*k;
  for(let i=0;i<2;i++){
    const c=i?0xb8c3cc:0x495661,d=z+i*.12;
    b.arc(u,y,d,1.094*k,.163*k,.24*k,c,30,1.094*k,0,TAU);
    for(let s of both){
      b.box(u+s*.554*k,y,d,.128*k,1.44*k,.158*k,c);
      b.arc(u,y,d,.773*k,.143*k,.173*k,c,12,.773*k,(s<0?0:Math.PI)-.851,(s<0?0:Math.PI)+.851);
    }
    for(let j of both)b.box(u,y+j*.27*k,d,1.063*k,.117*k,.163*k,c);
  }
  words(b,x+.065,y-.09,z+.062,8.831*k,1.962*k,'BOSCH',0x542a2a,1,1.87);
  words(b,x,y,z+.237*k,8.832*k,1.965*k,'BOSCH',0xd51420,1,1.87);
}

function solarRows(b,X,y,Z,A,W,D,rows,split=2){
  b.in(X,y,Z,A,()=>{
    const k=D/rows;
    for(let i=0;i<rows;i++){
      const z=(i+.5)*k-D/2,sz=Math.min(3.845,k*.67);
      for(let j=0;j<split;j++){
        const d=W/split,x=(j+.5)*d-W/2;
        const lo=x-d/2+.63,hi=x+d/2-.63;
        if(hi-lo<.15)continue;
        b.box(x,.092,z,hi-lo,.179,sz,0x495969);
        b.face([lo,.517,z-sz/2],[lo,.219,z+sz/2],[hi,.219,z+sz/2],[hi,.517,z-sz/2],0x293d53,S.glass,[0,0,0,1,(hi-lo)/2,1,(hi-lo)/2,0]);
        for(let l=lo;l<=hi;l+=2.149)b.beam([l,.543,z-sz/2],[l,.25,z+sz/2],.062,.073,0x98a7ab);
        b.box(x,.534,z-sz/2,.01+hi-lo,.061,.084,steel);
        b.box(x,.268,z+sz/2,.01+hi-lo,.049,.097,steel);
      }
    }
  });
}


