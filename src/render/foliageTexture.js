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
    const lg=g.createLinearGradient(x,y,px,py);
    lg.addColorStop(0,paint(v*.78));lg.addColorStop(.55,paint(v));lg.addColorStop(1,paint(v*1.10));
    g.fillStyle=lg;
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(ax,ay,px,py);
    g.quadraticCurveTo(bx,by,x,y);g.fill();
    g.fillStyle=paint(v+(c>0?22:-20));
    g.globalAlpha=.55;
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(ax,ay,px,py);g.fill();
    g.globalAlpha=1;
    g.strokeStyle=paint(v+28);g.lineWidth=Math.max(.7,width*.09);
    g.beginPath();g.moveTo(x+dx*.06,y+dy*.06);g.lineTo(x+dx*.86,y+dy*.86);g.stroke();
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
  // Seamless furrowed longitudinal bark and peeling plane-tree plates.
  g.fillStyle='#969696';g.fillRect(0,0,N,N);
  for(let i=0;i<36;i++){
    const bx=r()*N,phase=r()*TAU,amp=4+r()*8,freq=1+((r()*3)|0),w=4+r()*10;
    for(const ox of bx<20?[0,N]:bx>N-20?[0,-N]:[0]){
      const ridge=(dx,col,lw)=>{
        g.strokeStyle=col;g.lineWidth=lw;g.beginPath();
        for(let s=0;s<=32;s++){
          const y=s/32*N,px=bx+ox+dx+Math.sin(y/N*TAU*freq+phase)*amp;
          if(s===0)g.moveTo(px,y);else g.lineTo(px,y);
        }
        g.stroke();
      };
      ridge(0,'rgba(44,44,44,0.48)',w*.95);
      ridge(-w*.42,'rgba(228,228,228,0.34)',w*.55);
      ridge(w*.38,'rgba(205,205,205,0.28)',w*.45);
    }
  }
  for(let i=0;i<380;i++){
    const x=r()*N,y=r()*N,w=4+r()*14,h=10+r()*44,tone=108+136*r();
    const draw=(u,v)=>{
      const bg=g.createLinearGradient(u-w,v,u+w,v);
      bg.addColorStop(0,paint(tone*.78));bg.addColorStop(.45,paint(tone*1.08));bg.addColorStop(1,paint(tone*.82));
      g.fillStyle=bg;
      g.beginPath();g.roundRect(u-w*.7,v-h*.8,w*1.4,h*1.6,Math.min(w,h)*.35);g.fill();
    };
    draw(x,y);
    if(y<h)draw(x,y+N);else if(y+h>N)draw(x,y-N);
    if(x<w)draw(x+N,y);else if(x+w>N)draw(x-N,y);
  }
  for(let i=0;i<720;i++){
    const x=r()*N,y=r()*N;
    g.strokeStyle=i%3?'rgba(38,38,38,0.35)':'rgba(244,244,244,0.32)';
    g.lineWidth=.7+r()*1.9;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*3-1.5,y+6+r()*38);g.stroke();
  }
  for(let i=0;i<220;i++){
    const x=r()*N,y=r()*N,len=4+r()*11;
    g.strokeStyle='rgba(48,48,48,0.34)';g.lineWidth=1.1;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+(r()-.5)*1.5);g.stroke();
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
