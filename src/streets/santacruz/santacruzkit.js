// Rua Nova de Santa Cruz. Helpers for the small tiled houses, the post-war
// apartment fronts and the shops set back beneath the Peões upper floors.
import {frame,clamp,mix} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {tint} from '../../render/geometry.js';
import {words} from '../../render/lettering.js';
import {building} from '../../scenery/modernkit.js';

export const ivory=0xf5f2e8,white=0xfaf9f4,stone=0xb6aea1,granite=0x938e85,
  black=0x253036,slate=0x45535b,silver=0xb9c0bf,blue=0x3b687e,
  glass=0x527283,wood=0x845536,terra=0xbd6648,both=[-1,1];
const glassPanes=[0x476777,0x354c56,0x52778b,0x7d9191,0x446679,0x394554];

export function glassDoor(b,x,y,W,H,metal=slate,detail=true,extra=false){
  const n=W<1.46?1:W>2.66?3:2;
  b.panel(x,y+H/2,.048,W+.12,H+.086,granite,S.stone,W,H);
  b.panel(x,y+H/2,.062,W,H,metal);
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*W;
    b.panel(u,y+H/2+.033,.076,W/n-.111,H-.225,0x374b56,S.glass);
    if(detail){
      b.panel(u,y+H*.814,.084,W/n-.088,.061,metal);
      if(extra)b.panel(u,y+1.236,.091,W/n-.09,.055,ivory);
    }
  }
  if(!detail)return;
  b.box(x,y+.047,.178,W+.191,.092,.403,stone,S.granite);
  b.box(x+(n===1?W*.32:-.102),y+1.04,.119,.039,.461,.081,0xc09758);
  if(n>1)b.box(x+.103,y+1.04,.119,.039,.461,.081,0xc09758);
  if(extra)return;
  b.panel(x-W/2-.157,y+1.25,.074,.154,.298,black);
  for(let i=0;i<5;i++)b.panel(x-W/2-.157,y+1.17+i*.041,.084,.112,.024,silver);
}

export function sash(b,x,y,W,H,seed,detail,metal=ivory,depth=.042){
  const g=glassPanes[Math.abs(seed)%glassPanes.length];
  if(detail===2){b.panel(x,y,depth,W,H,g,S.window);return}
  b.panel(x,y,depth,W+.066,H+.07,tint(metal,.64));
  b.panel(x,y,depth+.012,W,H,metal);
  b.panel(x,y,depth+.023,W-.102,H-.12,g,S.glass);
  if(detail===1)return;
  const n=Math.max(1,Math.round(W/.966));
  for(let i=1;i<n;i++)b.panel(x+W*(i/n-.5),y,depth+.029,.049,H-.085,metal);
  if(seed%4===0)b.panel(x,y+H*.219,depth+.032,W-.08,.043,metal);
  if(seed%5===1||seed%7===3){
    // Slatted external roller shutters, closed by different amounts.
    const d=H*(seed%3===0?.73:seed%3===1?.44:.21);
    const screen=seed%2?0xe9e5d7:0xd9d8d1;
    b.panel(x,y+H*.5-d*.5,depth+.041,W-.078,d,screen);
    for(let i=1;i<d/.099;i+=2)b.panel(x,y+H*.5-i*.099,depth+.047,W-.079,.019,tint(screen,.83));
  }
  b.panel(x,y+H*.5+.054,depth+.05,W+.113,.126,tint(metal,.929));
}

