import {inLink} from './criticalLink.js';
import {clamp,mix} from '../../core/math.js';
import {angle,blocks,courts,origin,infineonFrame,infineonAngle,conferenceDoor} from './tecmaia.js';
import {inSuite,suite,tierRise,wing} from './genesisOffice.js';
import {criticalAngle,criticalFrame,criticalLocal,stairFoot,stairHeight,officeHeight,gardenHeight,kitchenHeight,trainingRise,receptionLevel,lowerDrop,longRooms,gardenOffice,flights} from './critical.js';

// Simplified spot heights in the park frame, from DGT's mainland Portugal
// terrain model via Mapterhorn. Follow the street grades rather than the
// interpolated ground under roofs. The roundabout is the local height datum.
const east=[-200,-145,-105,-55,0,45,85,130,175,215,255,300];
const south=[-160,-120,-90,-60,-40,-20,0,20,45,75,105,135,160,196];
const levels=[
  [106,  107,  107,  107,  107,  108,  109,  111,  112,  114,  115,  116],
  [106,  106.3,106.7,107,  107.7,108.3,109,  110.2,111.5,112.6,113.8,115.2],
  [108,  107.2,107.3,108.6,108.2,109,  109.7,110.8,111.5,116,  116,  115.6],
  [110,  107.9,108,  108.5,109.1,109.4,109.8,110.2,111.1,116,  117.5,115.9],
  [111,  111,  110.9,110.4,110,  110.4,110.8,111.3,113,  116,  118,  115.9],
  [112,  112.3,112,  111.3,111.2,111.8,112.1,112.5,114.3,115.6,116.5,116.3],
  [112,  112.3,112.5,112.5,112.4,113.2,113.6,114,  115,  115.9,116,  116],
  [113,  113.3,113.3,113.6,113.6,115.2,116,  117.6,117.7,118.9,118.5,121],
  [113,  113.3,113.4,115.4,114.8,116.5,117,  119,  119.2,119,  120,  121.8],
  [114,  114.2,114.9,116.5,116.3,117,  118.2,121.3,120.8,121.6,121.9,122.4],
  [114,  116.2,116.8,117.8,117.8,119.4,120.7,121.4,122.2,122.5,122.4,123.3],
  [114,  114.6,116.4,117.8,119.2,120.6,121.1,121.7,123.2,122.6,122.5,126],
  [113,  114,  115.9,117.5,119.3,121,  122.5,124,  125,  125.4,125.6,126.1],
  [112,  113.8,116,  117,  120,  121,  124,  126,  127,  127,  126,  126]
];
const pads={
  evolutis:107.7,adidas:108.9,tecnologias:109.7,nonius:110.6,
  eastShed:114.2,northShed:113.8,
  business:115.3,conference:115.3,auditorium:115.3,
  genesis:116.35,labs:118.39,link:118.54,labReturn:119.4,rearWing:120.9,workshops:119.6,
  annex:121.7,infineon:122,infineonWest:122,infineonEast:122,porter:119.9
};
export const step=4,left=east[0],right=east.at(-1),back=south[0],front=south.at(-1);
const cols=(right-left)/step+1,rows=(front-back)/step+1;
const datum=112.4,cs=Math.cos(angle),sn=Math.sin(angle);

