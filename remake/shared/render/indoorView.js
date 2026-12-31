import * as T from 'three';

// Use the finished, indexed room geometry. A wall with a window contributes
// only its opaque panels, never the gap between them. The 4-vertex pattern
// below is Batch.face. Ignore cutaways, lettering, plants and moving surfaces.
const panels=new WeakMap();
function roomPanels(geometry){
  if(panels.has(geometry))return panels.get(geometry);
  const {position:p,surface:s}=geometry.attributes,index=geometry.index?.array;
  const out=[];
  panels.set(geometry,out);
  if(!p||!s||!index)return out;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3();
  for(let i=0;i+5<index.length;i+=3){
    const j=index[i];
    if(index[i+1]!==j+1||index[i+2]!==j+2||index[i+3]!==j||index[i+4]!==j+2||index[i+5]!==j+3)continue;
    i+=3;
    const kind=s.getX(j);
    if(kind>15||s.getX(j+1)!==kind||s.getX(j+2)!==kind||s.getX(j+3)!==kind)continue;
    a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,j+1);d.fromBufferAttribute(p,j+3);
    if(a.distanceToSquared(b)<1||a.distanceToSquared(d)<1)continue;
    c.fromBufferAttribute(p,j+2);
    if(c.clone().sub(b).add(a).distanceToSquared(d)>1e-8)continue;
    if(b.clone().sub(a).cross(d.clone().sub(a)).lengthSq()<3)continue;
    out.push([a.clone(),b.clone(),c.clone(),d.clone()]);
  }
  return out;
}

