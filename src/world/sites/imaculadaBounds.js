// Shared by the street model and world collision setup. The stone enclosure
// steps back from the gravel footpath on the south side of the former convent.
export const AIROSA_WALL=[
  [-241.41,574.73],[-231.42,632.98],[-205.3,624.9],
  [-177.7,620.1],[-151.47,613.68],[-133.5,608.8],
];
export const HALL={x:-201.84,z:592.26,a:-.17473,width:26.78,depth:43.44};

export function imaculadaBounds(w){
  for(let i=1;i<AIROSA_WALL.length;i++){
    const [x,z]=AIROSA_WALL[i-1],[X,Z]=AIROSA_WALL[i];
    w.solid((x+X)*.5,(z+Z)*.5,Math.hypot(X-x,Z-z)+.07,.612,Math.atan2(Z-z,X-x),i===1?4.8:5.72);
  }
  const {x,z,a,width,depth}=HALL;
  // Open playing surface under the trusses. Collision is limited to the steel
  // columns along its sides so players can pass through at either end.
  for(let i=0;i<7;i++)for(let side of [-1,1]){
    const u=side*(width*.5-.164),v=(i-3)*(depth-.36)/6;
    w.solid(x+u*Math.cos(a)-v*Math.sin(a),z+v*Math.cos(a)+u*Math.sin(a),.291,.353,a,10.94);
  }
  // Granite pedestal in the centre of Praça de Santos da Cunha.
  w.solid(-553.1,849.1,2.45,3.719,.562,12.15);
}
