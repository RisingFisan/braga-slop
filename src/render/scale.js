// Shared world-space texture scales (metres per atlas repeat). Keeping these
// in one table stops the house, block, frontage and landmark builders from
// drifting apart and changing the apparent stone size between LODs.
export const UV_SCALE=Object.freeze({
  stucco:4,
  tile:1.69,
  ashlar:{u:3.62,v:1.762},
  podium:4.5,
  roof:{u:2.5,v:4.5},
  ridge:4.545,
  flatRoof:4.5,
});
