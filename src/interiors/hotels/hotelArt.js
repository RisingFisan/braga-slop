import {tint} from '../../render/geometry.js';
import {frame,ivory,panorama} from '../interiorObjects.js';

// Four small screenprints for the hotel walls. Each print is made once
// per group, then scaled to suit the frame in a corridor or bedroom.
function arch(g,c){
  const [ink,mid,light,face,ochre]=c;
  // Arco da Porta Nova, looking along the old town towards Rua do Souto.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const u=s*(.927-.137*i),h=.676-i*.055;
      g.panel(u,-.079,.023+i*.002,.161,h,i%2?light:ochre);
      for(let j=0;j<3;j++)g.panel(u,.133-j*.149,.035,.063,.097,mid);
      g.panel(u,.5*h-.094,.041,.197,.038,ink);
    }
    const a=s*.372;
    g.panel(a,-.117,.045,.276,.566,face);
    g.panel(a,-.091,.052,.134,.481,light);
    g.panel(a,-.423,.059,.298,.123,mid);
    g.panel(a,.135,.057,.301,.058,mid);
    g.panel(a,.282,.055,.086,.188,ink);
    g.beam([s*.52,.14,.064],[s*.07,.328,.064],.056,.012,ink);
    g.ell(a,.377,.053,.045,.049,.004,ochre,8,4);
    g.beam([s*.421,-.472,.046],[s*.158,-.203,.048],.021,.008,mid);
  }
  g.panel(0,.141,.04,.983,.217,face);
  g.arc(0,-.045,.076,.231,.083,.01,ink,13,.258);
  g.arc(0,-.046,.078,.238,.023,.009,light,13,.279);
  for(const s of [-1,1])g.panel(.247*s,-.212,.079,.029,.388,ink);
  g.tri([-.409,.206,.051],[.409,.206,.051],[0,.367,.051],face);
  g.panel(0,.255,.073,.162,.148,mid);
  g.ell(0,.366,.066,.059,.09,.009,face,8,4);
  g.panel(0,.454,.057,.028,.096,ink);
  g.panel(0,.478,.058,.094,.023,ink);
}

function bridge(g,c){
  const [ink,mid,light,face,ochre]=c;
  // The cutwaters and receding stone arches over the Cávado at Prado.
  g.panel(0,-.314,.035,1.944,.391,mid);
  for(let i=0;i<5;i++){
    const x=(i-2)*.411;
    g.arc(x,-.205,.052,.143,.072,.016,light,12,.181);
    g.arc(x,-.205,.044,.124,.053,.016,ink,12,.162);
    g.tri([x-.199,-.182,.05],[x+.199,-.174,.05],[x,.007,.05],mid);
    g.panel(x,-.249,.055,.218,.019,face);
    g.panel(x-.048,-.349,.055,.19,.018,light);
    g.panel(x-.021,-.408,.055,.113,.017,light);
    if(i===4)continue;
    g.panel(x+.207,-.093,.052,.127,.258,light);
    g.tri([x+.124,-.207,.067],[x+.292,-.207,.067],[x+.207,.018,.067],ochre);
  }
  g.panel(0,.043,.061,1.948,.098,light);
  g.panel(0,.093,.069,1.946,.027,ink);
  for(let i=0;i<7;i++){
    const x=.074*i-.888,n=.172+.067*Math.sin(i*2.7);
    g.ell(x,.124+n*.48,.039,.043,n*.638,.014,i%2?mid:ink,7,3);
  }
  g.panel(.426,.226,.041,.347,.217,face);
  g.tri([.222,.329,.046],[.633,.329,.046],[.411,.423,.046],ochre);
  for(const s of [-1,1])g.panel(.426+s*.078,.244,.056,.046,.078,ink);
}

