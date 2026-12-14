// Minho Center, Av. Robert Smith. Coordinates along the west frontage are
// measured from the northern pedestrian entrance. Positive v faces the car park.
import {TAU,mix} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words,wordmark,italic,brand,brandAspect} from '../render/lettering.js';
import {building,curtain,slidingDoors,roofServices} from '../scenery/modernkit.js';
import {id,X,Z,A,xy,entries,lamps,shelters,wallSpans,doorHalf,deckY,drop,local,deckPitch,deckRows} from '../world/sites/minhocenter.js';
import {parkingDeck,coveredParking} from './minhoParking.js';
import {gallery,hypermarket} from './minhoInterior.js';

const cocoa=0x5b4038,mahogany=0x563339,coffee=0x35272a,orange=0xe38b47;
const copper=0xad5739,bronze=0x644337,gold=0xf9bd47,ivory=0xfffaeb;
const zinc=0x999a97,steel=0x484548,glass=0x43606a,cream=0xffe6af;
const red=0xd92132,green=0x254942,roof=11.28;
const both=[-1,1];
const petals=[0xf5a7b6,0x6abbd3,0xf49340,0x93bd53,0xbb93cd];

function flower(b,x,y,z,r,color){
  // Five small petal cutouts in an enamelled outline.
  const path=[];
  for(let i=0;i<30;i++){
    const a=TAU*i/30,s=r*(.89+.108*Math.cos(5*a));
    path.push([x+s*Math.sin(a),y+s*Math.cos(a)]);
  }
  b.poly(path,z,r>.75?.084:0,mahogany);
  for(let i=0;i<5;i++){
    const a=i*TAU/5,p=[];
    for(let j=0;j<10;j++){
      const t=TAU*j/10,dx=.248*Math.sin(t),dy=.56+.302*Math.cos(t);
      p.push([x+r*(Math.cos(a)*dx+Math.sin(a)*dy),y+r*(Math.cos(a)*dy-Math.sin(a)*dx)]);
    }
    b.poly(p,z+.051,0,color);
  }
  b.poly(Array.from({length:8},(_,i)=>[x+Math.sin(i*TAU/8)*r*.161,y+Math.cos(i*TAU/8)*r*.161]),z+.053,0,ivory);
}

function roofSign(b){
  b.in(57.16,roof,12.06,0,()=>{
    for(let i=-3;i<=3;i++){
      const u=i*3.48;
      b.box(u,1.63,-.063,.093,3.54,.12,mahogany);
      b.beam([u,2.38,-.1],[u,-.12,-2.36],.086,.072,steel);
      b.box(u,-.02,-1.34,.162,.135,2.93,steel);
    }
    for(let j=0;j<11;j++)b.box(0,1.084+j*.254,.069,21.04,.186,.144,mahogany);
    words(b,0,2.502,.26,17.92,1.98,'Minho Center',ivory,wordmark,.6);
    for(let i=-2;i<=2;i++){
      const r=1.337-.226*Math.abs(i),x=i*2.85;
      b.box(x,4.03,-.034,.169,1.32,.112,mahogany);
      flower(b,x,4.53+r*.689,.101,r,petals[i+2]);
    }
    for(let i=-3;i<=3;i++){
      b.beam([i*2.54,.79,.05],[i*2.54,.656,.664],.063,.074,coffee);
      b.box(i*2.54,.729,.653,.258,.128,.139,steel);
      b.box(i*2.54,.814,.653,.193,.068,.117,cream,S.lamp);
    }
  });
}

function panelSign(b,x,y,z,width,height,text,color,background,font=1){
  if(background)b.box(x,y,z,width,height,.24,background);
  words(b,x,y+(font===1?.034:0)*height,z+.147,width*.926,height*.639,text,color,font,.39);
}

// Worten's 2007-2016 red lockup from the reference photographs.
function wortenSign(b,x,y,z,height){
  const width=height*1210.8/472.7;
  b.box(x,y,z,width,height,.24,red);
  brand(b,'worten',x-width*2.15/1210.8,y+height*16.2/472.7,z+.147,
    width*941.3/1210.8,height*208.45/472.7,ivory);
}

// The classic Toys R Us wordmark uses five ink colours on one drawing.
function toysRusSign(b,x,y,z,width){
  const height=width/brandAspect('toys-red');
  const inks=[['toys-red',0xed1b2f],['toys-orange',0xfaa61a],['toys-green',0x00ab4e],['toys-magenta',0xec008c],['toys-yellow',0xffe600]];
  for(const [i,[id,color]] of inks.entries())brand(b,id,x,y,z+i*.006,width,height,color);
}

