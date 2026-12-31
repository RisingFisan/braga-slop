import {Spatial} from '../world/spatial.js';
import {ASPHALT,SETTS,CONCRETE} from '../world/paving.js';
import {DEG,heading,extents} from '../core/math.js';
import {universityPoint,universityBays} from '../world/sites/universidade.js';
import {celeirosParking} from '../world/sites/celeiros.js';

// Recesses measured along the carriageway edge, in the direction of travel.
// Each row gives the start and end in metres, slot count (left is negative),
// optional angle, extra depth for a setback or narrow centre island, and
// whether parking lines are painted (true unless explicitly unmarked).
// The survey deliberately leaves gaps for crossings, trees, driveways, bus
// stops and shop entrances. Sources and coverage are listed in PARKING.md.
const survey=[
  ...celeirosParking,
  // Paired spaces between mapped trees. Leave the two drives and stop clear.
  ['Rua da Universidade',SETTS,...universityBays.map(([a,b])=>
    [...universityPoint(a,3.3),...universityPoint(b,3.3),2,90,0,false])],
  // Two parallel spaces between the raised crossing and the north drive.
  ['Rua da Universidade',ASPHALT,[2642.34,-1402.8,2642.66,-1415,2,0,0,false]],
  ['Avenida 31 de Janeiro',ASPHALT,
    [672.55,-116.35,655.46,-148.86,-6],
    [721.34,-24.92,676.6,-108.72,-16],
    [784.38,93.99,737.61,5.6,-17],
    [855.83,231,852.84,225.28,-1],
    [851.31,222.34,848.33,216.62,-1],
    [846.69,213.48,840.91,202.38,-2],
    [839.28,199.27,836.3,193.55,-1],
    [834.55,190.19,831.56,184.47,-1],
    [829.27,180.07,826.28,174.34,-1],
    [823.77,169.52,815.18,153.06,-3],
    [906.02,324.71,902.94,319.04,-1],
    [890.19,295.4,887.14,289.71,-1],
    [942.07,393.41,933.54,376.92,-3],
    [932.67,375.23,923.92,358.32,-3],
  ],
  ['Avenida Central',SETTS,
    [512.44,-184.7,501.54,-186.17,-3,63],
    [483.43,-188.7,442.89,-194.07,-13,63,1.03],
    [438.21,-194.58,424.22,-195.66,-4,63,1.48],
    [421.79,-195.85,404.82,-196.91,-5,63,1.48],
    [400.37,-197.14,395.48,-197.32,-1,63,1.48],
    [391.94,-197.44,387.05,-197.59,-1,63,1.48],
  ],
  ['Avenida General Norton de Matos',ASPHALT,
    [-40.58,-747.82,-30.18,-716.37,10,61],
    [0.17,-618.67,4.1,-607.01,2,0,2.24],
  ],
  // Nova de Santa Cruz. The OSM lane areas (483327361, 468960766)
  // include dropped crossings and shop approaches. Keep these out of the
  // playable spaces. The shorter middle bay follows the DGT aerial.
  ['Rua Nova de Santa Cruz',SETTS,
    [1681.026,-553.907,1687.329,-554.369,1,0,-.254],
    [1866.721,-608.956,1880.327,-616.224,2],
    [2132.649,-802.244,2144.895,-813.084,3,0,-.111],
    [2147.491,-815.383,2152.013,-819.388,1],
    [2157.665,-824.393,2168.894,-834.338,2],
    [2184.768,-848.387,2189.293,-852.388,1],
    [2203.925,-865.331,2208.787,-869.626,1],
    [2213.331,-873.646,2225.846,-884.439,3],
  ],
  ['Rua Nova de Santa Cruz',ASPHALT,
    [2176.37,-850.04,2171.53,-845.76,1],
    [2185.26,-857.9,2180.4,-853.6,1],
  ],
  // Minho Center approach, separated by the entrances on the west side.
  ['Rua Irmãos Sousa',ASPHALT,
    [1878,841.88,1895.6,844.79,-3,0,0,false],
    [1828.15,824.69,1831.25,838.37,5,90,-0.17],
    [1822.09,797.92,1825.83,814.44,6,90,-0.17],
    [1837.58,835.51,1829.24,798.69,14,90],
  ],
  ['Praça Paulo Vidal',ASPHALT,
    [1799,623.32,1824,616.58,-4,0,0,false],
    [1799,627.42,1824,620.68,4,0,0,false],
    [1826,591.08,1810,591,-2,0,0,false],
    [1802,591.05,1784,591.27,-3,0,0,false],
    [1830.45,599,1831.36,610,2,0,0,false],
  ],
  // Lamaçães residential blocks east of Rua Irmãos Sousa.
  ['Rua Doutor Egídio Guimarães',ASPHALT,
    [1935.1,811.52,1924.44,720.14,-16],
    [1919.1,666.41,1916.49,636.52,-11,90],
    [1915.1,620.58,1913.88,606.63,-5,90],
    [1925.95,665.81,1923.34,635.92,5],
    [1921.95,619.98,1920.82,607.03,2],
    [1912.91,595.61,1911.42,578.68,-6,90],
  ],
  ['Rua Francisco Mendes',ASPHALT,
    [2005.8,600.21,1991.83,599.32,5,90],
    [1988.87,599.26,1977.89,599.74,4,90],
    [1960.98,644.14,1964.19,675.47,5],
    [1964.0,619.17,1968.66,662.92,-7],
    // Perpendicular bays nose-out toward the carriageway (March 2024 view).
    // Endpoints stay on the surveyed row lines so the dropped-kerb pockets
    // still overlap the carriageway kerb after paving is regenerated.
    [1968.32,716.55,1971.41,747.4,11,90,0,true,1],
    [1974.07,715.98,1976.96,744.83,-11,90,0,true,1],
    [1971.49,749.3,1978.67,823.79,25,90,0,true,1],
    [1979.15,768.2,1984.02,819.0,-20,90,0,true,1],
  ],
  ['Rua Luís Manuel da Silva',ASPHALT,
    [1863.49,710.45,1828.46,718.76,6],
    [1862.88,716.54,1831.74,723.92,-5],
  ],
  ['Rua Engenheiro Villalobos',ASPHALT,
    [1987.78,835.75,2011.64,833.24,9,90],
    [1956.18,832.33,1973.14,831.15,-2],
  ],
  ['Rua Cidade do Porto',ASPHALT,
    // Angled spaces west of the Tanque da Veiga junction.
    [-757.66,1261.72,-777.13,1294.06,12,66,0.91],
    [-750.35,1248.94,-757.2,1260.92,4,66,0.91],
    [-780.95,1300.21,-786.66,1309.2,3,66,1.71],
    // Supermarket and parade access lanes, east of the main carriageway.
    [-769.91,1314.35,-802.74,1364.34,22,90,0.483],
    [-791.39,1357.44,-777.77,1336.71,9,90],
    [-773.27,1329.85,-765.04,1317.32,5,90],
  ],
  ['Rua Cidade do Porto',CONCRETE,
    [-733.11,1257.67,-758.39,1297.53,17,90],
  ],
  ['Rua Cidade do Porto',SETTS,
    // Service roads either side of the tree belt at Satélite.
    [-987.05,1606.81,-1000.65,1626.83,-4,0,0,false],
    [-1007.47,1636.88,-1011.13,1642.27,-1,0,0,false],
    [-1013.23,1645.36,-1018.62,1653.3,-2,45,0,false],
    [-1003.92,1669.84,-997.18,1659.3,-2,0,0,false],
    [-976.63,1627.16,-966.51,1611.32,-3,0,0,false],
    [-961.34,1603.24,-957.73,1597.59,-1,0,0,false],
  ],
  ['Rua Cidade do Porto',ASPHALT,
    // Rows beside the Ferreiros roundabout and pedestrian overpass.
    [-1095.36,1763.81,-1079.44,1738.63,11,90,1.31],
    [-1089.04,1745.59,-1098.97,1761.28,3,0,0.934],
    [-1079.09,1738.1,-1069.27,1723.25,6,90,1.371],
    [-1075.19,1724.23,-1078.75,1729.61,1,0,0.93],
    [-1109.3,1785.77,-1134.51,1825.44,-17,90,1.14],
    [-1112.42,1782.48,-1138.76,1823.92,8,0,1.32],
    [-1092.8,1782.61,-1112.67,1813.83,6],
  ],
  // Ferreiros. Granite blocks run continuously into these unpainted bays.
  ['Rua do Sol Nascente',SETTS,
    [-1410.407,2652.775,-1430.549,2670.754,4,0,0,false],
    [-1362.128,2607.771,-1398.588,2641.991,8,0,0,false],
    [-1320.699,2571.571,-1351.726,2598.4,6,0,0,false],
  ],
  ['Rua do Caires',ASPHALT,
    [-729,264.95,-728.93,272.54,2,67],
    [-728.9,276.34,-728.81,287.68,3,67],
    [-728.79,289.36,-728.71,299.9,3,67],
    [-728.68,302.64,-728.65,307.28,1,67],
  ],
  ['Avenida Imaculada Conceição',ASPHALT,
    [8.91,594.09,106.08,565.1,17],
    [107.41,564.7,113.6,562.86,1],
    [115.47,562.3,121.66,560.45,1],
    [122.96,560.06,129.02,558.26,1],
    [129.73,558.04,135.92,556.2,1],
    [146.94,552.89,158.43,549.27,2],
    [161.23,548.38,173.17,544.62,2],
  ],
  ['Avenida São Miguel-o-Anjo',SETTS,
    [-375.31,49.09,-377.28,42.94,-1],
    [-377.76,41.47,-379.72,35.32,-1],
    [-383.97,22.06,-385.94,15.92,-1],
  ],
  ['Rua Conselheiro Lobato',ASPHALT,
    [44.44,844.79,52.06,842.27,-2,62],
    [56.69,840.74,64.32,838.23,-2,62],
    [200.12,794.56,254.08,777.07,-18,62,0.61],
    [295.42,764.67,386.47,735.4,-32,68,1.27],
  ],
  ['Rua 25 de Abril',ASPHALT,
    [273.64,324.94,276.3,323.21,1,90],
    [278.25,321.94,290.91,313.7,5,90],
  ],
  ['Rua 25 de Abril',SETTS,
    [258.78,401.12,255.48,384.07,6,90],
    [255.16,382.38,253.01,371.27,4,90],
  ],
  ['Avenida Antero de Quental',ASPHALT,
    [1592.64,-1373.28,1598.01,-1306.49,-11,0,-0.18],
    [1600.2,-1279.59,1603.17,-1243.71,-6,0,-0.18],
    [1605.19,-1219.63,1607.65,-1189.05,-5,0,-0.18],
    [1617.82,-1063.3,1619.93,-1037.81,-4,0,-0.18],
    [1621.96,-1014.28,1623.69,-995.8,-3,0,-0.18],
    [1589.13,-1371.99,1594.42,-1306.2,11],
    [1595.82,-1288.86,1599.81,-1240.42,8],
    [1601.38,-1222.17,1604.4,-1184.61,6],
    [1619.07,-1006.53,1620.8,-988.04,3],
    [1628.61,-992.14,1627.73,-1004.68,-2,0,-0.18],
    [1627.38,-1009.76,1626.93,-1016.2,-1,0,-0.18],
    [1625.51,-1034.18,1623.38,-1058.71,-4,0,-0.18],
    [1612.65,-1188.46,1610,-1220.35,-5,0,-0.18],
    [1607.83,-1246.92,1605.25,-1277.49,-5,0,-0.18],
    [1602.66,-1308.04,1597.42,-1369.82,-10,0,-0.18],
    [1580.61,-1454.77,1581.23,-1448.35,1],
    [1583.15,-1428.4,1584.35,-1415.95,2],
  ],
  ['Avenida Dom João II',ASPHALT,
    [2129.11,628.91,2127.07,647.36,3],
    [2126.79,655.3,2128.12,679.88,4],
    [2128.8,688.93,2137.18,743.18,9],
  ],
  ['Avenida Visconde Nespereira',SETTS,
    [-131.12,-365.49,-130.12,-347.54,-5,61],
  ],
  ['Avenida de São Bento',ASPHALT,
    [4250.69,-1814.37,4291.63,-1812.17,-12,59],
  ],
  ['Avenida de São Miguel',ASPHALT,
    [2940.52,-1552.94,2936.1,-1566.26,5,90],
    [2935.22,-1569.03,2931.25,-1582.48,5,90],
    [2916.01,-1579.01,2920.72,-1562.94,6,90],
    [2922.48,-1557.94,2926.93,-1546.79,4,90],
    [2936.73,-1551.96,2932.79,-1563.84,-2],
    [2931.27,-1568.65,2927.72,-1580.65,-2],
    [2920.35,-1578.07,2923.86,-1566.07,-2],
    [2925.64,-1560.55,2930.28,-1548.93,-2],
  ],
];

