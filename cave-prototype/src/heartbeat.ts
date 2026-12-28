// The buried court and the shells in the mine answer in the same rhythm.
export const vaultBeats=[0,.24,.48] as const;
export const crownBeats=vaultBeats.map(offset=>1.84+offset);
export const shellBeats=vaultBeats.map(offset=>.52+offset);
export const crownSeconds=4.2;

export function knockBeats(before:number,now:number,times:readonly number[],play:(index:number)=>void){
  times.forEach((at,index)=>{
    if(before<at && now>=at)play(index);
  });
}

// Keep each cut lit once struck and let the last pulse settle.
export function resonance(age:number){
  let count=0,pulse=0;
  for(const beat of vaultBeats){
    const t=age-beat;
    if(t< -1e-8)break;
    count++;
    pulse=Math.max(0,1-Math.max(0,t)/.38)**2;
  }
  return {count,pulse};
}
