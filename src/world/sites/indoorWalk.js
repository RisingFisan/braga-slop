// Rasterise the same oriented rectangles used by pedestrian collisions.
// Each mall supplies its local grid transform, landings and floor codes.
export function markWalls(walls,barriers,index){
  for(const [l,u,v,a,x,z] of barriers){
    const c=Math.cos(a),s=Math.sin(a),r=x+.42,d=z+.42;
    const h=Math.abs(c)*r+Math.abs(s)*d,k=Math.abs(s)*r+Math.abs(c)*d;
    for(let i=Math.ceil(2*(u-h));i<=2*(u+h);i++)for(let j=Math.ceil(2*(v-k));j<=2*(v+k);j++){
      const dx=i/2-u,dz=j/2-v;
      if(Math.abs(dx*c+dz*s)<r&&Math.abs(dz*c-dx*s)<d)walls[index(i/2,j/2,l)]=1;
    }
  }
}

// Keep the endpoint search on the same floor and inside the row boundaries.
export function snapCell(origin,walls,width,size,visible){
  const column=origin%width,cell=origin%size;
  for(let d=0;d<=3;d++)for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){
    if(column+i<0||column+i>=width||cell+j*width<0||cell+j*width>=size)continue;
    const at=origin+j*width+i;
    if(!walls[at]&&visible(at))return at;
  }
  return origin;
}

export function indoorWalk(router,a,b,{walls,links},width,size,position,snap){
  const clear=(p,q)=>router.lineClear(p,q,.36,Infinity);
  const start=snap(a),end=snap(b);
  if(start<0||start>=walls.length||end<0||end>=walls.length)return router.unblock([a,b],false);
  const unseen=-2; // -1 terminates the path, and zero is a valid cell.
  const queue=new Int32Array(walls.length),parent=new Int32Array(walls.length).fill(unseen);
  let head=0,tail=0;
  const add=(i,from)=>{
    if(i>=0&&i<walls.length&&!walls[i]&&parent[i]===unseen){
      parent[i]=from;queue[tail++]=i;
    }
  };
  parent[start]=-1;queue[tail++]=start;
  while(head<tail&&parent[end]===unseen){
    const i=queue[head++];
    const column=i%width,cell=i%size;
    if(column<width-1)add(i+1,i);
    if(column>0)add(i-1,i);
    if(cell<size-width)add(i+width,i);
    if(cell>=width)add(i-width,i);
    if(links.has(i))add(links.get(i),i);
  }
  if(parent[end]===unseen)return router.unblock([a,b],false);
  // Keep the landings and turns, then remove redundant turns on sightlines.
  const turns=[b];
  for(let i=end,prev=-1;i!==-1;prev=i,i=parent[i]){
    if(i===start||i===end||prev-i!==i-parent[i])turns.push(position(i));
  }
  const path=[a];
  for(let i=turns.length-1;i>=0;i--){
    const p=path.at(-1);
    while(i>0&&turns[i].level===p.level&&turns[i-1].level===p.level&&clear(p,turns[i-1]))i--;
    path.push(turns[i]);
  }
  return path;
}
