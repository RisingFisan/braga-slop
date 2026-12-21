import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {rng,hash,choose,TAU} from '../core/math.js';
import {words} from '../render/lettering.js';

export const ivory=0xfff7df,chrome=0xc4c9c4,gold=0xd0a461,steel=0x32383b;

// The stocked portions of an aisle, pastry trays, bottle displays and place
// settings are reused, independently of the shape of the room.
export class Fittings extends Batch {
  constructor(){
    super();
    this.glass=new Batch();
    this.copies=new Map();
  }
  pane(x,y,z,w,h,d=0){
    this.glass.in(...this.xyz(x,y,z),Math.atan2(this.sn,this.cs),g=>{
      if(d)g.box(0,0,0,w,h,d,0xffffff);
      else g.panel(0,0,0,w,h,0xffffff);
    });
  }
  copy(key,x,y,z,a,build,sx=1,sy=sx,sz=sx){
    let set=this.copies.get(key);
    if(!set){
      const shape=new Batch();
      build(shape);
      set={shape,list:[]};
      this.copies.set(key,set);
    }
    const t=-Math.atan2(this.sn,this.cs)-a;
    const transform=new T.Matrix4().makeRotationY(t);
    transform.scale(new T.Vector3(sx,sy,sz));
    transform.setPosition(...this.xyz(x,y,z));
    set.list.push(transform);
  }
  finish(root,material){
    const shell=this.mesh(material,false,false);
    shell.userData.roomShell=true;
    // Let opaque room surfaces populate depth before exterior scenery.
    shell.renderOrder=-2;
    root.add(shell);
    if(this.glass.index.length){
      const glass=new T.MeshPhongMaterial({color:0xabdaef,shininess:85,specular:0x9ec3ce,
        transparent:true,opacity:.123,depthWrite:false,side:T.DoubleSide});
      glass.forceSinglePass=true;
      const m=this.glass.mesh(glass,false,false);
      m.userData.ownMat=true;
      root.add(m);
    }
    for(const {shape,list,front} of this.copies.values()){
      const m=new T.InstancedMesh(shape.build(),front&&material._front||material,list.length);
      m.userData.roomCopies=true;
      m.renderOrder=-1;
      for(let i=0;i<list.length;i++)m.setMatrixAt(i,list[i]);
      m.computeBoundingSphere();
      root.add(m);
    }
  }
}

export function cabinet(b,x,y,z,w,h,d,c,accent){
  b.box(x,y,z,w,h,d,c);
  const front=z+d*.5+.003;
  b.panel(x,y,front,w-.065,h-.069,tint(c,.83));
  b.panel(x,y,front+.003,w-.097,h-.1,tint(c,1.08));
  if(accent)b.box(x,y+h*.32,front+.018,Math.min(w*.41,.18),.023,.036,accent);
}

export function frame(b,x,y,z,w,h,c,thickness=.038,depth=.046){
  for(const s of [-1,1]){
    b.box(x+s*w*.5,y,z,thickness,h,depth,c);
    b.box(x,y+s*h*.5,z,w+thickness,thickness,depth,c);
  }
}

