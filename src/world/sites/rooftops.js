// Satellite detections around mapped buildings sometimes describe a sliver of
// the same roof, a shadow or an awning. Leave the space below them accessible.
const overlaps=[
  // Shop eaves alongside Irmãos de Sousa, the school and the corner tower.
  [1795.8,714.65],[1811.90,746.35],[1851.05,766.75],[1869.05,812.65],
  [1919.55,826.30],[1823.65,858.15],[1874.90,689.65],[1877.65,728.20],
  [1861.55,591.25],[1859.95,570.55],[1917.25,721.1],
  // Covered edges of the school yards, gym and the IPCA entrance. These
  // detections otherwise become solid multi-storey blocks across the courts.
  [46.95,695.85],[55.55,747.65],[706.7,384.1],[758.25,392.9],
  [719.85,422.9],[695.4,486.4],[321.55,875.8],
  // Open, columned canopy on the avenue side of O Cheio Cheio.
  [553.55,685.6],
];
export function eaves(x,z){
  if(x>1770&&x<1943&&z>547&&z<881||x>42&&x<762&&z>380&&z<880){
    return overlaps.some(([u,v])=>Math.abs(x-u)<.08&&Math.abs(z-v)<.08);
  }
  return false;
}

