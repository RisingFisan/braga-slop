import {paint} from './imaculadaRoad.js';
import {greens} from './imaculadaMedian.js';
import {santosIsland} from './imaculadaIsland.js';
import {blocks} from './imaculadaBlocks.js';
import {airosa} from './imaculadaAirosa.js';
import {industry} from './imaculadaIndustry.js';
import {homes} from './imaculadaHomes.js';

// Survey guide for these original meshes. The 2025 DGT ortho survey (see
// INFILL.md) and OpenStreetMap establish footprints, roofs, islands, entrances
// and markings. Historic KartaView street references show the façades and
// overhead sign. No photographs are embedded. Sequence / year / frames:
// 3647165 / 2015 / 122–148       3649089 / 2018 / 0–63
// 3649093 / 2018 / 88–144        3649037 / 2018 / 101–169
// 3649081 / 2018 / 245–249       3646033 / 2018 / 516–580
// 3651361 / 2019 / 35–99
// The dates matter for the former Bragamal showroom and LarSonho windows.
// Several newer frontages, especially the Lidl site, supersede those views.
// https://www.cm-braga.pt/pt/0701/municipio/freguesias/item/item-1-389
// https://etmametalparts.com/en/who-we-are/
// https://sportsplace.pt/contactos/
// https://diocese-braga.pt/storage/media/4051/cmb_carta_religioes_2.pdf#page=230
// https://www.live-place.com/pt/lojas/?loja=1
// https://arconorte.pt/lidl-imaculada-conceicao-braga/
// https://ominho.pt/braga-bombeiros-removem-telhas-em-risco-de-queda/
// https://www.imairosa.pt/igreja-da-conceicao
// https://www.diariodominho.pt/noticias/braga/2024-08-19-instituto-monsenhor-airosa-vai-avancar-com-apartamentos-para-jovens-e-lar-de-idosos-66c30adde3335
// https://segurosmais.pt/balcoes?distrito=Braga
// https://www.cm-braga.pt/pt/0201/comunicacao/noticias/item/item-1-23329
const installed=new WeakMap();

// Avenida da Imaculada Conceição, Braga. Signatures distinguish the southern
// avenue from the road with the same name outside the historic centre.
export function setupImaculada(w,sites){
  const previous=installed.get(w);
  if(previous){
    for(const entry of previous)if(!sites.includes(entry))sites.push(entry);
    return;
  }
  const first=sites.length;
  const roads=w.roads.filter(r=>r.name==='Avenida Imaculada Conceição'&&r.p[1]>300);
  if(!roads.length)return;
  homes(w);
  blocks(w);
  industry(w,sites);
  airosa(w,sites);
  santosIsland(w,sites);
  greens(sites);
  paint(roads,w.roads);
  installed.set(w,sites.slice(first));
}
