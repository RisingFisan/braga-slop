import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readSnapshot} from './snapshot.mjs';
import {checkStreetApproval} from './street-approval.mjs';

const {roads,names}=readSnapshot().city;
const {next,records}=JSON.parse(readFileSync(new URL('../streets/progress.json',import.meta.url),'utf8'));
const fingerprint=road=>createHash('sha256').update(JSON.stringify([names[road[4]],road])).digest('hex').slice(0,16);
const states=['queued','active','blocked','review','done'];
const tracks=['visual','behaviour'];
const byId=new Map();
const args=process.argv.slice(2);
const inventory=args[0]==='--inventory';
if(!next?.trim()) throw Error('Missing next action');
for(const row of inventory?[]:records){
  const {id}=row;
  if(!Number.isInteger(id)||!roads[id]||byId.has(id)) throw Error('Invalid or duplicate road '+id);
  if(row.fingerprint!==fingerprint(roads[id])) throw Error('Road '+id+' changed. Reconcile its identity and evidence before updating progress.');
  if(!row.notes?.trim()) throw Error('Missing notes for '+id);
  for(const key of tracks){
    if(!states.includes(row[key])) throw Error('Invalid '+key+' status for '+id);
    if(row[key]==='done'&&!row[key+'Evidence']?.trim()) throw Error('Missing '+key+' evidence for '+id);
  }
  checkStreetApproval(row);
  byId.set(id,row);
}
if(args.length){
  const query=args.join(' ').toLowerCase();
  const lines=[];
  roads.forEach((road,id)=>{
    const name=names[road[4]];
    if(inventory||query==='--all'||(query==='--unnamed'?!name:/^\d+$/.test(query)?id===Number(query):name.toLowerCase().includes(query))){
      const row=byId.get(id);
      lines.push([id,fingerprint(road),name||'(unnamed)',road[5][0]/10,road[5][1]/10,
        ...tracks.map(key=>inventory?'unchecked':row?.[key]??'unassessed')].join('\t'));
    }
  });
  if(!lines.length) throw Error('No matching road');
  console.log(['id\tfingerprint\tname\tstartX\tstartZ\tvisual\tbehaviour',...lines].join('\n'));
}else{
  console.log(roads.length+' roads, '+(roads.length-records.length)+' unassessed');
  for(const key of tracks) console.log(key,states.map(s=>s+' '+records.filter(r=>r[key]===s).length).join(', '));
  console.log('Both done',records.filter(r=>tracks.every(k=>r[k]==='done')).length);
  for(const r of records) if(tracks.some(k=>['active','blocked','review'].includes(r[k])))
    console.log(r.id,names[roads[r.id][4]],r.visual,r.behaviour,r.notes);
  console.log('Next:',next);
}
