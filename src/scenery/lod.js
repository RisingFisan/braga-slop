// Shared feature detail thresholds: the highest pack LOD index that keeps a
// feature. House and block frontages consult the same table so balconies,
// signs and shopfronts fade at matching distances instead of popping between
// neighbouring plots.
export const FEATURE_LOD=Object.freeze({
  balcony:2,
  balconyFull:0,
  shopSign:1,
  shopDoor:2,
  roofProps:0,
});