function position(r,u,v){
  return [r.x+r.ux*u+r.vx*v,r.z+r.uz*u+r.vz*v];
}
function layout(street,surface,[x,z,X,Z,n,degrees=0,extra=0,painted=true,flip=0]){
  const length=Math.hypot(X-x,Z-z),side=Math.sign(n),count=Math.abs(n);
  const ux=(X-x)/length,uz=(Z-z)/length;
  const turn=degrees*DEG,s=Math.sin(turn),c=Math.cos(turn);
  // Project the bounding box of the longest van into the kerb's frame.
  // Leave the same clear aisle at the back of all angled spaces in a row.
  const depth=turn?4.81*s+1.98*c+.32:2.32;
  const width=depth+extra,aisle=Math.max(0,extra);
  const margin=turn?Math.max(.45,4.81*c+1.98*s-2.66/s+.88):.4;
  const step=(length-margin)/count;
  const r={x,z,ux,uz,vx:-uz*side,vz:ux*side,length,width,aisle,side,street,surface,
    count,step,painted,margin:margin*.5,angle:turn,a:heading(ux,uz)+turn*side+(flip?Math.PI:0)};
  // Clip two stone corners. The shallow overlap at the mouth removes
  // the original kerb even along a gently curving road centre line.
  const cut=turn?.32:.48;
  r.ring=[[0,-.29],[length,-.29],[length,width-cut],[length-cut,width],
    [cut,width],[0,width-cut]].map(([u,v])=>position(r,u,v));
  return r;
}
const rows=survey.flatMap(([street,surface,...group])=>group.map(q=>layout(street,surface,q)));

