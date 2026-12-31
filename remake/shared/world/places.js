import {heading,distance,dist2,clamp,inside} from '../core/math.js';

// Walk-up point followed by the subject of the view. For sites inside a
// museum, seminary or station, the point is at the exterior of the complex.
const records=[
  ['arco','Arco da Porta Nova','Heritage',-377.7,-24.4,-361,-26.8,'The western gateway into the old town. Look up for the crowned arms between the stone pinnacles.'],
  ['se','Sé de Braga','Heritage',-239,19,-201,10,'The twin towers and triple porch of Braga Cathedral face Rua Dom Paio Mendes. The treasury museum is part of the same complex.'],
  ['republica','Praça da República','Square',178,-154,126,-163,'The fountain, café terraces and Arcada frame the western end of Avenida Central.'],
  ['bom','Bom Jesus do Monte','Sanctuary',3947,-517,3984,-523,'A hilltop basilica above the city. Follow the stair terraces down to the Five Senses fountains.'],
  ['stairs','Escadório do Bom Jesus','Sanctuary',3847,-502.4,3917,-512,'White parapets and granite steps zigzag up the hillside. Each flight turns at a fountain.'],
  ['funicular','Elevador do Bom Jesus','Transport',3671.54,-518.85,3680.5,-520,'The lower station of the water-balanced funicular. Ride the incline for a view over the city.'],
  ['sameiro','Santuário do Sameiro','Sanctuary',4565,924,4609,906,'A dome and twin towers crown the ridge south of Bom Jesus. The long forecourt faces Braga.'],
  ['garden','Jardim de Santa Bárbara','Garden',-50.12,-157.77,-75.05,-152.28,'Clipped beds surround a statue fountain. Behind them are the ruins of an arcade and the medieval palace.'],
  ['paco','Largo do Paço','Square',-112,-65,-114,-98,'A courtyard framed by the former archiepiscopal residence, now part of the University of Minho.'],
  ['episcopal','Paço Arquiepiscopal dos Braganças','Heritage',-207,-118,-182,-119,'The western wing of the former archbishops’ palace houses the Biblioteca Pública de Braga, facing City Hall.'],
  ['municipio','Câmara Municipal de Braga','Heritage',-255,-115,-281,-111,'Braga’s town hall faces the stone fountain and the palace across Praça do Município.'],
  ['biscainhos','Museu dos Biscainhos','Museum',-362,-142,-382,-134,'A Baroque palace and garden just beyond the medieval centre. The museum tells the story of domestic life in Braga.'],
  ['raio','Palácio do Raio','Heritage',218.1,208.3,204.1,194.4,'Blue azulejo tiles, sculpted window frames and the central balcony distinguish this palace.'],
  ['stadium','Estádio Municipal de Braga','Sport',-459.8,-1433.6,-406,-1388,'Two stands face each other across the pitch. The rock face at one end gave the stadium its nickname, A Pedreira.'],
  ['circo','Theatro Circo','Culture',246.2,15.1,223.2,24.75,'The theatre’s entrance opens onto Avenida da Liberdade, close to the shops and garden beds.'],
  ['arcada','Arcada e Igreja da Lapa','Heritage',151,-183,126,-165,'The church rises above a long row of arches, the backdrop to the cafés of Praça da República.'],
  ['keep','Torre de Menagem','Heritage',74,-174,93,-150,'The granite keep of Braga Castle survives behind the Arcada.'],
  ['congregados','Basílica dos Congregados','Heritage',301,-170,305,-129,'Two slender towers overlook the gardens on Avenida Central.'],
  ['santa','Igreja de Santa Cruz','Heritage',97,41,73,70,'The carved façade of Santa Cruz meets Largo Carlos Amarante at an angle.'],
  ['marcos','Igreja do Hospital de São Marcos','Heritage',120,87,135,112,'A church set into the long frontage of the former hospital on Largo Carlos Amarante.'],
  ['coimbras','Capela dos Coimbras e São João do Souto','Heritage',5,9,24,3,'The Coimbras chapel adjoins the church of São João do Souto near the family house.'],
  ['misericordia','Igreja da Misericórdia','Heritage',-171,-54,-169,-48,'A Renaissance church tucked against the cathedral complex.'],
  ['santiago','Torre de Santiago','Heritage',-144,178,-133,210,'The south gate of the old city, with the chapel of Nossa Senhora da Torre.'],
  ['crivos','Casa dos Crivos','Culture',110.4,-35.1,120.2,-40.97,'A wooden lattice façade projects over the shops of Rua de São Marcos.'],
  ['populo','Igreja e Convento do Pópulo','Heritage',-272,-232,-294,-225,'The two-tower church and former convent face the open space of Campo da Vinha.'],
  ['vicente','Igreja de São Vicente','Heritage',300,-651,313,-666,'A neighbourhood church on the route north from the centre.'],
  ['victor','Igreja de São Victor','Heritage',947,-295,968,-300,'The parish church stands above the approach to the eastern neighbourhoods.'],
  ['tibaes','Mosteiro de São Martinho de Tibães','Sanctuary',-4580,-616,-4545,-627,'A Benedictine monastery west of Braga, with a church, cloisters and extensive grounds.'],
  ['frutuoso','Capela de São Frutuoso','Heritage',-1147,-1125,-1152,-1143,'A compact early medieval chapel beside the church and Convento de São Francisco in Real.'],
  ['lamas','Mamoa de Lamas','Archaeology',-545,5189,-555,5181,'A prehistoric burial mound in Lamas, south of the city.'],
  ['falperra','Santa Maria Madalena da Falperra','Sanctuary',3076,3081,3098,3098,'A richly carved sanctuary on the wooded road over the Falperra ridge.'],
  ['ponte','Capela de São João da Ponte','Heritage',508,904,519,891,'The little chapel by the park is a focal point of Braga’s São João celebrations.'],
  ['idolo','Fonte do Ídolo','Archaeology',267,189,268,175,'A Roman rock sanctuary preserved inside a protective building near Rua do Raio.'],
  ['termas','Termas Romanas do Alto da Cividade','Archaeology',-378.8,437.8,-386.1,413.8,'The excavated Roman baths and nearby theatre recall Bracara Augusta.'],
  ['domus','Domus da Escola Velha da Sé','Archaeology',-300,159,-300,148,'A Roman house preserved within the old school site in the cathedral quarter.'],
  ['balneario','Balneário Pré-Romano da Estação','Archaeology',-775,106,-772.62,116.25,'The remains of a pre-Roman bath are preserved at the railway station.'],
  ['imaculada','Capela Imaculada Conceição','Heritage',884,-617,907,-636,'The chapel is part of the Seminário Menor complex at Espaço Vita.'],
  ['arvore','Capela Árvore da Vida','Heritage',-99,209.6,-100.4,199.4,'This contemporary wooden chapel sits inside the Seminário Conciliar.'],
  ['carmo','Igreja do Carmo','Heritage',-49,-412,-52,-444,'The Carmelite church marks the northern approach to the historic centre.'],
  ['sete','Sete Fontes','Heritage',1701,-2180,1711,-2186,'Stone water houses and underground channels form Braga’s historic water supply system.'],
  ['guadalupe','Capela de Guadalupe','Heritage',557,-368,572,-376,'A small chapel on a hill above the eastern end of the historic centre.'],
  ['rolao','Casa Rolão','Heritage',407.8,-157.84,411,-141,'An ornate house on the south side of Avenida Central.'],
  ['caranda','Mercado Cultural do Carandá','Culture',751,431,783,415,'Columns and low modern buildings mark the former market, now a place for music and dance.'],
  ['convertidas','Convento das Convertidas','Heritage',386,-193,383,-211,'A former convent behind the north frontage of Avenida Central.'],
  ['diogo','Museu de Arqueologia D. Diogo de Sousa','Museum',-211,414,-196,409,'The archaeology museum occupies a group of low buildings south of the old town.'],
  ['nogueira','Museu Nogueira da Silva','Museum',266,-191,266,-208,'A collector’s house and garden facing Avenida Central.'],
  ['pio','Museu Pio XII','Museum',-57.8,189.5,-57,179,'A seminary museum of art and archaeology beside the Santiago gate.'],
  ['imagem','Museu da Imagem','Museum',-369.4,-27.65,-369,-31,'The photography museum sits beside the Arco da Porta Nova.'],
  ['traje','Museu do Traje','Museum',219.8,192,223.5,181.5,'Traditional dress and local textile craft near the Palácio do Raio.'],
  ['cordofones','Museu de Cordofones Domingos Machado','Museum',-3972,6831,-3958,6843,'A collection of traditional string instruments in Tebosa.'],
  ['dume','Núcleo Museológico de São Martinho de Dume','Museum',-875,-1918,-891,-1911,'A museum centre beside the monastic and archaeological site at Dume.'],
  ['priscos','Centro Interpretativo dos Abades de Priscos','Museum',-4417,5751,-4433,5766,'The parish house celebrates the abbots of Priscos and their legacy in local cooking.'],
  ['central','Avenida Central','Garden',235.2,-162.9,246.8,-181.8,'A long garden promenade linking Praça da República and Senhora-a-Branca.'],
  ['liberdade','Avenida da Liberdade','Garden',191.2,-85.7,234.7,14.4,'Follow the flower beds past Theatro Circo. Beyond the tunnel and Avenida João XXI, the avenue continues to the Rio Este.'],
  ['brasileira','Café A Brasileira','Culture',126.4,-104.82,119.7,-93.16,'A meeting point at the top of Rua do Souto.'],
  ['hortas','Campo das Hortas','Garden',-425.6,.6,-437.42,9.78,'The garden and fountain between the railway station and the western gate.'],
  ['station','Estação de Braga','Transport',-728,97,-755.5,124,'Catch the train to Ferreiros here. The original station building stands beside the platforms.'],
  ['market','Mercado Municipal de Braga','Culture',-207.5,-424.5,-209.6,-437,'The covered market north of Campo da Vinha, also known as Praça.'],
  ['gnr','gnration','Culture',-132,-367,-117,-364,'A centre for music, technology and media arts at Praça Conde de Agrolongo.'],
  ['forum','Forum Braga','Culture',311.4,914.7,253.8,931.4,'The blue FORUM sculpture marks the square in front of the timber-screened concert and exhibition halls.'],
  ['park','Parque da Ponte','Garden',447.6,983.4,419,987.7,'A green walk between the Este river and the old municipal stadium.'],
  ['bandstand','Coreto do Parque da Ponte','Garden',484.7,954.2,491.8,937.3,'The open bandstand and gardens belong to the older part of Parque da Ponte, near the São João chapel.'],
  ['island','Ilha do Lago · Parque da Ponte','Garden',375.22,1075.41,372.9,1057.2,'Two small footbridges with branch-shaped railings lead to this tree-covered island on the lake.'],
  ['ecovia','Ecovia do Rio Este','Garden',729.91,680.5,729.3,703.6,'A riverside cycling and walking path. This footbridge crosses the Rio Este near the sports grounds.'],
  ['via','Via da Liberdade','Transport',-376.70,-419.70,-366.60,-397.2,'The one-way tunnel carries drivers from the northern ring road under the historic centre to Avenida da Liberdade. The two other entrances join it from the east and north.'],
  ['primeiro','Estádio 1.º de Maio','Sport',338.4,1136.8,367,1237,'Braga’s older stadium has a running track and broad concrete terraces.'],
  ['campus','Universidade do Minho · Gualtar','Education',2235.8,-975.4,2232.1,-991.6,'The south entrance to Gualtar. Walk north past the teaching buildings and turn east towards the library courtyard.'],
  ['library','Biblioteca Geral da Universidade do Minho','Education',2330,-1132,2351,-1114,'Building 4 houses the general library and the School of Nursing. Covered passages connect the neighbouring teaching blocks.'],
  ['medicine','Escola de Medicina · UMinho','Education',1895,-1526,1916.5,-1538,'The medical school stands uphill on the western edge of Gualtar, between the main campus and Hospital de Braga.'],
  ['ipca','IPCA · Polo de Braga','Education',350.7,861.55,328,866.4,'The white teaching block beside Forum Braga has two narrow bands of windows below the IPCA lettering.'],
  ['fujacal','EB1 do Fujacal','Education',21.5,675,26,687,'A white portal frames the entrance in the curved salmon-coloured wall on Rua do Fujacal.'],
  ['andresoares','EB 2,3 André Soares','Education',763,318,736.3,352.5,'Two glass-fronted classrooms flank the main entrance. The wings wrap around a long open courtyard.'],
  ['sademiranda','Escola Secundária Sá de Miranda','Education',553,-789.2,565.75,-763.86,'The former liceu on Rua Doutor Domingos Soares has long classroom wings around its courtyard. Look for the clock on the inner façade.'],
  ['amarante','Escola Secundária Carlos Amarante','Education',909,-120.88,915.75,-105.6,'The Rua da Restauração entrance leads to a group of teaching blocks with white façades and covered walkways.'],
  ['maria','Escola Secundária Dona Maria II','Education',587.75,128.13,605.92,137.39,'Enter from Rua 25 de Abril. Horizontal shades screen the old classroom wing across from the darker extension.'],
  ['sampaio','Escola Secundária Alberto Sampaio','Education',952.31,812.46,949.51,794.1,'The entrance on Rua Álvaro Carneiro opens onto the red and white teaching blocks. There is a steel guitar in the courtyard.'],
  ['maximinos','Escola Secundária de Maximinos','Education',-1449.63,827.73,-1426.57,827.7,'A series of covered paths links the separate classroom buildings and sports court in Maximinos.'],
  ['domdiogo','Colégio Dom Diogo de Sousa','Education',746.5,-659.86,738.16,-667.57,'The two main blocks stand on opposite sides of the sports grounds. The secondary grades use the north block.'],
  ['joao','Colégio João Paulo II · São Frutuoso','Education',-992.95,-1936.72,-994.31,-1910.13,'The Rua de São Frutuoso campus in Real is one of two João Paulo II sites in Braga.'],
  ['setejoao','Colégio João Paulo II · Sete Fontes','Education',1566.05,-2125.31,1582.5,-2141.1,'The second campus opened in 2019 on the hill near the Sete Fontes waterworks.'],
  ['conservatorio','Conservatório de Música Calouste Gulbenkian','Education',1297.31,-259.78,1280.37,-275.81,'Braga’s music school has a raised hall with a colourful ceramic panel above the lawn.'],
  ['nova','Nova Arcada','Shopping',-476.1,-3291.43,-424.2,-3237.17,'Walk in from the open car park. Take the stairs beside the round atrium or the escalators along the gallery to the food court, cinema and outdoor terrace on Piso 2.'],
  ['minho','Minho Center','Shopping',1933.484,991.069,1967.929,992.972,'Walk through either covered entrance to the food court and Continente. The lower car park opens onto Avenida Robert Smith, with two pairs of inclined walkways up to the shops.'],
  ['bragashopping','BragaShopping','Shopping',242,-190.32,234.65,-206.45,'Find the recessed galleries and tall hanging sign on Avenida Central. The Pingo Doce entrance faces Rua de Santo André.'],
  ['bragaparque','Braga Parque','Shopping',1498.79,-800.09,1518.78,-803.7,'Enter from Avenida Padre Júlio Fragata for the shops and Pingo Doce on Piso 1. Take the escalators up to the food court and Cinemas NOS, or enter Piso 2 from the north. Drive into P -1 on the south side. Use the lift at the northeast end of the garage for Piso 1 and the opposite doors for Piso 2.'],
  ['hospital','Hospital de Braga','City',2084.04,-1949.26,2115.75,-1933.52,'Braga’s public hospital is at Sete Fontes, São Victor. This is the main entrance to the Ágora, between the outpatient and technical wings.'],
  ['picoto','Monte do Picoto','Viewpoint',901.32,1355.63,0,0,'A high viewpoint south of the city centre, above Parque da Ponte.'],
  ['chica','Castelo da Dona Chica','Heritage',-283,-4266,-270,-4306,'A turreted residence in Palmeira, north of the urban centre.'],
  ['air','Aeródromo de Braga','Transport',-1559,-4080,-1533,-4118,'The airfield and motor circuit at Palmeira.'],
  ['inl','INL · Laboratório Ibérico Internacional de Nanotecnologia','Education',2066.4,-510.8,2136.6,-550.4,'The white circular entrance leads into a curved glass research building. Portugal and Spain founded the laboratory together.'],
  ['rodovia','Parque Desportivo da Rodovia','Sport',1806.8,-435.7,1819.7,-420.55,'Floodlit football pitches, basketball courts and sand courts stretch along Avenida João Paulo II beside the Rio Este.'],
  ['radical','Complexo Desportivo da Rodovia','Sport',1654,-188,1645.4,-219.7,'The climbing tower and skate park stand beside the river. The municipal pools and tennis courts are west of the road bridge.'],
  ['muzeu','MUZEU · Pensamento e Arte Contemporânea dst','Museum',-290.7,-209.9,-297,-181,'The former courthouse has two very different faces. A copper-coloured crown overlooks Campo da Vinha. The entrance is on Praça do Município.'],
  ['terceiros','Igreja dos Terceiros de São Francisco','Heritage',87,-195,65,-187.8,'Look for the sculpture of Saint Francis and the circular window facing Largo de São Francisco.'],
  ['blcs','Biblioteca Lúcio Craveiro da Silva','Culture',-240,248,-239,230,'At Rua de São Paulo, the library preserves the Arco Judaico and archaeological remains within the building.'],
  ['cegid','Cegid · Edifício Primavera','Business',1951,906,1921,874,'The curved glass office tower rises above the commercial podium at Rua Dr. Egídio Guimarães, in the Minho Center area.'],
  ['bosch','Bosch Car Multimedia · Braga','Business',-696.68,1925.66,-694.19,1944.96,'Follow the covered walkway to the electronics plant at Rua Max Grundig 35 in Ferreiros. Bosch also has an office by the roundabout.'],
  ['ferreiros','Estação de Ferreiros','Transport',-1418.1,2151.06,-1388,2132.35,'Board the urban train to Braga from platform 1. Stairs and ramps link the two platforms to the passage beneath Rua Cidade do Porto.'],
  ['vinha','Campo da Vinha','Square',-177.47,-282.1,-172,-323,'Praça Conde de Agrolongo opens onto the former convent of Salvador and the bust of José Francisco Correia.'],
  ['cividade','Parque Radical da Cividade','Sport',-301.53,523.22,-313,522,'Explore the concrete bowl and ramps at the skatepark off Rua dos Bombeiros Voluntários. A bicycle works here too.'],
  ['confianca','Fábrica Confiança','Heritage',1697.12,-553.47,1688.25,-561.7,'The former soap and perfume factory on Rua Nova de Santa Cruz reopened in 2026 as a student residence. The Confiança brand dates back to 1894.'],
  ['aptiv','Aptiv · Braga','Business',-1019.63,1714.79,-1005.27,1716.03,'The long industrial building sits behind the solar canopies at the Rua Cidade do Porto roundabout.'],
  ['circuit','Circuito Vasco Sameiro','Sport',-1527.31,-4232.42,-1549.5,-4225.3,'Braga’s motor racing circuit runs counterclockwise around the runway at Palmeira. Start a flying lap from the Jobs menu.'],
  ['prado','Ponte do Prado','Viewpoint',-3060,-5034,-3158,-5073,'A stone bridge over the Cávado between Braga and Vila de Prado.'],
  ['beach','Praia Fluvial de Merelim','Garden',-3331,-4864,-3343,-4892,'A riverside beach on the Cávado, north of Merelim.'],
  ['brickstore','Brick Store','Business',-16.2,-152.8,-11.2,-159.04,'Look for the navy awning beside the fountain at Centro Comercial Santa Bárbara, shop 31.'],
];
const pitches={
  brickstore:.137,
  ipca:.231,fujacal:.094,andresoares:.073,
  aptiv:0.157,
  
  confianca:0.135,
  
  muzeu:0.19,terceiros:0.276,blcs:0.168,cegid:0.315,bosch:0.121,ferreiros:-0.079,vinha:0.079,cividade:-0.147,
  
  inl:0.064,rodovia:0.018,radical:0.098,
  minho:.161,bragashopping:.211,bandstand:.034,island:-.124,ecovia:-.049,via:.011,sademiranda:0.181,amarante:0.182,maria:0.183,sampaio:0.143,maximinos:0.063,domdiogo:0.087,joao:0.103,setejoao:0.185,conservatorio:0.247,nova:.079,picoto:-.006,central:.118,hortas:.045,prado:.022,beach:-.062,park:-.035,funicular:.159,station:.232,balneario:.005,market:.095,gnr:.12,forum:.05,bragaparque:.134,hospital:.224,library:.203,campus:.019,medicine:.212,imaculada:.06,convertidas:.178,nogueira:.178,diogo:.063,arvore:.13,imagem:.15,caranda:.058,termas:-.024,domus:.092,tibaes:.144,sete:.058,chica:.215,lamas:-.081,stadium:.06,primeiro:.027,vicente:.201,victor:.217,falperra:.134,carmo:.215,guadalupe:.161,populo:.222,misericordia:.305,ponte:.161,coimbras:.174,biscainhos:.113,rolao:.155,brasileira:.194,crivos:.305,garden:-.072,se:.176,bom:.177,sameiro:.162,stairs:.219,keep:.293,congregados:.184,raio:.157,arcada:.143,marcos:.168,santa:.142,municipio:.09,episcopal:.105,circo:.145,frutuoso:.095,santiago:.206};
