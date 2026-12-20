// Lightweight static check for the repository's JavaScript modules.
// Acorn parses every module under src/, tools/, tests/ and verification/ and
// reports unused imports. Existing legacy files with known unused imports are
// listed in tools/lint-baseline.txt; new or edited clean files must stay clean.
//
// Usage:
//   node tools/lint.mjs
//   node tools/lint.mjs --update-baseline
import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as acorn from 'acorn';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const DIRS=['src','tools','tests','verification'];
const DEFAULT_BASELINE=join(ROOT,'tools','lint-baseline.txt');

export const HELP=`Check JavaScript modules for syntax errors and unused imports.

Usage:
  npm run lint
  node tools/lint.mjs [--update-baseline] [--root <dir>]

Options:
  --update-baseline     Rewrite tools/lint-baseline.txt with the files that
                        currently contain unused imports (legacy cleanups only).
  --root <dir>          Repository root to scan. Defaults to this checkout.
  -h, --help            Show this help.
`;

export function parseArgs(argv=[]){
  const opts={updateBaseline:false,root:ROOT,help:false};
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(arg==='-h'||arg==='--help'){opts.help=true;continue}
    if(arg==='--update-baseline'){opts.updateBaseline=true;continue}
    if(arg==='--root'){
      if(i+1>=argv.length)throw new Error('Option --root needs a value.');
      opts.root=resolve(argv[++i]);continue;
    }
    if(arg.startsWith('--root=')){opts.root=resolve(arg.slice(7));continue}
    throw new Error(`Unknown option ${arg}. Try --help.`);
  }
  return opts;
}

export function listModules(root){
  const files=[];
  const walk=dir=>{
    for(const name of readdirSync(dir)){
      if(name==='node_modules'||name==='.git'||name==='.cache'||name==='test-results')continue;
      const path=join(dir,name);
      const stat=statSync(path);
      if(stat.isDirectory())walk(path);
      else if(/\.(?:mjs|js)$/.test(name))files.push(path);
    }
  };
  for(const name of DIRS){
    const dir=join(root,name);
    if(!existsSync(dir))continue;
    if(statSync(dir).isDirectory())walk(dir);
  }
  return files.sort((a,b)=>a.localeCompare(b));
}

export function unusedImports(source,filename='module.js'){
  let ast;
  try{
    ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true});
  }catch(error){
    const loc=error.loc?`${error.loc.line}:${error.loc.column+1}: `:'';
    throw new Error(`${filename}: ${loc}${error.message}`);
  }
  const imports=[];
  for(const node of ast.body){
    if(node.type!=='ImportDeclaration')continue;
    for(const spec of node.specifiers){
      imports.push({name:spec.local.name,line:spec.loc.start.line,column:spec.loc.start.column+1});
    }
  }
  if(!imports.length)return [];
  const used=new Set();
  const visit=node=>{
    if(!node||typeof node!=='object')return;
    if(Array.isArray(node)){for(const item of node)visit(item);return}
    if(node.type==='ImportDeclaration')return;
    if(node.type==='Identifier')used.add(node.name);
    for(const key of Object.keys(node)){
      if(key==='loc'||key==='start'||key==='end')continue;
      const value=node[key];
      if(value&&typeof value==='object')visit(value);
    }
  };
  visit(ast);
  return imports.filter(item=>!used.has(item.name));
}

function readBaseline(path){
  if(!existsSync(path))return new Set();
  return new Set(readFileSync(path,'utf8').split(/\r?\n/)
    .map(line=>line.trim())
    .filter(line=>line&&!line.startsWith('#')));
}

export function lintRepository({root=ROOT,baselinePath=DEFAULT_BASELINE,updateBaseline=false}={}){
  const baseline=readBaseline(baselinePath);
  const violations=[];
  const legacy=[];
  const parseErrors=[];
  for(const file of listModules(root)){
    const rel=relative(root,file).replace(/\\/g,'/');
    let unused;
    try{
      unused=unusedImports(readFileSync(file,'utf8'),rel);
    }catch(error){
      parseErrors.push(error.message);
      continue;
    }
    if(!unused.length)continue;
    if(updateBaseline){legacy.push(rel);continue}
    if(baseline.has(rel))continue;
    for(const item of unused){
      violations.push({file:rel,line:item.line,column:item.column,name:item.name});
    }
  }
  if(updateBaseline){
    const header='# Legacy files with pre-existing unused imports. Remove a file from\n'+
      '# this list when you clean it; new files must not be added.\n';
    writeFileSync(baselinePath,header+legacy.sort().join('\n')+(legacy.length?'\n':''));
    return {baselineUpdated:legacy.length,violations,parseErrors,legacy};
  }
  return {violations,parseErrors,legacy,checkedFiles:listModules(root).length};
}

const invokedDirectly=process.argv[1]&&
  resolve(process.argv[1]).toLowerCase()===fileURLToPath(import.meta.url).toLowerCase();

if(invokedDirectly){
  try{
    const opts=parseArgs(process.argv.slice(2));
    if(opts.help){
      console.log(HELP);
    }else{
      const baselinePath=join(opts.root,'tools','lint-baseline.txt');
      const result=lintRepository({
        root:opts.root,baselinePath,
        updateBaseline:opts.updateBaseline
      });
      for(const message of result.parseErrors)console.error('lint: '+message);
      if(opts.updateBaseline){
        console.log(`lint: updated baseline with ${result.legacy.length} legacy file(s).`);
      }else{
        for(const v of result.violations)
          console.error(`${v.file}:${v.line}:${v.column} unused import "${v.name}"`);
        if(result.violations.length)
          console.error(`lint: ${result.violations.length} unused import(s) in files not listed in tools/lint-baseline.txt.`);
        else
          console.log(`lint: checked ${result.checkedFiles} modules; no new unused imports.`);
      }
      if(result.parseErrors.length||result.violations.length)process.exitCode=1;
    }
  }catch(error){
    console.error('lint: '+(error?.message||String(error)));
    process.exitCode=1;
  }
}
