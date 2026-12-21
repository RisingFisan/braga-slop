import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readSnapshot} from '../tools/snapshot.mjs';
import {checkStreetApproval} from '../tools/street-approval.mjs';
import {lanes} from '../src/world/sites/tecmaia.js';

test('the separate TecMaia checklist covers each local lane once, including unnamed links',()=>{
  const report=execFileSync(process.execPath,['tools/street-progress.mjs','--tecmaia'],{encoding:'utf8'});
  const rows=report.trimEnd().split(/\r?\n/).slice(1);
  assert.equal(rows.length,lanes.length);
  rows.forEach((line,i)=>{
    const [id,hash,label,x,z,u,v,visual,behaviour]=line.split('\t'),p=lanes[i][2];
    assert.equal(Number(id),i);
    assert.ok(label&&!['(walk)','(unnamed)'].includes(label),'identify TecMaia link '+id+' in review');
    if(i===2)assert.equal(label,'Rotunda Cidade da Maia');
    assert.match(hash,/^[a-f0-9]{16}$/);
    assert.deepEqual([x,z,u,v],[p[0],p[1],p.at(-2),p.at(-1)].map(n=>String(Math.round(n*100)/100)));
    for(const state of [visual,behaviour])assert.notEqual(state,'unassessed');
  });
});

test('street completion requires a dated affirmative decision and reopening clears it',()=>{
  const row={id:1,visual:'done',behaviour:'done'};
  const approval={approved:true,date:'2026-12-19',decision:'User approved test street 1'};
  for(const userApproval of [undefined,{}, {...approval,approved:false},
    {...approval,date:'2026-02-31'},{...approval,decision:' '}]){
    assert.throws(()=>checkStreetApproval({...row,userApproval}),/user approval/);
  }
  assert.doesNotThrow(()=>checkStreetApproval({...row,userApproval:approval}));
  assert.throws(()=>checkStreetApproval({...row,visual:'review'}),/both tracks/);
  const reopened={id:1,visual:'active',behaviour:'review'};
  assert.throws(()=>checkStreetApproval({...reopened,userApproval:approval}),/stale/);
  assert.doesNotThrow(()=>checkStreetApproval(reopened));
});

test('street ledger validates against the map and lists every road including unnamed ones',()=>{
  const {roads,names}=readSnapshot().city;
  const report=execFileSync(process.execPath,['tools/street-progress.mjs','--all'],
    {encoding:'utf8',maxBuffer:16*1024*1024});
  const rows=report.trimEnd().split(/\r?\n/).slice(1);
  assert.equal(rows.length,roads.length);
  rows.forEach((line,i)=>{
    const [id,hash,name,x,z]=line.split('\t');
    assert.equal(Number(id),i);
    assert.match(hash,/^[a-f0-9]{16}$/);
    assert.equal(name,names[roads[i][4]]||'(unnamed)');
    assert.equal(Number(x),roads[i][5][0]/10);
    assert.equal(Number(z),roads[i][5][1]/10);
  });
});
