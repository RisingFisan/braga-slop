import * as T from 'three';
import {TAU,rng,choose} from './math.js';
import {makeFinishes} from './finishes.js';
import {makeFoliage} from './foliageTexture.js';

export const S=Object.freeze({
  mirrorGlass:100,leaves:letterLayers+8,sprig:letterLayers+9,
  hexPavers:letterLayers,limestone:letterLayers+1,ceramic:letterLayers+2,
  blind:letterLayers+3,ribbed:letterLayers+4,interlock:letterLayers+5,solar:letterLayers+6,underpass:letterLayers+7,
  plain:0, stucco:1, granite:2, roof:3, blue:4, rust:5, window:6, door:7, glass:8, lamp:9,
  asphalt:10, graniteFloor:11, slabs:12, grass:13, earth:14, ashlar:15, shop:16,
  sign:17, clock:18, water:19, crivos:20, darkWindow:21, flag:22, brick:23, calçada:24,
  number:25, plate:26, screen:27, canopy:28, sidewalk:29, marble:30, stone:31, labels:32, labels2:33, labels3:34,
  cafe:35, bakery:36, gallery:37, shopDoor:38, chalk:39, sash:40,
  labels4:41,labels5:42,labels6:43,tunnel:44,bore:45,words:46,words2:47,words3:48,words4:49,words5:50,words6:51,words7:52,words8:53,
});
export const shopNames=[
  'PADARIA','CAFÉ  DO  ARCO','LIVRARIA','MERCEARIA','PASTELARIA','TABERNA','FARMÁCIA','VINHOS',
  'RESTAURANTE','SÉ • BRAGA','MUSEU DA IMAGEM','O MINHOTO','THEATRO CIRCO','A BRASILEIRA','CAFÉ VIANNA','MERCADO',
];
export const labels=[
  'BRAGA','ESTAÇÃO DE BRAGA','ESTÁDIO MUNICIPAL','THEATRO CIRCO','BRAGA PARQUE','UNIVERSIDADE DO MINHO','HOSPITAL DE BRAGA','MERCADO MUNICIPAL',
  'FORUM BRAGA','gnration','PRAÇA','BOM JESUS DO MONTE','ELEVADOR','SAMEIRO','CIRCUITO VASCO SAMEIRO','MERCADO DO CARANDÁ',
  'TERMAS ROMANAS','FONTE DO ÍDOLO','DOMUS','BALNEÁRIO PRÉ-ROMANO','MUSEU D. DIOGO DE SOUSA','MUSEU NOGUEIRA DA SILVA','MUSEU PIO XII','MUSEU DA IMAGEM',
  'MUSEU DO TRAJE','MUSEU DE CORDOFONES','S. MARTINHO DE DUME','ABADES DE PRISCOS','MUSEU DOS BISCAINHOS','MOSTEIRO DE TIBÃES','SETE FONTES','MAMOA DE LAMAS',
  'CAMPO DAS HORTAS','PARQUE DA PONTE','MONTE DO PICOTO','GUALTAR','ESTÁDIO 1.º DE MAIO','SÃO FRUTUOSO','PRADO','AERÓDROMO DE BRAGA',
  'BRAGA  ·  PORTUGAL','ESPAÇO VITA','SEMINÁRIO CONCILIAR','PALÁCIO DO RAIO','CONVERTIDAS','CASTELO DA DONA CHICA','PARQUE DO BOM JESUS','BRACARA AUGUSTA',
  'V I A   D A   L I B E R D A D E','AVENIDA DA LIBERDADE','CIRCULAR NORTE','NOVA ARCADA','IKEA','CONTINENTE','CINEMAS','BRAGAPARQUE',
  'URGÊNCIA','CONSULTAS EXTERNAS','HOSPITAL DE BRAGA','INEM','PEDIATRIA','ENTRADA PRINCIPAL','BIBLIOTECA GERAL','CAMPUS DE GUALTAR',
  'ESCOLA SECUNDÁRIA','SÁ DE MIRANDA','CARLOS AMARANTE','ALBERTO SAMPAIO','DONA MARIA II','MAXIMINOS','COLÉGIO D. DIOGO DE SOUSA','COLÉGIO JOÃO PAULO II',
  'PARQUE DA PONTE','ALTICE FORUM BRAGA','ECOVIA DO RIO ESTE','PONTE PEDRINHA','NASCENTE','POENTE','LABORATÓRIOS','ESCOLA DE MEDICINA',
  'ESTACIONAMENTO','PARQUE NORTE','PARQUE SUL','RESTAURANTES','ENTRADA','SAÍDA','ACESSO','GALERIA',
  'AUDITÓRIO','COMPLEXO PEDAGÓGICO','ESCOLA DE ENGENHARIA','SERVIÇOS ACADÉMICOS','DESPORTO','CAFETARIA','COMPLEXO DESPORTIVO','UNIVERSIDADE DO MINHO',
  'BRAGA','PARQUE','Hospital','de Braga','Universidade do Minho','Campus de Gualtar','University of Minho','ULS',
  'NOVA','ARCADA','GRANDE AUDITÓRIO','PORTARIA','BIBLIOTECA','LICEU NACIONAL','SÃO JOÃO','CONSERVATÓRIO CALOUSTE GULBENKIAN'
];
export const labelLayer=atlas=>atlas<3?S.labels+atlas:S.labels4+atlas-3;
import {letterLayers,makeAlphabets} from './lettering.js';
const N=512;
function generate() {
  const count=S.sprig+1;
  const data=new Uint8Array(N*N*count*4),can=document.createElement('canvas');
  can.width=N;can.height=N;
  const g=can.getContext('2d',{willReadFrequently:true});
  const R=rng(39182);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function line(a,b,c,d,w,col){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
  function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  function grad(x,y,w,h,a,b,vertical=true) {
    const s=g.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
    s.addColorStop(0,a);s.addColorStop(1,b);box(x,y,w,h,s);
  }
  function text(s,x,y,size,c,font='Georgia',max=N-28,weight='bold'){
    g.font=weight+' '+size+'px '+font;
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;
    g.fillText(s,x,y,max);
  }
  const grey=n=>'rgb('+n+','+n+','+n+')';
  function finish(id,grain=0) {
    let a=g.getImageData(0,0,N,N).data;
    if(grain){
      for(let i=0;i<a.length;i+=4){
        const d=(R()+R()-1)*grain;
        a[i]+=d;a[i+1]+=d;a[i+2]+=d;
      }
    }
    const offset=id*N*N*4;
    for(let i=0;i<N;i++)data.set(a.subarray(i*N*4,(i+1)*N*4),offset+(N-1-i)*N*4);
    box(0,0,N,N,'#ffffff');
  }
  function fleck(count,radius,light,alpha) {
    for(let i=0;i<count;i++){
      const c=R()<light?'rgba(255,255,255,'+R()*alpha+')':'rgba(46,27,19,'+R()*alpha+')';
      circle(R()*N,R()*N,(.02+R())*radius,c);
    }
  }
  function masonry(nx,ny,gap,random,stone,stagger=true){
    box(0,0,N,N,stone?'#77766f':'#9a968c');
    const W=N/nx,H=N/ny;
    for(let j=0;j<ny;j++){
      let offset=j%2&&stagger?-W*.5:0;
      let first=offset;
      for(let i=0;i<nx;i++){
        const right=(i===nx-1?N+first:(i+1+(R()-.5)*random)*W+first);
        const x=offset+gap*.5,y=j*H+gap*.5,w=right-offset-gap,h=H-gap;
        const shade=stone?181+R()*62:213+R()*39;
        const warm=R()*13;
        const c='rgb('+(shade+warm)+','+shade+','+(shade-warm)+')';
        for(let t=0;t<=(offset<0?1:0);t++){
          let xx=x+t*N;
          g.beginPath();g.roundRect(xx,y,w,h,Math.min(w,h)*.026+R()*1.8);g.fillStyle=c;g.fill();
          line(xx+1,y+1,xx+w-1,y+1,1.8,'#ffffffa6');line(xx+1,y+1,xx+1,y+h-1,1.5,'#ffffff6a');
          line(xx,y+h-1,xx+w,y+h-1,1.8,'#43372944');
          line(xx+w-1,y+1,xx+w-1,y+h-1,1.4,'#221b151f');
        }
        offset=right;
      }
    }
  }
  function glazedWindow(main,frame,night) {
    box(0,0,N,N,'#252328');
    grad(16,12,480,490,'#1e2c36',main);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      let x=25+i*236,y=24+j*234;
      grad(x,y,222,221,night?'#26303b':'#36566a',night?'#474044':'#788e95');
      g.beginPath();g.moveTo(x,y+128);g.lineTo(x+95,y+77);g.lineTo(x+116,y+77);
      g.lineTo(x+225,y+126);g.lineTo(x+225,y+222);g.lineTo(x,y+222);g.fillStyle=night?'#241d20aa':'#2d3740a3';g.fill();
      grad(x,y,222,40,'#08081092','#0c0c1000');
      box(x,y,5,222,'#00000051');
      line(x+24,y+219,x+199,y+28,28,'#ffffff0c');
    }
    box(244,10,24,490,frame);box(18,246,476,14,frame);
    box(8,4,18,506,frame);box(486,4,18,506,frame);
    box(8,4,490,14,frame);box(8,494,490,14,frame);
    grad(0,0,N,78,'#0c09069f','#09070c00');
    grad(0,0,44,N,'#0e07144f','#0e071400',false);
  }
  box(0,0,N,N,'white');finish(0);
  box(0,0,N,N,'#f8f6f1');fleck(1300,13,.4,.037);fleck(12000,1.5,.4,.12);finish(S.stucco,8);
  masonry(3,5,2,.52,false);fleck(3200,5,.45,.09);fleck(14000,1.8,.33,.31);finish(S.granite,26);
  for(let j=0;j<8;j++)for(let i=0;i<14;i++){
    const x=i*N/14,w=N/14,y=j*64;
    let c=R()*42+172;
    box(x,y,w+1,65,grey(c));
    grad(x,y,w*.55,64,'#21130ca6','#ffffff26',false);
    grad(x+w*.55,y,w*.45,64,'#ffffff3d','#13050056',false);
    line(x,y,x+w,y,2,'#531b0b91');
    grad(x,y+2,w,10,'#3513066a','#35130600');
    line(x+3,y+62,x+w-3,y+62,1.7,'#ffffff88');
  }
  finish(S.roof,16);
  for(let [surf,base,a,b,c] of [[S.blue,'#e2efe9','#20568f','#4186b4','#91bfd5'],[S.rust,'#f1dfb1','#87331f','#bf5d37','#da9867']]){
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.save();g.translate(i*64+32,j*64+32);
      box(-32,-32,64,64,base);
      g.strokeStyle=a;g.lineWidth=1.6;g.strokeRect(-29,-29,58,58);
      for(let l=0;l<4;l++){
        g.rotate(Math.PI/2);
        g.beginPath();g.moveTo(0,-5);g.bezierCurveTo(22,-19,0,-18,0,-30);
        g.bezierCurveTo(0,-18,-22,-19,0,-5);g.fillStyle=b;g.fill();
        circle(19,19,7,c);circle(18,18,4,a);
        line(6,7,27,27,2,a);circle(0,-16,3,base);
      }
      circle(0,0,7,a);circle(0,0,3,c);
      line(-32,-32,32,-32,3,'#151c3080');line(-32,-32,-32,32,3,'#42382a60');
      g.restore();
    }
    finish(surf,21);
  }
  glazedWindow('#586c76','#ede5cd',false);finish(S.window,6);
  box(0,0,N,N,'#50342c');
  for(let i=0;i<88;i++)box(i*6,0,3,N,'rgba(217,133,66,'+R()*.16+')');
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const x=20+i*256,y=22+j*241;
    box(x,y,210,212,'#2c1e19');box(x+8,y+7,200,198,'#896041');box(x+14,y+11,188,183,'#613c2c');
    grad(x+20,y+19,174,174,'#4d3023','#73513a');
  }
  line(256,0,256,N,6,'#261813');circle(224,280,12,'#dcac5c');circle(220,276,4,'#f4db88');
  grad(0,0,N,60,'#120c08a4','#100c0a00');finish(S.door,10);
  finish(S.glass);finish(S.lamp);
  box(0,0,N,N,'#e6e5e3');fleck(4800,3,.4,.24);fleck(480,13,.33,.055);finish(S.asphalt,39);
  masonry(14,14,2,.35,true);fleck(14000,1.2,.23,.22);finish(S.graniteFloor,26);
  masonry(5,9,2.4,.13,false);fleck(7500,1.6,.37,.22);finish(S.slabs,13);
  box(0,0,N,N,'#b7b9a2');fleck(1600,12,.54,.145);
  for(let i=0;i<54000;i++){
    let x=R()*N,y=R()*N,v=R();
    line(x,y,x+R()*6-3,y-R()*7,1+R()*1.8,v<.46?'#45462e48':v<.87?'#fffbc567':'#1c32254a');
  }
  finish(S.grass,29);
  box(0,0,N,N,'#dcd3c4');fleck(4600,3,.51,.28);finish(S.earth,19);
  masonry(4,7,2.4,.62,true);fleck(6000,3,.31,.16);fleck(16000,1.1,.23,.29);finish(S.ashlar,25);
  grad(0,0,N,N,'#25323e','#64574c');
  for(let i=0;i<4;i++){
    let y=110+i*86;
    line(22,y,490,y,9,'#29222a');
    for(let j=0;j<14;j++){
      let x=29+j*33;
      box(x,y-18-R()*36,18+R()*11,22+R()*18,choose(R,['#c5975e','#523c34','#aa5e45','#836849','#33505a','#b89465']));
    }
  }
  for(let x of [140,372])circle(x,42,10,'#f1d89b');
  grad(0,0,N,N,'#366175a1','#18223365');
  line(50,472,314,0,80,'#f0fcff0d');
  for(let x of [12,260,500])box(x-8,0,16,N,'#21242b');
  box(0,0,N,68,'#23252b');box(0,433,N,80,'#313130');finish(S.shop,7);
  for(let i=0;i<16;i++){
    const y=i*32;
    box(0,y,N,32,'#ffffff');
    g.save();g.translate(256,y+16);g.scale(1,.60);
    text(shopNames[i],0,1,39,'#231e1a','Georgia',480);
    g.restore();
  }
  finish(S.sign);
  for(let atlas=0;atlas<6;atlas++){
    for(let i=0;i<16;i++){
      const y=i*32;
      box(0,y,N,32,'#13232a');
      g.save();g.translate(256,y+16);g.scale(1,.646);
      text(labels[i+16*atlas],0,1,39,'#fff2dc','"Manrope",Arial',466,'800');
      g.restore();
    }
    finish(labelLayer(atlas));
  }
  // Face lettering is separate from the background of the directory signs.
  // Normalise the width of each word so it can be mounted on curved façades.
  for(let atlas=0;atlas<8;atlas++){
    box(0,0,N,N,'#000');
    for(let i=0;i<8;i++){
      const n=48+atlas*8+i;
      g.save();g.font=n===96||n===97?'900 62px "Arial Black",Arial':'800 61px Manrope,Arial';g.fillStyle='white';
      g.textBaseline='middle';g.textAlign='center';
      const text=labels[n];
      g.translate(256,i*64+32);g.scale(488/g.measureText(text).width,.94);
      if(n===96||n===97){g.lineWidth=2;g.strokeStyle='white';g.strokeText(text,0,1.51)}
      g.fillText(text,0,1.51);
      g.restore();
    }
    finish(S.words+atlas);
  }
  circle(256,256,254,'#362e26');circle(256,256,237,'#dfd5ba');circle(256,256,221,'#f4eedc');
  for(let j=0;j<12;j++){
    let a=j*TAU/12;
    text(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j],256+Math.sin(a)*179,256-Math.cos(a)*179,43,'#382926');
  }
  line(256,256,168,173,16,'#34261b');line(256,256,344,119,10,'#34261b');circle(256,256,20,'#382924');finish(S.clock);
  box(0,0,N,N,'#bad0d4');
  for(let i=0;i<3300;i++){
    let x=R()*N,y=R()*N;
    line(x,y,x+R()*44-22,y+R()*8-4,R()*2+.7,R()>.4?'#5c86904d':'#ffffffae');
  }
  finish(S.water,12);
  box(0,0,N,N,'#37302a');
  for(let i=-16;i<32;i++){
    line(i*32,0,i*32+512,512,9,'#987150');line(i*32,0,i*32-512,512,9,'#af8257');
  }
  finish(S.crivos,6);
  glazedWindow('#42454b','#3c3330',true);finish(S.darkWindow,5);
  box(0,0,N,N,'#d5222d');box(0,0,N*.4,N,'#087550');
  circle(205,256,117,'#f1c440');circle(205,256,103,'#b53a2a');circle(205,256,75,'#fff5d5');
  for(let [x,y] of [[0,0],[-45,0],[45,0],[0,-44],[0,44]])circle(205+x,256+y,15,'#17436f');
  finish(S.flag);
  masonry(8,21,3,.18,true);finish(S.brick,16);
  masonry(21,21,1.9,.26,false,false);
  for(let i=0;i<=21;i++)for(let j=0;j<=21;j++){
    if(Math.abs(Math.abs(i-10)+Math.abs(j-10)-9)<1||(Math.abs(i-10)+Math.abs(j-10)<3)){
      box(i*N/21,j*N/21,N/21-1,N/21-1,'#282d38cc');
    }
  }
  finish(S.calçada,25);
  box(0,0,N,N,'#f7f3e5');box(0,0,54,N,'#235691');text('P',26,410,85,'white','Arial',35);
  g.save();g.translate(286,250);g.scale(1,2.2);text('83 • LX • 21',0,0,155,'#19212d','Arial',410);g.restore();finish(S.number);
  box(0,0,N,N,'#eee8d7');g.strokeStyle='#255087';g.lineWidth=14;g.strokeRect(16,16,480,480);
  text('RUA',256,100,77,'#214272');text('D. DIOGO',256,248,112,'#214272','Georgia',442);text('DE SOUSA',256,384,100,'#214272','Georgia',442);finish(S.plate);
  grad(0,0,N,N,'#092937','#124f58');text('BRAGA',256,218,122,'#f4ecda','Arial');text('M U N I C I P A L',256,341,42,'#e4ad43','Arial');finish(S.screen);
  for(let i=0;i<8;i++)box(i*64,0,64,N,i%2?'#f8edda':'#c35136');
  finish(S.canopy,9);
  masonry(12,12,2,.05,false,false);fleck(10760,1.6,.25,.13);finish(S.sidewalk,18);
  box(0,0,N,N,'#f5f3ed');fleck(4300,9,.4,.075);finish(S.marble,18);
  masonry(2,4,1.4,.38,false);fleck(6800,4,.4,.12);fleck(14800,1.3,.28,.28);finish(S.stone,30);
  // Four distinct shopfronts. The reflections are layered over the displays
  // so the pane still reads as glass at grazing angles.
  const pendant=(x,y)=>{
    line(x,0,x,y,4,'#27211e');
    const light=g.createRadialGradient(x,y,3,x,y,67);
    light.addColorStop(0,'#ffb35a9a');light.addColorStop(1,'#ffb35a00');
    circle(x,y,67,light);circle(x,y,14,'#fff0ab');
    g.beginPath();g.ellipse(x,y-2,33,23,0,Math.PI,0);g.fillStyle='#653e24';g.fill();
    line(x-33,y-2,x+33,y-2,4,'#e1b467');
  };
  const display=(id,mid=true)=>{
    grad(0,0,N,N,'#28566d68','#1223366e');
    for(let i=0;i<5;i++){
      const x=-55+i*136,y=[212,182,154,184,197][i];
      box(x,y,137,226,'#8796a423');box(x,y-6,139,8,'#b9ad9645');
      for(let j=0;j<2;j++)box(x+18+j*62,y+25,41,79,'#19304341');
    }
    for(let x of [-281,-212,124,206])line(x,494,x+407,0,x===-281?87:30,'#f0fcff0e');
    grad(0,0,N,78,'#080810ba','#0c0c1000');
    for(let x of (mid?[9,256,503]:[9,503])){
      box(x-8,0,16,N,'#242a2c');box(x-9,0,3,N,'#655549');
    }
    box(0,0,N,24,'#25272a');box(0,480,N,32,'#25282a');
    box(0,469,N,10,'#4c443c');
    finish(id,6);
  };
  const oval=(x,y,w,h,c,angle=0)=>{
    g.beginPath();g.ellipse(x,y,w,h,angle,0,TAU);g.fillStyle=c;g.fill();
  };
  grad(0,0,N,N,'#261e20','#b98451');
  box(0,211,N,268,'#422a1e');
  for(let x=10;x<511;x+=12)line(x,224,x,450,3,'#765840');
  box(0,215,N,12,'#ba8144');
  for(const x of [130,376]){
    box(x-56,76,112,113,'#412f26');box(x-50,81,100,103,'#b6ad8c');
    box(x-42,89,84,86,'#4d6c6d');circle(x+23,114,10,'#ecc997');
    for(let j=0;j<5;j++)box(x-40+j*16,139-R()*15,14,30+17*R(),'#e8c19c');
    pendant(x-51,112);
  }
  for(const x of [133,386]){
    for(let s of [-1,1]){
      const u=x+s*89;
      for(let t of [-1,1])line(u+t*17,357,u+t*23,477,9,'#231d18');
      line(u+17*s,366,u+25*s,295,10,'#31221a');
      box(u-31,354,62,11,'#aa683f');box(u-26,293,56,22,'#73422a');
    }
    box(x-7,309,14,145,'#30241e');box(x-38,447,76,12,'#251d1b');
    oval(x,309,83,12,'#664032');oval(x,300,84,10,'#e4be87');
    oval(x-19,297,23,6,'#fbedd6');box(x-33,280,27,17,'#f4e3cc');
    oval(x-20,280,14,4,'#482b20');
    box(x+19,271,17,28,'#96ac92');
    for(let j=0;j<6;j++)oval(x+27+Math.sin(j)*13,262+Math.cos(j)*9,9,16,j%2?'#638040':'#546c2d',j);
  }
  display(S.cafe);
  grad(0,0,N,N,'#251919','#b88650');
  for(let x of [79,421])pendant(x,86);
  box(149,57,214,85,'#2c302e');box(155,62,202,73,'#57392b');
  text('PÃO QUENTE',256,100,27,'#fce5b5');
  for(let j=0;j<3;j++){
    const y=241+j*88;
    grad(5,y-76,502,78,'#422820','#cc9451');
    for(let k=0;k<7;k++){
      const x=40+k*72;
      if(j===0){
        oval(x,y-38,16,44,'#e2a04b',.5);
        for(let l=0;l<3;l++)line(x-3+l*10,y-23-l*17,x+10+l*10,y-22-l*17,4,'#ffe1a3');
      }else if(j===1){
        oval(x,y-24,33,22,'#bc7238');oval(x,y-29,29,17,'#e99e54');
        for(let s of [-1,0,1])line(x-5+s*13,y-24,x+4+s*13,y-40,4,'#ffe8b7');
      }else{
        oval(x,y-22,27,20,'#b5773c');oval(x,y-27,24,14,'#f6d881');circle(x+4,y-27,6,'#aa5c30');
      }
    }
    box(0,y-3,N,17,'#452d21');box(0,y,N,5,'#eed3a5');
    for(let u of [118,367])box(u,y-12,32,14,'#fbf2da');
  }
  box(0,433,N,43,'#795338');display(S.bakery);
  grad(0,0,N,N,'#655e53','#c8bc9c');box(0,387,N,125,'#65503f');
  for(let j=0;j<2;j++){
    let x=j*250+34;box(x,102,187,224,'#1d2025');box(x+7,109,173,210,'#eee8df');
    grad(x+20,122,147,163,'#393b42','#d8d8ce');
    for(let i=0;i<8;i++){
      let u=x+20+i*18,v=235-R()*59;
      box(u,v,18,285-v,choose(R,['#847c70','#a1a09a','#494846']));
      for(let k=0;k<3;k++)box(u+5,v+6+k*14,7,10,'#24242a');
    }
    box(x+79,148,29,137,'#c7c3b6');box(x+75,168,38,7,'#ede3d9');circle(x+94,161,8,'#36383a');
    box(x+75,294,39,4,'#636053');
    line(x+84,23,x+84,49,10,'#131413');
    grad(x+26,45,139,151,'#ffdda24e','#ffffff00');
  }
  display(S.gallery);
  grad(0,0,N,N,'#342721','#b5976a');
  for(let i=0;i<2;i++){
    let x=22+i*248;
    box(x,50,213,322,'#2f4246');
    grad(x+6,63,201,300,'#3f505a','#1e2630');
    box(x,379,213,84,'#5c4531');
    box(x+6,385,201,70,'#38291f');
    pendant(x+127,104);
  }
  display(S.shopDoor);
  box(0,0,N,N,'#172f2e');g.strokeStyle='#e2d6ae';g.lineWidth=4;g.strokeRect(16,16,N-32,N-32);
  text('MENU',256,79,67,'#fff0bc','Georgia',460,'400');
  line(90,128,422,128,4,'#c3b994');
  for(let [i,label] of ['Café','Galão','Pastel de nata','Sumo de laranja'].entries()){
    text(label,255,177+i*71,43,'#e1e3cc','Georgia',443,'400');
  }
  for(const u of [230,255,280])circle(u,461,6,'#d7ad73');
  finish(S.chalk,17);
  glazedWindow('#476575','#e9dfc6',false);
  for(let x of [6,260]){
    for(let i=0;i<10;i++){
      let u=x+19+i*21;
      const s=x>30?1:-1;
      const v=x>30?(i/9):1-i/9;
      let y=45+v*v*425;
      grad(u,15,22,y,'#b3b0a65e','#d4cbb577');
      line(u+5,16,u+5,14+y,3,'#fff8df75');
    }
  }
  for(let x of [6,247,489])box(x,0,17,N,'#e7d5bb');
  box(0,116,N,12,'#e9d8b8');box(0,244,N,14,'#e9d8b8');box(0,367,N,13,'#e9d8b8');
  grad(0,0,N,54,'#04050b90','#05060800');finish(S.sash,6);
  box(0,0,N,N,'#677075');
  for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
    let u=x*64+(y%2?32:0),v=y*32;
    box(u+1,v+1,62,30,y%3?'#29303a':'#242d37');
    box(u+2,v+2,61,1,'#42505e');
  }
  finish(S.tunnel,4);
  box(0,0,N,N,'#595968');
  for(let i=0;i<5800;i++)box((i*351.562)%512,(i*18.31)%511,1.8,1.5,i%2?'#475165':'#777682');
  finish(S.bore,7);
  makeAlphabets(g,finish);
  makeFinishes({g,S,box,fleck,grad,line,masonry,finish,R,N});
  makeFoliage(g,S,finish);
  const a=new T.DataArrayTexture(data,N,N,count);
  a.format=T.RGBAFormat;
  a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter;
  a.wrapS=a.wrapT=T.RepeatWrapping;
  a.generateMipmaps=true;
  a.colorSpace=T.SRGBColorSpace;
  a.anisotropy=4;
  a.needsUpdate=true;
  return a;
}


