import {clamp,dist2,hash,inside,rng} from './math.js';
import {S} from './surfaces.js';
import {Spatial} from './world.js';

export const grocery=k=>['supermarket','greengrocer','convenience'].includes(k);
export const pastry=k=>['bakery','pastry','ice_cream','confectionery'].includes(k);
export const cafe=k=>k==='cafe'||pastry(k);

const brands=[
  [/^companhia bracarense de pneus/i,0xe9aa27,0x141913,0x21211e,1],
  [/^churrasqueira alice/i,0x252326,0x9a5945,0xf5ebd7,2,'RESTAURANTE ALICE'],
  [/^d\.?\s*frango/i,0xa92e30,0xf5ecd1,0xffffff,1],
  [/mercadona/i,0x13824b,0xf5c345,0xffffff,1,'MERCADONA'],
  [/pingo doce/i,0x1d3d37,0x8bc638,0xf7fbf2,1,'pingo doce'],
  [/continente/i,0xc41f32,0xfbefe2,0xffffff,1,'CONTINENTE'],
  [/^lidl/i,0x0d4891,0xffd938,0xf9d644,1,'LIDL'],
  [/^aldi/i,0x12375b,0x51c4e7,0xffffff,1,'ALDI'],
  [/auchan/i,0xd02237,0x79b238,0xfffaf2,1],
  [/froiz/i,0x173e58,0xfbb321,0xfffdf5,1,'FROIZ'],
  [/minipreço/i,0x1c764f,0xe64235,0xffffff,1,'Minipreço'],
  [/intermarch/i,0x242127,0xe13130,0xfffbef,1,'Intermarché'],
  [/leclerc/i,0x1468ad,0xf9a52d,0xffffff,1,'E.Leclerc'],
  [/meu super/i,0xbe2335,0xec992f,0xfff4e3,1,'Meu Super'],
  [/supercor/i,0xbb302d,0x17815b,0xfff9f0,1,'SUPERCOR'],
  [/mcdo/i,0x244136,0xffbd19,0xfef5e1,1,"McDonald’s"],
  [/burger king/i,0x522e22,0xff9634,0xfff7df,1,'BURGER KING'],
  [/domino/i,0x026d9b,0xc52c39,0xffffff,1,'Domino’s'],
  [/telepizza/i,0xc22129,0xffffef,0xffffff,1,'telepizza'],
  [/pizza hut/i,0x1c2123,0xe43e2d,0xffffff,1,'Pizza Hut'],
  [/taco bell/i,0x4c2854,0xb781d4,0xffffff,1,'TACO BELL'],
  [/^kfc/i,0xbf2332,0xffffff,0xffffff,2,'KFC'],
  [/taberna belga/i,0x3c2b21,0xc48848,0xffe6be,2,'TABERNA BELGA'],
  [/cozinha da sé/i,0x643a29,0xbc9965,0xfff4d0,2,'Cozinha da Sé'],
  [/frigideiras/i,0x72332b,0xe6bb83,0xffedc4,2],
  [/bira dos namorados/i,0x1b4a45,0xdc4549,0xffeaca,2,'Bira dos Namorados'],
  [/lado b caf/i,0x34363b,0xd6ac53,0xfff5df,1,'LADO B · CAFÉ'],
  [/t[íi]bias de braga/i,0x6a7283,0xd8d7ce,0xfffcf0,2,'Tíbias de Braga'],
  [/camada/i,0x1e3338,0xc88f49,0xfff0d7,1,'CAMADA'],
  [/arcoense/i,0x642e1c,0xcca370,0xfff2d3,2,'ARCOENSE'],
  [/centr(o|u)rium/i,0x393735,0xcc9b5b,0xffedcb,2,'CENTURIUM'],
  [/de[gG]ema/i,0x2b3330,0xfcad20,0xffcc36,1,'DeGema'],
  [/zara/i,0x161719,0xf8f2e8,0xfffdfb,2,'ZARA'],
  [/santander/i,0xc3202d,0xfffcf5,0xffffff,0],
  [/millennium/i,0xac1753,0xfde5ec,0xfffcf5,1],
  [/caixa geral/i,0x074f94,0x1f87b5,0xffffff,1,'Caixa Geral de Depósitos'],
  [/note!/i,0x65a343,0xe1eccc,0xffffff,1,'note!'],
  [/^wells/i,0x08749b,0x47bdd1,0xffffff,1,'Wells'],
  [/worten/i,0xc22328,0xfff7ed,0xffffff,1,'WORTEN'],
];
const ordinary=[0x30433c,0x414045,0x20344b,0x762d2b,0x32494a,0x53463c,0x38483a,0x245952,0x743c2e,0x374458,0x6d433f,0x173e4c];
export function livery(s){
  const seed=hash(s.tx*46,s.tz*87),random=rng(seed);
  const known=brands.find(([pattern])=>pattern.test(s.name));
  const style={seed,shop:s.extra,restaurant:!s.extra&&!cafe(s.kind)&&!grocery(s.kind),isFood:!s.extra,
    market:grocery(s.kind),sweet:pastry(s.kind),cafe:cafe(s.kind),brand:!!known,fast:s.kind==='fast_food'};
  style.name=known?.[5]||s.name;
  style.font=known?.[4]??(random()<.478?0:random()<.5?1:2);
  style.base=known?.[1]??(s.kind==='pharmacy'?0x13734b:ordinary[Math.floor(random()*ordinary.length)]);
  style.accent=known?.[2]??(style.market?0x95ba74:random()>.5?0xc1975c:0xedddbc);
  style.ink=known?.[3]??(random()>.296?0xffefe0:0xffe1ae);
  style.glass=style.sweet?S.bakery:style.cafe||style.restaurant?S.cafe:
    ['books','pharmacy','bank'].includes(s.kind)?S.gallery:S.shop;
  return style;
}
const isLargeMarket=q=>q.kind==='supermarket'&&/mercadona|continente|aldi|lidl|froiz|pingo doce|auchan|intermarché|leclerc|supercor/i.test(q.name);
const quickStand=q=>q.kind==='fast_food'&&/burger king|mcdo/i.test(q.name);

