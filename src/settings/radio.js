const recording=(isrc,title)=>({file:isrc,title,artist:'Kevin MacLeod'});
const original=title=>({file:title,title,artist:'Braga Open City'});

export const stations=[
  {id:'off',name:'Off',tracks:[]},
  {id:'classical',name:'Sé · Classical',tracks:[
    recording('USUAN1100533','Divertimento K131'),
    recording('USUAN1100689','Prelude in C (BWV 846)'),original('Valsa do Jardim'),
    recording('USUAN1100298','Cello Suite #1 in G - Prelude'),
    recording('USUAN1100787','Gymnopedie No. 1'),original('Prelúdio da Chuva'),
    recording('USUAN1200070','Egmont Overture Finale')
  ]},
  {id:'pop',name:'Sol · Pop',tracks:[
    recording('USUAN1900001','Glitter Blast'),
    recording('USUAN1400037','Carefree'),original('Limonada'),
    recording('USUAN1400054','Life of Riley'),
    recording('USUAN1400011','Monkeys Spinning Monkeys'),original('Sábado na Praça'),
    recording('USUAN1100474','Funkorama')
  ]},
  {id:'lofi',name:'Névoa · Lo-fi',tracks:[
    recording('USUAN1600048','Chill Wave'),
    recording('USUAN1800019','Dream Catcher'),original('Último Autocarro'),
    recording('USUAN1600028','Chillin Hard'),
    recording('USUAN1500078','Suave Standpipe'),original('Vidro Azul'),
    recording('USUAN1100375','Chill')
  ]},
  {id:'jazz',name:'Vinha · Jazz',tracks:[
    recording('USUAN1900056','Night in Venice'),
    recording('USUAN1200103','Sidewalk Shade'),
    recording('USUAN1100128','Off to Osaka'),
    recording('USUAN1700075','Deuces'),
    recording('USUAN1100080','Shades of Spring')
  ]},
  {id:'rock',name:'Pedreira · Rock',tracks:[
    recording('USUAN1300028','Exhilarate'),
    recording('USUAN1100279','Cool Rock'),
    recording('USUAN1100221','Gearhead'),
    recording('USUAN1100262','Delay Rock'),
    recording('USUAN1100629','Noise Attack')
  ]},
  {id:'strings',name:'Luar · Slow strings',tracks:[
    recording('USUAN1100074','Simple Duet'),
    recording('USUAN1300004','String Impromptu Number 1'),
    recording('USUAN1400035','Water Lily'),
    recording('USUAN1300039','Lost Frontier'),
    recording('USUAN1100408','Stages of Grief')
  ]}
];

export function nextStation(id){
  return stations[(stations.findIndex(s=>s.id===id)+1)%stations.length];
}