const vertexExtra = 'varying vec3 vSurfacePosition;\n';
const fragmentExtra = [
  'uniform highp sampler2DArray tiles;',
  'uniform float daylight; uniform float gameTime;',
  'uniform vec4 headlights;uniform vec3 travelDir;uniform vec4 followTarget;',
  'uniform vec3 lamppost[8];',
  'varying vec3 vSurfacePosition;',
].join('\n')+'\n';
const materialSample = [
  'vec3 vv = normalize(cameraPosition - vSurfacePosition);',
  'float kind = floor(vLayer.z + 0.5);',
  // Open the part of a prop between the camera and the subject. Dither
  // only the short fade margin, so the player remains fully readable.
  'if(kind>=128.0){',
    'kind-=128.0;',
    'vec3 ray=followTarget.xyz-cameraPosition;',
    'vec3 offset=vSurfacePosition-cameraPosition;',
    'float length2=dot(ray,ray);',
    'if(followTarget.w>0.0 && length2<730.0 && length2>.04){',
      'float t=dot(ray,offset)/length2;',
      'if(t>0.0 && t<1.014){',
        'float radius=followTarget.w*mix(.32,1.,smoothstep(.0,.71,t));',
        'float inner=length(offset-ray*t)/radius;',
        'float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
        'if(noise>smoothstep(.81,1.34,inner))discard;',
      '}',
    '}',
  '}',
  'vec2 uvv = vLayer.xy;',
  'if(kind==19.0)uvv += vec2(gameTime*.021,gameTime*.013);',
  'vec3 pix = texture(tiles,vec3(uvv,kind==100.0?0.0:kind)).rgb;',
  // Blue solar-control glass with individually mounted sheets, a broad
  // sky reflection and intermittent light from the offices behind it.
  'if(kind==100.0){',
    'vec3 nrm=normalize(cross(dFdx(vSurfacePosition),dFdy(vSurfacePosition)));',
    'vec3 ref=reflect(-vv,nrm);',
    'vec2 f=fract(uvv),cell=floor(uvv);',
    'float jitter=fract(sin(dot(cell,vec2(12.13,7.61)))*4625.3);',
    'float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));',
    'float fw=clamp(length(fwidth(uvv)),.008,.41);',
    'float glass=smoothstep(.013-.46*fw,.017+.46*fw,edge);',
    'vec3 sky=mix(vec3(.016,.054,.083),vec3(.143,.359,.666),smoothstep(-.052,.46,ref.y));',
    'float glint=pow(max(0.,dot(ref,normalize(vec3(.55,.38,-.72)))),23.);',
    'float gleam=.088*pow(max(0.,1.-abs(ref.y-.312)),6.);',
    'float lit=step(.49,fract(sin(dot(floor(cell/vec2(3.,3.)),vec2(3.21,21.5)))*1353.));',
    'lit*=step(.068,fract(uvv.x/3.))*step(.4,fract(uvv.y/3.))*step(.1,fract(uvv.x*.5));',
    'totalEmissiveRadiance+=((sky*(.37+jitter*.088)+vec3(1.,.844,.63)*glint*.74+gleam)*daylight+lit*vec3(.682,.514,.253)*(1.-daylight))*glass;',
    'pix=vec3((.1+.44*glass)*(.94+jitter*.095));',
  '}',
  // A leaf and its reverse both pass sunlight. The cutouts remain opaque
  // depth writers, so trees and the scenery behind them need no sorting.
  'if(kind=='+S.leaves+'.0 && uvv.y < -1.){',
    'pix=vec3(.497+.875*pix.b);',
  '}else if(kind=='+S.leaves+'.0 || kind=='+S.sprig+'.0){',
    'float blade=pix.r;',
    'float density=kind=='+S.leaves+'.0?blade:blade*clamp(1.47-length(uvv-.5)*2.1,0.,1.);',
    'if(density<.149)discard;',
    'pix=mix(vec3(.498,.538,.55),vec3(1.36,1.30,1.12),smoothstep(.122,.951,blade));',
    '#if NUM_DIR_LIGHTS > 0',
      'float direct=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));',
      'vec3 glow=directionalLights[0].color*(.015+.166*direct*direct*direct);',
      'totalEmissiveRadiance+=vColor.rgb*pix*glow*vec3(1.16,.973,.61);',
    '#endif',
  '}',
  'if(kind==0.0) pix = vec3(1.0);',
  'if(kind==8.0||kind==6.0||kind==21.0||kind==40.0||(kind>=35.0&&kind<=38.0)){',
    'vec3 nrm = normalize(cross(dFdx(vSurfacePosition),dFdy(vSurfacePosition)));',
    'vec3 ref = reflect(-vv,nrm);',
    'float fresnel = pow(1.0-clamp(abs(dot(nrm,vv)),0.,1.),3.0);',
    'float bright = smoothstep(-.04,.35,ref.y)*.5+.09;',
    'totalEmissiveRadiance += vec3(.32,.54,.73)*bright*(.21+fresnel)*daylight;',
    'if(kind==8.0){',
    'vec2 glassUV = uvv + ref.xz*.19;',
    'float seam = smoothstep(.49,.495,abs(fract(glassUV.x*.51 - ref.x*.169)-.5));',
    'float band = smoothstep(.814,.833,fract(glassUV.y*.831 + ref.y*.425 + .637));',
    'float flare = smoothstep(.916,.991,fract(dot(glassUV,vec2(.719,.383))));',
    'pix *= 1.0-seam*.146-band*.117;',
    'totalEmissiveRadiance+=vec3(.076,.097,.14)*flare*daylight;',
    '}',
    'if(kind==6.0||kind==40.0){',
      'float win=step(.49,fract(sin(dot(floor(vSurfacePosition.xz*.34),vec2(4.115,7.23)))*515.27));',
      'totalEmissiveRadiance+=vec3(.67,.35,.08)*(1.-daylight)*win*step(pix.r,.28);',
    '}',
  '}',
  'if(kind==9.0) totalEmissiveRadiance+=vColor.rgb*(1.5-daylight*.93);',
  'if(kind==16.0||kind==17.0||(kind>=32.0&&kind<39.0))totalEmissiveRadiance+=vec3(.84,.59,.319)*(1.-daylight)*pix;',
  'if(kind==44.0||kind==45.0)totalEmissiveRadiance+=pix*vec3(.385,.402,.475);',
  'if(kind>=41.0&&kind<=43.0)totalEmissiveRadiance+=pix*vec3(.59,.62,.65);',
  'if(kind>=60.0&&kind<'+letterLayers+'.0){',
    'if(pix.r<.23)discard;',
    'totalEmissiveRadiance+=vColor.rgb*(.33+.94*(1.-daylight));pix=vec3(1.0);',
  '}',
  'if(kind>=54.0&&kind<60.0){',
    'float phase = mod(gameTime + (kind>=57.0?10.:0.),20.);',
    'float light = phase<7.869?2.:phase<9.175?1.:0.;',
    'float activeLens = step(abs(mod(kind-54.,3.)-light),.1);',
    'totalEmissiveRadiance+=vColor.rgb*activeLens*2.35;pix=vec3(.11+.84*activeLens);',
  '}',
  'if(kind>=46.0&&kind<54.0){',
    'if(pix.r<.255)discard;',
    'totalEmissiveRadiance+=vColor.rgb*(1.37-.96*daylight);pix=vec3(1.0);',
  '}',
  'if(kind==19.0)totalEmissiveRadiance+=vec3(.07,.17,.22)*daylight;',
  'diffuseColor.rgb *= pix;',
].join('\n');
const terrainSample = [
  'vec4 landMask = texture2D(map, vMapUv);',
  'if(landMask.a<.5)discard;',
  'vec3 base = landMask.rgb;',
  'vec2 uvv = vSurfacePosition.xz;',
  'float layer=11.; float scale=2.27;',
  'if(base.b > base.r+.16){layer=19.;scale=4.;uvv+=vec2(gameTime*.14,gameTime*.08);}',
  'else if(base.g > base.r*1.04){layer=13.;scale=4.35;}',
  'else if(base.b > base.r+.068){layer=24.;scale=3.35;base.rgb=vec3(base.g+.04,base.g+.03,base.g);}',
  'else if(base.b > base.r+.022){layer=10.;scale=3.3;}',
  'else if(base.r>base.g*1.16){layer=14.;scale=3.3;}',
  'else if(base.r>base.g+.042){layer=12.;scale=4.3;}',
  'else if(base.g>.65){layer=29.;scale=2.5;}',
  'vec3 texel = textureGrad(tiles,vec3(uvv/scale,layer),dFdx(vSurfacePosition.xz)/scale,dFdy(vSurfacePosition.xz)/scale).rgb;',
  'diffuseColor.rgb*=pow(base,vec3(2.16))*texel;',
].join('\n');
const streetLighting=[
  'if(daylight<.998){',
    'float pool=0.;',
    'for(int j=0;j<8;j++){',
      'vec3 v=vSurfacePosition-lamppost[j];',
      'float range=dot(v,v);',
      'pool+=max(0.,1.-range*.0067)*9.59/(range+6.6);',
    '}',
    'totalEmissiveRadiance+=vec3(1.,.616,.281)*pool*diffuseColor.rgb*(1.-daylight);',
  '}',
  // Negative power selects the helicopter’s pair of landing lights.
  'if(headlights.w<0.){',
    'vec3 ray=vSurfacePosition-headlights.xyz;',
    'float drop=-ray.y;',
    'if(drop>0.&&drop<118.){',
      'vec2 offset=ray.xz-travelDir.xz*(.59+drop*.334);',
      'float q=length(offset)/(1.11+.244*drop);',
      'float edge=(1.-smoothstep(.38,1.,q))*(1.-smoothstep(19.,118.,drop));',
      'totalEmissiveRadiance-=headlights.w*edge*(diffuseColor.rgb+.074)*vec3(.854,.915,1.);',
    '}',
  '}else if(headlights.w>0.){',
    'vec3 ray=vSurfacePosition-headlights.xyz;',
    'float f=dot(ray.xz,travelDir.xz);',
    'float u=abs(dot(ray.xz,vec2(-travelDir.z,travelDir.x)));',
    'float heightAbove=ray.y-f*travelDir.y;',
    'if(f>0.&&f<40.&&u<13.){',
      'float side=abs(u-.62-f*.063)/(.53+.257*f);',
      'float vertical=abs(heightAbove+f*.092)/(.83+.151*f);',
      'float lit=(1.-smoothstep(.24,1.,side))*(1.-smoothstep(.51,1.22,vertical));',
      'float falloff=smoothstep(.01,.324,f)*(1.-smoothstep(8.,40.,f));',
      'totalEmissiveRadiance+=vec3(1.,.915,.66)*lit*falloff*headlights.w*(diffuseColor.rgb+.015);',
    '}else if(f< -4.1&&f> -7.9&&u<2.1){',
      'totalEmissiveRadiance.r+=.084*(1.-daylight)*(1.-smoothstep(.06,1.79,abs(u-.61)))*(1.-smoothstep(4.4,7.9,-f));',
    '}',
  '}'
].join('\n');
export function makeMaterials(software=false){
  const uniforms={
    followTarget:{value:new T.Vector4()},
    headlights:{value:new T.Vector4(0,0,0,0)},travelDir:{value:new T.Vector3()},
    lamppost:{value:Array.from({length:8},()=>new T.Vector3(0,-5000,0))},
    tiles:{value:generate()},daylight:{value:1},gameTime:{value:0},
  };
  if(software){
    uniforms.tiles.value.anisotropy=1;
    uniforms.tiles.value.minFilter=T.LinearMipmapLinearFilter;
  }
  function patch(mat,isLand){
    if(software&&mat.map)mat.map.anisotropy=1;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=vertexExtra+(isLand?'':'attribute float surface; varying vec3 vLayer; uniform float gameTime;\n')+
        shader.vertexShader.replace('#include <project_vertex>',[
          isLand?'':'if(surface==22.){float wave=sin(gameTime*3.1+uv.x*6.28+uv.y*1.4);transformed.xz+=vec2(.082,-.042)*uv.x*wave;transformed.y+=.036*uv.x*sin(gameTime*3.7+uv.x*4.);}',
          isLand?'':'if(surface=='+S.sprig+'.0||surface=='+(128+S.sprig)+'.0){',
          isLand?'':'  vec3 leaf=transformed;',
          '#ifdef USE_INSTANCING',
          isLand?'':'  leaf+=instanceMatrix[3].xyz;',
          '#endif',
          isLand?'':'  float wind=sin(gameTime*1.89+dot(leaf,vec3(.679,.424,.97)));',
          isLand?'':'  transformed+=vec3(.029,.013,.012)*uv.y*wind;',
          isLand?'':'}',
          '#include <project_vertex>',
          'vec4 surfacePos=vec4(transformed,1.);',
          '#ifdef USE_INSTANCING',
          'surfacePos = instanceMatrix*surfacePos;',
          '#endif',
          'vSurfacePosition = (modelMatrix*surfacePos).xyz;',
          isLand?'':'vLayer=vec3(uv,surface);',
        ].join('\n'));
      shader.fragmentShader=fragmentExtra+(isLand?'':'varying vec3 vLayer;\n')+
        shader.fragmentShader.replace('#include <map_fragment>',isLand?terrainSample:materialSample)
          .replace('#include <color_fragment>','#include <color_fragment>\n'+streetLighting)
          .replace('#include <fog_fragment>',[
            '#include <fog_fragment>',
            'float skyHaze = min(0.24,sqrt(max(vFogDepth-12.,0.))*0.0092);',
            'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,skyHaze);',
          ].join('\n'));
    };
    mat.customProgramCacheKey=()=>isLand?'land-v1':'surface-v1';
    return mat;
  }
  const main=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide}),false);
  const terrain=map=>patch(new T.MeshLambertMaterial({map}),true);
  return {main,terrain,uniforms,software};
}

