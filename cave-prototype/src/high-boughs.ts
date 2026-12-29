import type {AuthoredLevel} from './game.ts';
import {terrainBox} from './deep-transit.ts';
import {Material as M} from './generator.ts';
import {patrol} from './enemy-catalog.ts';

// Walk heights in world coordinates. Each gap has a lower branch to catch
// a miss. The last drop lands on the inside of the lair bolt.
export const boughs=[
  [196,206,231],[184,193,233],[170,181,232],[155,167,234],[144,152,233],
  [144,158,242],[161,171,244],[174,186,243],[189,201,245],[204,215,244],
  [151,157,230],[166,171,229],[180,185,229],[192,197,228],
  [157,162,239],[170,175,240],[185,190,240],[200,205,241],
] as const;
export const denBolt={id:'den',x:209.5,y:217,inside:1} as const;
export function growHighBoughs(level:AuthoredLevel){
  const box=terrainBox(level);
  for(const [a,b,y] of boughs)box(a,y-1,b-a,1,M.Wood);
  // The rock face narrows as it climbs. Keep the rescue deck under the horn.
  box(209,217,2,3);
  for(let y=220;y<244;y++){
    const left=y<225?207:y<233?208:209;
    box(left,y,211-left,1,M.Bedrock);
  }
  const ladders=[...(level.ladders??[])];
  function ladder(x:number,bottom:number,top:number){
    box(x-1,bottom,2,top-bottom+2);
    ladders.push({x,bottom,top,landing:true});
  }
  ladder(203,214,231);
  ladder(147,233,242);
  ladder(213,217,244);
  level.ladders=ladders;
  level.patrols=[...level.patrols??[],patrol('spider',176,232,2),patrol('thornBeetle',162,234,2),
    patrol('spider',181,243,2),patrol('wolf',195,245,2)];
}