function flowerBox(b,x,y,z,W,seed){
  b.box(x,y,z,W,.193,.181,seed%2?0xa05d40:0xd7b588);
  for(let i=0;i<5;i++){
    const u=x+(i-2)*W*.175,v=y+.14+Math.sin(i+seed)*.047;
    b.panel(u,v,z+.013,.208,.18,i%2?0x48753f:0x5b8843);
    b.panel(u+.017,v+.075,z+.022,.095,.082,seed%3===2?0xefcee3:0xdc553f);
  }
}
export function balcony(b,x,y,W,d,c,mode,detail,seed){
  const dark=tint(c,.73),top=mode==='blue'?0x335676:mode==='iron'?slate:ivory;
  b.box(x,y,d*.48,W,.137,d+.1,c);
  if(mode==='stone'||mode==='blue'){
    b.box(x,y+.398,d,W,.821,.118,c);
    for(const k of both)b.panel(x+k*(W*.5-.09),y+.417,d+.062,.073,.82,dark);
    if(!detail){
      b.box(x,y+.965,d+.03,W,.047,.085,top);
      for(const k of [-.47,0,.47])b.panel(x+W*k,y+.878,d+.071,.032,.18,slate);
    }
  }else{
    if(mode==='glass')b.panel(x,y+.499,d,W-.09,.836,0x53798b,S.glass);
    b.box(x,y+.97,d,W,.055,.073,top);
    b.panel(x,y+.187,d+.01,W,.038,top);
    const n=mode==='glass'||detail?Math.max(2,Math.round(W/1.49)):Math.max(3,Math.floor(W/.218));
    for(let i=0;i<=n;i++)b.panel(x+W*(i/n-.5),y+.566,d+.02,
      mode==='glass'?.069:.035,.824,top);
  }
  if(detail)return;
  for(let k of both){
    const u=x+k*(W*.5-.05);
    if(mode==='stone'||mode==='blue')b.box(u,y+.451,d*.5,.08,.776,d-.031,c);
    else{
      b.box(u,y+.968,d*.5,.04,.055,d,top);
      b.box(u,y+.185,d*.5,.026,.037,d,top);
    }
  }
  if(seed%13===3&&W>1.31)flowerBox(b,x+W*.15,y+.94,d+.069,Math.min(W*.48,.86),seed);
  if(seed%17===2&&W>2.44){
    b.panel(x,y+.712,d+.08,W*.46,.617,seed%7<3?0x859eac:0xe9dfcb);
    b.panel(x,y+.512,d+.09,W*.46,.069,0xeee7db);
  }
}

function airUnit(b,x,y){
  b.box(x,y,.213,.748,.458,.391,0xdedbd2);
  b.panel(x-.116,y,.413,.363,.338,0x777e7d);
  for(let i=-3;i<=3;i++)b.panel(x-.116+i*.046,y,.419,.018,.33,0xbec5c2);
  b.panel(x+.222,y+.118,.416,.129,.048,0x417cb0);
  b.box(x,y-.259,.21,.76,.043,.423,slate);
}
export function plate(b,x,y,z,W,H,text,c=blue,ink=white,font=0,thin=false){
  if(W<=.3||H<=.05)return;
  b.box(x,y,z,W,H,thin?.046:.109,c);
  words(b,x,y+H*.023,z+(thin?.036:.069),W*.905,H*.5,text,ink,font);
}

