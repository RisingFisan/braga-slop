// Small reusable alphabets keep the city's signs inside the existing batch.
// Neither the number of streets nor the number of cafés costs a draw call.
const chars=Array.from(new Set(Array.from(
  " ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-.,'’/·:&!?$%()ºª+€|–—#ᵃ@×=\"“”«»²;*"
  +"ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëìíîïñòóôõöøùúûüýÿœŒāńłŠšČčŽžŞşğİıá→←↑↓"
)));
const fonts=['800 47px "Barlow Condensed",Arial','800 44px Manrope,Arial','bold 45px Georgia,serif','400 44px Arial'];
const first=60;
const pages=Math.ceil(chars.length/64);
// The lighter weight is used for small secondary lettering on nameplates.
// One page covers its Latin letters, digits and spaces.
export const regular=3,letterLayers=first+pages*regular+1;
const lookup=new Map(chars.map((letter,index)=>[letter,index]));
const sizes=fonts.map(()=>new Float32Array(chars.length).fill(26));
export function makeAlphabets(g,finish){
  for(let f=0;f<fonts.length;f++){
    for(let page=0;page<(f===regular?1:pages);page++){
      g.save();
      g.fillStyle='black';g.fillRect(0,0,512,512);
      g.font=fonts[f];g.textAlign='center';g.textBaseline='alphabetic';
      g.fillStyle='white';
      for(let j=0;j<64;j++){
        const id=page*64+j;
        if(!chars[id])continue;
        const x=(j%8)*64+32,z=(j>>3)*64+48;
        sizes[f][id]=Math.min(54,g.measureText(chars[id]).width);
        g.fillText(chars[id],x,z,53);
      }
      g.restore();
      finish(first+f*pages+page);
    }
  }
}

function glyph(ch,font){
  const id=lookup.get(ch)??lookup.get(ch.normalize('NFD')[0])??0;
  return font===regular&&id>=64?0:id;
}
export function lineWidth(name,font=0,space=1.55){
  let width=0;
  for(let c of name)width+=sizes[font][glyph(c,font)]+space;
  return width/(font===0?32.8:31.5);
}
// Width is an upper bound. Height is the cap height of letters in metres.
export function words(b,x,y,z,width,height,text,color=0xfff9e9,font=0,tracking=1.55){
  if(!text||height<.004||width<=0)return;
  text=text.normalize('NFC');
  const indices=Array.from(text,c=>glyph(c,font)),measure=sizes[font];
  const total=indices.reduce((s,n)=>s+measure[n]+tracking,0);
  const Y=height/(font===0?32.8:31.5),X=Math.min(Y*1.12,width/total);
  let u=x-X*total*.5;
  for(const id of indices){
    const advance=(measure[id]+tracking)*X;
    if(id!==0){
      const offset=id%64,page=Math.floor(id/64);
      const ox=((offset%8)*64+2)/512,oy=((7-(offset>>3))*64+2)/512;
      b.panel(u+advance*.5,y,z,60*X,60*Y,color,first+font*pages+page,60/512,60/512,ox,oy);
    }
    u+=advance;
  }
}

