import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {clamp,mix,smoothstep,TAU} from '../core/math.js';

const down=new T.Vector3(0,-1,0),palm=new T.Vector3(0,-.333,-.014);
const palmLength=palm.length();palm.normalize();
const axis=new T.Vector3(),joint=new T.Vector3(),hinge=new T.Vector3();
const target=new T.Vector3(),sole=new T.Vector3(),rot=new T.Quaternion(),footRot=new T.Quaternion();
const angles=new T.Euler(),pelvisInverse=new T.Matrix4(),chestInverse=new T.Matrix4();

// The arm and leg meshes have their origins at the actual joint centres.
// Solve two links analytically in the parent mesh's coordinates, preserving
// the player's non-uniform torso and hip scale.
function reach(upper,lower,x,y,z,foot){
  const first=-lower.position.y,second=foot?-foot.position.y:palmLength;
  axis.subVectors(target,upper.position);
  const length=clamp(axis.length(),Math.abs(first-second)+.0001,first+second-.00001);
  axis.normalize();
  hinge.set(x,y,z);
  hinge.addScaledVector(axis,-hinge.dot(axis)).normalize();
  const along=(length*length+first*first-second*second)/(2*length);
  joint.copy(axis).multiplyScalar(along).addScaledVector(hinge,Math.sqrt(Math.max(0,first*first-along*along)));
  rot.setFromUnitVectors(foot?down:palm,axis.multiplyScalar(length).sub(joint).normalize());
  upper.quaternion.setFromUnitVectors(down,joint.normalize());
  lower.quaternion.copy(upper.quaternion).invert().multiply(rot);
  if(foot)foot.quaternion.copy(rot).invert().multiply(footRot);
}

// The helmet is an accessory on the existing head joint. Wardrobe changes,
// parcel animations, first-person view and holding a postcard still work.
function helmet(mat,c){
  const b=new Batch(),rim=0x172432,visor=0x203a4c,cream=0xffefcf;
  b.cyl(0,-.018,.006,.089,.073,.15,rim,11);
  const rings=[
    [.013,.121,.133,-.025],[.046,.145,.165,-.025],[.112,.156,.178,-.014],
    [.19,.157,.171,0],[.263,.155,.166,.003],[.32,.128,.145,.012],
    [.358,.076,.106,.019],[.373,.017,.05,.019],[.373,0,0,.019]
  ];
  let prev;
  for(let j=0;j<rings.length;j++){
    const [y,w,d,z]=rings[j],row=[];
    for(let i=0;i<24;i++){
      const angle=(i-.5)*TAU/24;
      row.push([Math.sin(angle)*w,y,z-d*Math.cos(angle)]);
    }
    if(j)for(let i=0;i<24;i++){
      const k=(i+1)%24;
      const stripe=i%12===0,edge=i%12===1||i%12===11;
      b.face(prev[i],prev[k],row[k],row[i],j<2||stripe?rim:edge&&j>=4?cream:tint(c,j<3?.76:1));
    }
    prev=row;
  }
  prev=null;
  for(let j=-10;j<=10;j++){
    const a=1.33*j/10,s=Math.abs(j)/10;
    const ring=(y,w,d)=>[Math.sin(a)*w,y,-d*Math.cos(a)-.011];
    const row=[ring(.098+.049*s,.159,.196),ring(.112+.044*s,.168,.199),
      ring(.237-.024*s,.169,.184),ring(.257-.029*s,.158,.176)];
    if(prev)for(let k=0;k<3;k++){
      b.face(prev[k],prev[k+1],row[k+1],row[k],k===1?visor:rim,k===1?S.glass:0);
    }
    prev=row;
  }
  for(let s of [-1,1]){
    b.ell(s*.156,.172,-.04,.013,.047,.048,rim,9,5);
    b.ell(s*.166,.172,-.04,.007,.023,.024,0x8797a0,8,4);
    b.beam([s*.019,.055,-.195],[s*.082,.075,-.173],.016,.005,rim);
    b.beam([s*.058,.274,-.151],[s*.067,.3,-.129],.008,.037,rim);
    b.beam([s*.021,.114,.169],[s*.104,.132,.125],.013,.009,cream);
    b.box(s*.063,.191,.157,.048,.033,.015,rim);
  }
  const mesh=b.mesh(mat);mesh.name='Bravio · helmet';
  return mesh;
}
function unclip(actor){
  const item=actor.cycleHelmet;
  if(!item)return;
  item.mesh.removeFromParent();
  item.mesh.geometry.dispose();
  item.original.visible=item.visible;
  actor.cycleHelmet=null;
}
function wear(actor,color){
  if(actor.cycleHelmet?.color===color)return;
  unclip(actor);
  const original=actor.head.children[0],mesh=helmet(original.material,color);
  actor.cycleHelmet={mesh,original,color,visible:original.visible};
  original.visible=false;actor.head.add(mesh);
}

export function dismountCycle(actor){
  if(!actor?.cycling)return;
  unclip(actor);
  actor.cycling=false;
  angles.setFromQuaternion(actor.root.quaternion,'YXZ');
  actor.root.rotation.set(0,angles.y,0,'XYZ');
  if(actor.cycleScale){actor.root.scale.copy(actor.cycleScale);actor.cycleScale=null}
  actor.pivot.position.set(0,0,0);actor.pivot.rotation.set(0,0,0);
  actor.head.rotation.set(0,0,0);
  actor.pelvis.rotation.set(0,0,0);
  for(const {thigh,shin,foot} of actor.legs){
    thigh.rotation.set(0,0,0);shin.rotation.set(0,0,0);foot.rotation.set(0,0,0);
  }
  for(const {arm,elbow} of actor.arms){
    arm.rotation.set(0,0,0);elbow.rotation.set(0,0,0);
  }
  actor.shadow.visible=true;
  actor.blend=0;
  actor.pose(0,0,false,0);
}

