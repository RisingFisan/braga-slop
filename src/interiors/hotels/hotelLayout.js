import {tint} from '../../render/geometry.js';
import {damp,hash,smoothstep} from '../../core/math.js';
import {InteriorSpace} from '../interiorLayout.js';
import {chrome} from '../interiorObjects.js';

const PI=Math.PI,Q=PI/2;
// Half-width and depth, window wall, bedroom threshold and reception wall.
export const X=9.9,Z=9.63,N=-Z,F=-1.57,A=1.164;
const borders=[-X,-3.91,2.22,X];
export const white=0xfffcf6,ink=0x202c33,stone=0xb9ac9c,brass=0xc9a160;
export const css=c=>'#'+c.toString(16).padStart(6,'0');

// A playable wing, with local design cues rather than a reconstruction of
// the private floor plan. Vila Galé preserves vaults in the old São Marcos
// hospital. The hotels on Monte do Bom Jesus look onto the wooded hill.
function theme(s){
  const name=s.name||'Braga',id=String(s.source||s.id||'');
  let seed=127;
  for(const c of name+id)seed=hash(seed,c.charCodeAt(0));
  const palace=/vila gal[eé]|collection braga/i.test(name)||['n7010497154','r17978905'].includes(id);
  const park=/bom jesus|do (templo|elevador|lago|parque)|templo hotel/i.test(name)||
    ['n6900349856','n6900425785','n6900425802','n6900425803'].includes(id);
  const bracara=/bracara augusta/i.test(name)||id==='n2195511272';
  const melia=/meli[aá]/i.test(name)||id==='w1445749732';
  const moon=/moon.*sun/i.test(name),mercure=/mercure/i.test(name);
  const station=/esta[cç][aã]o|station/i.test(name);
  const compact=/ibis|basic|budget|b&b/i.test(name),inside=/innside/i.test(name);
  const chain=compact||melia||mercure||/innside|holiday inn|moxy|inn hotel/i.test(name);
  const heritage=palace||park||bracara||!chain&&!moon&&(station||/port[aã]|l[óo]ios|casa|charme|dona|pa[cç]o/i.test(name)||seed%3===0);
  const base=palace?0x733330:melia?0x184653:park?0x245044:bracara?0x233d61:mercure?0x582e51:
    /ibis/i.test(name)?0xa52d35:/holiday/i.test(name)?0x277349:moon?0x222944:
    station?0x234461:inside?0x243337:[0x344c60,0x29615d,0x833933,0x4c3b4b,0x33474c][seed%5];
  const wood=heritage?0x834c30:melia?0x553832:compact?0xc08d60:moon?0x714431:inside?0x93664d:0xa97449;
  return {name,seed,base,wood,palace,park,bracara,melia,station,moon,inside,compact,heritage,
    modern:!heritage,accent:compact?0xf9dcc4:melia?0xade2d5:0xedc27c,
    trim:heritage?0x512f25:ink,wall:palace?0xffefcf:heritage?0xf8ebd3:0xf5f2e8,
    tile:heritage||mercure||moon,font:heritage?2:1,metal:compact?chrome:brass,
    palette:park?[0x426876,0xa45c38,0x36594a]:moon?[0x313d6d,0x93492b,0x6a364b]:
      melia?[0x345268,0x835148,0x17635d]:[0x315583,0xb46238,0x275953]};
}

function clearance(door,p){
  const dx=Math.abs(p.x-door.x),dz=Math.abs(p.z-door.z);
  // Sensing on each side starts early enough even when sprinting. A
  // minimum safe gap also covers restoring a save in the threshold.
  return Math.max(dz,dx-.21);
}

