import {S} from '../../render/surfaces.js';
import {tint} from '../../render/geometry.js';

// The city has a raised pavement at each doorway. Connect isolated aprons
// to the mapped access path or carriageway with a separate run of setts.
// The longitudinal samples follow the slope of the corresponding plot.
const courts={
  n6900349856:[[-7.55,7.77,.17,4.403],[-1.714,1.714,4.403,10.48,2.38]],
  n6900425785:[[-9.39,7.171,.16,5.879]],
  n6900425802:[[-29.228,13.118,.149,5.252]],
  n6900425803:[[-9.881,9.78,.06,4.615]],
  w146230020:[[-14.881,15.657,.157,7.133]],
  w146539428:[[-41.624,28.801,.107,6.965],[-5.21,5.214,6.965,13.177,.495]],
  w159144310:[[-16.212,5.453,.165,10.248]],
  w1445749732:[[-7.874,5.34,.067,4.614],[-7.874,-2.613,4.614,12.775]],
};
export function arrival(b,w,f){
  const sections=courts[f.s.id];
  if(!sections)return;
  const {s,y}=f;
  const modern=s.id.startsWith('w'),motel=s.type==='motel';
  const skin=modern?(motel?S.asphalt:S.interlock):S.graniteFloor;
  const tone=modern?(motel?0x67696b:0xc2bdb4):0xc4bcb0;
  b.in(s.tx,y,s.tz,s.a,()=>{
    const point=(u,v)=>{
      const [x,,z]=b.xyz(u,0,v);
      return [u,w.height(x,z)-y+.041,v];
    };
    const lower=([x,h,z])=>[x,h-.174,z];
    const side=(a,c)=>b.face(a,c,lower(c),lower(a),0x72685b);
    const scale=motel?.261:.53;
    const floor=(a,c,d,e,border)=>{
      const uv=[];
      for(const p of [a,c,d,e])uv.push(p[0]*scale,p[2]*scale);
      b.face(a,c,d,e,border?tint(tone,.734):tone,border?S.granite:skin,uv);
    };
    for(const [x0,x1,z0,z1,offset=0] of sections){
      const nx=Math.ceil((x1-x0)/1.44),nz=Math.ceil((z1-z0)/1.277);
      const xs=[x0];
      for(let i=0;i<=nx;i++)xs.push(x0+.148+(x1-x0-.296)*i/nx);
      xs.push(x1);
      const row=t=>xs.map(u=>point(u+offset*t,z0+(z1-z0)*t));
      let back=row(0);
      for(let j=1;j<=nz;j++){
        const front=row(j/nz);
        for(let i=1;i<xs.length;i++){
          floor(front[i-1],front[i],back[i],back[i-1],i===1||i===xs.length-1);
          if(j===nz)side(front[i-1],front[i]);
          if(j===1)side(back[i],back[i-1]);
        }
        side(back[0],front[0]);side(front.at(-1),back.at(-1));
        back=front;
      }
    }
  });
}
