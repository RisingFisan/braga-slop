import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {Batch} from '../src/render/geometry.js';
import {house} from '../src/scenery/houses.js';
import {railLines} from '../src/world/sites/rail.js';
import {dSegment2,mix} from '../src/core/math.js';
import {S} from '../src/render/surfaces.js';
import {ecoponto} from '../src/streets/franciscoMendes.js';

setupLandmarks(w);
storefronts(w);
for(const [name,fronts,lanes] of [
  ['Rua Cidade do Porto',[163831952,1257535466,588762218,588762221,158910704],61],
  ['Rua Irmãos Sousa',[179320994,179321098,179321099,179321129,179321130,179321421,179456596],5]
]){
  const roads=w.roads.filter(r=>r.name===name);
  test(name+' retains its lane layout, usable centrelines and bespoke buildings at every detail level',()=>{
    assert.ok(roads.filter(r=>r.laneMarkings).length>=lanes);
    for(const r of roads){
      const p=r.p;
      for(let i=2;i<p.length;i+=2){
        const n=Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/.3);
        for(let j=0;j<=n;j++){
          const x=mix(p[i-2],p[i],j/n),z=mix(p[i-1],p[i+1],j/n);
          assert.ok(!w.blocked(x,z,.85),name+' blocked on '+r.index+' at '+x+', '+z);
        }
      }
    }
    const modelled=w.allBuildings.filter(h=>h.block&&roads.some(r=>{
      for(let i=2;i<r.p.length;i+=2){
        if(dSegment2(h.x,h.z,r.p[i-2],r.p[i-1],r.p[i],r.p[i+1])<47**2)return true;
      }
    }));
    assert.ok(modelled.length>=(lanes>6?120:12),modelled.length+' near '+name);
    for(const id of fronts){
      const h=w.byId.get(id);
      assert.ok(h.block&&h.exteriorModel&&!h.special);
      for(let level=0;level<4;level++){
        const b=new Batch();
        h.exteriorModel(b,w,h,level,false,false,house);
        assert.ok(b.index.length>0&&b.index.length%3===0,id+' detail '+level);
        assert.ok(b.index.every(v=>Number.isInteger(v)&&v>=0&&v<b.tex.length));
        assert.equal(b.p.length,b.tex.length*3);
        assert.equal(b.uv.length,b.tex.length*2);
        for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite));
      }
    }
  });
}

test('the 24 mapped covered ways retain level pavements and open ground-floor passages',()=>{
  const ids=new Set([468956666,1364378514,1364378516,1462712819,1464067685,1464067704,
    1469621058,1473971765,1176388892,1462454983,1206156982,1301308825,1301308832,1301308837,
    1301308840,1301308850,1301308857,1301308860,1301308882,1301308917,
    1189418013,1303521398,1302509213,1302509215]);
  for(const r of w.roads){
    if(!ids.delete(r.meta?.[0]))continue;
    assert.ok(r.underDeck&&!r.underground,r.index);
    for(let i=2;i<r.p.length;i+=2){
      const n=Math.ceil(Math.hypot(r.p[i]-r.p[i-2],r.p[i+1]-r.p[i-1])/.19);
      for(let j=0;j<=n;j++){
        const x=mix(r.p[i-2],r.p[i],j/n),z=mix(r.p[i-1],r.p[i+1],j/n);
        assert.equal(w.blocked(x,z,.308),false,r.index+' at '+x+', '+z);
        assert.ok(!w.infra.openCut(x,z),r.index);
      }
    }
  }
  assert.equal(ids.size,0);
});

test('both Ferreiros tracks have continuous grades and headroom under the road bridges',()=>{
  const lines=railLines(w);
  assert.equal(lines.length,2);
  for(const line of lines){
    assert.ok(line.braga-line.ferreiros>2000);
    const start=line.at(line.ferreiros),end=line.at(line.braga);
    assert.ok(start.z>2000&&end.z<500);
    let crossings=0;
    for(let i=1;i<line.points.length;i++){
      const a=line.points[i-1],p=line.points[i];
      assert.ok(Math.abs(a.h-p.h)/(p.s-a.s)<.044);
      const high=w.infra.ceiling(p.x,p.z,null,p.h);
      if(!Number.isFinite(high))continue;
      crossings++;
      assert.ok(high-p.h>4.25,'clearance '+(high-p.h)+' at '+p.s);
    }
    assert.ok(crossings>10);
  }
});

