import {compileWorld} from '../world-compiler.mjs'
const incoming=process.argv[2]
if(!incoming) throw Error('Supply a JSON file exported from the inspector')
await compileWorld({incoming})