// Clip each of the two sloping planes to the real outer wall instead of
// forcing the narrow, sometimes tapered, plots into rectangular roofs.
function tileRoof(b,h,c){
  const r=h.rings[0],{edge,rise,pitched}=c;
  if(!pitched||r.length>14||r.length<6)return;
  const j=(edge+r.length-2)%r.length;
  const a=Math.atan2(r[j+1]-r[edge+1],r[j]-r[edge]);
  const cs=Math.cos(a),sn=Math.sin(a);
  const pts=[];
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<r.length;i+=2){
    const x=r[i]-h.x,z=r[i+1]-h.z;
    const u=x*cs+z*sn,v=z*cs-x*sn;
    lo=Math.min(lo,v);hi=Math.max(hi,v);pts.push([u,v]);
  }
  if(hi-lo<.44)return;
  const ridge=(lo+hi)*.5,pitch=2*rise/(hi-lo);
  const uv=pts=>pts.flatMap(([u,v])=>[u/3.37,v/3.37]);
  const pos=([u,v])=>[u,.017+rise-Math.abs(v-ridge)*pitch,v];
  b.in(h.x,h.ground+h.height,h.z,a,()=>{
    for(const side of both){
      const clip=[];
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){
        const [u,v]=pts[j],[U,V]=pts[i];
        if((v-ridge)*(V-ridge)<0){
          const x=mix(u,U,(ridge-v)/(V-v));
          clip.push([x,ridge]);
        }
        if((V-ridge)*side>=0)clip.push([U,V]);
      }
      for(let i=2;i<clip.length;i++){
        const tri=[clip[0],clip[i-1],clip[i]];
        const [[u,v],[p,q],[x,z]]=tri;
        if((p-u)*(z-v)>(q-v)*(x-u))tri.reverse();
        b.tri(...tri.map(pos),c.roof,S.roof,uv(tri));
      }
    }
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
      const left=pts[j],right=pts[i],base=([u,v])=>[u,-.015,v];
      const [u,v]=left,[U,V]=right;
      if(Math.abs(v-V)<.027)continue;
      if((v-ridge)*(V-ridge)<0){
        const middle=[mix(u,U,(ridge-v)/(V-v)),ridge];
        b.face(base(right),base(left),pos(left),pos(middle),c.wall);
        b.tri(base(right),pos(middle),pos(right),c.wall);
      }else b.face(base(right),base(left),pos(left),pos(right),c.wall);
    }
  });
}

function occupied(w,h,edge,x,z,a){
  const spans=[],cs=Math.cos(a),sn=Math.sin(a);
  const add=q=>{
    if(q.edge!==edge||q.part!=null||!(q.width>0))return;
    const k=(q.tx-x)*cs+(q.tz-z)*sn;
    spans.push([k-q.width*.5-.21,k+q.width*.5+.21]);
  };
  if(w.stores){
    for(const e of w.stores.query(x,z,46))if(e.h===h)add(e.s);
  }else{
    for(const q of w.businesses)if(w.allBuildings[q.bIndex]===h)add(q);
  }
  for(const q of w.services||[])if(w.allBuildings[q.bIndex]===h)add(q);
  return spans;
}
function gaps(W,spans){
  const slots=[];
  let a=.146-W/2;
  for(const [l,r] of spans.sort((a,b)=>a[0]-b[0])){
    if(l-a>1.26)slots.push([a,l]);
    a=Math.max(a,r);
  }
  if(W/2-.146-a>1.26)slots.push([a,W/2-.146]);
  return slots;
}

function shutter(b,x,y,w,H,detail,seed){
  const c=[0xbabbb4,0xb3b6b3,0x718189][seed%3];
  b.panel(x,y+H/2,.055,w,H,slate);
  b.panel(x,y+H/2,.073,w-.114,H-.151,c);
  if(detail)return;
  for(let i=0;i<H/.159;i++)b.panel(x,y+.097+i*.157,.077,w-.131,.023,tint(c,.79));
  b.box(x,y+H+.017,.122,w+.036,.157,.234,tint(c,.846));
}
function ordinaryDoor(b,x,y,d,h,c,detail,seed,number){
  if(d<1.32||h<1.82)return;
  b.panel(x,y+h/2,.044,d+.133,h+.213,c,S.granite);
  b.panel(x,y+h/2,.068,d,h,seed%4===2?0x80b699:seed%4===0?0x8eacc3:0xf0d4bf,S.door);
  if(detail)return;
  b.box(x,y+h+.131,.111,d+.287,.068,.228,c);
  b.box(x,y+.035,.143,d+.223,.082,.281,stone);
  if(number)plate(b,x+d/2+.179,y+h-.067,.121,.32,.211,number,blue,white,1,true);
}

