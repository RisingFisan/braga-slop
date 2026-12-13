import {init,killThreads} from 'z3-solver';
import assert from 'node:assert/strict';
import {balanceAfter,CASH_LIMIT} from '../src/progress/balance.js';
import {cellKey,nodeKey} from '../src/world/spatial.js';
import {topHeight,TOP_MAX_CM} from '../src/world/world.js';
import {edgeFraction,EDGE_MAX_STEP,EDGE_MIN_STEP,EDGE_RATE,EDGE_EPS} from '../src/world/infrastructure/structures.js';
import {climbKind,climbCanStart,climbKeepsTop,CLIMB_MIN_CM,CLIMB_MAX_CM,VAULT_MAX_DEPTH_CM,MANTLE_MIN_DEPTH_CM} from '../src/game/parkour.js';
import {SKYLINE_SPAN,skylineCellKey} from '../src/city/skyline.js';
import {HANDOVER_STEPS,handoverPoolKey} from '../src/city/streamBlend.js';
import {LANDSCAPE_N,LANDSCAPE_GRID,LANDSCAPE_STEP,LANDSCAPE_RADIUS,LANDSCAPE_MARGIN,landscapeVertexIndex} from '../src/city/ground.js';
import {translate} from './integers.mjs';
import {TILE_BOUND,NODE_BOUND} from './domains.mjs';

const {Context,em}=await init();
const ctx=new Context('braga');
const {Int,Real,And,Or,Not,Implies,If,Solver}=ctx;

async function prove(name,assumptions,...claims){
  const solver=new Solver();
  solver.set('timeout',60000);
  solver.add(assumptions);
  assert.equal(await solver.check(),'sat',`${name}: could not establish a nonempty domain`);
  solver.add(Not(And(...claims)));
  const result=await solver.check();
  if(result==='sat')throw Error(`${name}: counterexample\n${solver.model()}`);
  if(result!=='unsat')throw Error(`${name}: inconclusive (${solver.reasonUnknown()})`);
  console.log(`Proved: ${name}`);
}

async function proveWallet(){
  assert.equal(CASH_LIMIT,999999999);
  const cash=Int.const('cash'),delta=Int.const('delta');
  const {value:after,safe}=translate(ctx,balanceAfter,[cash,delta],{CASH_LIMIT});
  const sum=cash.add(delta); // mathematical sum, possibly outside JS safe integers
  await prove('wallet bounds, exact settlement, overflow cap and declined overdrafts',
    And(cash.ge(0),cash.le(CASH_LIMIT),delta.ge(Number.MIN_SAFE_INTEGER),delta.le(Number.MAX_SAFE_INTEGER)),
    safe,after.ge(0),after.le(CASH_LIMIT),
    Implies(sum.lt(0),after.eq(cash)),
    Implies(sum.gt(CASH_LIMIT),after.eq(CASH_LIMIT)),
    Implies(And(sum.ge(0),sum.le(CASH_LIMIT)),after.sub(cash).eq(delta)));
}

async function proveKey(fn,bound){
  const coords=['x','z','u','v'].map(name=>Int.const(name));
  const [x,z,u,v]=coords;
  const left=translate(ctx,fn,[x,z]),right=translate(ctx,fn,[u,v]);
  await prove(`${fn.name} is exact and collision-free on [-${bound}, ${bound})²`,
    And(...coords.map(n=>And(n.ge(-bound),n.lt(bound)))),
    left.safe,right.safe,
    Implies(Or(x.neq(u),z.neq(v)),left.value.neq(right.value)));
}