function terrain(){
  const field=new Float32Array(rows*cols),fixed=new Uint8Array(field.length);
  for(let j=0,k=1;j<rows;j++){
    const z=back+j*step;
    if(z>south[k])k++;
    const t=(z-south[k-1])/(south[k]-south[k-1]);
    for(let i=0,m=1;i<cols;i++){
      const x=left+i*step;
      if(x>east[m])m++;
      const u=(x-east[m-1])/(east[m]-east[m-1]);
      const a=levels[k-1],b=levels[k];
      field[j*cols+i]=mix(mix(a[m-1],a[m],u),mix(b[m-1],b[m],u),t)-datum;
    }
  }
  // Grade a strip along its local X axis. Keep the centre of a level
  // surface fixed even during the last passes that round the banks.
  function pad(x,z,w,d,a,y,slope=0){
    const c=Math.cos(a),s=Math.sin(a);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const u=left+i*step-x,v=back+j*step-z;
      const edge=Math.min(w/2-Math.abs(u*c+v*s),d/2-Math.abs(v*c-u*s));
      if(edge<0)continue;
      field[j*cols+i]=y-datum+slope*(u*c+v*s);
      fixed[j*cols+i]=!slope&&edge>=step?2:1;
    }
  }
  for(const {id,x,z,width,depth,a,hall} of blocks){
    if(hall)continue;
    // The small southern outbuildings have plinths on the existing bank.
    if(id.endsWith('Shed')&&pads[id]===undefined)continue;
    // Let the bank rise around the sheds. Flattening the whole footprint
    // here pitches the occupied bays on the far side of Rua da Ciência.
    if(id.endsWith('Shed')){
      pad(x,z,width-8,depth-8,a,pads[id]);
      continue;
    }
    pad(x,z,width+2,depth+2,a,pads[id]);
    if(['evolutis','adidas','tecnologias','nonius'].includes(id)){
      pad(x,z+12,width+6,16,0,pads[id]);
    }
  }
  // Follow the measured road profiles, with a common cross section for
  // the carriageway and the adjacent bays. Heights are in metres.
  const across=Math.PI/2;
  pad(-5,-82,48,14,across,108.43,.029);
  pad(-5,-32,56,16,across,110.67,.055);
  pad(-11,40,68,13,across,114.45,.052);
  pad(11,68,128,14,across,115.9,.052);
  pad(0,0,31,26,across,datum,.052);
  pad(20,-60,280,11,0,109.25,.01);
  pad(-59,-54,79,6,0,108.98,.008);
  pad(-96,-35,42,14,across,110.4,.093);
  pad(160,-48,20,12,across,111.1,.045);
  pad(66,-19,136,18,0,112.58,.014);
  pad(52,-6,16,14,across,113.1,.08);
  pad(34,0,38,10,0,112.98,.036);
  pad(82,12,64,19,.408,115.64,.072);
  pad(...criticalFrame(2,32),81,24,criticalAngle,118.70,-.023);
  pad(...criticalFrame(41.8,31),24,24,criticalAngle,117.38,-.068);
  pad(...infineonFrame(36,7),53,18,infineonAngle+across,122,.009);
  pad(135,115,48,12,0,121.4,.016);
  pad(167,82,49,11,-1.16,120.6,-.042);
  pad(63,132,73,17,0,120.47,.019);
  pad(...infineonFrame(-8,33),91,19,infineonAngle,122,.009);
  pad(254,139,32,12,0,122.4,.009);
  pad(20,44,28,9,across,115.46,.063);
  // Level approaches, planted setbacks, rear deck and gate apron.
  pad(-17,-87,11,11,0,pads.adidas);
  // The halls cut into the slope. The café garden is over two metres
  // above the pavement while the three bays next door open at street level.
  pad(...criticalFrame(-15,-18),41,35,criticalAngle,121.32);
  pad(...criticalFrame(13,-16),25,27,criticalAngle,120.69);
  pad(...criticalFrame(-2,8),25,63,criticalAngle+across,120,-.086);
  pad(...criticalFrame(-13,21),33,11,criticalAngle,119.01,-.008);
  pad(...criticalFrame(17,21),27,10,criticalAngle,118.39,-.023);
  const entranceDatum=118.45;
  pad(...criticalFrame(13,24),14,12,criticalAngle,entranceDatum);
  pad(...criticalFrame(31.3,-1),33,9,criticalAngle+across,119.01,-.063);
  pad(...criticalFrame(24,-16),18,9,criticalAngle,120.23,-.067);
  pad(96,44,28,8,across,117.99,.064);
  pad(79,67,35,7,across,117.72,.057);
  pad(73,55,18,8,0,116.82,.044);
  pad(-54,46,72,28,0,pads.business);
  pad(-43,71,22,18,0,pads.auditorium);
  pad(56,30,20,13,0,pads.genesis);
  pad(49,88,20,16,0,pads.labs);
  pad(59,117,20,17,0,pads.workshops);
  pad(...infineonFrame(4,21),44,14,infineonAngle,pads.infineon);
  pad(...infineonFrame(-37,21),20,12,infineonAngle,pads.annex);
  // Pin just the grid vertices supporting the playing surfaces and bus.
  // Extending the pitch one more cell east would cut across the ramp.
  function level(x,z,w,d,y){
    for(let j=Math.floor((z-d/2-back)/step);j<=Math.ceil((z+d/2-back)/step);j++){
      for(let i=Math.floor((x-w/2-left)/step);i<=Math.ceil((x+w/2-left)/step);i++){
        field[j*cols+i]=y-datum;
        fixed[j*cols+i]=2;
      }
    }
  }
  for(const [x,z,w,d] of courts)level(x,z,w,d,z<0?112.1:113.3);
  level(28,141.5,16,13,pads.porter);
  level(-25.5,29,4,6,115.1);
  // The Génesis through hall and parking office share a flat slab.
  level(wing.x+(suite.left+suite.right)/2,wing.z,suite.right-suite.left,wing.depth,pads.genesis);
  const tmp=field.slice();
  for(let pass=0;pass<28;pass++){
    const movable=pass<24?0:1;
    for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
      const n=j*cols+i;
      if(fixed[n]<=movable)tmp[n]=field[n]*.5+(field[n-1]+field[n+1]+field[n-cols]+field[n+cols])*.125;
    }
    field.set(tmp);
  }
  // Keep the hillside and its paving below the lower workspace. Include
  // the four corners of each terrain cell intersecting the floor slab.
  const edge=step*(Math.abs(Math.cos(criticalAngle))+Math.abs(Math.sin(criticalAngle)));
  const base=entranceDatum-datum+receptionLevel;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=left+i*step,v=back+j*step,k=j*cols+i;
    const [x,z]=criticalLocal(u,v);
    // Allow headroom under the level bridge, blending back into the café path.
    const distance=Math.max(0,26-x,x-40,-16-z,z+5);
    field[k]=Math.min(field[k],base-3.1+distance*.38);
    if(x>=3&&x<=30&&z>=-10&&z<=12)field[k]=Math.min(field[k],base-.15);
    if(u>=80&&u<=(v<72?92:100)&&v>=52&&v<=96)field[k]=Math.min(field[k],pads.genesis-datum-.08);
    if(u>=92&&u<=116&&v>=92&&v<=104)field[k]=Math.min(field[k],base-.15);
    // Ease the cut back into the loading-bay parking strip behind the hall.
    const outside=Math.max(gardenOffice.left-x,x-gardenOffice.right,gardenOffice.back-z,0);
    if(z<=gardenOffice.front&&outside<14)
      field[k]=Math.min(field[k],base-.2+outside*.073);
    if(x>=longRooms.left-edge&&x<=flights.start+edge&&z>=longRooms.back-edge&&z<=flights.front+edge)
      field[k]=Math.min(field[k],base-lowerDrop-.13);
  }
  return field;
}