function shop(b,u,g,width,H,sign,detail,seed){
  const [name,base,ink,font=0]=sign||[];
  const d=width<3.682?1.09:1.55,head=H-.621,n=Math.max(1,Math.round((width-d)/2.042));
  const pane=(width-d)/n;
  const door=width>3.97&&seed%2?1:0;
  // A vacant unit, a roller blind, an illuminated display, and an office
  // window have different surrounds even where no shop name is documented.
  const variant=seed%9;
  const frame=base||[0x5f7578,0x443938,0x697471,0x5f777c,0x444955,0x817462,0x464b50,0x525b5b,0x52575d][variant];
  if(!name&&variant===4){
    shutter(b,u,g,width-.07,H-.13,detail,seed);
    return;
  }
  b.panel(u,g+.5*H,.046,width,H,frame);
  if(width>2.24){
    const start=u-width*.5;
    let x=start;
    for(let i=0;i<=n;i++){
      const W=i===door?d:pane,X=x+W*.5,Y=g+head*.5+.042;
      const display=i!==door&&(name||variant===2||variant===5||variant===8);
      const screen=display?(variant===2||variant===8?S.gallery:S.shop):i===door&&variant%3===0?S.shopDoor:S.glass;
      const colour=screen===S.glass?glassPanes[(seed+i)%glassPanes.length]:0xd9d8c8;
      b.panel(X,Y,.078,W-.076,head-.146,colour,screen);
      if(!detail){
        const trim=variant%3===1?ivory:silver;
        if(!display)b.panel(X,g+head*.776,.087,W-.044,.052,trim);
        if(i===door){
          b.box(x+.922*W,g+1.079,.122,.042,.491,.058,trim);
          b.panel(X,g+.098,.084,W,.106,frame);
          if(name||variant%3===2){
            b.panel(x+.187,g+1.45,.089,.163,.208,ivory);
            b.panel(x+.188,g+1.49,.092,.121,.038,frame);
          }
        }else{
          const kick=display?.196:variant%3===1?.368:.536;
          b.panel(X,g+.05+kick/2,.095,W,kick,frame);
          if(!display&&variant%3===1){
            for(let j=0;j<7;j++)b.panel(X,g+head*.71-j*.116,.089,W-.105,.083,0xcac5b9);
          }else if(!display){
            b.panel(X,g+1.021,.096,W-.106,.132,0xcbd3cf);
            b.panel(X,g+1.19,.096,W-.106,.035,0x91a0a4);
          }
        }
      }
      x+=W;
    }
  }else b.panel(u,g+head*.5,.081,width-.129,head-.087,0xb7bbb4,S.shopDoor);
  if(name)plate(b,u,g+H-.318,.126,width-.013,.64,name,base,ink,font);
  else{
    const pale=variant%3===1||variant===2;
    b.panel(u,g+H-.322,.096,width-.054,.583,pale?0xd9d7cd:tint(frame,1.083));
    if(!detail){
      b.panel(u,g+H-.549,.112,width-.082,.041,pale?stone:silver);
      if(variant%3===2){
        for(const s of both)b.box(u+s*width*.317,g+H-.078,.17,.409,.084,.177,0xffdca2,S.lamp);
      }
    }
  }
  if(!detail)b.box(u,g+H+.03,.193,width+.063,.084,.419,stone);
}
function workshop(b,u,y,d,H,detail,c){
  const surround=stone,shade=c.garage,head=H-.083;
  const doorWidth=d-.14;
  b.panel(u,y+head*.5,.054,d,head+.088,surround,S.granite);
  b.panel(u,y+head*.5,.075,doorWidth,head-.138,shade);
  const transom=head*.693;
  b.panel(u,y+transom,.09,doorWidth-.193,head*.467,0x354954,S.glass);
  if(detail)return;
  // Glazed garage doors, welded vertical bars and the separate wicket.
  const n=Math.max(Math.round(doorWidth/.951),3),step=doorWidth/n;
  for(let i=0;i<n;i++){
    const x=u+(i+.5-n/2)*step;
    b.panel(x,y+head*.235,.089,step-.153,head*.342,tint(shade,.82));
    b.panel(x,y+head*.235,.096,step-.211,head*.294,shade);
    for(let k=0;k<3;k++)b.panel(x+(k-1)*step/3,y+transom,.117,.037,head*.471,shade);
    b.panel(x-step*.5+.022,y+head*.5,.125,.057,head-.141,shade);
  }
  b.panel(u,y+head*.814,.123,doorWidth-.13,.059,shade);
  b.panel(u,y+head*.93,.129,doorWidth,.074,shade);
  b.box(u-d*.33,y+1.141,.163,.222,.056,.073,black);
  if(c.number)plate(b,u,y+head+.078,.152,.39,.189,c.number,slate,white,1,true);
}