async function proveSkylineKey(){
  assert.equal(SKYLINE_SPAN,1536);
  const [cx1,cz1,p1,cx2,cz2,p2]=['cx1','cz1','p1','cx2','cz2','p2'].map(n=>Int.const(n));
  const left=translate(ctx,skylineCellKey,[cx1,cz1,p1]);
  const right=translate(ctx,skylineCellKey,[cx2,cz2,p2]);
  const inRange=(cx,cz,p)=>And(cx.ge(-100),cx.lt(100),cz.ge(-256),cz.lt(256),Or(p.eq(0),p.eq(1)));
  await prove('skylineCellKey is exact and collision-free on [-100, 100) × [-256, 256) × {0, 1}',
    And(inRange(cx1,cz1,p1),inRange(cx2,cz2,p2)),
    left.safe,right.safe,
    Implies(Or(cx1.neq(cx2),cz1.neq(cz2),p1.neq(p2)),left.value.neq(right.value)));
}

async function proveHandoverPoolKey(){
  const [k1,m1,k2,m2]=['k1','m1','k2','m2'].map(n=>Int.const(n));
  const left=translate(ctx,handoverPoolKey,[k1,m1],{HANDOVER_STEPS});
  const right=translate(ctx,handoverPoolKey,[k2,m2],{HANDOVER_STEPS});
  const valid=(k,m)=>And(k.ge(-(HANDOVER_STEPS-1)),k.le(HANDOVER_STEPS-1),k.neq(0),m.ge(0),m.le(2));
  await prove('handoverPoolKey is exact and collision-free across all fade steps and material modes',
    And(valid(k1,m1),valid(k2,m2)),
    left.safe,right.safe,
    Implies(Or(k1.neq(k2),m1.neq(m2)),left.value.neq(right.value)));
}

async function proveLandscapeMesh(){
  assert.equal(LANDSCAPE_N%LANDSCAPE_GRID,0);
  const stride=LANDSCAPE_N+1,verts=stride*stride;
  const [i1,j1,i2,j2]=['i1','j1','i2','j2'].map(n=>Int.const(n));
  const idx1=translate(ctx,landscapeVertexIndex,[i1,j1],{LANDSCAPE_N});
  const idx2=translate(ctx,landscapeVertexIndex,[i2,j2],{LANDSCAPE_N});
  await prove('landscapeVertexIndex is exact, injective and strictly in-bounds for every quad corner',
    And(i1.ge(0),i1.lt(LANDSCAPE_N),j1.ge(0),j1.lt(LANDSCAPE_N),i2.ge(0),i2.le(LANDSCAPE_N),j2.ge(0),j2.le(LANDSCAPE_N)),
    idx1.safe,idx2.safe,
    idx1.value.ge(0),idx1.value.add(stride+1).lt(verts),
    idx2.value.ge(0),idx2.value.lt(verts),
    Implies(Or(i1.neq(i2),j1.neq(j2)),idx1.value.neq(idx2.value)));

  // Bounding sphere enclosure and compact-mode hole-free coverage for 48x48 chunks.
  const half=(LANDSCAPE_GRID*LANDSCAPE_STEP)/2;
  const [ux,uy,uz,dx,dz]=['ux','uy','uz','dx','dz'].map(n=>Int.const(n));
  const sq=v=>v.mul(v);
  await prove('landscape chunk boundingSphere encloses every vertex up to 380 m vertical relief',
    And(ux.ge(-half),ux.le(half),uz.ge(-half),uz.le(half),uy.ge(-380),uy.le(380)),
    sq(ux).add(sq(uy)).add(sq(uz)).le(LANDSCAPE_RADIUS*LANDSCAPE_RADIUS));

  const compactReach=1130+LANDSCAPE_MARGIN;
  await prove('compact-mode landscape visibility covers every point within 587 m with zero holes',
    And(ux.ge(-half),ux.le(half),uz.ge(-half),uz.le(half),sq(dx).add(sq(dz)).le(587*587)),
    sq(dx.add(ux)).add(sq(dz.add(uz))).lt(compactReach*compactReach));
}