// Outline a large four-pane picture frame with moulded corners. The cityscape
// inside is built in clay and cobalt, like the azulejo panels in local cafés.
export function panorama(b,x,y,z,w,h,q){
  b.copy('panorama',x,y,z,0,g=>{
    const blue=q.tile?0x2d5581:0x674631,sky=q.tile?0xd4e7e8:0xe9cf9e,land=q.tile?0x77a4bb:0xb1845a;
    const ink=q.tile?0x203e6f:0x42291c;
    g.box(0,0,0,2,1.12,.043,ivory);
    g.panel(0,0,.026,1.922,1.035,sky);
    g.ell(-.5,.231,.031,.13,.13,.002,ivory,16,5);
    for(const s of [-1,1]){
      g.poly([[s*.96,-.505],[s*.96,.04],[s*.63,.115],[s*.44,.031],[s*.19,.052],[0,.089],[0,-.505]],.038,0,land);
      for(let i=0;i<6;i++){
        const X=s*(.356+i*.101),Y=.119+.062*Math.cos(2.34*i),c=i%2?blue:ink;
        g.panel(X,-.123,.042,.015,.254,c);
        g.ell(X,-.018,.044,.061,Y,.004,c,7,5);
      }
    }
    // Bom Jesus do Monte, with its twin towers and zigzag staircase.
    g.panel(0,.084,.06,.653,.062,ink);
    g.panel(0,.194,.061,.46,.206,ivory);
    g.tri([-.15,.282,.064],[.15,.282,.064],[0,.401,.064],blue);
    g.tri([-.103,.296,.067],[.103,.296,.067],[0,.378,.067],ivory);
    for(const s of [-1,1]){
      const X=s*.202;
      g.panel(X,.264,.07,.111,.318,blue);
      g.panel(X,.255,.073,.085,.293,ivory);
      g.panel(X,.357,.076,.048,.077,ink);
      g.tri([X-.068,.419,.074],[X+.068,.419,.074],[X,.48,.074],blue);
      for(const Y of [.134,.227])g.panel(X,Y,.076,.05,.052,blue);
      for(let i=0;i<4;i++){
        const Y=.031-.139*i,u=.29+i*.119,v=.085+i*.067;
        g.panel(s*(u+v)*.5,Y,.084,u-v+.048,.025,ink);
        g.beam([s*u,Y,.082],[s*v,Y-.118,.082],.035,.007,ivory);
        g.beam([s*u,Y-.028,.081],[s*v,Y-.15,.081],.028,.007,blue);
        g.panel(s*u,Y+.013,.087,.033,.073,ivory);
      }
    }
    g.panel(0,.155,.069,.081,.119,ink);
    g.arc(0,.215,.072,.036,.012,.008,blue);
    g.panel(0,.265,.069,.075,.035,ink);
    if(q.tile){
      for(let i=-6;i<=6;i++)g.panel(i/7,0,.095,.002,1.03,0x899ca8);
      for(let i=-3;i<=3;i++)g.panel(0,i/7,.095,1.925,.003,0x899ca8);
    }
    frame(g,0,0,.06,2,1.102,q.trim,.063,.151);
    frame(g,0,0,.141,1.904,1.012,q.heritage?gold:q.wood,.026,.014);
  },w*.5,h/1.125,1);
}

export function potPlant(b,x,y,z,scale,c){
  b.copy('palm'+c,x,y,z,0,g=>{
    g.cyl(0,.25,0,.25,.19,.5,c,12);
    g.cyl(0,.44,0,.265,.265,.045,tint(c,.72),12);
    g.cyl(0,.496,0,.233,.233,.017,0x48392b,12);
    const r=rng(565);
    for(let i=0;i<17;i++){
      const a=i*2.39,l=.2+r()*.217,h=1.044+.52*r();
      g.in(0,0,0,a,()=>{
        const green=choose(r,[0x557638,0x7d933e,0x65894b,0x396c4a,0x376b38]);
        g.beam([.021,.473,0],[l*.67,h-.187,0],.014,.016,0x577838);
        for(const s of [-1,1]){
          const A=[l*.22,h-.512,0],B=[l*.64,h-.164,s*.065],C=[l*.726,h-.091,0],D=[l,h,0];
          g.tri(A,B,C,s>0?green:tint(green,.77));
          g.tri(C,B,D,s>0?tint(green,1.09):green);
        }
      });
    }
  },scale);
}

export function register(b,x,y,z,q){
  b.in(x,y,z,0,()=>{
    b.box(0,.021,-.11,.316,.043,.249,steel);
    b.box(0,.135,-.143,.071,.223,.071,0x262925);
    b.box(0,.236,-.143,.39,.244,.056,0x222326);
    b.panel(0,.246,-.112,.351,.175,0x354447);
    words(b,0,.261,-.106,.305,.046,'BEM-VINDO',0xc5ffd1,1);
    b.panel(0,.187,-.105,.299,.009,q.accent);
    b.box(.227,.03,.067,.097,.06,.143,0x353942);
    b.box(.227,.065,.044,.073,.014,.056,0x99dbd2,S.lamp);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
      b.box(.205+i*.021,.064,.089+j*.014,.016,.01,.01,j===2?[0xc64844,0xe4c525,0x77b04c][i]:ivory);
    b.box(-.281,.049,-.128,.145,.096,.175,0x2c3537);
    b.box(-.281,.11,-.109,.089,.056,.008,ivory);
  });
}

