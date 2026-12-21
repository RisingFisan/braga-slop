// Hall coordinates. The white stair climbs from the garden side towards
// reception. The cross-landing is above a walkable ground-floor aisle.
export const meetingLevel=-7;
export const meetingDeck=2.7;
export const meetingStair={x:19.5,half:1.04,start:-2.04,end:2.6,count:16};
const {x,half,start,end,count}=meetingStair;
export const meetingRise=z=>meetingDeck*Math.min(count,Math.max(0,Math.ceil((z-start)*count/(end-start))))/count;
export const onMeetingStair=(u,v)=>Math.abs(u-x)<half&&v>=start-.65&&v<end;
export const onMeetingDeck=(u,v)=>onMeetingStair(u,v)||u>=9.25&&u<=29.6&&v>=-.25&&v<=5&&(v>=end||u<=16.75||u>=22.25);
export const meetingWalls=[
  [9.25,2.375,.24,5.25],[29.6,2.375,.24,5.25],[19.425,5,20.35,.24],
  [13,-.25,7.5,.24],[25.925,-.25,7.35,.24]
];
export const meetingRails=[];
for(const s of [-1,1]){
  const jamb=x+s*2.75,edge=x+s*half;
  meetingWalls.push([jamb,1.475,.24,3.45],[jamb,4.7,.24,.6]);
  meetingRails.push([(jamb+edge)/2,end,2.75-half,.24]);
}
// Tall guard panes keep the chase camera from passing through the treads.
export const flightSides=[-1,1].map(s=>[x+s*half,(start-.65+end)/2,.24,end-start+.65]);
export const stairBlock=[x,start+1.79,half*2,3.58];
export const upperMeetingExit=(u,v)=>{
  const path=[];
  if(u<16.75||u>22.25){
    const left=u<16.75,aisle=left?15.6:23.38;
    if(left?u<14.94:u>24.06){
      const row=v<2.375?.45:4.29;
      path.push([u,row],[aisle,row]);
    }
    path.push([aisle,3.8]);
  }
  if(v>=end||u<16.75||u>22.25)path.push([x,3.8]);
  path.push([x,start-1.16]);
  return path;
};
