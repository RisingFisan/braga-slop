// Common fittings for the two frontages of Avenida Imaculada Conceição.
// Dimensions in metres. The edge index is an offset in the packed ring, the
// same convention as the interactive shops. Local +Z points into the street.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {tint} from '../../render/geometry.js';

export const ink=0x303a41,calc=0xf5f0e2,granite=0xaaa597,slate=0x40464b;
export const sides=[-1,1];

export function mount(w,key,floors,height,roof,render){
  // Auxiliary outlines without a way ID are identified by their survey centre
  // so edits elsewhere in city.json cannot reassign a frontage to another plot.
  let h;
  if(Array.isArray(key)){
    const [x,z]=key;
    for(const q of w.buildings.query(x,z,1))
      if(!q.id&&Math.hypot(x-q.x,z-q.z)<.15){h=q;break}
  }else h=w.byId.get(key);
  if(!h||h.special)return;
  if(floors)h.floors=floors;
  if(height){
    h.height=height;
    for(const c of w.colliders.query(h.x,h.z,1))if(c.rings===h.rings)c.height=height;
  }
  if(roof!=null)h.roof=roof;
  h.exteriorModel=render;
  return h;
}

export function sidesOf(b,h,draw){
  for(const [inner,r] of h.rings.entries()){
    for(let i=0,k=r.length-2;i<r.length;k=i,i+=2){
      const U=r[k]-r[i],V=r[k+1]-r[i+1],d=Math.hypot(U,V);
      if(d<.1)continue;
      const x=r[i]+U*.5,z=r[i+1]+V*.5;
      b.in(x,h.ground,z,Math.atan2(V,U),()=>draw(d,i,x,z,inner));
    }
  }
}

export function ground(b,w,x,z=0){
  return w.floor(b.oX+x*b.cs-z*b.sn,b.oZ+x*b.sn+z*b.cs,null)-b.oY;
}

// Thin rails and window lights use two-sided panels. Keep the thicker top
// rail and the posts solid when the viewer walks right along the façade.
export function rail(b,x,y,z,width,height,detail,col=ink,pattern=0){
  if(width<.28)return;
  const half=width*.5;
  if(detail<2){
    b.panel(x,y+height,z,width,.083,col);
    if(detail)b.panel(x,y+.153,z,width,.099,col);
    return;
  }
  b.box(x,y+height,z,width+.046,.062,.083,col);
  b.panel(x,y+.124,z,width,.046,col);
  const bays=Math.max(1,Math.round(width/1.49));
  for(let i=0;i<=bays;i++){
    const u=x-half+i*width/bays;
    if(detail<3)b.panel(u,y+height*.5,z,.055,height,col);
    else b.box(u,y+height*.5,z,.05,height,.056,col);
  }
  if(pattern===1){
    for(let i=0;i<4;i++)b.panel(x,y+.18+(height-.23)*(i+.5)/4,z,width,.029,col);
  }else if(pattern===2){
    for(let i=0;i<bays;i++)b.panel(x+(i+.5-bays*.5)*width/bays,y+height*.49,z-.018,width/bays-.061,height-.122,0x829ea4,S.glass);
  }else{
    const n=Math.max(2,Math.floor(width/(detail===3?.147:.246)));
    for(let i=1;i<n;i++)b.panel(x-half+i*width/n,y+height*.56,z,.026,height-.111,col);
    if(detail>2)b.panel(x,y+height-.137,z,width,.025,col);
  }
}

export function rollDoor(b,x,y,z,d,H,col,detail,window=false){
  if(d<.9||H<.75)return;
  b.panel(x,y+H*.497,z,d+.148,H+.11,ink);
  b.panel(x,y+H*.5,z+.013,d-.052,H-.06,col);
  if(detail<1)return;
  for(const s of sides)b.box(x+s*d*.496,y+H*.5,z,d*.023,H+.067,.11,tint(col,.72));
  b.box(x,y+H-.015,z+.056,d+.182,.164,.214,tint(col,.85));
  const n=Math.ceil(H/(detail>2?.124:.29));
  for(let i=1;i<n;i++)b.panel(x,y+H*i/n,z+.027,d-.088,.021,tint(col,.72));
  if(window){
    const c=Math.max(3,Math.floor(d/.766));
    for(let j=0;j<c;j++){
      const u=x+(j+.5-c*.5)*d*.84/c;
      b.panel(u,y+H*.669,z+.044,d*.78/c,.292,ink);
      b.panel(u,y+H*.669,z+.048,d*.78/c-.085,.21,0x627d8b,S.glass);
    }
  }
  if(detail>1)b.box(x,y+.583,z+.061,.238,.052,.076,ink);
}

export function civicNumber(b,x,y,z,number){
  const txt=String(number),W=.104*txt.length+.165;
  b.box(x,y,z,W+.044,.302,.044,0xedece3);
  b.panel(x,y,z+.024,W-.003,.252,0x265578);
  b.panel(x,y,z+.028,W-.039,.221,0xfffcf4);
  words(b,x,y-.009,z+.035,W-.081,.138,txt,0x204763,1);
}

export function shrub(b,x,y,z,rx,ry,col,detail){
  const start=b.tex.length;
  b.ell(x,y,z,rx,ry,rx*.83,j=>tint(col,.67+.117*j),detail>2?8:6,detail>2?5:3,.38);
  b.cutaway(start);
}

export function solar(b,x,y,z,width,depth,cols,rows,detail){
  if(detail===0)return;
  b.box(x,y+.059,z,width+.113,.13,depth+.106,0x6a7276);
  const dx=width/cols,dz=depth/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const u=x+(i+.5-cols*.5)*dx,v=z+(j+.5-rows*.5)*dz,W=dx*.49,D=dz*.473;
    const c=[0x304355,0x314757,0x354858][(i+j)%3];
    b.face([u-W,y+.14,v+D],[u+W,y+.14,v+D],[u+W,y+.251,v-D],[u-W,y+.251,v-D],c);
    if(detail>2)b.face([u-W,y+.25,v-D],[u+W,y+.25,v-D],[u+W,y+.11,v-D],[u-W,y+.11,v-D],0x526372);
  }
}
