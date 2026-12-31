import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readSnapshot} from './snapshot.mjs';
import {checkStreetApproval} from './street-approval.mjs';
import {lanes} from '../remake/shared/world/sites/tecmaia.js';

const {roads,names}=readSnapshot().city;
const {next,records,tecmaia}=JSON.parse(readFileSync(new URL('../streets/progress.json',import.meta.url),'utf8'));
const fingerprint=road=>createHash('sha256').update(JSON.stringify([names[road[4]],road])).digest('hex').slice(0,16);
const states=['queued','active','blocked','review','done'];
const tracks=['visual','behaviour'];
const byId=new Map();
const args=process.argv.slice(2);
const inventory=args[0]==='--inventory';
if(!next?.trim()) throw Error('Missing next action');
function validate(row){
  const {id}=row;
  if(!row.notes?.trim()) throw Error('Missing notes for '+id);
  for(const key of tracks){
    if(!states.includes(row[key])) throw Error('Invalid '+key+' status for '+id);
    if(row[key]==='done'&&!row[key+'Evidence']?.trim()) throw Error('Missing '+key+' evidence for '+id);
  }
  checkStreetApproval(row);
}
for(const row of inventory?[]:records){
  const {id}=row;
  if(!Number.isInteger(id)||!roads[id]||byId.has(id)) throw Error('Invalid or duplicate road '+id);
  if(row.fingerprint!==fingerprint(roads[id])) throw Error('Road '+id+' changed. Reconcile its identity and evidence before updating progress.');
  validate(row);
  byId.set(id,row);
}
// TecMaia is a separate graph. Its local IDs must never count as packed Braga roads.
const campus=new Map();
// Trigonometric vertices can differ in the last bit across JS engines.
const laneHash=lane=>createHash('sha256').update(JSON.stringify(lane,
  (_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v)).digest('hex').slice(0,16);
for(const row of inventory?[]:tecmaia.records){
  const {id}=row;
  if(!Number.isInteger(id)||!lanes[id]||campus.has(id))throw Error('Invalid or duplicate TecMaia lane '+id);
  if(row.fingerprint!==laneHash(lanes[id]))throw Error('TecMaia lane '+id+' changed. Recheck geometry and evidence.');
  validate(row);
  campus.set(id,row);
}
if(args.includes('--tecmaia')){
  console.log('lane\tfingerprint\tname\tstartU\tstartV\tendU\tendV\tvisual\tbehaviour');
  for(const [id,lane] of lanes.entries()){
    const [name,,p,kind]=lane,row=campus.get(id);
    const ends=[p[0],p[1],p.at(-2),p.at(-1)].map(n=>Math.round(n*100)/100);
    const label=name||row?.label||(kind===8?'(walk)':'(unnamed)');
    console.log([id,laneHash(lane),label,...ends,
      ...tracks.map(key=>inventory?'unchecked':row?.[key]??'unassessed')].join('\t'));
  }
}else if(args.length){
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
  const approved=[...campus.values()].filter(r=>tracks.every(k=>r[k]==='done'));
  console.log('TecMaia',lanes.length+' lanes, '+(lanes.length-campus.size)+' unassessed, '+approved.length+' approved (use --tecmaia)');
  console.log('Next:',next);
}