// Movement and the rendered paving use the same diagonal of every grid cell.
let field;
export function grade(x,z){
  field??=terrain();
  const u=clamp((x-left)/step,0,cols-1),v=clamp((z-back)/step,0,rows-1);
  const i=Math.min(u|0,cols-2),j=Math.min(v|0,rows-2);
  const a=u-i,b=v-j,n=j*cols+i;
  if(a+b<1)return field[n]*(1-a-b)+field[n+1]*a+field[n+cols]*b;
  return field[n+1]*(1-b)+field[n+cols]*(1-a)+field[n+cols+1]*(a+b-1);
}
export function campusHeight(x,z){
  return grade((x-origin)*cs+z*sn,z*cs-(x-origin)*sn);
}
// Six limestone treads at the east end of the conference wing.
export const conferenceSteps=Array.from({length:6},(_,i)=>({
  x:-24.47-(i+.5)*.422,z:29,width:.422,depth:5.4,rise:(i+1)*.16
}));
export function stepTop(t){
  return grade(-24.47,29)+.055+t.rise;
}
export function campusFloor(x,z){
  const u=(x-origin)*cs+z*sn,v=z*cs-(x-origin)*sn;
  if(inLink(u,v))return grade(wing.x,wing.z)+.055;
  if(inSuite(u,v))return grade(wing.x,wing.z)+.055+tierRise(u-wing.x,v-wing.z);
  if(u>=-27&&u<-24.47&&Math.abs(v-29)<=2.7){
    return stepTop(conferenceSteps[Math.floor((-24.47-u)/.422)]);
  }
  const door=conferenceDoor;
  if(u>=door.x-door.depth&&u<door.x&&Math.abs(v-door.z)<door.width/2)return stepTop(conferenceSteps.at(-1));
  const stair=stairHeight(u,v)??gardenHeight(u,v)??kitchenHeight(u,v)??(officeHeight(u,v)==null?null:receptionLevel+trainingRise(u,v));
  return (stair===null?grade(u,v):grade(...stairFoot)+stair)+.055;
}