function giraffeBadge(b,x,y,z,r){
  const disc=(rad,n=28)=>Array.from({length:n},(_,i)=>[x+Math.cos(TAU*i/n)*rad,y+Math.sin(TAU*i/n)*rad]);
  b.poly(disc(r*1.04),z,.045,0x4a3d35);
  b.poly(disc(r*.96),z+.03,.02,0xf2ead1);
  b.poly(disc(r*.855),z+.042,0,0xd4cba9);
  const P=(pts,s=1)=>pts.map(([px,py])=>[x+px*r*s,y+py*r*s]);
  const pink=0xe5a3b1,blush=0xf3c7cd,ink=0x40312d;
  const outlined=(pts,color,scale=1)=>{
    b.poly(P(pts,scale*1.14),z+.056,0,ink);
    b.poly(P(pts,scale),z+.062,0,color);
  };
  // Neck, head, ears and ossicones.
  outlined([[-.02,-.86],[.32,-.82],[.39,.02],[.05,.07]],pink);
  outlined([[-.18,.12],[-.44,.24],[-.52,.42],[-.42,.58],[-.26,.66],[-.22,.84],[-.04,.9],[.18,.84],[.36,.76],[.47,.56],[.4,.34],[.22,.12]],pink);
  outlined([[-.12,.76],[-.38,.86],[-.58,.80],[-.5,.66],[-.28,.62]],pink);
  outlined([[.24,.78],[.48,.86],[.66,.78],[.6,.62],[.36,.62]],pink);
  outlined([[-.14,.84],[-.07,.84],[-.04,1.0],[-.11,1.02]],pink);
  outlined([[.2,.84],[.27,.84],[.33,1.0],[.26,1.02]],pink);
  b.poly(P([[-.2,.86],[-.08,.86],[-.11,.98],[-.2,.97]]),z+.07,0,blush);
  b.poly(P([[.3,.86],[.42,.86],[.44,.97],[.34,.98]]),z+.07,0,blush);
  // Muzzle, eyes and dark patches.
  b.poly(P([[-.36,.26],[-.54,.34],[-.56,.5],[-.4,.58],[-.24,.48],[-.24,.32]]),z+.075,0,blush);
  for(const [px,py,rr] of [[-.44,.37,.045],[-.31,.45,.03],[-.1,.6,.045],[.14,.62,.045]])
    b.poly(P(Array.from({length:10},(_,i)=>[px+Math.cos(TAU*i/10)*rr,py+Math.sin(TAU*i/10)*rr*.8])),z+.082,0,ink);
  for(const pts of [
    [[.12,-.7],[.3,-.64],[.28,-.34],[.1,-.38]],
    [[.02,-.22],[.22,-.18],[.2,.02],[.04,0]],
    [[.3,.46],[.44,.5],[.42,.66],[.28,.62]],
    [[.08,.68],[.2,.72],[.18,.82],[.06,.78]],
    [[-.04,.26],[.08,.3],[.06,.46],[-.06,.42]]
  ])b.poly(P(pts),z+.084,0,ink);
}

// Continente's 2005-2020 lowercase wordmark is tall and tightly set on the facade.
function lowerWord(b,x,y,z,width,cap,text,color,tracking=.3,font=wordmark){
  words(b,x,y,z,width,cap,text,color,font,tracking);
}

// Follow the rounded wall of the food court for the projecting cornice.
// The car lane bends underneath it, with the order boards by the north end.
function driveThrough(b){
  const front=u=>12.2-.0091*(u-57.4)**2;
  for(let i=0;i<24;i++){
    const u=21.1+3*i,x=u+3,v=front(u)+1.62,z=front(x)+1.62;
    b.in((u+x)/2,0,(v+z)/2,Math.atan2(z-v,x-u),()=>{
      const width=Math.hypot(x-u,z-v);
      b.box(0,roof-1.255,-2.63,width+.151,2.47,5.32,cocoa);
      for(let y of [roof-2.426,roof])b.box(0,y,-.032,width+.122,.193,.227,orange);
      b.panel(width*.5,roof-1.244,.053,.026,2.22,coffee);
      if(i%2)b.box(0,roof-2.519,-.64,.591,.085,.234,cream,S.lamp);
    });
  }
  roofSign(b);
  b.in(57.16,7.597,12.431,0,()=>{
    b.box(0,0,0,2.227,2.196,.345,green);
    for(let k of both)b.arc(k*.295,-.52,.244,.269,.079,.063,0xffcb31,13,1.047);
  });
  // Two bays, following the first two facets of the curved window wall.
  for(let [u,v,a,width,n] of [[39.125,9.556,.296,15.46,0],[51.76,11.97,.032,10.726,1]]){
    b.in(u,0,v,a,()=>{
      b.box(0,2.271,.088,width+.16,5.53,.262,0x76473a);
      for(let i=0;i<25;i++)b.panel(0,.762+.169*i,.239,width+.08,.032,0x4a2d2c);
      b.box(0,4.91,.891,width+.13,.283,2.55,0xd3cfc5);
      b.box(0,4.777,2.117,width+.114,.086,.084,ivory,S.lamp);
      const x=n?2.36:-4.533;
      curtain(b,x,1.912,.346,3.583,1.956,4,1,coffee,glass);
      b.box(x,1.884,.479,3.836,.131,.721,0x938e85);
      b.box(x,1.088,.254,3.576,1.417,.159,0x5e3a32);
      for(let j of both)b.box(x+1.872*j,2.883,.337,.109,2.227,.202,steel);
      const k=n?-1.136:1.817;
      b.box(k,2.487,.306,.873,4.367,.202,0x9cae41);
      words(b,k,3.238,.44,.736,.534,n?'2':'1',ivory);
      for(let i=0;i<2;i++)menu(b,n?-4.41+i*1.41:4.08+i*1.53,2.924,.315,i);
      if(!n)words(b,-1.72,5.551,1.93,5.8,1.033,'McDRIVE',ivory,wordmark,.2);
    });
  }
}