export class HotelPlan {
  constructor(s){
    this.s=s;
    const q=this.style=theme(s);
    this.sizeX=X;this.sizeZ=Z;this.width=2*X;this.depth=2*Z;
    this.height=q.palace?4.331:q.heritage?3.878:q.compact?3.238:3.553;
    this.parts=[];this.doors=[];this.rooms=[];this.lights=[];
    this.spawn={x:-.932,z:6.11,a:0};
    this.counter={x:0,z:4.203,a:0};
    this.exit={x:0,z:Z-.697};
    const H=this.height;
    const wall=(x,z,w,d)=>this.add('wall',x,z,w,d,H);
    // Two openings on either side of reception lead to one continuous
    // corridor. Both ends are visible from the desk.
    wall(0,A,8.48,.224);
    for(const sign of [-1,1])wall(sign*8.766,A,2.268,.224);
    this.add('service',0,2.425,5.51,2.42,2.633);
    this.add('luggage',3.317,2.26,1.01,.703,1.867);
    this.add('plant',-3.356,2.07,.812,.84,1.84);
    this.add('plant',3.229,3.519,.596,.597,1.58);
    for(const sign of [-1,1]){
      if(q.palace)for(const x of [3.3*sign,9.79*sign])for(const z of [A+.239,Z-.415]){
        this.add('pier',x,z,.384,.395,H);
      }
      this.add('plant',9.251*sign,-.213,.78,.825,1.725);
      this.add('plant',8.875*sign,2.011,.777,.777,1.632);
      this.add('plant',2.433*sign,8.903,.727,.727,1.74);
      this.add('sofa',7.981*sign,6.047,2.58,.994,.948,sign*Q);
      this.add('coffee',6.339*sign,6.047,1.117,1.117,.612);
      this.add('chair',5.209*sign,7.27,.99,.982,1.053,-sign*.69);
      this.add('chair',5.224*sign,4.825,.99,.982,1.053,PI+sign*.672);
      this.add('console',9.429*sign,6.097,4.177,.701,1.441,sign*Q);
      this.add('plant',9.119*sign,8.804,.778,.777,1.643);
      this.lights.push([6.211*sign,6.17],[5.91*sign,A+.496]);
    }
    this.lights.push([0,2.913],[0,6.419]);
    for(let i=0;i<3;i++){
      const left=borders[i],right=borders[i+1],w=right-left;
      const side=i===0?1:-1,face=-Q*side,u=d=>side===1?left+d:right-d;
      const twin=i===1,suite=i===2;
      if(i)wall(left,(N+F)*.5,.191,F-N);
      const door={x:u(w-(suite?2.16:1.829)),z:F,width:1.472,sign:-side,open:0};
      this.doors.push(door);
      const a=door.x-door.width*.5,b=door.x+door.width*.5;
      wall((left+a)*.5,F,a-left,.214);
      wall((right+b)*.5,F,right-b,.214);
      const r={number:i+1,name:['Quarto Azul','Quarto Solar','Suíte Minho'][i],
        type:['Double','Twin','Suite'][i],left,right,w,side,face,u,twin,suite,door,
        color:q.palette[i],x:suite?u(2.173):u(3.022),z:suite?N+3.031:-6.812,a:suite?0:face,
        beds:[],windowX:suite?u(w-2.122):(left+right)*.5,windowW:suite?2.917:3.93};
      this.rooms.push(r);
      // Mirrored en suites. The basin, shower and WC have separate
      // footprints so the dressing area and bathroom are both walkable.
      wall(u(1.348),-4.237,2.681,.147);
      wall(u(2.616),-3.622,.147,1.222);
      this.add('basin',u(.414),-2.371,1.104,.666,.976,face);
      this.add('wc',u(.511),-3.581,.524,.854,.926,face);
      this.add('shower',u(2.015),-3.598,1.056,1.146,2.25);
      this.add('wardrobe',u(w-.457),-2.825,1.934,.709,2.364,-face);
      if(suite){
        r.beds.push(this.add('bed',u(2.173),N+1.339,2.316,2.477,.943));
        for(const sign of [-1,1])this.add('night',u(2.173)+sign*1.578,N+.519,.666,.677,1.411);
        this.add('sofa',u(w-2.01),-8.576,2.397,.934,1.06);
        this.add('coffee',u(w-2.029),-7.195,.94,.94,.682);
        this.add('writing',u(w-.438),-5.221,2.337,.697,2.218,-face);
        this.add('stool',u(w-1.071),-5.119,.634,.645,.851);
        this.add('plant',u(w-.491),-8.715,.639,.697,1.523);
        this.add('bench',u(1.308),-4.79,1.793,.637,.761);
      }else{
        if(!twin)this.add('plant',u(.576),-4.676,.532,.518,1.022);
        const beds=twin?[-7.739,-5.921]:[-6.812];
        for(const z of beds)r.beds.push(this.add('bed',u(1.328),z,twin?1.279:2.085,2.421,.884,face));
        for(const z of twin?[-6.837]:[-8.248,-5.394])this.add('night',u(.532),z,twin?.484:.598,.62,1.296,face);
        this.add('writing',u(w-.429),-5.747,2.679,.692,2.218,-face);
        this.add('stool',u(w-1.059),-5.747,.677,.677,.879,-face);
        this.add(twin?'bench':'chair',u(w-1.219),-8.272,twin?1.45:.984,twin?.632:.97,1.04,side*.6);
      }
      this.lights.push([r.x,r.z],[door.x,F+1.283],[u(1.216),-2.863]);
      door.stop={kind:'door',h:Infinity};
    }
    // The orbit ray can pass above a low ceiling before the camera is
    // clamped down to the room. Keep full-height obstructions solid.
    const obstacles=this.parts.map(p=>p.h<2.1?p:{...p,kind:'barrier',h:Infinity});
    this.cam={sizeX:X,sizeZ:Z,height:H,side:1,parts:[...obstacles,...this.doors.map(d=>d.stop)]};
    this.doorsAt(this.spawn,0);
  }
  add(...args){return InteriorSpace.prototype.add.call(this,...args)}
  move(...args){return InteriorSpace.prototype.move.call(this,...args)}
  doorsAt(player,dt){
    for(const d of this.doors){
      const dist=clearance(d,player);
      const target=1-smoothstep(1.14,1.785,dist);
      const gap=1-smoothstep(.69,1.347,dist);
      d.open=Math.max(gap,dt==null?d.open:dt===0?target:damp(d.open,target,target>d.open?14.51:5.76,dt));
      if(d.open<.001)d.open=0;
      if(d.open>.999)d.open=1;
      const x=d.x+d.sign*(d.width+.019)*d.open;
      if(d.mesh)d.mesh.position.x=x;
      const h=d.width*.5;
      Object.assign(d.stop,{x0:x-h,x1:x+h,z0:F-.054,z1:F+.054});
    }
  }
  camera(camera,player,yaw,pitch,mode=0,zoom=1,dt=0,snap=false){
    this.doorsAt(player,snap?0:null);
    const shoulder=1.64/Math.max(.612,Math.min(1,camera.aspect));
    this.cam.side=1+(shoulder-1)*smoothstep(3.84,5.776,player.z)*(1-smoothstep(1.501,3.519,Math.abs(player.x)));
    const visible=InteriorSpace.prototype.camera.call(this.cam,camera,player,yaw,pitch,mode,zoom,dt,snap);
    // Keep an elevated chase camera below the lintel when passing through.
    if(visible&&camera.position.y>2.368){
      const pos=camera.position,pivot=1.487+(player.jump||0)*.74;
      const distance=(pos.z-player.z)*Math.cos(yaw)-(pos.x-player.x)*Math.sin(yaw);
      const crosses=(u,v,x)=>(u-x)*(v-x)<.02||Math.abs(v-x)<.32;
      const lintel=[A,F].some(z=>crosses(player.z,pos.z,z));
      const alcove=Math.max(pos.z,player.z)>-3.27&&Math.min(pos.z,player.z)<F&&
        this.rooms.some(r=>crosses(player.x,pos.x,r.u(2.612)));
      if(lintel||alcove){
        pos.y=Math.min(pos.y,2.368);
        camera.rotation.x=Math.atan2(pivot-pos.y,Math.max(.4,distance));
      }
    }
    return visible;
  }
  map(g){
    g.save();
    g.fillStyle='#414f59';g.fillRect(-X,N,X*2,Z*2);
    g.strokeStyle='#e3d6bc';g.lineWidth=.158;g.strokeRect(-X,N,X*2,Z*2);
    for(const room of this.rooms){
      g.fillStyle=css(tint(room.color,.848));
      g.fillRect(room.left+.103,N+.129,room.w-.204,F-N-.22);
    }
    for(const p of this.parts){
      g.fillStyle=p.kind==='wall'?'#e4d8c3':p.kind==='service'?'#dfab65':p.kind==='bed'?'#f4efdd':
        p.kind==='plant'?'#80a77b':'#819296';
      g.fillRect(p.x0,p.z0,p.x1-p.x0,p.z1-p.z0);
    }
    const t=g.getTransform?.(),yaw=t?Math.atan2(t.b,t.a):0;
    for(const r of this.rooms){
      g.fillStyle='#ffedb9';g.fillRect(r.door.x-.677,F-.044,1.354,.11);
      g.textAlign='center';g.textBaseline='middle';g.font='bold 1.48px Arial';
      g.save();g.translate(r.door.x,F-.88);g.rotate(-yaw);
      g.fillText(String(r.number),0,0);
      g.restore();
    }
    g.fillStyle='#84dbcb';
    g.fillRect(-1.06,Z-.155,2.12,.286);
    g.restore();
  }
}
