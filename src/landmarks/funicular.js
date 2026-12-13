import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {label,cap,dark,stone,gilt,light,hipRoof,white,iron,both,pillar} from '../scenery/architecture.js';
import {INCLINE as I,railY,railXY,inclineStart,inclineEnd} from '../world/sites/incline.js';
import {smoothstep,mix,TAU,clamp} from '../core/math.js';
import {classicLamp,planter} from '../scenery/props.js';

const forest=0x203e36,sage=0x547b65,honey=0xc99759,cream=0xffecc8,steel=0x766552,black=0x252928;
const slope=I.rise/I.length;
function tracks(b,w){
  b.in(I.x,0,I.z,I.a,()=>{
    for(let i=0;i<50;i++){
      const u=i*I.length/50,q=(i+1)*I.length/50;
      const y=railY(u),Y=railY(q);
      b.face([u,y+.052,3.8],[q,Y+.052,3.8],[q,Y+.052,-3.8],[u,y+.052,-3.8],0x987960,S.graniteFloor,[0,0,2,0,2,3,0,3]);
      for(let j of both){
        let v=j*1.713;
        for(let s of [-.693,0,.693]){
          let col=s?0x726556:0x5c513e;
          b.beam([u,y+.264,s+v],[q,Y+.264,s+v],.144,.099,col);
          if(s)b.beam([u,y+.359,s+v],[q,Y+.359,s+v],.032,.129,0xb7af99);
        }
        for(let k=0;k<6;k++){
          const x=mix(u,q,k/6);
          b.box(x,railY(x)+.128,v,.189,.162,2.528,0x684d3e);
        }
        b.beam([u,y+.031,j*3.94],[q,Y+.031,j*3.94],.787,.46,stone,S.granite);
        if(u>14&&u<I.length-14){
          b.box(u,y+.798,j*3.957,.079,1.56,.079,iron);
          for(let h of [.72,1.452])b.beam([u,y+h,j*3.957],[q,Y+h,j*3.957],.055,.052,iron);
        }
      }
    }
    for(let i=0;i<3;i++){
      b.beam([8,railY(8)+.188,-.148+.148*i],[I.length-6,railY(I.length-6)+.188,-.148+.148*i],.041,.051,0x3d3b39);
    }

    // Steel deck and stone abutments over Estrada de Bom Jesus.
    for(let s of both){
      const U=171.67+s*10.47;
      b.box(U,railY(U)-5.081,0,1.164,10.48,8.133,stone,S.granite);
      b.box(U,railY(U)-.435,0,1.7,.382,8.704,light);
      for(let j=0;j<10;j++){
        const a=161.02+j*2.15,x=a+2.151,z=s*3.996;
        b.beam([a,railY(a)-.967,z],[x,railY(x)-.967,z],.149,.209,iron);
        b.beam([a,railY(a)-.914,z],[x,railY(x)-.048,z],.127,.084,iron);
        b.beam([a,railY(a)-.048,z],[x,railY(x)-.914,z],.127,.084,iron);
        b.box(a,railY(a)-.423,z,.14,1.104,.198,iron);
        if(s===1)b.box(a,railY(a)-.22,0,.225,.338,8.444,iron);
      }
    }
    // Lower station at Tenões, with a higher roof along the incline.
    b.in(-1.921,I.base,0,Math.PI/2,()=>{
      for(let s of both){
        b.box(7.709*s,3.606,-4.915,4.417,8.094,10.38,0xffedc7,S.stucco);
        b.box(7.717*s,.481,-4.815,4.522,1.686,10.747,stone,S.ashlar);
        b.box(7.717*s,3.705,.376,2.609,3.631,.187,forest);
        b.panel(7.717*s,3.706,.482,2.274,3.228,cream,S.window);
        hipRoof(b,s*7.701,7.535,-4.862,5.235,11.204,1.96,0x923f25);
        cap(b,7.702*s,7.251,.051,4.827,.847,white);
        pillar(b,s*5.09,0,1.141,.544,7.651,stone);
        b.box(s*5.103,4.136,1.182,.329,7.035,.358,forest);
        for(let k=0;k<3;k++){
          b.box(s*5.105,6.311+k,-3.17-k*4.29,.389,9.112+k*.82,.462,forest);
          b.beam([s*5.105,7.575+k*1.82,-2.889-k*4.12],[s*3.512,8.816+k*1.82,-2.889-k*4.12],.138,.167,cream);
        }
        b.beam([s*5.04,5.009,1.136],[s*3.371,7.141,1.136],.15,.188,forest);
        b.box(s*3.527,1.221,.133,.281,2.46,.275,forest);
        for(let j=0;j<9;j++)b.box(s*4.275,.12+j*.1045,-j*.491,1.268,.376+j*.209,.511,stone,S.granite);
        classicLamp(b,s*7.049,0,2.841);
        planter(b,s*4.938,0,2.451,184+s,.941);
      }
      b.box(0,6.734,1.017,11.051,1.955,.617,forest);
      b.box(0,7.331,.366,11.81,.53,3.661,0xecc78d);
      label(b,0,6.439,1.34,8.397,1.117,12);
      b.tri([-5.72,7.515,1.825],[5.72,7.515,1.825],[0,9.855,1.825],cream);
      for(let s of both){
        b.face([0,9.885,2.14],[0,15.763,-13.1],[s*6.147,13.366,-13.1],[s*6.147,7.43,2.14],0xbf6342,S.roof,[0,0,0,5,2,5,2,0]);
        b.beam([0,9.888,2.174],[s*6.147,7.398,2.174],.264,.512,forest);
        for(let i=1;i<=13;i++)b.box(s*i*.426,9.405-i*.174,2.116,.165,.424,.129,honey);
      }
      label(b,0,8.229,1.865,5.609,.684,11);
      b.box(0,.153,.144,5.941,.358,.436,stone);
    });
    // The upper landing is open on the side facing the sanctuary.
    const top=I.length;
    b.in(top-5.176,railY(top)-2.517,0,0,()=>{
      for(let j of both){
        for(let k of both){
          b.box(k*4.87,2.946+k*2.169,j*4.246,.221,6.649,.215,forest);
          b.beam([k*4.889,4.91+k*2.169,j*4.237],[k*4.889,6.408+k*2.169,j*2.664],.157,.159,cream);
        }
        b.beam([-5,4.225,4.25*j],[5,8.724,4.25*j],.31,.53,forest);
        b.face([-6,5.374,0],[6,10.883,0],[6,9.202,4.778*j],[-6,3.682,4.778*j],0xba6441,S.roof,[0,0,4,0,4,2,0,2]);
        for(let k=0;k<20;k++){
          b.box(-4.65+.5*k,-.579+k*.115,4.413*j,.539,1.39+k*.23,1.743,stone,S.granite);
          if(k%2===0)b.box(-4.65+.5*k,.58+k*.23,j*5.193,.053,1.04,.056,forest);
        }
        b.beam([-4.695,1.09,j*5.193],[4.904,5.51,j*5.193],.073,.092,forest);
      }
      b.box(4.959,8.23,0,.266,1.129,9.027,forest);
      b.in(5.122,8.23,0,-Math.PI/2,()=>label(b,0,0,0,6.697,.824,12));
    });
  });
}
function carriage(b,idx) {
  // A stepped body on a chassis that stays parallel to the rack.
  const ends=4.375;
  const color=idx===0?forest:0x263e39;
  for(let s of both){
    let z=s*1.132;
    for(let [y,thick,c] of [[.82,.57,black],[1.121,.179,iron],[1.289,.123,honey],[2.312,.11,cream],[3.6,.184,color],[3.774,.166,honey],[3.929,.232,forest]]){
      b.beam([-ends,y-ends*slope,z],[ends,y+ends*slope,z],thick,.149,c);
    }
    for(let i=0;i<7;i++){
      const x=-ends+i*1.25,dx=x+1.25,dy=x*slope,DY=dx*slope;
      for(let [low,high,c,t] of [[1.292,2.306,cream,0],[2.327,3.616,0x35434a,S.glass]]){
        b.face([x,dy+low,z],[dx,DY+low,z],[dx,DY+high,z],[x,dy+high,z],c,t);
      }
      const u=x+.626,y=u*slope;
      b.box(u,y+1.831,z+s*.068,.916,.542,.048,0xc0ad7b);
      b.box(u,y+1.831,z+s*.105,.799,.451,.05,0xf5edd1);
      b.box(x,dy+2.512,z,.112,2.449,.173,forest);
      b.box(x,dy+2.596,z+s*.111,.032,2.223,.053,honey);
      b.box(x+.617,1.251+y,0,1.245,.198,2.369,umber);
    }
    b.box(ends,ends*slope+2.512,z,.12,2.47,.173,forest);
    b.face([-4.868,4.294-4.868*slope,0],[4.867,4.294+4.867*slope,0],[4.867,3.971+4.867*slope,1.413*s],[-4.868,3.971-4.868*slope,1.413*s],0x192f2c);
    b.beam([-4.868,3.924-4.868*slope,1.413*s],[4.867,3.924+4.867*slope,1.413*s],.132,.176,honey);
    for(let x of [-3.208,2.972]){
      b.ell(x,.632+x*slope,s*.714,.462,.431,.129,black,8,5);
      b.ell(x,.632+x*slope,s*.823,.239,.237,.083,metal,8,4);
    }
    b.in(ends*s,ends*s*slope,0,-s*Math.PI/2,()=>{
      b.box(0,1.176,0,2.356,1.21,.167,color);
      b.box(0,1.916,.011,2.3,.954,.131,cream);
      b.box(0,2.982,.011,2.276,1.389,.106,0x1d343b,S.glass);
      for(let j of [-1,0,1])b.box(j*1.059,2.978,.091,.109,1.327,.143,honey);
      for(let j of [1.435,2.311,3.678])b.box(0,j,.091,2.37,.111,.111,forest);
      b.box(0,3.78,0,2.42,.253,.269,forest);
      b.box(0,1.096,.405,2.04,.186,.706,iron);
      for(let j of both){
        b.box(j*.872,1.464,.713,.113,1.056,.109,iron);
        b.box(j*.656,.767,.611,.366,.382,.362,0x151b1c);
        b.ell(j*.736,1.818,.179,.208,.213,.228,0x4c4940,8,5);
        b.ell(j*.736,1.818,.334,.148,.152,.093,0xffe6a3,8,4);
      }
      b.box(0,1.931,.724,1.815,.075,.088,iron);
      b.box(0,2.015,.113,.311,.493,.054,0x674b31);
      for(let k=0;k<=idx;k++)b.box(-.063*idx+k*.119,2.014,.151,.049,.347,.052,cream);
    });
  }
}
const umber=0x784c35,metal=0xa99c7e;
export function registerLift(w,site,remove){
  remove(824194596);
  site(3807,-532,519,tracks);
}

