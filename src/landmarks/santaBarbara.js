// Praceta de Santa Bárbara. December 2023 street frames 1450183902228771,
// 397438855965047, 197810343384301 and 261998950208373 show the four sides
// and the passages. The newer shop and terrace follow the supplied SAGA view.
import earcut from 'earcut';
import {S} from '../render/surfaces.js';
import {brand,words,regular} from '../render/lettering.js';
import {tint} from '../render/geometry.js';
import {building,frontage} from '../scenery/modernkit.js';
import {both,iron,spandrel} from '../scenery/architecture.js';
import {parasol} from '../scenery/props.js';
import {shopRow,officeFront,passageShops,bank,justinoCruz,salgadoSquare} from './ferreiraSalgado.js';
import {north,west,east,south,lanchonete,landing,treads,stepY,pavingY} from '../world/sites/santaBarbara.js';

const stone=0xb6a997,white=0xf5f2e7,wine=0x772d37,oak=0xb97b43,red=0xc12530;
const glass=0xa7babd,bronze=0x474348,terra=0xc8754c;

function plant(b,x,y,z,size,pot){
  b.cyl(x,y+.14*size,z,.17*size,.127*size,.28*size,pot,9);
  for(let i=0;i<8;i++){
    const r=(.06+i*.022)*size,dx=r*Math.sin(i*2.4),dz=r*Math.cos(i*2.4);
    const top=y+(.98-i*.067)*size;
    b.beam([x,y+.26*size,z],[x+dx,top,z+dz],.014,.014,0x446130);
    b.ell(x+dx,top,z+dz,.106*size,.134*size,.078*size,i%2?0x477137:0x72933e,6,3);
  }
}

function table(b,x,y,z,a,scarlet=false){
  b.in(x,y,z,a,()=>{
    if(!b.prop('cafeTable',0,0,0))return;
    for(let i=-4;i<=4;i++)b.box(i*.083,.747,0,.074,.042,.76,tint(oak,1+(i%3)*.045));
    for(const s of both){
      b.box(0,.692,s*.31,.75,.074,.049,oak);
      for(const u of both)b.box(.31*u,.35,s*.31,.05,.7,.05,0x885327);
      const chair=scarlet&&s===1?red:0x906039;
      b.in(.036*s,0,.65*s,s===1?.1:3.07,()=>{
        b.box(0,.442,0,.413,.042,.395,chair);
        for(const side of both){
          b.beam([side*.18,0,-.17],[side*.18,.46,.16],.034,.036,chair);
          b.beam([side*.18,0,.16],[side*.18,.46,-.16],.034,.036,chair);
          b.beam([side*.18,.43,.153],[side*.18,.86,.216],.032,.036,chair);
        }
        for(const h of [.72,.817])b.box(0,h,.197,.438,.073,.035,chair);
      });
    }
  });
}

function terrace(b){
  for(const [x,z,a,red] of [[18.19,-156.88,.184],[20.82,-156.58,.092],[18.48,-154.57,.087,true],[20.99,-154.32,.154]])
    table(b,x,pavingY(x),z,a,red);
}