function bays(b,t){
  const {h,c,edge,width:W,base,detail,primary,at}=t;
  if(h.parts||!primary||W<1.7||detail>=2)return;
  const spans=occupied(t.w,h,edge,t.x,t.z,t.a);
  const slots=gaps(W,spans);
  const signs=c.signs?.[edge]||[];
  let count=0;
  const low=Math.min(h.height-.147,base+c.ground-.12);
  for(let [left,right] of slots){
    const width=right-left;
    const n=c.wide?1:clamp(Math.max(signs.length,Math.round(width/(c.commercial?4.7:8.43))),1,Math.max(1,Math.floor(width/2.26)));
    for(let i=0;i<n;i++){
      const j=count++,u=left+(i+.5)*width/n,d=width/n-.083,seed=c.seed+11*j;
      const [X,Z]=at(u,.372),g=t.w.floor(X,Z,null)-h.ground;
      const H=clamp(low-g,2.38,3.319);
      if(t.w.blocked(X,Z,.161)||g+1.946>h.height)continue;
      if(c.garage&&d>3&&!signs[j])workshop(b,u,g,d,H,detail,c);
      else if(c.apartment&&i===Math.floor(n/2)&&d>1.82&&!signs[j]){
        const lobbyW=Math.min(d-.227,2.669);
        glassDoor(b,u,g,lobbyW,H-.451,seed%2?slate:0x5f5149,!detail);
        if(!detail&&d>3.744){
          const X=u+lobbyW*.5+.207;
          b.panel(X,g+1.117,.076,.291,.623,slate);
          for(let k=0;k<6;k++)b.panel(X,g+.902+k*.089,.085,.237,.065,silver);
          b.box(u,g+H-.372,.226,lobbyW+.295,.157,.457,c.trim||ivory);
        }
      }else if(signs[j]||c.commercial&&d>=2.61&&(!spans.length||d>3.54))shop(b,u,g,d,H,signs[j],detail,seed);
      else if(c.shutter&&d>2.49&&j===0)shutter(b,u,g,d,H-.256,detail,seed);
      else if(c.old){
        const side=c.seed%2===0?1:-1;
        const uDoor=d>3.55?u+side*(d*.5-.829):u;
        ordinaryDoor(b,uDoor,g,Math.min(1.34,d-.107),Math.min(2.443,H-.131),stone,detail,seed,c.number);
        if(d>3.55){
          const x=u-side*.768;
          sash(b,x,g+1.53,Math.min(d-2.18,1.52),1.357,seed,detail,ivory);
          if(!detail)b.box(x,g+.804,.115,Math.min(d-2.02,1.72),.116,.233,stone);
        }
      }else glassDoor(b,u,g,Math.min(d,2.661),Math.min(H,2.66),slate,!detail);
    }
  }
}

