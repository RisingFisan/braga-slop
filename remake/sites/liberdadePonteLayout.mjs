// Snapshot road anchors and the original Liberdade local frame. Edge profiles,
// the outward hedge adjustment and the entrance transition are inferred.

export const liberdadePonteBounds=Object.freeze({left:384,right:576,top:672,bottom:960})

export const avenueFrame=Object.freeze({
  cs:.913721,sn:.406361,axis:-Math.atan2(.406361,.913721),
  xy(u,t){return [229.74+this.cs*u+this.sn*t,this.cs*t-this.sn*u]}
})

export const edgeStyles=Object.freeze({
  avenue:Object.freeze({height:.055,width:.14,gap:.02,colour:0xb3a58c}),
  park:Object.freeze({height:.022,width:.12,gap:.02,colour:0xa89a82})
})

export const liberdadePontePaths=Object.freeze([
  {id:14846,width:1.8,p:[520.6,701.8,523.3,702.9,525.9,705.6,541.6,737.9,548.5,752.6],
    edge:{style:'avenue',sides:[1]}},
  {id:14848,width:1.8,p:[548.5,752.6,553.9,765.8,556.1,771.2]},
  {id:14847,width:1.8,p:[556.1,771.2,562,785.4],edge:{style:'avenue',sides:[1]}},
  {id:16767,width:1.8,p:[562,785.4,562.2,788.3]},
  {id:16804,width:1.8,p:[566.4,800.2,565.2,796.6]},
  {id:16669,width:1.8,p:[554.3,803.4,563.1,799.9,566.4,800.2,570.2,804.3,572.1,811.3,575.4,822]},
  {id:9603,width:1.5,p:[554.3,803.4,550.7,810.5,541.2,829.8,528,857.7],
    edge:{style:'park',sides:[1,-1]}},
  // The short kind-9 segment already has paving in the streamed road layer.
  {id:16770,width:1.8,p:[528,857.7,527,859.9],edge:{style:'park',sides:[1,-1]}},
  {id:16769,width:1.5,p:[527,859.9,523.1,868.1],edge:{style:'park',sides:[1,-1]}},
  {id:9123,width:1.5,p:[505.5,893.3,514,873.7,523.1,868.1,532.5,879.8,530.5,884.7,524.1,900.1],
    edge:{style:'park',sides:[1,-1]}},
  {id:9122,width:1.5,p:[524.1,900.1,517.2,900.7,509.5,897.7,505.5,893.3],
    edge:{style:'park',sides:[1,-1]}},
  {id:9121,width:1.5,p:[524.1,900.1,518.3,910.7,516,918.3,514.7,922.1,514,924.1,513.4,925.9],
    edge:{style:'park',sides:[1,-1]}},
  {id:16771,width:1.5,p:[513.4,925.9,512.4,928.5,508.9,937,505.3,943.2],
    edge:{style:'park',sides:[1,-1]}},
  {id:7895,width:1.5,p:[505.3,943.2,499.4,946,494.8,946.2,488.2,946.6,481.1,944.8,477.6,938.9,479.4,930.1],
    edge:{style:'park',sides:[1,-1]}},
  {id:7894,width:1.5,p:[413.3,868.9,414.1,870.4,416.1,873,420.9,877.8,423.8,879.5,
    431.5,887.7,435.1,893,436.2,902.4,431.3,917.1,442.4,922.2,448.8,924.5,466.4,929.7,
    479.4,930.1,480,921.3,486.4,910.7,495.3,904.2,505.5,893.3],
    edge:{style:'park',sides:[1,-1],from:12,to:16}}
])

export const liberdadePonteWalkingRoute=Object.freeze([520.6,701.8,523.3,702.9,525.9,705.6,
  541.6,737.9,548.5,752.6,553.9,765.8,556.1,771.2,562,785.4,562.2,788.3,563.9,793.6,
  565.2,796.6,566.4,800.2,563.1,799.9,554.3,803.4,550.7,810.5,541.2,829.8,528,857.7,
  527,859.9,523.1,868.1,532.5,879.8,530.5,884.7,524.1,900.1,518.3,910.7,516,918.3,
  514.7,922.1,514,924.1,513.4,925.9,512.4,928.5,508.9,937,505.3,943.2,499.4,946,494.8,946.2])

export const liberdadePonteAlternateRoute=Object.freeze([523.1,868.1,514,873.7,505.5,893.3,
  495.3,904.2,486.4,910.7,480,921.3,479.4,930.1,477.6,938.9,481.1,944.8,488.2,946.6,494.8,946.2])

// Junction and crossing openings are explicit; ordinary path joins stay continuous.
export const liberdadePonteOpenings=Object.freeze([
  {x:520.6,z:701.8,r:1.4},{x:548.5,z:752.6,r:2},
  {x:556.1,z:771.2,r:2},{x:562,z:785.4,r:1.8},
  {x:563.9,z:793.6,r:3},{x:554.3,z:803.4,r:2.2},
  {x:523.1,z:868.1,r:1.8},{x:524.1,z:900.1,r:1.8},
  {x:505.5,z:893.3,r:1.8},{x:479.4,z:930.1,r:1.8},
  {x:505.3,z:943.2,r:2},{x:494.8,z:946.2,r:2.2}
])

export const liberdadePonteHedges=Object.freeze(Array.from({length:19},(_,i)=>{
  const t=766.8+i*2.138,originalU=-17.66-.03*(t-766),u=originalU-.55
  const [x,z]=avenueFrame.xy(u,t)
  return Object.freeze({i,t,u,originalU,x,z,width:1.023,height:1.018,depth:2.184})
}))

export const liberdadePonteLamps=Object.freeze([[6.774,751.4],[6.713,804.3]].map(([u,t])=>{
  const [x,z]=avenueFrame.xy(u,t)
  return Object.freeze({u,t,x,z,side:Math.sign(u)})
}))
