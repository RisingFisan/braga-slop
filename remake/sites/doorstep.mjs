import {level} from '../dist/sidewalk.js'

// Building packets can arrive before the adjacent paving cell. Allow the
// full undropped kerb wherever flags reach a door, even at a partial edge.
export const pavingRise=level(0,0,[])

// Local metres in the current Batch frame. Sample both lips and the returns
// so the level stone clears a crossfall and its base meets the low corner.
export function footing(b,floor,x,width,back,front){
  let low=Infinity,high=-Infinity
  const across=Math.ceil(width/.1),along=Math.ceil((front-back)/.1)
  function sample(u,v){
    const [X,Y,Z]=b.xyz(u,0,v),h=floor(X,Z)-Y
    low=Math.min(low,h)
    high=Math.max(high,h)
  }
  for(let i=0;i<=across;i++){
    const u=x+width*(i/across-.5)
    sample(u,back)
    if(front!==back) sample(u,front)
  }
  for(let i=1;i<along;i++){
    const v=back+(front-back)*i/along
    sample(x-width/2,v)
    sample(x+width/2,v)
  }
  return {bottom:low-.15,high}
}
