// Four tileable strips of goods, sampled independently by the shelf bays.
// The labels are graphic marks only. Keep the margins dark for the mipmaps.
export function groceryTexture(g){
  const colors=['#d99232','#9a3827','#589347','#347a99','#e9c04b','#ad4345','#43649b','#8aa557'];
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const oval=(x,y,w,h,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  g.save();
  rect(0,0,512,512,'#302d2a');
  for(let row=0;row<4;row++)for(let i=0;i<8;i++){
    const c=colors[(row*3+Math.floor(i/2))%8],paper='#f7edcf';
    g.save();
    g.translate(i*64,128*row);
    if(row===0){
      // Cartons with folded seams and a contrasting product illustration.
      rect(2,12,60,110,c);
      rect(4,16,56,5,paper);
      rect(5,29,53,18,'#fff1c6');
      oval(31,83,22,18,paper);
      oval(31,81,18,14,'#b5762b');
      for(let j=0;j<7;j++)oval(20+j*4,78+Math.sin(j)*7,3,4,'#f3c567');
    }else if(row===1){
      rect(8,41,48,81,c);
      oval(32,42,24,16,c);
      rect(22,12,20,24,c);
      rect(20,7,24,11,paper);
      rect(8,57,48,40,paper);
      oval(32,77,16,16,c);
      rect(15,35,5,74,'#ffffff50');
    }else if(row===2){
      for(const y of [16,70]){
        rect(3,y,58,51,c);
        rect(3,y,58,4,'#d7d9d5');
        rect(3,y+47,58,4,'#9b9e99');
        oval(32,y+26,19,14,paper);
        oval(32,y+26,12,8,'#993e27');
      }
    }else{
      rect(4,22,56,100,'#e7e8e3');
      rect(4,11,56,15,c);
      rect(4,46,56,68,c);
      oval(32,69,20,17,paper);
      rect(14,101,36,4,paper);
      rect(40,6,14,9,'#ededed');
    }
    const shade=g.createLinearGradient(0,0,64,0);
    shade.addColorStop(0,'#0007');shade.addColorStop(.31,'#fff2');
    shade.addColorStop(.7,'#0000');shade.addColorStop(1,'#0009');
    rect(0,6,64,118,shade);
    g.restore();
  }
  g.restore();
}

// Text-free landscape for demo screens. Both orientations use the same
// artwork, with the sun and horizon kept near the centre for portrait crops.
export function displayTexture(g){
  g.save();
  const sky=g.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#1c549f');sky.addColorStop(.42,'#fb8583');
  sky.addColorStop(.59,'#ffb964');sky.addColorStop(1,'#153f56');
  g.fillStyle=sky;g.fillRect(0,0,512,512);
  g.fillStyle='#ffefaf';g.beginPath();g.arc(305,211,61,0,Math.PI*2);g.fill();
  for(const [color,y,phase] of [['#915891',251,1],['#45477e',284,2],['#163b54',336,4]]){
    g.fillStyle=color;g.beginPath();g.moveTo(0,512);
    for(let i=0;i<=64;i++)g.lineTo(8*i,y+49*Math.sin(i*.132+phase)+16*Math.cos(i*.42)+8*Math.sin(i*1.1));
    g.lineTo(512,512);g.fill();
  }
  g.fillStyle='#20758a';g.fillRect(0,369,512,143);
  for(let i=0;i<36;i++){
    g.fillStyle=i%2?'#ffcd90':'#6cd1c5';
    g.fillRect(i%2?272+29*Math.sin(i*3):i*79%480,371+i*3.8,24+i%7*8,3);
  }
  g.restore();
}
