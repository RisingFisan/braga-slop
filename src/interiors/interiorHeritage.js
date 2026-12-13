import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';
import {TAU,rng} from '../core/math.js';
import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {ivory,steel,gold,chrome,frame} from './interiorObjects.js';

// A glazed cut-out rather than a transparent overlay. The player can look
// through the pavement into the remains of the house preserved in situ.
export function paving(room){
  if(!room.dig)return new T.PlaneGeometry(room.width,room.depth).rotateX(-Math.PI*.5);
  const {sizeX:X,sizeZ:Z,width:w,depth:d,dig:{left,right,front,back}}=room;
  const g=new Batch();
  function patch(a,b,c,e){
    const u=(a+X)/w,v=(Z-e)/d,U=(b+X)/w,V=(Z-c)/d;
    g.face([a,0,e],[b,0,e],[b,0,c],[a,0,c],ivory,0,[u,v,U,v,U,V,u,V]);
  }
  patch(-X,left,-Z,Z);patch(right,X,-Z,Z);
  patch(left,right,-Z,back);patch(left,right,front,Z);
  return g.build();
}

export function romanHouse(b,room,material){
  const {left,right,front,back}=room.dig;
  const w=right-left,d=front-back,r=rng(1796);
  b.in((left+right)*.5,0,(front+back)*.5,0,()=>{
    b.box(0,-1.342,0,w+.124,.211,d+.124,0xb06641,S.earth);
    for(const s of [-1,1]){
      b.box(s*(w+.08)*.5,-.666,0,.097,1.336,d+.187,0x806848,S.stone);
      b.box(0,-.666,s*(d+.08)*.5,w+.08,1.336,.097,0x836953,S.stone);
      b.box(s*w*.5,-.129,0,.126,.069,d,0xffd999,S.lamp);
      b.box(s*w*.5,.014,0,.082,.038,d+.068,0x252d2d);
      b.box(0,.014,s*d*.5,w+.067,.038,.071,0x252d2d);
    }
    const masonry=(x,z,length,a)=>{
      b.in(x,0,z,a,()=>{
        for(let i=0;i<4;i++){
          let left=-length*.5;
          while(left<length*.5-.056){
            const width=Math.min(length*.5-left,.277+r()*.223);
            const c=tint(0xb7a58d,.76+.306*r());
            if(i<3||r()<.774)b.box(left+width*.5,-1.113+i*.186,(r()-.5)*.064,width-.014,.175+r()*.034,.237+r()*.102,c,S.granite,.448);
            left+=width;
          }
        }
      });
    };
    masonry(-.369,0,d-.091,Math.PI*.5);
    for(const z of [-d*.311,.434,d*.332])masonry(.37,z,.982,0);
    for(const z of [-d*.161,d*.197]){
      b.cyl(.574,-1.168,z,.191,.221,.162,0xc0ad8e,11);
      b.cyl(.574,-.847,z,.119,.162,.489,0xcaba9b,11,S.granite);
      b.cyl(.574,-.594,z,.164,.149,.081,0xd1c4ab,11);
    }
    for(let i=0;i<103;i++)b.ell((r()-.5)*1.78,-1.225,(r()-.5)*d,.021+r()*.057,.019+r()*.031,.035+r()*.032,tint(0x935835,.76+r()*.32),5,3);
    b.pane(0,-.019,0,w,.028,d);
    b.box(0,.014,0,.029,.027,d,steel);
    const n=Math.ceil(d/1.49);
    for(let i=1;i<n;i++)b.box(0,.013,(i/n-.5)*d,w,.026,.037,steel);
    // A small brass interpretation plate on the glass by the entrance.
    b.box(0,.023,d*.5-.293,1.206,.026,.391,gold);
    b.box(0,.041,d*.5-.293,1.157,.016,.349,0x44332a);
  });
  const letters=new Batch();
  words(letters,0,.057,0,1.069,.093,'DOMUS ROMANA',0xffe6aa,2);
  words(letters,0,-.073,0,.711,.044,'SÉCULOS III – V',ivory,0,4);
  const shape=letters.build();
  shape.rotateX(-Math.PI*.5);
  shape.translate((left+right)*.5,.052,front-.293);
  const label=new T.Mesh(shape,material);
  room.root.add(label);
}

