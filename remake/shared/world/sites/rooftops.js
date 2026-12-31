// Satellite detections around mapped buildings sometimes describe a sliver of
// the same roof, a shadow or an awning. Leave the space below them accessible.
const overlaps=[
  // Shop eaves alongside Irmãos de Sousa, the school and the corner tower.
  [1795.8,714.65],[1811.90,746.35],[1851.05,766.75],[1869.05,812.65],
  [1919.55,826.30],[1823.65,858.15],[1874.90,689.65],[1877.65,728.20],
  [1861.55,591.25],[1859.95,570.55],[1917.25,721.1],
  // Overlapping roof slivers, shadows and demolished rural sheds around
  // Rua Dr. Egídio Guimarães, Rua Francisco Mendes, Rua Eng. Villalobos,
  // Rua Ambrósio dos Santos and Polo de Negócios de Braga (Av. Dom João II).
  [1802.20,523.70],[1865.75,512.55],[1914.80,653.30],[1942.50,520.15],
  [1961.40,753.25],[1996.70,866.90],[2002.50,589.25],[2004.80,633.25],
  [2010.10,760.25],[2011.90,815.10],[2019.95,623.65],[2042.30,801.50],
  [2044.05,847.40],[2044.25,617.50],[2045.80,623.40],[2056.80,744.45],
  [2062.50,658.05],[2062.65,869.70],[2067.70,613.25],[2118.40,635.95],
  [2120.65,688.70],[2126.85,743.20],
  // Covered edges of the school yards, gym and the IPCA entrance. These
  // detections otherwise become solid multi-storey blocks across the courts.
  [46.95,695.85],[55.55,747.65],[706.7,384.1],[758.25,392.9],
  [719.85,422.9],[695.4,486.4],[321.55,875.8],
  // Open, columned canopy on the avenue side of O Cheio Cheio.
  [553.55,685.6],
];
export function eaves(x,z){
  if(x>1770&&x<2135&&z>505&&z<881||x>42&&x<762&&z>380&&z<880){
    return overlaps.some(([u,v])=>Math.abs(x-u)<.08&&Math.abs(z-v)<.08);
  }
  return false;
}

