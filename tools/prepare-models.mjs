// Optional artist pipeline. The shipped GLB and motion tracks are ordinary
// build inputs, so playing or compiling the city needs no asset downloads.
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {unzipSync} from 'fflate';
import {CARS} from '../src/vehicles/models.js';

const dir='.cache/realism/';
mkdirSync(dir,{recursive:true});
function source(file,url,digest){
  if(!existsSync(dir+file))execFileSync('curl',['-fsSL','--retry','2',url,'-o',dir+file]);
  const data=readFileSync(dir+file);
  if(createHash('sha256').update(data).digest('hex')!==digest)throw Error('Asset changed. Review '+url);
  return data;
}
const raw='https://raw.githubusercontent.com/';
source('base.obj',raw+'makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj',
  '8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c');
const prefix=raw+'Shriinivas/cmubvh/3bc9c75c481ac6e622f3c378369b293d8de9be45/Sequence-';
for(const [id,digest] of Object.entries({
  '02_01':'12f21f7eb049e47f5aa75b43cc10a3ffee39de6bcb3761cccc289a27ec10bc12',
  '02_03':'4315596a90a79dbcd34c333f15564586f532609e0e3a4e7f2ee482ab72cc27d1',
  '14_01':'0fca98de670fab6a7cdba752232673a0c4097cd313ac1ac2d1a1373434c6d16f'
})){
  const file=id+'.zip',path=id.startsWith('14')?'010-014/14':'001-009/02';
  const zip=source(file,prefix+path+'/Data/'+file,digest);
  writeFileSync(dir+id+'.bvh',unzipSync(zip)[id+'.bvh']);
}
writeFileSync(dir+'cars.json',JSON.stringify(CARS));
execFileSync(process.env.PYTHON||'python',['tools/motion.py'],{stdio:'inherit'});
execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','--python-exit-code','1',
  '--python','tools/street-models.py'],{stdio:'inherit'});