function legs(v,actor,bike,moto){
  const c=v.cycle,phase=c.phase;
  const spin=Math.sin(phase),stride=Math.cos(phase);
  for(let i=0;i<2;i++){
    const {thigh,shin,foot,s}=actor.legs[i];
    const stand=moto||bike?s===-1:s===1;
    const weight=stand?1-c.motion:moto||bike?c.reverse:0;
    let pitch=0,yaw=0;
    // The target lies on the ball of the foot. Account for sole thickness
    // and toe angle before solving at the ankle.
    if(bike){
      pitch=mix(.078*s*stride-.08,-.04,weight);
      target.set(s*.153,.307-.167*s*spin,.044-.167*s*stride);
    }else if(moto){
      pitch=-.119*(1-weight);
      target.set(s*.242,.379,.223);
    }else{
      yaw=s<0?.083:-.43;
      target.set(s<0?-.033:.031,.164,s<0?-.174:.097);
    }
    if(weight>0){
      const swing=s*Math.cos(c.shuffle),lift=Math.max(0,-s*Math.sin(c.shuffle));
      const shuffle=c.reverse,step=moto?.167:bike?.14:.195;
      target.lerp(sole.set(s*(moto?.316:bike?.207:.225),.005+v.y-v.root.position.y+.093*lift*shuffle,
        (moto?.012:bike?-.061:.044)+swing*step*shuffle),weight);
      yaw=mix(yaw,-s*.228,weight);
    }
    footRot.setFromEuler(angles.set(pitch,yaw,0,'YXZ'));
    target.add(sole.set(0,.104,.097).applyQuaternion(footRot));
    target.applyMatrix4(pelvisInverse);
    reach(thigh,shin,s*(moto?.335:bike?.104:.059),0,-1,foot);
  }
}

export function rideCycle(v,actor,dt){
  const {root,body,spec,cycle:c}=v;
  const moto=spec.kind==='motorcycle',bike=spec.kind==='bicycle';
  if(moto)wear(actor,v.color);
  else unclip(actor);
  // Citizens have random overall heights. Fit them to the same contact
  // points while retaining their custom proportions within the rig.
  if(!actor.cycling&&actor.root.scale.y!==1){
    actor.cycleScale=actor.root.scale.clone();
    actor.root.scale.setScalar(1);
  }
  actor.cycling=true;
  actor.time+=dt;
  actor.root.position.copy(root.position);
  actor.root.quaternion.copy(root.quaternion);
  actor.shadow.visible=false;
  actor.pivot.position.copy(body.position);
  actor.pivot.quaternion.copy(body.quaternion);
  const {pelvis,chest,head}=actor;
  const still=1-c.motion,phase=c.phase,effort=c.effort,stand=c.standing;
  const velocity=smoothstep(1,spec.top,Math.abs(v.speed));
  const sway=Math.cos(phase)*effort,bounce=Math.sin(2*phase)*effort;
  const breathing=Math.sin(actor.time*2.67)*.004;
  let lean;
  if(bike){
    // Slide off the nose of the saddle at stops. Sprinting shifts weight
    // over the pedals and lifts the rider into a standing climbing pose.
    pelvis.position.set(-.043*still*(1-c.reverse)+.032*sway*stand,
      .943+.09*c.motion+.056*stand+bounce*(.006+.012*stand)-c.reverse*.03,.008+.181*c.motion-.123*stand);
    lean=.206+.381*c.motion+.093*velocity+.028*bounce+breathing;
  }else if(moto){
    pelvis.position.set(-.023*still*(1-c.reverse),.878,.194);
    lean=.398+.183*velocity+breathing+(v.braking?.042:0);
  }else{
    pelvis.position.set(.051*still,1.064-.138*still,.046);
    lean=.023+.074*velocity+breathing+(v.braking?.086:0);
  }
  pelvis.rotation.set(0,0,0);
  pelvis.updateMatrix();pelvisInverse.copy(pelvis.matrix).invert();
  const twist=-v.steer*(moto?.23:bike?.182:.129)*(1-.713*velocity);
  const roll=(bike?-.06*sway*stand:0)-v.roll*.219;
  // With the bars at full lock the outside arm reaches much farther.
  // Adjust the torso until both grips fit inside the arm's reach.
  for(let j=0;j<4;j++){
    chest.rotation.set(-lean,twist,roll);
    chest.updateMatrix();chestInverse.multiplyMatrices(pelvis.matrix,chest.matrix).invert();
    let far=0;
    for(let i=0;i<2;i++){
      target.copy(c.hands[i]).applyMatrix4(chestInverse);
      far=Math.max(far,target.distanceTo(actor.arms[i].arm.position));
    }
    if(far<.618||j===3)break;
    lean+=clamp((far-.612)*2.18,0,.179);
  }
  head.rotation.set(lean*.949-.028,-v.steer*.219-twist*.477+still*Math.sin(actor.time*.843)*.087,-v.roll*.344);
  legs(v,actor,bike,moto);
  for(let i=0;i<2;i++){
    const {arm,elbow,s}=actor.arms[i];
    target.copy(c.hands[i]).applyMatrix4(chestInverse);
    reach(arm,elbow,s*(moto?.813:.626),-.853,.549,null);
  }
}

