import * as T from 'three';
import {ambientCarGeometry} from './vehicles.js';

const MODELS=[0,1,2,3];

// Batch all ambient detail=false street cars by model (0..3) into near
// shadow-casting and far non-shadow InstancedMeshes with per-instance paint
// colour, replacing ~32 per-car draw calls with <=8 instanced draws.
export class CarBatch{
  constructor(material,maxPerModel=48){
    this.group=new T.Group();
    this.group.name='traffic-car-batch';
    this.group.matrixAutoUpdate=false;
    this.group.matrixWorldAutoUpdate=false;
    this.near=new Map();
    this.far=new Map();
    this.mat=material;
    this.max=maxPerModel;
    this._m=new T.Matrix4();
    this._c=new T.Color();
    this._frustum=new T.Frustum();
    this._sphere=new T.Sphere();
    this._bounds=new T.Box3();
    for(const model of MODELS){
      const geo=ambientCarGeometry(model);
      for(const [bucket,cast] of [[this.near,true],[this.far,false]]){
        const im=new T.InstancedMesh(geo,material,maxPerModel);
        im.instanceMatrix.setUsage(T.DynamicDrawUsage);
        im.castShadow=cast;
        im.receiveShadow=true;
        im.count=0;
        im.visible=false;
        im.frustumCulled=false;
        im.matrixAutoUpdate=false;
        im.matrixWorldAutoUpdate=false;
        // Allocate instanceColor buffer upfront so USE_INSTANCING_COLOR stays active.
        im.setColorAt(0,this._c.setHex(0xffffff));
        im.instanceColor.setUsage(T.DynamicDrawUsage);
        bucket.set(model,im);
        this.group.add(im);
      }
    }
  }
  clear(){
    for(const bucket of [this.near,this.far]){
      for(const im of bucket.values()){im.count=0;im.visible=false;}
    }
  }
  // Parked cars span the whole campus. A single batch bounding sphere
  // would almost always pass, even when looking out of a narrow window.
  // Partition only non-shadow casters. Preserve each paint/matrix pair
  // and restore the full count for mirrors, probes and other cameras.
  selectView(camera,view=null){
    const frustum=this._frustum,mat=this._m,sphere=this._sphere;
    camera.updateWorldMatrix(true,false);
    frustum.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const im of this.far.values()){
      if(!im.visible||!im.count)continue;
      const matrices=im.instanceMatrix.array,colors=im.instanceColor.array;
      let n=0;
      for(let i=0;i<im.count;i++){
        im.getMatrixAt(i,mat);
        sphere.copy(im.geometry.boundingSphere).applyMatrix4(mat);
        sphere.radius+=1; // Conservative margin for temporal jitter and camera shake.
        if(!frustum.intersectsSphere(sphere))continue;
        if(view){
          if(!im.geometry.boundingBox)im.geometry.computeBoundingBox();
          if(view.hidden(this._bounds.copy(im.geometry.boundingBox).applyMatrix4(mat)))continue;
        }
        if(n!==i){
          im.getColorAt(i,this._c);
          matrices.copyWithin(i*16,n*16,n*16+16);
          colors.copyWithin(i*3,n*3,n*3+3);
          im.setMatrixAt(n,mat);
          im.setColorAt(n,this._c);
        }
        n++;
      }
      if(n===im.count)continue;
      im.userData.fullCount=im.count;
      im.count=n;
      im.visible=n>0;
      if(n){
        im.instanceMatrix.needsUpdate=true;
        im.instanceColor.needsUpdate=true;
      }
    }
  }
  restoreView(){
    for(const im of this.far.values()){
      if(!im.userData.fullCount)continue;
      im.count=im.userData.fullCount;
      im.visible=true;
      im.userData.fullCount=0;
    }
  }
  update(cars,camX,camZ,groundShadows){
    const nearCounts=new Map(),farCounts=new Map();
    for(const model of MODELS){nearCounts.set(model,0);farCounts.set(model,0);}
    const shadowR2=42*42;
    const mat=this._m,col=this._c;
    for(let i=0;i<cars.length;i++){
      const v=cars[i];
      if(!v.instancedCar||!v.root.visible)continue;
      const dx=v.x-camX,dz=v.z-camZ;
      const isNear=groundShadows&&(dx*dx+dz*dz)<shadowR2;
      const bucket=isNear?this.near:this.far;
      const counts=isNear?nearCounts:farCounts;
      const im=bucket.get(v.model);
      if(!im)continue;
      const idx=counts.get(v.model);
      if(idx>=this.max)continue;
      v.root.updateMatrix();
      v.body.updateMatrix();
      mat.multiplyMatrices(v.root.matrix,v.body.matrix);
      im.setMatrixAt(idx,mat);
      im.setColorAt(idx,col.setHex(v.color));
      counts.set(v.model,idx+1);
    }
    for(const model of MODELS){
      for(const [bucket,counts] of [[this.near,nearCounts],[this.far,farCounts]]){
        const im=bucket.get(model);
        const n=counts.get(model);
        im.count=n;
        im.visible=n>0;
        if(n>0){
          im.instanceMatrix.needsUpdate=true;
          if(im.instanceColor)im.instanceColor.needsUpdate=true;
        }
      }
    }
  }
}