// Interior scenes have their own coordinate system. Look back through the
// two arches at the same tables, steps and black canopy instead of a road.
export function sagaEntry(b,room){
  const {sizeX:X,height:H,exit,s}=room,x=-exit.x,pitch=s.width/1.93;
  const r=.963,y=2.296,display=x+pitch;
  for(const u of [x,display]){
    spandrel(b,u,y,-.061,r,H,.231,stone,16);
    b.arc(u,y,.031,r,.155,.137,stone,16);
    b.pane(u,1.628,-.039,r*2,3.256);
    b.box(u,y,.014,r*2,.021,.027,0x829694);
  }
  for(const [l,h] of [[-X,x-r],[x+r,display-r],[display+r,X]])
    b.box((l+h)/2,H/2,-.057,h-l,H,.224,room.style.wall,S.stucco);
  b.box(x+.06,1.147,0,.024,2.29,.032,0x9ca5a3);
  b.box(x+.127,1.034,.079,.033,.411,.043,iron);
  b.in(display,0,-.048,Math.PI,()=>sagaWindow(b));
  const light=c=>tint(c,.41+.59*room.daylight);
  for(const [i,d] of treads.entries())b.box(0,-.55-i*.17,-d/2,36,1.094,d,light(stone),S.stone);
  b.box(0,-.756,-10,38,.103,20,light(white),S.graniteFloor,1.13);
  for(let i=-8;i<=8;i++){
    b.box(i*2.244,-.706,-10,.146,.016,20,light(iron));
    if(i>0)b.box(0,-.706,-i*2.244,38,.016,.146,light(iron));
  }
  const cs=Math.cos(s.a),sn=Math.sin(s.a);
  b.in(x+s.tx*cs+s.tz*sn,-landing,s.tz*cs-s.tx*sn,Math.PI-s.a,terrace);
  b.in(-6.43,-.704,-12.1,.264,()=>{
    b.box(0,1.476,-.25,12.41,3.22,.42,light(bronze));
    for(let i=-3;i<=3;i++)b.panel(i*1.76,1.35,0,1.719,2.65,light(white),S.cafe);
    b.box(0,2.906,.627,12.56,.54,1.57,light(0x171820));
    for(const i of [-4.6,1.1,4.41])plant(b,i,0,1.1,1.416,light(0x68594d));
  });
  for(const side of both)b.in(4.55*side,-.704,-11,side===1?Math.PI/2:0,()=>{
    b.box(0,6.41,-6,26,13,1,light(bronze));
    for(let i=-4;i<=4;i++)for(let j=0;j<4;j++)
      b.panel(i*2.821,1.75+3.16*j,-5.474,2.66,2.55,light(0xb4bdbe),j?S.glass:S.shop);
  });
}

function balcony(b,x,y,w,detail){
  b.box(x,y-.106,.334,w+.11,.205,.74,stone,S.granite);
  b.box(x,y-.019,.345,w+.17,.061,.783,0xd1c4ad);
  for(const s of both){
    b.box(x,y+.49+s*.448,.685,w,.038,.045,wine);
    b.box(x+s*w/2,y+.49,.36,.027,.93,.028,wine);
    b.box(x+s*w/2,y+.94,.36,.034,.038,.68,wine);
  }
  const n=Math.round(w/.44);
  for(let j=0;j<=n;j++){
    const u=x+w*(j/n-.5);
    b.box(u,y+.51,.687,.025,1,.028,wine);
    if(j===n||!detail)continue;
    const mid=u+w/n*.5;
    // Two opposed curls in each panel and a short fret below the handrail.
    for(const s of both){
      b.arc(mid+s*.084,y+.242,.687,.076,.014,.021,wine,8,.084,0,Math.PI*2);
      b.arc(mid+s*.084,y+.61,.687,.076,.014,.021,wine,8,.093,0,Math.PI*2);
      b.beam([mid+s*.12,y+.32,.688],[mid-s*.12,y+.54,.688],.016,.02,wine);
      b.panel(mid+s*.108,y+.807,.701,.018,.14,wine);
    }
    b.panel(mid,y+.741,.701,.23,.018,wine);
  }
}

function sash(b,x,y,tall,detail,shut=false){
  const height=tall?2.16:1.55,mid=y+height/2,w=tall?1.18:1.06;
  b.panel(x,mid,.022,w+.36,height+.35,stone,S.granite);
  b.panel(x,mid,.034,w+.09,height+.1,wine);
  b.panel(x,mid,.046,w,height,shut?0xe1deda:glass,shut?S.blind:S.glass);
  if(!detail)return;
  for(const s of [-1,0,1])b.box(x+s*w*.49,mid,.062,.047,height,.048,white);
  b.box(x,y+height-.119,.065,w,.047,.05,white);
  b.box(x,y-.068,.051,w+.36,.13,.159,stone,S.stone);
}

function sagaWindow(b){
  brand(b,'saga',.015,1.984,.056,1.037,.622,0xe9ffff);
  for(const [i,text] of ['COOKIES','COFFEE','CULTURE'].entries())
    words(b,(i-1)*.39,1.614,.057,.245,.031,text,white,1);
  b.box(0,.431,.287,1.746,.079,.369,oak);
  for(const s of both)for(const u of both)b.box(s*.793,.205,.277+u*.121,.063,.415,.062,oak);
  plant(b,-.227,.472,.271,.912,red);
}