function menu(b,x,y,z,index){
  b.box(x,y,z,1.282,2.003,.113,coffee);
  b.panel(x,y,z+.061,1.188,1.892,index?0x8e3830:0xefe3c1);
  if(index){
    for(let i=-3;i<=3;i++)b.box(x+i*.091,y+.226+Math.sin(i*2)*.083,z+.09,.063,.583,.052,gold);
    b.poly([[x-.369,y+.096],[x+.369,y+.096],[x+.286,y-.353],[x-.286,y-.353]],z+.144,.032,red);
  }else{
    for(let [h,r,c] of [[.237,.349,0xf7b153],[.09,.388,0x7f9e3b],[0,.37,0x693b2e],[-.117,.381,gold],[-.191,.349,0xda8332]]){
      b.poly(Array.from({length:10},(_,i)=>[x+r*Math.cos(i*TAU/10),y+h+(h===.237?.157:.068)*Math.sin(i*TAU/10)]),z+.12-h*.02,0,c);
    }
  }
  for(let j=0;j<3;j++)b.panel(x,y-.561-.084*j,z+.067,.786-j*.104,.034,index?ivory:coffee);
}

// The high ends of the two portal roofs face away from one another.
// The long ends sweep down towards the McDrive, touching the low planters.
function canopy(b,hand){
  const n=32,left=hand>0?-12.5:-22.72,right=hand>0?22.72:12.5;
  const h=x=>8.31-.01041*(hand*x+2.82)**2;
  const z=11.285,back=-.73;
  for(let i=0;i<n;i++){
    const x=mix(left,right,i/n),u=mix(left,right,(i+1)/n),p=h(x),q=h(u);
    b.face([x,p,back],[x,p,z],[u,q,z],[u,q,back],i%2?0x858581:0x888781);
    b.face([x,p-.538,z],[x,p-.538,back],[u,q-.538,back],[u,q-.538,z],0x383335);
    b.face([x,p-.54,z],[u,q-.54,z],[u,q,z],[x,p,z],i%3?zinc:0x9d9f9e);
    b.face([u-.024,q+.018,back],[u-.024,q+.018,z],[u+.024,q+.018,z],[u+.024,q+.018,back],0x696963);
    if(i%3===0)b.panel(x,p-.257,z+.009,.023,.517,steel);
    if(i%7===2&&q>4){
      for(const depth of [3.95,9.21])b.cyl(x,p-.581,depth,.113,.113,.096,cream,8,S.lamp);
    }
  }
  for(const x of [left,right])b.box(x,h(x)-.27,(z+back)/2,.136,.56,z-back,zinc);
  // Long round structural tubes project through the edge beam.
  for(const x of [-7.675,7.675]){
    const y=5.451;
    b.box(x,2.504,2.822,.817,6.413,.795,copper);
    b.box(x,2.504,3.225,.502,6.426,.154,0xd07c4a);
    b.box(x,.146,2.822,.972,1.639,.911,coffee);
    b.box(x,(h(x)+y)/2-.246,2.826,.394,h(x)-y,.55,steel);
    const shape=Array.from({length:16},(_,i)=>[x+.374*Math.cos(TAU*i/16),y+.374*Math.sin(TAU*i/16)]);
    b.poly(shape,5.697,11.63,gold);
    b.box(x,y+.338,8.314,.323,.32,4.587,steel);
    b.box(x*1.013,1.998,3.314,1.02,1.859,.154,coffee);
    b.panel(x*1.013,1.998,3.414,.902,1.747,0xd39051,S.gallery);
  }
  b.beam([-7.678,5.452,10.597],[7.678,5.452,10.597],.173,.173,gold);
  for(let x of [-5,0,5]){
    b.box(x,(h(x)+4.96)/2,10.596,.034,h(x)-5.872,.035,0x787272);
    b.box(x,5.484,10.597,.146,.204,.207,0xf4ac35);
  }
}

