// The menu and the pedestrian model use the same validated choices. A saved
// profile stores list positions or a custom #rrggbb clothing dye. Invalid
// or absent fields reset independently.
const fabrics=[
  0xf9ac23,0xda383b,0x3374b6,0x175752,0x829e70,0xf5ebd7,0x292c37,0x986bc6,0xf88f9f,0x6bbbc7,
  0x2f6b3a,0xb49bd9,0x7d5233,0x93d3ad,0x8dbde6,0x7c2231,0xd6a11c,0xef7f6a
];
// The sleeve length decides how much arm each top leaves bare. The walking
// model, the cockpit sleeve and the helicopter pilot all read this table.
export const tops=[
  ['Hoodie','long'],['Varsity jacket','long'],['Football shirt','short'],['T-shirt','short'],
  ['Puffer jacket','long'],['Sweater','long'],['Polo shirt','short'],['Denim jacket','long'],
  ['Tank top','none'],['Windbreaker','long'],['Shirt','long'],['Long coat','long'],['Striped top','long'],
  ['Blazer','long'],['Camisole','none'],['Halter top','none']
];
const packs=[0x253741,null,0x52603c,0x7d3437,0xcdbb94,0x1d1f23,0x2f8c8a,0xd7a53a,0xd98fa0];
export const choices={
  shape:['Body shape',['Masculine','Feminine','Androgynous']],
  age:['Age',['Young adult','Middle-aged','Older adult']],
  face:['Face shape',['Oval','High cheekbones','Wide cheekbones','Round','Square jaw']],
  jaw:['Jaw',['Natural','Broader','Narrow']],
  nose:['Nose',['Natural','Broader','Narrow']],
  mouth:['Mouth',['Natural','Broader','Narrow']],
  iris:['Eye colour',['Brown','Green','Blue','Grey']],
  expression:['Expression',['Relaxed','Smiling','Serious']],
  dress:['Dress',['Separates','Shift dress','Sundress','Halter dress','Midi dress','Tiered dress']],
  dressColour:['Dress colour',fabrics],
  fabric:['Fabric',['Original','Pinstripe','Gingham','Polka dots','Floral']],
  frame:['Build',['Regular','Slim','Broad']],
  skin:['Skin tone',[0xc4825a,0xf2caaa,0xe9a876,0xad6d49,0x875338,0x60392b,0x412822]],
  cut:['Hairstyle',['Tousled','Bun','Short','Cap','Long','Curls','Shaved','Ponytail','Braids','Afro','Mohawk','Pigtails','Bob','Side part']],
  hair:['Hair colour',[0x342322,0x19191b,0x6d412b,0xa34b2c,0xd4a466,0xf3db9a,0xa7a6a6,0xf5e2dc,0xc64778,0x4d6096,0xf2f0eb,0x2f4f7a,0x6fd0b5,0x5a2d82,0xc2762f]],
  eyes:['Eyewear',['Sunglasses','None','Round frames','Sport shades','Reading glasses']],
  beard:['Facial hair',['None','Stubble','Full beard','Moustache','Goatee','Sideburns']],
  headwear:['Headwear',['None','Beanie','Bucket hat','Headphones']],
  jacket:['Top',tops.map(([name])=>name)],
  shirt:['Top colour',fabrics],
  bag:['Bag colour',['Navy','None','Olive','Burgundy','Cream','Black','Teal','Mustard','Rose']],
  bagStyle:['Bag style',['Backpack','Sling bag','Messenger bag']],
  pants:['Trouser colour',[0x283649,0x52565f,0xb7a177,0x36554f,0x793537,0x355d84,0x1f2227,0xe7d8c0,0x4a6fa5,0x8c8f98,0x2d7a4a,0xd9743a,0xf1efe9,0x3a2a3e]],
  legwear:['Legwear',['Trousers','Jeans','Shorts','Joggers','Cargo trousers','Skirt','Leggings','Maxi skirt','Tiered skirt']],
  shoe:['Shoe colour',[0xf7edd9,0x282932,0x923f31,0x6a4830,0x355292,0xf98b35,0x5f8c56,0xcc6c96,0x1f6f8c,0xf2d33a,0x8b5fc9,0x7bd0e6,0x9a9ea6]],
  footwear:['Footwear',['Trainers','Boots','Sandals','Dress shoes','High-tops','Slides','Ballet flats']],
  socks:['Socks',['None','Low socks','Knee-high','Thigh-high','Sheer tights','Fishnets','Opaque tights']],
  sockColour:['Sock colour',[0xfaf6ee,0x202027,0x525662,0x293856,0xb7af9f,0x743045,0x366653,0x6485ad,0xd97580,0xb9a2d9,0xedb449,0x94442f]],
  hatColour:['Headwear colour',fabrics],
  frameColour:['Frame colour',[0x26232a,0x4a3730,0x818994,0xd0a76c,0x743045,0x233d57]]
};
export const wardrobe=[
  ['Body',['frame','shape','skin','age']],
  ['Hair',['cut','hair']],
  ['Face',['beard','eyes','frameColour','headwear','hatColour','iris','expression']],
  ['Top',['jacket','shirt']],
  ['Legwear',['legwear','pants']],
  ['Footwear',['footwear','shoe']],
  ['Socks',['socks','sockColour']],
  ['Dresses',['dress','dressColour','fabric']],
  ['Features',['face','jaw','nose','mouth']],
  ['Bags',['bag','bagStyle']]
];
// Citizens lean towards everyday choices. Each list matches the order of the
// choice with the same name; anything left out is picked uniformly.
const common={
  frame:[6,3,2],shape:[5,5,1],age:[6,4,2],face:[5,2,2,3,3],
  jaw:[6,2,2],nose:[6,2,2],mouth:[6,2,2],iris:[9,2,2,1],expression:[7,2,2],
  dress:[17,1,1,1,1,1],fabric:[8,1,1,1,1],
  hair:[12,10,7,2.4,2.6,1.4,3,.6,.26,.24,1,.28,.18,.22,1],
  shirt:[1.2,2,4,4,3,6,7,1,1,2,4,1,3,1,3,3,1,1],
  pants:[8,5,4,3,1,6,7,2,3,3,1,.3,1,1],
  shoe:[8,8,2,3,2,.4,2,.5,1,.3,.2,.3,4],
  cut:[4,3,4,2,4,3,2,4,2,2,.7,2,3,3],
  eyes:[.6,7,.7,.3,.8],
  beard:[6,2,1.2,1,1,.6],
  headwear:[7,1,1,.6],
  hatColour:[.3,1,3,2,2,2,6,2],
  frameColour:[9,4,2,1,.5,1],
  jacket:[3,1,1,5,2,3,2,2,2,2,2,1,2],
  bag:[1,6,1,1,1,.6,.6,.4,.5],
  bagStyle:[6,2,2],
  legwear:[6,5,3,4,2,3,3],
  footwear:[8,3,2,2,3,1],
  socks:[7,6,2,1,2,1,2],
  sockColour:[6,6,3,2,2]
};
export const startingLook={eyes:1,skin:2,hair:2,bag:1,jacket:7,shirt:3,legwear:1,pants:0};
// Only shorten the visible palette. Existing outfits and citizen generation
// still have access to every original dye.
const colours=[6,5,4,7,2,3,1,0];
export const swatches={
  shirt:colours,dressColour:colours,hatColour:colours,frameColour:[0,1,2,3,4,5],pants:[6,7,2,0,5,1,3,4],
  shoe:[1,0,2,3,4,5],sockColour:[1,0,2,4,3,5],bag:[1,5,4,0,2,3]
};
export function dyeColour(key,value){
  if(typeof value==='string')return parseInt(value.slice(1),16);
  return key==='bag'?packs[value]:choices[key][1][value];
}
export function appearance(p){
  const a={};
  for(let [key,[,list]] of Object.entries(choices)){
    const index=p?.[key];
    if(swatches[key]&&typeof index==='string'&&/^#[a-f\d]{6}$/i.test(index))a[key]=index.toLowerCase();
    else a[key]=Number.isInteger(index)&&index>=0&&index<list.length?index:0;
  }
  if(p?.hatColour===undefined)a.hatColour=a.dress?a.dressColour:a.shirt;
  return a;
}
// A full random citizen. `overrides` fixes chosen positions, so a gym can ask
// for sporty clothes without spelling out every other feature.
export function randomAppearance(r,overrides){
  const a={};
  for(const [key,[,list]] of Object.entries(choices)){
    const weight=common[key];
    if(weight){
      let total=0;
      for(let i=0;i<list.length;i++)total+=weight[i]??1;
      let pick=r()*total;
      let index=list.length-1;
      for(let i=0;i<list.length;i++){
        pick-=weight[i]??1;
        if(pick<0){index=i;break}
      }
      a[key]=index;
    }else a[key]=Math.floor(r()*list.length);
  }
  if(a.shape===1){
    a.beard=0;
    if(r()<.6)a.cut=[1,4,5,7,8,9,11,12,13][Math.floor(r()*9)];
  }else if(a.shape===0){
    a.dress=0;
    if([5,7,8].includes(a.legwear))a.legwear=1;
    if([14,15].includes(a.jacket))a.jacket=3;
    if(a.footwear===6)a.footwear=0;
    if(r()<.6)a.cut=[0,2,3,5,6,9,13][Math.floor(r()*7)];
  }
  if(a.age===2&&r()<.65)a.hair=r()<.5?6:10;
  if(a.dress){a.footwear=r()<.5?6:0;a.socks=0}
  if(overrides?.jacket!=null||overrides?.legwear!=null)a.dress=0;
  if(a.cut===3)a.headwear=0;
  return Object.assign(a,overrides);
}
export function outfit(values){
  const a=appearance(values);
  for(const [key,[,colors]] of Object.entries(choices)){
    if(typeof colors[0]==='number')a[key]=dyeColour(key,a[key]);
  }
  a.pack=dyeColour('bag',a.bag);
  if(a.dress)a.shirt=a.dressColour;
  a.sleeve=a.dress?'none':tops[a.jacket][1];
  return a;
}
