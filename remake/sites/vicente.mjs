// Inferred São Vicente parish church from the original registerChurches.
// The tower stands over the rear of the nave, leaving the forecourt open.
import {parishChurch} from './carmo.mjs'

export function vicente(site,source,floor){
  return parishChurch(site,floor,16.521,42.202,'vicente')
}
