// Avenida Engenheiro José Rolo, western Celeirós.
//
// The packed city keeps the avenue as two one-way carriageways split by a
// central reservation, paired bridges over the Rio Este tributary and a
// roundabout.  The shared layout below follows the 2025 DGT orthophoto and
// the OSM extract in .cache/data.jsonl.  See streets/celeiros-jose-rolo.md.

export const joseRoloRoads=[
  7473,5346,5336,12601,5347,12598,5338,12599,5335,12600,5339,7105,3699,12602
];

// Roundabout 5339/7105.  The island is a brown soil bed edged by a pale
// concrete ring with a small central clump of planting; there is no canopy
// tree in the 2025 orthophoto.
export const roundaboutIsland={x:-2614.55,z:3967.16,radius:4.66,kerb:.38};
// OSM way 1148026374 (landuse=grass) covers the island.  The automatic grass
// scatter in props.js would plant a broadleaf at the roundabout centre, so
// bounds() changes its area kind to a flowerbed.
export const roundaboutGrass={x:-2614.6,z:3966.5,width:9.3,depth:9.3};

// Central grass-paver parking strips (OSM amenity=parking) between the
// carriageways, from the Aveleda end to the roundabout.  Each ring is the
// surveyed strip outline in game metres.  Four further strips on the bridge
// approach overlap pavement and bridge decks in the packed surface, so they
// are left to the existing paving and get planting only in their gaps.
export const medianBays=[
  {id:1148024230,ring:[[-2925.7,3703.8],[-2954.1,3679.8],[-2959.6,3679.8],[-2931.5,3703.6]]},
  {id:1148024231,ring:[[-2891,3733.1],[-2921.1,3707.6],[-2927,3707.4],[-2896.9,3732.8]]},
  {id:1148024232,ring:[[-2858.8,3760.2],[-2885.4,3737.8],[-2891.4,3737.4],[-2866.3,3758.7]]},
  {id:1148024233,ring:[[-2825.9,3787.9],[-2858.8,3760.2],[-2858.3,3761.5],[-2858.8,3762.7],[-2859.8,3763.5],[-2861.4,3762.8],[-2828,3791],[-2828.8,3790],[-2828.8,3789],[-2827.9,3788.1]]},
  {id:1148026208,ring:[[-2731.4,3871.3],[-2745.5,3859.3],[-2740.5,3859.6],[-2726,3871.9]]},
  {id:1148026209,ring:[[-2688.5,3903.7],[-2721.6,3875.6],[-2726.4,3875.6],[-2690.9,3906.4],[-2691,3905],[-2690.2,3904.1]]},
  {id:1148026210,ring:[[-2661.9,3926.2],[-2685,3906.6],[-2690.9,3906.4],[-2667.2,3926.2]]},
  {id:1148026211,ring:[[-2631.2,3952.2],[-2657.9,3929.6],[-2663.7,3929.2],[-2636.4,3952.5]]},
  {id:1148026218,ring:[[-2787.3,3820.5],[-2768.8,3835.7],[-2775.6,3835.3],[-2794,3819.4]]}
];

// Small planted gaps between the parking strips (OSM landuse=grass noses),
// given as centre and approximate radius.  All lie on unpaved ground in the
// packed surface.  A few tiny patches repeat at the strip ends.
export const medianGaps=[
  [-2826.7,3790.3,1.8],[-2860.3,3761.4,1.7],[-2892.3,3734.8,1.8],[-2927.4,3705.2,1.8],[-2959.4,3678,1.7],
  [-2627.6,3957.9,1.6],[-2634.4,3953,1.25],[-2662.9,3928.1,1.7],[-2689.4,3905.4,1.5],
  [-2727.4,3873.1,1.8],[-2745,3858,1.45],[-2760.3,3845.3,1.45],[-2771,3837.4,1.7],[-2791.9,3818.3,1.7],
  [-2462.9,4097,1.7],[-2502.7,4063.7,1.7],[-2537.6,4033.7,1.55],[-2568.1,4008.3,1.8],[-2601,3979.4,1.8]
];

// Site anchors and radii.  Compact presets cap each site at 127 m, so the
// long corridor is split into four overlapping groups.
export const medianSites=[
  {x:-2905,z:3723,r:150},
  {x:-2785,z:3822,r:145},
  {x:-2690,z:3895,r:145},
  {x:-2540,z:4035,r:160}
];

// Street trees visible in the 2025 orthophoto:
// - two rows flanking the central parking aisle between 7473 and 5346;
// - riparian trees on the open eastern bank of the stream by the bridges.
// All coordinates avoid carriageways, buildings and water in the packed map.
export const trees=[
  // Row A, about 8 m south-west of the 5346 carriageway.
  [0,-2432.9,4123.6],[0,-2424.9,4129.2],[0,-2417,4134.7],[0,-2409,4140.2],[0,-2401,4145.8],
  [0,-2393.1,4151.3],[0,-2385.1,4156.8],[0,-2377.1,4162.4],[0,-2369.1,4167.9],[0,-2363.6,4171.1],[0,-2361,4177.5],
  // Row B, on the verge north-east of the 7473 carriageway.
  [0,-2447.6,4134.9],[0,-2424.6,4149.6],[0,-2417,4154.5],[0,-2409.3,4159.4],[0,-2401.7,4164.3],
  [0,-2394,4169.2],[0,-2386.3,4174.2],[0,-2379.4,4178.5],[0,-2371.2,4183.6],
  // Eastern stream bank by bridges 5338/12599.
  [0,-2518,4014],[0,-2518.9,4026.4],[0,-2511.4,4039.4],[0,-2528.5,4061.1],[0,-2518,4070],
  [0,-2522,4086],[0,-2538,4105],[0,-2558,4034]
];

export const parking=[];
export const tables=[];

export function road(){}

export function bounds(w){
  const {x,z,width,depth}=roundaboutGrass;
  for(const a of w.areas.query(x,z,12)){
    if(a.kind!==3||Math.abs(a.x-x)>1||Math.abs(a.z-z)>1)continue;
    if(Math.abs(a.maxX-a.minX-width)>1.2||Math.abs(a.maxZ-a.minZ-depth)>1.2)continue;
    a.kind=8;
  }
}
