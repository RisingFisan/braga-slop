// Local u crosses the avenue eastwards. t runs downhill from the theatre.
const cs=.913721,sn=.406361;
export const axis=-Math.atan2(sn,cs);
export const xy=(u,t)=>[229.74+cs*u+sn*t,cs*t-sn*u];
export const at=(x,z)=>[cs*(x-229.74)-sn*z,sn*(x-229.74)+cs*z];

// The gabled shop beside the theatre has a single shallow stone threshold.
export function primorStep(w){
  const p=w.byId.get(146339335)?.rings[0];
  if(!p)return;
  const x=(p[0]+p[2])/2,z=(p[1]+p[3])/2,a=Math.atan2(p[1]-p[3],p[0]-p[2]);
  const c=Math.cos(a),s=Math.sin(a),depth=1.02,width=3.92,rise=.108;
  const base=w.floor(x-s*(depth+.02),z+c*(depth+.02),null);
  return {x,z,c,s,depth,width,base,rise};
}

export function primorFloor(f,x,z){
  const dx=x-f.x,dz=z-f.z,d=dz*f.c-dx*f.s;
  if(d>=0&&d<=f.depth&&Math.abs(dx*f.c+dz*f.s)<=f.width/2)return f.base+f.rise;
}

// The packed centre line cuts through the eastern flowerbeds. Keep the
// junction shared with the cross walk and return to the original end nodes.
export function gardenPath(p){
  if(p[2]!==265.6||p[3]!==80.3)return;
  const junction=xy(-1.42,87.94);
  if(p[0]===255.5&&p[1]===84.1)p.splice(2,2,...junction);
  if(p[0]===278.5&&p[1]===108.6)
    p.splice(2,2,...xy(-1.42,109.5),...junction,...xy(-1.42,67.3));
}

// The return on Rua Doutor Gonçalo Sampaio is a separate, unnumbered
// outline. Measure each flight from its own door on the sloping lane.
export function circoReturn(w){
  const wing=w.buildings.query(216.85,50.4,1).find(h=>
    !h.id&&Math.abs(h.x-216.85)<.1&&Math.abs(h.z-50.4)<.1);
  if(!wing)return;
  const p=wing.rings[0],flights=[];
  for(const [i,count,doors] of [[10,1,1],[12,3,1],[14,3,2]]){
    const dx=p[i-2]-p[i],dz=p[i-1]-p[i+1],length=Math.hypot(dx,dz);
    const c=dx/length,s=dz/length,tread=.34,rise=.147,landing=i===10?.43:.26;
    for(let k=0;k<doors;k++){
      const t=(k+.5)/doors,x=p[i]+dx*t,z=p[i+1]+dz*t;
      // The avenue sill meets the raised precinct, the side doors meet
      // the lower lane. Sample the finished paving beyond the first riser.
      const depth=count*tread+landing+.02;
      const base=w.floor(x-s*depth,z+c*depth,null);
      flights.push({x,z,c,s,base,count,tread,landing,rise,width:3.12});
    }
  }
  return {wing,flights};
}

export function circoFloor(returnWing,x,z){
  for(const f of returnWing.flights){
    const dx=x-f.x,dz=z-f.z,d=dz*f.c-dx*f.s;
    if(d>=0&&d<f.count*f.tread+f.landing&&Math.abs(dx*f.c+dz*f.s)<=f.width/2)
      return f.base+(f.count-Math.floor(Math.max(0,d-f.landing)/f.tread))*f.rise;
  }
}