function olive(b,u,v,floor,s=1){
  const y=floor(u,v);
  b.box(u,y+.238,v,1.794,.733,1.395,0x774938);
  b.box(u,y+.622,v,1.81,.137,1.41,bronze);
  b.box(u,y+.688,v,1.525,.052,1.165,0x49332b);
  b.beam([u,y+.647,v],[u+.072,y+2.041*s,v],.132,.141,0x685543);
  for(let i=0;i<5;i++){
    const a=TAU*i/5+.962;
    const x=u+Math.cos(a)*s*.482,z=v+Math.sin(a)*s*.45,h=y+(i%2?2.54:2.24)*s;
    b.beam([u+.047,y+1.393*s,v],[x,h,z],.071,.068,0x716452);
    b.ell(x,h,z,.617*s,(i%2?.712:.563)*s,.593*s,i%2?0x7d895e:0x647854,7,4,.187);
  }
  b.ell(u,y+2.826*s,v,.728*s,.564*s,.579*s,0x838e64,8,4,.241);
}

function tenantBoard(b,x,y,z,tenants){
  b.box(x,y+1.247,z,1.617,2.66,.201,coffee);
  b.box(x,y+1.278,z+.11,1.531,2.475,.045,0xffeee0);
  b.panel(x,y+2.257,z+.14,1.518,.49,0x884234);
  words(b,x,y+2.261,z+.154,1.308,.155,'Minho Center',ivory,wordmark,.2);
  for(const [j,text] of tenants.entries()){
    const spacing=1.86/tenants.length,top=y+2.01-(j+.5)*spacing;
    words(b,x,top,z+.161,1.307,.123,text,coffee,1);
    b.panel(x,top-spacing*.5,z+.147,1.361,.014,0xcba18b);
  }
}

// Take the public footpath all the way to a real, aligned sliding door.
// The coloured flower and fascia match the sign on the central rotunda.
function entrance(b,w,y,u,v,hand,tenants){
  const base=w.height(...xy(u,v));
  const floor=(x,z)=>w.height(...xy(u+x,v+z))-base;
  b.in(u,base-y,v,0,()=>{
    b.box(0,5.234,-.035,15.78,4.118,.716,coffee);
    curtain(b,0,3.24,.471,14.864,2.849,12,2,0x282932,0x42545b);
    curtain(b,0,6.075,.526,14.816,1.098,8,1,steel,0x37484e);
    for(let s of both){
      // Retracted glass leaves stack behind the side lights. A continuous
      // clear opening through the shell keeps the outside visible from inside.
      curtain(b,s*5.15,.067,.466,2.6,3.14,2,1,steel,glass);
      for(let j=0;j<2;j++){
        const x=s*(doorHalf+1.09+j*.26),z=.53+j*.11;
        b.box(x,1.631,z,2.18,3.09,.086,zinc);
        b.panel(x,1.68,z+.052,2.08,2.86,glass,S.glass);
        b.panel(x,1.39,z+.057,2.09,.091,ivory);
      }
      for(const k of [.82,2.46]){
        b.cyl(s*k,.58,1.24,.077,.089,.96,steel,8);
        b.cyl(s*k,.936,1.24,.082,.082,.073,ivory,8);
      }
      b.box(s*6.885,2.854,1.824,.579,7.067,2.904,copper);
      b.box(s*6.561,3.626,1.748,.131,6.498,2.885,0xc87540);
      b.box(s*6.872,.148,1.825,.739,1.56,2.973,coffee);
      b.box(s*6.443,3.24,.627,.168,6.653,.181,zinc);
      b.panel(s*5.953,1.161,.658,.432,.321,0x75372b);
      words(b,s*5.935,1.158,.694,.345,.115,'→',ivory);
    }
    b.box(0,3.267,.562,12.875,.179,.456,0x383737);
    b.box(0,3.176,.749,11.759,.04,.063,cream,S.lamp);
    b.box(0,5.176,.593,12.903,.113,.31,0x353c3b);
    b.box(0,4.279,.494,5.331,1.63,.163,0x303439);
    words(b,0,4.279,.634,4.666,.519,'Minho Center',ivory,wordmark,.6);
    for(let s of both)flower(b,s*4.276,4.316,.717,.638,orange);
    canopy(b,hand);
    const x=hand*10.097;
    tenantBoard(b,x,floor(x,1.125),1.125,tenants);
    // Poster cases in the lee of each curved roof.
    for(let j=0;j<6;j++){
      const u=hand*(12.331+j*1.625),h=floor(u,.7);
      b.box(u,h+1.355,.575,1.593,2.546,.184,steel);
      b.panel(u,h+1.357,.692,1.471,2.428,j%2?0xc7b68f:0x9dbaa9,j%2?S.gallery:S.bakery);
    }
    const end=hand*21.954;
    b.box(end,.057,5.539,.84,2.411,11.036,cocoa);
    b.box(end,1.257,5.543,.902,.135,11.092,copper);
    for(const j of [0,1])olive(b,-hand*(11.643+j*3.013),7.824,floor,.88+.08*j);
    for(let j=-5;j<=5;j++){
      if(Math.abs(j)<2)continue;
      const x=j*1.871,z=hand>0?11.282:13.392;
      const h=floor(x,z);
      b.cyl(x,h+.107,z,.065,.09,.182,steel,7);
      b.ell(x,h+.286,z,.162,.162,.162,0x777e81,6,4);
    }
  });
}

