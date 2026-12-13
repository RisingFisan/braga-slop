import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Hotel,HotelPlan} from '../src/interiors/hotels/hotels.js';
import {clamp,distance,rng,TAU} from '../src/core/math.js';

const locations=[
  ['n7010497154','Vila Galé Collection Braga'],
  ['w1445749732','Meliá Braga Hotel & Spa'],
  ['w107971561','Mercure Braga Centro'],
  ['w167142469','Ibis Braga Centro'],
  ['w1353955404','Holiday Inn Braga'],
  ['w1423619688','INNSiDE Braga Centro'],
  ['w104689084','Hotel da Estação'],
  ['n6900349856','Hotel do Templo'],
  ['n6900425785','Hotel do Lago'],
  ['n6900425802','Hotel do Elevador'],
  ['n6900425803','Hotel do Parque'],
  ['n2195511272','Hotel Bracara Augusta'],
  ['n2857797543','Moon & Sun Hotel'],
].map(([id,name])=>({id,name,kind:'hotel'}));

const point=(x,z)=>({x,z});
const clearance=(x,z,p)=>Math.hypot(x-clamp(x,p.x0,p.x1),z-clamp(z,p.z0,p.z1));

function clear(h,{x,z},radius=.31){
  assert.ok(Math.abs(x)<h.sizeX-radius&&Math.abs(z)<h.sizeZ-radius);
  for(const p of h.parts)assert.ok(clearance(x,z,p)>radius-.00001,h.s.name+' / '+p.kind);
}
function walk(h,path){
  let p=path[0];
  for(const goal of path.slice(1)){
    const steps=Math.max(1,Math.ceil(distance(p,goal)/.131));
    const dx=(goal.x-p.x)/steps,dz=(goal.z-p.z)/steps;
    for(let i=0;i<steps;i++){
      p=h.move(p.x,p.z,dx,dz);
      h.doorsAt(p,1/30);
      clear(h,p);
      for(const d of h.doors)assert.ok(clearance(p.x,p.z,d.stop)>.3099,'walking into a sliding door');
    }
    assert.ok(distance(goal,p)<.00001,h.s.name+' blocked approaching '+goal.x+', '+goal.z);
  }
}

test('every hotel has a staffed service area and separate double, twin and suite plans',()=>{
  const all=locations.map(s=>new HotelPlan(s));
  for(const h of all){
    assert.ok(h.parts.some(p=>p.kind==='service'&&p.z<h.counter.z));
    assert.deepEqual(h.rooms.map(r=>r.type),['Double','Twin','Suite']);
    assert.deepEqual(h.rooms.map(r=>r.number),[1,2,3]);
    assert.deepEqual(h.rooms.map(r=>r.beds.length),[1,2,1]);
    assert.equal(new Set(h.rooms.map(r=>r.name)).size,3);
    for(const r of h.rooms){
      for(const kind of ['bed','basin','wc','shower','wardrobe','writing','night']){
        assert.ok(h.parts.some(p=>p.kind===kind&&p.x>r.left&&p.x<r.right&&p.z<r.door.z));
      }
      const dx=Math.sin(r.a),dz=-Math.cos(r.a);
      assert.ok(r.beds.some(b=>(b.x-r.x)*dx+(b.z-r.z)*dz>0&&clearance(r.x,r.z,b)<.61));
    }
    const s=h.s;
    assert.deepEqual(new HotelPlan({...s,id:'hotel-'+s.id,source:s.id}).style,h.style);
  }
  assert.ok(all[0].style.palace&&all[0].height>4);
  assert.ok(all[1].style.melia&&all[1].style.modern);
  assert.ok(all[3].style.compact&&all[5].style.inside&&all[6].style.station);
  assert.ok(all.slice(7,11).every(h=>h.style.park));
  assert.ok(all[11].style.bracara&&all[12].style.moon);
  assert.ok(new Set(all.map(h=>h.style.base)).size>=9);
});

test('both corridors are walkable from reception to each bed, bathroom and back outside',()=>{
  for(const s of locations){
    const h=new HotelPlan(s);
    for(const r of h.rooms){
      const sign=r.suite?1:-1,gate=sign*5.944,door=r.door;
      const path=[
        h.spawn,h.counter,point(sign*4.141,h.counter.z),point(gate,2.539),
        point(gate,-.213),point(door.x,-.213),door,point(door.x,-2.36),
        point(r.u(1.476),-2.36),point(door.x,-2.36),point(door.x,-4.329),r
      ];
      walk(h,[...path,...path.slice(0,-1).reverse(),h.exit]);
    }
  }
});

test('independent doors anticipate a sprint, open on restore and close only after passing',()=>{
  const h=new HotelPlan(locations[0]);
  const camera=new T.PerspectiveCamera();
  for(const d of h.doors){
    h.doorsAt(h.spawn,0);
    assert.equal(d.open,0);
    h.doorsAt(point(d.x,d.z+1.48),.016);
    assert.ok(d.open>0&&d.open<1);
    const saved=h.move(d.x,d.z,0,0);
    assert.deepEqual(saved,point(d.x,d.z));
    h.camera(camera,saved,0,0,0,1,.016,true);
    assert.equal(d.open,1);
    assert.ok(h.doors.every(other=>other===d||!other.open));
    assert.ok(clearance(d.x,d.z,d.stop)>.72);
    h.doorsAt(h.spawn,.016);
    assert.ok(d.open>0&&d.open<1);
    for(let i=0;i<100;i++)h.doorsAt(h.spawn,.016);
    assert.equal(d.open,0);
    assert.equal(clearance(d.x,d.z,d.stop),0);
  }
});

