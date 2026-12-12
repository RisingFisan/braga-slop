import {clamp} from './math.js';

export const CASH_LIMIT=999999999;

export function changeBalance(data,amount){
  if(!Number.isFinite(amount))return false;
  data.cash=clamp(Math.round(amount),0,CASH_LIMIT);
  return true;
}

// The receipt shows only the portion of a reward the wallet could accept.
export function credit(data,reward){
  const before=data.cash;
  changeBalance(data,before+reward);
  return data.cash-before;
}
