// Praça Dr. José Augusto Ferreira Salgado. Mapillary, 21 March 2026:
// 4002100143419326 (shop row), 2844568395900447 and 2268292117043520
// (bank and terrace). The closer supplied view resolves the fascia and display.
import {S} from '../render/surfaces.js';
import {regular,words} from '../render/lettering.js';
import {building,localFloor} from '../scenery/modernkit.js';
import {both} from '../scenery/architecture.js';
import {parasol,tree} from '../scenery/props.js';
import {bed} from './squares.js';

const ink=0x141820,navy=0x172b50,white=0xf8fafb,amber=0xffb51a,rose=0xc6b4aa;

function fascia(b,level){
  b.box(0,3.22,.236,6.36,.74,.47,white);
  b.panel(.23,3.065,.48,.99,.245,amber);
  words(b,.23,3.065,.492,.66,.114,'STORE',ink,1,9);
  // Stepped letter edges and the four hollow studs on the yellow brick.
  const letters=[
    [30,17,17,30,17,17,30],[30,17,17,30,20,18,17],
    [31,14,14,14,14,14,31],[15,16,16,16,16,16,15],[17,18,20,24,20,18,17]
  ];
  letters.forEach((rows,i)=>rows.forEach((bits,j)=>{
    for(let k=0;k<5;k++)if(bits&(16>>k))
      b.panel(.23+(i-2)*.204+(k-2)*.034,3.386+(3-j)*.041,.484,.048,.045,ink);
  }));
  b.panel(-.55,3.237,.482,.343,.422,ink);
  b.panel(-.55,3.237,.49,.285,.363,amber);
  for(const s of both){
    b.panel(-.556,3.237+s*.275,.49,.419,.03,ink);
    b.panel(-.752,3.237+s*.18,.49,.03,.19,ink);
    for(const t of both)b.arc(-.55+s*.066,3.237+t*.086,.5,.045,.024,.014,ink,10,.052,0,Math.PI*2);
  }
  if(level)return;
  words(b,-2.14,3.02,.484,1.66,.102,'Loja especializada em LEGO',ink,regular);
  words(b,2.38,3.02,.484,1.22,.122,'brickstore.pt',ink,1);
  for(const x of [-.61,.51]){
    b.box(x,2.884,.514,.033,.036,.217,ink);
    b.box(x,2.899,.615,.141,.04,.092,ink);
    b.panel(x,2.924,.619,.104,.022,0xffedb5,S.lamp);
  }
}

function awning(b,x,y,width,color){
  const l=x-width/2,r=x+width/2;
  b.face([l,y,.24],[l,y-.2,1.04],[r,y-.2,1.04],[r,y,.24],color,S.canopy);
  b.box(x,y-.334,1.04,width,.268,.035,color);
  b.box(x,y-.205,1.059,width+.04,.056,.06,white);
}

function brickStore(b,level){
  b.box(0,1.34,.056,6.32,3.08,.04,ink);
  b.panel(-1.77,1.37,.094,1.55,2.74,0x69757c,S.shopDoor);
  b.box(-1.77,1.37,.114,.046,2.74,.06,ink);
  b.box(-1.77,.007,.217,1.59,.07,.421,0x999eaa,S.ribbed);
  b.box(-1.93,1.03,.168,.034,.88,.056,0x93999f);
  b.box(.91,.029,.234,3.77,.403,.434,ink);
  b.box(.91,.232,.235,3.73,.038,.432,white);
  b.panel(.91,1.524,.093,3.71,2.55,0xb5d0da,S.glass);
  for(const x of [-.54,1.66]){
    b.panel(x,1.51,.103,.75,2.47,0xd1e4e6);
    b.panel(x-.37,1.51,.107,.04,2.47,white,S.lamp);
  }
  for(const x of [-.951,2.768]){
    b.box(x,1.51,.259,.039,2.58,.385,0x52646b,S.glass);
    b.box(x,1.51,.45,.023,2.58,.023,ink);
  }
  b.box(.91,2.734,.264,3.735,.067,.4,white,S.lamp);
  if(!level){
    // Two shallow ranks of boxed sets on the sill, behind the glazing line.
    const palette=[0xac2934,0x318fc0,0x27466a,0xe89b37,0x238478,0x78578a,0x273342];
    for(let i=0;i<4;i++){
      const y=1.09+i*.361;
      b.box(.522,y,.128,1.35,.037,.057,0xcedce1);
      for(let j=0;j<6;j++){
        const x=-.04+j*.222;
        b.panel(x,y+.155,.154,.211,.269,palette[(i+j*3)%7]);
        b.panel(x,y+.158,.16,.154,.175,palette[(i*3+j+2)%7]);
        b.panel(x-.072,y+.247,.164,.042,.042,0xd7322f);
      }
    }
    for(let row=0;row<2;row++){
      const count=row?12:8,pitch=3.63/count;
      for(let j=0;j<count;j++){
        const x=.91+(j+.5-count/2)*pitch,z=.192+row*.152;
        const h=(row?.2:.43)+.067*((j*3+row)%5),k=(j*5+row)%7;
        b.box(x,.25+h/2,z,pitch-.026,h,.118,palette[k]);
        b.panel(x,.25+h*.46,z+.062,pitch*.77,h*.6,palette[(k+3)%7]);
        b.panel(x-pitch*.35,.25+h-.049,z+.064,.061,.061,0xdd2835);
        for(let i=0;i<3;i++)b.panel(x+(i-1)*pitch*.18,.25+h*(i===1?.49:.38),z+.066,pitch*.17,h*.21,palette[(k+i+4)%7]);
      }
    }
    for(const x of [-.26,1.53])b.panel(x,1.51,.445,.012,2.49,0x9caeb2);
  }
  awning(b,-.194,2.855,5.79,navy);
  fascia(b,level);
}

