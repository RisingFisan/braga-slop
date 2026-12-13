import {parse} from 'acorn';
import assert from 'node:assert/strict';

// Translate the actual, unbundled JS arrow expression. This intentionally
// accepts only exact integer arithmetic: no coercions, calls or mutation.
// Each intermediate must be safe on the paths where JS evaluates it.
export function translate(ctx,fn,args,constants={}){
  const {Int,And,If,Not,Implies,isInt,isBool}=ctx;
  const source=Function.prototype.toString.call(fn);
  const {body}=parse(source,{ecmaVersion:2021});
  const arrow=body[0]?.expression;
  assert.ok(body.length===1&&arrow?.type==='ArrowFunctionExpression'&&!arrow.async&&arrow.expression,
    `${fn.name} must be a synchronous expression`);
  assert.equal(arrow.params.length,args.length);
  const scope=new Map();
  for(const [name,value] of Object.entries(constants)){
    assert.ok(Number.isSafeInteger(value));
    scope.set(name,Int.val(value));
  }
  for(const [i,param] of arrow.params.entries()){
    assert.equal(param.type,'Identifier');
    assert.ok(isInt(args[i]));
    scope.set(param.name,args[i]);
  }

  const safe=[];
  function integer(node,path){
    const term=expression(node,path);
    assert.ok(isInt(term),`Expected an integer in ${source}`);
    safe.push(Implies(path,And(term.ge(Number.MIN_SAFE_INTEGER),term.le(Number.MAX_SAFE_INTEGER))));
    return term;
  }
  function expression(node,path){
    if(node.type==='Identifier'&&scope.has(node.name))return scope.get(node.name);
    if(node.type==='Literal'&&Number.isSafeInteger(node.value))return Int.val(node.value);
    if(node.type==='UnaryExpression'&&node.operator==='-')return integer(node.argument,path).neg();
    if(node.type==='ConditionalExpression'){
      const test=expression(node.test,path);
      assert.ok(isBool(test),`Expected a boolean guard in ${source}`);
      return If(test,integer(node.consequent,And(path,test)),integer(node.alternate,And(path,Not(test))));
    }
    if(node.type==='BinaryExpression'){
      const a=integer(node.left,path),b=integer(node.right,path);
      switch(node.operator){
        case '+':return a.add(b);
        case '-':return a.sub(b);
        case '*':return a.mul(b);
        case '<':return a.lt(b);
        case '>':return a.gt(b);
      }
    }
    throw Error(`Unsupported expression in ${fn.name}: ${source.slice(node.start,node.end)}`);
  }
  const value=integer(arrow.body,true);
  return {value,safe:And(...safe)};
}
