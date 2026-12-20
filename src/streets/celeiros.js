import {setup as setupSaoLourenco} from './celeiros/saoLourenco.js';
import {setup as setupEn14Central} from './celeiros/en14Central.js';
import {setup as setupTrezeste} from './celeiros/trezeste.js';
import {setup as setupCovedelo} from './celeiros/covedelo.js';
import {setup as setupSenhorPaciencia} from './celeiros/senhorPaciencia.js';
import {setup as setupJoseRolo} from './celeiros/joseRolo.js';
import {setup as setupParque} from './celeiros/parque.js';
import {setup as setupPonteDasTraves} from './celeiros/ponteDasTraves.js';

export function setupCeleiros(w,sites){
  setupSaoLourenco(w,sites);
  setupEn14Central(w,sites);
  setupTrezeste(w,sites);
  setupCovedelo(w,sites);
  setupSenhorPaciencia(w,sites);
  setupJoseRolo(w,sites);
  setupParque(w,sites);
  setupPonteDasTraves(w,sites);
}
