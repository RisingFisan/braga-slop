import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const rows=text=>text.split(/\r?\n/).filter(line=>line.startsWith('| ')&&!line.startsWith('| ---')).map(line=>line.split('|').slice(1,-1).map(s=>s.trim()))

test('every job in the original guide has one migration decision and playable check',()=>{
  const guide=read('../../LANDMARKS.md').split('## Jobs in Braga')[1]
  const inventory=read('../feature-inventory.md')
  const jobs=rows(guide).slice(1).map(row=>row[0])
  const tracked=rows(inventory.split('## Original job checklist')[1]).slice(1)
  assert.ok(jobs.length>0)
  assert.deepEqual(tracked.map(row=>row[0]).sort(),jobs.sort())
  for(const [name,decision,check] of rows(inventory)){
    if(decision==='Decision and reason') continue
    assert.match(decision,/^(Retained|Redesigned|Deferred|Retired) .+/,name)
    assert.ok(check?.length>10,name)
  }
})