function garage(b,x,y,width){
  b.box(x,y+1.549,.16,width,3.575,.21,steel);
  b.panel(x,y+1.451,.279,width-.254,3.023,0x899093);
  for(let i=0;i<13;i++)b.panel(x,y+i*.236,.301,width-.254,.036,0x515455);
  b.panel(x,y+1.876,.323,width-.262,.404,0x354549,S.glass);
  for(let k of both){
    b.box(x+k*width*.486,y+.845,.418,.191,1.976,.247,0xe5ca6d);
    for(let i=0;i<4;i++)b.panel(x+k*width*.486,y+.256+.421*i,.553,.202,.16,coffee);
  }
  b.box(x,y+3.263,.379,width+.11,.271,.745,zinc);
  b.box(x,y+3.403,.621,1.937,.083,.176,cream,S.lamp);
}

function shell(b,w,y){
  building(b,w,id,y,roof,cocoa,{roof:0x858681,trim:0xaca8a4,wall:false,
    face:(width,i,x,z,a,inner,low)=>{
      const base=w.height(x,z)-y;
      for(const [l,h] of wallSpans(i,width,x,z,a)){
        const n=Math.max(1,Math.round((h-l)/3.37)),span=(h-l)/n;
        // Stop the cladding at the upper slab over both lower lobbies.
        const bottom=i>=14?-.15:low;
        b.panel((l+h)/2,(roof+bottom)/2,0,h-l+.014,roof-bottom,cocoa);
        for(let j=0;j<n;j++){
          const u=l+(j+.5)*span;
          const color=tint(cocoa,[.985,1.042,1.017,1.008][j%4]);
          b.panel(u,(roof+bottom)/2,.019,span-.033,roof-bottom,color);
          if(j>0)b.panel(u-.5*span,(roof+bottom)/2,.029,.035,roof-bottom,0x463734);
        }
      }
      if(i===22){
        const u=(-23-local(x,z)[0])/Math.cos(a-A);
        b.panel((u-width/2)/2,-drop/2,0,u+width/2,drop+.25,cocoa);
      }
      if(i===14||i===22)b.panel(0,7.23,0,width,8.1,cocoa);
      if(i<14&&i!==0){
        for(let H of [roof-.093,roof-2.534])b.box(0,H,.073,width+.072,.17,.158,orange);
        if(width>15){
          const doors=i===4?8:i===12?3:1;
          for(let j=0;j<doors;j++){
            const t=width*((j+.5)/doors-.5);
            garage(b,t,w.height(x+t*Math.cos(a),z+t*Math.sin(a))-y,doors>1?4.189:4.83);
          }
          for(let k=-1;k<=1;k++){
            const s=k*width*.372;
            b.box(s,roof-3.85,.236,.918,.306,.601,zinc);
            b.box(s,roof-3.996,.45,.754,.079,.32,cream,S.lamp);
          }
        }
        return;
      }
      for(let H of [3.781,6.248,8.715,11.182])b.box(0,H,.048,width+.119,.198,.196,orange);
      if(i===0){
        // The north side follows Avenida Robert Smith, one level below
        // the food-court canopy. Clear horizontal ribbons of glass at the corner.
        for(let j=0;j<3;j++){
          const u=48.22+j*14.216;
          curtain(b,u,.469,.246,13.418,2.77,9,2,steel,glass);
          curtain(b,u,6.388,.232,13.418,2.163,9,2,steel,glass);
          for(let k=0;k<8;k++)b.box(u,4.031+.259*k,.162,13.582,.145,.287,0x716966);
          b.box(u-6.896,5.222,.262,.256,11.739,.594,0x352a2a);
        }
        b.box(64.48,10.052,.343,12.4,3.219,.24,0xeee9e4);
        lowerWord(b,64.48,10.052,.49,10.8,2.85,'continente',red,.15);
        for(let j=0;j<8;j++){
          const u=31.2-j*14.671;
          b.box(u,(roof+low)/2,.107,.223,roof-low,.253,0x4c3a37);
          if(!(j%2))curtain(b,u-5.966,3.966,.242,10.537,2.078,7,2,steel,glass);
          if(j===3||j===6)garage(b,u-4.852,base,5.821);
        }
        panelSign(b,-54.214,7.284,.273,16.745,2.686,'Minho Center',ivory,mahogany,wordmark);
      }
    }});
}

