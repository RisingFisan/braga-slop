// Avenida do Parque, Celeirós: EN 14 slip ramps (5333, 6547, 5342),
// throat (8405), divided entrance avenue (12617, 3697), crossover (12619)
// and NW connector (12618). Shared geometry only; rendering lives in
// src/streets/celeiros/parque.js.
export const trees=[];
export const parking=[];
export const tables=[];

export const parqueIds=[5333,6547,8405,12617,3697,5342,12618,12619];
export const slipIds=new Set([5333,6547,5342]);

// Back of the three-post direction gantry on the outer NW verge of 5333
// (seen from behind in 2019 Mapillary frames 1354556018258772 and
// 594090001492948). No front lettering is modelled since only the rear
// truss and steel posts appear in available imagery.
export const gantryBack={
  x:-2344.2,z:4578.8,a:.458,width:3.8,height:2.45,baseY:1.85,postTop:4.38,
  posts:[-1.35,0,1.35],
};

// Blue/white directional fingerpost on the north gore island between 5333
// and 6547 (2019 frames 1354556018258772 and 670134647136794). Text is
// illegible in the thumbnails, so blades carry colour bands only.
export const fingerpost={x:-2351.8,z:4599.0,a:Math.PI+.458,postTop:2.95};

// Twin-post industrial park directory totem on the south gore island
// (2019 frames 951920755603654 and 526490258519966). Panel wording is
// illegible in the thumbnails, so panels are rendered without text.
export const totem={
  x:-2355.8,z:4609.2,a:Math.PI+.458,width:1.42,postTop:4.85,
  posts:[-.64,.64],
};

// Tall bare-trunked pine cluster on the triangular island between 6547,
// 5342 and EN 14 (2019 frames 1354556018258772, 951920755603654,
// 657231055117730, 670134647136794 and 526490258519966).
export const islandPines=[
  {x:-2356.8,z:4613.2,h:14.2,r:.26,crown:3.1,seed:53331},
  {x:-2359.6,z:4614.0,h:15.6,r:.29,crown:3.4,seed:53332},
  {x:-2361.6,z:4619.2,h:13.8,r:.25,crown:2.9,seed:53333},
  {x:-2358.2,z:4620.8,h:14.9,r:.27,crown:3.2,seed:53334},
];

// Twin perforated concrete medium-voltage poles standing on the south
// gore island north of the 5342/EN 14 merge (2019 frames 657231055117730,
// 526490258519966 and 789831915052451).
export const twinPoles=[
  {x:-2361.4,z:4629.5,h:11.6,a:.458},
  {x:-2362.8,z:4630.0,h:12.2,a:.458},
];

// Round blue mandatory keep-right arrow sign facing northbound EN 14
// traffic at the 5342 nose island (2019 frame 789831915052451).
export const keepRightSign={x:-2364.8,z:4636.6,a:.458,postTop:2.45};

// Red octagonal STOP sign facing southbound 5342 traffic at the EN 14
// merge nose (2019 frame 657231055117730).
export const stopSign={x:-2365.4,z:4632.8,a:Math.PI+.22,postTop:2.48};

export function road(r){
  if(!parqueIds.includes(r.index))return;
}

export function bounds(w){
  // Three posts of the 5333 direction gantry back.
  const gb=gantryBack,cg=Math.cos(gb.a),sg=Math.sin(gb.a);
  for(const u of gb.posts){
    w.solid(gb.x+u*cg,gb.z+u*sg,.14,.14,gb.a,gb.postTop);
  }
  // Fingerpost stem.
  w.solid(fingerpost.x,fingerpost.z,.10,.10,fingerpost.a,fingerpost.postTop);
  // Directory totem twin posts.
  const tt=totem,ct=Math.cos(tt.a),st=Math.sin(tt.a);
  for(const u of tt.posts){
    w.solid(tt.x+u*ct,tt.z+u*st,.12,.12,tt.a,tt.postTop);
  }
  // Island pine trunks.
  for(const p of islandPines){
    w.solid(p.x,p.z,p.r*2.2,p.r*2.2,0,3.2);
  }
  // Twin concrete utility poles.
  for(const p of twinPoles){
    w.solid(p.x,p.z,.38,.30,p.a,p.h);
  }
  // Keep-right and STOP sign posts.
  w.solid(keepRightSign.x,keepRightSign.z,.09,.09,keepRightSign.a,keepRightSign.postTop);
  w.solid(stopSign.x,stopSign.z,.09,.09,stopSign.a,stopSign.postTop);
}
