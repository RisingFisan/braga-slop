// Parque da Ponte shared layout: grove polygons traced from the DGT 2025
// orthophoto canopy and the July 2024 Mapillary panoramas, plus the park
// boundary fence lines from the OSM park relation (19915700). The tree
// survey in scenery/addresses.js and the ground litter in landmarks/parks.js
// read the same polygons; world.js builds the fence colliders from them.
//
// Game coordinates: x east, z south. Grove rings are flat [x,z,...] so they
// can be passed straight to inside() from core/math.

// Dense mature canopy in the older northern park, around the coreto,
// the São João chapel and the east lake shore.
export const groveNorth={
  ring:[432,868,560,852,588,900,575,960,540,1005,505,1025,465,1010,445,960,438,905],
  pitch:7.6,size:[1.45,1.95],seed:4101,
};
// Tree line along the east lake shore and the greenhouse slope.
export const groveEast={
  ring:[448,975,498,965,505,1030,490,1080,462,1085,448,1030],
  pitch:7.6,size:[1.4,1.9],seed:4102,
};
// The wooded island in the lake.
export const groveIsland={
  ring:[355,1057,360,1048,372,1045,383,1049,389,1057,383,1066,372,1069,360,1066],
  pitch:6.4,size:[1.3,1.8],seed:4103,
};
// South shore woodland, the grotto slope and the amphitheatre trees.
export const groveSouth={
  ring:[328,1062,435,1055,455,1105,430,1130,345,1132,318,1095],
  pitch:8.6,size:[1.35,1.85],seed:4104,
};
// Western park: scattered mature trees among the lawns (sparser).
export const groveWest={
  ring:[255,935,365,925,390,985,360,1040,300,1085,252,1045,248,980],
  pitch:11,size:[1.15,1.6],seed:4105,
};
// Riverside trees along the Ecovia where it passes the park's north-east.
export const groveRiver={
  ring:[430,760,560,780,575,860,520,880,445,855,425,800],
  pitch:10,size:[1.3,1.8],seed:4106,
};
// West lake shore woodland between the café, the ludoteca and the picnic
// pad — this is what hides the Forum buildings from the lake paths.
export const groveWestShore={
  ring:[375,935,435,930,445,985,410,1030,380,1010,372,965],
  pitch:7.8,size:[1.4,1.9],seed:4108,
};
// Tree line south of the Forum Braga halls, between the halls and the
// IPCA/park path (dense in the orthophoto and the July 2024 panoramas).
export const groveHallsSouth={
  ring:[185,840,330,838,335,890,190,895],
  pitch:7.5,size:[1.25,1.7],seed:4109,
};
// Wooded Picoto slope east/south-east of the park.
export const grovePicoto={
  ring:[545,985,700,1000,860,1150,880,1400,650,1440,540,1250],
  pitch:12.5,size:[1.15,1.65],seed:4107,density:.55,
};
export const groves=[groveNorth,groveEast,groveIsland,groveSouth,groveWest,groveWestShore,groveRiver,groveHallsSouth,grovePicoto];

// Open clearings inside the groves: the dirt coreto clearing, the chapel
// gravel, the amphitheatre bowl, the west playground and the picnic pad.
export const clearings=[
  {x:490,z:932,rx:30,rz:32},
  {x:522,z:880,rx:22,rz:20},
  {x:330,z:1078,rx:18,rz:14},
  {x:284,z:1038,rx:24,rz:21},
  {x:387,z:1001,rx:9,rz:7},
  {x:388,z:1084,rx:6,rz:11},
  {x:421,z:951,rx:14,rz:12},
  {x:458,z:1045,rx:12,rz:16},
  {x:366,z:1093,rx:14,rz:6},
  {x:479,z:996,rx:10,rz:6},
];
export const inClearing=(x,z)=>clearings.some(c=>{
  const dx=(x-c.x)/c.rx,dz=(z-c.z)/c.rz;
  return dx*dx+dz*dz<1;
});

// Bare dirt/gravel clearings (coreto apron and the chapel forecourt),
// painted as leaf-litter ground in parks.js.
export const dirtAreas=[
  {x:490,z:932,rx:29,rz:31},
  {x:528,z:872,rx:24,rz:18},
];

// Park boundary fences. 'rail' is a low stone wall with black iron railings
// and stone pillars; 'wall' is plain coursed stone; 'west' is the upstream
// block/stone wall on the Forum boundary. Gaps are path crossings/gates.
export const fences=[
  {type:'rail',pts:[[514.5,1019],[521.8,1005.3],[536.8,984.4],[552.7,965.4],[558,956]]},
  {type:'rail',pts:[[570,941],[581,921],[585,911],[585,884],[590,870],[585,869],[571,825],[565,812],[560,812]]},
  {type:'wall',pts:[[496.2,1071.9],[495.2,1054.1],[497,1037.8],[514.5,1019]]},
  {type:'rail',pts:[[445,982],[449,982.6]]},
  {type:'rail',pts:[[456,984.5],[466,982],[475,985],[490,995],[505,1002],[512,1006]]},
  {type:'rail',pts:[[518,1009],[521.8,1005.3]]},
  {type:'west',pts:[[409,874],[412,915]]},
  {type:'west',pts:[[420,938],[411,943]]},
  {type:'west',pts:[[406,946],[400,948],[383,957],[370,972]]},
];
export const fenceHeight={rail:1.7,wall:1.15,west:1.9};