// Hanging light families share the same mount but differ in their diffuser,
// metalwork and the amount of visible filament.
export function pendant(b,x,z,h,bottom,q){
  const y=bottom+.155,shade=q.asian?0xce4731:q.heritage?gold:q.belga?ivory:q.trim;
  b.box(x,(h+y)*.5,z,.014,h-y,.014,steel);
  b.cyl(x,h-.021,z,.089,.089,.042,shade,9);
  b.copy('pendant',x,y,z,0,g=>{
    if(q.heritage){
      g.lathe(0,0,0,[[-.229,.027],[-.148,.091],[-.112,.034],[.1,.09],[.251,.039]],gold,9);
      for(let i=0;i<6;i++)g.in(0,0,0,i*TAU/6,()=>{
        g.beam([0,-.134,0],[.281,-.045,0],.027,.023,0xc99c46);
        g.cyl(.285,-.029,0,.072,.034,.039,gold,9);
        g.ell(.285,.063,0,.041,.092,.041,0xffdb9c,8,4);
        g.cyl(.285,.084,0,.065,.057,.142,0xffe6bc,8,S.lamp);
        g.cyl(.238,-.134,0,.021,.005,.12,ivory,6);
      });
    }else if(q.asian){
      g.ell(0,.042,0,.149,.209,.149,shade,12,8);
      for(let i=-3;i<=3;i++){
        const r=.156*Math.sqrt(1-(i*.24)**2);
        g.cyl(0,.042+i*.049,0,r,r,.009,0x6a2c25,12);
      }
      g.cyl(0,-.155,0,.063,.063,.026,steel,9);
      g.cyl(0,-.182,0,.041,.041,.028,0xffd792,9,S.lamp);
    }else{
      g.lathe(0,0,0,[[-.082,.199],[-.038,.184],[.089,.091],[.134,.05],[.16,.038]],shade,14);
      g.cyl(0,-.084,0,.206,.206,.019,tint(gold,1.11),14);
      g.cyl(0,-.099,0,.181,.181,.018,0xffe5ab,14,S.lamp);
      g.cyl(0,.143,0,.033,.033,.129,gold,9);
    }
  });
}

export function bottle(b,x,y,z,type,scale=1){
  const t=type%8;
  b.copy('bottle'+t,x,y,z,0,g=>{
    const c=[0x4c3920,0x294a30,0x572722,0x444227,0x413632,0x8c5225,0xa69b55,0x7db2bd][t];
    const label=[0xdda33d,0xf5df96,0xf0f0d7,0xd54930,0x4ca677,0x6587ba,0xe0c68e,0xe6eee6][t];
    g.lathe(0,0,0,[[0,.039],[.161,.04],[.193,.019],[.265,.015]],c,7);
    g.cyl(0,.081,0,.041,.041,.097,label,7);
    g.cyl(0,.246,0,.018,.018,.043,label,7);
    g.cyl(0,.267,0,.021,.021,.014,t%2?gold:steel,7);
    g.panel(0,.081,.042,.039,.033,c);
    g.panel(0,.061,.043,.028,.007,ivory);
  },scale);
}

export function bottleShelf(b,x,y,z,w,h,rows,q){
  const count=Math.floor(w/.133);
  b.box(x,y,z-.111,w,h,.051,q.belga?0x825c40:q.white?0xe5dcc4:0x704128);
  for(let j=0;j<rows;j++){
    const Y=y-h*.5+j*h/rows;
    b.box(x,Y,z+.035,w+.019,.038,.341,q.belga?chrome:q.wood);
    b.box(x,Y-.013,z+.201,w,.008,.01,q.belga?0xfff4da:gold,S.lamp);
    for(let i=0;i<count;i++){
      const t=hash(i+22,j+q.seed);
      if(t%13===1)continue;
      bottle(b,x+((i+.5)/count-.5)*w,Y+.019,z+.075,t,.84+(t%33)*.009);
    }
  }
  frame(b,x,y,z+.178,w,h,q.trim,.052,.09);
  if(q.belga){
    b.pane(x,y,z+.216,w,h);
    b.box(x,y,z+.221,.012,h,.016,chrome);
  }
}