// Local +X follows the shops from Rua Justino Cruz towards the passage.
export function shopRow(b,w,d,level){
  const end=d/2-1.11,start=end-6.36;
  b.in(end-3.18,0,0,0,()=>brickStore(b,level));
  const width=(start+d/2)/3;
  for(let i=0;i<3;i++){
    const x=-d/2+(i+.5)*width,lo=localFloor(b,w,x,.4);
    b.box(x,1.61+lo/2,.055,width,3.96-lo,.042,ink);
    b.panel(x-width*.36,1.41+lo/2,.091,1.38,2.8-lo,0x949d9d,S.shopDoor);
    for(let j=0;j<2;j++){
      const u=x+width*(j*.365-.05);
      b.panel(u,1.51+lo/2,.182,width*.36,2.61-lo,i===2?0xa9bbc0:0xe6ded4,i===2?S.glass:S.gallery);
    }
    b.box(x+width*.13,lo+.027,.14,width*.735,.387,.284,ink);
    awning(b,x,2.904,width-.06,ink);
  }
  b.box(end+.55,1.74,.056,1.1,3.71,.074,rose,S.granite);
  b.box(end+.12,1.81,.164,.091,3.62,.105,ink);
}

export function officeFront(b,d,i,top,level){
  const north=i===6,bays=north?10:13,pitch=d/bays;
  for(let k=0;k<4;k++){
    const base=3.58+k*(top-3.58)/4;
    b.box(0,base+.407,.089,d,.82,.262,k===1&&!north?ink:rose,S.limestone);
    for(let j=0;j<bays;j++){
      const x=(j+.5)*pitch-d/2,blind=(j*3+k)%7===2;
      b.panel(x,base+1.949,.046,pitch-.27,2.168,blind?0xb7b5af:0x68819a,blind?S.blind:S.glass);
      if(level>1)continue;
      b.box(x,base+1.949,.076,.085,2.18,.096,ink);
      b.panel(x,base+1.486,.105,pitch-.263,.051,ink);
      b.box(x-pitch*.5,base+1.95,.072,.237,2.255,.16,ink);
      if(!level&&k===0&&j%5===1){
        b.box(x,base+1.123,.276,.839,.56,.451,0xdbd9d2);
        b.arc(x-.117,base+1.123,.511,.161,.051,.035,0x626568,14,.161,0,Math.PI*2);
      }
    }
    if(north&&k>0){
      b.box(0,base+.04,.394,d,.167,.86,rose,S.limestone);
      for(let j=0;j<4;j++)b.box(0,base+.2+j*.197,.809,d,.044,.045,ink);
      for(let j=0;j<=bays;j++)b.box(j*pitch-d/2,base+.451,.809,.048,.829,.047,ink);
    }
  }
  b.box(0,top-.118,.222,d,.244,.534,ink);
}

// Two separate ground-floor walls stop either side of the covered passage.
// The DeGema door and sign are fitted by the existing restaurant renderer.
export function passageShops(b,d,z){
  const short=z<-148,n=short?4:7,pitch=d/n;
  for(let j=0;j<n;j++){
    const x=(j+.5)*pitch-d/2;
    if(!short&&Math.abs(x)<pitch*2)continue;
    b.panel(x,1.76,.062,pitch,3.55,ink);
    b.panel(x,1.502,.091,pitch-.135,2.68,0xafa99e,j%3===0?S.shopDoor:S.cafe);
    b.box(x,2.99,.285,pitch,.31,.581,ink);
    b.box(x,.104,.129,pitch,.192,.245,rose,S.limestone);
  }
  for(const s of both)b.box(s*(d/2-.229),1.713,.196,.451,3.73,.442,rose,S.limestone);
  b.box(0,3.461,.361,d,.23,.784,rose,S.limestone);
}