// Recess the counter and seating behind the lettering. The semicircular
// transoms catch the light independently of the clear panes below.
function saga(b,door,detail){
  b.panel(0,1.71,-1.47,2.1,3.55,door?0xad855a:0x9c7951,S.stucco);
  b.box(0,-.04,-.616,2.08,.08,1.82,0x8b5640,S.woodDeck);
  b.box(0,3.395,-.68,2.1,.12,1.57,0x826b4c);
  for(const s of both)b.box(s*1.013,1.68,-.68,.083,3.4,1.58,0xb39a75);
  b.panel(0,2.791,-.012,1.94,.985,0xe6e4cc,S.glass);
  b.box(0,2.296,.014,2,.015,.022,0xbaccc8);
  for(const s of both){
    b.box(.916*s,2.294,.047,.067,.089,.056,0xd4d8c8);
    b.box(.944*s,1.17,.029,.017,2.277,.03,0xbecbc0);
  }
  if(door){
    b.box(-.06,1.14,.017,.014,2.28,.018,0xa7beb8);
    b.box(-.132,1.028,.078,.028,.37,.036,0xc0d6d3);
    for(const y of [.91,1.15])b.box(-.132,y,.043,.023,.022,.097,0xc0d6d3);
    b.box(-.477,.006,-.439,.901,.011,.881,0x722529);
    b.box(-.667,1.029,-1.451,.708,2.06,.049,0x382519);
    b.cyl(.462,2.49,-.715,.01,.01,1.61,iron,6);
    b.ell(.462,1.828,-.715,.226,.199,.226,0xffdc92,12,7);
    b.cyl(.462,1.706,-.715,.195,.133,.079,0xffe6a1,12,S.lamp);
    b.box(.67,.414,-.41,.481,.099,.42,red);
    b.box(.67,.793,-.61,.481,.172,.07,red);
    for(const s of both){
      b.box(.67+s*.2,.211,-.232,.039,.422,.039,iron);
      b.box(.67+s*.2,.408,-.596,.039,.816,.039,iron);
    }
    if(!detail)return;
    for(const [i,c] of [0xe2c551,0x588f93,0xb53f36,0x768cae,0xeee9da].entries())
      b.panel(.842,1.777-i*.089,.033,.15,.076,c);
    for(const [i,t] of ['WELCOME','TUESDAY TO SATURDAY','10H30-18H30'].entries())
      words(b,.456,1.507-i*.05,.043,.39,i?.027:.048,t,white,1);
    words(b,.456,1.276,.043,.39,.025,'WWW.SAGACOOKIES.COM',white,1);
    words(b,.456,1.231,.043,.226,.019,'@saga_cookies_',white,1);
    for(const s of both)b.box(.405+s*.236,.403,.492,.019,.806,.026,iron);
    b.box(.405,.482,.499,.468,.444,.023,white);
    for(const [j,t] of ['COOKIES','COFFEE','DRINKS'].entries())
      words(b,.405,.627-j*.087,.516,.403,.068,t,0x353038,regular);
    b.arc(.255,.359,.518,.032,.006,.003,iron,10,.032,0,2*Math.PI);
    for(let i=0;i<5;i++)b.panel(.255+Math.cos(2.4*i)*.017,.359+Math.sin(2.4*i)*.017,.519,.007,.008,iron);
    b.arc(.389,.365,.518,.039,.005,.003,iron,10,.026,Math.PI,2*Math.PI);
    b.panel(.389,.365,.518,.085,.006,iron);
    b.poly([[.5,.394],[.562,.394],[.543,.329],[.519,.329]],.518,.002,iron);
    b.panel(.531,.324,.518,.006,.039,iron);
    b.cyl(.832,.306,.412,.11,.115,.61,0x9ca6a6,10);
    b.panel(.832,.487,.526,.15,.087,iron);
    b.box(.405,.063,.495,.521,.034,.057,iron);
  }else{
    b.box(0,.421,-.951,1.96,.84,.638,0x855536);
    b.box(0,.87,-.943,1.98,.072,.69,0xe3ceaa);
    b.box(-.184,1.066,-.958,.632,.368,.432,0x443d32);
    sagaWindow(b);
    if(!detail)return;
    b.box(-.184,1.091,-.735,.56,.201,.037,0x282423);
    for(let i=0;i<5;i++)b.cyl(-.418+i*.117,1.302,-.943,.044,.038,.107,white,8);
    for(let i=0;i<5;i++)b.cyl(.178+i*.118,.934,-.713,.042,.045,.054,0xb66326,8);
    b.cyl(.24,.745,-.315,.331,.331,.032,white,16);
    b.cyl(.24,.372,-.315,.024,.024,.744,iron,8);
    b.cyl(.25,.819,-.315,.042,.031,.118,white,8);
    b.box(.68,.763,-.411,.326,.208,.061,red);
    for(const s of both)b.box(.68+s*.139,.377,-.411,.031,.754,.033,iron);
  }
}

