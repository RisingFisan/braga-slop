import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';

const html=readFileSync('index.html','utf8');

test('the release is one offline HTML file with no external runtime assets',()=>{
  assert.ok(statSync('index.html').size>10*1048576);
  assert.doesNotMatch(html,/<script\b[^>]*\bsrc=/i);
  assert.doesNotMatch(html,/<link\b[^>]*rel=["']?stylesheet["']?[^>]*href=["']?https?:/i);
  assert.doesNotMatch(html,/<img\b[^>]*src=["']?https?:/i);
  assert.doesNotMatch(html,/@import\s+url\(\s*["']?https?:/i);
  assert.doesNotMatch(html,/sourceMappingURL=https?:/i);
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
