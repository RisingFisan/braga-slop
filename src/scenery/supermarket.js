import {S} from '../render/surfaces.js';

const both=[-1,1],white=0xf9f7ef,steel=0xa9acaf,black=0x25282b,oak=0xb5804c;
export const continente=0xc11e30,pingoDoce=0x247042;
const fruit=[0xe9aa2a,0x93aa33,0xc6412d,0xf9842a,0x609638];

// The long axis is local Z. Crates sit within the original aisle footprint.
export function produceBay(b,w,d,rand,accent,bakery=false){
  const n=Math.max(2,Math.round(d/1.35)),step=(d-.08)/n;
  if(d>4){
    for(const k of both)b.box(0,2.065,k*(d/2-.103),.096,2.54,.122,0x544235);
    b.box(0,3.319,0,w,.134,d,oak,S.woodDeck);
    for(const k of both)b.box(k*(w/2-.14),3.238,0,.094,.035,d-.12,0xffdb94,S.lamp);
    for(let i=0;i<n;i++)b.box(0,3.436,(i-(n-1)/2)*step,w,.12,.098,0x6a4830);
  }
  const cols=w>2?2:1,span=(w-.08)/cols;
  b.box(0,.42,0,w-.16,.77,d-.18,oak,S.woodDeck);
  b.box(0,.18,0,w-.09,.19,d-.12,black);
  b.box(0,.806,0,w,.107,d,0x51382a);
  for(let i=0;i<n;i++)for(let j=0;j<cols;j++){
    const x=(j-(cols-1)/2)*span,z=(i-(n-1)/2)*step;
    const c=bakery?0xd69441:fruit[Math.floor(rand()*fruit.length)];
    b.box(x,.895,z,span-.04,.166,step-.04,bakery?0xe0b886:0x364431);
    const rows=bakery?2:3;
    for(let a=-1;a<=1;a++)for(let t=0;t<rows;t++){
      const u=x+a*span*.29,v=z+((t+.5)/rows-.5)*step;
      b.ell(u,1.005+rand()*.05,v,.144,.123,bakery?step*.222:.154,c,5,3);
      if(bakery)for(let k=-1;k<=1;k++)b.box(u,1.144,v+k*.128,.16,.017,.024,0xf1c883);
    }
    const side=cols===1?(i%2?1:-1):j?1:-1;
    b.in(x+side*(span/2-.055),1.09,z,-side*Math.PI/2,()=>{
      b.box(0,0,0,.32,.196,.035,white);
      b.panel(0,.064,.021,.31,.05,accent);
    });
  }
}

function packages(b,width,y,z,h,strip,offset){
  // UV origin is at the bottom of the texture array.
  b.panel(0,y+h/2,z,width,h,white,S.groceries,Math.max(1,Math.round(width/1.62)),.239,offset,(3-strip)/4+.005);
}

export function aisle(b,{w,d,h=2.08},kind,accent,rand){
  if(kind==='produce'||kind==='bakery')return produceBay(b,w,d,rand,accent,kind==='bakery');
  const cold=kind==='cold',rows=h<1.7?3:4,step=(h-.24)/rows;
  const strip=kind==='drinks'?1:cold?3:kind==='cans'?2:0;
  const body=cold?0x344452:0x625e56;
  b.box(0,h/2,0,w-.19,h,d-.29,body);
  b.box(0,.105,0,w,.19,d,black);
  b.box(0,h-.049,0,w,.098,d,cold?black:accent);
  for(let j=0;j<rows;j++){
    const y=.18+j*step;
    b.box(0,y,0,w,.045,d,steel);
    for(const k of both){
      const offset=Math.floor(rand()*4)/4;
      b.in(k*(w/2-.092),0,0,-k*Math.PI/2,()=>{
        packages(b,d-.3,y+.024,0,step-.046,strip,offset);
        b.panel(0,y,.085,d-.05,.035,white);
        for(let i=.68;i<d;i+=1.62)b.panel(i-d/2,y,.089,.147,.043,0xffcf48);
      });
      b.in(0,0,k*(d/2-.132),k>0?0:Math.PI,()=>{
        packages(b,w-.09,y+.023,0,step-.045,cold?3:j===2?(strip+1)%3:strip,offset);
        b.panel(0,y,.13,w,.042,white);
      });
    }
  }
  for(const k of both){
    b.box(0,h-.115,k*(d/2-.05),w,.07,.092,cold?white:accent,cold?S.lamp:0);
    for(const side of both)b.box(side*(w/2-.058),h/2,k*(d/2-.075),.11,h,.147,body);
    if(cold)b.in(k*(w/2-.05),0,0,-k*Math.PI/2,()=>{
      const count=Math.ceil(d/1.24);
      b.box(0,h-.102,0,d,.052,.059,white,S.lamp);
      for(let j=1;j<count;j++){
        const x=d*(j/count-.5);
        b.box(x,h/2,0,.048,h,.066,black);
        b.box(x+.072,h*.52,.028,.03,.53,.039,steel);
      }
    });
  }
}

// Compact counters have transverse belts, full lanes have longitudinal belts.
export function register(b,w,d,accent,open){
  const short=d<w,axis=short?Math.PI/2:0;
  b.box(0,.534,0,w-.08,1.01,d-.075,steel);
  b.box(0,.169,0,w,.26,d,black);
  b.box(0,1.027,0,w,.096,d,white);
  b.box(0,.9,d/2-.024,w-.08,.149,.046,accent);
  b.in(0,0,0,axis,()=>{
    const len=short?w:d,span=short?d:w;
    b.box(0,1.082,-len*.185,span-.18,.023,len*.554,black);
    b.box(0,1.087,len*.164,span*.42,.023,.34,0x4e676c);
    b.box(0,1.102,len*.164,span*.33,.012,.014,0xfb5041,S.lamp);
  });
  const x=-w*.286,z=short?0:d*.178;
  b.box(x,1.883,z,.068,2.38,.074,black);
  b.box(x,2.97,z,.62,.47,.12,accent);
  b.box(x,3.223,z,.594,.051,.133,open?0x7bee92:0xff6146,S.lamp);
  b.box(x+.11,1.409,z,.088,.664,.09,black);
  b.box(x+.11,1.659,z,.49,.367,.103,black);
  b.panel(x+.11,1.659,z+.056,.429,.299,0x405e6b);
  for(let j=0;j<4;j++)b.panel(x+.055,1.74-j*.055,z+.06,j%2?.17:.249,.016,white);
  b.panel(x+.241,1.728,z+.06,.104,.082,open?0x84cd91:0xe98e6c);
  b.box(.173,1.167,z+.12,.197,.173,.238,black);
  b.panel(.173,1.18,z+.244,.154,.086,0x7ccac7);
}

export function marketWindow(b,width,accent){
  b.box(0,1.74,-.146,width,2.79,.139,black);
  for(let i=0;i<5;i++){
    const y=.41+i*.496;
    b.box(0,y,0,width,.054,.4,white);
    packages(b,width-.061,y+.03,.016,.43,i%4,0);
  }
  b.box(0,2.952,0,width,.067,.38,white,S.lamp);
  b.box(0,3.22,0,width,.468,.35,accent);
}
