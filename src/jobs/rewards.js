import {credit} from '../progress/balance.js';

// The job board, takeaway offers and settlement all quote the same price.
export function basePay(job,data){
  return data.done[job.id]?Math.round(job.pay*.6):job.pay;
}

export function settle(job,data){
  const base=basePay(job,data);
  const bonus=job.par&&data.elapsed<=job.par?80:0;
  const paid=credit(data,base+bonus);
  data.done[job.id]=(data.done[job.id]||0)+1;
  if(job.par){
    const time=Math.round(data.elapsed*100)/100;
    data.best[job.id]=Math.min(data.best[job.id]??Infinity,time);
  }
  return {paid,bonus:Math.max(0,paid-base)};
}
