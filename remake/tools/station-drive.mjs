import {world} from '../dist/world.js'

// Steering targets along the southbound GPS route via Rua Dom Paio Mendes,
// Rua Cruz de Pedra and Rua Cardoso Avelino. The return is one-way in places.
export const outbound=[
  ...world.centre.loop.slice(1,6),[-205.4,-173.2],[-217,-167.1],...world.centre.loop.slice(7,9),
  [-311,-125],[-316,-123],[-311,-82],[-304,-34],[-296,32],[-294.5,42],[-303,40.8],[-311,44.4],[-328,50.35],[-349,58],[-365,63],[-375,67],
  [-470,100],[-479.5,97.3],[-495,111.5],[-515,128],[-524.6,138.1],[-545,163],[-564,189],[-592,233],
  [-597,243],[-604,235],[-630,200],[-679,134],[-708,96],[-714,87],[-716.7,78],[-713,53],[-710,46]
]

export async function driveToStation(page){
  await page.keyboard.press('e')
  await page.waitForFunction(()=>window.drive?.clear)
  await page.evaluate(async points=>{
    const held=new Set()
    function hold(code,on){
      if(held.has(code)===on)return
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
      if(on)held.add(code)
      else held.delete(code)
    }
    let stalled=0,i=0,leg=0,backing=0
    for(let n=0;n<6000;n++){
      await new Promise(r=>requestAnimationFrame(r))
      const {x,z}=window.stats,{speed:v,a,steer,blocked,clear}=window.drive
      stalled=blocked?stalled+1:0
      // A pedestrian can wait a few seconds before retracing their approach.
      if(++leg>520||stalled>140||!clear) throw Error('Station drive blocked at '+[i,x,z,a])
      // Back off under normal collision checks if a pedestrian is
      // stranded against the nose of the car on a narrow bend.
      if(stalled===12&&!backing) backing=23
      if(backing){
        hold('KeyW',false)
        hold('KeyA',false)
        hold('KeyD',false)
        hold('KeyS',backing>6)
        hold('Space',backing<=6)
        backing--
        continue
      }
      let [tx,tz]=points[i],d=Math.hypot(tx-x,tz-z),last=i===points.length-1
      // Turn later at the tight corner into Rua Dom Paio Mendes.
      if(!last&&d<(i===2?3.8:i===14?3.9:5)){i++;leg=0;[tx,tz]=points[i]}
      const error=Math.atan2(tx-x,z-tz)-a
      const angle=Math.atan2(Math.sin(error),Math.cos(error))
      const control=angle-steer*(.26+v*.05)
      const brake=last&&d<1.6+v*v/18
      const crossing=window.activity.agents.some(other=>{
        const dx=other.x-x,dz=other.z-z
        const ahead=dx*Math.sin(a)-dz*Math.cos(a)
        const side=Math.abs(dx*Math.cos(a)+dz*Math.sin(a))
        if(other.foot) return other.waited<1.5&&ahead>0&&ahead<3.6+v*v/12&&side<1.38
        // Leave turning traffic room to enter Rua Cardoso Avelino.
        // Oncoming cars already in their own lane can pass normally.
        const alignment=Math.cos(a-other.a)
        const approaching=(dx*Math.cos(a)+dz*Math.sin(a))*Math.sin(other.a-a)<0
        // The long straight on Rua Cardoso Avelino has a wider
        // approach from the square than the narrow centre junctions.
        if(x< -630&&approaching&&other.speed>.15&&Math.abs(alignment)<.8&&side<5.5)
          return ahead>0&&ahead<9+v*v/12
        return other.waited<1.5&&ahead>0&&ahead<6.4+v*v/12&&Math.abs(alignment)<.8&&side<3.3
      })
      hold('Space',brake||crossing||i>8&&d<14&&v>5)
      hold('KeyW',!brake&&!crossing&&v<(Math.abs(angle)>.28||d<(i>8?25:13)?4:8))
      hold('KeyA',control<-.018)
      hold('KeyD',control>.018)
      if(brake&&v===0){
        for(const code of held)hold(code,false)
        window.testHeading=a
        return
      }
    }
    throw Error('Drive timed out at '+i)
  },outbound)
  await page.waitForFunction(()=>window.ready)
  await page.keyboard.press('e')
}
