import {TAU,rng} from '../core/math.js';

// Two procedural masks. The first is seamless and wraps around a crown.
// The second is an open spray of leaves for the ends of small branches.
// The unused blue channel of the first also stores the repeating bark.
export function makeFoliage(g,S,finish){
  const r=rng(795033),N=g.canvas.width;
  const grey=Array.from({length:256},(_,i)=>'rgb('+i+','+i+','+i+')');
  const paint=v=>grey[Math.max(0,Math.min(255,Math.round(v)))];
  function leaf(x,y,angle,length,width,v){
    const c=Math.cos(angle),s=Math.sin(angle);
    const dx=c*length,dy=s*length,u=-s*width,vv=c*width;
    const px=x+dx,py=y+dy;
    const ax=x+dx*.365+u,ay=y+dy*.365+vv;
    const bx=x+dx*.546-u*.887,by=y+dy*.546-vv*.887;
    g.fillStyle=paint(v);
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(ax,ay,px,py);
    g.quadraticCurveTo(bx,by,x,y);g.fill();
    g.fillStyle=paint(v+(c>0?24:-23));
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(ax,ay,px,py);g.fill();
  }
  function twig(x,y,u,v,d){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=d;g.strokeStyle='#87816a';g.stroke();
  }
  function black(){
    g.fillStyle='#000';g.fillRect(0,0,N,N);
  }
  black();
  // Draw scattered rosettes with matched positions across each seam.
  for(let i=0;i<379;i++){
    const x=r()*N,y=r()*N,a=TAU*r(),value=126+87*r();
    const length=14.7+14.76*r(),n=6+Math.floor(r()*5);
    for(let k=0;k<n;k++){
      const angle=a+k*2.39996+r()*.54,dx=3+14*r();
      const f=length*(.681+.587*r()),w=f*(.298+.244*r());
      const u=x+Math.cos(angle)*dx,v=y+Math.sin(angle)*dx;
      const shade=value+42*r()-9+Math.cos(angle)*19;
      const draw=(X,Y)=>leaf(X,Y,angle,f,w,shade);
      draw(u,v);
      const ox=u<48?N:u>N-48?-N:0,oy=v<48?N:v>N-48?-N:0;
      if(ox)draw(u+ox,v);
      if(oy)draw(u,v+oy);
      if(ox&&oy)draw(u+ox,v+oy);
    }
  }
  const cover=g.getImageData(0,0,N,N);
  // Overlapping tapered flecks of plane-tree bark and vertical grooves.
  g.fillStyle='#cdcdcd';g.fillRect(0,0,N,N);
  for(let i=0;i<435;i++){
    const x=r()*N,y=r()*N,w=3+r()*15,h=9+r()*48;
    const tone=116+137*r();
    const draw=(u,v)=>{
      g.fillStyle=paint(tone);
      g.beginPath();
      g.moveTo(u-w*.532,v-h);
      g.lineTo(u+w,v-h*.534);g.lineTo(u+w*.633,v+.26*h);
      g.lineTo(u+w*.822,v+h);g.lineTo(u-w*.41,v+.831*h);
      g.lineTo(u-w,v-.128*h);g.fill();
    };
    draw(x,y);
    if(y<h)draw(x,y+N);else if(y+h>N)draw(x,y-N);
    if(x<w)draw(x+N,y);else if(x+w>N)draw(x-N,y);
  }
  for(let i=0;i<770;i++){
    const x=r()*N,y=r()*N;
    g.strokeStyle=i%3?'#5e544551':'#fffcf653';g.lineWidth=.6+r()*2.2;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*3-1.5,y+5+r()*43);g.stroke();
  }
  const bark=g.getImageData(0,0,N,N).data;
  for(let i=0;i<bark.length;i+=4)cover.data[i+2]=bark[i];
  g.putImageData(cover,0,0);
  finish(S.leaves);
  black();
  const sx=N/2,sy=N*.951;
  for(let i=0;i<7;i++){
    const a=-Math.PI*.5+(i-3)*.255;
    const len=(.612+.234*Math.cos((i-3)*.58)+.028*r())*N;
    const x=sx+Math.cos(a)*len*.887,y=sy+Math.sin(a)*len;
    const mx=sx+(x-sx)*.392+(r()-.5)*43,my=sy+(y-sy)*.436;
    twig(sx,sy,mx,my,6.1);twig(mx,my,x,y,3.8);
    for(let j=0;j<9;j++){
      const f=.203+j*.093;
      const u=sx+(x-sx)*f,v=sy+(y-sy)*f;
      const dir=a+(j%2?1:-1)*(.561+.56*r());
      const spread=(32+74*r())*(1.1-.48*f);
      const tipX=u+Math.cos(dir)*spread,tipY=v+Math.sin(dir)*spread;
      twig(u,v,tipX,tipY,2.77);
      for(let k=0;k<8;k++){
        const s=(k+1)/8;
        const X=u+(tipX-u)*s,Y=v+(tipY-v)*s;
        const angle=dir+(k%2?1:-1)*(.488+r()*.754);
        const length=28+r()*21;
        if(X<34||X>N-32||Y<38||Y>N-39)continue;
        leaf(X,Y,angle,length,length*(.288+r()*.227),141+44*f+r()*63);
      }
    }
  }
  finish(S.sprig);
}