export function coffeeRoaster(b){
  b.box(0,.188,0,1.481,.341,1.031,0x3e2d22);
  b.box(0,.371,0,1.518,.037,1.082,gold);
  b.box(0,.434,-.01,1.267,.084,.815,steel);
  b.box(0,.669,-.093,1.041,.429,.612,0x283332);
  b.ell(0,.991,-.058,.44,.429,.404,0x273432,17,9);
  b.arc(0,.987,.311,.39,.029,.051,gold,22,.388,0,TAU);
  b.ell(0,.989,.303,.277,.277,.054,0x824a26,14,6);
  b.arc(0,.986,.364,.24,.016,.025,gold,22,.24,0,TAU);
  b.cyl(0,1.447,-.077,.292,.112,.239,0xab6b37,16);
  b.cyl(0,1.577,-.077,.311,.311,.037,gold,16);
  b.cyl(0,1.644,-.077,.196,.275,.104,0x4f4b39,14);
  b.cyl(0,1.748,-.077,.049,.051,.125,gold,11);
  for(const s of [-1,1]){
    b.cyl(s*.495,.985,-.202,.061,.084,1.011,gold,11);
    b.cyl(s*.495,1.483,-.202,.114,.114,.046,steel,11);
    b.box(s*.35,1.408,-.202,.286,.043,.039,gold);
  }
  b.cyl(-.551,1.711,-.284,.062,.063,.366,steel,11);
  b.box(0,.689,.409,.198,.188,.207,0xb2753c);
  b.box(0,.327,.573,.791,.271,.022,0x3f3925);
  words(b,0,.366,.591,.745,.059,'A BRASILEIRA',ivory,2);
  words(b,0,.269,.591,.517,.039,'TORREFAÇÃO',gold,0,4.2);
  words(b,0,.998,.377,.266,.144,'AB',gold,2);
}

// The dark, floral encaustic floor at Café Vianna. Stamp one repeating tile
// so the cost is independent of the number of seats in the room.
export function viannaFloor(g,w,d){
  const can=document.createElement('canvas');
  can.width=can.height=96;
  const t=can.getContext('2d');
  t.fillStyle='#653a24';t.fillRect(0,0,96,96);
  t.lineWidth=2;t.strokeStyle='#321e17';t.strokeRect(0,0,96,96);
  t.translate(48,48);
  for(let i=0;i<4;i++){
    t.rotate(Math.PI*.5);
    t.strokeStyle='#ead8a9';t.lineWidth=3;
    t.beginPath();t.moveTo(0,-4);t.bezierCurveTo(-3,-8,-24,-21,-14,-32);
    t.bezierCurveTo(-9,-42,9,-42,14,-32);t.bezierCurveTo(24,-21,3,-8,0,-4);t.stroke();
    t.fillStyle='#e1bb8a';t.beginPath();t.ellipse(0,-23,6,12,0,0,TAU);t.fill();
    t.fillStyle='#ca7351';t.beginPath();t.arc(0,-23,4,0,TAU);t.fill();
    t.fillStyle='#371e15';t.beginPath();t.arc(-48,-48,19,0,TAU);t.fill();
    t.strokeStyle='#d8a977';t.beginPath();t.arc(-48,-48,13,0,TAU);t.stroke();
    t.beginPath();t.arc(-27,-27,6,0,TAU);t.stroke();
  }
  for(let x=-w*.5;x<w*.5;x+=.459)for(let z=-d*.5;z<d*.5;z+=.459)g.drawImage(can,x,z,.463,.463);
}

export const colours=[0xc82b2c,0x11855e,0xd7aa0e,0x2165b4];
export function biraWall(b,w,H){
  b.panel(0,H*.5,.009,w,H,0xc98255,S.brick,w/2.331,H/2.331);
  const n=Math.ceil(w/2.984);
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5),W=w/n*.773;
    b.in(x,1.971,.042,0,()=>{
      b.box(0,0,0,W,1.236,.058,0xf5ebd7);
      frame(b,0,0,.039,W,1.236,colours[i%4],.046,.078);
      if(i%2===0){
        for(const s of [-1,1]){
          b.poly([[0,-.456],[s*.386,-.013],[s*.42,.293],[s*.308,.433],[s*.164,.461],[0,.276]],.043,.013,colours[i%4]);
          b.ell(s*.164,.224,.056,.076,.079,.011,ivory,7,4);
          b.ell(s*.163,.223,.071,.032,.031,.011,colours[(i+2)%4],7,4);
          b.poly([[s*.451,-.126],[s*.691,.248],[s*.694,.014],[s*.836,.031],[s*.634,-.154]],.043,.007,0x174555);
        }
        b.ell(0,.011,.061,.067,.067,.011,0xffc33e,8,4);
      }else{
        b.box(0,-.196,.124,W,.062,.219,gold);
        for(let j=0;j<4;j++){
          const x=W*((j+.5)/4-.5),c=colours[(i+j)%4];
          b.ell(x,.032,.057,.207,.207,.025,c,13,6);
          b.ell(x,.032,.072,.16,.16,.026,ivory,13,6);
          for(let k=0;k<6;k++)b.ell(x+.069*Math.cos(k*TAU/6),.032+.069*Math.sin(k*TAU/6),.109,.031,.027,.011,c,7,3);
        }
      }
    });
  }
}
