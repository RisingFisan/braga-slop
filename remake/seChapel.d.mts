type Source={rings:number[][];base:number;low:number}
type Mesh={positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[]}
export function seChapel(site:{x:number;z:number;angle:number},y:number):Mesh
export function seTower(source:Source):Mesh
export function seAnnex(source:Source):Mesh
