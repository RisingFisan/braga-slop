import {readFileSync,writeFileSync} from 'node:fs'
import {decode,encode} from '../dist/authoring.js'
import {loadImport,distribute} from '../world-compiler.mjs'
import {reconcile} from './reconcile.mjs'

const [input='world/authored/city.json',output]=process.argv.slice(2)
const edits=decode(readFileSync(input,'utf8'))
const {base}=await loadImport()
const {changes,issues,proposal}=reconcile(base.index,edits)
console.log(JSON.stringify({input,changes,issues},null,2))
if(!proposal) process.exitCode=1
else{
  const json=encode(proposal)
  distribute(base.index,base.keys,decode(json))
  if(output) writeFileSync(output,json+'\n',{flag:'wx'})
}