export function bank(b,w,h,level){
  const top=h.height;
  building(b,w,h,h.ground,top,rose,{tex:S.limestone,trim:rose,face:(d,i)=>{
    if(i===1||i===2)return;
    const n=i===0?3:1,pitch=d/n;
    for(let j=0;j<n;j++){
      const x=(j+.5)*pitch-d/2,width=pitch*(i>=4?.9:.61);
      b.panel(x,top/2+.92,.051,width,top-3.18,0x263344,S.glass);
      const fins=Math.round(width/.68);
      for(let k=0;k<=fins;k++)b.box(x+width*(k/fins-.5),top/2+1.56,.277,.155,top-4.27,.533,ink);
      b.box(x,top-.728,.279,width+.52,.263,.734,rose,S.granite);
      if(i===0){
        b.panel(x,1.69,.122,width,3.1,0xaca89e,S.shopDoor);
        b.box(x,3.43,.965,pitch,.214,2.02,ink);
      }
    }
    if(i===4||i===5){
      b.box(0,3.445,.315,d,.79,.656,0xab1646);
      words(b,0,3.51,.661,d*.8,.327,'Millennium',white,1);
      words(b,.72,3.226,.661,.495,.123,'bcp',white,regular);
      b.panel(0,1.806,.174,d-.51,2.47,0x76828b,i===4?S.shopDoor:S.glass);
    }
    if(level<2&&i!==3)for(let k=0;k<3;k++)
      b.box(0,.098-k*.153,.37+k*.32,d,.191,.751,0xd1c6b8,S.granite);
  }});
}

// Rua Doutor Justino Cruz: the wraparound bakery windows turn towards
// the garden. The yellow frontage to the south spans two mapped plots.
export function justinoCruz(b,w,h,level){
  const bakery=h.id===167197837,corner=h.id===167197838;
  const color=bakery?0xeee7d9:0xe9b657,trim=bakery?0x948b82:0xf4cb79;
  building(b,w,h,h.ground,h.height,color,{trim,roof:bakery?0x625e57:0x414a58,face:(d,i)=>{
    if(bakery?i===5:corner?i!==0:i!==4&&i!==2&&i!==0&&i!==1)return;
    const wrap=bakery&&i>=1&&i<=3,n=Math.max(1,Math.round(d/2.63)),pitch=d/n;
    b.box(0,h.height-.284,.104,d+.09,.189,.362,trim);
    b.box(0,3.546,.072,d,.253,.25,trim);
    for(let j=0;j<n;j++){
      const x=(j+.5)*pitch-d/2,width=wrap?pitch-.24:1.291;
      for(const mid of [5.386,8.52]){
        b.box(x,mid,.076,width+.174,1.81,.18,wrap?white:trim);
        b.panel(x,mid,.174,width,1.584,wrap?0x98a4ab:0x637687,S.glass);
        b.box(x,mid-.887,.143,width+.246,.104,.329,wrap?ink:white);
        if(level>1)continue;
        for(const s of [-1,0,1])b.panel(x+s*width*.273,mid,.193,.054,1.596,white);
        if(wrap)for(let k=0;k<4;k++)b.panel(x,mid-1.08-k*.093,.141,width,.038,0x726f6b);
        else b.panel(x,mid+.39,.193,width,.054,white);
      }
    }
    if(level>1)return;
    b.box(0,1.437,.039,d,3.95,.083,bakery?0x807975:color);
    if(bakery){
      for(let j=0;j<n;j++){
        const x=(j+.5)*pitch-d/2;
        b.panel(x,1.343,.101,pitch-.118,2.879,0xcebea7,i===3?S.shopDoor:S.bakery);
        b.box(x-pitch*.5,1.415,.132,.085,2.95,.097,0xd3cabb);
      }
      if(i===3)words(b,0,3.124,.142,3.9,.441,'Lusitana',0x465484,2);
      if(i===4)awning(b,0,3.014,d-.16,0xd9cdb1);
    }else{
      const bays=Math.max(1,Math.round(d/4));
      for(let j=0;j<bays;j++){
        const x=(j+.5)*d/bays-d/2;
        b.panel(x,1.427,.093,d/bays-.51,3.18,0x33414b,S.glass);
        b.box(x,3.083,.113,d/bays-.317,.16,.234,trim);
      }
      b.box(0,.177,.087,d,.484,.138,0x47566c);
    }
  }});
  if(!bakery&&!corner){
    b.in(-49.32,h.ground+h.height,-111.93,-.131,()=>{
      b.box(0,.696,0,7.77,1.408,10.48,0x414a58);
      for(let j=-1;j<=1;j++)b.box(3.887,.695,j*3.09,.075,.94,1.356,0x95a4ac,S.glass);
    });
  }
}

