export function checkStreetApproval({id,visual,behaviour,userApproval}){
  if(visual!=='done'&&behaviour!=='done'){
    if(userApproval!=null) throw Error('Remove stale user approval for '+id);
    return;
  }
  if(visual!=='done'||behaviour!=='done') throw Error('Close both tracks together for '+id);
  const {approved,date,decision}=userApproval??{};
  if(approved!==true||typeof decision!=='string'||!decision.trim()||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date)
    throw Error('Missing or invalid dated user approval for '+id);
}