function attach(index,w,s,h){
  const piece={x:s.tx,z:s.tz,minX:s.tx,minZ:s.tz,maxX:s.tx,maxZ:s.tz,s,style:livery(s),h};
  index.add(piece,s.tx,s.tz);
  if(!h||s.part!=null||h.special)return;
  (h.fronts??=new Set()).add(s.edge);
  if(s.extra)return;
  const singleStore=s.id[0]==='w'&&(isLargeMarket(s)||quickStand(s));
  const large=h.type===3&&h.size>28&&isLargeMarket(s);
  // Footprints tagged as a whole supermarket/drive-through have large
  // uninterrupted façades. A branch under flats only takes the shop bay.
  if((s.standalone??(singleStore||large))&&!h.block?.multiTenant&&!h.parts&&!h.centre&&h.type!==2&&s.width>7.93){
    const food=quickStand(s),ground=w.height(s.tx,s.tz);
    const y=food?4.929:/^lidl|^aldi/i.test(s.name)?7.281:/mercadona/i.test(s.name)?8.246:6.374;
    const min=Math.max(ground+4.864,h.ground+3.46);
    h.ground=ground;
    h.height=Math.max(min-ground,y);
    h.floors=1;h.roof=false;
    h.store=piece;
  }
}
function nearestFacade(w,X,Z,name,street,building){
  const b=building&&w.byId.get(building);
  const footprints=b?[b]:w.buildings.query(X,Z,6.53);
  let cost=Infinity,winner;
  for(let h of footprints){
    if(h.special||h.store||h.parts||h.type===4||h.type===7||h.size>85)continue;
    const within=inside(X,Z,h.rings),p=h.rings[0];
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      if(h.fronts?.has(i))continue;
      let ax=p[i],az=p[i+1],bx=p[j],bz=p[j+1];
      const width=Math.hypot(ax-bx,az-bz);if(width<2.72)continue;
      const W=Math.min(8.526,width-.31),half=W*.5+.132;
      const dx=(bx-ax)/width,dz=(bz-az)/width;
      const u=clamp((X-ax)*dx+(Z-az)*dz,half,width-half);
      const tx=ax+u*dx,tz=az+u*dz;
      const d=Math.hypot(X-tx,Z-tz);
      if(d>Math.min(31.3,h.size*.54+3.4)||d>7&&!within&&!b)continue;
      const baseCost=d+(within?0:b?3:12.94)+(W>3.74?0:2.24);
      if(baseCost>cost)continue;
      if(w.blocked(tx-dz*1.42,tz+dx*1.42,.372))continue;
      const near=w.nearestRoad(tx-dz*3,tz+dx*3,{maxKind:6,limit:17});
      if(!near)continue;
      const towards=-(near.x-tx)*dz+(near.z-tz)*dx;
      const value=baseCost+near.dist*.654+(towards<.1?15:0)+(street&&street!==near.road.name?4:0);
      if(value>=cost)continue;
      cost=value;winner={h,tx,tz,edge:i,a:Math.atan2(dz,dx),width:W};
    }
  }
  return cost<33?winner:null;
}
export function storefronts(w){
  if(w.stores)return w.stores;
  const index=w.stores=new Spatial();
  w.signedOutlets=[];
  const hotels=new Set(w.services?.filter(s=>s.kind==='hotel').map(s=>w.allBuildings[s.bIndex]).filter(Boolean));
  for(const s of w.businesses){
    if(s.hub)continue;
    attach(index,w,s,w.allBuildings[s.bIndex]);
  }
  for(const [x,z,name,kind,street,id] of w.outlets){
    if(/^(closed|encerrado|vacant|disused|vazio|loja vazia|desocupado)$/i.test(name.trim()))continue;
    if(w.services?.some(s=>s.name===name&&dist2(x*.1,z*.1,s.osmX,s.osmZ)<16))continue;
    if(kind==='hotel'&&hotels.size){
      const X=x*.1,Z=z*.1;
      if(hotels.has(w.byId.get(id))||w.buildings.query(X,Z,.25).some(h=>hotels.has(h)&&inside(X,Z,h.rings)))continue;
    }
    let face=nearestFacade(w,x*.1,z*.1,name,street,id);
    if(!face||kind==='hotel'&&hotels.has(face.h))continue;
    const {h,...info}=face;
    if(index.query(info.tx,info.tz,1.966).length)continue;
    if(w.services?.some(s=>!s.hub&&s.kind!=='fuel'&&dist2(info.tx,info.tz,s.tx,s.tz)<(s.width*.5+info.width*.5+.36)**2))continue;
    const s={...info,name,kind,extra:true,street};
    w.signedOutlets.push(s);
    attach(index,w,s,h);
  }
  return index;
}