function canopy(b,c){
  // Quarter dome, cut flat against the shop glass.
  const point=(i,j)=>{
    const a=i*Math.PI/12,r=Math.cos(j*Math.PI/10);
    return [Math.cos(a)*r,2.27+Math.sin(j*Math.PI/10),.19+.93*Math.sin(a)*r];
  };
  for(let i=0;i<12;i++){
    for(let j=0;j<5;j++)b.face(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),c);
    const p=point(i,0),q=point(i+1,0);
    b.face(p,q,[q[0],2.116,q[2]],[p[0],2.116,p[2]],tint(c,.87));
  }
}

function arch(b,j,pitch,detail){
  const r=.963,y=2.296,wall=0xf1dfb8;
  if(j<2)saga(b,j===1,detail);
  else{
    b.panel(0,1.66,.018,2,3.32,0xc6b7a3,j<4?S.shop:S.gallery);
    canopy(b,j<4?0x1e202b:0x214837);
    if(detail&&j<4)for(let k=-4;k<=4;k++)for(const s of both){
      const x=k*.205;
      for(let f=0;f<4;f++)b.beam([x-.1*s,f*.516,.112],[x+.1*s,(f+1)*.516,.112],.024,.027,0xdcdcd7);
    }
  }
  spandrel(b,0,y,.098,r,3.57,.196,wall,16);
  b.arc(0,y,.168,r,.222,.242,stone,16);
  for(const s of both){
    const w=pitch/2-r;
    b.box(s*(r+w*.5),y*.5,.135,w,y,.27,stone,j<2?S.stone:S.granite);
    b.box(s*(r+w*.5),(y+3.57)/2,.095,w,3.57-y,.19,wall,S.stucco);
    b.box(s*(r+w*.5),y,.156,w+.012,.151,.277,0xc5b6a1);
  }
  b.box(0,3.384,.206,.223,.275,.211,0xc9baa4,S.granite);
  if(!detail)return;
  if(j<2){
    b.beam([0,3.273,.178],[0,3.183,.398],.056,.058,iron);
    b.box(0,3.149,.421,.234,.207,.142,iron);
    b.panel(0,3.125,.495,.173,.121,0xffedc4,S.lamp);
    // Small faded blue-grey motifs in the painted spandrels.
    for(const s of both)for(let i=0;i<4;i++){
      const x=s*(1.106-.133*(i%2)),v=3.087+i*.113;
      b.arc(x,v,.207,.031,.011,.01,0x777e87,7,.03,0,Math.PI*2);
      b.panel(x+.043,v+.018,.208,.034,.009,0x686b78);
    }
  }
}

function northFront(b,site,level){
  const {width,start,pitch}=site,detail=level===0;
  b.panel(width/2,6.91,0,width,6.84,white,S.stucco,width/3,2.3);
  b.box(width/2,3.599,.075,width,.186,.187,stone,S.granite);
  b.box(width/2,7.045,.079,width,.147,.196,stone);
  b.box(width/2,10.185,.14,width,.187,.326,0xded3bf);
  b.box(start/2,1.764,.078,start,3.59,.156,0xefe3cb,S.stucco);
  b.panel(start-.981,1.129,.161,1.494,2.26,0x978775,S.shopDoor);
  sash(b,start-1.42,4.52,false,detail);
  for(let j=0;j<7;j++){
    const x=start+(j+.5)*pitch,tall=j===1||j===4||j===6;
    b.in(x,0,0,0,()=>arch(b,j,pitch,detail));
    sash(b,x,tall?3.819:4.528,tall,detail,j===3);
    if(tall)balcony(b,x,3.816,2.03,detail);
    if(j===4||j===5)b.box(x,6.154,.327,1.592,.31,.662,0x6d7074);
  }
  for(let j=0;j<6;j++){
    const x=(j+.5)*width/6;
    b.panel(x,8.634,.024,1.147,1.55,glass,S.glass);
    b.box(x,8.634,.046,.054,1.55,.041,white);
    b.box(x,9.451,.063,1.232,.101,.128,wine);
  }
  for(const x of [.13,start,width-.124])b.box(x,3.51,.1,.295,7.07,.24,stone,S.granite);
  if(detail){
    const x=start+pitch/2;
    // Narrow painted strip to the left of the display, with a granite dado.
    b.box(start-.358,1.804,.169,.421,3.54,.063,0xf2dda8,S.stucco);
    b.box(start-.358,.446,.173,.421,.892,.093,stone,S.granite);
    for(let i=0;i<11;i++){
      const u=start-.358+.107*Math.cos(i*2.7),v=1.003+i*.236;
      const ink=i%2?0x85848a:0x717887;
      if(i%3===0){
        b.arc(u,v,.211,.056,.013,.009,ink,10,.043,Math.PI,2*Math.PI);
        b.arc(u+.058,v-.014,.211,.02,.008,.009,ink,8,.018,-Math.PI/2,Math.PI/2);
        b.panel(u,v+.002,.213,.141,.009,ink);
        b.panel(u,v-.064,.213,.175,.009,ink);
      }else for(const s of both)for(const t of both)
        b.arc(u+.027*s,v+.027*t,.211,.021,.01,.008,ink,6,.023,0,2*Math.PI);
    }
    b.box(x,3.772,.228,.226,.11,.18,iron);
    for(let i=0;i<3;i++)b.ell(x+pitch-.65+i*.085,4.782,.55,.09,.062,.09,red,6,3);
  }
}