export class Elevador{
  constructor(scene,mat,w){
    this.w=w;
    this.cars=[0,1].map(i=>{
      let b=new Batch();carriage(b,i);
      const car=b.mesh(mat.main);
      scene.add(car);car.rotation.y=-I.a;return car;
    });
    this.fraction=0;this.place(0);
  }
  place(fraction) {
    this.fraction=fraction;
    for(let i=0;i<2;i++){
      const u=mix(5.456,I.length-5.656,i===0?fraction:1-fraction);
      const [x,z]=railXY(u,i===0?1.713:-1.713);
      this.cars[i].position.set(x,railY(u),z);
    }
  }
  ride(game,up) {
    const d=game.driver;
    const car=up?this.fraction:1-this.fraction;
    d.ride={up,car,elapsed:0,duration:16};
    d.walker.root.visible=false;
    game.hud.renderHints();this.step(game,0);
  }
  step(game,dt) {
    const d=game.driver,r=d.ride,cam=game.camera;
    r.elapsed+=dt;
    const t=clamp(r.elapsed/r.duration,0,1);
    const f=smoothstep(0,1,t);
    const along=r.up?f:1-f;
    const u=mix(5.456,I.length-5.656,along);
    this.place(r.car===0?along:1-along);
    const seat=this.cars[r.car].position;
    d.p.x=seat.x;d.p.z=seat.z;d.p.y=seat.y;
    d.walker.root.visible=false;
    // Swing from the track to a three-quarter view as the counterweight passes.
    const pan=smoothstep(.15,.83,t);
    const middle=Math.sin(Math.PI*pan);
    const open=smoothstep(24,46,Math.min(u,I.length-u));
    const offset=r.up?mix(-12.42,11.44,pan):mix(11.44,-12.42,pan);
    const sign=r.car===0?1:-1;
    const side=mix(1.33,5.87+9.62*middle,open)*sign;
    const [ex,ez]=railXY(u+offset,side);
    const [tx,tz]=railXY(u-offset*.088,sign*1.52*(1-middle));
    const base=railY(u+offset);
    const ey=mix(base+3.578,Math.max(this.w.height(ex,ez)+5.52,seat.y+5.25+slope*offset+5.64*middle),open);
    cam.position.set(ex,ey,ez);
    cam.lookAt(tx,seat.y+2.066-slope*offset*.093,tz);
    d.yaw=Math.atan2(tx-ex,ez-tz);
    if(t===1){
      d.ride=null;const p=r.up?inclineEnd:inclineStart;
      d.travel(p.x,p.z,p.a,false);
      game.hud.refresh();game.follow(true);
      game.say('pin',r.up?'Bom Jesus do Monte':'Tenões','Funicular ride complete');
      game.audio.cue('bell');
    }
  }
}

