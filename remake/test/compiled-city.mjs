import {readFileSync} from 'node:fs'
import {importCity as build} from '../compiler/import-city.mjs'

// The test runner supplies a fresh, fingerprinted import. Keep individual
// test files runnable from a checkout without requiring a previous build.
export function importCity(){
  const directory=process.env.BRAGA_TEST_IMPORT
  if(!directory) return build()
  const read=name=>JSON.parse(readFileSync(directory+'/'+name+'.json','utf8'))
  const {keys,segments,buildingCount}=read('index')
  return {chunks:new Map(keys.map(key=>[key,read(key)])),metadata:read('metadata'),segments,buildingCount}
}
