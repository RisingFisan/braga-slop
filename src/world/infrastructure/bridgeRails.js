// The same spans drive the top beams and pedestrian movement. A deck can
// sit almost flush with the ground and still have a full-height railing.
export function bridgeRails(s){
  const {a,b,route}=s;
  if(route.tunnel||route.liberdadeDeck||s.surfaceApproach)return null;
  const rustic=route.road.meta?.[2]==='park';
  const approach=a.s<0||b.s>route.length;
  if(!rustic&&approach&&Math.max(a.delta,b.delta)<.42)return null;
  const inset=rustic?.076:.108,height=rustic?1.035:1.076;
  const end=(p,u)=>[p.x+p.rx*u,p.h+height+u*(p.bank??0),p.z+p.rz*u];
  const span=sign=>{
    const u=(a.half-inset)*sign,v=(b.half-inset)*sign;
    return {u,v,from:end(a,u),to:end(b,v)};
  };
  // The extrapolated approach can overlap a mapped pedestrian crossing.
  const junction=approach||!route.walk&&(s.start||s.end);
  return {[-1]:span(-1),1:span(1),inset,junction};
}