// Extrude a convex panel away from the actual eye. Reject a box only when
// it is entirely behind the face and inside all four edges. This works for
// floors and pitched ceilings as well as rotated walls. No depth readback.
export class IndoorView{
  constructor(){
    this.frustum=new T.Frustum();
    this.matrix=new T.Matrix4();
    this.bounds=new T.Box3();
    this.eye=new T.Vector3();
    this.vertices=Array.from({length:4},()=>new T.Vector3());
    this.volumes=[];
    this.changed=[];
    this.projection=new T.Matrix4();
    this.lastProjection=new T.Matrix4();
    this.lastWorld=new T.Matrix4();
    this.shells=[];
    this.version=0;
    this.selections=new WeakMap();
  }
  begin(camera){
    camera.updateWorldMatrix(true,false);
    // A stationary eye can reuse the exact same occlusion cones. Invalidate
    // the whole prefix on camera movement, including near/FOV changes.
    this.shellIndex=0;
    if(!this.lastWorld.equals(camera.matrixWorld)||!this.lastProjection.equals(camera.projectionMatrix)){
      this.lastWorld.copy(camera.matrixWorld);
      this.lastProjection.copy(camera.projectionMatrix);
      this.shells.length=0;
      this.version++;
    }
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    const proj=this.projection.copy(camera.projectionMatrix);
    if(camera.isPerspectiveCamera){
      // Include a guard band for temporal jitter. Even at wide FOV, an
      // occluder must be farther away than the entire near clipping plane.
      proj.elements[0]*=.99;proj.elements[5]*=.99;
      this.near=.25;
      for(const x of [-1,1])for(const y of [-1,1]){
        this.near=Math.max(this.near,this.vertices[0].set(x,y,-1).applyMatrix4(camera.projectionMatrixInverse).length()*1.02);
      }
    }
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(proj,camera.matrixWorldInverse));
    this.layers=camera.layers;
    this.count=0;
  }
  addShell(mesh){
    if(!mesh.visible||!mesh.layers.test(this.layers)||mesh.userData.changing||mesh.material.side!==T.DoubleSide||
       !mesh.material.visible||!mesh.material.depthWrite||mesh.material.transparent||mesh.material.alphaTest||
       mesh.geometry.drawRange.start||mesh.geometry.drawRange.count!==Infinity)return;
    mesh.updateWorldMatrix(true,false);
    // A disappearing shell changes the prefix length. A replacement or
    // moving shell also invalidates every cone stored after it.
    const index=this.shellIndex++,prior=this.shells[index];
    if(prior?.id===mesh.geometry.id&&prior.world.equals(mesh.matrixWorld)){
      this.count=prior.end;
      return;
    }
    this.shells.length=index;
    this.version++;
    const v=this.vertices,eye=this.eye;
    panels:for(const panel of roomPanels(mesh.geometry)){
      for(let i=0;i<4;i++)v[i].copy(panel[i]).applyMatrix4(mesh.matrixWorld);
      for(const p of this.frustum.planes){
        if(p.distanceToPoint(v[0])<.05&&p.distanceToPoint(v[1])<.05&&
          p.distanceToPoint(v[2])<.05&&p.distanceToPoint(v[3])<.05)continue panels;
      }
      const planes=this.volumes[this.count]??=Array.from({length:5},()=>new T.Plane());
      const face=planes[4].setFromCoplanarPoints(v[0],v[1],v[2]);
      if(face.distanceToPoint(eye)>0)face.negate();
      if(!(face.distanceToPoint(eye)<-this.near))continue;
      for(let i=0;i<4;i++){
        const edge=planes[i].setFromCoplanarPoints(eye,v[i],v[(i+1)%4]);
        if(edge.distanceToPoint(v[(i+2)%4])<0)edge.negate();
      }
      this.count++;
    }
    this.shells.push({id:mesh.geometry.id,world:(prior?.world??new T.Matrix4()).copy(mesh.matrixWorld),end:this.count});
  }
  hidden(box){
    const {min,max}=box;
    outer:for(let i=0;i<this.count;i++){
      for(const p of this.volumes[i]){
        const {x,y,z}=p.normal;
        if(x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z)+p.constant<.08)continue outer;
      }
      return true;
    }
    return false;
  }
  // Keep the entire instance set available to other cameras. Reorder only
  // plain static instances, whose indices carry no IDs or per-instance data.
  select(mesh,margin=.1){
    if(!mesh?.visible||!mesh.count||mesh.instanceColor||mesh.morphTexture)return;
    const {geometry:g,instanceMatrix:attr,count}=mesh;
    if(!g.boundingBox)g.computeBoundingBox();
    mesh.updateWorldMatrix(true,false);
    // Scenery streaming and the independent depth camera both mark a
    // reordered instance buffer dirty. Reuse its prefix only until then.
    let cached=this.selections.get(mesh);
    if(cached&&cached.version===this.version&&cached.shells===this.shellIndex&&
       cached.attr===attr&&cached.revision===attr.version&&cached.count===count&&
       cached.geometry===g&&cached.margin===margin&&cached.world.equals(mesh.matrixWorld)){
      this.limit(mesh,cached.n);
      return;
    }
    if(!cached){
      cached={world:new T.Matrix4()};
      this.selections.set(mesh,cached);
    }
    const box=this.bounds,mat=this.matrix;
    let n=0,moved=false;
    for(let i=0;i<count;i++){
      mesh.getMatrixAt(i,mat);
      box.copy(g.boundingBox).applyMatrix4(mat.premultiply(mesh.matrixWorld)).expandByScalar(margin);
      if(!this.frustum.intersectsBox(box)||this.hidden(box))continue;
      if(n!==i){
        mesh.getMatrixAt(i,mat);
        attr.array.copyWithin(i*16,n*16,n*16+16);
        mesh.setMatrixAt(n,mat);
        moved=true;
      }
      n++;
    }
    if(moved)attr.needsUpdate=true;
    cached.version=this.version;cached.shells=this.shellIndex;
    cached.attr=attr;cached.revision=attr.version;cached.count=count;
    cached.geometry=g;cached.margin=margin;cached.world.copy(mesh.matrixWorld);cached.n=n;
    this.limit(mesh,n);
  }
  limit(mesh,n){
    if(n===mesh.count)return;
    this.changed.push(mesh,mesh.count);
    mesh.count=n;
    if(!n)mesh.visible=false;
  }
  apply(game,camera){
    this.begin(camera);
    const {city,visits,atmo}=game,room=visits.active?visits.room:null;
    const roots=room?[room.root]:city.sites.filter(s=>s.indoor&&s.mesh?.visible).map(s=>s.mesh);
    for(const root of roots){
      if(root.isMesh)this.addShell(root);
      root.traverseVisible(m=>{if(m.userData.roomShell)this.addShell(m)});
    }
    for(const root of roots)root.traverseVisible(m=>{if(m.userData.roomCopies)this.select(m)});
    if(room)return;
    const updating=game.renderer.shadowMap.enabled&&[atmo.sun,atmo.sunFar].some(
      l=>l.castShadow&&(l.shadow.autoUpdate||l.shadow.needsUpdate));
    const select=m=>{if(m&&(!updating||!m.castShadow))this.select(m,.65)};
    for(const t of Object.values(city.scenery.types)){
      select(t.mesh);select(t.farMesh);select(t.detail?.mesh);
      t.quadMeshes?.forEach(select);
    }
    // Streaming and handovers keep ownership of visibility. Omit only leaf
    // meshes, and never take an off-camera caster out of a shadow refresh.
    const check=m=>{
      if(!m?.visible||!m.isMesh||m.children.length||m.userData.changing||updating&&m.castShadow)return;
      const g=m.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const box=this.bounds.copy(g.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(.65);
      if(this.frustum.intersectsBox(box)&&!this.hidden(box))return;
      this.changed.push(m,null);
      m.visible=false;
    };
    for(const site of city.sites)if(!site.indoor)check(site.mesh);
    for(const m of city.farBatch?.group.children||[])check(m);
  }
  restore(){
    while(this.changed.length){
      const count=this.changed.pop(),m=this.changed.pop();
      m.visible=true;
      if(count!==null)m.count=count;
    }
  }
}
