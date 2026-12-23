import {tombBolt} from './tomb.ts';
import {deepBolts,raised} from './world-depth.ts';
import type {Game} from './game.ts';
import {royalBolt,skyArch,stairRoom} from './royal-vault.ts';
import {finds} from './underworld.ts';

function pair(id:typeof finds[number]['id'],color:string,a:Landing,b:Landing) {
  if(id!=='whistle' && id!=='pearl'){a=raised(a);b=raised(b);}
  const relic=raised(finds.find(f=>f.id===id)!);
  return [{relic,color,from:a,to:b},{relic,color,from:b,to:a}];
}

type Landing={id:string;name:string;x:number;y:number;shortcut?:boolean;returnOnly?:boolean};
const upperBolts=[
  {id:'camp',x:149.55,y:94,inside:-1},
  {id:'timber',x:228.5,y:91,inside:1},
  {id:'roots',x:158.5,y:56,inside:1},
  royalBolt
] as const;
// The socket names and the two landing IDs are stable save keys. Neither end
// is inside a boss arena, beyond the vault door or on a ladder.
export const bolts=[...upperBolts.map(raised),...deepBolts,tombBolt];
export const classicPortals=[
  ...pair('amber','#ffb54d',{id:'camp',name:'Forest camp',x:139,y:93,shortcut:true},{id:'keep',name:'Castle dungeons',x:272,y:66}),
  ...pair('bell','#51f0cf',{id:'shore',name:'Beach',x:71,y:88,shortcut:true},{id:'marsh',name:'Jungle',x:420,y:97}),
  ...pair('plume','#87cfff',{id:'timber',name:'East forest',x:233,y:91,shortcut:true},{id:'ridge',name:'Mountains',x:525,y:113}),
  ...pair('mill','#e6a3ff',{id:'crypt',name:'Castle crypt',x:300,y:13},{id:'frost',name:'Frost Chimney',x:581,y:40}),
  ...pair('runner','#ff8a75',{id:royalBolt.id,name:'Castle stairs',...stairRoom,shortcut:true},{id:'sky',name:'Sky ledges',...skyArch})
];
export const portals=[...classicPortals,
  ...pair('whistle','#ff924a',{id:'workshop',name:'Copper Run',x:189,y:82},{id:'quarry',name:'Upper mine',x:232,y:194,shortcut:true,returnOnly:true}),
  ...pair('pearl','#7ddcff',{id:'aqueduct',name:'Sunken Aqueduct',x:486,y:66},{id:'river',name:'River bank',x:425,y:193,shortcut:true,returnOnly:true})
];
export type Passage=typeof portals[number];

export function portalAt(p:{x:number;y:number}){
  return portals.find(({from})=>Math.abs(p.x-from.x)<=1.05 && Math.abs(p.y-from.y-.75)<.65);
}

// Check the actual remote cells, even when their physics chunks are asleep.
// Older saves can have excavated floors and the player can flood either end.
export function safeLanding(game:Game,landing:Landing){
  const {width,solid,water,lava}=game.cave;
  for(const x of [landing.x-1,landing.x]){
    const i=x+landing.y*width;
    if(!solid[i-width])return false;
    for(const j of [i,i+width])if(solid[j] || lava[j]>0 || water[j]>.1)return false;
  }
  return true;
}
