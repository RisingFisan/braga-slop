// Small reusable alphabets keep the city's signs inside the existing batch.
// Neither the number of streets nor the number of cafés costs a draw call.
import {brandMasks} from './brandLogos.js';
const chars=Array.from(new Set(Array.from(
  " ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-.,'’/·:&!?$%()ºª+€|–—#ᵃ@×=\"“”«»²;*"
  +"ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëìíîïñòóôõöøùúûüýÿœŒāńłŠšČčŽžŞşğİıá→←↑↓_"
)));
const fonts=['800 47px "Barlow Condensed",Arial','800 44px Manrope,Arial','bold 45px Georgia,serif','400 44px Arial','600 46px "Hind",Arial','600 46px "Hind",Arial'];
// Cap heights of those faces in atlas pixels. Only font 0 and the humanist
// wordmark faces differ noticeably from the 31.5 px used by the earlier faces.
const caps=[32.8,31.5,31.5,31.5,32,32];
const first=60;
const pages=Math.ceil(chars.length/64);
// The lighter weight and humanist wordmark faces are used on small nameplates
// and shop signs. One page covers their Latin letters, digits and spaces.
export const regular=3,wordmark=4,italic=5;
const pageCounts=fonts.map((_,f)=>f===regular||f===wordmark||f===italic?1:pages);
const pageOffset=[];
let layers=first;
for(const count of pageCounts){pageOffset.push(layers);layers+=count}
const brandStart=layers;
export const letterLayers=brandStart+brandMasks.length;
const lookup=new Map(chars.map((letter,index)=>[letter,index]));
const sizes=fonts.map(()=>new Float32Array(chars.length).fill(26));
export function makeAlphabets(g,finish){
  for(let f=0;f<fonts.length;f++){
    for(let page=0;page<pageCounts[f];page++){
      g.save();
      g.fillStyle='black';g.fillRect(0,0,512,512);
      g.font=fonts[f];g.textAlign='center';g.textBaseline='alphabetic';
      g.fillStyle='white';
      for(let j=0;j<64;j++){
        const id=page*64+j;
        if(!chars[id])continue;
        const x=(j%8)*64+32,z=(j>>3)*64+48;
        sizes[f][id]=Math.min(54,g.measureText(chars[id]).width);
        if(f===italic){
          // Shear around this cell's own baseline so each tile stays centred.
          g.save();g.translate(x,z);g.transform(1,0,-.19,1,0,0);g.translate(-x,-z);
          g.fillText(chars[id],x,z,53);g.restore();
        }else g.fillText(chars[id],x,z,53);
      }
      g.restore();
      finish(pageOffset[f]+page);
    }
  }
  for(const [i,mask] of brandMasks.entries()){
    const fit=maskFit(mask);
    g.save();
    g.fillStyle='black';g.fillRect(0,0,512,512);
    g.translate(fit.tx,fit.ty);g.scale(fit.s,fit.s);
    g.fillStyle='white';
    for(const d of mask.paths)g.fill(new Path2D(d),mask.rule);
    g.restore();
    finish(brandStart+i);
  }
}

const fitCache=new Map();
function maskFit(mask){
  let fit=fitCache.get(mask.id);
  if(fit)return fit;
  const [vx,vy,vw,vh]=mask.view,pad=6;
  const s=Math.min((512-2*pad)/vw,(512-2*pad)/vh),w=vw*s,h=vh*s;
  fit={s,tx:(512-w)/2-vx*s,ty:(512-h)/2-vy*s,u:w/512,v:h/512,ox:(512-w)/1024,oy:(512-h)/1024,aspect:vw/vh};
  fitCache.set(mask.id,fit);
  return fit;
}
// Width and height are the tight ink box of the supplied vector mask.
export function brandAspect(id){
  const mask=brandMasks.find(m=>m.id===id);
  return mask?maskFit(mask).aspect:1;
}
export function brand(b,id,x,y,z,width,height,color=0xffffff){
  const index=brandMasks.findIndex(m=>m.id===id);
  if(index<0)return;
  const fit=maskFit(brandMasks[index]);
  b.panel(x,y,z,width,height,color,brandStart+index,fit.u,fit.v,fit.ox,fit.oy);
}

function glyphId(ch){
  return lookup.get(ch)??lookup.get(ch.normalize('NFD')[0])??0;
}
function glyph(ch,font){
  const id=glyphId(ch);
  return (font===regular||font===wordmark||font===italic)&&id>=64?0:id;
}
export function lineWidth(name,font=0,space=1.55){
  let width=0;
  for(let c of name)width+=sizes[font][glyph(c,font)]+space;
  return width/caps[font];
}
// Width is an upper bound. Height is the cap height of letters in metres.
export function words(b,x,y,z,width,height,text,color=0xfff9e9,font=0,tracking=1.55){
  if(!text||height<.004||width<=0)return;
  text=text.normalize('NFC');
  // The wordmark face only carries the basic Latin page. Accented characters
  // fall back to the geometric face instead of turning into blank tiles.
  const indices=Array.from(text,c=>{
    const f=(font===wordmark||font===italic)&&glyphId(c)>=64?1:font;
    return [f,glyph(c,f)];
  });
  const total=indices.reduce((s,[f,id])=>s+sizes[f][id]+tracking,0);
  const Y=height/caps[font],X=Math.min(Y*1.12,width/total);
  let u=x-X*total*.5;
  for(const [f,id] of indices){
    const advance=(sizes[f][id]+tracking)*X;
    if(id!==0){
      const offset=id%64,page=Math.floor(id/64);
      const ox=((offset%8)*64+2)/512,oy=((7-(offset>>3))*64+2)/512;
      b.panel(u+advance*.5,y,z,60*X,60*Y,color,pageOffset[f]+page,60/512,60/512,ox,oy);
    }
    u+=advance;
  }
}