// tools/paving.py builds these into the same mesh and floor sampler as the
// street. Rendering, cars and pedestrians all see the same dropped kerb.
export function parkingRings(){
  return rows.map(r=>[r.surface,r.ring]);
}

export function streetParking(w){
  if(w.streetParking)return w.streetParking;
  const index=w.streetParking=new Spatial(),edges=new Spatial();
  for(const r of rows){
    const bounds=extents(r.ring.flat());
    edges.add({...bounds,row:r},bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ);
    for(let i=0;i<r.count;i++){
      const [x,z]=position(r,r.margin+(i+.5)*r.step,(r.aisle+r.width)*.5);
      const slot={x,z,a:r.a,minX:x,minZ:z,maxX:x,maxZ:z,i,row:r};
      index.add(slot,x,z);
    }
  }
  // Procedural lighting, street plates and planting follow the new outer
  // kerb. Leave the opposite side and intersecting streets untouched.
  index.offset=(x,z,dir,side,half)=>{
    const nx=Math.cos(dir)*side,nz=Math.sin(dir)*side;
    const px=x+nx*half,pz=z+nz*half;
    for(const {row:r} of edges.query(px,pz,1.44)){
      const dot=nx*r.vx+nz*r.vz;
      if(dot<.985)continue;
      const dx=px-r.x,dz=pz-r.z;
      const u=dx*r.ux+dz*r.uz,v=dx*r.vx+dz*r.vz;
      if(u>=-.59&&u<=r.length+.59&&Math.abs(v)<.59)return (r.width-v)/dot;
    }
    return 0;
  };
  return index;
}

