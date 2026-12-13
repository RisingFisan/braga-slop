// Praça de Santos da Cunha. Reference for the portrait, pose, inscription
// and 7.50 m granite pedestal, inaugurated on 10 November 1984.
// https://www.cm-braga.pt/pt/1201/conhecer/historia-e-patrimonio/patrimonio-cultural/patrimonio-estatuario/item/item-1-11954
import earcut from 'earcut';
import {inside} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {tint} from '../../render/geometry.js';
import {sides} from './imaculadaKit.js';

const bronze=0x46534e,oxidised=0x586762,dark=0x343d3a,granite=0xaaa597;
const X=-553.1,Z=849.1;

// Faceted bronze. Tailor the trouser legs and the sleeve around the bent
// elbow with tapering cross-sections, including the creases in the cloth.
function cast(b,p,q,c){
  const [x,y,z,rx,rz]=p,[X,Y,Z,RX,RZ]=q;
  for(let i=0;i<10;i++){
    const ring=(x,y,z,u,v,j)=>[x+Math.cos(j*Math.PI/5)*u,y,z+Math.sin(j*Math.PI/5)*v];
    b.face(ring(x,y,z,rx,rz,i),ring(X,Y,Z,RX,RZ,i),ring(X,Y,Z,RX,RZ,i+1),ring(x,y,z,rx,rz,i+1),
      tint(c,[.98,1.065,.97,1.01,.964][i%5]));
  }
}

function statue(b){
  for(const s of sides){
    const shift=s<0?.075:-.062;
    b.in(s*.437,.008,shift,-s*.287,()=>{
      b.ell(0,.087,.104,.167,.093,.316,dark,9,4);
      b.box(0,.064,.021,.236,.127,.272,bronze);
    });
    const leg=[[s*.427,.111,shift,.166,.182],[s*.414,.424,shift*.874,.177,.167],
      [s*.326,.836,shift*.557,.158,.154],[s*.31,.965,.042+shift*.415,.171,.171],
      [s*.238,1.51,-.038,.224,.239],[s*.213,1.737,-.02,.246,.235]];
    for(let i=1;i<leg.length;i++)cast(b,leg[i-1],leg[i],bronze);
    b.beam([s*.428,.178,shift+.173],[s*.31,.936,.199+shift*.415],.032,.036,oxidised);
    b.beam([s*.308,.949,.196+shift*.415],[s*.251,1.552,.187],.029,.026,oxidised);
  }
  const coat=[[0,1.446,0,.545,.311],[0,1.529,.01,.571,.323],[0,1.981,.015,.479,.302],
    [-.011,2.273,.021,.489,.317],[-.016,2.632,.016,.512,.307],
    [-.018,2.781,.017,.441,.246],[-.028,2.864,.014,.243,.164]];
  for(let i=1;i<coat.length;i++)cast(b,coat[i-1],coat[i],i===2?dark:bronze);
  b.ell(0,1.507,0,.547,.103,.313,dark,10,3);
  b.beam([.012,1.492,.339],[-.043,2.482,.336],.021,.021,dark);
  b.poly([[-.262,2.797],[-.029,2.378],[.194,2.771]],.309,.039,0x697772);
  b.poly([[-.046,2.783],[-.098,2.692],[-.029,2.392],[.041,2.697]],.337,.027,dark);
  for(const s of sides){
    b.poly([[s*.268,2.83],[s*.372,2.651],[s*.246,2.606],[s*.328,2.557],[-.027,2.277]],.328,.041,oxidised);
    b.beam([s*.472,1.563,.161],[s*.313,2.133,.239],.044,.045,oxidised);
    b.beam([s*.419,1.959,.205],[s*.177,1.906,.305],.061,.043,dark);
  }
  for(let j=0;j<3;j++)b.ell(-.071,2.237-j*.164,.355,.031,.034,.018,dark,6,3);
  b.cyl(-.018,2.871,.059,.139,.161,.283,oxidised,8);
  b.ell(-.02,3.151,.081,.226,.312,.238,oxidised,10,6,.086);
  b.ell(-.019,3.265,.042,.237,.241,.247,dark,11,5,.094);
  b.ell(-.021,3.139,.189,.188,.256,.153,oxidised,10,5);
  for(let s of sides){
    b.ell(-.018+s*.212,3.123,.111,.047,.086,.055,bronze,7,4);
    b.beam([-.016+s*.044,3.199,.329],[-.016+s*.146,3.194,.281],.031,.035,dark);
    b.ell(-.017+s*.093,3.156,.309,.047,.022,.021,dark,7,4);
  }
  b.ell(-.018,3.103,.335,.045,.089,.073,bronze,7,4);
  b.ell(-.017,3.005,.317,.082,.021,.02,dark,8,4);
  const arms=[
    [[-.451,2.669,.053,.172,.177],[-.754,2.938,.172,.146,.143],
      [-.829,3.042,.239,.133,.137],[-.927,3.451,.387,.105,.125],[-.948,3.543,.414,.111,.118]],
    [[.454,2.634,.027,.161,.172],[.574,2.23,-.063,.138,.141],[.617,2.112,-.088,.137,.139],
      [.763,1.658,-.143,.106,.108],[.791,1.576,-.161,.105,.112]],
  ];
  for(const a of arms){
    b.ell(...a[0].slice(0,3),.166,.177,.183,bronze,8,4);
    for(let i=1;i<a.length;i++)cast(b,a[i-1],a[i],i===4?dark:bronze);
  }
  b.ell(-1.004,3.607,.441,.113,.148,.083,oxidised,8,4);
  for(let i=0;i<4;i++){
    const x=-1.071+.041*i,y=3.831+.02*Math.sin(i);
    b.beam([x+.031,3.654,.441],[x-.121,y,.476],.046,.044,oxidised);
    b.ell(x-.121,y,.476,.023,.022,.025,oxidised,6,3);
  }
  b.beam([-.938,3.583,.469],[-.903,3.747,.51],.054,.05,oxidised);
  b.ell(.829,1.481,-.154,.121,.143,.122,oxidised,8,4);
  b.beam([.737,1.597,-.152],[1.113,1.272,-.211],.123,.144,bronze);
  for(let i=0;i<4;i++)b.ell(.787+.037*i,1.468-.033*i,-.064,.041,.045,.052,bronze,6,3);
}

