import {metres,solNascenteBounds} from '../../world/sites/solnascentePlots.js';
import {gardens} from './solnascenteGardens.js';
import {homeExterior} from './solnascenteHouses.js';
import {solMarkings} from './solnascenteStreet.js';

// The two streets have their own façades, stepped terraces, plots and planting.
// Each group of garden props can be streamed independently along the road.
export function setupSolNascente(w,sites){
  if(sites.some(s=>s.solNascente))return;
  const plots=solNascenteBounds(w);
  if(!plots.length)return;
  for(const h of plots)h.exteriorModel=homeExterior;
  const [X,Z]=metres(124,-12);
  for(const {road:r} of w.segments.query(X,Z,153)){
    if(r.name==='Rua do Sol Nascente'||r.name==='Travessa Sol Nascente')r.laneMarkings=solMarkings;
  }
  const centres=[[31,-8],[100,-8],[156,-14],[215,-9]];
  centres.forEach(([u,v],n)=>{
    const [x,z]=metres(u,v);
    sites.push({x,z,r:182,solNascente:true,fn:(b,w)=>gardens(b,w,n)});
  });
}
