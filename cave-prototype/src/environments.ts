import { HEIGHT, Material as M, WIDTH } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { Pickup, Upgrade } from './upgrades.ts';
import { KEEP } from './wizard-duel.ts';
import { lanternForest, woodlandLevel } from './woodlands.ts';
import { buildKeep } from './castle.ts';
import { swamp as firstSwamp, swampWaterline, type JunglePlan } from './jungle-levels.ts';

export const environments = ['swamp','forest','desert','island','castle'] as const;
export type Environment = typeof environments[number];
export const trailGear:readonly Upgrade[] = ['pickaxe','shovel','spin'];
export const LAGOON_Y=25;

// Each run ends at the given x (exclusive). The height is the walkable
// surface, so the same profile also anchors props and the exit portal.
type Run = [end:number, height:number, material:number];
type Trail = {
  name:string;
  objective:string;
  ground:Run[];
  pools?:[from:number,to:number,surface:number][];
  bridges?:[from:number,to:number,top:number][];
};
export const trails:Record<Environment,Trail>={
  swamp:firstSwamp,
  forest:{...lanternForest,ground:[]},
  desert:{
    name:'Sunken Desert',objective:'Dodge the spiny fists and leap past the mummies on your way to the portal.',
    ground:[[9,28,M.Sand],[12,27,M.Sand],[20,26,M.Sand],[22,25,M.Sand],[25,24,M.Sand],
      [27,25,M.Sand],[29,26,M.Sand],[32,27,M.Sand],[34,26,M.Sand],[36,25,M.Sand],
      [39,24,M.Sand],[42,26,M.Foundation],[45,24,M.Sand],[47,25,M.Sand],[WIDTH,26,M.Sand]]
  },
  island:{
    name:'Beach Island',objective:'Dodge the crabs and sharks. Jump the cannonballs and slip past the pirates.',
    ground:[[10,28,M.Grass],[13,27,M.Sand],[19,26,M.Sand],[21,25,M.Sand],[22,24,M.Sand],
      [23,23,M.Sand],[25,21,M.Sand],[28,19,M.Sand],[30,21,M.Sand],[31,23,M.Sand],[32,25,M.Sand],[35,26,M.Sand],
      [36,24,M.Sand],[38,22,M.Stone],[41,20,M.Stone],[42,22,M.Stone],[43,24,M.Sand],[45,25,M.Sand],[WIDTH,26,M.Sand]],
    pools:[[21,32,LAGOON_Y],[35,43,LAGOON_Y]],bridges:[[23,29,26],[36,40,26]]
  },
  castle:{
    name:'The Hollow Keep',objective:'Find both keys and fight your way to the wizard.',
    ground:[[15,27,M.Foundation],[17,23,M.Stone],[39,27,M.Foundation],[41,23,M.Stone],[WIDTH,27,M.Foundation]],
    pools:[[15,17,26],[39,41,26]]
  }
};