// The basalt lines step alternately left and right across the pale setts.
// Keep the pattern continuous around the pool and follow the sloping court.
function mosaic(b,w){
  const pt=(x,z,rise)=>{
    const [X,,Z]=b.xyz(x,0,z);
    return [x,w.height(X,Z)+.123+rise,z];
  };
  function strip(x,z,u,v,dark=false){
    const y=dark?.009:0;
    b.face(pt(x,z,y),pt(x,v,y),pt(u,v,y),pt(u,z,y),dark?0x343839:0xfff9ec,S.graniteFloor,
      [x,z,x,v,u,v,u,z].map(n=>n/.69));
  }
  for(let i=-6;i<19;i++)for(let j=-12;j<16;j++){
    if(i<6&&j>=-6&&j<6)continue;
    const x=i*1.14,z=j*1.14;
    strip(x,z,x+1.14,z+1.14);
    strip(x,z,x+.135,z+.705,true);
    strip(x+.135,z+.57,x+.705,z+.705,true);
    strip(x+.57,z+.705,x+.705,z+1.14,true);
    strip(x+.57,z,x+1.14,z+.135,true);
  }
}

export function salgadoSquare(b,w){
  for(const [x,z] of [[-41.26,-132.57],[-42.21,-138.86],[-41.06,-122.8]]){
    b.in(x,w.floor(x,z),z,0,()=>{
      b.cyl(0,.178,0,.864,.709,.419,0xa89b89,16,S.granite);
      b.cyl(0,.389,0,.706,.706,.028,0x564835,16);
      tree(b,Math.round(-z*10));
    });
  }
  for(const z of [-127.36,-130.67])parasol(b,-42.24,w.floor(-42.24,z),z,0xd8cdb2,1.62);
  b.in(-27.4,0,-144.75,-.107,()=>{
    mosaic(b,w);
    for(const s of both){
      for(let i=-6;i<6;i++){
        const x=(i+.5)*1.087,z=s*7.153,y=localFloor(b,w,x,z);
        b.box(x,y+.072,z,1.09,.384,1.018,rose,S.granite);
        b.box(x,y+.284,z,1.09,.057,1.035,0x759341,S.grass);
      }
      const x=s*6.83;
      for(let i=-5;i<5;i++){
        const z=(i+.5)*1.355,y=localFloor(b,w,x,z);
        b.box(x,y+.067,z,.832,.419,1.358,rose,S.limestone);
        b.box(x,y+.295,z,.835,.055,1.358,0x769741,S.grass);
      }
    }
    for(let i=-3;i<3;i++)for(const s of both){
      const x=i*2.174,z=s*7.15,y=localFloor(b,w,x+1.087,z);
      bed(b,[[x,z-.301],[x,z+.301],[x+2.174,z+.301],[x+2.174,z-.301]],71+i+s*9,
        s<0?0xfff8ec:0xac537c,3,.134,y+.221);
    }
  });
  // The folded verdigris wings rise on a tripod from the rectangular pool.
  const water=w.hydro.at(-27,-145);
  if(water)b.in(-27.4,water.y,-144.74,-.107,()=>{
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      b.beam([1.13*Math.cos(a),-.19,1.13*Math.sin(a)],[0,2.02,0],.109,.12,0xb4a480);
    }
    b.ell(0,2.16,0,1.12,.52,.62,0x81634a,11,6);
    for(const s of both)for(let j=0;j<5;j++){
      const feather=i=>[s*(1.68+.46*Math.sin(i*.62)),3.16+i*.29,(i-2.5)*.51];
      const root=[0,2.31,0],p=feather(j),q=feather(j+1),c=j%2?0x38766c:0x49867a;
      b.tri(root,p,q,c);b.tri(root,q,p,c);
    }
  });
  for(const [x,z] of [[-32.9,-153.3],[-32.15,-135.66]]){
    const y=w.floor(x,z);
    b.cyl(x,y+2.42,z,.058,.094,4.84,0x525451,8);
    b.cyl(x,y+4.81,z,.47,.168,.16,white,14,S.lamp);
    b.cyl(x,y+4.945,z,.094,.47,.128,0x666762,14);
  }
  for(const x of [-20,-15]){
    const z=-128.55,y=w.floor(x,z);
    parasol(b,x,y,z,0xabc38b,2.24,false);
    for(const s of both){
      b.cyl(x+s*.87,y+.719,z,.402,.402,.049,0xbcbeb2,10);
      b.cyl(x+s*.87,y+.342,z,.052,.059,.71,ink,6);
      for(const t of both){
        b.box(x+s*.87,y+.427,z+t*.67,.439,.063,.428,0x76513b);
        b.box(x+s*.87,y+.672,z+t*.876,.432,.47,.046,0x76513b);
        for(const u of both)b.box(x+s*.87+u*.173,y+.206,z+t*.67,.035,.43,.364,ink);
      }
    }
  }
}