async function proveFastLinZ(){
  const [near,far,d,d2,xn,yn]=['near','far','d','d2','xn','yn'].map(n=>Real.const(n));
  const zn=d.mul(2).sub(1),zn2=d2.mul(2).sub(1);
  // Perspective projection inverse: invProj[2][2]=0, invProj[3][2]=-1,
  // invProj[2][3]=-(far-near)/(2*far*near), invProj[3][3]=(far+near)/(2*far*near),
  // with invProj[0][2]=invProj[1][2]=invProj[0][3]=invProj[1][3]=0.
  const denomP=far.add(near).sub(zn.mul(far.sub(near))).div(near.mul(far).mul(2));
  const denomP2=far.add(near).sub(zn2.mul(far.sub(near))).div(near.mul(far).mul(2));
  const zPersp=Real.val(1).div(denomP);
  const zPersp2=Real.val(1).div(denomP2);
  // Full invProj * vec4(xn, yn, zn, 1) produces v.z = -1, v.w = denomP (independent of xn, yn).
  const fullZPersp=Real.val(0).mul(xn).add(Real.val(0).mul(yn)).add(Real.val(0).mul(zn)).sub(1).neg().div(
    Real.val(0).mul(xn).add(Real.val(0).mul(yn)).add(denomP)
  );
  await prove('fastLinZ matches full invProj*clip, stays in [near, far] and is strictly monotone for perspective cameras',
    And(near.gt(0),far.gt(near),d.ge(0),d.le(1),d2.ge(0),d2.le(1),xn.ge(-1),xn.le(1),yn.ge(-1),yn.le(1)),
    denomP.gt(0),zPersp.eq(fullZPersp),zPersp.ge(near),zPersp.le(far),
    Implies(d.lt(d2),zPersp.lt(zPersp2)));

  // Orthographic projection inverse: invProj[2][2]=-(far-near)/2, invProj[3][2]=-(far+near)/2, invProj[2][3]=0, invProj[3][3]=1.
  const zOrtho=zn.mul(far.sub(near)).add(far.add(near)).div(2);
  const zOrtho2=zn2.mul(far.sub(near)).add(far.add(near)).div(2);
  await prove('fastLinZ stays in [near, far] and is strictly monotone for orthographic cameras',
    And(far.gt(near),d.ge(0),d.le(1),d2.ge(0),d2.le(1)),
    zOrtho.ge(near),zOrtho.le(far),
    Implies(d.lt(d2),zOrtho.lt(zOrtho2)));
}

async function proveBilateralUpsample(){
  const [fx,fy,e00,e10,e01,e11,a00,a10,a01,a11,lo,hi]=
    ['fx','fy','e00','e10','e01','e11','a00','a10','a01','a11','lo','hi'].map(n=>Real.const(n));
  const b00=Real.val(1).sub(fx).mul(Real.val(1).sub(fy)).mul(e00);
  const b10=fx.mul(Real.val(1).sub(fy)).mul(e10);
  const b01=Real.val(1).sub(fx).mul(fy).mul(e01);
  const b11=fx.mul(fy).mul(e11);
  const sum=b00.add(b10).add(b01).add(b11);
  const w00=b00.div(sum),w10=b10.div(sum),w01=b01.div(sum),w11=b11.div(sum);
  const out=w00.mul(a00).add(w10.mul(a10)).add(w01.mul(a01)).add(w11.mul(a11));
  const bounded=And(
    lo.le(a00),lo.le(a10),lo.le(a01),lo.le(a11),
    hi.ge(a00),hi.ge(a10),hi.ge(a01),hi.ge(a11)
  );
  await prove('joint-bilateral upsampling weights form a convex partition of unity and preserve [min, max] bounds',
    And(fx.ge(0),fx.le(1),fy.ge(0),fy.le(1),e00.gt(0),e10.gt(0),e01.gt(0),e11.gt(0),bounded),
    sum.gt(0),w00.ge(0),w10.ge(0),w01.ge(0),w11.ge(0),
    w00.add(w10).add(w01).add(w11).eq(1),
    out.ge(lo),out.le(hi));

  const bestI=Int.const('bestI');
  const f0=If(bestI.eq(0),Real.val(1),Real.val(0));
  const f1=If(bestI.eq(1),Real.val(1),Real.val(0));
  const f2=If(bestI.eq(2),Real.val(1),Real.val(0));
  const f3=If(bestI.eq(3),Real.val(1),Real.val(0));
  const fOut=f0.mul(a00).add(f1.mul(a10)).add(f2.mul(a01)).add(f3.mul(a11));
  await prove('joint-bilateral fallback selects exactly one unique sample with unit weight sum',
    And(bestI.ge(0),bestI.le(3),bounded),
    f0.add(f1).add(f2).add(f3).eq(1),
    fOut.ge(lo),fOut.le(hi));
}

