// The order of MODELS and PAINTS is part of the version 1 save format.
export const CARS=[
  {name:'Falcão GT',w:1.824,len:4.29,roof:1.334,hood:.773,front:1.33,rear:1.313,tyre:.322,top:45.5,accel:10.45,grip:7.6,price:0,tag:'Sports coupé',mass:1420},
  {name:'Ria 1.4',w:1.702,len:3.74,roof:1.491,hood:.801,front:1.221,rear:1.171,tyre:.305,top:34.2,accel:7.7,grip:9.55,price:130,tag:'City hatchback',mass:1130},
  {name:'Douro LX',w:1.874,len:4.65,roof:1.495,hood:.867,front:1.44,rear:1.413,tyre:.334,top:41.5,accel:9.3,grip:8.6,price:190,tag:'Touring saloon',mass:1540},
  {name:'Minho Cargo',w:1.98,len:4.81,roof:2.164,hood:1.02,front:1.49,rear:1.511,tyre:.36,top:31.8,accel:6.25,grip:7.15,price:245,tag:'Delivery van',mass:2280},
  {name:'Viana RS',w:1.9,len:4.52,roof:1.226,hood:.68,front:1.363,rear:1.367,tyre:.329,top:55.6,accel:13.05,grip:8.99,price:520,tag:'Supercar',mass:1500},
];

// Wheel stations, hand grips, pegs and camera coordinates are all in the
// same frame as the player model. The forward axis points along negative Z.
export const CYCLES=[
  {name:'Bravio 800',tag:'Motorcycle',kind:'motorcycle',bike:true,price:0,
    w:.814,len:2.038,roof:1.174,hood:1.003,front:.704,rear:.700,tyre:.315,
    top:50.5,accel:11.83,grip:9.78,eyeY:1.47,eyeZ:-.228,mass:235,
    lock:.565,yaw:2.64,side:34,brake:18.4,coast:1.46,drag:.00234,bank:.602},
  {name:'Lima Cross',tag:'Bicycle',kind:'bicycle',bike:true,price:0,
    w:.672,len:1.766,roof:1.061,hood:1.154,front:.538,rear:.529,tyre:.344,
    top:13.33,accel:3.26,grip:13.2,eyeY:1.584,eyeZ:-.216,mass:92,
    lock:.741,yaw:2.37,side:15.9,brake:7.82,coast:.253,drag:.0081,bank:.464},
  {name:'Faísca E',tag:'Electric scooter',kind:'scooter',bike:true,price:0,
    w:.568,len:1.201,roof:1.199,hood:1.302,front:.46,rear:.454,tyre:.133,
    top:6.944,accel:2.92,grip:16.5,eyeY:1.765,eyeZ:-.166,mass:118,
    lock:.816,yaw:2.46,side:10.73,brake:6.65,coast:.763,drag:.008,bank:.294}
];

// The interaction footprint is the cabin and skids. flight.js sweeps the
// much larger rotor disc and the fin when checking flight clearances.
export const HELICOPTER={
  name:'Andorinha H4',tag:'Sightseeing helicopter',kind:'helicopter',flight:true,
  w:2.06,len:5.22,roof:2.59,hood:1.26,front:1.31,rear:1.31,tyre:.067,
  top:54.2,accel:11.4,grip:8.6,price:0,mass:2450
};

// Original Braga city minibus. Dimensions follow the short electric V7E.
// https://citidybus.pt/veiculos/minibus-v7e/
// https://www.dauto.ch/en/typenscheine/2za201-zhongtong-v7
// https://ominho.pt/tub-compra-tres-mini-autocarros-eletricos-para-circularem-em-2026/
export const BUS={name:'Braga Elétrico',kind:'bus',bus:true,w:2.095,len:7.49,roof:3.025,hood:1.04,
  front:2.54,rear:1.56,tyre:.378,top:21.5,accel:3.84,grip:7.3,price:0,tag:'Electric city bus',eye:[-.497,1.67,-2.548],mass:9200};

export const MODELS=[...CARS,...CYCLES,HELICOPTER,BUS];
export const gentleRide=spec=>spec.kind==='bicycle'||spec.kind==='scooter';
export const PAINTS=[
  {name:'Poppy',color:0xe83225},{name:'Atlantic',color:0x168893},{name:'Porcelain',color:0xf0ede1},
  {name:'Graphite',color:0x343b47},{name:'Citrus',color:0xfbc041},{name:'Cobalt',color:0x2d61b6},
  {name:'Lavender',color:0x8e73ac},{name:'Sage',color:0x86a385}
];