function frontSigns(b){
  b.in(-25.712,0,.379,-.009,()=>{
    b.in(-2.6,-drop,0,0,()=>{
      for(let i of both)garage(b,i*2.49,.14,4.53);
      const feuGreen=0x0f8757,autoGreen=0x126e50;
      b.box(-4.1,4.13,.412,2.2,.235,.258,0x1c6b59);
      b.box(-2.63,4.13,.412,.74,.235,.258,0xf0c21a);
      b.box(-1.9,4.13,.412,.74,.235,.258,0x58b53b);
      b.box(-.74,4.13,.412,2.08,.235,.258,0x1f8971);
      b.box(4.93,4.13,.412,.9,.235,.258,0x1c6b59);
      words(b,-2.95,4.68,.62,4.1,.72,'FeuVert',feuGreen,italic,.1);
      words(b,2.55,4.16,.62,5.3,.56,'AUTOCENTRO',autoGreen,wordmark,.5);
    });
    wortenSign(b,-.355,5.016,.375,2.423);
  });
  b.box(-15.89,7.478,.423,12.79,2.408,.24,0xed7139);
  words(b,-15.89,7.495,.57,11.0,1.3,'SPORT ZONE',0x28324d,wordmark,.9);
  b.in(26.346,0,3.871,.597,()=>wortenSign(b,0,7.444,.138,2.451));
  b.in(77.313,0,9.034,-.337,()=>{
    toysRusSign(b,-1.25,7.64,.42,12.0);
    giraffeBadge(b,6.42,7.61,.47,.82);
  });
  b.in(146.1,0,1.872,.006,()=>{
    lowerWord(b,2.151,8.38,.367,14.0,3.6,'continente',0xef303b,.15);
    for(let j=0;j<5;j++)curtain(b,-6.61+j*3.655,3.307,.347,3.308,2.386,2,1,steel,glass);
    slidingDoors(b,12.59,2.715,.35,2.684,2.513,steel);
  });
}

// Tight spacing on the angled PV racks and a service lane between blocks.
// A single sloped quad per module keeps the aerial view inexpensive.
function panels(b,u,v,rows,cols){
  const pitch=1.877,width=2.19;
  const h=roof+.18;
  b.box(u+pitch*(rows-1)*.5,h-.102,v-width*cols*.5,pitch*rows,.214,width*cols,0x90959a);
  for(let i=0;i<rows;i++){
    const x=u+pitch*i;
    for(let j=0;j<cols;j+=3){
      const z=v-width*j,x0=x-.865,x1=x+.865,end=z-width*Math.min(cols-j,3)+.066;
      b.face([x0,h+.227,end],[x0,h+.227,z-.032],
        [x1,h+.014,z-.032],[x1,h+.014,end],(j/3+i)%2?0x395270:0x364e6a);
    }
  }
}

function roofDetails(b){
  for(const [u,v,rows,cols] of [
    [-28,-56,6,8],[-15,-68,9,15],[-30,-79,7,10],[-29,-103,15,12],
    [-30,-131,6,14],[-17,-133,10,14],[3,-140,3,11],
    [5,-55,8,7],[20,-55,7,7],[5,-73,13,9],[5,-94,8,9],[22,-94,5,9],
    [5,-116,13,8],[41,-55,9,11],[60,-55,6,11],[41,-81,16,6],
    [41,-97,8,9],[58,-97,7,9],[41,-119,16,7],
    [81,-55,8,11],[98,-55,8,11],[81,-81,16,11],[81,-108,16,11],
    [95,-136,8,16],[111,-136,11,16],[120,-56,12,10],[120,-81,12,11],[120,-108,9,10]
  ])panels(b,u,v,rows,cols);
  for(let u of [.84,36.57,76.32,115.815]){
    for(let v of [-58,-77,-96,-115]){
      b.box(u,roof+.396,v,5.376,.857,2.42,0xcac9bf);
      for(let j=0;j<5;j++){
        const x=u-1.742+j*.84,h=roof+.837;
        b.face([x-.207,h,v-1.055],[x-.207,h,v+1.055],[x+.207,h,v+1.055],[x+.207,h,v-1.055],0xe5e4d8);
      }
    }
  }
  for(let u of [12.4,97.64,133.95])roofServices(b,u,roof,-11.91,Math.PI*.5,2);
  b.box(57.53,roof+.484,-20.56,36.25,1.016,10.946,0xb5b6b2);
  b.cyl(57.53,roof+.576,-9.434,10.94,10.94,1.182,0x92979b,36,0,0,1,false);
  b.cyl(57.53,roof+1.527,-9.434,10.669,10.669,.78,glass,36,S.glass,0,1,false);
  b.cyl(57.53,roof+1.969,-9.434,10.972,10.972,.187,0xd4d3cb,36);
  b.cyl(57.53,roof+2.146,-9.434,10.438,10.49,.192,0x75797c,36);
  for(let k of both)for(let i=0;i<3;i++){
    const x=57.234+k*(23.377+i*10.043);
    b.box(x,roof+.266,-15.463,8.878,.583,3.262,0x4d565b);
    b.box(x,roof+.596,-15.463,8.657,.114,2.99,0x667784,S.glass);
    for(let j=-2;j<=2;j++)b.box(x+j*1.637,roof+.692,-15.463,.086,.099,3.32,zinc);
  }
}

