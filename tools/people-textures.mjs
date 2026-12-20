import sharp from 'sharp';
import {readFileSync} from 'node:fs';
const cache='.cache/people/';
const textures=JSON.parse(readFileSync(cache+'textures.json'));
for(const [tile,path] of [[256,'assets/people.webp'],[512,'hd/people.webp']]){
  const layers=[];
  for(const {slot,span,kind} of Object.values(textures)){
    const size=tile*span;
    const pixels=kind==='weave'?Buffer.alloc(size*size*4,255):await sharp(cache+'images/'+slot+'.img').resize(size,size,{fit:'fill'}).toColourspace('srgb').ensureAlpha().raw().toBuffer();
    if(kind!=='skin'&&kind!=='eye'){
      // Keep folds and occlusion from the authored diffuse, let the dye
      // come from the player's choices. Ignore transparent texels.
      const bins=new Uint32Array(256);
      let count=0;
      for(let i=0;i<pixels.length;i+=4){
        const l=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);
        pixels[i]=l;
        if(pixels[i+3]>90&&l>3){bins[l]++;count++}
      }
      let white=255;
      for(let n=0;white>20&&n<count*.18;white--)n+=bins[white];
      for(let i=0;i<pixels.length;i+=4){
        const value=Math.min(255,Math.round(238*(pixels[i]/white)**(kind==='hair'?.93:.67)));
        pixels[i]=pixels[i+1]=pixels[i+2]=value;
        if(['top','skirt','dress','bottom','shoe'].includes(kind))pixels[i+3]=255;
      }
    }
    layers.push({input:pixels,raw:{width:size,height:size,channels:4},left:slot%8*tile,top:(slot>>3)*tile});
  }
  const sheet=sharp({create:{width:8*tile,height:8*tile,channels:4,background:'#00000000'}});
  const result=await sheet.composite(layers).webp({quality:90,alphaQuality:94,effort:5}).toFile(path);
  console.log(path,result.size);
}
