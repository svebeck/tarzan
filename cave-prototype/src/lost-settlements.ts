import {terrainBox} from './deep-transit.ts';
import type {AuthoredLevel} from './game.ts';
import {Material as M,ridge} from './generator.ts';

// Map labels are discovered at the approach, never at the hidden prize.
export const settlements=[
  {name:'Bellkeeper’s Vault',entry:[45,16],bounds:[24,48,4,18]},
  {name:'Hanging Hamlet',entry:[130,73],bounds:[114,150,49,77]},
  {name:'The Glassworks',entry:[513,12],bounds:[474,514,8,24]}
] as const;
export function settlementAt(x:number,y:number){
  return settlements.find(({bounds:[l,r,b,t]})=>x>=l && x<r && y>=b && y<t);
}
export const settlementGold=[['tolls',29,10,12],['weaver',132,51,6]] as const;
export const glassHeart={id:'heart9',x:479,y:17.8,label:'Heart container'} as const;

export function carveSettlements(level:AuthoredLevel){
  const box=terrainBox(level),{width,water}=level.layout;
  // Follow the channel between the ruined piers, then surface under the
  // sunken arch. Its submerged lintel traps air over the west balcony.
  box(25,4,23,10,M.Stone);
  box(41,14,2,4,M.Foundation);
  box(47,14,2,4,M.Foundation);
  for(let x=43;x<47;x++){
    box(x,14,1,6);
    for(let y=14;y<20;y++)water[x+y*width!]=1;
  }
  ridge([[26,12],[30,15],[34,14],[37,12],[39,9],[42,9],[43,14],[47,14]],(x,top)=>{
    const floor=x<32 ? 10 : x<35 ? 7 : x<40 ? 5 : 6;
    box(x,floor-1,1,1,M.Foundation);
    box(x,floor,1,top-floor);
    for(let y=floor;y<(x>=43 ? top : Math.min(top,10));y++)water[x+y*width!]=1;
  });
  box(38,9,3,2,M.Foundation);

  // A collapsed flue on the far side of the ice run. A low approach
  // opens into a split-level kiln. The glass steps need only a normal jump.
  ridge([[475,20],[479,23],[485,22],[489,19],[493,21],[498,18],[502,15],[505,13],[510,13],[514,16]],(x,top)=>{
    const floor=x<483 ? 17 : x<488 ? 15 : x<493 ? 13 : x<499 ? 11 : 12;
    box(x,floor-2,1,2,x<483 || x>=499 ? M.Foundation : M.Crystal);
    box(x,floor,1,top-floor);
  });
  box(505,13,6,3,M.Foundation);
  box(497,10,2,1,M.Glass);
  box(491,12,2,1,M.Glass);
  box(486,14,2,1,M.Glass);
}