export function environmentLevel(map:Environment|JunglePlan,startingGear:readonly Upgrade[]=trailGear):StoryChapter {
  if(map==='forest') return woodlandLevel(lanternForest,startingGear);
  const environment=typeof map==='string' ? map : 'swamp';
  const jungle=typeof map!=='string' ? map : map==='swamp' ? firstSwamp : undefined;
  const {name,objective,ground,pools=[],bridges=[]}:Trail=jungle ?? trails[environment];
  const solid=new Uint8Array(WIDTH*HEIGHT);
  const water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  let start=0;
  for(const [end,top,material] of ground) {
    for(let x=start;x<end;x++) for(let y=0;y<top;y++) {
      const depth=top-y;
      solid[x+y*WIDTH]=y<17 ? M.Bedrock :
        material===M.Grass && depth>1 ? (depth<5 ? M.Dirt : M.Stone) :
        material===M.Sand && depth>3 ? M.Clay : material;
    }
    start=end;
  }
  for(const [left,right,bottom,top] of jungle?.rooms ?? []) {
    for(let y=bottom;y<top;y++) solid.fill(M.Air,left+y*WIDTH,right+y*WIDTH);
  }
  for(const [left,right,surface] of pools) {
    const liquid=environment==='castle' ? lava : water;
    for(let x=left;x<right;x++) for(let y=surface-1;y>=0;y--) {
      if(!solid[x+y*WIDTH]) liquid[x+y*WIDTH]=1;
    }
  }
  for(const [left,right,top] of bridges) solid.fill(M.Wood,left+(top-1)*WIDTH,right+(top-1)*WIDTH);
  const swamp=environment==='swamp' ? water.slice() : undefined;
  const waterline=jungle ? swampWaterline(jungle) :
    environment==='island' ? new Uint8Array(WIDTH).fill(LAGOON_Y) : undefined;
  const exit=ground[ground.length-1][1];
  const castle=environment==='castle';
  const pickups:Pickup[]=[];
  if(!jungle && !startingGear.includes('spin')) pickups.push({kind:'spin',x:castle ? 10 : 17.5,y:castle ? exit+.85 : 26.85});
  if(jungle) {
    for(const pickup of jungle.pickups) if(!startingGear.includes(pickup.kind)) pickups.push({...pickup});
    for(const {x,bottom,top} of jungle.walls)
      for(let y=bottom;y<top;y++) {
        const i=x+y*WIDTH;
        solid[i]=M.Wood;
        water[i]=swamp![i]=0;
      }
    for(const {kind,x,y} of jungle.patrols) {
      if(kind==='monkey') solid.fill(M.Wood,x-2+(y-1)*WIDTH,x+2+(y-1)*WIDTH);
    }
  }
  if(castle) {
    buildKeep(solid);
    if(!startingGear.includes('grapple'))pickups.push({kind:'grapple',x:82,y:KEEP.throne+.85});
    if(!startingGear.includes('pickaxe')) pickups.push({kind:'pickaxe',x:8.5,y:exit+.85});
  }
  const patrols:StoryChapter['level']['patrols']=jungle ? jungle.patrols : environment==='desert' ?
    [{kind:'cactus',x:23.5,y:24,left:23.5,right:23.5},
     {kind:'mummy',x:30.5,y:27,left:27.5,right:33.5},
     {kind:'cactus',x:37.5,y:24,left:37.5,right:37.5},
     {kind:'spider',x:43.5,y:24,left:42.5,right:44.5},
     {kind:'mummy',x:49.5,y:26,left:47.4,right:51}] : environment==='island' ?
    [{kind:'crab',x:25,y:26,left:24,right:26},
     {kind:'crab',x:46.5,y:26,left:45.7,right:48},
     {kind:'pirate',x:52,y:26,left:50.5,right:54},
     {kind:'gunner',x:62,y:26,left:62,right:62},
     {kind:'shark',x:27,y:22.95,left:24.25,right:28.7},
     {kind:'shark',x:39,y:23.05,left:37.35,right:40.65}] : castle ?
    [{kind:'swordsman',x:12.5,y:exit,left:11.6,right:14},
     {kind:'archer',x:33.5,y:exit,left:33.5,right:33.5},
     {kind:'vampire',x:44.5,y:exit,left:42,right:46.8},
     {kind:'axeman',x:58,y:exit,left:56.8,right:59.5},
     {kind:'knight',blackKnight:true,x:67,y:KEEP.throne,left:53,right:77},
     {kind:'knight',blackKnight:true,x:61.5,y:KEEP.throne,left:53,right:77},
     {kind:'knight',king:true,x:KEEP.seat,y:KEEP.throne,left:53,right:77,
       shockBounds:{left:KEEP.prisonGate,right:KEEP.courtGate}}] : [];
  return {
    environment,name,objective,outdoors:true,portal:{x:castle ? KEEP.portal : environment==='island' ? 67.5 : jungle?.exit ?? 52.5,y:(castle?KEEP.throne:exit)+.88},
    level:{layout:{solid,water,lava,swamp,waterline},
      spawn:castle ? {x:6.5,y:exit+.81} : {x:jungle && jungle!==firstSwamp ? 10.5 : 16.5,y:26.81},leftBoundary:5,
      startingGear,crates:[],pickups,patrols,jungle,
      key:castle?{x:KEEP.east,y:exit+.85}:jungle?.key,keyDoor:castle?{x:84.5,y:KEEP.throne}:undefined,
      ladders:castle?[{x:90.5,bottom:exit,top:KEEP.throne,landing:true}]:jungle?.ladders,wizard:castle,keep:castle}
  };
}
