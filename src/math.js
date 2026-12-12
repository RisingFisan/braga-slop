export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mix = (a,b,t) => a+(b-a)*t;
export const smooth = t => t*t*(3-2*t);
export const smoothstep = (a,b,t) => smooth(clamp((t-a)/(b-a),0,1));
export const approach = (a,b,amount) => a+clamp(b-a,-amount,amount);
export const damp = (a,b,rate,dt) => mix(a,b,1-Math.exp(-rate*dt));
export const angDif = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const angDamp = (a,b,rate,dt) => a+angDif(a,b)*(1-Math.exp(-rate*dt));
export const dist2 = (x,z,a,b) => (x-a)*(x-a)+(z-b)*(z-b);
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const mod = (x,n) => ((x%n)+n)%n;
export const heading = (dx,dz) => Math.atan2(dx,-dz); // clockwise, north = 0
export const forward = a => [Math.sin(a),-Math.cos(a)];
export const metres = n => n<999.5 ? Math.round(n)+' m' : (n/1000).toFixed(1)+' km';
export const money = n => '€'+Math.round(n).toLocaleString('en-GB');
export function rng(seed) {
  let s=seed|0;
  return function() {
    s=(s+0x6D2B79F5)|0;
    let t=Math.imul(s^(s>>>15),1|s);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
export function hash(x,z=0) {
  let h=(Math.imul(x|0,374761393)+Math.imul(z|0,668265263))|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0);
}
export const choose=(r,a)=>a[Math.floor(r()*a.length)];
export function pointInRing(x,z,p) {
  let inside=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if(((p[i+1]>z)!=(p[j+1]>z)) && x<((p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i]))inside=!inside;
  }
  return inside;
}
export function inside(x,z,rings) {
  if(!pointInRing(x,z,rings[0]))return false;
  for(let i=1;i<rings.length;i++) if(pointInRing(x,z,rings[i]))return false;
  return true;
}
export function nearest(x,z,ax,az,bx,bz) {
  let dx=bx-ax,dz=bz-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
  return {x:ax+t*dx,z:az+t*dz,t};
}
export function dSegment2(x,z,ax,az,bx,bz) {
  let dx=bx-ax,dz=bz-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
  return dist2(x,z,ax+dx*t,az+dz*t);
}
export function extents(p) {
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(let i=0;i<p.length;i+=2){
    const x=p[i],z=p[i+1];
    if(x<minX)minX=x;
    if(x>maxX)maxX=x;
    if(z<minZ)minZ=z;
    if(z>maxZ)maxZ=z;
  }
  return {minX,minZ,maxX,maxZ,x:(minX+maxX)/2,z:(minZ+maxZ)/2};
}
export function rect(x,z,w,d,a) {
  let X=Math.cos(a),Z=Math.sin(a);
  const p=[];
  for(let i of [-1,1]) for(let j of [-i,i])p.push(x+X*w*i*.5-Z*d*j*.5,z+Z*w*i*.5+X*d*j*.5);
  return p;
}
export function frame(x,z,angle) {
  let c=Math.cos(angle),s=Math.sin(angle);
  return (u,v)=>[x+u*c-v*s,z+u*s+v*c];
}
export const speedText=v=>Math.round(Math.abs(v)*3.6);

