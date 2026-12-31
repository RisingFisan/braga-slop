import {spawnSync} from 'node:child_process'
import {mkdirSync,readdirSync} from 'node:fs'

mkdirSync('../.cache/remake',{recursive:true})
const suites=readdirSync('test/browser').filter(name=>name.endsWith('-browser.mjs')).sort()
if(!suites.length) throw Error('No browser suites found')
for(const suite of suites){
  console.log('Running',suite)
  const result=spawnSync(process.execPath,['test/browser/'+suite],{stdio:'inherit'})
  if(result.error) throw result.error
  if(result.status!==0) throw Error(suite+' failed with '+(result.signal??result.status))
}
console.log(suites.length,'offline browser suites passed')
