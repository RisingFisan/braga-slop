import {init,killThreads} from 'z3-solver';
import assert from 'node:assert/strict';
import {balanceAfter,CASH_LIMIT} from '../src/progress/balance.js';
import {cellKey,nodeKey} from '../src/world/spatial.js';
import {translate} from './integers.mjs';
import {TILE_BOUND,NODE_BOUND} from './domains.mjs';

const {Context,em}=await init();
const ctx=new Context('braga');
const {Int,And,Or,Not,Implies,Solver}=ctx;

async function prove(name,assumptions,...claims){
  const solver=new Solver();
  solver.set('timeout',10000);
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

try{
  await proveWallet();
  await proveKey(cellKey,TILE_BOUND);
  await proveKey(nodeKey,NODE_BOUND);
}finally{
  await killThreads(em);
}
