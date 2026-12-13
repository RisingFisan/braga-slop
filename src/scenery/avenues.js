import {inCentre} from '../world/spatial.js';
import {S} from '../render/surfaces.js';
import {rng,hash,choose,clamp,dist2,dSegment2} from '../core/math.js';

// Frontage families are art direction for adjoining blocks. The actual
// footprints, road centre lines, levels and tagged colours come from the map.
const styles={
  souto: {old:true,shop:.93,tile:.363,wood:0x374846,wall:[0xffefd9,0xc0d2cf,0xffefbf,0xe9bc89,0xe9d5bd],classic:true,side:.04},
  raia: {old:true,shop:.71,tile:.37,wood:0x573f34,wall:[0xf9ead2,0xf7deab,0xe9ba86,0xeebc74,0xcfd9d4,0xfbead4],classic:true,side:.04},
  chao: {old:true,shop:.62,tile:.31,wood:0x3b5848,wall:[0xf8ebd1,0xeca44b,0xf2bc73,0xecddb7,0xf3dbbe,0xe58a60],classic:true,side:.11},
  marcos: {old:true,shop:.74,tile:.265,wood:0x3e534f,wall:[0xe8c5a1,0xf4dec0,0xecd8bc,0xfaf0dc,0xc1d5d2],classic:true,side:.112},
  central:{old:true,shop:.64,tile:.18,wood:0x435548,wall:[0xf6e9d8,0xe59a81,0xd18c84,0xebd2a4,0xe4ccac,0xe9e9de],classic:true,side:.12},
  raio:{old:true,shop:.43,tile:.4,wood:0x354a53,wall:[0xddd2bb,0xf3d7ae,0xe4e1cc,0xf8da93,0xe9e1d3],classic:true,side:.105},
  liberdade:{shop:.87,tile:.21,wood:0x384950,wall:[0xf4e8d1,0xe1b496,0xe8d6bf,0xf9f1da,0xe7e2da],trees:9.66,size:1.41,side:.2,shade:0x806454},
  janeiro:{shop:.58,tile:.17,wood:0x435246,wall:[0xe7e5df,0xe2ccaa,0xe1cabd,0xc5c9cc,0xf3ede1],trees:10.33,size:1.524,side:.31,shade:0x69757a,parking:true},
  xxi:{shop:.68,wall:[0xdfd5c7,0xeccbb8,0xecebdf,0xf1dfd0,0xdbd6b7],trees:13.6,size:1.16,side:.48,shade:0x724b38},
  imaculada:{shop:.39,wall:[0xe9e5d7,0xecd5ca,0xd1c4b8,0xceb398,0xf6f2e7],trees:14.1,size:1.35,side:.38,shade:0x864332},
  macedo:{shop:.19,wall:[0xead8be,0xd2ccb4,0xc8bcac,0xd6c6b3,0xece7dd],trees:22.3,size:1.29,side:.243,shade:0x705543},
  fragata:{shop:.4,wall:[0xeaeae4,0xd4cac1,0xdacebc,0xf3e7d8],trees:11.2,size:1.21,side:.366,shade:0x996141},
  gualtar:{shop:.46,wall:[0xf6e8df,0xd1c2b7,0xdbd9d3,0xf0f0ec],trees:14.47,size:1.14,side:.34,shade:0x393e42},
  dom:{shop:.54,wall:[0xe6d7ce,0xe0ddd2,0xc8b6a9,0xf4f0e2],trees:12.95,size:1.13,side:.28,shade:0x865348},
  lama:{shop:.47,wall:[0xe9eae3,0xefeeeb,0xe2cfbb,0xd8d7ce,0xd3c2b8],trees:12.57,size:1.104,side:.4,shade:0x464745},
  norton:{shop:.56,wall:[0xd6be98,0xe6d8bc,0xe0cdc4,0xd5d4c7,0xf8f0dd],trees:9.42,size:1.3,side:.25,shade:0x866755},
  comercial:{shop:.49,wall:[0xe9d4c4,0xe9e7dd,0xdcd9c4,0xe8c79c,0xceb29e],trees:17.2,size:1.072,side:.333,shade:0x655643},
  posto:{shop:.34,wall:[0xe9e7dc,0xddc4ba,0xe2dcca,0xe0d4c4],trees:19.2,size:.98,side:.33,shade:0x63554a},
  // Ring roads are motorways, not shopping streets. Keep the wall palette
  // for nearby buildings but leave street trees and shopfronts to the mapped
  // landscape and the buildings that actually face the city.
  circular:{shop:0,wall:[0xdcc4b4,0xd3d9d8,0xe4e1d9,0xd2c7af],trees:0,size:1.47,side:.3,shade:0x815845},
  parque:{shop:.225,wall:[0xe7dfc9,0xdba965,0xf0c9a8,0xefe9d2],trees:14.1,size:1.307,side:.207,shade:0x77523c},
  estrada:{shop:.157,wall:[0xf3ece0,0xe3cebc,0xe5e7db,0xf0e3c9],side:.465,shade:0x4f5352},
};
const keyed=new Map();
function family(type,names){
  for(const name of names.split('|'))keyed.set(name,type);
}
family('souto','Rua do Souto|Rua Dom Diogo de Sousa|Rua dos Capelistas|Rua Francisco Sanches|Rua de São João|Praça da República');
family('raia','Rua de São Victor|Rua de São Vítor|Rua Nova de Santa Cruz|Rua do Carregal|Rua de São Vicente|Rua do Carmo|Rua de Santa Margarida|Rua de Camões|Rua de Guadalupe|Rua dos Biscaínhos|Rua de Santo António|Rua do Anjo|Rua das Flores');
family('chao','Rua dos Chãos|Rua do Carvalhal|Rua de São Sebastião|Rua do Castelo|Praça Conde de Agrolongo|Largo do Paço|Rua Justino Cruz|Largo de São Francisco|Rua de Janes');
family('marcos','Rua de São Marcos|Rua Dom Afonso Henriques|Rua Dom Gonçalo Pereira|Largo de São Paulo|Rua de Santiago|Rua da Misericórdia|Rua dos Cónegos|Rua de São Geraldo|Rua Eça de Queirós');
family('central','Avenida Central|Rua dos Congregados|Largo da Senhora-a-Branca|Avenida 31 de Janeiro (norte)|Campo das Hortas');
family('raio','Rua do Raio|Rua de São Lázaro|Rua de São José|Rua de Sá de Miranda|Rua de São João da Ponte|Largo Carlos Amarante');
family('liberdade','Avenida da Liberdade');
family('janeiro','Avenida 31 de Janeiro');
family('xxi','Avenida João XXI|Avenida Frei Bartolomeu dos Mártires|Rua Frei Bartolomeu dos Mártires');
family('imaculada','Avenida Imaculada Conceição|Rua do Fujacal|Rua de Santa Maria|Rua Conselheiro Lobato');
family('macedo','Avenida António Macedo|Rua dos Falcões|Avenida do Cávado|Avenida de São Martinho|Avenida de Sequeira');
family('fragata','Avenida Padre Júlio Fragata|Avenida Doutor Viriato Amaral Nunes|Avenida Doutora Assunção Vasconcelos Chaves');
family('gualtar','Avenida General Carrilho da Silva Pinto|Avenida de São Bento|Alameda a Sul do Novo Hospital de Braga|Rua da Universidade|Rua do Fojo|Rua da Quinta da Armada|Rua de Barros');
family('dom','Avenida Dom João II|Avenida João Paulo II|Avenida Doutor António Alves Palha|Avenida Conde Dom Henrique');
family('lama','Avenida Robert Smith|Avenida de São Pedro|Avenida de Trezeste|Avenida da República|Avenida da Independência|Avenida Doutor Francisco Pires Gonçalves|Avenida do Fojo|Avenida dos Lusíadas|Rua Doutor José Azevedo Ferreira');
family('norton','Avenida General Norton de Matos|Rua 25 de Abril|Rua da Boavista|Rua do Taxa|Rua de São Martinho|Rua da Igreja Nova');
family('comercial','Rua do Caires|Rua Cidade do Porto|Rua da Feira|Rua Frei José Vilaça|Rua de Maximinos|Rua Andrade Corvo|Rua 5 de Outubro|Rua de Santa Marta');
family('posto','Avenida Barros e Soares|Avenida Olímpica|Avenida Clermont Ferrand|Avenida Alfredo Barros|Avenida de São Tiago|Avenida Dom Eurico Dias Nogueira|Avenida Nossa Senhora da Conceição');
family('circular','Circular Norte de Braga|Circular Sul de Braga|Avenida Miguel Torga|Variante do Cávado|Via do Alto da Vela|Via da Falperra|Avenida Francisco Salgado Zenha|Variante de Real');
family('parque','Estrada de Bom Jesus|Estrada do Bom Jesus|Rua Nossa Senhora do Sameiro|Rua da Encosta da Falperra|Rua de São Martinho de Tibães');
for(let [name,s] of Object.entries(styles))s.id=name;
export function avenue(r,x=0,z=0){
  if(!r)return;
  let key=keyed.get(r.name);
  // Several neighbourhoods have their own Rua do Souto, Rua 25 de Abril, etc.
  if(key&&styles[key].old&&Math.hypot(x-200,z)>1670)key=undefined;
  if(key==='liberdade'&&x>1294||key==='norton'&&Math.hypot(x-150,z)>1967)key=undefined;
  if(key)return styles[key];
  if(r.kind<2||/^EN[ .]?\d/.test(r.name))return styles.estrada;
  if(inCentre(x,z)&&r.kind===6&&r.name)return styles.marcos;
}

