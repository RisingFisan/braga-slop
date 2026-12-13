// Wired DualSense output report 0x02. WebHID takes the report ID separately;
// use the descriptor's payload size rather than assuming a firmware revision.
export async function connectDualSense(hid){
  if(!hid)return 'Open the game in Chrome or Edge for USB vibration.';
  let device;
  try{
    [device]=await hid.requestDevice({filters:[{vendorId:0x054c,productId:0x0ce6}]});
  }catch{
    return 'Click Connect DualSense USB with the mouse to allow access.';
  }
  if(!device)return 'No DualSense selected.';
  const report=device.collections.flatMap(c=>c.outputReports).find(r=>r.reportId===2);
  const bytes=report?.items.reduce((sum,item)=>sum+item.reportSize*item.reportCount,0)/8;
  if(!Number.isInteger(bytes)||bytes<47||bytes>63)return 'Connect the DualSense with a USB data cable.';
  try{
    if(!device.opened)await device.open();
  }catch{
    return 'Cannot open DualSense. Close other controller apps and retry.';
  }
  return new DualSenseMotor(device,bytes);
}

class DualSenseMotor {
  constructor(device,bytes){
    this.device=device;this.bytes=bytes;
  }
  send(strong,weak){
    const data=new Uint8Array(this.bytes);
    data[0]=3; // Select compatible vibration; leave lighting and triggers alone.
    data[2]=Math.round(weak*255);
    data[3]=Math.round(strong*255);
    return this.device.sendReport(2,data);
  }
  async playEffect(type,{duration,strongMagnitude,weakMagnitude}){
    this.cancel();
    const effect=this.effect={};
    try{
      await this.send(strongMagnitude,weakMagnitude);
      if(this.effect!==effect)return 'preempted';
      await new Promise(resolve=>{
        effect.done=resolve;
        effect.timer=setTimeout(resolve,duration);
      });
      if(this.effect!==effect)return 'preempted';
      await this.reset();
      return 'complete';
    }catch(error){
      if(this.effect===effect)this.cancel();
      throw error;
    }
  }
  cancel(){
    if(!this.effect)return;
    clearTimeout(this.effect.timer);
    this.effect.done?.();
    this.effect=null;
  }
  async reset(){
    if(!this.effect)return;
    this.cancel();
    await this.send(0,0);
  }
}
