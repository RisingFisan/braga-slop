import {spawnSync} from 'node:child_process'
import {loadImport} from '../world-compiler.mjs'

// Compile the whole district once. Each isolated test still receives its
// own copy of the input, including a separate object per streamed row.
const {directory}=await loadImport()
const run=spawnSync(process.execPath,['--test','--test-concurrency=3','test/*.test.mjs'],{
  stdio:'inherit',env:{...process.env,BRAGA_TEST_IMPORT:directory}
})
if(run.error) throw run.error
process.exitCode=run.status??1
