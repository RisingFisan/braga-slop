// Retain the rig's animated opacity and soft alpha mask. Fixed RGB or fog
// blended over night paving can add light instead of subtracting it.
export function contactShadow(actor){
  const {material}=actor.shadow
  material.color.setHex(0)
  material.fog=false
}