function paint(b,w,slot,detail){
  const {row:r,i}=slot,first=i===0,last=i===r.count-1;
  const u=r.margin+r.step*i,outer=r.width-.198,inner=r.aisle+.112;
  const white=r.surface===SETTS?0xfffdf0:0xe9e6d9;
  const point=(u,v,h)=>{
    const [x,z]=position(r,u,v);
    return [x,w.height(x,z)+h,z];
  };
  function line(a,c,d,e,width,color=white,height=.078){
    const dx=d-a,dz=e-c,len=Math.hypot(dx,dz);
    const n=Math.max(1,Math.ceil(len/(detail?1.294:2.66)));
    const k=width*.5/len*r.side,ox=-dz*k,oz=dx*k;
    let left=point(a+ox,c+oz,height),right=point(a-ox,c-oz,height);
    for(let j=1;j<=n;j++){
      const x=a+dx*j/n,z=c+dz*j/n;
      const l=point(x+ox,z+oz,height),q=point(x-ox,z-oz,height);
      b.face(left,l,q,right,color);
      left=l;right=q;
    }
  }
  if(r.painted&&r.angle){
    // Slanted or perpendicular dividers stop just short of the gutter.
    const delta=(outer-inner)*.5/Math.tan(r.angle);
    const divider=s=>line(Math.max(.12,s-delta),inner,Math.min(r.length-.28,s+delta),outer,.093);
    divider(u);
    if(last)divider(u+r.step);
  }else if(r.painted){
    // Parallel spaces are marked by a succession of T-shaped ends.
    const start=first?.24:u,end=last?r.length-.24:u+r.step;
    line(start,inner,start,first?outer-.26:inner+.71,.103);
    line(start,inner,start+.621,inner,.099);
    line(end-.621,inner,end,inner,.099);
    if(last)line(end,inner,end,outer-.26,.103);
  }
  if(!detail||!first&&!(last&&r.length>37))return;
  // A small storm grate against the outer granite channel.
  const at=first?1.09:r.length-1.09;
  line(at-.262,r.width-.15,at+.262,r.width-.15,.231,0x353c3e,.082);
  for(let j=-4;j<=4;j++){
    const u=at+j*.053;
    line(u,r.width-.243,u,r.width-.057,.023,0x80817a,.087);
  }
}
export function streetParkingTile(b,w,tx,tz,lod,low){
  if(lod>=2)return;
  for(const slot of w.streetParking.at(tx,tz))paint(b,w,slot,!lod&&!low);
}

