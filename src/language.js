import {siteNotes,jobNotes,translations} from './portuguese.js';

// The English strings are also the display keys. Keep the simulation,
// destination IDs and saved missions independent of the selected language.
export class Language {
  constructor(data,places,jobs){
    this.data=data;
    this.words=new Map(Object.entries(translations));
    for(const p of places)this.words.set(p.info,siteNotes[p.id]);
    for(const j of jobs){
      const [name,intro,finish]=jobNotes[j.id];
      this.words.set(j.name,name);this.words.set(j.intro,intro);this.words.set(j.finish,finish);
    }
    this.originals=new WeakMap();
  }
  get pt(){return this.data.language==='pt'}
  text(input){
    if(!this.pt||typeof input!=='string')return input;
    const s=input.trim();
    if(!s)return input;
    let value=this.words.get(s);
    if(value===undefined){
      let m;
      if((m=s.match(/^(.+) · ([0-9]+) stops$/)))value=this.text(m[1])+' · '+m[2]+' paragens';
      else if((m=s.match(/^Location found · (.+)$/)))value='Local descoberto · '+m[1];
      else if((m=s.match(/^(.+) · ([0-9.]+ (?:m|km))$/)))value=this.text(m[1])+' · '+m[2];
      else if((m=s.match(/^(.+) left$/)))value='Faltam '+m[1];
      else if((m=s.match(/^Buy for (.+)$/)))value='Comprar por '+m[1];
      else if((m=s.match(/^Earn (.+) more through jobs and discoveries\.$/)))value='Ganha mais '+m[1]+' com missões e descobertas.';
      else if((m=s.match(/^(.+) in (.+)$/))&&this.words.has(m[2]))value=m[1]+' em '+this.text(m[2]);
      else if((m=s.match(/^(.+) (\([A-Za-z?]+\))$/)))value=this.text(m[1])+' '+m[2];
      else if(s.includes('Time bonus included'))value=s.replace('Time bonus included','Com bónus de tempo');
      else return input;
    }
    return input.replace(s,()=>value);
  }
  // Apply once on each new menu, notice or prompt. Remember the initial
  // strings of the few static elements that survive a language change.
  apply(...roots){
    for(const root of roots){
      if(!root)continue;
      const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const node=walker.currentNode;
        if(!node.nodeValue.trim())continue;
        const original=this.originals.get(node)??node.nodeValue;
        const label=this.text(original);
        if(label!==node.nodeValue){
          this.originals.set(node,original);
          node.nodeValue=label;
        }
      }
      for(const node of [root,...root.querySelectorAll('[title],[placeholder],[aria-label]')]){
        if(!node.hasAttribute)continue;
        for(const attribute of ['title','placeholder','aria-label']){
          if(!node.hasAttribute(attribute))continue;
          const ref=node.getAttributeNode(attribute);
          const original=this.originals.get(ref)??ref.value;
          const label=this.text(original);
          if(label!==ref.value){
            this.originals.set(ref,original);node.setAttribute(attribute,label);
          }
        }
      }
    }
  }
}
