import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {readFile, writeFile} from 'node:fs/promises'
import {compileWorld} from './world-compiler.mjs'

// Node tools import the JSON directly. Both browser bundles use the same
// manifest as the cell index, so rebuilding map data needs no engine bundle.
const worldData={name:'world-data',setup(builder){
  // The same site builders run in Node against tsc output and in both
  // browser bundles against TypeScript. Never evaluate both module trees.
  builder.onResolve({filter:/^\.\.\/dist\/.*\.js$/},args=>({
    path:resolve(args.resolveDir,args.path.replace('../dist/','../src/').replace(/\.js$/,'.ts'))
  }))
  builder.onLoad({filter:/[\\/]world[\\/]manifest\.json$/},()=>({
    contents:'export default globalThis.fixture.world',loader:'js'
  }))
}}

async function bundle(name) {
  const result = await build({entryPoints:['src/'+name+'.ts'],bundle:true,plugins:[worldData],alias:{
    'three/addons':fileURLToPath(new URL('./node_modules/three/examples/jsm',import.meta.url)),
    'three/webgpu':fileURLToPath(new URL('./node_modules/three/build/three.webgpu.js',import.meta.url)),
    'three/tsl':fileURLToPath(new URL('./node_modules/three/build/three.tsl.js',import.meta.url)),
    three:fileURLToPath(new URL("./node_modules/three/build/three.module.js",import.meta.url))
  },minify:true,metafile:true,write:false,format:'iife',legalComments:'inline'})
  for(const [path,input] of Object.entries(result.metafile.inputs)){
    if(path.startsWith('dist/')) throw Error('Generated module in '+name+': '+path)
    if(!path.startsWith('../')&&!path.startsWith('adapters/')&&input.imports.some(i=>i.path.startsWith('../src/')))
      throw Error('Import original records through adapters: '+path)
  }
  if(!result.outputFiles[0].text.trim()) throw new Error('Empty browser bundle for '+name)
  return result.outputFiles[0].text
}

const manifest=await compileWorld()
const page=await readFile('index.html','utf8')
const engine='window.fixture.worker='+JSON.stringify(await bundle('worker'))+';'+await bundle('viewer')
await writeFile('dist/engine.js',engine)
await writeFile('dist/index.html',page.replace('<!--app-->','<script src="world/manifest.js"></script><script src="engine.js"></script>'))
console.log('Open remake/dist/index.html')

if(process.argv.includes('--portable')){
  for(const [key,file] of Object.entries(manifest.files)){
    const payload=await readFile('dist/world/'+file)
    manifest.files[key]='data:text/javascript;base64,'+payload.toString('base64')
  }
  const script='window.fixture='+JSON.stringify(manifest)+';'+engine
  await writeFile('dist/portable.html',page.replace('<!--app-->',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>'))
  console.log('Single-file copy in remake/dist/portable.html')
}
