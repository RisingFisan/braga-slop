// The roof lights locate the two galleries and the circular lantern. The
// individual shop divisions are reconstructed from visitor views and names,
// rather than treating the grid of business pins as a measured floor plan.
export const court=[57.53,-9.434];
// Uninterrupted passages between the front and checkout galleries.
export const passages=[0,30.5,57.5,84.5,117.46];
export const marketAisles=[18,57.5,90];
export const units=[],fixtures=[],tables=[],counters=[],checkouts=[],kiosks=[],diners=[];
const pi=Math.PI;
const fixture=(kind,u,v,w,d,h,a=0,style)=>fixtures.push({kind,u,v,w,d,h,a,style});

// Each shop faces local +v. Keep the centre of its frontage and the aisle
// behind it clear, including the deep anchor stores at the ends of the mall.
function unit(name,kind,color,u,v,w,d,a,ink=0xfffaf3){
  const shop={name,kind,color,u,v,w,d,a,ink};
  units.push(shop);
  const add=(type,x,z,width,depth,h)=>fixture(type,u+x*Math.cos(a)-z*Math.sin(a),
    v+z*Math.cos(a)+x*Math.sin(a),width,depth,h,a,shop);
  add('wall',0,-d,w,.14,5.6);
  for(const k of [-1,1]){
    add('wall',k*(w/2-.06),-d/2,.12,d,5.6);
    add('window',k*w*.394,0,w*.21,.09,3.22);
    add('display',k*(w/2-.52),-d*.54,.76,d*.75,2.18);
    if(w>12){
      for(let x=3;x<w*.5-1.6;x+=3.5)for(let y=4;y<d-2;y+=5)
        add('island',k*x,-y,1.14,3,1.22);
    }else add('island',k*(w*.5-1.76),-3.1,1.05,2.46,1.1);
  }
  add('till',0,2.2-d,Math.min(w*.36,3.8),.83,1.01);
}
function row(l,r,v,d,side,shops){
  const width=(r-l)/shops.length;
  for(const [i,[name,kind,color,ink]] of shops.entries())
    unit(name,kind,color,l+(i+.5)*width,v,width,d,side>0?0:pi,ink);
}
// The front units back onto the long sides of the two escalator wells.
row(5,38,-12.1,6.2,-1,[
  ['Mercado das Viagens','travel',0x183955],['Mister Minit','service',0xc62927],['Suits Inc','fashion',0x242631],['note!','books',0xe64a2c]
]);
row(77,112.5,-12.1,6.2,-1,[
  ['SEPHORA','beauty',0x141619],['Opticalia','optics',0xdd263c],['Algodão & Companhia','home',0x8c6750],['ZU','pets',0x99b339]
]);
row(5,28,-20.3,10.5,1,[['Vodafone','phones',0xd61f30],['O BOTICÁRIO','beauty',0x275953],['Wells','beauty',0x138c88]]);
row(33,52,-20.3,10.5,1,[['Jean Louis David','salon',0x211c1e],['A Beleza do Cabelo','beauty',0x4d87a6]]);
row(63,82,-20.3,10.5,1,[['Cavalinho','fashion',0x544235],['Optivisão','optics',0x174672],['PARFOIS','fashion',0x292a2c]]);
row(87,112.5,-20.3,10.5,1,[['Bijou Brigitte','jewellery',0x2d2335],['MEO','phones',0x171f26],['Nutribio','beauty',0x728831]]);
row(5,28,-41.3,10.5,-1,[['5àsec','service',0xe37926],['Equivalenza','beauty',0x4c4845],['Pisamonas','shoes',0x257780]]);
row(33,52,-41.3,10.5,-1,[['NOS','phones',0xf3f2ea,0x211e21],['VECCHIO','jewellery',0xe8e3d8,0x373534]]);
row(63,82,-41.3,10.5,-1,[['Mayoral','fashion',0x446b88],['Maria Prata','jewellery',0x5c4c57]]);
row(87,112.5,-41.3,10.5,-1,[['ALE-HOP','gifts',0x201f21],['Pluricosmética','beauty',0xb22752]]);
// Sport Zone fills the Robert Smith end. Worten faces the southern
// cross-aisle beside Continente rather than the northern entrance.
unit('SPORT ZONE','sport',0x2d2927,-8,-21.9,41.8,25,-pi/2,0xff9f23);
unit('TOYS R US','toys',0x2356a1,132.8,-19.2,18.6,25.2,pi/2);
unit('VILANOVA','fashion',0x342926,132.8,-35.6,14,25.2,pi/2);
unit('worten','electrical',0xd7212c,119,-60,40,32,0);