function pedestal(b){
  b.box(0,.015,0,2.587,.348,3.842,0x716e67,S.granite);
  for(let j=0;j<10;j++)b.box(0,.369+j*.742,-.641,2.189,.734,2.396,tint(granite,j%2?1:.966),S.granite);
  b.box(0,1.61,1.068,2.296,3.216,1.642,0x958f85,S.granite);
  b.box(.711,1.918,.778,.913,3.801,1.48,0x9e988e,S.granite);
  b.box(0,7.44,-.636,2.101,.113,2.211,dark);
  words(b,0,2.981,1.894,1.87,.132,'COMENDADOR',dark,2,4.52);
  words(b,0,2.671,1.894,1.957,.238,'ANTÓNIO MARIA',dark,2,1.26);
  words(b,0,2.369,1.894,1.969,.242,'SANTOS DA CUNHA',dark,2,.97);
  words(b,0,2.036,1.894,1.862,.117,'10-11-1911 A 26-03-1972',dark,2,1.67);
  b.in(0,7.5,-.636,0,()=>statue(b));
}

// The planted cross, the curls around its arms and the central parterre are
// separate OSM polygons. Respect the openings in each of their rings.
function bed(b,w,a){
  const coords=[],holes=[];
  const point=(x,z,h)=>[x,w.height(x,z)+h,z];
  const long=a.rings[0].length>70,high=long?.193:.169;
  for(const p of a.rings){
    if(coords.length)holes.push(coords.length/2);
    coords.push(...p);
    for(let i=0,k=p.length-2;i<p.length;k=i,i+=2){
      b.face(point(p[i],p[i+1],.006),point(p[k],p[k+1],.006),
        point(p[k],p[k+1],high),point(p[i],p[i+1],high),0x526236);
    }
  }
  const face=earcut(coords,holes),at=i=>point(coords[2*i],coords[2*i+1],high);
  for(let i=0;i<face.length;i+=3)
    b.tri(at(face[i]),at(face[i+1]),at(face[i+2]),long?0xb37f31:0x5c773b);
  for(let i=0;;i++){
    const x=a.minX+.173+i*.443;
    if(x>a.maxX)break;
    for(let j=0;;j++){
      const z=a.minZ+.087+j*.467+(i%2)*.201;
      if(z>a.maxZ)break;
      if(!inside(x,z,a.rings))continue;
      const v=(i*17+j*31)%53;
      const c=long?Math.abs(x-X)<4.71||Math.abs(z-Z)<2.557?0xf1c548:0xda8332:v%4?0xbdb441:0xc9d27b;
      b.ell(x,w.height(x,z)+high+.027,z,.173+.001*v,.073,.197,tint(c,.937+.003*v),5,3,.18);
    }
  }
}

function kerb(b,w){
  const n=104;
  // The mapped roundabout is slightly asymmetric. Derive the grass edge
  // from its paved ring so the lip never overlaps a lane.
  let previous;
  for(let i=0;i<=n;i++){
    const a=2*Math.PI*i/n,cs=Math.cos(a),sn=Math.sin(a);
    const p=(r,h)=>[X+cs*r,w.height(X+cs*r,Z+sn*r)+h,Z+sn*r];
    let lo=15,hi=23;
    for(let j=0;j<8;j++){
      const r=(lo+hi)*.5;
      if(w.paving.typeAt(X+cs*r,Z+sn*r)<0)lo=r;
      else hi=r;
    }
    const A=p(lo-.459,.022),B=p(lo-.374,.169),C=p(lo-.031,.164),D=p(lo-.006,.015);
    if(previous){
      b.face(previous[0],A,B,previous[1],0xb0a37b);
      b.face(previous[1],B,C,previous[2],i%5?0xd4b552:0xc2a541);
      b.face(previous[2],C,D,previous[3],0xb69b4c);
    }
    previous=[A,B,C,D];
  }
}

export function santosIsland(w,sites){
  const plots=w.allAreas.filter(a=>[3,4,8].includes(a.kind)&&
    a.minX>=-574&&a.maxX<=-532&&a.minZ>=832&&a.maxZ<=868);
  const beds=[];
  for(const a of plots){
    // Lawns are kept open so the generic park-tree pass cannot plant a
    // tree inside the statue sightline or in the surveyed flower beds.
    const lawn=a.rings.length>2||a.rings.length===2&&a.maxX-a.minX>22&&a.rings[1].length===8;
    a.kind=lawn?4:8;
    if(!lawn)beds.push(a);
  }
  sites.push({x:X,z:Z,r:241,fn:(b,w)=>{
    b.in(X,w.height(X,Z),Z,.562,()=>pedestal(b));
    for(const a of beds)bed(b,w,a);
    kerb(b,w);
  }});
}