// The back wall diverges from the arcade. Hip the roof into the actual
// corners rather than covering the alley with a rectangular roof.
function roof(b,h,y,p,q){
  const r=h.rings[0],point=i=>[r[i],y,r[i+1]];
  const uv=a=>[a[0]/2,a[2]/2];
  for(let i=0;i<r.length;i+=2){
    const a=point(i),c=point((i+2)%r.length);
    const nearest=v=>Math.hypot(v[0]-p[0],v[2]-p[2])<Math.hypot(v[0]-q[0],v[2]-q[2])?p:q;
    const u=nearest(a),v=nearest(c);
    b.tri(a,v,c,terra,S.roof,[...uv(a),...uv(v),...uv(c)]);
    if(u!==v)b.tri(a,u,v,terra,S.roof,[...uv(a),...uv(u),...uv(v)]);
  }
  b.beam(p,q,.196,.185,0x974930);
}

function arcade(b,w,h,level){
  const site=w.praceta,{x0,z0,width,a}=site,top=landing+10.32;
  frontage(b,h.rings,landing,(d,i)=>{
    if(i===4)return;
    b.panel(0,4.16,0,d,12.32,white,S.stucco,d/3,4);
    if(d>5&&level<3)for(let j=0;j<Math.floor(d/3);j++)
      for(const y of [5.36,8.62])b.panel(d*((j+.5)/Math.floor(d/3)-.5),y,.019,1.05,1.48,glass,S.window);
  });
  roof(b,h,top,[17.3,top+1.88,-166.21],[31.64,top+1.88,-162.49]);
  b.in(x0,landing,z0,a,()=>{
    if(level<2)northFront(b,site,level);
    else{
      b.panel(width/2,4.16,0,width,12.32,white,S.stucco);
      for(let j=0;j<7;j++){
        const x=site.start+(j+.5)*site.pitch;
        b.panel(x,1.41,.024,1.94,2.82,glass);
        b.panel(x,5.25,.024,1.14,1.65,glass,S.window);
      }
    }
    for(const [i,depth] of treads.entries()){
      const y=stepY(i)-landing;
      b.box(width/2,y-.551,depth/2,width,1.08,depth,0xb6ac99,S.granite);
      b.box(width/2,y-.017,depth/2,width,.034,depth+.029,0xded4c1,S.stone);
      if(!level)for(let j=1;j<11;j++)b.panel((j+i%2*.5)*width/11,y-.09,depth+.004,.012,.143,0x897f71);
    }
  });
}