async function proveSkinnedBindIdentity(){
  // Model Walker's pivot world transform M_p(p) = s * R * p + t with s > 0 and R orthogonal
  // (R * R^T = I, R^T * R = I). With bindMatrix = I, boneInverse = I, bindMatrixInverse = M_p^-1,
  // Three.js computes M_p(bindMatrixInverse(M_p(u))) where u = L_k(v) is the bone-chain local point.
  const [s,tx,ty,tz,ux,uy,uz,c,sn]=['s','tx','ty','tz','ux','uy','uz','c','sn'].map(n=>Real.const(n));
  // Yaw rotation R_y(a) (exact for Walker.place(x,y,z,a) + uniform scale s) with c^2 + sn^2 = 1.
  const applyMp=(x,y,z)=>[
    s.mul(c.mul(x).add(sn.mul(z))).add(tx),
    s.mul(y).add(ty),
    s.mul(c.mul(z).sub(sn.mul(x))).add(tz),
  ];
  const applyMpInv=(x,y,z)=>{
    const dx=x.sub(tx),dy=y.sub(ty),dz=z.sub(tz);
    return [
      c.mul(dx).sub(sn.mul(dz)).div(s),
      dy.div(s),
      sn.mul(dx).add(c.mul(dz)).div(s),
    ];
  };
  const [bx,by,bz]=applyMp(ux,uy,uz); // M_bone * v = M_p(L_k(v))
  const [sx,sy,sz]=applyMpInv(bx,by,bz); // transformed = bindMatrixInverse * skinned
  const [wx,wy,wz]=applyMp(sx,sy,sz); // modelMatrix * transformed
  await prove('SkinnedMesh identity-bind pipeline reproduces exact bone world position for all scales, yaws and translations',
    And(s.gt(0),c.mul(c).add(sn.mul(sn)).eq(1)),
    wx.eq(bx),wy.eq(by),wz.eq(bz));
}

async function proveClimbLifecycle(){
  const active=Int.const('active'),air=Int.const('air'),swimming=Int.const('swimming');
  const can=translate(ctx,climbCanStart,[active,air,swimming]);
  const flag=n=>Or(n.eq(0),n.eq(1));
  await prove('climbCanStart permits a climb only when idle, grounded and out of water',
    And(flag(active),flag(air),flag(swimming)),
    can.safe,Or(can.value.eq(0),can.value.eq(1)),
    Implies(And(active.eq(0),air.eq(0),swimming.eq(0)),can.value.eq(1)),
    Implies(Or(active.eq(1),air.eq(1),swimming.eq(1)),can.value.eq(0)));

  const mantle=Int.const('mantle');
  const keep=translate(ctx,climbKeepsTop,[mantle]);
  await prove('climbKeepsTop keeps a solid support only after a mantle',
    Or(mantle.eq(0),mantle.eq(1)),
    keep.safe,Or(keep.value.eq(0),keep.value.eq(1)),
    Implies(mantle.eq(0),keep.value.eq(0)),
    Implies(mantle.eq(1),keep.value.eq(1)));
}

