import * as T from 'three';
import {peopleReady,dressActor,animatePerson,roomMaterial} from '../render/people.js';
import {stamp,hasModel} from '../render/models.js';
import {gait,stepPath} from './gait.js';
import {Batch,tint,pivot} from '../render/geometry.js';
import {rng,mix,clamp,smoothstep,TAU,mod,damp} from '../core/math.js';
import {outfit,randomAppearance} from './looks.js';
export {gait};

// Batch duplicates corners for face colours and UVs. Share only the shading
// across those copies, within one bone's local space at a time.
function smoothPart({p,n},start=0){
  const corners=new Map();
  for(let i=start*3;i<p.length;i+=3){
    // Snap to 0.01 mm so closed rings and ellipsoid poles meet exactly.
    const key=Math.round(p[i]*1e5)+','+Math.round(p[i+1]*1e5)+','+Math.round(p[i+2]*1e5);
    const group=corners.get(key);
    if(group)group.push(i);
    else corners.set(key,[i]);
  }
  for(const group of corners.values()){
    // Separate sharp edges (boxes, end caps), but allow neighbouring
    // faces on even a five-sided ring to form one continuous surface.
    while(group.length>1){
      let end=1,x=0,y=0,z=0;
      for(let j=0;j<end;j++){
        const a=group[j];
        x+=n[a];y+=n[a+1];z+=n[a+2];
        for(let k=end;k<group.length;k++){
          const b=group[k];
          if(n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2]>.2*127*127){
            group[k]=group[end];group[end++]=b;
          }
        }
      }
      const length=Math.hypot(x,y,z);
      if(end>1&&length>1e-6){
        const scale=127/length;
        for(let j=0;j<end;j++){
          const i=group[j];
          n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale;
        }
      }
      group.splice(0,end);
    }
  }
}

const dark=0x202731,sole=0xede7dc,zip=0xbeb394,cream=0xffefe3,thread=0xe8c89a,metal=0xd8d2c0;
const sides=[-1,1];
function part(parent,material,build,cast=true,light=false){
  let b=new Batch();build(light?sketch(b):b);
  smoothPart(b);
  let mesh=b.mesh(material?._actor||material,cast,true);parent.add(mesh);
  return mesh;
}
// Citizens draw with the same calls at a lighter tessellation: fewer sides on
// every ring, and no intermediate rows on a long single-colour loft.
function sketch(b){
  const fewer=(n,least)=>Math.max(least,n-4);
  return new Proxy(b,{get(batch,k){
    if(k==='ell')return (x,y,z,w,h,d,c,n=10,m=6,twist=0)=>batch.ell(x,y,z,w,h,d,c,fewer(n,5),Math.max(3,m-2),twist);
    if(k==='loft')return (rows,c,n=12,e=1,skip=null)=>{
      const first=rows[0][4]??c,plain=rows.length>7&&rows.every(r=>(r[4]??c)===first);
      batch.loft(plain?rows.filter((_,i)=>!(i%2&&i<rows.length-1)):rows,c,fewer(n,8),e,skip);
    };
    if(k==='tube')return (p,r,c,n=8,face=null,squash=1,caps=true)=>batch.tube(p,r,c,Math.max(5,n-2),face,squash,caps);
    if(k==='cyl')return (x,y,z,rt,rb,h,c,n=12,tex=0,angle=0,ratio=1,caps=true)=>batch.cyl(x,y,z,rt,rb,h,c,fewer(n,8),tex,angle,ratio,caps);
    return batch[k];
  }});
}

