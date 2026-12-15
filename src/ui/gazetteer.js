import {cityDirectory} from '../world/food.js';
import {heading,distance} from '../core/math.js';

const aliases={
  shuttle:'Minho Center autocarro shuttle ligação Maia',tecmaia:'entrada entrance portaria shuttle Minho Center Braga',
  critical:'Critical Manufacturing CMF Génesis',adidas:'Adidas Global Business Services Matchpoint',
  ipca:'Instituto Politécnico do Cávado e do Ave escola técnica superior profissional',
  fujacal:'EB 1 escola básica centro escolar do Fujacal jardim de infância',
  andresoares:'EB23 EB 2 3 escola básica agrupamento de escolas André Soares',
  aptiv:'Aptiv Delphi fábrica de Braga industria Ferreiros Max Grundig eletrónica',
  confianca:'fabrica confianca sabao perfumaria residencia universitaria estudantes rua nova de santa cruz student residence soap factory',
  muzeu:'Contemporary art gallery dst tribunal campo da vinha former courthouse',
  terceiros:'Igreja dos Terceiros de S. Francisco church largo são francisco',
  blcs:'biblioteca BLCS library Arco Judaico Jewish Arch',
  cegid:'Cegid Primavera BSS Informatica offices escritório empresa',
  bosch:'Bosch building factory electronics Bosch fábrica Blaupunkt industria empresa',
  ferreiros:'Ferreiros apeadeiro estação train station railway comboio CP urbanos do porto',
  vinha:'Praça Conde de Agrolongo Lar Conde de Agrolongo Convento do Salvador Busto de José Francisco Correia Praça Conde de Agrolongo',
  cividade:'skatepark Cividade BMX patins Rua dos Bombeiros Voluntários',
  inl:'International Iberian Nanotechnology Laboratory research centre institute science',
  rodovia:'Rodovia sports park pitches Rio Este basketball volleyball beach tennis',
  radical:'Rodovia skatepark Parque Radical skate climbing wall tennis piscinas municipais swimming pools',
  arco:'Porta Nova Arch New Gate western gate',se:'Braga Cathedral Santa Maria de Braga Tesouro da Sé treasury',
  republica:'Republic Square Praça da República chafariz fountain',bom:'Bom Jesus sanctuary basilica basílica Jesus do Monte',
  stairs:'Bom Jesus stairs stairway staircase Five Senses',funicular:'Bom Jesus funicular lift Tenões',
  sameiro:'Sameiro Sanctuary Marian shrine',garden:'Santa Barbara Garden Palace garden',
  paco:'Archbishops Palace square Chafariz dos Castelos',episcopal:'Paço Episcopal Archbishop Palace Biblioteca Pública Largo do Município',
  municipio:'City Hall town hall Praça do Município',biscainhos:'Biscainhos Palace gardens museum',
  raio:'Palacio do Raio Raio Palace Palácio do Mexicano azulejos blue palace',stadium:'SC Braga Municipal Stadium A Pedreira football quarry',
  circo:'Teatro Circo theatre circus theater',arcada:'Café Vianna Arcades Lapa church',
  keep:'Braga Castle Castelo de Braga Torre Castle Keep',congregados:'Congregados basilica church',
  santa:'Holy Cross Church Largo Carlos Amarante',marcos:'São Marcos Hospital St Marks church',
  coimbras:'Coimbras chapel São João do Souto church',misericordia:'Mercy Church Santa Casa',
  santiago:'Santiago Tower Nossa Senhora da Torre Oratório de Nossa Senhora Porta de Santiago',
  crivos:'Casa das Gelosias crivos house',populo:'Campo da Vinha Praça Conde de Agrolongo church convent',
  vicente:'Saint Vincent Church',victor:'Igreja de São Vítor Victor church',tibaes:'Tibaes Monastery Benedictine',
  frutuoso:'São Frutuoso de Montélios São Francisco Real chapel',lamas:'Lamas dolmen mound monumento megalítico',
  falperra:'Falperra Santa Madalena sanctuary church',ponte:'São João chapel',idolo:'Fountain of the Idol Roman shrine',
  termas:'Alto da Cividade roman baths theatre Bracara Augusta',domus:'Roman house Escola Velha',
  balneario:'pre roman baths estação estação caminho ferro',imaculada:'Espaço Vita Seminário Menor chapel',
  arvore:'Tree of Life Chapel Seminário Conciliar',carmo:'Carmo church Carmelitas',sete:'Seven Fountains aqueduct Sete Fontes',
  guadalupe:'Guadalupe hill chapel',rolao:'Rolão house',caranda:'Carandá Cultural Market school',
  convertidas:'Convertidas Convent',diogo:'Diogo de Sousa archaeology museum',nogueira:'Nogueira da Silva museum',
  pio:'Pius XII museum',imagem:'Image photography museum',traje:'costume museum textile',
  cordofones:'Tebosa string instruments museum',dume:'Dume museum São Martinho de Dume',priscos:'pudding pudim Abade de Priscos',
  central:'Central Avenue gardens',liberdade:'Liberty Avenue flowers',brasileira:'Brasileira coffee shop Rua do Souto',
  brickstore:'Brickstore LEGO brinquedos Rua Doutor Justino Cruz 31 Centro Comercial Santa Bárbara DeGema',
  hortas:'Campo das Hortas fountain jardim chafariz',station:'Braga railway station train comboios caminho de ferro CP Maximinos',
  market:'Municipal Market Praça Mercado da Praça',gnr:'GNR culture music',forum:'Altice Forum Braga exhibition centre concert venue',
  bandstand:'Parque da Ponte gardens bandstand São João do Souto',island:'Parque da Ponte lake bridges island parque infantil estufa ludoteca anfiteatro',
  ecovia:'Este River footbridge cycling bridge ciclovia',via:'Túnel da Avenida da Liberdade Liberty tunnel Circular Norte Conde de Agrolongo Avenida Central',
  park:'Parque da Ponte park lake',primeiro:'Estádio Primeiro de Maio 1 de Maio stadium football track',
  campus:'UM UMinho Universidade Minho University of Minho Gualtar campus',bragaparque:'Braga Parque shopping mall centro comercial',
  sademiranda:'Liceu Nacional colegio school schools high school secondary public ES Sá Miranda ESSM',
  amarante:'ESCA public high school schools secondary Rua Restauração',
  maria:'D Maria II D Maria 2 Dona Maria 2 public high school schools secondary ESDM',
  sampaio:'ESAS public high school schools secondary',
  maximinos:'ESMax public high school schools secondary',
  domdiogo:'CDDS Colégio D Diogo Sousa private high school schools secondary',
  joao:'CJP II Real colégio Joao Paulo 2 private high school schools secondary',
  setejoao:'CJP II Colégio Joao Paulo 2 Polo 7 Fontes school schools',
  conservatorio:'Conservatorio de Braga ESCOLA ARTISTICA music school schools secondary Calouste Gulbenkian artes high school',
  minho:'Minho Center Avenida Robert Smith Continente shopping mall centro comercial',
  bragashopping:'Braga Shopping centro comercial Avenida Central Pingo Doce',
  nova:'Nova Arcada IKEA Braga Continente centro comercial shopping mall Dume Palmeira',
  library:'Biblioteca Geral University of Minho Library Building 4 enfermagem Gualtar',medicine:'Medical school medicine Gualtar UMinho',
  hospital:'Hospital de Braga Hospital Público Public Hospital SNS ULS Braga Urgência',picoto:'Picoto viewpoint miradouro',chica:'Dona Chica castle Dona Francisca Palmeira',
  air:'aeroporto aerodrome airport airfield runway Palmeira',circuit:'Palmeira hot lap motor race track autódromo Vasco Sameiro',
  prado:'Ponte de Prado Prado Bridge Cávado',beach:'Merelim river beach Cávado'
};
export const key=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const featured=[
  ['Avenida Imaculada Conceição','Avenida da Imaculada Conceição Braga',-213,675],
  ['Rua Irmãos Sousa','Rua Irmãos de Sousa Rua dos Irmãos de Sousa',1824,776],
  ['Rua Nova de Santa Cruz','Nova Santa Cruz Gualtar Universidade',1872,-632],
  ['Rua do Sol Nascente','Rua Sol Nascente Ferreiros',-1363,2586],
  ['Rua Cidade do Porto','Rua da Cidade do Porto',-1030,1706]
];
const matches=(q,s)=>q.split(' ').every(t=>s.includes(t));

