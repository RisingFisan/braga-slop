import {finishMaps,packMaps,streetMaps,type Batch} from './surfaceMaps.js'

self.onmessage=({data}:MessageEvent<Batch>)=>{
  const {packet,transfer}=packMaps(data==='street'?streetMaps():finishMaps())
  self.postMessage(packet,{transfer})
}