test('Rua Francisco Mendes and surrounding Lamaçães blocks build cleanly across all detail levels without infill overlaps',()=>{
  const ids=[178539763,179321419,179321422,179321428,179321536,179321425,
    178313003,178313016,155131342,1585093945,178539410,178539411,178539412,178539765];
  for(const id of ids){
    const h=w.byId.get(id);
    assert.ok(h&&h.block&&h.exteriorModel&&!h.special,'missing block '+id);
    for(let level=0;level<4;level++){
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false,house);
      assert.ok(b.index.length>0&&b.index.length%3===0,id+' detail '+level);
      assert.ok(b.index.every(v=>Number.isInteger(v)&&v>=0&&v<b.tex.length));
      for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite));
    }
  }
  for(const name of ['Rua Francisco Mendes','Rua Doutor Egídio Guimarães','Rua Luís Manuel da Silva','Rua Engenheiro Villalobos','Praceta Sebastião Alba']){
    const roads=w.roads.filter(r=>r.name===name);
    assert.ok(roads.length>0,name);
    for(const r of roads){
      const p=r.p;
      for(let i=2;i<p.length;i+=2){
        const n=Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/.4);
        for(let j=0;j<=n;j++){
          const x=mix(p[i-2],p[i],j/n),z=mix(p[i-1],p[i+1],j/n);
          assert.ok(!w.blocked(x,z,.8),name+' blocked on '+r.index+' at '+x+', '+z);
        }
      }
    }
  }
  // Ensure overlapping infill slivers along Rua Francisco Mendes & neighbours stay suppressed.
  for(const [x,z] of [[1914.80,653.30],[1961.40,753.25],[2002.50,589.25],[2062.50,658.05],[2067.70,613.25],[2118.40,635.95]]){
    const h=w.allBuildings.find(q=>!q.id&&Math.abs(q.x-x)<.1&&Math.abs(q.z-z)<.1);
    assert.ok(h&&h.special&&h.height===0,'unsuppressed sliver at '+x+','+z);
  }
});

test('Lamaçães facades never put window glass or roller blinds above the roofline',()=>{
  // Regression: 179321428's south gable looped one floor too many and its
  // shutters floated above the parapet in the Praceta Sebastião Alba view.
  const winTex=new Set([S.glass,S.blind,S.window]);
  for(const id of [179321421,179321422,179321428]){
    const h=w.byId.get(id);
    assert.ok(h&&h.exteriorModel,'missing block '+id);
    for(const level of [0,1]){
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false,house);
      const roofY=h.ground+h.height;
      for(let i=0;i<b.tex.length;i++){
        if(!winTex.has(b.tex[i]&127))continue;
        const y=b.p[i*3+1];
        assert.ok(y<=roofY+.35,id+' level '+level+' window above roofline at y='+y.toFixed(2)+' roof='+roofY.toFixed(2));
      }
    }
  }
});