test('fast motion respects solid furniture and stale saves recover clear of walls',()=>{
  const random=rng(692135);
  for(const s of locations){
    const h=new HotelPlan(s),desk=h.counter;
    assert.ok(distance(h.move(desk.x,desk.z,0,-12),desk)<.74);
    for(const f of h.parts)clear(h,h.move(f.x,f.z,0,0));
    clear(h,h.move(NaN,Infinity,0,0));
    for(let p of [h.spawn,...h.rooms])for(let i=0;i<60;i++){
      p=h.move(p.x,p.z,random()*7-3.5,random()*7-3.5);
      clear(h,p);
    }
  }
});


test('orbit and first-person cameras clear walls, doors and tall furniture in each space',()=>{
  for(const s of locations){
    const h=new HotelPlan(s);
    for(const aspect of [16/9,.463]){
      const camera=new T.PerspectiveCamera(60,aspect,.065,6240);
      for(const p of [h.spawn,h.counter,h.exit,...h.doors,...h.rooms,...h.rooms.map(r=>point(r.u(1.476),-2.36))]){
        assert.equal(h.camera(camera,p,p.a||0,-.196,1,1,.016,true),false);
        assert.ok(camera.position.y>1.5&&camera.position.y<1.78);
        for(let i=0;i<16;i++){
          const yaw=TAU*i/16,pitch=i%2?.574:-.539;
          const show=h.camera(camera,p,yaw,pitch,i%3?0:2,1.31,.016,true);
          const {x,y,z}=camera.position;
          assert.equal(typeof show,'boolean');
          assert.ok(Math.abs(x)<h.sizeX-.211&&Math.abs(z)<h.sizeZ-.211);
          assert.ok(y>.24&&y<h.height-.15);
          for(const f of h.cam.parts)if(y<f.h+.111){
            assert.ok(clearance(x,z,f)>.108,h.s.name+' / '+(f.kind||'door'));
          }
        }
      }
    }
  }
});

test('each bedroom has an upright number on the rotating map',()=>{
  const h=new HotelPlan(locations[1]);
  const labels=[],stack=[];
  let angle=-.723;
  h.map({
    save(){stack.push(angle)},
    restore(){angle=stack.pop()},
    getTransform(){return {a:Math.cos(angle),b:Math.sin(angle)}},
    translate(){},rotate(a){angle+=a},
    strokeRect(){},fillRect(){},
    fillText(label){labels.push(label);assert.ok(Math.abs(angle)<1e-6)}
  });
  assert.equal(angle,-.723);
  assert.deepEqual(labels,['1','2','3']);
  assert.equal(stack.length,0);
});

test('animated bedroom meshes, dusk lighting and scene disposal leave shared resources intact',()=>{
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const materials={main:mat,uniforms:{daylight:{value:1}}};
  let discarded=0;
  mat.addEventListener('dispose',()=>discarded++);
  for(const s of [locations[0],locations[1],locations[3],locations[7],locations[11]]){
    materials.uniforms.daylight.value=1;
    const h=new Hotel(materials,s);
    const player=new T.Mesh(new T.BoxGeometry(),mat);
    h.scene.add(player);
    player.geometry.addEventListener('dispose',()=>discarded++);
    const geometry=new Set();
    let triangles=0;
    h.root.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry,xyz=g.getAttribute('position');
      triangles+=(g.index?.count||xyz.count)*(o.count||1)/3;
      if(geometry.has(g)||o.userData.shared)return;
      geometry.add(g);
      assert.ok(xyz.count&&xyz.array.every(Number.isFinite));
      if(g.index)assert.ok(g.index.array.every(i=>i<xyz.count));
      g.addEventListener('dispose',()=>geometry.delete(g));
    });
    assert.ok(triangles>30000&&triangles<175000,s.name);
    assert.ok(h.rooms.every(r=>!r.group.visible));
    for(const r of h.rooms){
      h.update(0,r.door);
      assert.ok(r.group.visible);
      const d=r.door;
      assert.ok(Math.abs(d.mesh.position.x-d.x)>d.width);
      h.update(0,r);
      assert.ok(h.rooms.every(o=>o.group.visible===(o===r)));
      assert.equal(d.mesh.position.x,d.x);
    }
    const before=h.sun.intensity;
    materials.uniforms.daylight.value=.09;
    h.update(.016,h.spawn);
    assert.ok(h.sun.intensity<before&&h.outdoor.color.r<.37);
    assert.equal(mat.color.r,1);
    let release=0;
    h.outdoor.addEventListener('dispose',()=>release++);
    h.dispose();
    assert.equal(release,1);
    assert.equal(discarded,0);
    assert.equal(geometry.size,0);
    assert.equal(h.root.parent,null);
    assert.equal(player.parent,h.scene);
  }
  mat.dispose();
});

