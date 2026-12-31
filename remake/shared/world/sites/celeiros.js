import * as saoLourenco from './celeiros/saoLourenco.js';
import * as en14Central from './celeiros/en14Central.js';
import * as trezeste from './celeiros/trezeste.js';
import * as covedelo from './celeiros/covedelo.js';
import * as senhorPaciencia from './celeiros/senhorPaciencia.js';
import * as joseRolo from './celeiros/joseRolo.js';
import * as parque from './celeiros/parque.js';
import * as ponteDasTraves from './celeiros/ponteDasTraves.js';

const streets=[
  saoLourenco,en14Central,trezeste,covedelo,
  senhorPaciencia,joseRolo,parque,ponteDasTraves
];

export const celeirosTrees=streets.flatMap(s=>s.trees||[]);
export const celeirosParking=streets.flatMap(s=>s.parking||[]);
export const celeirosTables=streets.flatMap(s=>s.tables||[]);
export function celeirosRoad(road){for(const s of streets)s.road?.(road);}
export function celeirosBounds(w){for(const s of streets)s.bounds?.(w);}
