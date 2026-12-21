import {build} from 'esbuild';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const path=name=>fileURLToPath(new URL(name,import.meta.url));
const {outputFiles}=await build({
  entryPoints:[path('editor.js')],bundle:true,format:'iife',target:'es2022',write:false
});
const out=path('../../.cache/critical-office.html');
mkdirSync(path('../../.cache/'),{recursive:true});
writeFileSync(out,readFileSync(path('editor.html'),'utf8')
  .replace('/*editor*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script')));
console.log('Open in a browser: '+out);
