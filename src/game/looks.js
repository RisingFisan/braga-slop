// The menu and the pedestrian model use the same validated choices. A saved
// profile stores list positions, so new entries are appended: the positions
// of everything already released keep their meaning.
const fabrics=[
  0xf9ac23,0xda383b,0x3374b6,0x175752,0x829e70,0xf5ebd7,0x292c37,0x986bc6,0xf88f9f,0x6bbbc7,
  0x2f6b3a,0xb49bd9,0x7d5233,0x93d3ad,0x8dbde6,0x7c2231,0xd6a11c,0xef7f6a
];
// The sleeve length decides how much arm each top leaves bare. The walking
// model, the cockpit sleeve and the helicopter pilot all read this table.
export const tops=[
  ['Hoodie','long'],['Varsity jacket','long'],['Football shirt','short'],['T-shirt','short'],
  ['Puffer jacket','long'],['Sweater','long'],['Polo shirt','short'],['Denim jacket','long'],
  ['Tank top','none'],['Windbreaker','long'],['Shirt','long'],['Long coat','long'],['Striped top','long']
];
const packs=[0x253741,0,0x52603c,0x7d3437,0xcdbb94,0x1d1f23,0x2f8c8a,0xd7a53a,0xd98fa0];
export const choices={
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
  legwear:['Legwear',['Trousers','Jeans','Shorts','Joggers','Cargo trousers','Skirt','Leggings']],
  shoe:['Shoe colour',[0xf7edd9,0x282932,0x923f31,0x6a4830,0x355292,0xf98b35,0x5f8c56,0xcc6c96,0x1f6f8c,0xf2d33a,0x8b5fc9,0x7bd0e6,0x9a9ea6]],
  footwear:['Footwear',['Trainers','Boots','Sandals','Dress shoes','High-tops','Slides']],
  socks:['Socks',['None','Low socks','Knee-high','Thigh-high','Tights']],
  sockColour:['Sock colour',[0xfaf6ee,0x202027,0x525662,0x293856,0xb7af9f,0x743045,0x366653,0x6485ad,0xd97580,0xb9a2d9,0xedb449,0x94442f]]
};
export const wardrobe=[
  ['Face',['frame','skin','cut','hair','eyes','beard','headwear']],
  ['Clothing',['jacket','shirt','bag','bagStyle','pants','legwear','socks','sockColour','shoe','footwear']]
];
// Citizens lean towards everyday choices. Each list matches the order of the
// choice with the same name; anything left out is picked uniformly.
const common={
  frame:[6,3,2],
  cut:[4,3,4,2,4,3,2,4,2,2,.7,2,3,3],
  eyes:[.6,7,.7,.3,.8],
  beard:[6,2,1.2,1,1,.6],
  headwear:[7,1,1,.6],
  jacket:[3,1,1,5,2,3,2,2,2,2,2,1,2],
  bag:[1,6,1,1,1,.6,.6,.4,.5],
  bagStyle:[6,2,2],
  legwear:[6,5,3,4,2,3,3],
  footwear:[8,3,2,2,3,1],
  socks:[7,6,2,1,2],
  sockColour:[6,6,3,2,2]
};
export function appearance(p){
  const a={};
  for(let [key,[,list]] of Object.entries(choices)){
    const index=p?.[key];
    a[key]=Number.isInteger(index)&&index>=0&&index<list.length?index:0;
  }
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
  return Object.assign(a,overrides);
}
export function outfit(values){
  const a=appearance(values);
  for(const [key,[,colors]] of Object.entries(choices)){
    if(typeof colors[0]==='number')a[key]=colors[a[key]];
  }
  a.pack=packs[a.bag];
  a.sleeve=tops[a.jacket][1];
  return a;
}
