import {contracts} from '../src/jobs/contracts.js';
import {campusPlaces} from '../src/world/sites/tecmaia.js';

// The guide is generated from the same records the game searches. Keep the
// wording here so the docs check and the release cannot drift apart.
export function guide(places,world){
  const sites=places.slice().sort((a,b)=>a.category.localeCompare(b.category,'en')||a.name.localeCompare(b.name,'pt'));
  return [
    '# Places and jobs in Braga and TecMaia','',
    'Press M and type a few letters of a place name. Accents are optional. The map shows a public approach or a good viewpoint. Some sites share a destination, including museum collections in historic buildings. This list uses the English game text. Switch to Português in Settings for the local guide.','',
    '## '+sites.length+' destinations in Braga','',
    '| Name | Category | What to look for |','| --- | --- | --- |',
    ...sites.map(p=>'| '+p.name+' | '+p.category+' | '+p.info+' |'),'',
    '## '+campusPlaces.length+' destinations in TecMaia','',
    'Board the shuttle in the Minho Center car park or choose M → TecMaia and fast travel to a campus stop. The shuttle beside the park entrance takes you back to Braga.','',
    '| Name | Category | What to look for |','| --- | --- | --- |',
    ...campusPlaces.map(p=>'| '+p.name+' | '+p.category+' | '+p.info+' |'),'',
    '## Jobs in Braga','',
    'Press J to choose a job. Open the map from its card to find the start. The amounts below are first-time payments in game euros. The order and delivery price for Made to order can vary by shop.','',
    '| Name | Activity | Base pay |','| --- | --- | ---: |',
    ...contracts(places,world).map(j=>'| '+j.name+' | '+j.intro+' | €'+j.pay+' |'),'',
    'For the street survey, use M → Streets. Food, cafés, shops, gyms, hotels and filling stations have their own filters.',
    'See [sources and credits](THIRD_PARTY_NOTICES.md) for map and building references.',''
  ].join('\n');
}