function upperRooms(b,t){
  const {h,c,width:W,base,detail,primary,at}=t;
  if(detail>2||W<1.53||h.floors<2)return;
  const modern=c.tower||c.portico||c.ribbon;
  const pitch=primary?(c.span||3.12):4.09;
  const cols=clamp(Math.round(W/pitch),1,19),bay=W/cols;
  const lower=Math.max(c.ground,base+2.771);
  const height=h.height-lower-.245,stories=h.floors-1;
  const step=height/stories;
  if(step<1.27)return;
  const places=[];
  for(let i=0;i<cols;i++){
    const u=(i+.5-.5*cols)*bay;
    if(!primary){
      const [x,z]=at(u,.529);
      if(t.w.blocked(x,z,.168))continue;
    }
    places.push([u,i]);
  }
  if(!places.length)return;
  const trim=c.trim||ivory;
  if(primary&&c.vertical&&detail<2)for(let i=0;i<cols;i++){
    if(i%3===0)continue;
    const u=(i+.5-.5*cols)*bay;
    b.panel(u,(base+h.height)*.5,.028,bay-.053,h.height-base-.278,0xaf8066,S.sidewalk,bay/2.5,height/2.5);
  }
  const seam=c.old?.117:.177;
  if(primary&&detail<2){
    b.panel(0,lower-.086,.049,W,seam,tint(trim,.89));
    if(c.tower){
      for(const s of both)b.panel(s*(W*.5-.135),lower+height*.5,.047,.224,height+.2,tint(c.wall,.891));
    }
    if(c.portico&&W>3.64&&!c.arcade){
      // Narrow white mosaic piers, projecting eave and continuous shop sill.
      // Keep the arcade at head height clear where a shop occupies its bay.
      b.box(0,lower+.071,.512,W,.285,1.076,0xeee9dc);
      const n=Math.max(1,Math.floor(W/3.82));
      const intervals=occupied(t.w,h,t.edge,t.x,t.z,t.a);
      for(let i=0;i<=n;i++){
        const u=(i/n-.5)*(W-.218);
        if(h.parts||intervals.some(([a,k])=>a-.068<u&&u<k+.068))continue;
        b.box(u,(lower+base)/2,.192,.251,lower-base,.413,0xeeeae0,S.stone,1.56);
        if(!detail){
          b.box(u,lower-.087,.472,.279,.192,.913,0xe6e1d4);
          b.box(u,base+.231,.23,.263,.57,.472,0xc4bfb4,S.granite);
        }
      }
    }
  }
  for(let j=0;j<stories;j++){
    const y=lower+j*step;
    const precise=primary?detail:Math.max(detail,1);
    if(c.ribbon&&primary&&W>2.14&&detail<2){
      b.panel(0,y+step*.5,.011,W-.229,step*.668,tint(c.wall,.842));
      b.box(0,y+.021,.124,W,.108,.264,trim);
    }
    if(c.tileSill&&primary&&detail<2)b.panel(0,y+.079,.034,W-.11,.14,c.tileSill);
    for(const [u,i] of places){
      const seed=c.seed+7*j+3*i;
      const rail=primary&&c.rail&&W>2.42&&(c.all||!i&&cols===1||j===0||i===c.seed%cols||i===cols-1&&c.tower);
      const broad=modern||rail&&c.rail!=='iron';
      const w=clamp(bay*(broad?.719:.514),.785,Math.min(bay-.315,broad?2.36:1.425));
      const H=rail?Math.min(step*.751,2.38):Math.min(step*.522,1.61);
      const mid=rail?y+.089+H*.5:y+step*.556;
      if(c.old&&precise<2){
        b.panel(u,mid,.036,w+.235,H+.267,stone,S.stone,1,1);
        if(c.deepTrim&&!precise){
          b.panel(u,mid,.058,w+.194,H+.186,0xa69b85,S.granite);
          b.box(u,mid+H*.5+.12,.084,w+.311,.09,.158,0xb5ab96);
        }
      }
      sash(b,u,mid,w,H,seed,precise,c.sash||ivory,c.old?.066:.044);
      if(rail&&precise<2){
        const d=c.rail==='iron'?.387:c.portico?.748:.935;
        const L=Math.min(bay-.21,w+(c.old?.46:.941));
        balcony(b,u,y+.086,L,d,c.slab||trim,c.rail,precise,seed);
      }else if(!precise){
        b.box(u,mid-H*.5-.063,.087,w+.236,.109,.235,c.old?granite:trim);
        if(c.shutters){
          for(let s of both)b.panel(u+s*(w*.5+.188),mid,.097,.285,H+.064,c.shutters);
        }else if(seed%17===2&&bay-w>1.31&&step>=2.238)airUnit(b,u,mid-H*.5-.393);
      }
    }
  }
  if(primary&&!detail&&W>3.98&&c.old){
    const x=(W/2-.157)*(c.seed%2===0?-1:1);
    b.box(x,(base+h.height)/2,.115,.076,h.height-base,.071,granite);
    for(let i=0;i<h.floors;i++)b.panel(x,base+.76+i*2.849,.16,.121,.046,black);
    if(c.deepTrim){
      // Service cables are fastened beside the stone eaves of these houses.
      const y=lower-.224;
      for(let d of [0,.056]){
        b.beam([-W*.5,y+d,.147],[-.19,y-.155+d,.17],.026,.028,slate);
        b.beam([-.19,y-.155+d,.17],[W*.5,y+d,.147],.026,.028,slate);
      }
      b.box(x,y-.04,.153,.236,.218,.153,0x6a6e6c);
    }
  }
}

