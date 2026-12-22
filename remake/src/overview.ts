import {west,east,north,south} from './district.js'
import {drives} from './drive.js'

export function overview(roads:number[][]){
  const panel=document.createElement('aside')
  const map=document.createElement('canvas')
  map.width=1000
  map.height=800
  panel.hidden=true
  panel.append(map)
  document.body.append(panel)
  const ctx=map.getContext('2d')!
  const X=(x:number)=>(x-west)*map.width/(east-west)
  const Z=(z:number)=>(z-north)*map.height/(south-north)
  ctx.fillStyle='#13272e'
  ctx.fillRect(0,0,map.width,map.height)
  ctx.lineCap='round'
  for(const segment of roads){
    ctx.strokeStyle=segment[4]!>5?'#b4dadb':'#678c93'
    ctx.lineWidth=Math.max(1.5,segment[4]!*.54)
    ctx.beginPath()
    ctx.moveTo(X(segment[0]!),Z(segment[1]!))
    ctx.lineTo(X(segment[2]!),Z(segment[3]!))
    ctx.stroke()
  }
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font='bold 24px system-ui'
  drives.forEach(({x,z,name},i)=>{
    ctx.fillStyle='#ffc379'
    ctx.beginPath()
    ctx.arc(X(x),Z(z),21,0,Math.PI*2)
    ctx.fill()
    ctx.fillStyle='#13272e'
    ctx.fillText(String(i+1),X(x),Z(z))
    const label=document.createElement('div')
    label.textContent=(i+1)+' · '+name
    panel.append(label)
  })
  const marker=document.createElement('span')
  const parked=document.createElement('strong')
  parked.textContent='P'
  parked.title='Ria 1.4'
  parked.hidden=true
  panel.append(parked,marker)
  function showCar(car?:{x:number;z:number}){
    parked.hidden=!car
    if(!car) return
    parked.style.left=X(car.x)/10+'%'
    parked.style.top=Z(car.z)/8+'%'
  }
  function showMap(x:number,z:number,yaw:number,toggle=false){
    if(toggle) panel.hidden=!panel.hidden
    if(panel.hidden) return
    marker.style.left=X(x)/10+'%'
    marker.style.top=Z(z)/8+'%'
    marker.style.transform='translate(-50%,-50%) rotate('+yaw+'rad)'
  }
  return {showMap,showCar}
}
