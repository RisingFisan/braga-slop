import {clamp,mix,mod,smoothstep} from '../core/math.js';
import motion from './motion.json' with {type:'json'};

// Sample cyclic tracks by travelled distance. Keep contact and reach under
// the game's control so foot planting works at any speed and on grades.
export function gait(channel,phase,run,time,blend){
  const u=mod(phase,1)*32,i=Math.floor(u),j=(i+1)%32;
  const sample=track=>mix(track[i][channel],track[j][channel],u-i);
  const a=mod(time*.58,1)*32,k=Math.floor(a);
  const still=mix(motion.idle[k][channel],motion.idle[(k+1)%32][channel],a-k);
  return mix(still,mix(sample(motion.walk),sample(motion.run),run),blend);
}

// Piecewise Hermite interpolation in swing time. For forward motion the
// two end slopes match a planted foot travelling at ground speed.
function arc(t,a,b,c,d,e,edge,mid,rise=0,fall=0,end=edge){
  let x,y,u,v;
  if(t<.25){x=a;y=b;u=edge;v=rise}
  else if(t<.5){x=b;y=c;u=rise;v=mid;t-=.25}
  else if(t<.75){x=c;y=d;u=mid;v=fall;t-=.5}
  else{x=d;y=e;u=fall;v=end;t-=.75}
  t*=4;
  return mix(x,y,t*t*(3-2*t))+.25*t*(1-t)*((1-t)*u-t*v);
}

// Ankle path in the direction of travel. The swing samples follow the
// heel recovery, passing foot and knee drive in the CMU 02_01 and 02_03
// cycles. Contact length varies with stride so the sole can stay planted.
export function stepPath(leg,f,stride,contact,run,sprint,weight,height,shoe,ground){
  const reach=stride*contact,plant=reach*mix(.396,.306,run);
  const heel=mix(.22,.073,run),toe=-mix(.74,1.02,run);
  const t=f/contact;
  let front,roll,lift=0;
  if(t<1){
    roll=heel*(1-smoothstep(0,.18,t))+toe*smoothstep(mix(.62,.46,run),1,t);
    front=plant-stride*f;
  }else{
    const q=(f-contact)/(1-contact);
    // The heel trails the body first. With the knee folded, the foot
    // passes underneath the hip, then reaches and retracts for landing.
    const back=plant-reach,travel=stride*(1-contact);
    front=arc(q,back,back+.015,-.11-.15*run,
      plant*.7,plant,-travel,1.42+1.04*run,.56,.92);
    roll=arc(q,toe,-.91-.4*run,-.47-.6*run,.14-.23*run,heel,0,3.8,0,.7);
    lift=arc(q,0,.041+.132*run+.085*sprint,.026+.137*run+.055*sprint,
      .027+.072*run+.053*sprint,0,.18+.97*run,-.076,.22*run,-.27*run,-.19-.5*run);
  }
  roll*=weight;
  const pivot=roll>0?-(shoe?.heel??.048):(shoe?.toe??.172);
  // Rotate about the heel at touchdown and the ball during push-off.
  front=front*weight-height*Math.sin(roll)+pivot*(1-Math.cos(roll));
  const side=leg.s*mix(.105,.076,run*weight);
  let slope=0,pitch=0;
  if(ground){
    const {x,z,a,level}=ground.p,cs=Math.cos(a),sn=Math.sin(a);
    const X=x+cs*side+sn*front,Z=z+sn*side-cs*front;
    const toe=ground.w.floor(X+.127*sn,Z-.127*cs,level);
    const heel=ground.w.floor(X-.069*sn,Z+.069*cs,level);
    slope=clamp((toe+heel)*.5-ground.p.y,-.097,.125);
    pitch=clamp(Math.atan2(toe-heel,.196),-.36,.36);
  }
  leg.pitch=roll+pitch;
  // Transfer the reach correction gradually between hips and foot as
  // the heel leaves or approaches the ground.
  leg.swing=smoothstep(contact,contact+.06,f)*smoothstep(1,.92,f);
  leg.target.set(side,slope+height*Math.cos(roll)-pivot*Math.sin(roll)+lift*weight,-front);
}