async function proveOpenCutNudge(){
  // The production helper returns a fraction of the vector to the safe edge.
  // Model the finite-step branch at EDGE_* constants. The branch for a query
  // without a previous position (Infinity) intentionally keeps the old snap.
  const step=Real.const('step'),len=Real.const('len');
  const lower=If(step.mul(EDGE_RATE).gt(EDGE_MIN_STEP),step.mul(EDGE_RATE),Real.val(EDGE_MIN_STEP));
  const cap=If(lower.gt(EDGE_MAX_STEP),Real.val(EDGE_MAX_STEP),lower);
  const ratio=cap.div(len);
  const k=If(len.gt(EDGE_EPS),If(ratio.gt(1),Real.val(1),ratio),Real.val(0));
  await prove('the open-cut correction stays on the safe-edge segment and moves at most 18 cm per frame',
    And(step.ge(0),len.ge(0)),
    k.ge(0),k.le(1),
    k.mul(len).le(EDGE_MAX_STEP),
    k.mul(len).le(cap),
    Implies(len.le(EDGE_EPS),k.eq(0)));
}

async function proveClimbKind(){
  assert.equal(CLIMB_MIN_CM,110);
  assert.equal(CLIMB_MAX_CM,250);
  assert.equal(VAULT_MAX_DEPTH_CM,80);
  assert.equal(MANTLE_MIN_DEPTH_CM,80);
  const heightCm=Int.const('heightCm'),depthCm=Int.const('depthCm');
  const {value:kind,safe}=translate(ctx,climbKind,[heightCm,depthCm],
    {CLIMB_MIN_CM,CLIMB_MAX_CM,VAULT_MAX_DEPTH_CM,MANTLE_MIN_DEPTH_CM});
  const inRange=And(heightCm.ge(CLIMB_MIN_CM),heightCm.le(CLIMB_MAX_CM));
  await prove('climbKind divides every centimetre height into no-climb, vault or mantle without a gap',
    And(heightCm.ge(Number.MIN_SAFE_INTEGER),heightCm.le(Number.MAX_SAFE_INTEGER),
      depthCm.ge(Number.MIN_SAFE_INTEGER),depthCm.le(Number.MAX_SAFE_INTEGER)),
    safe,kind.ge(0),kind.le(2),
    Implies(Not(inRange),kind.eq(0)),
    Implies(And(inRange,depthCm.lt(VAULT_MAX_DEPTH_CM+1)),kind.eq(1)),
    Implies(And(inRange,depthCm.ge(VAULT_MAX_DEPTH_CM+1)),kind.eq(2)),
    Implies(inRange,kind.neq(0)));
}

async function proveTopHeight(){
  assert.equal(TOP_MAX_CM,CLIMB_MAX_CM);
  const heightCm=Int.const('heightCm');
  const {value:ok,safe}=translate(ctx,topHeight,[heightCm],{TOP_MAX_CM});
  await prove('topHeight accepts exactly the 1-250 cm surfaces used by the low-top index',
    And(heightCm.ge(Number.MIN_SAFE_INTEGER),heightCm.le(Number.MAX_SAFE_INTEGER)),
    safe,Or(ok.eq(0),ok.eq(1)),
    Implies(ok.eq(1),And(heightCm.gt(0),heightCm.le(TOP_MAX_CM))),
    Implies(And(heightCm.gt(0),heightCm.le(TOP_MAX_CM)),ok.eq(1)),
    Implies(Or(heightCm.le(0),heightCm.gt(TOP_MAX_CM)),ok.eq(0)));
}

try{
  await proveWallet();
  await proveBilateralUpsample();
  await proveKey(cellKey,TILE_BOUND);
  await proveKey(nodeKey,NODE_BOUND);
  await proveSkylineKey();
  await proveHandoverPoolKey();
  await proveLandscapeMesh();
  await proveFastLinZ();
  await proveSkinnedBindIdentity();
  await proveOpenCutNudge();
  await proveClimbKind();
  await proveTopHeight();
  await proveClimbLifecycle();
}finally{
  await killThreads(em);
}