// The two approaches slope differently. Sample local ground at every corner
// so the tiles, lamps and white bay markings follow the actual car park.
function apron(b,w,y){
  const pt=(u,v,h)=>[u,(u>=-23&&u<=147&&v>=0&&v<=124?deckY-.1:w.height(...xy(u,v)))-y+h,v];
  const rect=(x,z,W,D,h,color,tex=0)=>{
    b.face(pt(x,z,h),pt(x,z+D,h),pt(x+W,z+D,h),pt(x+W,z,h),color,tex,
      [0,0,0,D/3,W/3,D/3,W/3,0]);
  };
  function tiled(x,end,start,edge){
    const n=Math.ceil((end-x)/2.86),m=Math.ceil((edge-start)/2.46);
    const W=(end-x)/n,D=(edge-start)/m;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=x+i*W,v=start+j*D,c=(i+j)%2?0xd4c8b7:0xd9cebd;
      rect(u,v,W,D,.093,c,S.slabs);
      rect(u,v,.124,D,.101,0xb7aa9c);
      rect(u,v,W,.123,.102,0xb7aa9c);
      if(j===m-1)rect(u,edge-.224,W,.222,.109,0xe3ddd0);
    }
  }
  tiled(-23,-6.42,.19,10.4);
  tiled(-6.42,8.52,-.08,17.386);
  tiled(8.52,25.75,-.08,11.917);
  tiled(92.23,160.97,1.228,16.559);
  // A low flush margin joining the drive-through and zebra crossings to
  // the marked lanes. Leave the existing through roads and stairs above it.
  for(let i=0;i<49;i++){
    const u=-23+i*3.74;
    for(let j=0;j<6;j++)rect(u,1.418+j*4.32,3.742,4.323,.034,0x595b60,S.asphalt);
  }
  // Match the access coming in from the east road to the loading docks.
  for(let i=0;i<16;i++)for(let j=0;j<9;j++){
    rect(9.296+5.094*i,-178.316+4.486*j,5.096,4.487,.043,0xa29d94,S.stone);
  }
  for(let i=0;i<=8;i++){
    const u=9.091+i*10.183;
    for(let j=0;j<3;j++)rect(u,-153.3+5.04*j,.144,5.066,.062,0xf5c661);
  }
  for(const entry of [0,117.117]){
    for(let j=0;j<6;j++){
      const z=entry?18.283:17.61;
      rect(entry-2.148,z+j*1.03,4.296,.448,.105,0xedeadf);
    }
    const ends=entry?[-9.123,10.81]:[-5.131,6.293];
    for(let k=0;k<6;k++){
      const x=mix(ends[0],ends[1],(k+.5)/6);
      if(Math.abs(x)<2)continue;
      rect(entry+x-1.08,entry?17.34:13.766,2.089,.153,.102,0xf2e5c7);
    }
  }
  for(let i=-1;i<=9;i++){
    const u=(i+.5)*15;
    for(const [a,count] of deckRows){
      for(let j=0;j<=count;j++){
        const v=a+j*deckPitch;
        if(i===0&&v>58&&v<93)continue;
        if(w.paving.typeAt(...xy(u,v))!==8)continue;
        if(i===1&&count===9&&(j===1||j===2))continue;
        rect(u-4.702,v,4.708,.094,.072,0xe3e3d6);
        rect(u+.006,v,4.705,.094,.072,0xe3e3d6);
        if(j<count)rect(u-.052,v,.104,deckPitch,.071,0xe3e3d6);
      }
    }
  }
  // Two pairs of ordinary spaces give way to the campus shuttle. Sample
  // the sloping apron along the kerb so the yellow line stays visible.
  for(let i=0;i<6;i++){
    const u=17.8+i*9.4/6;
    rect(u,33.072,9.4/6,5.35,.073,0x243f50,S.asphalt);
    for(const v of [33.072,38.28])rect(u,v,9.4/6,.14,.088,0xf6c244);
  }
  for(const u of [17.8,27.06])rect(u,33.072,.14,5.35,.091,0xf6c244);
  for(const [u,v] of lamps){
    const base=pt(u,v,0)[1];
    b.in(u,base,v,0,()=>{
      b.cyl(0,.204,0,.224,.34,.621,0xc0bcb2,8);
      b.cyl(0,5.641,0,.079,.133,10.932,0x949591,9);
      for(let k=0;k<4;k++)b.in(0,11.22,0,k*Math.PI/2,()=>{
        b.box(0,0,.483,.607,.373,.712,steel);
        b.box(0,-.183,.513,.53,.056,.569,cream,S.lamp);
      });
      (b.lights??=[]).push(b.xyz(0,10.93,0));
    });
  }
}

