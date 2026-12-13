import {clamp} from '../core/math.js';

export const CASH_LIMIT=999999999;

// Signed whole euros. Decline an unaffordable purchase in full; accept as
// much of a reward as fits. Compare before adding to stay in safe integers.
export const balanceAfter=(cash,delta)=>
  delta < -cash ? cash : delta > CASH_LIMIT-cash ? CASH_LIMIT : cash+delta;

export function changeBalance(data,amount){
  if(!Number.isFinite(amount))return false;
  data.cash=clamp(Math.round(amount),0,CASH_LIMIT);
  return true;
}

// The receipt shows only the portion of a reward the wallet could accept.
export function credit(data,reward){
  if(!Number.isSafeInteger(reward)||reward<0)return 0;
  const before=data.cash;
  data.cash=balanceAfter(before,reward);
  return data.cash-before;
}

export function spend(data,price){
  if(!Number.isSafeInteger(price)||price<0)return false;
  const before=data.cash;
  data.cash=balanceAfter(before,-price);
  return before-data.cash===price;
}
