import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

// Use the bundler's resolved graph, including re-exports, rather than trying
// to infer dependencies from file names or matching JS with a regular expression.
const {metafile:{inputs}}=await build({
  entryPoints:['src/main.js'],bundle:true,packages:'external',metafile:true,write:false
});

test('the game import graph is acyclic',()=>{
  const visited=new Set(),stack=[];
  function visit(file){
    if(stack.includes(file))assert.fail(`Import cycle: ${[...stack.slice(stack.indexOf(file)),file].join(' -> ')}`);
    if(visited.has(file))return;
    stack.push(file);
    for(const dep of inputs[file].imports)if(!dep.external)visit(dep.path);
    stack.pop();
    visited.add(file);
  }
  visit('src/main.js');
});

test('world, progress and jobs are usable without the browser or renderer',()=>{
  const pure=file=>/^src\/(core|world|settings|jobs|progress)\//.test(file)||
    /^src\/vehicles\/(models|placement|flight)\.js$/.test(file);
  for(const [file,{imports}] of Object.entries(inputs)){
    if(!pure(file))continue;
    for(const {path} of imports){
      // Paving clips polygons with holes in the simulation. Earcut is pure
      // geometry. Verify its resolved dependency graph separately below.
      if(file==='src/world/paving.js'&&path==='earcut')continue;
      assert.ok(pure(path),`${file} depends on ${path}`);
      if(file.startsWith('src/world/'))assert.match(path,/^src\/(core|world)\//,`${file} depends on ${path}`);
      if(file.startsWith('src/core/'))assert.match(path,/^src\/core\//,`${file} depends on ${path}`);
    }
  }
});

test('paving triangulation has no browser, renderer or native dependencies',async()=>{
  const {metafile:{inputs}}=await build({
    stdin:{contents:"export {default} from 'earcut'",resolveDir:process.cwd()},
    bundle:true,platform:'neutral',mainFields:['module','main'],metafile:true,write:false
  });
  for(const [file,{imports}] of Object.entries(inputs)){
    if(file!=='<stdin>')assert.match(file,/^node_modules\/earcut\//);
    assert.ok(imports.every(dep=>!dep.external));
  }
});