// The McDrive backs onto the north half of the rotunda. Visitor views
// show the golden arches between Companhia and the kebab side of the court.
const spacing=.414,radius=15.5;
for(const [i,[id,name,color,ink,kind,cuisine]] of [
  ['n10248439830','Mundo do Café',0x593327,0xffe6bf],
  ['minho-poke','Poke Club',0x74358a,0xc0ec95,'restaurant','poke salad'],
  ['n10248439823','Companhia',0x7d9835,0xfffcf1],
  ['n2052844514',"McDonald’s",0x20382e,0xffce33],
  ['minho-kebab','I Love Kebab',0x543d36,0xfffcf1,'fast_food','kebab'],
  ['minho-pastel','Rei do Pastel',0xb73328,0xffda49,'fast_food','brazilian'],
  ['minho-ritinha','A Ritinha',0x82423b,0xfff0ce,'pastry','pastelaria'],
  ['n10248439836','Pizza Hut',0x992534,0xfff6e5]
].entries()){
  const t=(i-3)*spacing;
  const [u,v,a]=name==='Pizza Hut'?[132.8,-5.7,pi/2]:
    [court[0]+radius*Math.sin(t),court[1]+radius*Math.cos(t),pi-t];
  const w=2*radius*Math.tan(spacing/2);
  const q={id,name,color,ink,u,v,a,w,kind,cuisine};
  counters.push(q);
  if(id==='n2052844514'){
    q.kiosks=kiosks;
    for(const x of [-2.26,-1.35,1.35,2.26]){
      const z=3.76,U=u+x*Math.cos(a)-z*Math.sin(a),V=v+x*Math.sin(a)+z*Math.cos(a);
      kiosks.push({u:U,v:V,a});
      fixture('kiosk',U,V,.68,.39,1.99,a);
    }
  }
  fixture('counter',u,v,w,1.04,1.1,a);
  fixture('kitchen',u+3.55*Math.sin(a),v-3.55*Math.cos(a),w+1.35,.4,5.4,a);
}
// Supplemental listings share the address of the OSM tenants. Give them
// local IDs and use the reconstructed counter, not a borrowed business pin.
export function withMinhoTenants(businesses){
  const entry=businesses.find(s=>s.hub==='minho');
  if(!entry)return businesses;
  const {street,hub,tx,tz,x,z,a,building,width}=entry;
  const extra=counters.filter(q=>q.kind&&!businesses.some(s=>s.id===q.id)).map(({id,name,kind,cuisine,u,v})=>({
    id,name,kind,cuisine,street,hub,tx,tz,x,z,a,building,width,
    osmX:tx+u*Math.cos(a)-v*Math.sin(a),osmZ:tz+u*Math.sin(a)+v*Math.cos(a)
  }));
  return businesses.concat(extra);
}
for(const x of [-9,-6,-3,3,6,9])for(const z of [-3.1,.2,3.5,6.8]){
  if(x*x+z*z>112)continue;
  const u=court[0]+x,v=court[1]+z,i=tables.length;
  const guest=i%3===0?1:i%4===1?-1:0;
  if(guest)diners.push({u,v:v+guest*.687,a:guest>0?0:pi});
  tables.push([u,v,guest]);
}
for(const k of [-1,1])fixture('screen',court[0]+k*12.69,-13.6,1.38,.83,5.35);
for(const u of [4,28,42.5,69.33,87,113])fixture('column',u,-19.55,.82,.82,6.8);
for(const u of [4,28,42.5,72,87,113]){
  for(const v of [-42.1,-50])fixture('column',u,v,.82,.82,6.8);
}
for(const u of [16,39,76,101])fixture('palm',u,-46,1.18,1.18,3.8);
for(const u of [9,21,35])fixture('palm',u,-15.7,1.18,1.18,3.8);
for(const u of [79,93,106]){
  fixture('tree',u-1.6,-15.8,1.2,1.2,1.77);
  fixture('lounge',u,-15.8,1.83,1.4,.84);
  fixture('readingLamp',u+1.32,-15.8,.46,.46,1.58);
}
for(const u of [15.2,101.7])fixture('directory',u,-14.5,1.3,.44,2.27,pi/2);