function tower(g,c){
  const [ink,mid,light,face,ochre]=c;
  // Torre de Menagem rising above terracotta roofs.
  g.panel(.04,.053,.029,.403,.715,light);
  g.panel(.172,.073,.034,.127,.65,mid);
  for(let i=0;i<5;i++)g.panel(-.136+i*.091,.417,.038,.058,.073,i===4?mid:light);
  for(let i=0;i<3;i++)g.panel(-.026,.298-i*.156,.038,.038,.071,ink);
  g.panel(.036,.361,.042,.437,.035,ink);
  for(let i=0;i<7;i++){
    const x=(i-3)*.286,y=-.09+.057*Math.cos(i*1.521);
    g.panel(x,y-.176,.052,.295,.391,i%2?face:light);
    g.tri([x-.171,y,.057],[x+.173,y,.057],[x-.014,y+.101,.057],i%2?mid:ochre);
    for(const s of [-1,1])g.panel(x+s*.067,y-.081,.061,.044,.076,ink);
    g.panel(x,y-.246,.062,.083,.124,ink);
  }
  g.panel(0,-.426,.073,1.949,.101,mid);
}

function garden(g,c){
  const [ink,mid,light,face,ochre]=c;
  // Jardim de Santa Bárbara, including the arches behind its parterres.
  for(let j=0;j<5;j++){
    const x=(j-2)*.366;
    g.arc(x,.024,.051,.157,.041,.02,light,11,.204);
    g.panel(x-.181,.005,.056,.053,.234,light);
    g.panel(x+.181,.005,.056,.053,.235,light);
    g.ell(x,-.074,.061,.179,.104,.014,mid,7,4);
    for(let i=0;i<5;i++){
      const p=x-.117+i*.061;
      g.ell(p,-.066+.032*Math.sin(i*7.55),.072,.022,.042,.012,i%2?ochre:face,6,3);
    }
  }
  g.panel(0,-.29,.062,1.923,.254,ink);
  for(const s of [-1,1]){
    g.beam([s*.59,-.442,.079],[0,-.209,.079],.064,.023,face);
    g.beam([s*.86,-.439,.079],[s*.282,-.221,.079],.036,.016,ochre);
  }
  g.panel(0,.044,.088,.048,.464,light);
  g.ell(0,.356,.086,.055,.064,.013,face,8,4);
  g.ell(0,.219,.087,.082,.117,.013,face,8,4);
  g.panel(0,.087,.093,.418,.051,light);
  g.panel(0,-.137,.093,.571,.069,light);
}

export function painting(b,x,y,z,w,h,q,key){
  if(key===0){panorama(b,x,y,z,w,h,q);return}
  b.copy('print'+key,x,y,z,0,g=>{
    const c=q.tile?[0x143d67,0x36668a,0x82acc2,0xf6f2dd,0xd18d46]:
      [0x232e38,0x395657,0x89a69a,0xffedc8,0xc35333];
    const sky=q.tile?0xd7e9ef:0xf3d3a6;
    g.box(0,0,0,2,1.116,.046,ivory);
    g.panel(0,0,.026,1.938,1.039,sky);
    g.ell(key%2?-.59:.64,.268,.03,.146,.146,.008,q.tile?ivory:0xf3a242,13,5);
    g.poly([[-.969,-.182],[-.969,.041],[-.702,.154],[-.467,.092],[-.118,.17],
      [.224,.105],[.598,.156],[.965,.083],[.965,-.182]],.033,0,tint(c[2],.861));
    g.panel(0,-.325,.034,1.939,.379,tint(c[2],1.061));
    [null,arch,bridge,tower,garden][key](g,c);
    if(q.tile){
      for(let i=-5;i<=5;i++)g.panel(i/6,0,.107,.002,1.033,0x7d8f9b);
      for(let i=-3;i<=3;i++)g.panel(0,i/6,.107,1.929,.002,0x7d8f9b);
    }
    frame(g,0,0,.06,2,1.113,q.trim,.067,.154);
    frame(g,0,0,.139,1.909,1.016,q.metal,.018,.016);
  },w*.5,h/1.125,1);
}