// Torso outline in chest space: [height, half width, half depth, depth offset].
// The hips, waist, chest and shoulder slope blend through intermediate rings.
const outline=[
  [-.062,.181,.117,.002],[-.028,.19,.123,.001],[.03,.184,.128,.003],[.12,.175,.126,.003],
  [.22,.184,.127,.008],[.31,.2,.132,.01],[.395,.213,.133,.01],[.44,.208,.126,.011],
  [.475,.182,.116,.012],[.498,.138,.1,.013],[.511,.08,.075,.012],[.514,.03,.04,.011]
];
const ROUND=.84;
function girth(y){
  for(let i=1;i<outline.length;i++){
    const a=outline[i-1],b=outline[i];
    if(y<=b[0]){
      const t=(y-a[0])/(b[0]-a[0]);
      return [mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
    }
  }
  return outline.at(-1).slice(1);
}
const row=(y,c,k=1)=>{const [w,d,z]=girth(y);return [y,w*k,d*k,z,c]};
// Depth of the torso surface at a point of the chest, front or back.
function surface(x,y,back){
  const [w,d,z]=girth(y),u=Math.min(1,Math.abs(x)/w),s=u**(1/ROUND),c=Math.sqrt(1-s*s);
  return z+(back?1:-1)*d*c**ROUND;
}
const on=(x,y,back=false,k=.004)=>[x,y,surface(x,y,back)+(back?k:-k)];
// A band of clothing that follows the torso section: hems, collars and cuffs.
const ring=(b,y,h,k,c)=>{const [w,d,z]=girth(y);return b.loft([[y-h/2,w*k,d*k,z,c],[y+h/2,w*k,d*k,z,c]],c,16,ROUND)};

function beard(b,look,hair){
  const kind=look.beard;
  if(!kind)return;
  const c=kind===1?tint(hair,1.34):hair;
  const moustache=()=>{for(const s of sides)b.tube([[s*.004,.109,-.139],[s*.036,.103,-.134],[s*.056,.108,-.122]],.011,c,6,null,.55)};
  const jaw=()=>{for(const s of sides)b.tube([[s*.108,.16,-.03],[s*.1,.11,-.062],[s*.072,.072,-.098],[s*.03,.054,-.121],[0,.048,-.126]],[.017,.019,.024,.026,.022],c,7)};
  if(kind===1){ // Stubble
    moustache();
    for(const s of sides)b.tube([[s*.104,.158,-.035],[s*.09,.1,-.075],[s*.05,.058,-.108]],[.011,.013,.016],c,6);
  }else if(kind===2){ // Full beard
    jaw();moustache();
    b.ell(0,.052,-.07,.084,.051,.067,c,10,5);
    for(const s of sides)b.ell(s*.074,.084,-.057,.029,.044,.05,c,8,5);
  }else if(kind===3)moustache();
  else if(kind===4){ // Goatee
    b.ell(0,.062,-.1,.036,.04,.03,c,8,5);b.ell(0,.088,-.125,.018,.014,.01,c,7,4);moustache();
  }else{ // Sideburns
    for(const s of sides)b.tube([[s*.108,.185,-.012],[s*.107,.15,-.02],[s*.098,.11,-.045]],[.015,.017,.016],c,6);
  }
}
function hairdo(b,look,hero){
  if(look.cut!==6){
    const first=b.tex.length;
    haircut(b,look,hero);
    if(look.cut!==3)finish(b,first,HAIR);
  }
  if(look.headwear)headgear(b,look,hero);
}
// Sweep a continuous hairline from the forehead, past the temples to the nape.
// Angle zero faces forward. The lower rings of longer cuts open around the face.
function haircut(b,look,hero){
  const {hair:h,cut:style,headwear:hat}=look,covered=hat===1||hat===2;
  const light=tint(h,1.1),tie=tint(look.hatColour,.85);
  const long=style===4,bob=style===12,part=style===13;
  const n=hero?32:20;
  const ring=(point)=>Array.from({length:n+1},(_,i)=>point((i/n-.5)*TAU));
  function join(top,bottom,colour=h,open=false){
    for(let i=0;i<n;i++){
      const a=((i+.5)/n-.5)*TAU;
      if(open&&Math.abs(a)<.99)continue;
      const c=typeof colour==='function'?colour(a):colour;
      b.face(top[i],top[i+1],bottom[i+1],bottom[i],c);
    }
  }
  if(style===10){ // A single tapered ridge, with bare sides
    if(!covered)b.tube([[0,.245,-.109],[0,.31,-.084],[0,.354,-.032],[0,.366,.038],[0,.328,.098],[0,.26,.132],[0,.161,.126]],
      [.009,.044,.063,.065,.054,.032,.006],h,10,[1,0,0],.55);
    return;
  }
  const edge=ring(a=>{
    const u=Math.abs(a),temple=smoothstep(.72,1.37,u);
    let y=.239-.078*temple-.055*smoothstep(1.62,2.65,u);
    if(bob)y-=.034*(1-temple);
    if(long)y+=.017*Math.cos(3*a)*(1-temple);
    if(part)y+=.022*Math.sin(3*a+.18)*(1-temple);
    if(style===0)y+=.012*Math.sin(7*a)*(1-temple);
    return [.12*Math.sin(a),covered?Math.min(.198,y):y,.004-(.129-.04*smoothstep(1.7,3,u))*Math.cos(a)];
  });
  const crown=ring(a=>[.12*Math.sin(a),.252+.014*Math.cos(a),.007-.135*Math.cos(a)]);
  const middle=ring(a=>[.123*Math.sin(a),.205+.049*Math.cos(a),.006-.132*Math.cos(a)]);
  for(let i=0;i<n;i++)middle[i][1]=Math.min(crown[i][1]-.002,Math.max(middle[i][1],edge[i][1]+.002));
  middle[n]=middle[0];
  if(!covered&&style!==3){
    const rise=part?.022:style===0?.014:0;
    const upper=ring(a=>[.101*Math.sin(a)-rise*.35,.299+rise*(.5-.5*Math.sin(a)),.01-.115*Math.cos(a)]);
    const dome=ring(a=>[.059*Math.sin(a)-rise*.45,.326+rise*(.75-.25*Math.sin(a)),.009-.067*Math.cos(a)]);
    const peak=[-rise*.48,.334+rise,.006];
    for(let i=0;i<n;i++)b.tri(peak,dome[i+1],dome[i],h);
    if(hero){
      for(let j=0;j<n;j++){
        const a=j*TAU/n;
        const ridge=[edge[j],middle[j],crown[j],upper[j],dome[j]].map(([x,y,z],i)=>
          [x*1.012+.002*Math.sin(a+i),y+.002*Math.sin(i),z*1.015]);
        b.tube(ridge,[.0007,.0019,.0028,.003,.001],tint(h,1.09+.12*Math.sin(a*7)),4,null,1,false);
      }
    }
    join(dome,upper);
    join(upper,crown);
    join(crown,middle);
    join(middle,edge);
    join(edge,edge.map(([x,y,z])=>[x*.85,y+.006,z*.84]),tint(h,.87));
  }else{
    join(ring(a=>[.123*Math.sin(a),.237,.005-.132*Math.cos(a)]),middle,h,true);
    join(middle,edge,h,true);
  }
  if(style===3&&!covered){
    b.ell(0,.262,.009,.141,.112,.151,tie,14,7);
    b.ell(0,.235,-.124,.133,.012,.099,tint(tie,.85),11,3);
    b.ell(0,.368,.014,.017,.007,.017,tie,7,4);
    if(hero)b.box(0,.278,-.141,.053,.041,.009,0xede3c6);
  }else if(long||bob){
    const mid=ring(a=>[.143*Math.sin(a),.12,.014-.16*Math.cos(a)]);
    const ends=ring(a=>[(long?.158:.134)*Math.sin(a),
      long?-.061+.018*Math.cos(5*a)+.035*Math.cos(a):.062+.014*Math.cos(a),
      (long?.042:.016)-.166*Math.cos(a)]);
    const inner=ends.map(([x,y,z])=>[x*.81,y+.012,z*.8]);
    const locks=a=>tint(h,1+.065*Math.cos(10*a));
    join(covered?ring(a=>[.126*Math.sin(a),.212,.008-.136*Math.cos(a)]):crown,mid,locks,true);
    join(mid,ends,locks,true);
    join(ends,inner,tint(h,.82),true);
    join(inner,edge,tint(h,.9),true);
    for(const s of sides){
      const x=s*(long?.127:.115);
      b.tube([[s*.068,covered?.197:.255,-.099],[s*.105,covered?.183:.213,-.081],[x,.15,-.061],[x,.087,-.055],[x*.96,long?-.018:.057,-.049]],
        [.009,.022,.023,.02,.006],light,8);
    }
  }else if(style===1){
    b.ell(0,covered?.166:.307,.134,.078,.073,.076,h,12,7);
    b.ell(0,covered?.165:.3,.154,.075,.062,.059,light,10,5);
  }else if(part&&!covered){
    b.tube([[.066,.294,-.067],[.035,.297,-.091],[-.016,.276,-.113],[-.072,.249,-.096],[-.11,.225,-.055]],
      [.01,.035,.038,.03,.004],light,10);
  }else if(style===0&&!covered){
    // Broken, swept locks tuck back into the crown. The fine strands use
    // the same curve as the broad clumps to avoid a row of sharp spikes.
    const r=rng(3916),count=hero?34:10;
    for(let i=0;i<count;i++){
      const u=(i+r()*.65)/count*2-1,x=.105*u,drop=.04*u*u;
      const sweep=.022+.009*r(),fringe=.232+.017*Math.sin(u*4)-r()*.018;
      const width=(hero?.008:.017)*(.84+.53*r());
      const points=[],radii=[];
      const steps=hero?8:4;
      for(let j=0;j<=steps;j++){
        const t=j/steps,a=t*1.94;
        points.push([x-sweep*Math.sin(3*t)+.014*t*t,
          .248+.089*Math.cos(a)-drop*(1-.64*t)+(fringe-.215)*t**3,
          .017-(.159-.05*u*u)*Math.sin(a)-.009*t]);
        radii.push(width*(.07+.93*Math.sin(.63+2.48*t)**.65));
      }
      b.tube(points,radii,tint(h,.92+.38*r()),hero?6:5,null,.66);
    }
  }else if((style===5||style===9)&&!covered){
    const afro=style===9,r=rng(2784),count=hero?126:82;
    b.ell(0,afro?.281:.254,afro?.034:.009,afro?.174:.135,afro?.142:.104,afro?.171:.144,h,20,10);
    for(let i=0;i<count;i++){
      const a=i*2.4,v=(i+.5)/count,f=Math.acos(1-v*(1.37-.24*Math.cos(a)));
      const radius=(afro?.172:.136)*Math.sin(f),size=(afro?.019:.015)*(.78+.36*r());
      const x=radius*Math.sin(a),z=(afro?.034:.009)-radius*Math.cos(a);
      const y=(afro?.28:.254)+(afro?.141:.107)*Math.cos(f);
      const curl=[];
      for(let j=0;j<5;j++){
        const angle=j*1.17+a,side=Math.sin(angle)*size,depth=Math.cos(angle)*size*.62;
        curl.push([x+side*Math.cos(a)+depth*Math.sin(a),y+size*(1.1-.48*j),z+side*Math.sin(a)-depth*Math.cos(a)]);
      }
      b.tube(curl,[.004,.011,.012,.01,.002],tint(h,.84+.34*r()),5,null,.81,false);
    }
  }else if(style===7){
    b.ell(0,.19,.144,.045,.04,.034,tie,8,5);
    b.tube([[0,.19,.141],[0,.19,.186],[0,.136,.217],[0,.061,.215],[0,-.013,.191],[0,-.063,.164]],
      [.032,.046,.054,.048,.03,.008],h,10);
  }else if(style===8||style===11){
    for(const s of sides){
      if(style===8){
        for(const k of [-1,1]){
          const path=[],radii=[];
          for(let i=0;i<=16;i++){
            const t=i/16;
            path.push([s*(.109+.025*Math.sin(t*3)+k*.011*Math.cos(t*22)),.188-.242*t,.069+k*.011*Math.sin(t*22)]);
            radii.push(.021-.009*t);
          }
          b.tube(path,radii,k===1?h:light,6);
        }
        b.ell(s*.112,-.056,.069,.021,.012,.021,tie,8,4);
      }else{
        b.ell(s*.122,.19,.042,.032,.025,.03,tie,8,5);
        b.tube([[s*.118,.19,.04],[s*.16,.193,.06],[s*.186,.146,.074],[s*.19,.084,.085],[s*.168,.018,.091],[s*.177,-.013,.083]],
          [.023,.033,.039,.037,.021,.005],h,10);
      }
    }
  }
}
function headgear(b,look,hero){
  const {headwear:hat,cut:style}=look;
  if(hat===1){ // Beanie
    const c=tint(look.hatColour,.92);
    b.loft([[.2,.137,.144,.012],[.255,.134,.141,.012],[.3,.112,.12,.014],[.338,.064,.07,.016],[.35,.006,.006,.016]],c,14,.9);
    b.cyl(0,.216,.012,.14,.142,.04,tint(c,1.12),14,0,0,.985);
    if(hero)b.ell(0,.356,.016,.016,.014,.016,tint(c,1.25),6,4);
  }else if(hat===2){ // Bucket hat
    const c=tint(look.hatColour,.88);
    b.loft([[.228,.132,.14,.012],[.272,.12,.128,.012],[.308,.086,.094,.014],[.322,.006,.006,.014]],c,14,.9);
    b.cyl(0,.23,.012,.215,.22,.014,tint(c,1.04),16,0,0,.96);
    b.cyl(0,.246,.012,.134,.135,.02,tint(c,.78),14,0,0,.98);
  }else if(hat===3){ // Headphones ride above thick hair
    const band=0x2a2e35,lift=style===5||style===9?.11:style===10?.05:0;
    b.tube([[-.124,.17,.012],[-.12,.265+lift,.014],[-.076,.33+lift,.016],[0,.354+lift,.016],[.076,.33+lift,.016],[.12,.265+lift,.014],[.124,.17,.012]],.011,band,6);
    for(const s of sides){
      b.ell(s*.127,.148,.012,.024,.05,.054,band,10,6);
      b.ell(s*.141,.148,.012,.01,.034,.038,tint(look.hatColour,1.05),8,4);
    }
  }
}
// Actors do not use a UV atlas. Negative U identifies the finish without
// repurposing the city surface index, which indoor lighting still reads.
const SKIN=-2,HAIR=-3,LENS=-4;
function finish(b,start,kind){
  for(let i=start;i<b.tex.length;i++)b.uv[i*2]=kind;
}
function sunglasses(b,s,sport,rim){
  const n=32,w=sport?.05:.041,h=sport?.023:.026;
  const edge=[];
  const centre=[s*.052,.156,-.146];
  const curve=t=>Math.sign(t)*Math.abs(t)**.76;
  for(let i=0;i<=n;i++){
    const a=TAU*i/n,y=curve(Math.sin(a)),x=curve(Math.cos(a))*(1+.1*y);
    edge.push([s*(.052+w*x),.156+h*y+.003*x,-.141+.011*x+.004*x*x]);
  }
  const start=b.tex.length;
  for(let i=0;i<n;i++){
    const a=edge[i],c=edge[i+1];
    b.tri(centre,s>0?c:a,s>0?a:c,sport?0x2d6879:0x233141);
  }
  // Use the continuous curvature of the glass for the sky reflection.
  for(let i=3*start;i<b.p.length;i+=3){
    const u=(s*b.p[i]-.052)/w,v=(b.p[i+1]-.156-.003*u)/h;
    const nx=s*(.011+.008*u)/w,ny=v*.18,k=127/Math.hypot(nx,ny,1);
    b.n[i]=nx*k;b.n[i+1]=ny*k;b.n[i+2]=-k;
  }
  finish(b,start,LENS);
  b.tube(edge,.0029,rim,7,null,1,false);
  b.tube([[0,.164,-.15],[s*.008,.163,-.15],[s*.015,.16,-.149]],.0029,rim,7);
  const x=s*(w+.052);
  b.tube([[x,.164,-.127],[s*.105,.165,-.118],[s*.118,.167,-.048],
    [s*.12,.167,.006],[s*.116,.151,.031]],[.004,.005,.004,.003,.002],rim,8);
  b.ell(x,.165,-.129,.003,.002,.0015,metal,8,4);
}
function head(b,look,hero) {
  const {skin,hair}=look,lip=tint(skin,.66),shade=tint(hair,.63);
  const portrait=hasModel('portrait');
  if(portrait){
    const tones=Array.from({length:25},(_,i)=>tint(skin,.69+i*.014));
    const lips=tint(skin,.79);
    stamp(b,hero?'portrait':'portrait_small',(x,y,z)=>{
      const u=Math.abs(x);
      if(z<-.114&&u<.034&&Math.abs(y-.077)<.011-u*.15)return lips;
      const eye=Math.max(0,1-Math.hypot((u-.04)/.034,(y-.153)/.026));
      const tone=clamp(.77-.46*eye+.17*Math.sin(y*27+x*13)-.38*(y<.059?1:0),0,1);
      return tones[Math.round(tone*24)];
    });
  }else{
  // Simplified head for standalone geometry tools without the model library.
  b.cyl(0,-.021,.009,.071,.061,.159,tint(skin,.92),12,0,0,.96);
  b.loft([
    [.033,.025,.048,-.059],[.045,.054,.079,-.042],[.069,.082,.101,-.027],[.108,.106,.12,-.013],
    [.15,.112,.128,-.007],[.19,.114,.127,.002],[.229,.115,.126,.003],[.262,.107,.118,.006],
    [.285,.09,.105,.008],[.301,.062,.072,.008],[.306,.022,.026,.008],[.307,.003,.003,.008]
  ],skin,20,.92);
  }
  finish(b,0,SKIN);
  for(const s of sides){
    if(!portrait)b.ell(s*.11,.144,.012,.02,.034,.023,tint(skin,.96),8,5);
    // Turn the eyes with the cheek so the outer corners sit against the face.
    b.in(s*(portrait?.040:.046),.154,portrait?-.116:-.122,s*.30,()=>{
      b.ell(0,0,0,.019,.008,.006,0xe5d6c9,12,6);
      b.ell(-s*.002,0,-.005,.008,.008,.003,0x644737,10,6);
      b.ell(-s*.002,0,-.007,.0048,.005,.002,0x201c1c,8,5);
      b.ell(-s*.002+.002,.002,-.009,.0018,.0018,.001,0xfffaf0,6,4);
      b.tube([[-.02,0,0],[-.012,.006,-.003],[0,.008,-.004],[.012,.006,-.003],[.02,0,0]],
        [.001,.002,.0025,.002,.001],0x3c2927,5,null,1,false);
    });
    b.tube([[s*.021,.184,-.127],[s*.042,.19,-.121],[s*.059,.191,-.113],[s*.077,.185,-.099]],
      [.004,.005,.0045,.0015],shade,6);
    const eyes=look.eyes;
    if(eyes===1)continue;
    if(eyes===2||eyes===4){ // Round frames or thin rectangular reading glasses
      const rect=eyes===4,n=hero?32:rect?16:14,frame=look.frameColour;
      const point=a=>[s*(.049+(rect?.036:.04)*Math.cos(a)),.157+(rect?.021:.032)*Math.sin(a),-.138+.008*Math.cos(a)];
      b.tube(Array.from({length:n+1},(_,i)=>point(i*TAU/n)),rect?.0034:.005,frame,5,null,1,false);
      b.ell(0,.164,-.144,rect?.014:.012,.0035,.003,frame,6,3);
      b.tube([[s*(rect?.083:.088),.166,-.124],[s*.108,.168,-.06],[s*.12,.162,.012]],.0045,frame,5);
    }else if(hero)sunglasses(b,s,eyes===3,look.frameColour);
    else{ // Sunglasses and sport shades
      const sport=eyes===3;
      b.ell(s*.05,.16,-.126,sport?.062:.047,sport?.026:.031,.019,sport?0x2d6879:0x233141,10,5);
      b.ell(0,.163,-.143,.016,.0045,.004,look.frameColour,6,3);
      b.tube([[s*.088,.166,-.124],[s*.12,.16,.017]],.0055,look.frameColour,5);
    }
  }
  if(!portrait){
  b.loft([[.119,.009,.009,-.138,tint(skin,.8)],[.126,.018,.017,-.14],
    [.134,.014,.018,-.141],[.154,.01,.011,-.134],[.182,.016,.006,-.121]],skin,10);
  for(const s of sides){
    b.ell(s*.013,.126,-.14,.009,.008,.011,tint(skin,.95),8,5);
    b.ell(s*.011,.121,-.146,.004,.002,.003,tint(skin,.49),7,4);
    b.ell(s*.11,.144,-.006,.012,.021,.01,tint(skin,.78),8,5);
  }
  b.ell(0,.087,-.131,.024,.005,.005,tint(skin,.92),12,5);
  b.tube([[-.032,.095,-.126],[-.016,.093,-.132],[0,.092,-.135],[.016,.093,-.132],[.032,.095,-.126]],
    [.001,.002,.0025,.002,.001],lip,6);
  }
  if(hero||look.beard)beard(b,look,hair);
  hairdo(b,look,hero);
}
function torso(b,look,hero) {
  const top=look.jacket,c=look.shirt,skin=look.skin,shade=tint(c,.8),light=tint(c,1.12),pale=0xf3eee6;
  let rows;
  if(top===4){ // Puffer: each band swells between two pinched seams
    rows=[row(-.062,shade,.94)];
    const seams=[-.062,.045,.152,.26,.36,.43];
    for(let i=1;i<seams.length;i++){
      const a=seams[i-1],m=(a+seams[i])/2,d=seams[i];
      rows.push(row(m,tint(c,1.03),1.07),row(d,shade,.94));
    }
    rows.push(row(.46,c),row(.498,c),row(.511,c),row(.514,c));
  }else if(top===12){ // Striped top
    rows=[row(-.062,c)];
    for(let k=1,y=-.014;y<.514;k++,y+=.048)rows.push(row(y,k%2?pale:c));
    rows.push(row(.514,pale));
  }else{
    rows=outline.map(([y,w,d,z])=>[y,w,d,z,c]);
    if(top===11)rows=[[-.2,.225,.168,-.006,c],[-.145,.204,.152,-.003,c],[-.095,.187,.134,0,c],...rows.slice(1)]; // coat skirt
    if(top===5)rows=rows.map(([y,w,d,z])=>[y,w,d,z,y>.34?light:c]); // sweater yoke
    if(top===9)rows=rows.map(([y,w,d,z])=>[y,w,d,z,y>.2&&y<.31?pale:c]); // windbreaker band
    if(top===8)rows=rows.map(([y,w,d,z])=>[y,w,d,z,y>.39?skin:c]); // bare shoulders
  }
  if(look.legwear===5&&top!==11){
    // Tuck the shirt inside the waistband, including during torso twists.
    rows=rows.filter(([y])=>y>-.028);
    rows.unshift([-.06,.127,.081],[-.028,.154,.098]);
  }
  if(hero&&top!==4&&top!==12&&look.legwear!==5){
    // Fold loose fabric at the waist. The crests taper away towards the
    // chest and follow the same section as the waistband and backpack.
    const inset=rows.findIndex(([y])=>y>=.12);
    if(inset>0)rows.splice(inset,0,row(.051,tint(c,.93),.99),
      row(.068,tint(c,1.04),1.04),row(.081,c,1.01),row(.097,tint(c,.96),.994));
  }
  if(hero&&look.legwear!==5&&![4,8,11,12].includes(top)){
    // Tailored panels gather above the waistband and where the arm joins
    // the torso. Offset creases diagonally to avoid concentric rings.
    const n=32,count=32,start=b.tex.length;
    for(let i=0;i<=count;i++){
      const y=-.062+.576*i/count;
      const [w,d,z]=girth(y);
      let j=0;
      while(j+1<rows.length&&rows[j+1][0]<=y)j++;
      const dye=rows[j][4]??c;
      for(let k=0;k<n;k++){
        const a=k*TAU/n,s=Math.sin(a),q=Math.cos(a);
        const u=Math.sign(s)*Math.abs(s)**ROUND,v=Math.sign(q)*Math.abs(q)**ROUND;
        const waist=Math.exp(-((y-.085)**2)/.013);
        const pit=Math.exp(-((y-.316)**2)/.009)*s*s;
        const fold=waist*Math.sin(75*y+2.7*s+q)*(.32+.68*s*s)+pit*Math.sin(59*y-3.1*q);
        const seam=Math.sin(9*a+3*y)*Math.sin(Math.PI*i/count);
        const r=1+.047*fold+.012*seam;
        const norm=Math.hypot(u,v);
        b.vert(w*u*r,y,z+d*v*r,u/norm,0,v/norm,tint(dye,1+.072*fold+.019*seam),k/n,i/count,0);
        if(i){
          const p=start+(i-1)*n+k,next=start+(i-1)*n+(k+1)%n;
          b.index.push(p,next,p+n,next,next+n,p+n);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.p.slice(start*3),3));
    geo.setIndex(b.index.slice(-6*n*count).map(i=>i-start));
    geo.computeVertexNormals();
    geo.attributes.normal.array.forEach((v,i)=>{b.n[start*3+i]=v*127});
    geo.dispose();
  }else b.loft(rows,c,hero?24:16,ROUND);
  if(top===0){ // Hoodie
    b.ell(0,.428,.125,.191,.087,.083,tint(c,.86),12,6);
    b.ell(0,.473,.123,.167,.062,.083,light,12,5);
    b.ell(0,.1,-.098,.135,.088,.03,light,12,5);
    ring(b,-.02,.05,1.03,tint(c,.92));
    b.cyl(0,.512,.012,.088,.1,.04,c,14,0,0,.85);
    if(hero){
      // Fit the zip and both cords to the curved chest. The welt stands
      // slightly proud over the pouch and ends in a small metal pull.
      const centre=[[-.042,.009],[.025,.012],[.074,.016],[.115,.015],[.16,.009],
        [.224,.006],[.305,.006],[.397,.006],[.44,.006],[.472,.006],[.495,.007]];
      const welt=centre.map(([y,k])=>on(0,y,false,k));
      b.tube(welt,.008,tint(c,.73),8,[0,0,-1],.43);
      b.tube(welt.map(([x,y,z])=>[x,y,z-.003]),.0024,zip,6);
      b.ell(0,.456,-.125,.005,.012,.003,metal,8,5);
      for(const s of sides){
        b.tube([on(s*.033,.165,false,.009),on(s*.073,.149,false,.011),on(s*.116,.118,false,.012)],.004,tint(c,.7),6);
        const cord=[[.051,.484],[.049,.466],[.044,.437],[.042,.397],[.044,.363],[.041,.349+s*.008]]
          .map(([x,y])=>on(s*x,y,false,.009));
        b.ell(...cord[0],.006,.006,.003,tint(c,.55),10,5);
        b.tube(cord,.0032,cream,8);
        b.ell(...cord.at(-1),.0037,.008,.0037,metal,8,5);
      }
    }
  }else if(top===1){ // Varsity jacket
    b.cyl(0,.468,.008,.125,.133,.066,cream,14,0,0,.845);
    ring(b,-.02,.05,1.04,dark);ring(b,-.045,.012,1.05,sole);ring(b,-.063,.041,1.02,cream);
    b.ell(-.082,.302,-.105,.03,.04,.012,cream,8,5);
    if(hero){
      for(const y of [.09,.2,.31])b.ell(-.028,y,-.124,.012,.012,.007,cream,7,4);
      b.ell(-.082,.318,-.112,.021,.007,.005,0x26313b,6,3);
    }
  }else if(top===2){ // Football shirt
    b.cyl(0,.458,.01,.126,.151,.054,tint(c,.77),14,0,0,.844);
    if(hero){
      for(const s of sides){
        b.tube([[s*.019,.385,-.143],[s*.085,.475,-.107]],.012,sole,6,null,.6,false);
        b.tube([[s*.09,.495,.026],[s*.25,.45,.018]],.02,sole,6,null,.6,false);
      }
      b.ell(-.097,.309,-.104,.036,.042,.008,0xecc767,10,5);
      b.ell(-.097,.309,-.11,.024,.03,.004,0xb32e36,8,4);
      b.box(-.09,.309,-.114,.009,.036,.003,0xffecd0);b.box(-.09,.312,-.114,.03,.008,.003,0xffecd0);
    }
  }else if(top===3){ // T-shirt
    b.cyl(0,.458,.01,.126,.151,.054,tint(c,.77),14,0,0,.844);
    b.ell(-.088,.3,-.104,.028,.034,.011,tint(c,1.08),8,5);
    if(hero)b.ell(-.088,.284,-.114,.006,.012,.004,0xb32e36,5,3);
  }else if(top===4){ // Puffer
    b.cyl(0,.5,.012,.09,.105,.05,c,14,0,0,.85);
    if(hero){
      const seams=[-.062,.045,.152,.26,.36,.43],path=[];
      for(let i=1;i<seams.length;i++){
        const a=seams[i-1],m=(a+seams[i])/2,d=seams[i],p=(y,k)=>{const [w,dd,z]=girth(y);return [0,y,z-dd*k-.004]};
        if(i===1)path.push(p(a,.95));
        path.push(p(m,1.07),p(d,.95));
      }
      path.push([0,.47,-.106],[0,.52,-.08]);
      b.tube(path,.005,dark,5,null,1,false);
      for(const s of sides)b.tube([[s*.05,.33,-.118],[s*.13,.27,-.1]],.005,dark,5,null,1,false);
      b.ell(.11,.36,-.095,.016,.016,.005,cream,6,4);
    }
  }else if(top===5){ // Sweater
    ring(b,-.028,.06,1.04,tint(c,.9));
    b.cyl(0,.5,.012,.095,.108,.035,tint(c,.9),14,0,0,.85);
  }else if(top===6){ // Polo shirt
    const k=tint(c,.78);
    b.cyl(0,.492,.012,.105,.118,.04,k,14,0,0,.86);
    b.panel(0,.43,-.124,.045,.09,tint(c,.94));
    if(hero)for(const y of [.42,.455])b.ell(0,y,-.129,.007,.007,.004,cream,6,3);
  }else if(top===7){ // Denim jacket
    ring(b,-.05,.03,1.03,tint(c,1.1));
    b.cyl(0,.49,.012,.11,.125,.035,tint(c,.92),14,0,0,.86);
    for(const s of sides){
      b.ell(s*.105,.3,-.098,.04,.038,.012,tint(c,1.08),8,5);
      b.ell(s*.105,.326,-.104,.042,.012,.008,tint(c,.9),8,4);
      if(hero)b.tube([[s*.068,.34,-.112],[s*.068,.268,-.104],[s*.142,.268,-.09],[s*.142,.34,-.098]],.003,thread,4,null,1,false);
    }
    if(hero){
      for(const y of [-.02,.09,.2,.31,.4])b.ell(-.012,y,-.128,.009,.009,.005,metal,6,3);
      b.tube([[.014,-.04,-.129],[.014,.44,-.117]],.0028,thread,4,null,1,false);
    }
  }else if(top===8){ // Tank top: shoulder straps over bare skin
    b.cyl(0,.49,.012,.1,.115,.02,tint(c,.85),14,0,0,.85);
    for(const s of sides){
      const strap=[[s*.125,.4,-.113],[s*.126,.455,-.094],[s*.105,.514,.01],[s*.122,.472,.112],[s*.12,.41,.133]];
      b.tube(strap,.022,tint(c,1.04),8,[0,-.4,-1],.4);
    }
  }else if(top===9){ // Windbreaker
    b.cyl(0,.508,.012,.088,.1,.055,tint(c,.9),14,0,0,.86);
    if(hero){
      b.tube([[0,.2,-.131],[0,.36,-.124],[0,.5,-.08]],.005,dark,5,null,1,false);
      b.ell(0,.2,-.136,.009,.014,.005,metal,6,4);
      for(const s of sides)b.ell(s*.06,-.078,-.1,.009,.016,.007,metal,6,4);
    }
  }else if(top===10){ // Shirt
    b.cyl(0,.49,.012,.105,.12,.035,tint(c,1.08),14,0,0,.86);
    b.panel(0,.2,-.126,.04,.44,tint(c,1.08));
    b.ell(-.09,.3,-.104,.028,.034,.011,tint(c,1.08),8,5);
    if(hero)for(const y of [-.02,.08,.18,.28,.38])b.ell(0,y,-.131,.007,.007,.004,cream,6,3);
  }else if(top===11){ // Long coat
    b.tube([[0,-.19,-.174],[0,-.1,-.132],[0,-.062,-.114],[0,.2,-.121],[0,.44,-.116]],.004,tint(c,.7),5,null,1,false);
    const hem=tint(c,.9);
    b.loft([[-.206,.229,.171,-.006,hem],[-.194,.229,.171,-.006,hem]],hem,16,ROUND);
    if(hero)b.tube([[0,-.19,.163],[0,-.02,.13]],.006,tint(c,.72),5,null,1,false);
  }else if(top===12)b.cyl(0,.5,.012,.092,.105,.03,pale,14,0,0,.86); // Striped top
  // Collar wings fold out of the neckband on the collared tops.
  const wings={[6]:tint(c,.86),[7]:tint(c,1.06),[10]:tint(c,1.1),[11]:tint(c,1.1)}[top];
  if(wings!==undefined)for(const s of sides)b.tube([[s*.018,.505,-.072],[s*.07,.47,-.098],[s*.108,.445,-.104]],[.036,.03,.02],wings,8,[0,-.5,-1],.3);
}
function luggage(b,look,hero,fitted=false){
  const p=look.pack;
  if(p==null)return;
  const style=look.bagStyle,k=tint(p,1.2),strap=tint(p,.72);
  if(style===0){ // Backpack
    b.loft([[.034,.1,.043,.138],[.055,.15,.072,.15],[.114,.159,.089,.147],[.304,.152,.085,.149],[.372,.12,.064,.149],[.392,.069,.056,.14],[.396,.019,.016,.14]],p,14,.75);
    b.ell(0,.155,.205,.118,.072,.042,k,12,5);
    b.tube([[-.04,.39,.15],[0,.43,.15],[.04,.39,.15]],.011,tint(p,.85),6);
    for(const s of sides){
      // Up the chest, over the shoulder and down into the pack.
      const depth=fitted?(look.shape===1?.182:.16):.128;
      const path=fitted?[[s*.096,.303,-depth],[s*.093,.351,-depth*.90],[s*.094,.426,-.119],
        [s*.097,.473,-.082],[s*.103,.49,-.049],[s*.108,.509,.012],
        [s*.115,.487,.078],[s*.13,.44,.144],[s*.128,.34,.154]]:
        [[s*.096,.303,-.128],on(s*.097,.351,false,.016),on(s*.112,.426,false,.015),
        on(s*.126,.465,false,.018),[s*.136,.496,-.049],[s*.139,.506,.012],
        [s*.142,.492,.078],on(s*.145,.44,true,.02),[s*.128,.34,.154]];
      b.tube(path,.025,strap,hero?12:6,[0,0,-1],.32);
      const lower=fitted?[[s*.096,.306,-depth],[s*.121,.253,-depth*.84],
        [s*.145,.218,-.098],[s*.161,.188,-.037],[s*.162,.17,.042],[s*.144,.144,.139]]:
        [[s*.096,.306,-depth],on(s*.13,.243,false,.015),[s*.184,.192,-.09],[s*.2,.161,.014],[s*.144,.144,.139]];
      b.tube(lower,.015,strap,6,[0,0,-1],.25);
      b.box(s*.096,.305,-depth-.005,.043,.024,.01,0x353b3b);
      if(hero)for(const edge of [-1,1]){
        b.tube(path.slice(0,4).map(([x,y,z])=>[x+edge*.017,y,z-.006]),
          .0013,tint(p,1.31),4,null,1,false);
      }
      if(hero){b.tube([[s*.152,.3,.135],[s*.162,.2,.105]],.012,0x333c42,5,null,.5);b.ell(s*.138,.232,.2,.012,.01,.018,0x1b2b30,6,4)}
    }
    if(hero){ // Stitched mountain patch
      b.poly([[-.041,.318],[0,.357],[.041,.318],[0,.277]],.236,.008,0xe99d43);
      b.poly([[-.026,.312],[-.009,.338],[.001,.32],[.008,.33],[.026,.312]],.242,.003,0x25343e);
      b.box(.031,.115,.261,.053,.021,.012,0xe5b565);
    }
  }else if(style===1){ // Sling bag high on the back
    b.ell(.07,.3,.19,.1,.11,.055,p,12,6);
    b.ell(.07,.3,.228,.082,.088,.02,k,10,5);
    b.tube([[-.17,.02,-.066],[-.1,.2,-.112],[.02,.4,-.126],[.1,.47,-.092],[.11,.507,.03],[.09,.44,.142],[.07,.38,.17]],[.02,.024,.024,.024,.024,.024,.02],strap,8,null,.45);
  }else{ // Messenger bag resting at the hip
    b.ell(-.12,.03,.17,.13,.095,.05,p,12,6);
    b.ell(-.12,.045,.208,.115,.075,.022,k,10,5);
    b.tube([[.17,.03,.068],[.12,.3,.127],[.1,.47,-.1],[.02,.518,-.078],[-.08,.42,-.125],[-.16,.22,-.078],[-.19,.1,.05],[-.15,.11,.13]],[.02,.024,.024,.024,.024,.024,.02,.02],strap,8,null,.45);
    if(hero)b.ell(-.12,.07,.224,.02,.016,.008,metal,6,4);
  }
}
function shoes(b,look,hero) {
  const c=look.shoe,kind=look.footwear,skin=look.socks?look.sockColour:look.skin;
  b.cyl(0,-.009,0,.039,.043,.105,skin,10);
  if(kind===1){ // Boots
    b.loft([[.09,.062,.066,-.004],[.03,.066,.07,-.004],[-.02,.07,.076,-.012],[-.055,.076,.086,-.028],[-.085,.079,.088,-.034]],c,12,.9);
    b.ell(0,-.062,-.128,.06,.045,.072,c,10,5);
    b.ell(0,-.098,-.05,.084,.011,.152,tint(c,.55),12,4);
    b.ell(0,-.096,.046,.07,.011,.05,0x2a2622,8,4);
    b.cyl(0,.052,-.004,.069,.069,.02,tint(c,.8),12,0,0,.95);
    if(hero){b.tube([[0,.09,.06],[0,.112,.062]],.009,tint(c,.7),5);b.tube([[-.05,-.03,-.072],[.05,-.03,-.072]],.004,thread,4,null,1,false)}
  }else if(kind===2){ // Sandals
    b.ell(0,-.096,-.046,.078,.012,.15,0x9a7b55,12,4);
    b.ell(0,-.076,-.05,.064,.03,.132,tint(skin,.97),10,5);
    for(const z of [-.065,-.15])b.tube([[-.066,-.052,z],[0,-.038,z-.006],[.066,-.052,z]],.009,c,5);
    if(hero&&!look.socks)for(let i=-2;i<=2;i++)b.ell(i*.024,-.079,-.172,.012,.009,.018,tint(skin,.97),6,3);
  }else if(kind===3){ // Dress shoes
    b.ell(0,-.052,-.056,.068,.046,.138,c,12,6);
    b.ell(0,-.096,-.052,.073,.011,.144,0x2b2420,12,4);
    b.ell(0,-.096,.05,.062,.011,.04,0x2b2420,8,4);
    b.ell(0,-.03,-.01,.062,.04,.07,c,10,5);
    if(hero){b.tube([[-.05,-.028,-.09],[0,-.014,-.1],[.05,-.028,-.09]],.003,tint(c,1.35),4,null,1,false);b.ell(0,-.046,-.13,.03,.004,.04,tint(c,1.25),8,3)}
  }else if(kind===5){ // Slides
    b.ell(0,-.087,-.045,.08,.019,.152,c,12,5);
    b.ell(0,-.062,-.05,.066,.03,.136,tint(skin,.97),10,5);
    b.tube([[-.07,-.062,-.075],[0,-.03,-.08],[.07,-.062,-.075]],[.018,.016,.018],tint(c,.85),6);
  }else{ // Trainers and high-tops
    const high=kind===4;
    b.ell(0,-.044,-.046,.075,.058,.143,c,12,6);
    b.ell(0,-.025,.001,.067,.065,.084,c,10,5);
    if(high)b.loft([[.062,.058,.062,-.002],[.02,.064,.07,-.004],[-.02,.069,.076,-.008]],c,12,.9);
    b.ell(0,-.079,-.057,.081,.027,.148,sole,12,5);
    b.ell(0,-.046,-.137,high?.062:.058,.028,high?.045:.035,high?0xf3eee4:tint(c,1.18),8,4);
    if(hero){
      for(let i=0;i<3;i++)b.ell(0,-.004-i*.01,-.072-i*.024,.038,.006,.007,0xf9efe1,6,3);
      b.ell(0,-.012,.077,.044,.03,.016,0xffac37,8,4);
      for(const s of sides)b.tube([[s*.068,-.049,-.098],[s*.069,-.021,.022]],.0075,0x254152,5,null,.5);
    }
  }
}
export function blobTexture(){
  let can=document.createElement('canvas');can.width=can.height=128;
  let g=can.getContext('2d'),s=g.createRadialGradient(64,64,3,64,64,63);
  s.addColorStop(0,'rgba(22,16,20,0.82)');s.addColorStop(.57,'rgba(18,15,20,.43)');s.addColorStop(.96,'rgba(22,18,18,.01)');s.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=s;g.fillRect(0,0,128,128);
  return new T.CanvasTexture(can);
}
let shadowMap;
export function shadowBlob(width,depth,opacity=.71){
  if(!shadowMap)shadowMap=blobTexture();
  const blob=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  blob.rotation.x=-Math.PI*.5;blob.position.y=.026;
  blob.renderOrder=2;
  return blob;
}

// The two halves of the hem ride on the thighs. The panels between them
// stretch across the stride, while the waist remains attached to the hips.
function skirt(actor,material,colour){
  const b=new Batch(),panels=[],steps=10;
  const lengths=[0,.102,.18,.237,.252];
  const rings=lengths.map(length=>{
    const ring=[];
    for(const {thigh,s} of actor.legs){
      for(let i=0;i<=steps;i++){
        const a=Math.PI*i/steps;
        const x=s*Math.sin(a),z=s*Math.cos(a);
        const offset=new T.Vector3(x*(.097+length*.11),0,z*(.123+length*.056));
        const point=new T.Vector3(s*.091+x*.097,.036,z*.127);
        ring.push({thigh,offset,point,normal:new T.Vector3()});
      }
    }
    return ring;
  });
  const axis=new T.Vector3(),diagonal=new T.Vector3();
  for(let j=1;j<rings.length;j++){
    const upper=rings[j-1],lower=rings[j];
    for(let i=0;i<upper.length;i++){
      const k=(i+1)%upper.length;
      const corners=[upper[i],lower[i],lower[k],upper[k]];
      panels.push(corners);
      b.face(...corners.map(v=>v.point.toArray()),j===rings.length-1?tint(colour,.85):colour);
    }
  }
  const mesh=b.mesh(material),geo=mesh.geometry,{position,normal:n}=geo.attributes;
  geo.boundingSphere=new T.Sphere(new T.Vector3(),.5);
  position.setUsage(T.DynamicDrawUsage);
  n.setUsage(T.DynamicDrawUsage);
  const previous=actor.legs.map(()=>new T.Quaternion(0,0,0,0));
  const rotation=new T.Quaternion(),centre=new T.Vector3();
  // Sample the final joint rotations, including external poses such as
  // cycling, gym exercises and the bus driver's baked sitting pose.
  mesh.updateMatrixWorld=function(force){
    if(actor.legs.some(({thigh},i)=>!previous[i].equals(thigh.quaternion))){
      actor.legs.forEach(({thigh},i)=>previous[i].copy(thigh.quaternion));
      for(let j=1;j<rings.length;j++)for(const {point,offset,thigh} of rings[j]){
        const t=lengths[j];
        centre.set(0,-t,0).applyQuaternion(thigh.quaternion).add(thigh.position);
        rotation.identity().slerp(thigh.quaternion,Math.min(1,t/.225));
        point.copy(offset).applyQuaternion(rotation).add(centre);
      }
      // The panels share ring points even when the hem changes colour.
      for(const ring of rings)for(const v of ring)v.normal.set(0,0,0);
      for(const panel of panels){
        const [a,b,c,d]=panel;
        axis.subVectors(c.point,a.point).cross(diagonal.subVectors(d.point,b.point)).normalize();
        for(const v of panel)v.normal.add(axis);
      }
      for(const ring of rings)for(const v of ring)v.normal.normalize();
      let index=0;
      for(const panel of panels)for(const {point,normal} of panel){
        position.setXYZ(index,point.x,point.y,point.z);
        n.setXYZ(index++,normal.x,normal.y,normal.z);
      }
      position.needsUpdate=n.needsUpdate=true;
    }
    T.Mesh.prototype.updateMatrixWorld.call(this,force);
  };
  actor.pelvis.add(mesh);
}

const ikDown=new T.Vector3(0,-1,0),ikHand=new T.Vector3(0,-.333,-.014);
const ikHandLen=ikHand.length(),ikPalm=ikHand.clone().normalize();
const ikLine=new T.Vector3(),ikBend=new T.Vector3(),ikDir=new T.Vector3(),ikRot=new T.Quaternion();
// Analytic two-link limb solver in the joint's parent space, preserving
// non-uniform torso/hip wardrobe scale.
export function solveTwoLink(upper,lower,target,dx,dy,dz,tip,tipRot,hinge=false){
  const a=-lower.position.y,b=tip?-tip.position.y:ikHandLen;
  ikLine.subVectors(target,upper.position);
  const d=clamp(ikLine.length(),Math.abs(a-b)+.0001,a+b-.00001);
  ikLine.normalize();
  ikBend.set(dx,dy,dz);
  ikBend.addScaledVector(ikLine,-ikLine.dot(ikBend)).normalize();
  const along=(a*a+d*d-b*b)/(2*d);
  ikDir.copy(ikLine).multiplyScalar(along).addScaledVector(ikBend,Math.sqrt(Math.max(0,a*a-along*along)));
  ikLine.multiplyScalar(d).sub(ikDir).normalize();
  upper.quaternion.setFromUnitVectors(ikDown,ikDir.normalize());
  if(hinge){
    // Turn the thigh into the plane of the step. The knee then only
    // flexes about its local X axis, even as the pelvis turns.
    ikLine.applyQuaternion(ikRot.copy(upper.quaternion).invert());
    upper.rotateY(Math.atan2(ikLine.x,ikLine.z));
    lower.rotation.set(-Math.acos(clamp(-ikLine.y,-1,1)),0,0);
    ikRot.multiplyQuaternions(upper.quaternion,lower.quaternion);
  }else{
    ikRot.setFromUnitVectors(tip?ikDown:ikPalm,ikLine);
    lower.quaternion.copy(upper.quaternion).invert().multiply(ikRot);
  }
  if(tip&&tipRot)tip.quaternion.copy(ikRot).invert().multiply(tipRot);
}

function accessories(b,look,hero){
  const eyes=look.eyes;
  if(look.headwear)headgear(b,look,hero);
  if(eyes!==1)for(const s of sides){
    if(eyes===2||eyes===4){ // Round frames or thin rectangular reading glasses
      const rect=eyes===4,n=hero?32:rect?16:14,frame=look.frameColour;
      const point=a=>[s*(.049+(rect?.036:.04)*Math.cos(a)),.157+(rect?.021:.032)*Math.sin(a),-.138+.008*Math.cos(a)];
      b.tube(Array.from({length:n+1},(_,i)=>point(i*TAU/n)),rect?.0034:.005,frame,5,null,1,false);
      b.ell(0,.164,-.144,rect?.014:.012,.0035,.003,frame,6,3);
      b.tube([[s*(rect?.083:.088),.166,-.124],[s*.108,.168,-.06],[s*.12,.162,.012]],.0045,frame,5);
    }else sunglasses(b,s,eyes===3,look.frameColour);
  }
}
const walkInverse=new T.Quaternion(),walkSole=new T.Quaternion(),walkAngles=new T.Euler();
export class Walker{
  constructor(material,hero=false,seed=8,appearance=null) {
    this.root=new T.Group();this.pivot=pivot(this.root,0,0,0);
    const dressed=peopleReady();
    const bones=hero&&!dressed?null:[],skinBatch=hero?null:new Batch(),boneIds=hero?null:[];
    const node=(parent,x,y,z)=>{
      const g=bones?new T.Bone():new T.Group();
      g.position.set(x,y,z);parent.add(g);
      if(bones)bones.push(g);
      return g;
    };
    const addPart=(parent,build)=>{
      if(hero)return part(parent,material,build);
      const start=skinBatch.tex.length,bi=bones.indexOf(parent);
      build(sketch(skinBatch));
      smoothPart(skinBatch,start);
      for(let i=start;i<skinBatch.tex.length;i++)boneIds.push(bi);
      return null;
    };
    this.pelvis=node(this.pivot,0,.948,0);
    this.chest=node(this.pelvis,0,.044,0);
    this.head=node(this.chest,0,.502,-.007);
    this.shadow=shadowBlob(1.05,.785);this.root.add(this.shadow);
    this.hero=hero;
    const r=rng(seed);
    // The player keeps the saved choices. Citizens draw a complete random
    // wardrobe; a caller may pin a few features, such as gym clothes.
    const look=outfit(hero?appearance:randomAppearance(r,appearance));
    const headCover=look.headwear===1||look.headwear===2||look.cut===3&&!look.headwear;
    this.colors={
      skin:look.skin,hair:look.hair,shirt:look.shirt,pants:look.pants,shoe:look.shoe,
      cut:look.cut,dress:!!look.dress,short:look.sleeve!=='long',bare:look.sleeve==='none',
      skirt:!look.dress&&(look.legwear===5||look.legwear===7||look.legwear===8),
      shorts:!look.dress&&look.legwear===2,
      hat:headCover?look.hatColour:null,
      bag:look.pack??null,
      socks:look.socks>=4?look.sockColour:null,
      frame:look.frame,
    };
    this.style=look.cut;
    const size=(dressed?[1,.928,1.073]:[1,.872,1.135])[look.frame];
    if(dressed){
      this.legs=[];this.arms=[];
      for(const s of sides){
        const thigh=node(this.pelvis,s*.091,0,0),shin=node(thigh,0,-.437,0),foot=node(shin,0,-.426,0);
        const arm=node(this.chest,0,0,0),elbow=node(arm,0,-.298,0);
        this.legs.push({thigh,shin,foot,s});this.arms.push({arm,elbow,s});
      }
      dressActor(this,bones,look,!!material?.setFixtures);
      this.helmetMaterial=material?._actor||material;
      if(look.pack!=null)this.bag=part(this.chest,material,b=>luggage(b,look,hero,true));
      if(look.headwear||look.eyes!==1){
        const gear=part(this.head,material,b=>accessories(b,look,hero));
        this.headgear=gear;
        gear.scale.set(.78,.81,.82);gear.position.set(0,.012,.002);
      }
      this.pelvis.scale.x=1+(size-1)*.35;
      this.chest.scale.set(size/this.pelvis.scale.x,1,1+(size-1)*.86);
      this.head.scale.set(1/size,1,1/this.chest.scale.z);
      this.finishRig(r);
      return;
    }
    this.chest.scale.set(size,1,1+(size-1)*.86);
    this.head.scale.set(.86/size,.89,.86/this.chest.scale.z);
    this.pelvis.scale.set(1+(size-1)*.47,1,1.0);
    const {skin,pants}=look,top=look.jacket,long=look.sleeve==='long',bare=look.sleeve==='none',pale=0xf3eee4;
    const sleeve=top===1?0xf1e8d9:look.shirt,shade=tint(sleeve,.8),cuff=tint(sleeve,.86);
    const wear=look.legwear,legs=wear===5||wear===2,fit=wear===6||legs?.9:1;
    const {socks,sockColour}=look;
    const knee=legs?(socks>=3?sockColour:skin):pants;
    // Colour the leg surface itself so the knit follows the joint without
    // intersecting a second mesh. The cuff flares slightly at the opening.
    const cuffRows=(y,w,d,z)=>[
      [y-.022,w,d,z,sockColour],
      [y-.018,w+.003,d+.003,z,tint(sockColour,.84)],
      [y,w+.003,d+.003,z,tint(sockColour,.92)],
      [y+.002,w,d,z,sockColour]
    ];
    const limb=(b,rows,col)=>b.loft(rows.map(([y,w,d,z=0,c=col])=>[y,w,d,z,c]),col,12,.9);
    // Leggings fit closer; the other legwear keeps the same cut.
    const cloth=(b,rows,col)=>limb(b,rows.map(([y,w,d,...rest])=>[y,w*fit,d*fit,...rest]),col);
    addPart(this.pelvis,b=>{
      b.ell(0,-.008,.003,.174,.113,.108,pants,12,6);
    });
    this.torso=addPart(this.chest,b=>{torso(b,look,hero);luggage(b,look,hero)});
    part(this.head,material,b=>head(b,look,hero),true,false);
    this.legs=[];this.arms=[];
    for(const s of sides){
      const thigh=node(this.pelvis,s*.091,0,0),shin=node(thigh,0,-.437,0),foot=node(shin,0,-.426,0);
      const arm=node(this.chest,s*.212,.406,0),elbow=node(arm,0,-.298,0);
      this.legs.push({thigh,shin,foot,s});
      const joint={arm,elbow,s};this.arms.push(joint);
      addPart(thigh,b=>{
        const upper=[[-.15,.082,.095,.006],[-.07,.089,.104,.009],[.025,.08,.096],[.045,.016,.046]];
        const lower=[[-.451,.049,.053],[-.417,.058,.063],[-.348,.065,.073,.001]];
        if(legs){
          const end=wear===2?-.21:-.234;
          limb(b,[[end,.083,.093,.004],[end+.015,.084,.094,.004,tint(pants,.91)],...upper],pants);
          if(socks===3)lower.push(...cuffRows(-.289,.071,.079,.003));
          cloth(b,[...lower,[end+.012,.078,.088,.004,socks>=4?sockColour:skin]],knee);
        }else{
          if(hero){
            lower.splice(2,0,[-.404,.064,.069,.004],[-.388,.062,.068,.001,tint(pants,.91)]);
            b.tube([[s*.088,-.061,.014],[s*.079,-.152,.02],[s*.074,-.241,.009],
              [s*.064,-.351,.004],[s*.059,-.408,.009]],.0024,tint(pants,1.25),5,null,1,false);
          }
          cloth(b,[...lower,[-.245,.075,.084,.004],...upper],pants);
        }
        if(wear===4){ // Cargo pocket
          b.ell(s*.09,-.2,.004,.022,.068,.056,tint(pants,1.06),8,5);
          b.ell(s*.1,-.152,.004,.012,.014,.054,tint(pants,.9),6,3);
        }
        if(hero&&wear===1)b.tube([[s*.087,-.08,.009],[s*.074,-.245,.004],[s*.056,-.44,0]],.003,thread,4,null,1,false);
      });
      addPart(shin,b=>{
        b.ell(0,.003,0,.056*fit,.058,.061*fit,knee,12,8);
        const shin=[[-.429,.043,.047]];
        if(legs){
          if(socks===1)shin.push(...cuffRows(-.333,.047,.051,.003));
          shin.push([-.29,.049,.055,.005],[-.211,.06,.068,.013],[-.145,.066,.074,.016]);
          if(socks===2)shin.push(...cuffRows(-.061,.059,.065,.006));
        }else{
          const jog=wear===3;
          shin.push([-.412,jog?.046:.055,jog?.052:.06],
            [-.373,jog?.048:.056,jog?.055:.061,0,tint(pants,jog?.84:1.12)],
            [-.344,.056,.062,.003],[-.161,.067,.077,.012]);
        }
        shin.push([-.038,.057,.062,.003,knee],[.006,.049,.053,0,knee]);
        cloth(b,shin,legs&&socks>=2?sockColour:knee);
      });
      addPart(foot,b=>shoes(b,look,hero));
      joint.upper=addPart(arm,b=>{
        // The cap slopes into the torso. Offset it inwards to hide the
        // shoulder joint as the upper arm swings away from the ribs.
        b.ell(-s*.026,-.003,0,.096,.073,.093,bare?skin:sleeve,16,9);
        const upper=[[0,.069,.081],[-.06,.074,.081],[-.16,.063,.071],[-.25,.055,.062],[-.309,.052,.059]];
        if(bare)limb(b,upper,skin);
        else if(long&&top===4){ // Quilted sleeve
          for(let i=1;i<upper.length;i++){
            const a=upper[i],p=upper[i-1],m=[(a[0]+p[0])/2,(a[1]+p[1])/2*1.07,(a[2]+p[2])/2*1.07];
            limb(b,[[a[0],a[1]*.94,a[2]*.94,0,shade],[m[0],m[1],m[2],0,sleeve],[p[0],p[1]*.94,p[2]*.94,0,shade]],sleeve);
          }
        }else if(long&&top===12){ // Striped sleeve
          for(let i=1;i<upper.length;i++){
            const a=upper[i],p=upper[i-1],k=i%2?pale:sleeve;
            limb(b,[[a[0],a[1],a[2],0,k],[p[0],p[1],p[2],0,k]],k);
          }
        }else if(long){
          if(hero)upper.splice(3,0,[-.191,.074,.08,.002,tint(sleeve,1.04)],
            [-.209,.068,.073,.003,tint(sleeve,.88)],[-.224,.073,.078,.002]);
          limb(b,upper,sleeve);
        }
        else{ // Short sleeve over a bare arm
          limb(b,upper.slice(2),skin);
          limb(b,[[-.187,.0865,.0915],[-.175,.0865,.0915],[-.12,.087,.092],[-.06,.084,.095],[0,.082,.093]],top===6?tint(sleeve,.8):tint(sleeve,.93));
        }
      });
      addPart(elbow,b=>{
        const col=long?sleeve:skin;
        b.ell(0,.004,.002,.054,.062,.06,col,10,5);
        limb(b,[[-.273,.036,.041],[-.225,.039,.049],[-.15,.048,.052],[-.07,.056,.059],[.001,.054,.06]],col);
        // A cuff is two rings of the forearm section, a little wider than it.
        const cuffBand=(y0,y1,r,c2)=>limb(b,[[y0,r,r*1.04,0,c2],[y1,r+.003,(r+.003)*1.04,0,c2]],c2);
        if(long){ // The cuff follows the garment
          if(top===0){cuffBand(-.2825,-.2235,.053,dark);cuffBand(-.252,-.24,.0575,sole)}
          else if(top===1){ // Varsity: body-coloured band with two stripes
            limb(b,[[-.227,.061,.061,0,look.shirt],[-.143,.061,.061,0,look.shirt]],look.shirt);
            for(const y of [-.208,-.166])limb(b,[[y-.004,.063,.063,0,tint(sleeve,.95)],[y+.004,.063,.063,0,tint(sleeve,.95)]],tint(sleeve,.95));
          }
          else if(top===5||top===4)cuffBand(-.27,-.22,.052,top===4?dark:tint(sleeve,.88));
          else if(top===10)cuffBand(-.259,-.217,.058,tint(sleeve,1.12));
          else if(top===9)cuffBand(-.2675,-.2325,.052,dark);
          else if(top===12)cuffBand(-.265,-.225,.052,pale);
          else cuffBand(-.263,-.227,.053,top===7?tint(sleeve,1.1):cuff);
        }else if(hero&&s<0){ // A watch on the bare left wrist
          cuffBand(-.2825,-.2235,.053,dark);cuffBand(-.252,-.24,.0575,sole);
          b.ell(-.046,-.279,-.013,.014,.03,.034,0x22262b,8,4);
        }
        const first=b.tex.length;
        if(stamp(b,hero?'hand':'hand_small',skin,0,s,1,1)){
          finish(b,first,SKIN);
          return;
        }
        // Wrist, thenar pad and tapered fingers curl loosely into the palm.
        b.loft([[-.361,.021,.041,-.015],[-.333,.029,.052,-.014],
          [-.294,.033,.044,-.008],[-.263,.042,.044,0]],skin,12,.76);
        b.tube([[0,-.302,-.026],[-s*.022,-.323,-.052],[-s*.029,-.355,-.057]],
          [.023,.018,.011],tint(skin,1.02),8);
        for(let finger=0;finger<4;finger++){
          const z=-.047+finger*.021,tip=[-.411,-.418,-.411,-.396][finger];
          b.tube([[0,-.345,z],[-s*.006,tip+.023,z+.002],[-s*.022,tip,z+.005]],
            [.012,.0105,.0078],tint(skin,1-finger*.02),hero?8:6);
        }
      });
    }
    if(wear===5)skirt(this,material?._actor||material,pants);
    if(!hero){
      const geo=skinBatch.build();
      const count=boneIds.length;
      const idx=new Uint16Array(count*4),w=new Float32Array(count*4);
      // Convert per-part coordinates to the common rest pose before blending
      // either side of the elbows and knees. Hands and shoes stay rigid.
      this.pivot.updateMatrixWorld(true);
      const rest=new T.Vector3();
      const joints=new Map();
      for(const child of [...this.legs.map(l=>l.shin),...this.arms.map(a=>a.elbow)]){
        const lower=bones.indexOf(child),upper=bones.indexOf(child.parent);
        joints.set(lower,{other:upper,y:0});
        joints.set(upper,{other:lower,y:child.position.y});
      }
      const pos=geo.attributes.position;
      for(let i=0;i<count;i++){
        const id=boneIds[i],joint=joints.get(id);
        const influence=joint ? .48*(1-smoothstep(0,.085,Math.abs(pos.getY(i)-joint.y))):0;
        const blend=Math.round(influence*256)/256;
        idx[i*4]=id;idx[i*4+1]=joint?.other??id;
        w[i*4]=1-blend;w[i*4+1]=blend;
        rest.fromBufferAttribute(pos,i).applyMatrix4(bones[id].matrixWorld);
        pos.setXYZ(i,rest.x,rest.y,rest.z);
      }
      geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));
      geo.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));
      const mesh=new T.SkinnedMesh(geo,material?._skinned||material);
      mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.55);
      const skeleton=new T.Skeleton(bones);
      this.pivot.add(mesh);
      mesh.bind(skeleton,new T.Matrix4());
      this.torso=mesh;
    }
    this.finishRig(r);
  }
  finishRig(r){
    const scale=this.hero?1:.86+r()*.18;
    this.root.scale.setScalar(scale);
    this.phase=r();this.time=r()*5;this.blend=0;this.pace=0;
    for(const leg of this.legs)leg.target=new T.Vector3();
    // Capture the original split materials before mission props are attached.
    this.bodyParts=[];
    this.pivot.traverse(m=>{if(m.isMesh)this.bodyParts.push([m,m.material])});
    this.pose(0,0,false,0);
  }
  pose(dt,speed,jump=false,jumpHeight=0,ground=null){
    const vel=Math.abs(speed);
    this.time+=dt;
    // Keep the cadence continuous across the walk/run transition. The
    // distance still comes from actual movement, including a blocked step.
    const pace=this.pace=dt?damp(this.blend?this.pace:0,vel,14,dt):vel;
    const running=smoothstep(2.65,3.6,vel);
    const run=this.run=dt?damp(this.blend?this.run:0,running,12,dt):running;
    const sprint=smoothstep(3.55,7,pace)*run;
    const stride=mix(.82+.36*Math.min(pace,2.78),pace/(1.31+.073*pace),run);
    const contact=mix(.62-.11*smoothstep(1,2.73,pace),Math.min(.352-.135*sprint,.83/stride),run);
    const last=this.phase;
    this.phase=mod(last+vel*dt/(stride*this.root.scale.y),1);
    this.footfall=!jump&&vel>.35&&((last<.5)!==(this.phase<.5));
    this.blend=damp(this.blend,smoothstep(.03,1.08,vel),15,dt);
    const B=this.blend,casual=1-B,p=this.phase*TAU;
    const tuck=jump?smoothstep(0,.44,jumpHeight):0;
    const channel=n=>gait(n,this.phase,run,this.time,B);
    const sway=Math.sin(p+.14)*B;
    const twist=Math.cos(p+.12)*B;
    const lean=.012+B*(.034+.11*run+.084*sprint);
    // Walkers rise over the planted leg. Runners compress on contact and
    // rise in flight. Shift the weight over the supporting foot.
    const crest=mix(-Math.cos(2*p+.16),-Math.cos(2*p-contact*TAU),run);
    // The street driver places the root 24 mm above the pavement.
    // Leave 6 mm for the contact shadow. Indoor roots are at floor level.
    const height=this.shoe?this.shoe.sole-(ground?.018:0):.103;
    const brisk=smoothstep(1.45,2.73,pace);
    let hip=height+mix(.858+.002*Math.sin(this.time*2.88),
      mix(.829-.013*brisk,.806,run)+mix(.025+.006*brisk,.047,run)*crest,B);
    this.pivot.position.y=jumpHeight;
    this.shadow.material.opacity=clamp(.65-jumpHeight*.43,.08,.66);
    const pelvis=this.pelvis;
    pelvis.position.set(casual*.012-sway*(.026-.018*run),hip,0);
    pelvis.rotation.set(0,-.106*twist,-.04*sway);
    this.chest.rotation.set(-lean+.13*channel(1),.213*twist-.25*channel(0)+casual*.029*Math.sin(this.time*1.63),
      .058*sway+.27*channel(2));
    this.head.rotation.set(lean*.84,-.81*(this.chest.rotation.y+pelvis.rotation.y)+casual*.138*Math.sin(this.time*.81),-.018*sway);

    // Keep both ankles in reach on uneven ground before solving either
    // leg. A few degrees of knee flex prevent a snap into full extension.
    for(const [i,leg] of this.legs.entries()){
      stepPath(leg,mod(this.phase+i*.5,1),stride,contact,run,sprint,B,height,this.shoe,jump?null:ground);
      const dx=leg.target.x-pelvis.position.x-leg.thigh.position.x;
      const dz=leg.target.z+leg.thigh.position.x*Math.sin(pelvis.rotation.y);
      const reach=Math.sqrt(Math.max(0,.858**2-dx*dx-dz*dz))-leg.thigh.position.x*pelvis.rotation.z;
      // Lift a trailing foot into recovery instead of yanking the hips
      // down when that foot is already in the air.
      const gap=hip-leg.target.y-reach;
      const extra=gap<-.022?0:gap>.022?gap:(gap+.022)**2/.088;
      const lift=extra*leg.swing;
      leg.target.y+=lift;
      hip-=extra-lift;
    }
    pelvis.position.y=mix(hip,.857,tuck);
    const inverse=walkInverse.copy(pelvis.quaternion).invert();
    for(let i=0;i<2;i++){
      const {thigh,shin,foot,s,target,pitch}=this.legs[i],{arm,elbow}=this.arms[i];
      target.sub(pelvis.position).applyQuaternion(inverse).divide(pelvis.scale);
      walkSole.setFromEuler(walkAngles.set(pitch,-s*.058,0)).premultiply(inverse);
      solveTwoLink(thigh,shin,target,s*.025,0,-1,foot,walkSole,true);
      if(tuck){
        thigh.rotation.x=mix(thigh.rotation.x,s>0?1.19:.035,tuck);
        shin.rotation.x=mix(shin.rotation.x,s>0?-1.07:-1.295,tuck);
        foot.rotation.x=mix(-.25,foot.rotation.x,1-tuck);
      }
      // A relaxed hand passes the hip on the backswing. On a run, bend
      // the elbow and bring the hand in toward the centre of the chest.
      const offset=i===0?4:9;
      const swing=s*Math.cos(p-.16)*B;
      const drive=.26+.41*run+.24*sprint;
      const upper=mix(swing*drive-.084-.17*run,channel(offset),.36)-.055*casual+.16*sprint*B;
      const flex=mix(.24+.08*B+1.12*run+swing*(.16+.19*run),channel(offset+2),.26*B);
      const hem=this.hemClearance||0,space=(this.armRest||0)+hem;
      // The wrist turns in later over a flared skirt or a long coat.
      const inward=smoothstep(.04+hem*1.44,.95,swing);
      const pump=mix(-.195-.66*hem+.19*swing*swing,.13,inward);
      const yaw=mix(mix(-.06+.16*inward,pump,run),-.24,smoothstep(0,.52,tuck));
      const spread=mix(-.065+.39*hem-.052*swing*swing,.041,run);
      arm.rotation.set(mix(upper,s*.676-.21,tuck),s*yaw*B,
        s*mix(.09+space+.016*casual*Math.sin(this.time*2.22)+spread*B,.577,tuck));
      elbow.rotation.set(mix(flex,.7,tuck),0,0);
    }
    if(this.hair)animatePerson(this);
  }
  // A two-handed vault: plant on the ledge, tuck the legs through and drop
  // onto the far side. `u` is the fraction of the horizontal path, so the
  // hands meet the obstacle even when the run-up is short.
  vault(dt,u,height=0){
    this.time+=dt;this.blend=0;
    if(this.hair)animatePerson(this);
    u=clamp(u,0,1);
    const prep=1-smoothstep(0,.16,u),lean=Math.sin(Math.PI*u);
    const tuck=Math.sin(Math.PI*clamp((u-.04)/.92,0,1));
    const plant=smoothstep(.02,.3,u)*(1-smoothstep(.56,.82,u));
    const land=smoothstep(.78,1,u);
    this.pivot.position.y=height;
    this.shadow.material.opacity=clamp(.65-height*.43,.08,.66);
    this.pelvis.position.set(.012*(1-lean),.947-.045*prep-.055*tuck-.17*land,0);
    this.pelvis.rotation.set(-.16*lean,0,.018);
    this.chest.rotation.set(-.08-.5*lean,.04*Math.sin(u*Math.PI*2),.03);
    this.head.rotation.set(.09+.42*lean,-.04*Math.sin(u*Math.PI*2),0);
    for(let i=0;i<2;i++){
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      thigh.rotation.set(.06+1.16*tuck+.34*land+.1*lean*s,0,s*(.025+.095*tuck));
      shin.rotation.set(-.12-1.58*tuck-.5*land,0,0);
      foot.rotation.set(-.06-.3*tuck+.2*land,-s*.05,0);
      const space=this.hemClearance?(.127+this.hemClearance)*(1-plant):0;
      arm.rotation.set(-.18+2.02*plant-.34*lean+.12*plant*s,0,s*(.09+.3*plant+.16*tuck+space));
      elbow.rotation.set(.18+.28*tuck-.06*plant,0,0);
    }
  }
  // Pull up over a thick solid and finish standing on its top. The foot
  // controller raises the root, so the rig only has to reach, tuck and settle.
  mantle(dt,u){
    this.time+=dt;this.blend=0;
    if(this.hair)animatePerson(this);
    u=clamp(u,0,1);
    const reach=smoothstep(.02,.28,u)*(1-smoothstep(.55,.78,u));
    const pull=smoothstep(.16,.58,u)*(1-smoothstep(.8,1,u));
    const leg=smoothstep(.35,.78,u)*(1-smoothstep(.9,1,u));
    const settle=smoothstep(.82,1,u);
    this.pivot.position.y=0;
    this.pelvis.position.set(.01*(1-pull),.947-.06*reach-.16*settle,.02*pull);
    this.pelvis.rotation.set(-.18*pull,0,.02);
    this.chest.rotation.set(-.08-.45*pull,.03*Math.sin(u*Math.PI*2),.02);
    this.head.rotation.set(.1+.36*pull,-.03*Math.sin(u*Math.PI*2),0);
    for(let i=0;i<2;i++){
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      const climb=leg*(s>0?1:.55);
      const space=this.hemClearance?(.127+this.hemClearance)*(1-reach+.91*pull):0;
      arm.rotation.set(-.18+2.35*reach-1.1*pull,0,s*(.12+.3*reach+space));
      elbow.rotation.set(.15+1.25*pull-.1*reach,0,0);
      thigh.rotation.set(.08+1.25*climb+.28*settle,0,s*(.03+.08*climb));
      shin.rotation.set(-.12-1.45*climb-.4*settle,0,0);
      foot.rotation.set(-.06-.28*climb+.2*settle,-s*.05,0);
    }
  }
  sit(dt){
    this.blend=0;
    this.pose(dt,0);
    this.pelvis.position.set(0,.643,0);
    this.pelvis.rotation.z=0;
    this.chest.rotation.x=-.096+.008*Math.sin(this.time*2.4);
    this.head.rotation.x=.095;
    for(const {thigh,shin,foot,s} of this.legs){
      thigh.rotation.set(1.33,0,s*.081);
      shin.rotation.set(-1.24,0,0);
      foot.rotation.set(-.09,-s*.058,0);
    }
    for(const {arm,elbow,s} of this.arms){
      arm.rotation.set(.34,0,s*(this.hemClearance?.19+this.hemClearance:-.105));
      elbow.rotation.x=1.16;
    }
  }
  hover(dt,speed){
    this.pose(dt,0);
    const fast=smoothstep(.35,17,speed),wave=Math.sin(this.time*2.7);
    this.shadow.visible=false;
    this.pivot.position.y=.045*wave;
    this.pelvis.position.y=.95;
    this.chest.rotation.x=-.11-.62*fast;
    this.head.rotation.x=.062+.47*fast;
    for(const {arm,elbow,s} of this.arms){
      arm.rotation.z=s*(.47+fast*.92+wave*.053);
      arm.rotation.x=-.22-fast*.29;
      elbow.rotation.x=.34-.23*fast;
    }
    for(const {thigh,shin,foot,s} of this.legs){
      thigh.rotation.x=.16+.093*s-fast*.52;
      shin.rotation.x=-.36-.19*s-fast*.14;
      foot.rotation.x=-.41;
    }
  }
  swim(dt,speed,depth){
    this.shadow.visible=false;
    const run=clamp(speed/2.95,0,1);
    const pace=.65+.35*run;
    this.time+=dt;this.blend=0;
    if(this.hair)animatePerson(this);
    this.swimTime=(this.swimTime||0)+dt*pace*4.52;
    const t=this.swimTime;
    this.pivot.position.y=0;
    const tilt=.241+.854*run;
    this.pelvis.position.set(0,.866+.127*run+Math.sin(t*2)*.028,0);
    // Roll the hips into the stroke with the torso. Keeping the belt
    // upright while rotating both adjacent bones folds clothing through it.
    this.pelvis.rotation.set(-tilt,0,0);
    this.chest.rotation.set(0,0,.131*Math.sin(t));
    this.head.rotation.set(tilt-.04,.119*Math.cos(t),-.04*Math.sin(t));
    for(let i=0;i<2;i++){
      const a=t+Math.PI*i;
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      thigh.rotation.set(tilt-.22-.87*run+.25*Math.sin(a*3),0,s*.14);
      shin.rotation.set(-.29-.18*Math.cos(a*3),0,0);
      foot.rotation.set(-.44,-s*.058,0);
      const sweep=run>.56?.46+.22*Math.cos(a)+.38*(this.hemClearance||0):1.03+.383*Math.sin(a);
      arm.rotation.set(mix(1.46+.33*Math.sin(a),a+1.91,run>.56?1:0),0,s*sweep);
      elbow.rotation.set(.584+.231*Math.cos(a),0,0);
    }
  }
  advanceFace(dt){
    this.time+=dt;this.blend=0;
    if(this.hair)animatePerson(this);
  }
  roomLighting(material,inside){
    if(!!this.inRoom===inside)return;
    this.inRoom=inside;
    for(const [mesh,street] of this.bodyParts)mesh.material=inside?roomMaterial(street,material):street;
  }
  place(x,y,z,a){
    this.root.position.set(x,y,z);
    // A copied wardrobe or riding quaternion can leave X and Z at π.
    this.root.rotation.set(0,-a,0);
  }
}

