// EN 14 through central Celeirós: from the central roundabout at
// (-2185, 4224) south past S Lourenço III/IV/V to the Trezeste roundabout
// and its southern exit. Shared geometry only; rendering lives in
// src/streets/celeiros/en14Central.js.
export const trees=[];
export const parking=[];
export const tables=[];

export const en14Central={
  ids:[6831,3052,9939,9977,9940,9938,12504,9936,18211,9941,5343,9942,9943,
    3053,5981,8410,8411,6227,15759,8407,8406,8404,3055,8409,8408,18279,9944,
    18280,3051,9945,6718],
  // Two-lane undivided carriageways: double solid white centre and edge lines.
  twoLane:new Set([8410,8411,6227,15759,8407]),
  // Three-lane 2+1 section with an open left-turn lane into Avenida do Parque.
  threeLane:new Set([8404]),
  // Surveyed 2+1 sections with the left northbound lane closed by white
  // hatching (2019 frames s-lourenco-iv crop-00/02/07 and trezeste 04/06).
  hatchedLanes:new Set([8406,3055]),
};

// Mapped west-side S Lourenço IV stop flag, as positioned by addresses(w).
// The 2019 northbound view shows a brown/rust advertising kiosk, glazed back
// and side, curved dark roof and bench. Local +X runs roughly north along the
// road; local +Z faces the carriageway. Shifted +1.0 m north along +u so the
// advertising kiosk clears the mapped tree at (-2336.4, 4567.1) and stop flag.
export const shelter={
  x:-2334.39,z:4563.79,a:-1.20,
  centreU:-0.45,centreV:-0.90,length:3.68,depth:1.50,
  roofY:2.56,postHeight:2.58,
  // Local rectangles solid to walkers and cars.
  solids:[
    {u:-0.45,v:-1.62,w:3.68,d:.07,h:2.36,kind:'back'},
    {u:-2.45,v:-.90,w:.32,d:1.42,h:2.34,kind:'ad'},
    {u:1.36,v:-.90,w:.06,d:1.42,h:2.24,kind:'side'},
    {u:-0.35,v:-1.38,w:1.70,d:.36,h:.44,kind:'bench'},
  ],
  // Local union of the visual pad under the shelter and its approach.
  pad:{u0:-2.66,v0:-1.92,u1:1.62,v1:.56},
};

export function shelterLocal(u,v){
  const c=Math.cos(shelter.a),s=Math.sin(shelter.a);
  return [shelter.x+u*c-v*s,shelter.z+u*s+v*c];
}

// Northbound advance direction sign before the central roundabout, east
// grass verge beside S Lourenço IV (clear of Rua da Pontinha and pavement).
// Panel copy is legible in 2019 frames 289901062767874 and 5163222043698348.
export const advanceSign={
  x:-2322.70,z:4569.75,a:.458,width:1.72,height:1.92,post:4.42,
};

// White "Celeirós" town entrance board on the east grass verge leaving the
// Trezeste roundabout northbound (2019 frame 149616370513165), single post.
export const townSign={x:-2401.20,z:4761.72,a:.464,width:1.46,height:.62,post:2.72};

// Trezeste roundabout island vegetation (2019 frames 942788419789044 and
// 376376053756681): tall unmown grass and low weeds on the mapped grass bed.
export const trezesteIsland={x:-2432,z:4805,r:8};

function addSolid(w,u,v,wid,dep,h){
  const [x,z]=shelterLocal(u,v);
  w.solid(x,z,wid,dep,shelter.a,h);
}

export function road(r){
  if(!en14Central.ids.includes(r.index))return;
}

export function bounds(w){
  // Bus shelter: glazed back, glass end, advertising kiosk and bench.
  for(const q of shelter.solids)addSolid(w,q.u,q.v,q.w,q.d,q.h);
  // Advance direction sign twin posts (raised board clears ground level).
  const as=advanceSign;
  for(const u of [-.52,.52]){
    const x=as.x+Math.cos(as.a)*u,z=as.z+Math.sin(as.a)*u;
    w.solid(x,z,.11,.11,as.a,as.post);
  }
  // Town sign single central post; the raised panel clears head height.
  const ts=townSign;
  w.solid(ts.x,ts.z,.09,.09,ts.a,ts.post);
}
