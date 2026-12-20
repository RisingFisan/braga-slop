import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,statSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compile} from '../tools/build.mjs';

const html=readFileSync('index.html','utf8');

function assertOffline(html){
  assert.doesNotMatch(html,/<script\b[^>]*\bsrc=/i);
  assert.doesNotMatch(html,/<link\b[^>]*rel=["']?stylesheet["']?[^>]*href=["']?https?:/i);
  assert.doesNotMatch(html,/<img\b[^>]*src=["']?https?:/i);
  assert.doesNotMatch(html,/@import\s+url\(\s*["']?https?:/i);
  assert.doesNotMatch(html,/sourceMappingURL=https?:/i);
}

test('the release is one offline HTML file with no external runtime assets',()=>{
  const size=statSync('index.html').size;
  assert.ok(size>10*1048576&&size<=100*1048576);
  assertOffline(html);
});

test('the single build embeds both character atlases and all base material sets',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'braga-edition-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const out=join(dir,'index.html');
  for(const path of ['assets/people.webp','hd/people.webp','hd/streets-512.bc3']){
    assert.ok(html.includes(readFileSync(path).toString('base64')),path);
  }
  for(const id of ['Asphalt012','Grass001','Plaster001','Concrete034']){
    for(const layer of ['Color','NormalGL','Roughness']){
      const path='hd/'+id+'_1K-JPG_'+layer+'.jpg';
      const encoded=readFileSync(path).toString('base64');
      assert.ok(html.includes(encoded),path);
    }
  }
  writeFileSync(out,'stale');
  await assert.rejects(compile({out,check:true}),/Run npm run build/);
  assert.equal(readFileSync(out,'utf8'),'stale');
});

test('the embedded notices keep the required attribution and licences',()=>{
  for(const phrase of [
    'OpenStreetMap',
    'Open Database License',
    'Microsoft',
    'CDLA',
    'Direção-Geral do Território',
    'Creative Commons Attribution 4.0',
    'EUBUCCO',
    'Mapzen Terrain Tiles',
  ])assert.match(html,new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
});
