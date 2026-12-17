// Orthographic building finishes and local paving, baked into the same atlas
// as windows and lettering. No network lookups or texture swaps while driving.
export function makeFinishes({g,hg,S,box,fleck,grad,line,masonry,paveCourses,finish,R,N,hRoundBox,wrapDraw,grey}){
  // Hexagonal concrete pavers, five colour diagonal chains on Santa Cruz.
  // Eight columns by eight staggered rows form a repeating rectangular section.
  box(0,0,N,N,'#5c5b58');
  box(0,0,N,N,'#1e1e1e',hg);
  const radius=N/12,ry=N/(8*Math.sqrt(3));
  const palette=['#918e88','#97938b','#a39f97','#878580','#9c9891','#aaa69d','#7d7b77','#939089'];
  function hex(ctx,x,y,shrink){
    ctx.beginPath();
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      ctx.lineTo(x+Math.cos(a)*(radius-shrink),y+Math.sin(a)*(ry-shrink));
    }
    ctx.closePath();
  }
  for(let i=-1;i<=8;i++)for(let j=-1;j<=8;j++){
    const x=i*N/8,y=(j+(i&1)*.5)*N/8;
    const k=(i+j+80)%8;
    const c=palette[k===4&&(i+j)%3===0?6:k===7&&j%3===0?3:k];
    const hj=(R()-.5)*14;
    hex(hg,x,y,.75);hg.fillStyle=grey(108+hj*.5);hg.fill();
    hex(hg,x,y,2.8);
    const hgr=hg.createRadialGradient(x-radius*.1,y-ry*.1,radius*.08,x,y,radius*.95);
    hgr.addColorStop(0,grey(232+hj));hgr.addColorStop(.65,grey(212+hj));hgr.addColorStop(1,grey(174+hj));
    hg.fillStyle=hgr;hg.fill();

    g.save();
    hex(g,x,y,.75);g.fillStyle=c;g.fill();
    g.clip();
    const gr=g.createLinearGradient(x-radius,y-ry,x+radius,y+ry);
    gr.addColorStop(0,'rgba(255,250,242,0.10)');gr.addColorStop(1,'rgba(32,24,18,0.12)');
    g.fillStyle=gr;g.fillRect(x-radius,y-ry,radius*2,ry*2);
    g.restore();
    hex(g,x,y,.75);g.strokeStyle='#3c3a3798';g.lineWidth=1.35;g.stroke();
    hex(g,x,y,2.2);g.strokeStyle='#f2efe830';g.lineWidth=1.15;g.stroke();
  }
  fleck(9500,1.66,.28,.19);fleck(2800,1.6,.48,.16,hg);finish(S.hexPavers,14,null,'hcan');
  // Light limestone / granite precast panels, stacked joints.
  masonry(4,8,2.2,.014,false,false,{bevel:4.0,kind:'stone'});
  fleck(7100,1.4,.51,.20);fleck(2200,1.5,.5,.12,hg);finish(S.limestone,10,null,'hcan');
  // Small glazed tiles on façades of late twentieth century apartments.
  masonry(16,16,1.4,.005,false,false,{bevel:2.2,kind:'ceramic'});
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const v=R();
    if(v>.50)grad(i*32+2,j*32+2,28,24,'#ffffff2c','#ffffff00');
    if(v<.10)box(i*32+1,j*32+1,30,30,'#897a6424');
  }
  finish(S.ceramic,5,null,'hcan');
  // Narrow, overlapping shutter slats and tiny ventilation perforations.
  box(0,0,N,N,'#c8c8c4');
  box(0,0,N,N,'#303030',hg);
  for(let j=0;j<32;j++){
    const y=j*16;
    grad(0,y,N,14.5,'#f3f0ea','#ceccc5');
    line(0,y+1.5,N,y+1.5,1.4,'#fffefa');
    line(0,y+15,N,y+15,2.0,'#706e6e');
    const hs=hg.createLinearGradient(0,y,0,y+14.5);
    hs.addColorStop(0,'#6e6e6e');hs.addColorStop(.32,'#e8e8e8');hs.addColorStop(.82,'#a4a4a4');hs.addColorStop(1,'#565656');
    box(0,y,N,14.5,hs,hg);
    for(let i=0;i<32;i++){
      box(i*16+3,y+12.2,8.0,1.0,'#5a5856');
      box(i*16+3,y+12.2,8.0,1.2,'#1c1c1c',hg);
    }
  }
  finish(S.blind,4,null,'hcan');
  // Light industrial ribbed sheeting. Colour comes from the building.
  box(0,0,N,N,'#e4e3e0');
  box(0,0,N,N,'#585858',hg);
  for(let i=0;i<16;i++){
    const u=i*32;
    grad(u+2,0,5,N,'#d8d9d7','#b0b1b5',false);
    grad(u+7,0,3.5,N,'#fafbf8','#eceee9',false);
    grad(u+10.5,0,5,N,'#d6d7d4','#a8aaae',false);
    box(u+15.5,0,16.5,N,'#e4e5e2');
    line(u+16,0,u+16,N,1,'#ffffff38');
    grad(u+2,0,5,N,'#585858','#e8e8e8',false,hg);
    box(u+7,0,3.5,N,'#ececec',hg);
    grad(u+10.5,0,5,N,'#e8e8e8','#585858',false,hg);
    for(let j=0;j<4;j++){
      box(u+7.5,j*128+41,2.6,2.6,'#7a7c82');
      box(u+7.5,j*128+41,2.8,2.8,'#ffffff',hg);
    }
  }
  line(0,256,N,256,1.2,'rgba(55,55,58,0.16)');
  line(0,256,N,256,1.5,'#484848',hg);
  finish(S.ribbed,5,null,'hcan');
  // Narrow vertical interlocking clay/concrete pavers used on shopping forecourts.
  box(0,0,N,N,'#645f57');fleck(2000,1.2,.25,.14);
  box(0,0,N,N,'#202020',hg);
  paveCourses(14,7,2.3,.04,true,(xx,yy,w,h)=>{
    const luma=204+R()*28,warm=(R()-.3)*12,r=2.6,hb=(R()-.5)*14;
    hRoundBox(xx,yy,w,h,r,grey(224+hb),grey(180+hb),'#6a6a6a');
    g.save();
    g.beginPath();g.roundRect(xx,yy,w,h,r);g.clip();
    grad(xx,yy,w,h,'rgb('+((luma+warm+5)|0)+','+((luma+5)|0)+','+((luma-warm+4)|0)+')','rgb('+((luma+warm-6)|0)+','+((luma-6)|0)+','+((luma-warm-6)|0)+')');
    g.strokeStyle='rgba(58,50,42,0.28)';g.lineWidth=2.0;g.stroke();
    line(xx+1.5,yy+1.4,xx+w-1.5,yy+1.4,1.4,'rgba(255,250,242,0.22)');
    g.restore();
  });
  fleck(10000,1.4,.4,.15);fleck(2600,1.4,.48,.14,hg);finish(S.interlock,13,null,'hcan');
  // Frameless photovoltaic modules with a fine busbar grid.
  box(0,0,N,N,'#b3baca');
  box(0,0,N,N,'#d8d8d8',hg);
  const cw=N/6,ch=N/10;
  for(let i=0;i<6;i++)for(let j=0;j<10;j++){
    const x=i*cw,y=j*ch,s=24+(R()-.5)*10;
    box(x+1.3,y+1.3,cw-2.6,ch-2.6,'#929292',hg);
    grad(x+1.4,y+1.4,cw-2.8,ch-2.8,'rgb('+((74+s*.3)|0)+','+((94+s*.3)|0)+','+((124+s*.3)|0)+')','rgb('+((38+s*.25)|0)+','+((58+s*.25)|0)+','+((88+s*.25)|0)+')');
    for(let k=1;k<5;k++){
      box(x+k*cw/5,y+1.4,.8,ch-2.8,'#9ab3c8');
      box(x+k*cw/5,y+1.4,.9,ch-2.8,'#aaaaaa',hg);
    }
    for(let f=1;f<4;f++)line(x+2,y+f*ch/4,x+cw-2,y+f*ch/4,.55,'rgba(176,198,220,0.28)');
  }
  finish(S.solar,3,null,'hcan');
  // White tile field with stepped pixel mosaics in cobalt, red, yellow and
  // dark green. Caires and both approaches to Santos da Cunha share one
  // repeat, aligned by chainage, so the motifs continue around the portals.
  box(0,0,N,N,'#e9e7df');
  const glaze=['#2f6482','#6a98ae','#b63b33','#537889','#c4a942','#365c47','#272d2c'];
  const tile=(x,y,n,c,vertical=false)=>{
    for(let i=0;i<n;i++)box((x+(vertical?0:i))*8,(y+(vertical?i:0))*8,8,8,glaze[c]);
  };
  const stair=(x,y,n,c,dir=1,step=1,rise=1)=>{
    for(let i=0;i<n;i++)tile(x+i*step,y+((i%4)<2?(i%4)*rise:(3-(i%4))*rise)*dir,Math.max(1,step+1),c);
  };
  for(const [x,y,n,c] of [
    [23,11,3,1],[26,12,2,1],[10,14,2,0],[12,13,1,1],[15,11,5,0],
    [6,17,1,2],[9,17,5,1],[13,18,1,1],[20,15,2,0],[26,16,2,1],
    [16,20,3,0],[19,19,3,3],[34,10,3,4],[32,19,6,0],[4,23,4,0],
    [27,23,5,1],[39,13,4,0],[40,14,1,3],[44,23,3,2],[53,15,3,1],
    [49,16,2,3],[50,19,6,2],[60,13,1,0],[57,22,3,1],[15,26,2,2],
    // Larger blocks and stair-step zigzags near the tunnel mouths.
    [2,8,4,2],[3,9,2,2],[6,10,3,2],[29,8,4,5],[31,9,3,5],[33,10,2,5],
    [42,7,4,4],[44,8,3,4],[47,9,2,4],[14,29,4,3],[16,30,3,3],[19,31,2,3],
    [36,27,5,2],[38,26,3,2],[41,25,2,2],[55,28,4,0],[57,29,3,0],
    [26,39,5,4],[28,40,4,4],[31,41,2,4],[7,35,4,6],[9,36,3,6],[12,37,2,6],
    [46,36,5,1],[48,37,3,1],[51,38,2,1],[59,34,3,3],[61,35,2,3]
  ])box(x*8,y*8,n*8,8,glaze[c]);
  stair(3,13,16,2,1,1,1);       // red stair-step band
  stair(12,31,18,0,-1,1,1);     // cobalt band
  stair(30,14,16,5,1,1,1);      // dark green band
  stair(36,43,22,4,-1,1,1);     // yellow band
  stair(4,46,14,3,1,1,1);       // blue-grey band
  for(const [x,y] of [[4,10],[8,18],[24,29],[34,31],[46,24],[52,27],[14,48],[28,51],[56,46]])
    for(let i=0;i<3;i++)tile(x+i,y+(i===1?-1:0),2,2, i===1);
  box(0,0,N,N,'#383838',hg);
  for(let i=0;i<64;i++){
    box(i*8,0,.65,N,'#868984');box(0,i*8,N,.65,'#787b77');
    for(let j=0;j<64;j++){
      if(R()<.31)box(i*8+1,j*8+1,7,7,R()>.4?'#ffffff1a':'#68695c10');
      const hb=(R()-.5)*14;
      box(i*8+.8,j*8+.8,6.4,6.4,grey(190+hb),hg);
      box(i*8+1.8,j*8+1.8,4.4,4.4,grey(228+hb),hg);
    }
  }
  fleck(5900,1.3,.24,.14);finish(S.underpass,4,null,'hcan');
  // Long, thin facing bricks on the Lama�aes apartment blocks. The finish is
  // neutral so the wall colour supplies the ochre or cream tone; only the
  // mortar joints and slight per-brick variation come from the atlas.
  function thinFacing(id,cols,rows,gap,jitter,mortar,tone){
    box(0,0,N,N,mortar);
    box(0,0,N,N,'#6a6a6a',hg);
    const W=N/cols,H=N/rows;
    for(let j=0;j<rows;j++){
      const off=j%2?W*.5:0;
      for(let i=-1;i<cols;i++){
        const x=i*W+off,y=j*H;
        const lum=tone+(R()-.5)*jitter,warm=(R()-.5)*5;
        const c='rgb('+Math.max(0,Math.min(255,lum+warm)|0)+','+Math.max(0,Math.min(255,lum+warm*.35)|0)+','+Math.max(0,Math.min(255,lum-warm*.8)|0)+')';
        wrapDraw(x+gap*.5,y+gap*.5,W-gap,H-gap,(xx,yy)=>{
          box(xx,yy,W-gap,H-gap,c);
          grad(xx,yy,W-gap,2.4,'rgba(255,252,244,0.34)','rgba(255,252,244,0)');
          grad(xx,yy+H-gap-3.0,W-gap,3.0,'rgba(46,36,26,0)','rgba(46,36,26,0.38)');
          box(xx+W-gap-1.4,yy,1.4,H-gap,'rgba(46,36,26,0.28)');
        });
        hg.fillStyle=grey(164+lum*.16+(R()-.5)*20);
        hg.fillRect((x+gap*.5+N)%N,y+gap*.5,W-gap,H-gap);
      }
    }
    fleck(5200,1.25,.24,.12);
    finish(id,4,null,'hcan');
  }
  thinFacing(S.thinBrick,10,26,1.35,22,'#74695b',224);
  thinFacing(S.creamBrick,8,26,1.25,13,'#aea696',240);
  // Board-formed concrete for Braga's sunken road approaches and tunnel
  // linings. Four pours per repeat with faint horizontal grain, staggered
  // construction joints, tie cones and rain streaks; neutral so each wall
  // colour can pick warm cut concrete or cool tunnel lining.
  box(0,0,N,N,'#b9b6af');
  box(0,0,N,N,'#7e7e7e',hg);
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  for(let j=0;j<4;j++){
    const y=j*128,lum=204+(R()-.5)*10,warm=(R()-.5)*4;
    box(0,y,N,128,`rgb(${(lum+warm)|0},${(lum-2)|0},${(lum-7)|0})`);
    grad(0,y,N,128,'rgba(255,252,242,0.10)','rgba(38,34,29,0.08)');
    grad(0,y+114,N,14,'rgba(40,36,31,0)','rgba(40,36,31,0.20)');
    line(0,y+1.2,N,y+1.2,2.4,'rgba(52,48,43,0.48)');
    line(0,y+3.2,N,y+3.2,1.2,'rgba(255,250,240,0.20)');
    for(let k=1;k<9;k++)line(0,y+k*14,N,y+k*14,1,'rgba(72,68,62,0.055)');
    // Staggered vertical pour joints.
    for(const x of (j%2?[86,342]:[0,170,341])){
      line(x,y, x,y+128,2.0,'rgba(58,54,49,0.36)');
      line(x+2.2,y,x+2.2,y+128,1.1,'rgba(255,251,243,0.16)');
    }
    // Form-tie cones, one row per pour.
    for(const x of (j%2?[42,256,468]:[48,256,464])){
      const ty=y+64;
      dot(x,ty,5.2,'rgba(50,46,41,0.52)');
      dot(x+.7,ty-1.0,3.9,'rgba(218,214,204,0.58)');
      dot(x,ty,1.6,'rgba(38,35,31,0.50)');
      hg.fillStyle=grey(92);hg.beginPath();hg.arc(x,ty,5.2,0,Math.PI*2);hg.fill();
      hg.fillStyle=grey(154);hg.beginPath();hg.arc(x+.7,ty-1,3.6,0,Math.PI*2);hg.fill();
    }
  }
  // Faint damp runs down the face.
  for(let i=0;i<9;i++){
    const x=R()*N,w=4+R()*10,top=R()*110,len=110+R()*250;
    grad(x,top,w,len,'rgba(60,57,52,0.10)','rgba(60,57,52,0)');
  }
  fleck(5600,1.45,.22,.12);fleck(1600,1.6,.32,.10,hg);
  finish(S.boardConcrete,5,null,'hcan');
}

