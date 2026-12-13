// Orthographic building finishes and local paving, baked into the same atlas
// as windows and lettering. No network lookups or texture swaps while driving.
export function makeFinishes({g,S,box,fleck,grad,line,masonry,paveCourses,finish,R,N}){
  // Hexagonal concrete pavers, five colour diagonal chains on Santa Cruz.
  // Eight columns by eight staggered rows form a repeating rectangular section.
  box(0,0,N,N,'#685c55');
  const radius=N/12,ry=N/(8*Math.sqrt(3));
  const palette=['#aa574c','#b15e4e','#cca25f','#88827c','#a59c93','#b2aaa0','#716e6c','#c68e4c'];
  function hex(x,y,shrink){
    g.beginPath();
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      g.lineTo(x+Math.cos(a)*(radius-shrink),y+Math.sin(a)*(ry-shrink));
    }
    g.closePath();
  }
  for(let i=-1;i<=8;i++)for(let j=-1;j<=8;j++){
    const x=i*N/8,y=(j+(i&1)*.5)*N/8;
    const k=(i+j+80)%8;
    const c=palette[k===4&&(i+j)%3===0?6:k===7&&j%3===0?3:k];
    hex(x,y,.75);g.fillStyle=c;g.fill();
    g.strokeStyle='#4b392f94';g.lineWidth=1.18;g.stroke();
    hex(x,y,2.1);g.strokeStyle='#ffecc928';g.lineWidth=1.1;g.stroke();
  }
  fleck(9500,1.66,.25,.19);finish(S.hexPavers,22);
  // Light limestone / granite precast panels, stacked joints.
  masonry(4,8,2,.014,false,false);
  fleck(7100,1.4,.51,.22);finish(S.limestone,12);
  // Small glazed tiles on façades of late twentieth century apartments.
  masonry(16,16,1.27,.005,false,false);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const v=R();
    if(v>.53)grad(i*32+2,j*32+2,29,25,'#ffffff27','#ffffff00');
    if(v<.08)box(i*32+1,j*32+1,30,30,'#897a6423');
  }
  finish(S.ceramic,5);
  // Narrow, overlapping shutter slats and tiny ventilation perforations.
  box(0,0,N,N,'#d0d0cc');
  for(let j=0;j<32;j++){
    const y=j*16;
    grad(0,y,N,15,'#efece6','#d6d4cd');
    line(0,y+1,N,y+1,1.21,'#fffefa');
    line(0,y+15,N,y+15,2,'#777575');
    for(let i=0;i<32;i++)box(i*16+3,y+12.28,7.9,.86,'#605e5c');
  }
  finish(S.blind,4);
  // Light industrial ribbed sheeting. Colour comes from the building.
  box(0,0,N,N,'#e6e5e2');
  for(let i=0;i<16;i++){
    const u=i*32;
    grad(u,0,6,N,'#abaab0','#d3d5d5',false);
    box(u+6,0,3,N,'#fafbf8');
    box(u+10,0,4,N,'#c3c4c0');
    for(let j=0;j<4;j++)box(u+7,j*128+41,2.32,2.32,'#7f8186');
  }
  finish(S.ribbed,6);
  // Narrow vertical interlocking clay/concrete pavers used on shopping forecourts.
  box(0,0,N,N,'#68635b');fleck(2000,1.2,.25,.14);
  paveCourses(14,7,2.1,.04,true,(xx,yy,w,h)=>{
    const luma=204+R()*28,warm=(R()-.3)*12,r=2.2;
    g.beginPath();g.roundRect(xx,yy,w,h,r);
    g.fillStyle='rgb('+((luma+warm)|0)+','+(luma|0)+','+((luma-warm)|0)+')';
    g.fill();
    g.strokeStyle='rgba(58,50,42,0.28)';g.lineWidth=2.0;g.stroke();
    g.beginPath();g.roundRect(xx+1.8,yy+1.8,w-3.6,h-3.6,1.4);
    g.strokeStyle='rgba(255,250,242,0.14)';g.lineWidth=1.2;g.stroke();
  });
  fleck(10000,1.4,.4,.15);finish(S.interlock,16);
  // Frameless photovoltaic modules with a fine busbar grid.
  box(0,0,N,N,'#b3baca');
  for(let i=0;i<6;i++)for(let j=0;j<10;j++){
    const x=i*N/6,y=j*N/10;
    grad(x+1.25,y+1.25,N/6-2.5,N/10-2.5,'#4e6080','#293c59');
    for(let k=1;k<5;k++)box(x+k*N/30,y+1.4,.74,N/10-2.8,'#94aec4');
  }
  finish(S.solar,3);
  // White tile field with short, broken bands of coloured tiles. The two
  // approaches to Santos da Cunha share one repeat, aligned by chainage.
  box(0,0,N,N,'#e7e7e2');
  const glaze=['#316783','#6998b1','#b93e37','#537889','#bda846'];
  for(const [x,y,n,c] of [
    [23,11,3,1],[26,12,2,1],[10,14,2,0],[12,13,1,1],[15,11,5,0],
    [6,17,1,2],[9,17,5,1],[13,18,1,1],[20,15,2,0],[26,16,2,1],
    [16,20,3,0],[19,19,3,3],[34,10,3,4],[32,19,6,0],[4,23,4,0],
    [27,23,5,1],[39,13,4,0],[40,14,1,3],[44,23,3,2],[53,15,3,1],
    [49,16,2,3],[50,19,6,2],[60,13,1,0],[57,22,3,1],[15,26,2,2]
  ])box(x*8,y*8,n*8,8,glaze[c]);
  for(let i=0;i<64;i++){
    box(i*8,0,.59,N,'#8e918c');box(0,i*8,N,.63,'#7c807c');
    for(let j=0;j<64;j++)if(R()<.31)box(i*8+1,j*8+1,7,7,R()>.4?'#ffffff16':'#68695c0d');
  }
  fleck(5900,1.3,.24,.14);finish(S.underpass,4);
}