test('179321428 back elevations have the white stucco, projected curved balconies and glass bay from the 2024 stop',()=>{
  const h=w.byId.get(179321428);
  const b=new Batch();
  h.exteriorModel(b,w,h,0,false,false,house);
  let eastProjected=0,southBay=0,southBayInland=0,southBayCorner=0;
  // East facade plane: through (2003.9,762.2) heading south; outward normal
  // points east. South gable plane: through (2010.1,819.7); normal points south.
  const eN=[.995,-.107],sN=[.104,.995];
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2];
    const dEast=(x-2003.9)*eN[0]+(z-762.2)*eN[1];
    if(dEast>.35&&dEast<1.9&&y>h.ground+3&&y<h.ground+h.height)eastProjected++;
    const dSouth=(x-2010.1)*sN[0]+(z-819.7)*sN[1];
    if(dSouth>.35&&dSouth<2.2&&y>h.ground+1&&y<h.ground+h.height){
      southBay++;
      if(x<2004.5)southBayInland++;
      if(x>2008.0)southBayCorner++;
    }
  }
  assert.ok(eastProjected>150,'east balconies project east of the facade: '+eastProjected+' verts');
  assert.ok(southBay>40,'south glass bay projects south of the gable: '+southBay+' verts');
  // The curved glass bay is set into the gable left of centre, not wrapping
  // the south-east corner (regression from the first back-view build).
  assert.ok(southBayInland>40,'glass bay sits on the inland gable: '+southBayInland+' verts');
  assert.equal(southBayCorner,0,'glass bay must not wrap the south-east corner');
  const railLike=i=>{
    const r=b.c[i*3],g=b.c[i*3+1],bl=b.c[i*3+2];
    return r>.76&&g>.74&&bl>.72&&r-bl<.14&&r-g<.06;
  };
  // Four storeys: ground floor (no balconies) + 3 upper floors with railed
  // balconies. The curved "wall that looks like a balcony" is a closed
  // rooftop screen band above the 3rd floor, carrying no railing/door.
  assert.equal(h.block.floors,4,'179321428 has four storeys');
  const floorY=j=>h.ground+h.block.base+j*h.block.rise+.17;
  let groundProj=0;
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2];
    const dEast=(x-2003.9)*eN[0]+(z-762.2)*eN[1];
    if(dEast>.35&&dEast<1.7&&y>h.ground+.2&&y<h.ground+h.block.base-.05) groundProj++;
  }
  assert.equal(groundProj,0,'ground floor carries no balconies or screens');
  let balconyRows=0;
  for(let j=0;j<h.block.floors-1;j++){
    const fy=floorY(j);
    let n=0,rails=0;
    for(let i=0;i<b.tex.length;i++){
      const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2];
      const dEast=(x-2003.9)*eN[0]+(z-762.2)*eN[1];
      if(dEast>.35&&dEast<1.7&&y>=fy-.1&&y<=fy+1.4){
        n++;
        if(railLike(i))rails++;
      }
    }
    if(n>10&&rails>3)balconyRows++;
  }
  assert.equal(balconyRows,3,'exactly three upper floors with railed balconies');
  const screenBase=h.ground+h.block.base+(h.block.floors-1)*h.block.rise;
  let screenCount=0,screenMax=0,screenRail=0;
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2];
    const dEast=(x-2003.9)*eN[0]+(z-762.2)*eN[1];
    if(dEast>.35&&dEast<1.7&&y>=screenBase-.3&&y<=h.ground+h.height){
      screenCount++;
      screenMax=Math.max(screenMax,y-screenBase);
      if(railLike(i))screenRail++;
    }
  }
  assert.ok(screenCount>20,'rooftop curved screen wall present: '+screenCount+' verts');
  assert.ok(screenMax>1.5&&screenMax<2.3,'screen band sits in the roof parapet (max '+screenMax.toFixed(2)+' m)');
  assert.equal(screenRail,0,'rooftop screen carries no balcony railing');
  // Front (west) facade toward Rua Francisco Mendes: same storey split --
  // 3 charcoal balcony tiers per stack plus a closed charcoal rooftop screen
  // box (no rail/door), and a balcony-free ground floor.
  const wN=[-.995,.107],dWestAt=(x,z)=>(x-1986.7)*wN[0]+(z-764)*wN[1];
  let westGround=0;
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],ow=dWestAt(x,z);
    // >.75 m excludes the ground-floor entrance steps (concrete, ~0.5 m)
    if(ow>.75&&ow<1.6&&y>h.ground+.2&&y<h.ground+h.block.base-.15) westGround++;
  }
  assert.equal(westGround,0,'west ground floor has no projecting balconies');
  let westBalconyRows=0;
  for(let j=0;j<h.block.floors-1;j++){
    const fy=floorY(j);
    let n=0,rails=0;
    for(let i=0;i<b.tex.length;i++){
      const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],ow=dWestAt(x,z);
      if(ow>.3&&ow<1.6&&y>=fy-.1&&y<=fy+1.4){ n++; if(railLike(i))rails++; }
    }
    if(n>10&&rails>3)westBalconyRows++;
  }
  assert.equal(westBalconyRows,3,'three west balconies per stack');
  let westScreen=0,westScreenRail=0;
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],ow=dWestAt(x,z);
    if(ow>.3&&ow<1.6&&y>=screenBase-.3&&y<=h.ground+h.height){
      westScreen++;
      if(railLike(i))westScreenRail++;
    }
  }
  assert.ok(westScreen>15,'west rooftop screen boxes present: '+westScreen+' verts');
  assert.equal(westScreenRail,0,'west rooftop screens carry no balconies/railings');
  // South-west corner loggia: the corner is notched above the ground floor
  // and the balcony walls sit ~1.6 m behind the street facade plane, not
  // flush against it.
  let recessWall=0,recessMinY=Infinity;
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],ow=dWestAt(x,z);
    if(z>817.8&&z<821.35&&ow>-1.75&&ow<-1.45&&y>h.ground+h.block.base-.05&&y<h.ground+h.height){
      recessWall++;
      recessMinY=Math.min(recessMinY,y);
    }
  }
  assert.ok(recessWall>15,'corner loggia has a recessed inner wall ~1.6 m behind the facade: '+recessWall+' verts');
  assert.ok(recessMinY>=h.ground+h.block.base-.1,'corner recess starts above the solid ground floor (min y '+recessMinY.toFixed(2)+')');
});

