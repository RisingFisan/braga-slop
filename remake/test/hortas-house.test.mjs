import test from 'node:test'
import assert from 'node:assert/strict'
import {hortasHouse} from '../dist/hortasHouse.js'

const length=Math.hypot(15.8,27.1)
function frontage(grade){
  const doors=[],faces=[]
  hortasHouse(length,12,(x,limit)=>{
    doors.push(x)
    return grade(x,limit)
  },(...p)=>p,(tint,...points)=>faces.push({tint,points}))
  return {doors,faces}
}

test('Campo das Hortas has seven balconies and level door sills in bays three and five',()=>{
  const grade=x=>x*.015
  const {doors,faces}=frontage(grade)
  assert.deepEqual(doors.map(x=>Math.floor(x/length*7)+1),[3,5])
  const openings=faces.filter(f=>f.tint===0x174137)
  assert.equal(openings.length,7)
  for(const [i,x] of doors.entries()){
    const [a,b]=openings[i?4:2].points
    assert.equal(a[1],grade(x))
    assert.equal(b[1],a[1])
  }
  assert.equal(faces.filter(f=>f.points.every(p=>p[2]===.7)).length,7)
  // The actual snapshot drops .30 m below the building base at the north end.
  const bases=faces.filter(f=>f.points.every(p=>p[2]===.23)&&f.points[0][1]<0)
  assert.equal(bases.length,8)
  assert.ok(bases.every(f=>f.points[0][1]<-.30))
  const peak=Math.max(...faces.flatMap(f=>f.points.map(p=>p[1])))
  assert.ok(peak>14&&peak<15)
  for(const {points} of faces){
    for(const [x,y,z] of points){
      assert.ok(x>=0&&x<=length&&Number.isFinite(y)&&Number.isFinite(z))
    }
    // Both triangles emitted by buildings.bake must have a usable normal.
    for(const [a,b,c] of [[points[0],points[1],points[2]],[points[0],points[2],points[3]]]){
      const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i])
      assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8)
    }
  }
  assert.equal(frontage(()=>undefined).faces.filter(f=>f.tint===0x174137).length,5)
})
