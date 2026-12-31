import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { strict as assert } from 'node:assert'
import { cell, Stream, windowAt } from '../dist/cells.js'

const dir = new URL('../../.cache/remake/footprints', import.meta.url)
await mkdir(dir, {recursive:true})
const source = new URL('../../assets/city.json.gz', import.meta.url)
const {buildings} = JSON.parse(gunzipSync(await readFile(source)))
const route = [[-376,-27], [-280,-27], [-184,-27], [-88,-27], [8,-27], [-376,-27]]
const chunks = new Map(route.flatMap(([x,z]) => windowAt(x,z)).map(key => [key, []]))
// Index by bounds so a footprint remains available on either side of a seam.
// The snapshot row number identifies a shared footprint within this fixture only.
for (const [row, [id,,,,packed]] of buildings.entries()) {
  const rings = packed.map(ring => ring.map(n => n / 10))
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const ring of rings) for (let i=0; i<ring.length; i+=2) {
    left = Math.min(left, ring[i])
    right = Math.max(right, ring[i])
    top = Math.min(top, ring[i+1])
    bottom = Math.max(bottom, ring[i+1])
  }
  const [a,b] = cell(left,top), [c,d] = cell(right,bottom)
  for (let x=a; x<=c; x++) for (let z=b; z<=d; z++)
    chunks.get(`${x},${z}`)?.push({row,id,rings})
}
const file = key => new URL(key+'.json', dir)
for (const [key, records] of chunks) await writeFile(file(key), JSON.stringify(records))
const stream = new Stream()
const load = async (key, signal) => JSON.parse(await readFile(file(key), {signal,encoding:'utf8'}))
let initial
for (const [x,z] of route) {
  await stream.move(x,z,load)
  const rows = new Set([...stream.resident.values()].flat().map(r => r.row))
  assert.equal(stream.resident.size,9)
  assert.ok(rows.size)
  if (!initial) initial = rows
  else if (x === route[0][0]) assert.deepEqual(rows,initial)
  console.log({x,z,footprints:rows.size})
}
