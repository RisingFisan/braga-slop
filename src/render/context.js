// Initial city streaming needs ticks. Only a loss after the first complete
// scene should pause play, even if later travel has queued more tiles.
export class RenderContext {
  constructor(canvas,gl,onLoss,onRestore){
    this.canvas=canvas;
    this.gl=gl;
    this.started=false;
    this.generation=0;
    this.pending=false;
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      if(this.pending)return;
      this.generation++;
      this.pending=true;
      onLoss(this.started);
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      if(!this.pending)return;
      this.pending=false;
      onRestore();
    });
  }
  get lost(){return this.pending||this.gl.isContextLost()}
  async available(){
    // The driver can report loss before the browser delivers the event.
    while(this.lost)await new Promise(resolve=>{
      this.canvas.addEventListener('webglcontextrestored',resolve,{once:true});
    });
  }
  presented(queueLength){
    if(!this.lost&&queueLength===0)this.started=true;
  }
}

// Keep large mipmap builds out of the first shadow and reflection passes.
// A frame boundary alone does not mean the GPU finished the previous upload.
export async function uploadSceneTextures(renderer,context,groups,nextFrame){
  const gl=renderer.getContext(),generation=context.generation;
  // A complete loss and restoration can happen between animation frames.
  const interrupted=()=>context.lost||context.generation!==generation;
  for(const group of groups){
    if(interrupted())return;
    const textures=group().filter(Boolean);
    if(!textures.length)continue;
    for(const texture of textures){
      if(interrupted())return;
      renderer.initTexture(texture);
    }
    if(interrupted())return;
    const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!sync){await nextFrame();continue}
    try{
      gl.flush();
      do{
        await nextFrame();
        if(interrupted())return;
      }while(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED);
    }finally{
      if(!interrupted())gl.deleteSync(sync);
    }
  }
}

// These immutable arrays are uploaded in full, including after restoration.
// Three clears layerUpdates on upload. Re-arm it for the next context without
// changing the texture version or generating mipmaps once per layer.
export function layerUploads(texture){
  const prepare=()=>{
    for(let i=0;i<texture.image.depth;i++)texture.addLayerUpdate(i);
  };
  prepare();
  texture.onUpdate=prepare;
  return texture;
}