// The modern block steps round both squares. Its ground-level rings leave
// a clear covered route through to Praça Dr. José Augusto Ferreira Salgado.
function commercial(b,w,h,level){
  const y=h.ground,top=h.height;
  building(b,w,h,y,top,bronze,{arcade:3.58,baseColor:stone,trim:stone,face:(d,i)=>{
    if(d<2.1)return;
    if(h.id===west&&(i===5||i===6)){
      officeFront(b,d,i,top,level);
      if(i===6&&level<2)shopRow(b,w,d,level);
      return;
    }
    const court=h.id===west&&(i===20||i===21);
    const bays=court?(i===20?2:6):Math.max(1,Math.round(d/3.09)),pitch=d/bays;
    const rows=h.floors-1,span=(top-4.18)/rows;
    b.box(0,3.911,.07,d,.681,.22,0xcdbdae,S.granite);
    b.box(0,top-.229,.054,d,.461,.216,stone,S.stone);
    if(h.id===west&&i===19){
      b.panel(0,(top+3.58)/2,.035,d,top-3.58,0xbcb2a4,S.stone,d/3,4);
      if(level<2)for(let k=0;k<2;k++)b.box(-d*.33,5.61+.56*k,.29,.86,.514,.54,0xcac6b9);
      return;
    }
    if(level>1&&!court&&h.id===west&&![5,6,11,13].includes(i))return;
    for(let k=0;k<rows;k++){
      const mid=4.18+span*(k+.5);
      if(k===rows-1)b.box(0,mid-span*.5,.135,d,.57,.36,0xc9b9a6,S.granite);
      for(let j=0;j<bays;j++){
        const x=(j+.5)*pitch-d/2,c=(j+3*k+i)%5;
        b.panel(x,mid,.036,pitch-.24,span-.79,c===2?0xe5e2d9:c===1?0xb7c4c6:0x99a1ac,c===2?S.blind:S.glass);
        if(level>1)continue;
        b.panel(x-pitch*.167,mid,.063,.071,span-.79,bronze);
        if(!k&&court&&i===21&&j<3){
          b.box(x,mid+.963,.334,pitch-.12,.296,.668,0x1e222b);
          words(b,x,mid+.963,.677,.701,.164,'ZOLF',white,1);
        }
        if(court&&!level&&c===2&&k===1){
          b.box(x-.45,mid-.97,.255,.818,.484,.412,0xe3ded3);
          b.arc(x-.51,mid-.97,.472,.149,.038,.036,0x524f50,13,.149,0,Math.PI*2);
        }
      }
    }
    if(level<2){
      for(let j=0;j<=bays;j++)b.box(j*pitch-d/2,top/2+1.846,.071,.135,top-4.06,.244,bronze);
      if(court||i===5&&h.id===west){
        const sill=top-span;
        b.box(0,sill,.314,d,.171,.642,stone,S.stone);
        for(const y of [.24,.49,.73,.96])b.panel(0,sill+y,.611,d,.039,iron);
        for(let j=0;j<=bays*2;j++)b.box(j*pitch/2-d/2,sill+.51,.611,.032,.984,.039,iron);
      }
    }
  }});
  if(h.id===west){
    // Lift overrun and the smaller service housings on the flat roofs.
    for(const [x,z,width,depth,a] of [[10,-134.1,4.6,5.32,-.086],[-34,-195,3.72,4.12,-.09],[-21,-198,3.31,7.44,.32]]){
      b.in(x,y+top,z,a,()=>{
        b.box(0,.817,0,width,1.634,depth,0xcac6b7,S.stucco);
        b.box(0,1.67,0,width+.21,.139,depth+.21,0x928e87,S.stone);
        b.panel(0,.767,depth*.5+.013,1.71,1.186,0x606468,S.blind);
      });
    }
    if(level<2)for(const [x,z] of [[4,-152.8],[5.3,-152.8],[8,-140.22],[9.3,-140.22],[-29,-188.9],[-30.3,-188.9]]){
      b.box(x,y+top+.306,z,1.084,.61,1.449,0xcfcbba);
      b.cyl(x,y+top+.642,z,.412,.402,.067,0x545353,10);
    }
  }
  if(level>1)return;
  for(const part of h.parts||[h.rings])frontage(b,part,y,(d,i,x,z,a)=>{
    if(h.id===west&&x< -4&&x> -7&&z< -127&&d>10)passageShops(b,d,z);
    const court=h.id===west?x>15&&z<-131&&z>-159:z<-132;
    if(!court||d<1.6)return;
    const low=w.height(x,z)-y,n=Math.max(1,Math.round(d/2.6)),pitch=d/n;
    for(let j=0;j<n;j++){
      const u=(j+.5)*pitch-d/2;
      b.panel(u,1.738+low/2,.055,pitch-.12,3.31-low,0xded7cd,S.shop);
      b.box(u,low+.132,.069,pitch,.26,.164,stone,S.granite);
    }
    b.box(0,3.315,.331,d,.309,.682,z<-150?0xe5d6b7:bronze);
  });
  if(h.id===west){
    for(let j=0;j<7;j++){
      const x=-4+j*3.21,z=-147.7-(x+5.9)*.104;
      b.box(x,y+3.516,z,.486,.086,.416,0xffe6aa,S.lamp);
    }
    b.box(15.87,y+3.573,-149.989,2.38,.157,2.35,stone);
  }
}

