// The menu and the pedestrian model use the same validated choices.
const fabrics=[
  0xf9ac23,0xda383b,0x3374b6,0x175752,0x829e70,0xf5ebd7,0x292c37,0x986bc6,0xf88f9f,0x6bbbc7
];
export const choices={
  frame:['Build',['Regular','Slim','Broad']],
  skin:['Skin tone',[0xc4825a,0xf2caaa,0xe9a876,0xad6d49,0x875338,0x60392b,0x412822]],
  cut:['Hairstyle',['Tousled','Bun','Short','Cap','Long','Curls','Shaved']],
  hair:['Hair colour',[0x342322,0x19191b,0x6d412b,0xa34b2c,0xd4a466,0xf3db9a,0xa7a6a6,0xf5e2dc,0xc64778,0x4d6096]],
  eyes:['Eyewear',['Sunglasses','None','Round frames','Sport shades']],
  beard:['Facial hair',['None','Stubble','Full beard','Moustache']],
  jacket:['Top',['Hoodie','Varsity jacket','Football shirt','T-shirt']],
  shirt:['Top colour',fabrics],
  bag:['Backpack',['Navy','None','Olive','Burgundy','Cream']],
  pants:['Trousers',[0x283649,0x52565f,0xb7a177,0x36554f,0x793537,0x355d84,0x1f2227,0xe7d8c0]],
  shoe:['Trainers',[0xf7edd9,0x282932,0x923f31,0x6a4830,0x355292,0xf98b35,0x5f8c56,0xcc6c96]]
};
export const wardrobe=[
  ['Face',['frame','skin','cut','hair','eyes','beard']],
  ['Clothing',['jacket','shirt','bag','pants','shoe']]
];
export function appearance(p){
  const a={};
  for(let [key,[,list]] of Object.entries(choices)){
    const index=p?.[key];
    a[key]=Number.isInteger(index)&&index>=0&&index<list.length?index:0;
  }
  return a;
}
export function outfit(values){
  const a=appearance(values);
  for(const [key,[,colors]] of Object.entries(choices)){
    if(typeof colors[0]==='number')a[key]=colors[a[key]];
  }
  a.pack=[0x253741,0,0x52603c,0x7d3437,0xcdbb94][a.bag];
  return a;
}
