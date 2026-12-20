// Convert Poly Haven's GL normal maps and sRGB albedo to S3TC/DXT5.
// A colour layer uses alpha for roughness. The normal layer stores X in
// alpha and Y in green, so the two axes have independent endpoints.
import sharp from 'sharp';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const names=['cobblestone_square','clay_roof_tiles_02','granite_tile','bark_platanus',
  'brown_planks_04','brick_wall_005','rocky_terrain_02','rusty_metal_02'];
const root='.cache/realism/';
mkdirSync(root,{recursive:true});
const rgb=(r,g,b)=>((r>>3)<<11)|((g>>2)<<5)|(b>>3);
const codes=[1,7,6,5,4,3,2,0];
const rgbCodes=[1,3,2,0];
function encode(src,alpha,n,normal){
  const blocks=Math.max(1,n/4),dst=Buffer.alloc(blocks*blocks*16);
  const a=new Uint8Array(16),l=new Int16Array(16);
  let o=0;
  for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){
    let lo=256,hi=-1,black=1024,white=-1,c0=0,c1=0;
    for(let i=0;i<16;i++){
      const p=Math.min(n-1,y+(i>>2))*n+Math.min(n-1,x+(i&3)),u=p*3;
      const r=normal?0:src[u],g=src[u+1],b=normal?0:src[u+2];
      const v=a[i]=normal?src[u]:alpha[p],s=l[i]=r+2*g+b;
      if(v<lo)lo=v;
      if(v>hi)hi=v;
      if(s>white){white=s;c0=rgb(r,g,b)}
      if(s<black){black=s;c1=rgb(r,g,b)}
    }
    dst[o]=hi;dst[o+1]=lo;
    dst.writeUInt16LE(c0,o+8);dst.writeUInt16LE(c1,o+10);
    const av=7/Math.max(1,hi-lo),lv=3/Math.max(1,white-black);
    let colour=0;
    for(let k=0;k<2;k++){
      let bits=0;
      for(let j=7;j>=0;j--){
        const i=k*8+j;
        bits=bits*8+codes[Math.round((a[i]-lo)*av)];
        colour|=rgbCodes[Math.round((l[i]-black)*lv)]<<(2*i);
      }
      dst.writeUIntLE(bits,o+2+k*3,3);
    }
    dst.writeUInt32LE(colour>>>0,o+12);
    o+=16;
  }
  return dst;
}
const sizes=Array.from({length:12},(_,i)=>2048>>i);
const levels=sizes.map(()=>[]);
for(const id of names){
  const images=[];
  for(const key of ['diff','nor_gl','rough']){
    const file=id+'_'+key+'_2k.jpg';
    if(!existsSync(root+file)){
      execFileSync('curl',['-fsSL','--retry','2','-A','BragaOpenCity-AssetPreparation/1.0',
        'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/'+id+'/'+file,'-o',root+file]);
    }
    const pic=sharp(readFileSync(root+file)).flip();
    images.push(await (key==='rough'?pic.greyscale():pic.toColourspace('srgb')).raw().toBuffer({resolveWithObject:true}));
  }
  for(const [i,n] of sizes.entries()){
    if(i)for(let k=0;k<3;k++){
      const {data,info}=images[k];
      const m=sharp(data,{raw:info}).resize(n,n);
      images[k]=await (k===2?m.greyscale():m).raw().toBuffer({resolveWithObject:true});
    }
    const [base,norm,rough]=images.map(x=>x.data);
    if(base.length!==3*n*n||norm.length!==base.length||rough.length!==n*n)throw Error('Bad layer '+id);
    levels[i].push(encode(base,rough,n,false),encode(norm,null,n,true));
  }
  console.log('Packed',id);
}
for(const [size,data] of [[2048,levels[0]],[1024,levels[1]],[512,levels.slice(2).flat()]]){
  const bytes=Buffer.concat(data);
  if(size===512)writeFileSync('hd/streets-512.bc3',bytes);
  else writeFileSync('hd/streets-'+size+'.js','globalThis.bragaLevel="'+bytes.toString('base64')+'";');
}