function passage(b,w,h,level){
  const y=h.ground,top=h.height;
  building(b,w,h,y,top,white,{arcade:3.64,baseColor:stone,roof:terra,trim:stone,face:(d,i)=>{
    if(d<3.8)return;
    const front=i<3,court=i===7;
    if(front)b.panel(0,(top+3.64)/2,.01,d,top-3.64,0xd88e78,S.stucco,d/3,2);
    const n=Math.max(1,Math.round(d/3.32));
    for(let j=0;j<n;j++){
      const x=d*((j+.5)/n-.5);
      for(const f of [0,1])sash(b,x,3.98+f*3.15,court||!f,!level);
      if(!front&&!court||level>1)continue;
      for(let k=0;k<2;k++){
        const h=4.06+k*3.15;
        for(const s of both)b.box(x+s*.526,h-.418,.287,.166,.482,.49,stone,S.granite);
        if(front)balcony(b,x,h,1.696,false);
      }
    }
    if(court&&level<2)for(const h of [4.06,7.21]){
      balcony(b,0,h,d,false);
      for(let k=0;k<95;k++)b.panel((k/94-.5)*d,h+.49,.703,.023,.877,iron);
    }
  }});
  roof(b,h,y+top,[41.06,y+top+1.92,-156.96],[44.34,y+top+1.92,-138.23]);
  // The arched portals straddle the two surveyed edges of the passage.
  if(level>1)return;
  for(const [x,z,a] of [[33.85,-152.5,1.448],[48.65,-154.5,-1.62]])b.in(x,y,z,a,()=>{
    spandrel(b,0,2.47,0,1.087,3.72,.35,stone,14);
    b.arc(0,2.47,.112,1.085,.237,.241,stone,14);
    for(const s of both){
      b.box(1.238*s,1.134,.063,.302,2.686,.34,stone,S.granite);
      for(let i=0;i<8;i++)b.box(1.234*s,.124+i*.318,.062,.36,.299,.387,0xbeb2a2,S.stone);
    }
  });
  b.in(41.25,y,-153.5,-.134,()=>{
    // Broad looping strokes on the painted soffit, between the recessed lights.
    b.box(0,3.591,0,14.61,.064,2.26,0x758586);
    for(let i=-3;i<=3;i++){
      const x=i*2.081;
      if(i%2===0)b.cyl(x,3.518,0,.146,.146,.057,0xffe7ac,10,S.lamp);
      if(level)continue;
      const pt=(t,r,h=3.533)=>[x+Math.cos(t)*r,h,Math.sin(t)*r*.58+Math.cos(t)*.32];
      const c=[0xb64534,0xd4caba,0xb88052,0x46494a][(i+3)%4];
      for(let j=0;j<20;j++){
        const t=j*Math.PI/10,u=(j+1)*Math.PI/10;
        b.tri([x,3.542,0],pt(t,.92,3.542),pt(u,.92,3.542),c);
        for(const r of [.49,.92])b.face(pt(t,r),pt(t,r+.074),pt(u,r+.074),pt(u,r),0x212125);
      }
    }
    for(const s of both)b.in(0,0,-1.022*s,s>0?0:Math.PI,()=>{
      b.panel(0,1.77,-.008,14.58,3.56,0xd2c1a8,S.stone,5,1.2);
      b.panel(0,1.667,0,10.31,2.29,0xe5d1b3,S.gallery,4,1);
      for(let j=-2;j<=2;j++)b.box(j*2.57,1.658,.014,.083,2.45,.08,iron);
      b.box(0,2.89,.029,10.35,.17,.126,s>0?0x343a3a:0xaa382c);
      b.box(0,2.794,.054,10.31,.026,.097,0xffe5b7,S.lamp);
    });
  });
}

