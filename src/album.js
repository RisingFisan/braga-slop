// Keep postcards separate from the progress save. A large album should
// never prevent job progress from being written on storage-limited browsers.
export const ALBUM_KEY='braga.postcards.1';
export class Album{
  constructor(store){
    this.store=store;this.items=[];this.saved=false;
    try{
      const data=JSON.parse(store?.getItem(ALBUM_KEY));
      if(Array.isArray(data))this.items=data.filter(a=>typeof a?.name==='string'&&
        typeof a?.url==='string'&&a.url.startsWith('data:image/jpeg;base64,')).slice(0,12);
    }catch{}
  }
  add(name,source){
    const small=document.createElement('canvas'),s=Math.min(1,1116/Math.max(source.width,source.height));
    small.width=Math.max(1,Math.round(source.width*s));small.height=Math.max(1,Math.round(source.height*s));
    const ctx=small.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,0,0,small.width,small.height);
    return this.insert({name,url:small.toDataURL('image/jpeg',.84)});
  }
  insert(card){
    this.items.unshift(card);this.items.length=Math.min(12,this.items.length);
    let list=this.items.slice(),text=JSON.stringify(list);
    this.saved=false;
    while(this.store&&list.length){
      if(text.length<1730000){
        try{
          this.store.setItem(ALBUM_KEY,text);
          this.saved=true;break;
        }catch{}
      }
      list.pop();text=JSON.stringify(list);
    }
    return card;
  }
}