function trolleyShelter(b,w,y,u,v){
  b.in(u,w.height(...xy(u,v))-y,v,0,()=>{
    const cap=t=>[1.044*Math.cos(t),2.058+.613*Math.sin(t)];
    for(let i=0;i<10;i++){
      const [x,h]=cap(Math.PI*i/10),[a,j]=cap(Math.PI*(i+1)/10);
      b.face([x,h,-3.18],[a,j,-3.18],[a,j,3.18],[x,h,3.18],i%2?0xa9bbc0:0xc2cbca);
      for(const s of both){
        const z=3.141*s;
        b.face([x,h,z],[a,j,z],[a,j-.068,z],[x,h-.068,z],coffee);
      }
    }
    for(const s of both)b.in(s*.89,0,0,s>0?-Math.PI/2:Math.PI/2,()=>{
      for(let j=-1;j<=1;j++){
        b.panel(j*2.02,1.076,.014,1.983,1.834,0x67939a,S.glass);
        b.panel(j*2.02,1.246,.029,1.98,.088,0xb4c5c6);
      }
      for(const k of [-3,-1,1,3])b.box(k*1.011,.965,0,.065,2.447,.086,steel);
      b.box(0,2.144,.034,6.178,.254,.198,0xae2830);
      b.box(0,.348,.061,6.11,.164,.122,steel);
      lowerWord(b,0,2.154,.154,1.7,.28,'continente',ivory,.1);
    });
    for(const s of both)b.in(0,0,s*2.876,s===1?0:Math.PI,()=>{
      b.box(0,.657,-.291,.651,.463,.74,0x838981);
      for(let i=-1;i<=1;i++)b.panel(0,.663+i*.128,.086,.636,.045,0xd1d2c9);
      for(const side of both){
        b.beam([side*.292,.158,-.216],[side*.342,1.115,.137],.044,.045,zinc);
        b.box(side*.292,.171,-.221,.082,.154,.143,steel);
      }
      b.box(0,1.114,.137,.74,.069,.073,red);
    });
  });
}

function orders(b,w,y){
  for(let i=0;i<3;i++){
    const u=24.316+i*1.646,v=10.433,h=w.height(...xy(u,v))-y;
    menu(b,u,h+1.489,v,i%2);
    b.box(u,h+.194,v,.338,.651,.199,coffee);
    b.box(u,h+2.449,v,1.323,.291,.164,0x58413b);
    words(b,u,h+2.461,v+.101,1.153,.125,['McDRIVE','Menu','Bebidas'][i],ivory,i?1:wordmark,i?1.55:.15);
  }
  b.box(25.958,3.273,10.455,5.419,.097,.85,0xb5b6b5);
  b.box(25.958,3.196,10.747,4.734,.052,.086,cream,S.lamp);
}

// Two service structures and the triangular end of the south loading wing
// come from the supplementary footprints. Keep their existing collisions.
function serviceBuildings(w){
  const found=[];
  for(const [x,z] of [[2142.55,941.35],[2145.35,978],[2005.2,1125.35]]){
    const h=w.buildings.query(x,z,1).find(q=>!q.id&&Math.abs(q.x-x)<.18&&Math.abs(q.z-z)<.18);
    if(h)found.push(h);
  }
  return found;
}
function minho(b,w){
  const y=w.height(X,Z);
  const tenants=w.businesses.filter(q=>q.hub==='minho').map(q=>q.name);
  shell(b,w,y);
  for(const h of serviceBuildings(w))building(b,w,h,h.ground,h.height,0x827268,{
    tex:S.stone,trim:orange,face:(width,i,x,z)=>{
      if(width<3.19)return;
      const base=w.height(x,z)-h.ground;
      b.panel(0,base+1.714,.044,width-.539,1.183,glass,S.glass);
      b.box(0,base+1.138,.102,width-.376,.097,.241,zinc);
      b.panel(0,base+1.774,.064,.097,1.15,coffee);
    }
  });
  b.in(X,y,Z,A,()=>{
    b.in(0,deckY-y,0,0,()=>parkingDeck(b));
    frontSigns(b);
    driveThrough(b);
    roofDetails(b);
    for(const entry of entries)entrance(b,w,y,...entry,tenants);
    apron(b,w,y);
    orders(b,w,y);
    for(const [u,v] of shelters)trolleyShelter(b,w,y,u,v);
  });
}

export function registerMinho(w,site,remove){
  const h=w.byId.get(id);
  if(!h)return;
  remove(id);
  for(const q of serviceBuildings(w))q.special=true;
  site(h.x,h.z,514,minho);
  site(...xy(58,-19),267,gallery,true);
  site(...xy(58,-92),246,hypermarket,true);
  site(...xy(58,57),286,coveredParking,true);
}