function pavilion(b,w,h,level){
  // Dark fabric valances, a glazed windbreak and the deck opposite SAGA.
  const door=h.modelledDoor,y=pavingY(door.tx);
  building(b,w,h,y,h.height,bronze,{trim:iron,roof:0x464542,face:(d,i,x,z)=>{
    if(d<1)return;
    const n=Math.ceil(d/2.4);
    for(let j=0;j<n;j++)b.panel(d*((j+.5)/n-.5),1.348,.035,d/n-.075,2.659,0xbab5a5,S.cafe);
    if(i===7||i===6){
      b.box(0,2.914,.698,d+.225,.518,1.535,0x171820);
      b.box(0,.067,.67,d,.136,1.4,0x784c35,S.woodDeck);
    }
  }});
  b.in(door.tx,y,door.tz,door.a,()=>{
    b.panel(0,1.342,.091,1.662,2.581,white,S.shopDoor);
    b.box(0,1.3,.114,.05,2.604,.065,iron);
    for(const s of both)b.box(.096*s,1.12,.166,.027,.441,.044,0xb7b9b2);
    if(level<2)for(const u of [-2.84,3.56,5.87])plant(b,u,.146,1.02,1.416,0x68594d);
  });
}

function paving(b,site){
  // Square basalt grid on pale calçada, clipped to the actual irregular court.
  const r=site.court.rings[0],faces=earcut(r);
  const pt=i=>[r[i*2],pavingY(r[i*2]),r[i*2+1]];
  const uv=([x,y,z])=>[(x-.09*z)/1.13,(z+.09*x)/1.13];
  for(let i=0;i<faces.length;i+=3){
    const a=pt(faces[i]),c=pt(faces[i+1]),d=pt(faces[i+2]);
    b.tri(a,d,c,0xfff5df,S.graniteFloor,[...uv(a),...uv(d),...uv(c)]);
  }
  for(const [dx,dz] of [[.996,-.089],[.089,.996]]){
    const distance=([x,y,z])=>(x-21.72)*dz-(z+150.57)*dx;
    for(let k=-8;k<=8;k++){
      const line=k*2.244,cuts=[];
      for(let i=0;i<r.length/2;i++){
        const a=pt(i),c=pt((i+1)%(r.length/2)),da=distance(a),dc=distance(c);
        if((da<line)===(dc<line))continue;
        const f=(line-da)/(dc-da);
        cuts.push(a.map((p,j)=>p+f*(c[j]-p)));
      }
      cuts.sort((p,q)=>(p[0]-q[0])*dx+(p[2]-q[2])*dz);
      const edge=([x,y,z],s)=>[x+s*dz*.077,y+.009,z-s*dx*.077];
      for(let j=0;j<cuts.length;j+=2){
        const p=cuts[j],q=cuts[j+1];
        b.face(edge(p,-1),edge(q,-1),edge(q,1),edge(p,1),0x474647,S.graniteFloor);
      }
    }
  }
}

function square(b,w){
  if(w.praceta.court)paving(b,w.praceta);
  terrace(b);
  parasol(b,25.62,pavingY(25.62),-155.09,0xfffdf4,1.72);
  parasol(b,20.45,pavingY(20.45),-141.56,0xe5cfad,1.87);
  for(const [x,z] of [[18.11,-152.56],[19.65,-136.9]]){
    b.in(x,pavingY(x),z,-.09,()=>{
      b.prop('lamp',0,0,0);
      b.box(0,.183,0,1.286,.384,.87,stone,S.granite);
      b.box(0,.378,0,1.155,.051,.747,0x5e733a);
      b.cyl(0,2.566,0,.045,.069,4.52,0x555552,8);
      b.cyl(0,4.816,0,.335,.245,.102,white,12,S.lamp);
      b.cyl(0,4.932,0,.052,.377,.153,0x626066,12);
    });
  }
}

export function registerSantaBarbara(w,site){
  if(!w.praceta)return;
  for(const [id,model,floors,height,roof] of [
    [north,arcade,3,landing+10.32-w.byId.get(north).ground,true],
    [west,commercial,5,16.58,false],[south,commercial,4,13.49,false],
    [east,passage,3,10.31,true],[lanchonete,pavilion,1,3.25,false],
    [167127000,bank,6,21.6,false],
    [167197837,justinoCruz,3,10.37,false],[167197838,justinoCruz,3,10.38,false],
    [167197836,justinoCruz,3,10.38,false]
  ]){
    const h=w.byId.get(id);
    Object.assign(h,{exteriorModel:model,floors,height,roof});
    if(id===north||id===lanchonete||id===167197837)h.modelledDoor=w.businesses.find(s=>s.building===id);
    if(model===bank)h.modelledOutlet='Millennium bcp';
    for(const c of w.colliders.query(h.x,h.z,1))if(c.rings===h.rings||h.parts?.includes(c.rings))c.height=height;
  }
  site(23,-151,145,square);
  site(-20,-144,135,salgadoSquare);
}
