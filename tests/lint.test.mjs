import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {HELP, parseArgs, unusedImports, lintRepository} from '../tools/lint.mjs';

test('lint parser reports unused imports but keeps used default and named bindings',()=>{
  const unused=unusedImports(
    "import Default, {used, dead} from './a.js';\n"+
    "import * as ns from './b.js';\n"+
    "import './side-effect.js';\n"+
    "console.log(Default, used, ns.value);\n",
    'sample.js'
  );
  assert.deepEqual(unused.map(item=>item.name).sort(),['dead']);
  assert.equal(unused[0].line,1);
  assert.throws(()=>unusedImports('import {x from "./bad.js";','bad.js'),/bad\.js/);
  assert.match(HELP,/unused imports/);
  assert.deepEqual(parseArgs(['--update-baseline']).updateBaseline,true);
  assert.throws(()=>parseArgs(['--nope']),/Unknown option/);
});

test('repository lint passes with the checked-in baseline',()=>{
  const result=lintRepository();
  assert.deepEqual(result.parseErrors,[]);
  assert.deepEqual(result.violations,[]);
  assert.ok(result.checkedFiles>100);
});

test('new files with unused imports fail until deliberately added to the baseline',()=>{
  const dir=mkdtempSync(join(tmpdir(),'boc-lint-'));
  try{
    mkdirSync(join(dir,'src'),{recursive:true});
    mkdirSync(join(dir,'tools'),{recursive:true});
    writeFileSync(join(dir,'src','new.js'),"import {unused} from './other.js';\nexport const ok=1;\n");
    const baselinePath=join(dir,'tools','lint-baseline.txt');
    writeFileSync(baselinePath,'# empty\n');
    const first=lintRepository({root:dir,baselinePath});
    assert.equal(first.violations.length,1);
    assert.equal(first.violations[0].file,'src/new.js');
    assert.equal(first.violations[0].name,'unused');
    lintRepository({root:dir,baselinePath,updateBaseline:true});
    assert.match(readFileSync(baselinePath,'utf8'),/src\/new\.js/);
    const second=lintRepository({root:dir,baselinePath});
    assert.deepEqual(second.violations,[]);
  }finally{
    rmSync(dir,{recursive:true,force:true});
  }
});
