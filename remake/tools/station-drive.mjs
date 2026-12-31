import {world} from '../dist/world.js'

// Inferred test route. Follow the north side of the centre out to the station,
// then walk back along the direct approach through Arco da Porta Nova.
export const outbound=[
  ...world.centre.loop.slice(1,10),[-316,-125],[-321,-160],[-325,-167],[-339,-173],[-346,-178],[-353,-192],
  [-377,-245],[-390,-276],[-398,-271],[-416,-265],[-448,-273],[-474,-281],[-488,-283],[-507,-278],
  [-521,-272],[-543,-234],[-606,-125],[-624,-87],[-644,-57],[-662,-23],[-666,-6],[-663,3],
  [-666,11],[-675,16],[-693,25],[-706,37],[-710,46]
]
