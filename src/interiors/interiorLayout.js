import {clamp,damp,hash,rng} from '../core/math.js';
import {livery} from '../scenery/retail.js';

const halfTurn=Math.PI,quarter=halfTurn/2;

// One shared plan controls architecture, movement, camera occlusion and the
// map. The street is always behind the player when they cross the threshold.
export function design(s){
  const q=livery(s);
  // Units in a shopping centre can have identical entrance coordinates.
  let seed=q.seed;
  for(const char of s.name+(s.source||s.id||''))seed=hash(seed,char.charCodeAt(0));
  const tag=s.name+' '+(s.cuisine||'');
  const gelato=s.kind==='ice_cream'||/gelat|geladaria/i.test(tag);
  const saga=s.name==='SAGA Cookies';
  const pastry=saga||q.sweet||gelato||/tíbias|pastelaria|frigideiras|bakery|pastry|confeitaria/i.test(tag);
  const brasileira=/^a brasileira$/i.test(s.name),vianna=/café vianna/i.test(tag);
  const cantinho=/frigideiras do cantinho/i.test(tag),bira=/bira dos namorados/i.test(tag);
  const heritage=brasileira||vianna;
  const bakery=s.kind==='bakery'||/padaria|pão quente/i.test(tag);
  const ikea=/restaurante ikea/i.test(tag);
  if(ikea)Object.assign(q,{base:0x175998,accent:0xffda23,ink:0xffffff,font:1});
  if(saga)Object.assign(q,{base:0xad272a,accent:0xffe6ca,ink:0xfff8ec});
  const belga=/taberna belga/i.test(tag);
  const asian=/sushi|ramen|asian|japanese|chinese|thai|wok|japonês/i.test(tag);
  const big=s.kind==='supermarket'&&(!s.compact||q.brand);
  const produce=s.kind==='greengrocer';
  const dish=saga?'cookie':ikea?'almôndegas':gelato?'gelado':/t[íi]bias/i.test(tag)?'tíbias':/frigideira/i.test(tag)?'frigideira':pastry||bakery?'nata':
    /pizza|italian/i.test(tag)?'pizza':/ramen|wok|chinese|thai/i.test(tag)?'massa':asian?'sushi':/taco|mexican|tex-mex/i.test(tag)?'taco':
    /francesinha|taberna belga|camada|lado b/i.test(tag)?'francesinha':
    /burger|mcdonald|degema|bira dos namorados/i.test(tag)?'burger':
    /sopa|soup/i.test(tag)?'sopa':/salad|vitaminas/i.test(tag)?'salada':
    /kebab|sandes|sandwich|brunch/i.test(tag)?'sandes':
    /kfc|chicken|frango|churrasq/i.test(tag)?'frango':q.cafe?'café':q.fast?'burger':seed%2?'bacalhau':'bife';
  const white=dish==='tíbias'||gelato,modern=q.market||q.fast||white||cantinho||ikea;
  return {...q,seed,white,gelato,pastry,bakery,heritage,brasileira,vianna,cantinho,bira,ikea,belga,asian,big,produce,modern,dish,saga,
    wood:saga?0xbe814b:white?0xede4d3:vianna?0xf9eedb:cantinho?0x9f6133:heritage?0x683824:belga?0x8e532e:modern?0xc38d56:asian?0x925439:[0x945335,0x985e37,0x70422b,0xb47c49][seed%4],
    trim:white?0xc9a467:heritage?0xe1b664:modern?0x343b3c:asian?0x382a26:0x522f24,
    wall:white||vianna?0xfff9e9:heritage?0xf9dfaf:modern?0xf6f2e7:asian?0xeed6aa:[0xf8e3c2,0xf7edd5,0xffe6c6][seed%3],
    tile:heritage||!modern&&!bira&&!belga&&!asian&&!saga&&seed%3!==1};
}

