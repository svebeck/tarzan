// The original upper world is also the coordinate system of its authored
// rooms and scenery. Only translate at the boundary with the live world.
export const depth=96;
export const oldUpperHeight=160;
export const summitRise=80;
export const upperHeight=oldUpperHeight+summitRise;
export function raised<T extends {y:number}>(p:T){
  return {...p,y:p.y+depth};
}
export const deepCamps=[
  {x:90,y:78},{x:174,y:48},{x:258,y:38},{x:305,y:13},
  {x:445,y:66},{x:530,y:26}
];
export const deepBolts=[
  {id:'tidal',x:84.5,y:78,inside:-1},
  {id:'bough',x:142.5,y:108,inside:1},
  {id:'foundry',x:251.5,y:38,inside:1},
  {id:'prison',x:295.5,y:79,inside:-1},
  {id:'return',x:306.5,y:99,inside:1},
  {id:'millrace',x:475.5,y:66,inside:-1},
  {id:'spire',x:604.5,y:104,inside:-1},
  {id:'sluice',x:391.5,y:41,inside:1}
] as const;
export function deepName(x:number,y:number){
  if(x>=153 && x<250 && y<32)return 'Molten Abyss';
  if(x<104)return 'Drowned City';
  if(x<181)return 'Hollow Roots';
  if(x<250)return 'Copper Run';
  if(x>=316 && x<352 && y>33)return 'Royal haulway';
  if(x<352)return y<34 ? 'Molten Abyss' : y<48 && x<270 ? 'Royal foundry' : 'Royal Catacombs';
  if(x<410)return 'Bottomless Shaft';
  if(x<502)return 'Sunken Aqueduct';
  return 'Crystal Spires';
}
