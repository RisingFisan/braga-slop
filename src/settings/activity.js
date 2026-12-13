// Street activity is independent of the graphics preset. It scales the
// ambient vehicle and pedestrian pools, so a quiet device can keep the same
// city detail without the crowd.
export const ACTIVITY_ORDER=['off','quiet','standard','busy'];
export const ACTIVITY_LABELS={
  off:'No activity',
  quiet:'Quiet',
  standard:'Standard',
  busy:'Busy',
};
export const ACTIVITY_FACTOR={off:0,quiet:.4,standard:1,busy:1.5};

export function activityLevel(value){
  return ACTIVITY_ORDER.includes(value)?value:'standard';
}

export function activityFactor(value){
  return ACTIVITY_FACTOR[activityLevel(value)];
}