// Services at the ends of the checkout gallery.
export const wc=[-25.3,-47.27];
fixture('wall',wc[0],wc[1],15.8,.14,4.5);
fixture('wall',-33.2,wc[1],.17,8.85,4.5);
for(const k of [-1,1]){
  fixture('wall',-17.45,wc[1]+k*.63,.16,1.26,4.5);
  fixture('wall',-17.45,wc[1]+k*3.59,.16,1.59,4.5);
  fixture('basins',-23.7,wc[1]+k*3.91,5.64,.72,.92,k>0?pi:0);
  fixture('stalls',-31.83,wc[1]+k*2.23,2.54,4.24,2.21);
}
for(const u of [-12,-10,-8])fixture('atm',u,-50.97,1.31,.913,2.25);

// Checkouts face the long second gallery. The wider breaks are the two
// trolley gates and the middle cross-aisle. Keep a loop behind the endcaps.
for(let i=0;i<24;i++){
  if(i===6||i===13||i===20)continue;
  const u=5.5+4*i;
  checkouts.push(u);
  fixture('checkout',u,-53.9,1.56,4.52,1.06);
}
counters.push({id:'n512545152',name:'Continente',u:53.5,v:-51.64,a:0,checkouts});
for(const u of [-5,27.8,87.2])fixture('trolleys',u,-53.9,1.46,4.04,1.02);
for(const [l,r] of [[-33,-7],[139,147]])fixture('wall',(l+r)/2,-51.8,r-l,.27,7);
for(let u=-27;u<143;u+=4.5){
  for(const [z,d] of [[-67,14],[-86,14],[-105,14],[-121,9]]){
    if(marketAisles.some(x=>Math.abs(u-x)<3)||u>=99&&z>=-86)continue;
    if(z===-67&&u<14){
      for(const v of [-62,-67,-72])fixture('produce',u,v,2.6,3,.97);
    }else fixture(z===-121?'cold':'gondola',u,z,1.62,d,z===-67?1.54:2.08);
  }
}
for(const [i,name] of ['Padaria','Charcutaria','Peixaria','Talho','Laticínios'].entries())
  fixture('fresh',-12+34*i,-131,31,2,1.23,0,{name});
for(let u=-16;u<140;u+=38)for(const v of [-77,-96,-115])if(u<99||v!==-77)fixture('column',u,v,.69,.69,7);
// The stepped rear wings around the delivery yard are stock rooms.
for(const [u,w] of [[-12.5,43.2],[50,82],[116.6,51.3]])fixture('wall',u,-135.4,w,.3,8.5);
fixture('wall',153.5,-48.9,12.2,12.6,8.5);

export function retailBounds(solid){
  for(const {u,v,w,d,h,a} of fixtures)solid(u,v,w,d,h,a);
  for(const [u,v] of tables)solid(u,v,1.74,1.83,.91);
}