export function approach(w,h){
  if(h.approach!==undefined)return h.approach;
  const maxDist=Math.min(67,Math.max(h.maxX-h.minX,h.maxZ-h.minZ)*.53+22);
  let min=Infinity,primary=null;
  for(let s of w.segments.query(h.x,h.z,maxDist)){
    let r=s.road;
    if(r.kind>6||!r.name||r.flags&6||r.track)continue;
    const d2=dSegment2(h.x,h.z,s.ax,s.az,s.bx,s.bz);
    if(d2>=maxDist**2||d2>min*1.35)continue;
    const profile=avenue(r,h.x,h.z);
    const score=d2*(profile?.9:r.kind===3?1.494:1.146);
    if(score>=min)continue;
    primary={road:r,profile,dist:Math.sqrt(d2),angle:s.dir};
    min=score;
  }
  h.approach=primary;
  return primary;
}
export function localStyle(w,h,style,preset,historic){
  const front=approach(w,h),p=front?.profile;
  const r=rng(hash(h.seed,1936));
  if(!preset&&!historic&&h.type!==4&&!h.style){
    const type=p?.id,old=p?.old||type==='liberdade'&&h.z<130;
    if(p){
      style.modern=!old&&(style.modern||!h.centre&&h.floors>=3&&h.size>11);
      style.green=p.wood&&r()>.622?p.wood:style.green;
      style.color=choose(r,p.wall);
      if(!style.modern&&(h.centre||p.old)&&r()<(p.tile||.06)){
        style.tex=r()>.28?S.blue:S.rust;style.color=0xfffdf7;
      }else if(style.tex===S.blue||style.tex===S.rust)style.tex=S.stucco;
      if(p.old){
        style.trim=choose(r,[0xb8a894,0xf6ead6,0xc0b29f,0xe0d4c8,0xc4b49f]);
        style.balconies=r()<.713;style.shutter=r()<.206;
      }
    }
    const useGallery=style.modern&&h.type!==5&&(h.floors>=3&&h.height>8.16||h.type===3&&h.size>17);
    if(useGallery){
      style.gallery=(r()*6)|0;
      style.balconies=false;
      style.shutter=false;
      style.green=choose(r,[0x3a3936,0x5e4d44,0x425252,0x393f44]);
      style.soffit=p?.shade||choose(r,[0x7d6159,0x957664,0x484543,0x4e565b]);
      style.trim=choose(r,[0xedece4,0xf7f7f2,0xeddfcf,0xdedacc,0xcac9c4]);
    }
    style.shop=p&&r()<p.shop?Math.floor(r()*12):h.centre&&style.shop!==-1?style.shop:-1;
    style.generic=true;
    style.awning=h.centre&&r()>.596?r()<.56?1:2:0;
    if(h.type===3)style.shop=-1;
    if(h.exterior?.colour){
      style.tex=S.stucco;style.color=h.exterior.colour;
    }
    if(h.exterior?.material==='brick')style.tex=S.brick;
    if(h.exterior?.material==='stone')style.tex=S.granite;
    if(h.exterior?.roof)style.roof=h.exterior.roof;
  }
  style.address=front;
  return style;
}

