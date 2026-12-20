import {stations} from '../src/settings/radio.js';
import {build} from 'esbuild';
import {readFileSync,writeFileSync,watch,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'fflate';

const read=p=>readFileSync(p,'utf8');
const lf=p=>read(p).replaceAll('\r\n','\n');
const font=(name,w,src,style='normal')=>'@font-face{font-family:"'+name+'";font-style:'+style+';font-weight:'+w+';font-display:swap;src:url(data:font/woff2;base64,'+readFileSync('node_modules/'+src).toString('base64')+') format("woff2")}';
const fonts=[
  font('Manrope','200 800','@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'),
  font('Hind',600,'@fontsource/hind/files/hind-latin-600-normal.woff2'),
  font('Barlow Condensed',700,'@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2'),
  font('Barlow Condensed',800,'@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'),
  font('Barlow Condensed',900,'@fontsource/barlow-condensed/files/barlow-condensed-latin-900-italic.woff2','italic'),
].join('\n');

export async function compile({minify=true,out='index.html',check=false}={}){
  const radio=Object.fromEntries(stations.flatMap(s=>s.tracks).map(({file})=>
    [file,readFileSync('assets/radio/'+file+'.ogg').toString('base64')]));
  const radioSize=Object.values(radio).reduce((total,encoded)=>total+encoded.length,0);
  if(radioSize>40*1048576)throw Error('Embedded radio exceeds 40 MiB');
  const {outputFiles}=await build({
    define:{BRAGA_CITY_AUDIO:JSON.stringify(Object.fromEntries(readdirSync('assets/city').sort()
      .filter(file=>file.endsWith('.ogg')).map(file=>[file.slice(0,-4),readFileSync('assets/city/'+file).toString('base64')]))),
      BRAGA_RADIO:JSON.stringify(radio),
      BRAGA_LIGHT:JSON.stringify(readFileSync('assets/street-light.bin.gz').toString('base64')),
      BRAGA_SCAN:JSON.stringify(readFileSync('hd/streets-512.bc3').toString('base64')),
      BRAGA_PEOPLE_FINE:JSON.stringify(readFileSync('hd/people.webp').toString('base64')),
      BRAGA_PEOPLE:JSON.stringify(readFileSync('assets/people.bin.gz').toString('base64')),
      BRAGA_PEOPLE_MAP:JSON.stringify(readFileSync('assets/people.webp').toString('base64')),
      BRAGA_MODELS:JSON.stringify(Buffer.from(gzipSync(readFileSync('assets/street.glb'),{level:6,mtime:0})).toString('base64')),
      BRAGA_HD:JSON.stringify(['Asphalt012','Grass001','Plaster001','Concrete034'].flatMap(id=>
      ['Color','NormalGL','Roughness'].map(key=>readFileSync('hd/'+id+'_1K-JPG_'+key+'.jpg').toString('base64'))))},
    entryPoints:['src/main.js'],format:'iife',bundle:true,target:'es2021',
    write:false,legalComments:'inline',minify,charset:'utf8',
  });
  const notices=[lf('THIRD_PARTY_NOTICES.md'),...readdirSync('licenses').sort().map(
    f=>'\n\n'+f+'\n\n'+lf('licenses/'+f)
  )].join('\n');
  const result=lf('src/index.html')
    .replace('OFFLINE_NOTICES',()=>notices.replaceAll('</script','<\\/script'))
    .replace('/*STYLES*/',()=>fonts+'\n'+read('src/style.css'))
    .replace('CITY_DATA',()=>readFileSync('assets/city.json.gz').toString('base64'))
    .replace('TERRAIN_DATA',()=>Buffer.from(gzipSync(readFileSync('assets/elevation.bin'),{level:8,mtime:0})).toString('base64'))
    .replace('/*BUNDLE*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'));
  if(Buffer.byteLength(result)>100*1048576)throw Error('Offline game exceeds size budget');
  if(check){
    if(!readFileSync(out).equals(Buffer.from(result)))throw Error(`${out} is out of date. Run npm run build.`);
    console.log('Verified '+out);
  }else{
    writeFileSync(out,result);
    console.log('Built '+out+' · '+(Buffer.byteLength(result)/1048576).toFixed(2)+' MiB');
  }
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await compile({check:process.argv.includes('--check')});
  if(process.argv.includes('--watch')){
    let timer;
    watch('src',{recursive:true},()=>{clearTimeout(timer);timer=setTimeout(()=>compile().catch(console.error),100)});
  }
}