// Several segments can share a name. Choose a representative midpoint on
// the longest mapped section within the playable boundary.
export class Gazetteer {
  constructor(w,places,lang){
    this.w=w;this.places=places;this.lang=lang;
    this.food=cityDirectory(w,places);
    for(const p of this.food.stops){
      p.shortName=key(p.name);
      p.search=key(p.keywords)+' '+p.shortName.replaceAll(' ','');
    }
    this.streets=new Map();
    const named=new Map();
    const [west,north,east,south]=w.bounds;
    for(const road of w.roads){
      if(!road.name||road.underground||road.kind===0||road.kind>9)continue;
      const feature=featured.findIndex(q=>q[0]===road.name);
      const prefer=featured[feature];
      const path=road.p;
      if(prefer&&prefer[0]==='Avenida Imaculada Conceição'&&path[1]<0)continue;
      if(!named.has(road.name))named.set(road.name,[]);
      named.get(road.name).push(road);
      for(let i=2;i<path.length;i+=2){
        const x=(path[i]+path[i-2])*.5,z=(path[i+1]+path[i-1])*.5;
        if(x<west+6||z<north+6||x>east-6||z>south-6)continue;
        const L=Math.hypot(path[i]-path[i-2],path[i+1]-path[i-1]);
        const old=this.streets.get(road.name);
        const weight=prefer?10000-Math.hypot(x-prefer[2],z-prefer[3])+Math.min(19,L)*.193:L;
        if(L<.7||old?.weight>=weight)continue;
        this.streets.set(road.name,{name:road.name,search:key(road.name),road,x,z,weight,feature,i});
      }
    }
    const used=new Set(places.map(p=>key(p.name)));
    this.streetList=[];
    for(const s of this.streets.values()){
      if(used.has(s.search))continue;
      const {x,z,road,i}=s;
      if(w.water(x,z))continue;
      const point=w.openAt(x,z,.58);
      if(distance(s,point)>12||w.water(point.x,point.z)||w.blocked(point.x,point.z,.4))continue;
      const a=heading(road.p[i]-road.p[i-2],road.p[i+1]-road.p[i-1]);
      this.streetList.push({...point,region:w.region,id:'road-'+this.streetList.length,category:'Street',name:s.name,
        info:'A marked point on this street. Follow the route or travel here on foot.',
        search:s.search,alias:key(featured[s.feature]?.[1]||''),feature:s.feature,
        sections:named.get(s.name),a,pitch:-.032});
    }
    this.streets.clear();
  }
  find(id){
    if(id.startsWith('food-')||id.startsWith('service-'))return this.food.byId.get(id);
    if(id.startsWith('road-'))return this.streetList[+id.slice(5)];
    return this.places.find(p=>p.id===id);
  }
  search(query,origin,group='all'){
    const q=key(query),sort=(a,b)=>distance(a,origin)-distance(b,origin);
    const all=group==='all';
    if(!q&&all)return this.places.slice().sort(sort);
    if(!q&&group==='streets')return this.streetList.slice().sort((a,b)=>
      (a.feature<0?10:a.feature)-(b.feature<0?10:b.feature)||sort(a,b));
    const results=[];
    const packed=q.replaceAll(' ','');
    for(const p of this.food.stops){
      if(!all&&p.group!==group)continue;
      const name=p.shortName,full=p.search;
      const compact=name.replaceAll(' ','');
      if(q&&!matches(q,full)&&!compact.includes(packed))continue;
      const rank=!q?0:name===q||compact===packed?.25:name.startsWith(q)||compact.startsWith(packed)?1.2:
        name.includes(q)||compact.includes(packed)?2.2:matches(q,name)?3.2:q.startsWith(name+' ')?1.05:4.7;
      results.push({p,rank});
    }
    if(all)for(const p of this.places){
      const name=key(p.name);
      const full=key([p.name,p.category,this.lang.text(p.category),aliases[p.id]||''].join(' '));
      if(!matches(q,full))continue;
      const rank=name===q?0:name.startsWith(q)?1:(' '+full+' ').includes(' '+q+' ')?1.12:name.includes(q)?2:matches(q,name)?3:4;
      results.push({p,rank});
    }
    if(group==='streets'||all&&q.length>=3)for(const p of this.streetList){
      if(!matches(q,p.search)&&!matches(q,p.alias))continue;
      const rank=p.search===q||p.alias===q?.05:p.feature>=0?.58:p.search.startsWith(q)?4.5:5;
      results.push({p,rank});
    }
    return results.sort((a,b)=>a.rank-b.rank||sort(a.p,b.p)).map(v=>v.p);
  }
}
