export function shape(ring){
  let max=0,c=1,s=0;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const u=ring[i]-ring[j],v=ring[i+1]-ring[j+1],D=u*u+v*v;
    if(D>max){max=D;c=u/Math.sqrt(D);s=v/Math.sqrt(D)}
  }
  let x=1e5,z=1e5,X=-1e5,Z=-1e5;
  for(let i=0;i<ring.length;i+=2){
    let u=ring[i]*c+ring[i+1]*s,v=ring[i+1]*c-ring[i]*s;
    x=Math.min(x,u);X=Math.max(X,u);z=Math.min(z,v);Z=Math.max(Z,v);
  }
  let width=(X-x)*.936,depth=(Z-z)*.923;
  const yaw=Math.atan2(s,c);
  let u=(x+X)/2,v=(z+Z)/2;
  return [u*c-v*s,u*s+v*c,width,depth,yaw];
}

// Transfer a copy of the horizontal outlines only. The city still owns its
// original collision and façade data while textures are being prepared.
export function prepareFootprints(buildings){
  if(typeof Worker==='undefined')return null;
  let worker,url;
  try{
    const code='const shape='+shape.toString()+';onmessage=({data:{points,ends}})=>{'+
      'const result=new Float64Array(ends.length*5);let start=0;'+
      'for(let i=0;i<ends.length;i++){const end=ends[i];'+
      'if(end>start)result.set(shape(points.subarray(start,end)),5*i);start=end;}'+
      'postMessage(result,[result.buffer]);}';
    url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    worker=new Worker(url);
    const ends=new Uint32Array(buildings.length);
    let count=0;
    for(let i=0;i<ends.length;i++){
      const b=buildings[i];
      if(b.size>=4.2&&b.type!==7&&b.height>=2.25)count+=b.rings[0].length;
      ends[i]=count;
    }
    const points=new Float64Array(count);
    for(let i=0,start=0;i<ends.length;i++){
      if(ends[i]>start)points.set(buildings[i].rings[0],start);
      start=ends[i];
    }
    return new Promise(resolve=>{
      const finish=result=>{
        clearTimeout(timeout);worker.terminate();URL.revokeObjectURL(url);resolve(result);
      };
      const timeout=setTimeout(()=>finish(null),8000);
      worker.onmessage=e=>finish(e.data);
      worker.onerror=e=>{e.preventDefault();finish(null)};
      try{worker.postMessage({points,ends},[points.buffer,ends.buffer])}catch{finish(null)}
    });
  }catch{
    worker?.terminate();if(url)URL.revokeObjectURL(url);
    return null;
  }
}
