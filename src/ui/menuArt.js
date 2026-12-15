// Small, self-contained prints for the counter. Each picture has its own SVG
// document so plates, glazes and other ingredients can share gradient names.
const oval=(x,y,w,h,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}"/>`;
const shape=(fill,d)=>`<path fill="${fill}" d="${d}"/>`;
const line=(stroke,width,d)=>`<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`;
const place=(art,x,y,scale=1,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
const scatter=(art,points)=>points.map(([x,y,a,s])=>place(art,x,y,s,a)).join('');
const shade=(id,light,mid,dark)=>`<radialGradient id="${id}" cx="32%" cy="20%" r="85%">
  <stop stop-color="${light}"/><stop offset=".65" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
</radialGradient>`;
const palette=shade('china','#fff','#f8f6e9','#b3c5ca')+shade('bread','#ffe597','#ec9536','#b4501b')+
  shade('roast','#ee9851','#ae4922','#702616')+shade('red','#ff9860','#ec4325','#b52020')+
  shade('leaf','#c5dc56','#6ea430','#237449')+shade('yellow','#fff38c','#ffbe22','#ec7718');
const china='url(#china)',bread='url(#bread)',roast='url(#roast)',red='url(#red)',green='url(#leaf)',gold='url(#yellow)';
const shadow='#4a352426',blue='#356795';
const plate=oval(124,108,97,41,shadow)+oval(120,100,98,42,china)+oval(120,94,98,42,'#fffdf4')+
  oval(120,94,93,39,blue)+oval(120,94,90,37,'#fffdf4')+oval(120,94,80,31,'#ccd5d4')+oval(121,96,79,30,'#f5efdf');
const bowl=oval(124,131,54,10,shadow)+shape(china,'M39 75Q48 137 120 137T201 75Z')+
  line(blue,4,'M42 86C65 121 175 121 198 86')+oval(120,74,81,35,'#fffef4')+oval(120,74,75,30,'#a4b9bf');
const leaf=shape(green,'M0 0Q-7-21 25-16Q20 5 0 0')+line('#388045',1.3,'M0 0L17-12');
const sprig=leaf+place(leaf,0,0,.83,-83)+place(leaf,0,0,.7,50);
const lemon=oval(0,0,21,21,'#fcb515')+oval(0,0,18,18,'#fffcdc')+oval(0,0,16,16,'#ffde46')+
  line('#fffcdc',1.7,'M-16 0H16M0-16V16M-12-12L12 12M-12 12L12-12');
const herbs=scatter(shape('#428038','M-3-1L3-2L2 2H-2Z'),[[74,74,34],[100,91,-30],[131,59,12],[113,67,65],[156,90,-18],[165,72,48],[134,101,20]]);
const tomato=oval(0,0,12,11,red)+oval(-4,-5,3,1.8,'#ffcf97');
const greens=scatter(leaf,[[57,89,-28],[76,81,-75],[62,84,38],[69,89,13],[89,74,-53],[99,75,-82],[97,88,0]])+
  scatter(tomato,[[59,79],[86,69],[82,87,0,.8]]);
const potatoes=scatter(oval(0,0,17,11,'#cc6319')+oval(0,-3,17,11,gold),[[151,68,30],[171,74,40],[181,89,-23],[155,89,-12],[163,103,-16]]);
const egg=shape('#fffef3','M73 62Q81 45 100 48C118 25 133 45 147 46C173 46 174 76 147 77Q116 92 94 78Q68 80 73 62')+
  oval(121,59,20,14,gold)+oval(114,53,6,3,'#fff9a4');

// Drinks and pastries
const water=oval(125,132,52,10,shadow)+place(lemon,158,38,1.24)+place(sprig,97,32,1.12,-6)+
  shape('#a6cdd6','M77 36L86 125C87 142 154 142 155 125L164 36Z')+
  shape('#e9fcff','M80 36L89 121C89 134 152 134 152 121L161 36Z')+
  shape('#64c4da','M82 57L90 119C90 131 151 131 151 119L159 57Z')+
  oval(120,57,38,10,'#9be3eb')+oval(120,36,43,12,'#fcffff')+oval(120,36,40,9,'#b7dfe3')+
  scatter(shape('#dfffffbf','M-11-9H8L12 6L5 12H-11Z'),[[100,60,-16],[126,52,17],[143,68,-31],[117,81,18]])+
  line('#ffffffcd',4,'M90 47L96 113M154 49L151 84')+scatter(oval(0,0,2,2,'white'),[[130,107],[137,86],[113,100],[123,113],[103,75]]);
const cup=oval(120,115,86,26,shadow)+oval(120,109,86,26,china)+oval(120,104,86,26,'#fffdf1')+
  oval(120,104,78,22,blue)+oval(120,104,75,20,'#fffdf1')+oval(123,105,49,12,shadow)+
  line('#bdc8c3',12,'M160 59C216 43 199 95 158 89')+line('#fffdf3',9,'M160 56C216 40 199 92 158 86')+
  shape(china,'M62 50Q64 114 116 114T170 50Z')+line(blue,4,'M65 70C87 88 146 88 167 70')+
  oval(116,50,54,21,'#fff')+oval(116,50,49,17,'#b0c2c7')+oval(116,53,47,15,'#cf7c37');
const espresso=cup+oval(116,55,43,12,'#592717')+line('#eabc78',2,'M81 55Q84 48 110 46M135 61L143 59');
const toast=shape('#ac561d','M-34-7C-61-32-3-49 14-38Q53-33 34-7V28H-34Z')+
  shape('#ffd885','M-29-9C-52-28-7-42 14-33Q45-28 29-9V22H-29Z')+line('#e49942',3,'M-15-17V13M0-20V11M15-18V12')+
  shape('#fff5ae','M-16-6L3-16L20-4L1 7Z');
const tart=oval(124,113,62,18,shadow)+shape(bread,'M50 72L65 109C72 134 168 134 175 109L190 72Z')+
  line('#a94b19',3,'M64 87Q119 123 176 87M71 105Q120 135 169 105')+
  oval(120,70,71,34,bread)+oval(120,69,62,29,'#9e3913')+oval(120,70,58,27,gold)+
  scatter(oval(0,0,9,4,'#9c3916'),[[83,63,-29],[105,56,22,.55],[132,80,15,1.3],[155,58,35,1.1],[107,84,-20,.75],[145,69,0,.5]]);
const tibia=oval(0,10,75,16,shadow)+oval(0,3,76,15,bread)+
  line('#ffe88c',14,'M-68-2Q-53-16-42-5T-16-5T10-5T36-5T62-5')+
  oval(0,-15,75,13,bread)+line('#fff6de',5,'M-60-17Q-1-31 60-17')+
  scatter(oval(0,0,2,1.5,'white'),[[-43,-13],[18,-16],[31,-11],[-12,-17],[-28,-11],[51,-14]]);
const roll=shape(bread,'M-80 0C-83-60 83-60 80 0Q0 21-80 0')+
  line('#ffe09a',6,'M-47-17L-34-33M-12-18L5-37M23-15L39-32');
const sandwich=plate+oval(120,101,78,23,bread)+oval(120,91,78,20,'#f7c373')+
  shape('#e76d67','M42 90Q60 64 105 85Q151 66 196 85Q199 111 164 101Q144 117 117 104Q88 97 70 107T42 90')+
  shape('#ffe054','M40 77L172 67L199 89L156 107L119 89L78 102Z')+place(roll,120,75);
const apple=shape(red,'M0-20C-36-38-37 16-11 25Q0 23 11 25C37 16 36-38 0-20')+
  line('#78401f',4,'M0-14L-4-32')+place(leaf,0,-20)+oval(-14,-8,4,7,'#ffb293');
const fruit=place(apple,94,58,1.24,-12)+oval(146,65,33,32,gold)+place(sprig,148,40,.9,28)+
  scatter(oval(0,0,10,10,'#6a416f')+oval(-3,-4,3,2,'#bb89a7'),[[153,83],[172,71],[184,85],[165,93],[144,98],[153,110]]);
const basket=line('#a75322',9,'M61 83C61-7 179-7 179 83')+place(roll,163,61,.71,62)+place(fruit,22,22,.78)+
  shape(bread,'M36 74H204L187 129Q120 150 53 129Z')+line('#a95423',4,'M47 98Q120 117 193 98M51 116Q120 135 189 116M72 91L79 133M106 96L108 137M139 96L136 137M171 92L163 134')+
  shape('#fff6da','M33 72Q120 96 207 72L204 91L152 100L127 127L99 100L36 91Z')+
  line('#d9462e',7,'M46 78Q123 103 196 78M113 88L112 106M133 89V116M154 86L155 96');

// Mains and sides
const chicken=shape('#fff8dc','M95 79L61 49Q48 54 46 45Q45 36 52 35Q53 23 63 26Q71 27 68 39L108 61Z')+
  shape(roast,'M67 56Q72 37 86 43C116 64 140 32 156 71Q170 112 123 116Q91 115 87 85Q82 68 67 56')+
  line('#ffb655',5,'M99 62Q129 50 141 66')+line('#762713',4,'M111 73L99 89M128 72L108 101M140 82L122 105');
const steak=shape('#642513','M48 75C63 38 116 39 150 68S122 124 90 114Q37 114 48 75')+
  shape(roast,'M47 73C64 26 122 39 150 61S134 117 91 107Q39 105 47 73')+
  line('#6c2315',4,'M60 89L98 48M77 97L115 51M100 100L132 60M122 99L145 74M66 61L109 98M83 51L132 91M103 51L142 77');
const fish=shape('#cc7729','M53 68L129 43L160 82L139 107L67 112Z')+
  shape('#ffebbe','M51 69L129 50L159 79L138 100L65 105Z')+
  shape('#fffbe5','M51 69L130 43L153 69L81 93Z')+line('#e8b465',3,'M70 66L91 87M82 60L104 83M99 57L119 77M114 51L134 73')+
  line('#d84121',6,'M71 72Q117 91 127 49M107 48Q94 75 145 79')+line('#f2ac36',5,'M59 66Q85 38 115 75M88 85Q133 94 139 60');
const francesinha=oval(120,93,81,32,'#df5620')+shape('#923310','M60 61L130 42L179 58V99L108 116L60 99Z')+
  line('#ee8823',7,'M63 84L108 101L176 83')+shape(bread,'M57 54L130 33L182 54V79L108 99L57 79Z')+
  shape('#ffda50','M57 54L130 33L182 54L180 86Q174 99 167 83Q159 78 153 94T138 96Q130 91 126 100Q112 113 104 95L85 86Q78 111 70 87L57 78Z')+
  shape('#ffef98','M57 54L130 33L182 54L108 77Z')+place(egg,0,-6);
const burger=oval(123,134,81,12,shadow)+oval(120,113,75,25,bread)+oval(120,106,77,18,'#ffd476')+
  line('#71a634',13,'M42 101Q52 93 66 104T93 105T121 105T149 105T177 105T200 100')+
  oval(120,89,83,23,'#632b1d')+oval(120,84,82,20,roast)+
  shape('#ffca21','M35 78L115 54L204 78L158 104L125 87L79 100Z')+oval(120,70,80,18,red)+
  shape(bread,'M40 61C44-9 196-9 200 61Q182 82 120 80T40 61')+
  scatter(oval(0,0,4,1.9,'#fff3c6'),[[70,50,25],[94,32,-40],[151,40,27],[116,56,55],[124,31,9],[93,60,-30],[173,53,-35],[146,62,-8]]);
const taco=shape('#d98320','M-55 0C-45-84 47-84 55 0Z')+place(greens,-75,-94,.9)+
  scatter(oval(0,0,10,8,roast),[[-44,-19],[-21,-31],[0,-23],[23,-32],[39,-18]])+
  shape(gold,'M-55 0C-40-45 44-45 55 0Q0 15-55 0')+line('#ffe78d',3,'M-49-4Q-4-44 48-5');
const nigiri=oval(0,4,32,14,'#ebe1ce')+oval(0,0,32,14,'#fffefa')+
  shape('#f76b45','M-37 1Q-34-28 13-21Q36-19 37 1Q-2-9-37 1')+line('#ffc599',3,'M-21-6L-12-19M-4-8L6-20M13-7L21-16');
const maki=shape('#203b37','M-19 0H19V18C19 31-19 31-19 18Z')+oval(0,0,19,11,'#203b37')+
  oval(0,0,16,9,'white')+oval(0,0,9,6,'#fa744c')+oval(-6,0,4,4,green);
const pizza=oval(120,91,95,52,'#ae4f15')+oval(120,83,97,53,bread)+oval(120,83,85,45,'#d63a17')+
  oval(120,83,80,42,'#ffb13b')+scatter(oval(0,0,16,10,'#fff3cb'),[[60,83],[86,60],[135,54],[174,75],[153,99],[98,105],[112,81]])+
  scatter(oval(0,0,10,6,red),[[84,82],[129,105],[111,61],[142,78],[68,96],[170,91]])+
  scatter(leaf,[[77,67,37,.8],[109,87,170,.8],[127,69,-12,.75],[153,101,39,.8],[91,98,63,.7]]);
const noodles=oval(120,75,73,28,roast)+scatter(line('#ffce61',5,'M-55 0Q-45-17-25-3T12-4T55 0'),
  [[119,65,-10],[118,71,12],[124,84,-5],[114,81,13],[116,62,5],[121,89,-10]])+
  line('#ea4922',5,'M72 81L90 58M116 85L101 71M140 87L178 74')+herbs+place(sprig,126,69,.9);
const gelato=oval(120,135,40,8,shadow)+oval(120,131,34,8,china)+line('#9ac9d3',12,'M120 105V128')+
  oval(120,81,65,23,'#85bac6')+oval(122,46,34,33,green)+oval(88,69,33,32,'#fa8c99')+oval(150,70,34,33,china)+
  line('#df6793',4,'M128 57Q147 56 159 84M143 50Q167 56 171 78')+place(tomato,123,24,.87)+
  shape('#98d7e1','M54 78Q120 103 186 78Q176 118 120 118T54 78')+line('#dcf7f5',4,'M77 90L94 107M101 95L110 111M126 96L124 112M150 94L140 110');

const pictures={
  water,espresso,picnic:basket,gelado:gelato,burger,
  fruit:plate+fruit,lanche:plate+place(roll,107,81,.88,-15)+place(roll,132,106,.87,-13),
  toast:place(cup,0,3,.8)+place(toast,167,90,.93,16)+place(toast,135,106,1,-8),
  café:place(espresso,-5,0,.82)+place(tart,88,45,.64),
  cookie:plate+oval(121,92,69,32,roast)+oval(120,81,69,33,bread)+
    scatter(shape('#522517','M-7-2L3-6L7 1L0 5L-6 4Z'),[[71,78,-22],[96,61,17],[128,57,32],[160,71,-9],[95,92,11],[121,79,-8],[147,99,47],[171,88,-7],[119,105,14]]),
  nata:plate+tart,tíbias:plate+place(tibia,113,78,1,-13)+place(tibia,131,106,1,-13),
  frigideira:plate+oval(120,87,72,35,'#b8591b')+oval(120,79,73,36,bread)+oval(120,71,64,32,bread)+
    line('#ffdc83',4,'M68 79Q110 88 145 48M91 96Q136 92 163 57M84 55Q116 87 156 89'),
  sandes:sandwich,francesinha:plate+francesinha,pizza:plate+pizza,
  taco:plate+place(taco,107,76,1,-12)+place(taco,142,101,1,-11)+place(taco,99,114,1,-11),
  sushi:plate+place(nigiri,82,77,1,-14)+place(nigiri,143,69,1,-12)+scatter(maki,[[102,95],[148,89],[182,81,0,.86]]),
  massa:bowl+noodles,sopa:bowl+oval(120,77,73,27,'#ed8729')+line('#ffe6ae',4,'M84 88C44 59 164 42 167 75S75 96 99 73Q108 63 134 70')+herbs,
  salada:bowl+place(greens,56,-31,1.28)+place(greens,7,-24,1.31)+place(sprig,124,94,1.5)+place(tomato,121,82),
  almôndegas:plate+potatoes+oval(106,91,62,28,'#bf743d')+
    scatter(oval(0,0,20,17,roast),[[73,78],[103,65],[134,72],[84,98],[118,99],[104,82]])+herbs,
  frango:plate+potatoes+chicken+place(lemon,71,98,.85),
  bacalhau:plate+potatoes+fish+herbs,bife:plate+potatoes+steak+place(sprig,104,77),
  daily:plate+greens+potatoes+place(steak,55,34,.76),
  menu:place(water,133,-4,.59)+place(plate,-6,9,1)+greens+potatoes+place(steak,27,26,.88)+place(egg,16,24,.9)
};

export function dishImage(dish){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 156" stroke-linecap="round" stroke-linejoin="round">
    <defs>${palette}</defs>${pictures[dish]}</svg>`;
  return 'data:image/svg+xml,'+encodeURIComponent(svg);
}