// Parametric segment versus a padded rectangular footprint, for a camera
// pivot at the player. A side-on orbit cannot pass through an end cabinet.
function entryDistance(x,z,dx,dz,p,r){
  const x0=p.x0-r,x1=p.x1+r,z0=p.z0-r,z1=p.z1+r;
  if((x<x0&&dx<=0)||(x>x1&&dx>=0)||(z<z0&&dz<=0)||(z>z1&&dz>=0))return 1;
  let lo=0,hi=1;
  if(Math.abs(dx)>.00001){
    const a=(x0-x)/dx,b=(x1-x)/dx;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  if(Math.abs(dz)>.00001){
    const a=(z0-z)/dz,b=(z1-z)/dz;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  return lo<hi?lo:1;
}

export class InteriorSpace {
  constructor(s){
    this.s=s;
    const q=this.style=design(s),r=rng(q.seed);
    const {market,big,cafe,belga,heritage,fast}=q;
    this.height=q.saga?3.59:big?5.1:heritage?4.12:fast?3.79:market?3.53:3.26+r()*.37;
    this.width=q.saga?6.05:big?17.7+2.6*r():market?9.3+1.6*r():belga?9.6:fast?11.2+1.6*r():
      cafe?6.85+r()*1.59+(heritage||q.cantinho?1.12:0):8.35+r()*2.2;
    this.depth=big?19.9+3.6*r():market?13.25+r()*1.8:belga?16.8:fast?12.3+r()*1.91:
      cafe?10.3+2*r()+(heritage||q.cantinho?2:0):11.85+r()*2.85;
    this.parts=[];
    this.people=[];
    this.lights=[];
    this.sizeX=this.width*.5;
    this.sizeZ=this.depth*.5;
    if(market)this.market();
    else this.dining(r);
    this.kiosks=this.parts.filter(p=>p.kind==='kiosk');
    const x=this.counter.x,L=this.sizeZ;
    this.spawn={x,z:L-2.85,a:0};
    this.exit={x,z:L-.67};
  }
  add(kind,x,z,w,d,h,a=0,data={}){
    const W=(Math.abs(Math.sin(a))>.5?d:w)*.5,D=(Math.abs(Math.sin(a))>.5?w:d)*.5;
    const part={kind,x,z,w,d,h,a,x0:x-W,x1:x+W,z0:z-D,z1:z+D,...data};
    this.parts.push(part);
    return part;
  }
  service(x,z,w,a=0,register=0){
    // Local positive z is the customer side. The service strip includes
    // the employees' space, rear cupboards and their equipment.
    const C=Math.cos(a),S=Math.sin(a);
    this.add('service',x+1.21*S,z-1.21*C,w,2.42,1.43,a,{register});
    this.side=Math.sign(a);
    const gap=this.side?1.128:.951;
    this.counter={x:x+C*register-gap*S,z:z+S*register+gap*C,a};
    this.people.push({type:'staff',x:x+C*register+1.14*S,z:z+S*register-1.14*C,a:a+halfTurn});
    if(this.style.big||this.style.fast||this.style.belga){
      const u=register>0?-w*.31:w*.31;
      this.people.push({type:'cook',x:x+C*u+1.24*S,z:z+S*u-1.24*C,a:a+halfTurn+.2});
    }
    for(const u of [-1,0,1])this.lights.push([x+C*u*w*.313+.12*S,z+S*u*w*.313-.12*C]);
  }
  dining(r){
    const q=this.style,{sizeX:W,sizeZ:L}=this,edge=W-.12;
    const side=q.cafe||q.belga||!q.fast&&!q.ikea&&q.seed%3===0;
    const barSide=q.saga||q.white||q.belga||q.heritage||q.cantinho||q.seed%2===0?-1:1;
    let back;
    if(side){
      const l=this.depth-2.2;
      this.service(barSide*(edge-2.42),-.89,l,barSide*quarter,barSide*(-L*.336+.89));
      back=-L+.44;
      this.add('plant',barSide*(W-.71),L-.82,.71,.71,1.42);
      if(q.cantinho){
        this.dig={left:-.911,right:1.04,back:-L+2.331,front:L-1.849};
        for(let i=0;i<8;i++){
          const z=(i+.5)*l/8-L+.263;
          if(Math.abs(z-this.counter.z)>1.021)this.add('stool',-W+3.031,z,.401,.401,1.071,quarter);
        }
      }
    }else{
      this.service(0,-L+2.55,Math.min(this.width-.31,q.fast?9.57:7.96));
      back=-L+3.69;
      for(const sign of [-1,1])if(W>4.68)this.add('plant',sign*(W-.61),-L+3.08,.68,.68,1.74);
    }
    let seated=0;
    for(const sign of [-1,1]){
      if(side&&sign===barSide)continue;
      const front=L-(q.fast?3.43:q.brasileira?2.176:1.04),length=front-back;
      const rows=Math.max(2,Math.floor(length/(q.belga?2.36:2.41)));
      const booth=q.fast||q.vianna||q.seed%3===2&&!q.heritage&&!q.white&&!q.bira&&!q.cantinho&&!q.saga;
      const seats=q.cafe&&!q.heritage?1:2;
      const x=sign*(W-(q.belga?1.566:seats===1?1.16:1.46));
      for(let j=0;j<rows;j++){
        const z=back+(j+.5)*length/rows;
        const guests=(seated===0&&j===0||seated<3&&r()<.32)?(q.cafe?1:2):0;
        this.add('table',x,z,seats===1?.92:1.59,1.94,guests?1.38:booth?1.094:.99,0,
          {booth,seats,guests,sign,decor:r(),round:q.saga||!booth&&seats===1&&!q.white&&q.seed%2===0});
        if(guests){
          for(let k=0;k<guests;k++)this.people.push({type:'guest',x:x+(seats===1?0:sign*.31),z:z+(k===0?-.64:.64),a:k===0?halfTurn:0});
          seated++;
        }
        this.lights.push([x,z]);
        if(q.belga){
          this.add('table',.663,z,1.59,1.94,.991,0,{booth:false,seats:2,guests:0,sign:-1,decor:r(),round:false});
        }
      }
      if(q.fast){
        this.add('kiosk',sign*2.16,L-3.19,.67,.57,1.94);
        this.add('bin',sign*(W-.56),L-1.83,1.32,.68,1.37,sign*quarter);
      }
      if(q.brasileira)this.add('roaster',sign*(W-1.318),L-1.123,1.613,1.218,2.053,quarter);
      else if(!q.white)this.add('plant',sign*(W-.74),L-.63,.68,.68,1.53);
    }
  }
  market(){
    const {sizeX:W,sizeZ:L,style:q}=this;
    const back=-L+4.61,end=L-(q.big?4.66:3.22);
    const shelves=q.big?2:1,span=q.big?6.75:Math.min(6.6,this.width-2.74);
    this.service(0,-L+2.53,span);
    for(const sign of [-1,1]){
      if(q.big){
        const w=W-span*.5-.4;
        this.add('cold',sign*(W-.22-w*.5),-L+.61,w,.92,2.32,0,{side:sign});
      }
      const d=this.depth-(q.big?3.32:4.63);
      this.add('cold',sign*(W-.58),q.big?-.23:.94,d,.83,2.28,sign*quarter,{side:sign});
      for(let j=0;j<shelves;j++){
        const x=sign*(q.big?2.06+j*3.23:1.99),fruit=j===0&&sign===-1||q.produce;
        const n=q.big?2:1;
        const length=(end-back-(n-1)*1.58)/n;
        for(let k=0;k<n;k++){
          const z=back+length*.5+k*(length+1.58),fresh=fruit&&(!q.big||k===1);
          this.add(fresh?'produce':'aisle',x,z,1.14,length,fresh?1.842:1.77,0,{side:sign,lane:j,number:j+(sign>0?3:1),section:k});
        }
      }
      if(q.big){
        this.add('carts',sign*(W-2.28),L-1.76,1.89,2.23,1.04);
        this.add(sign>0?'produce':'special',sign*3.24,L-2.2,1.38,1.79,1.23);
      }else this.add(sign>0?'baskets':'plant',sign*(W-1.66),L-1.12,.77,.71,1.08);
      this.lights.push([sign*2.12,-L*.38],[sign*2.12,L*.42]);
    }
  }
  move(x,z,dx,dz,r=.31){
    const X=this.sizeX-.115-r,Z=this.sizeZ-.115-r;
    if(!dx&&!dz){
      // A restored save can predate an interior or a change to its layout.
      x=clamp(x,-X,X);z=clamp(z,-Z,Z);
      if(!Number.isFinite(x+z)||this.parts.some(p=>Math.hypot(x-clamp(x,p.x0,p.x1),z-clamp(z,p.z0,p.z1))<r-1e-6))
        return {x:this.spawn.x,z:this.spawn.z};
      return {x,z};
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/Math.max(r*.5,.1)));
    // Intersect each motion axis with the rounded corners of the cabinet
    // inflated by the player's radius. Sweeping from the last free point
    // prevents being pushed through a narrow gap between a seat and a wall.
    const sweep=(start,across,delta,limit,low,high,left,right)=>{
      let end=clamp(start+delta,-limit,limit);
      for(const p of this.parts){
        const d=Math.max(0,p[left]-across,across-p[right]);
        if(d>=r-1e-9)continue;
        const reach=Math.sqrt(r*r-d*d);
        const a=p[low]-reach,b=p[high]+reach;
        if(start<=a+1e-8&&end>a)end=a;
        if(start>=b-1e-8&&end<b)end=b;
      }
      return end;
    };
    for(let i=0;i<steps;i++){
      x=sweep(x,z,dx/steps,X,'x0','x1','z0','z1');
      z=sweep(z,x,dz/steps,Z,'z0','z1','x0','x1');
    }
    return {x,z};
  }
  camera(camera,player,yaw,pitch,mode=0,zoom=1,dt=0,snap=false){
    const first=mode===1,far=mode===2;
    const fov=clamp((first?67:far?68:63)+Math.max(0,1-camera.aspect)*26,56,85);
    if(Math.abs(camera.fov-fov)>.01||camera.near!==.065){
      camera.near=.065;
      camera.fov=fov;camera.updateProjectionMatrix();
    }
    const {x,z}=player,c=Math.cos(yaw),s=Math.sin(yaw);
    const rise=player.jump||0;
    if(first){
      camera.position.set(x+s*.071,1.656+rise,z-c*.071);
      camera.rotation.set(pitch,-yaw,0,'YXZ');
      this.boom=null;
      return false;
    }
    const distance=(far?4.439:3.268)*zoom;
    const d=distance*Math.cos(pitch),shoulder=(this.side||1)*.651*Math.min(1,camera.aspect);
    const dx=-s*d+c*shoulder,dz=c*d+s*shoulder;
    const X=this.sizeX-.347,Z=this.sizeZ-.347;
    let limit=Math.min(1,dx===0?1:((dx>0?X:-X)-x)/dx,dz===0?1:((dz>0?Z:-Z)-z)/dz);
    const pivot=1.487+rise*.74,dy=.116-Math.sin(pitch)*distance;
    for(const p of this.parts){
      const h=p.kind==='service'?2.43:p.h;
      if(h+.197<pivot+Math.min(0,dy))continue;
      const t=entryDistance(x,z,dx,dz,p,.156);
      if(t<limit&&pivot+Math.min(dy*t,dy*limit)<h+.197)limit=t;
    }
    limit=clamp(limit,0,1);
    this.boom=snap||this.boom==null||limit<this.boom?limit:damp(this.boom,limit,9.53,dt);
    const f=this.boom,visible=f*d>.847;
    if(!visible){
      camera.position.set(x,1.655+rise,z);
    }else{
      const height=clamp(pivot+dy*f,.441,this.height-.322);
      camera.position.set(x+dx*f,height,z+dz*f);
      pitch=Math.atan2(pivot-height,d*f);
    }
    camera.rotation.set(pitch,-yaw,0,'YXZ');
    return visible;
  }
  map(ctx){
    const X=this.sizeX,Z=this.sizeZ;
    ctx.save();
    ctx.fillStyle='#445152';
    ctx.fillRect(-X,-Z,this.width,this.depth);
    ctx.strokeStyle='#e3d6bc';ctx.lineWidth=.165;
    ctx.strokeRect(-X,-Z,this.width,this.depth);
    for(const p of this.parts){
      ctx.fillStyle=p.kind==='service'?'#c08853':p.kind==='produce'||p.kind==='plant'?'#90b586':'#899699';
      ctx.fillRect(p.x0,p.z0,p.x1-p.x0,p.z1-p.z0);
    }
    ctx.fillStyle='#9dded2';
    ctx.fillRect(this.exit.x-.98,Z-.13,1.96,.28);
    ctx.restore();
  }
}