test('adjoining Francisco Mendes blocks keep the storey counts and finishes from the 2024 references',()=>{
  const expected={179321421:5,179321422:5,179321425:5};
  for(const [id,floors] of Object.entries(expected)){
    const h=w.byId.get(Number(id));
    assert.ok(h?.block,id+' installed');
    assert.equal(h.block.floors,floors,id+' storeys match the reference');
    const predicted=(h.block.base??3.523)+(floors-1)*(h.block.rise??3.022)+(h.block.parapet??.383);
    assert.ok(Math.abs(h.height-predicted)<.02,id+' height follows its storeys');
  }
  // 179321425 is the cream-white block with brown wooden balconies seen
  // through the trees behind the lawn.
  const bg=w.byId.get(179321425).block;
  const lum=c=>((c>>16)&255)+((c>>8)&255)+(c&255);
  assert.ok(lum(bg.wall)>650,'background block has cream-white render');
  assert.ok((bg.balcony>>16)>(bg.balcony&255)+50&&lum(bg.balcony)<560,'background block has brown balconies');
});

test('back-corner ecoponto is a rounded triple cluster with colliders on every added object',()=>{
  const b=new Batch();
  ecoponto(b,w,2014.5,826.5,.03);
  assert.ok(b.index.length>0,'ecoponto cluster built');
  for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite),'ecoponto finite');
  let minX=Infinity,maxX=-Infinity,maxY=-Infinity,minY=Infinity;
  for(let i=0;i<b.tex.length;i++){
    const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2];
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  const span=maxX-minX,height=maxY-minY;
  assert.ok(span>3.4&&span<4.6,'triple cluster span '+span.toFixed(2));
  assert.ok(height>1.7&&height<2.1,'rounded-top height '+height.toFixed(2));
  // Physical colliders: ecoponto, retaining wall, chair, bollards, sign.
  assert.ok(w.blocked(2014.5,826.5,.3),'ecoponto collider');
  assert.ok(w.blocked(2010.2,788.0,.3),'retaining wall collider');
  assert.equal(w.blocked(2017.7,827.2,.25),false,'temporary chair from the 2024 photo must stay gone');
  assert.ok(w.blocked(2023.5,831.8,.2),'zebra bollard collider');
  assert.ok(w.blocked(2018.0,826.2,.2),'kerb bollard by ecoponto collider');
  assert.ok(w.blocked(2019.4,820.2,.2),'sign pole collider');
});

