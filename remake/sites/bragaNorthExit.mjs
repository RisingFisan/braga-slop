// Braga Parque's upper-floor north entrance. Anchors are from the original:
// src/world/sites/bragaParque.js perimeter() cuts edge 9 (vertices 9–10)
// from u=59 to u=65, parqueMove() changes level at |u-62|<3.05, and
// parqueGrade() raises the exterior landing to base+rise-.13 before ramping
// down over 11 m. src/landmarks/shopping.js bragaParque() places the 6 m
// portal at u=62, v=-197.3 with side glazing and a central 2.48 m opening.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const smooth=t=>t*t*(3-2*t)

export const northExit=Object.freeze({
  mall:'bragaparque',
  building:1415223190,
  level:1,
  edge:9,
  u:62,
  v:-197.3,
  width:6,
  half:3,
  doorHeight:3.9,
  jamb:1.24,
  threshold:.13,
  ramp:11,
  flatHalf:5,
  fadeHalf:16,
  fromV:-190,
  flatEnd:-199,
  // Snapshot ring edge 9 endpoints in the mall plan frame.
  edgeLine:[27.932195883969378,-197.6471149121574,79.36984476949597,-197.10096737780384]
})

// Match the unit frame in src/malls.ts: site origin plus plan.origin and
// site.angle plus plan.rotation. `at(u,v)` returns world [x,z].
export function mallPlanFrame(site,plan={}){
  const [du,dv]=plan.origin??[0,0]
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const x=site.x+c*du-s*dv,z=site.z+s*du+c*dv
  const angle=site.angle+(plan.rotation??0),cs=Math.cos(angle),sn=Math.sin(angle)
  return {
    x,z,angle,
    at:(u,v)=>[x+u*cs-v*sn,z+u*sn+v*cs],
    local:(wx,wz)=>{const dx=wx-x,dz=wz-z;return [dx*cs+dz*sn,dz*cs-dx*sn]}
  }
}

export function northExitEdge(){
  const [au,av,bu,bv]=northExit.edgeLine
  const v=u=>av+(u-au)*(bv-av)/(bu-au)
  return {
    a:[au,av],b:[bu,bv],length:Math.hypot(bu-au,bv-av),
    start:[northExit.u-northExit.half,v(northExit.u-northExit.half)],
    end:[northExit.u+northExit.half,v(northExit.u+northExit.half)],
    centre:[northExit.u,v(northExit.u)]
  }
}

// Local x offset and half-width in modernkit.frontage() for a positive-area
// Braga Parque outer ring, whose frontage edge runs opposite the ring edge.
export function northExitFrontage(w){
  const [au,,bu]=northExit.edgeLine
  return {x:w*(.5-(northExit.u-au)/(bu-au)),half:w*.5*northExit.width/(bu-au)}
}

export function northExitGradeLocal(u,v,natural,upper){
  if(!(v<northExit.fromV&&Math.abs(u-northExit.u)<northExit.fadeHalf)) return natural
  const d=Math.max(-v+northExit.flatEnd,Math.abs(u-northExit.u)-northExit.flatHalf)
  if(d>=northExit.ramp) return natural
  const t=smooth(clamp(d/northExit.ramp,0,1))
  const landing=upper-northExit.threshold
  return landing+(natural-landing)*t
}

// Fit the raised exterior landing and its grade transition to a terrain grid.
export function applyNorthExitGrade(grid,{west,north,step,columns,rows},site,plan,upper){
  const frame=mallPlanFrame(site,plan)
  const minU=northExit.u-northExit.fadeHalf-1,maxU=northExit.u+northExit.fadeHalf+1
  const minV=northExit.flatEnd-northExit.ramp-1,maxV=northExit.fromV+1
  const corners=[[minU,minV],[maxU,minV],[minU,maxV],[maxU,maxV]].map(([u,v])=>frame.at(u,v))
  const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1])
  const left=Math.max(0,Math.ceil((Math.min(...xs)-west)/step))
  const right=Math.min(columns-1,Math.floor((Math.max(...xs)-west)/step))
  const top=Math.max(0,Math.ceil((Math.min(...zs)-north)/step))
  const bottom=Math.min(rows-1,Math.floor((Math.max(...zs)-north)/step))
  for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++){
    const idx=j*columns+i,x=west+i*step,z=north+j*step
    const [u,v]=frame.local(x,z)
    grid[idx]=northExitGradeLocal(u,v,grid[idx],upper)
  }
  return grid
}

export function northExitFloor(site,plan,floor){
  return floor(site.x,site.z)+plan.sill+plan.rise*northExit.level
}