export function placesFor(world){
  return records.map(([id,name,category,x,z,tx,tz,info])=>{
    const point=world.openAt(x,z,.58);
    if(world.water(point.x,point.z)){
      for(let d=2;d<=38;d+=2){
        let found=false;
        for(let i=0;i<16;i++){
          let X=x+Math.sin(i*Math.PI/8)*d,Z=z+Math.cos(i*Math.PI/8)*d;
          if(!world.water(X,Z)&&!world.blocked(X,Z,.61)){
            point.x=X;point.z=Z;found=true;break;
          }
        }
        if(found)break;
      }
    }
    return {id,name,category,...point,tx,tz,info,...(id==='via'?{level:0}:{}),pitch:pitches[id]||.008,a:heading(tx-point.x,tz-point.z)};
  });
}
export function district(x,z,world) {
  if(world?.region==='tecmaia')return 'TecMaia · Moreira';
  // Keep the familiar neighbourhood and hill names within the civil
  // parishes. Elsewhere use the mapped parish containing the current point.
  if(dist2(x,z,3927,-510)<394**2)return 'Bom Jesus';
  if(dist2(x,z,4612,913)<494**2)return 'Sameiro';
  if(dist2(x,z,3126,3115)<467**2)return 'Falperra';
  if(x>-370&&x<392&&z>-221&&z<262)return 'Centro Histórico';
  for(let d of world?.districts||[]){
    if(x<d.minX||x>d.maxX||z<d.minZ||z>d.maxZ||!inside(x,z,d.rings))continue;
    if(d.name==='São José de São Lázaro e São João do Souto')return z>89?'São José de São Lázaro':'São João do Souto';
    if(d.name==='Maximinos, Sé e Cividade')return x<-445?'Maximinos':z>210?'Cividade':'Sé';
    if(d.name==='Real, Dume e Semelhe')return z<-1530?'Dume':x<-2610?'Semelhe':'Real';
    if(d.name==='Nogueira, Fraião e Lamaçães')return z<1269?'Lamaçães':x<1670?'Nogueira':'Fraião';
    return d.name;
  }
  if(x>3470&&z<-170)return 'Bom Jesus';
  if(x>4070&&z<1720)return 'Sameiro';
  if(x<-2600&&z>5000)return z>6220?'Tebosa':'Priscos';
  if(x<-3480&&z<300)return 'Tibães';
  if(x>2170&&z>2200)return 'Falperra';
  if(z<-4560&&x<-2000)return 'Merelim';
  if(z<-3420)return 'Palmeira';
  if(z>4420)return 'Lamas';
  if(z<-1100&&x>1160)return x>2130?'Gualtar':'São Victor';
  if(x>1800&&z>390)return 'Lamaçães';
  if(x>1430)return x<1890?'São Victor':'Gualtar';
  if(z<-1300&&x<80)return 'Dume';
  if(z<-580&&x<-540)return 'Real';
  if(z<-376&&x<510)return 'São Vicente';
  if(z>2130)return 'Nogueira';
  if(z>745&&x>326)return 'São José de São Lázaro';
  if(x<-496)return 'Maximinos';
  if(x>600)return 'São Victor';
  if(z>298)return 'Cividade';
  return 'Centro Histórico';
}

