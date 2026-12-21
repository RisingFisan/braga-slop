export const TILE=96;
// Signed tile indices in [-1024,1024). Street nodes use decimetres in
// [-100000,100000); keep quantisation separate from integer key packing.
export const cellKey=(i,j)=>(i+1024)*2048+j+1024;
export const nodeKey=(x,z)=>x*200000+z;
export const keyFor=(x,z)=>nodeKey(Math.round(x*10),Math.round(z*10));

// One collider can belong to both the blocking and walkable indexes.
// Query marks must be unique across all indexes sharing the same records.
let queryId=0;
export class Spatial {
  constructor(){this.cells=new Map()}
  at(i,j) {
    return this.cells.get(cellKey(i,j))||[];
  }
  add(item,x,z,X=x,Z=z) {
    for(let i=Math.floor(x/TILE);i<=Math.floor(X/TILE);i++){
      for(let j=Math.floor(z/TILE);j<=Math.floor(Z/TILE);j++){
        let k=cellKey(i,j),v=this.cells.get(k);
        if(!v)this.cells.set(k,v=[]);
        v.push(item);
      }
    }
  }
  query(x,z,w,h=w){
    let out=[],id=++queryId;
    for(let i=Math.floor((x-w)/TILE);i<=Math.floor((x+w)/TILE);i++){
      for(let j=Math.floor((z-h)/TILE);j<=Math.floor((z+h)/TILE);j++){
        let v=this.cells.get(cellKey(i,j));
        if(v)for(let k=0;k<v.length;k++){
          let obj=v[k];
          // A sampled footstep or flight sweep usually misses nearly every
          // object in a 96 m cell. Only touch dedup marks for actual hits.
          if(obj.minX<=x+w&&obj.maxX>=x-w&&obj.minZ<=z+h&&obj.maxZ>=z-h&&obj._mark!==id){
            obj._mark=id;
            out.push(obj);
          }
        }
      }
    }
    return out;
  }
}

export function inCentre(x,z){
  return x>-458 && x<575 && z>-324 && z<343;
}
export function cityLevel(x,z){
  return Math.hypot((x-260)*.8,z+40);
}
