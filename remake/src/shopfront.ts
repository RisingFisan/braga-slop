// Local metres along a frontage, centred on its midpoint. Positive is right
// when viewed from the street. Step depths extend out towards the pavement.
export type EntranceOptions={door?:number;offset?:number;steps?:number}
const halfDoor=(c:EntranceOptions)=>(c.door??2)/2
export const rise=.14, tread=.34
export function entrance<T extends {y:number}>(base:T,{door=2,offset=0,steps=0}:EntranceOptions){
  return {...base,door,offset,steps,y:base.y+steps*rise}
}

export function frontage(c:EntranceOptions,w:number){
  const centre=c.offset??0,left=centre-halfDoor(c),right=centre+halfDoor(c)
  return {left,right,bays:[[-w,left],[right,w]] as const}
}


export function stairHeight(c:EntranceOptions & {y:number},u:number,v:number,ground:number){
  const down=Math.floor(-v/tread)
  return down<(c.steps??0)&&Math.abs(u-(c.offset??0))<=halfDoor(c)?c.y-down*rise:ground
}

type Box=(colour:number,x:number,y:number,z:number,width:number,height:number,depth:number)=>void
export function shopfront(c:EntranceOptions,w:number,reveal:number,box:Box,
  {dark,cream,pine,jade}:{dark:number;cream:number;pine:number;jade:number}){
  const {bays}=frontage(c,w)
  for(const [left,right] of bays){
    const x=(left+right)/2,width=right-left,extra=(c.steps??0)*rise
    box(dark,x,.24-extra/2,reveal/2-.02,width,.78+extra,reveal+.04)
    box(cream,x,.64,.08,width,.07,.39)
    for(const u of [left+.09,right-.09]) box(pine,u,1.36,.06,.18,2.8,.28)
    for(const u of [.25,.75]) box(pine,left+u*width,1.72,.085,.055,2.13,.08)
    box(pine,x,2.36,.085,width-.33,.065,.08)
    box(jade,x,.32,-.05,width-.5,.4,.04)
    box(pine,x,.32,-.08,width-.61,.31,.035)
  }
  for(let i=0;i<(c.steps??0);i++){
    const height=((c.steps??0)-i)*rise+.16
    box(0xbcb4a5,c.offset??0,-i*rise-height/2,-(i+.5)*tread,2*halfDoor(c),height,tread)
  }
}
