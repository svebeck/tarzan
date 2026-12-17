import { HEIGHT, Material as M, WIDTH } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { Pickup, Upgrade } from './upgrades.ts';
import { KEEP } from './wizard-duel.ts';
import { swamp as firstSwamp, type JunglePlan } from './jungle-levels.ts';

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
  forest:{
    name:'Lantern Forest',objective:'Climb the mossy banks and cross the creek.',
    ground:[[10,28,M.Grass],[12,27,M.Grass],[20,26,M.Grass],[23,27,M.Grass],[26,28,M.Grass],
      [27,26,M.Dirt],[34,23,M.Stone],[35,25,M.Dirt],[39,28,M.Grass],[42,29,M.Grass],
      [45,30,M.Grass],[47,29,M.Grass],[WIDTH,28,M.Grass]],
    pools:[[26,35,26]],bridges:[[26,29,28],[31,35,29]]
  },
  desert:{
    name:'Sunken Desert',objective:'Follow the obelisks across the dunes to the portal.',
    ground:[[9,28,M.Sand],[12,27,M.Sand],[20,26,M.Sand],[22,25,M.Sand],[25,24,M.Sand],
      [27,25,M.Sand],[29,26,M.Sand],[32,27,M.Sand],[34,26,M.Sand],[36,25,M.Sand],
      [39,24,M.Sand],[42,26,M.Foundation],[45,24,M.Sand],[47,25,M.Sand],[WIDTH,26,M.Sand]]
  },
  island:{
    name:'Beach Island',objective:'Swim through the lagoon or leap between the wooden piers.',
    ground:[[10,28,M.Grass],[13,27,M.Sand],[19,26,M.Sand],[21,25,M.Sand],[22,24,M.Sand],
      [23,23,M.Sand],[30,21,M.Sand],[31,23,M.Sand],[32,24,M.Sand],[35,26,M.Sand],
      [36,24,M.Sand],[42,22,M.Stone],[43,24,M.Sand],[45,25,M.Sand],[WIDTH,26,M.Sand]],
    pools:[[21,32,LAGOON_Y],[35,43,LAGOON_Y]],bridges:[[23,27,26],[36,40,26]]
  },
  castle:{
    name:'The Hollow Keep',objective:'Cross the lava channels and confront the wizard.',
    ground:[[10,28,M.Foundation],[21,26,M.Foundation],[24,22,M.Stone],[29,27,M.Foundation],
      [32,22,M.Stone],[36,28,M.Foundation],[38,22,M.Stone],[43,27,M.Foundation],
      [46,26,M.Foundation],[WIDTH,27,M.Foundation]],
    pools:[[21,24,24],[29,32,24],[36,38,24]]
  }
};

export function environmentLevel(map:Environment|JunglePlan,startingGear:readonly Upgrade[]=trailGear):StoryChapter {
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
  const exit=ground[ground.length-1][1];
  const castle=environment==='castle';
  const pickups:Pickup[]=[];
  if(!jungle && !startingGear.includes('spin')) pickups.push({kind:'spin',x:17.5,y:26.85});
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
    // Keep the duelling floor and the family's escape route intact when drilling.
    solid.fill(M.Bedrock,46+(exit-1)*WIDTH,KEEP.wall+(exit-1)*WIDTH);
    for(let y=exit-1;y<HEIGHT;y++) solid.fill(M.Bedrock,KEEP.wall+y*WIDTH,(y+1)*WIDTH);
    if(!startingGear.includes('pickaxe')) pickups.push({kind:'pickaxe',x:47.5,y:exit+.85});
  }
  const patrols:StoryChapter['level']['patrols']=jungle ? jungle.patrols : environment==='forest' ?
    [{kind:'troll',caveTroll:true,x:37.5,y:28,left:35.6,right:38.4}] : environment==='desert' ?
    [{kind:'spider',x:30.5,y:27,left:29.4,right:31.6}] : environment==='island' ?
    [{kind:'troll',caveTroll:true,x:47,y:26,left:45.8,right:49}] : [];
  return {
    environment,name,objective,outdoors:true,portal:{x:castle ? KEEP.portal : jungle?.exit ?? 52.5,y:exit+.88},
    level:{layout:{solid,water,lava,swamp,seaLevel:environment==='island' ? LAGOON_Y : undefined},
      spawn:{x:jungle && jungle!==firstSwamp ? 10.5 : 16.5,y:26.81},leftBoundary:5,
      startingGear,crates:[],pickups,patrols,jungle,key:jungle?.key,ladders:jungle?.ladders,wizard:castle}
  };
}
