// The session and car share a 120 Hz time base. At most 200 ms of a
// delayed frame is playable. Discard excess time for every system together.
export const stepSeconds=1/120
export class Simulation {
  private remaining=0
  advance(elapsedMs:number,playing:boolean,step:(seconds:number)=>void){
    if(!playing){this.remaining=0;return 0}
    this.remaining+=Math.max(0,Math.min(200,elapsedMs))*120
    const count=Math.floor((this.remaining+1e-6)/1000)
    this.remaining-=count*1000
    for(let i=0;i<count;i++) step(stepSeconds)
    return count*stepSeconds
  }
}