// A wall's edge address is the second coordinate pair (the same convention
// as the food and service directories), independent of polygon start corner.
export function shell(b,w,h,level,fn){
  const c=h.cruz;
  const detail=level;
  const options={trim:0,roof:c.roof,tex:c.texture||S.stucco};
  if(h.parts)Object.assign(options,{arcade:Math.min(c.ground,h.height-.342),baseColor:0x77746b});
  function decorate(W,i,x,z,a,inner){
    if(inner||W<.277)return;
    const edge=(2*i+2)%h.rings[0].length;
    const primary=c.edges.includes(edge);
    const at=frame(x,z,a);
    const base=w.height(...at(0,.29))-h.ground;
    const info={h,w,c,edge,width:W,base,detail,primary,at,x,z,a};
    if(primary||detail<2&&W>2.76){
      if(detail<2)b.box(0,h.height-.062,.081,W+.022,.166,.218,c.trim||ivory);
      else b.panel(0,h.height-.089,.021,W,.178,c.trim||ivory);
    }
    if(fn?.(b,info))return;
    if(W<1.31||!primary&&detail>=2)return;
    if(primary&&!h.parts&&detail<2){
      b.panel(0,base+.278,.022,W,.887,c.old?stone:granite,S.stone,W/2,.67);
      if(c.ribbon)b.panel(0,base+1.995,.019,W,Math.min(3.96,h.height-base),0xb9b8af,S.ashlar,W/2.659,1.4);
    }
    bays(b,info);
    if(!primary||!c.upper?.(b,info))upperRooms(b,info);
  }
  if(detail<3)options.face=(W,i,x,z,a,inner)=>{
    const start=b.tex.length;
    decorate(W,i,x,z,a,inner);
    b.cutaway(start);
  };
  building(b,w,h,h.ground,h.height,c.wall,options);
  if(c.pitched)tileRoof(b,h,c);
  if(detail>1||h.size<6.2||c.pitched||!c.vent)return;
  const x=h.x,z=h.z;
  if(!w.blocked(x,z,.087))return;
  const a=c.A||0,g=h.ground+h.height;
  b.in(x,g,z,a,()=>{
    b.box(0,.566,0,2.684,1.236,2.069,tint(c.wall,.932),S.stucco);
    b.box(0,1.21,0,2.996,.172,2.274,0xc0bfb4);
    b.panel(0,.473,1.046,1.41,.532,slate);
    if(!detail)for(let i=0;i<4;i++)b.panel(0,.297+i*.121,1.061,1.334,.041,silver);
  });
}

export function streetHouse(b,w,h,level){
  shell(b,w,h,level);
}
