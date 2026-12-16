import { HEIGHT, Material, WIDTH } from './generator.ts';
import type { AuthoredLevel } from './game.ts';

export const MOUNTAIN_NAMES=['Whitecap Pass','Gale Ridge','The Frozen Divide','Frostfang Hollow','The Avalanche Run'] as const;
export const MOUNTAIN_SLIP_START=.18;
export const MOUNTAIN_GEAR_LOSS=.62;
export const MOUNTAIN_INTRO_SECONDS=2.15;

type Stretch = [left:number,right:number,firstHeight:number,lastHeight:number,material:number];
type Pool = [left:number,right:number,surface:number];
export type MountainDrop = {left:number;right:number;bottom:number;kind:'cloud'|'rock'};
export type MountainInterior = {left:number;right:number;floor:number;ceiling:number;supports?:readonly number[]};
export type MountainSettings = {wind:number;phase:number;drops:readonly MountainDrop[];interior?:MountainInterior};
const snow=Material.Snow,ice=Material.Ice;
const frostfangPillars=[[19,26,40,ice],[28,34,41,snow],[36,42,40,ice],[44,49,41,snow],
  [51,57,40,ice],[59,64,41,snow],[66,73,40,ice],[75,82,40,snow]];
const passes:readonly {land:Stretch[];pools:Pool[];drops:MountainDrop[];shelter?:[number,number,number];wind:number;objective:string}[]=[
  {
    land:[[3,9,40,40,ice],[9,17,40,36,ice],[17,27,36,36,snow],[27,30,34,35,snow],
      [30,39,36,36,ice],[39,42,33,35,snow],[42,50,36,38,snow],[50,54,38,34,ice],
      [54,61,34,34,ice],[61,66,34,38,snow],[66,75,38,38,snow],[75,82,38,41,ice],[82,96,41,41,snow]],
    pools:[[51,65,37]],wind:11,
    drops:[{left:96,right:Infinity,bottom:29,kind:'cloud'}],
    objective:'Brake on snow before each jump. Swim across the meltwater and climb the far bank.',
  },
  {
    land:[[3,18,35,35,snow],[18,26,35,35,ice],[30,35,35,35,snow],[35,43,35,39,snow],
      [43,49,39,39,ice],[53,57,38,38,snow],[57,63,38,36,ice],[63,68,33,33,ice],
      [68,75,33,37,snow],[75,83,37,37,ice],[86,96,37,37,snow]],
    pools:[[62,74,36]],shelter:[37,42,43],wind:18,
    drops:[{left:26,right:30,bottom:24,kind:'cloud'},{left:49,right:53,bottom:25,kind:'rock'},
      {left:83,right:86,bottom:26,kind:'cloud'},{left:96,right:Infinity,bottom:26,kind:'cloud'}],
    objective:'Use the snow and the shelter to wait for a lull. Jump the gaps when the wind turns.',
  },
  {
    land:[[3,16,41,41,snow],[16,23,41,38,ice],[23,28,34,34,ice],[28,31,37,37,ice],
      [31,36,34,34,ice],[36,40,37,37,ice],[40,46,34,34,ice],[46,51,36,40,snow],
      [51,60,40,44,snow],[60,66,44,44,ice],[70,76,43,43,snow],[76,81,43,46,ice],
      [81,84,46,46,ice],[87,96,46,46,snow]],
    pools:[[22,48,36.65]],shelter:[53,58,47],wind:21,
    drops:[{left:66,right:70,bottom:31,kind:'cloud'},{left:84,right:87,bottom:32,kind:'rock'},
      {left:96,right:Infinity,bottom:34,kind:'cloud'}],
    objective:'Cross the icy pools and reach the summit. Jump past the snow troll or fight it with your shovel.',
  },
  {
    land:[[3,12,40,40,snow],[12,16,40,40,ice],[16,23,34,32,snow],[23,82,32,32,Material.Stone],
      [82,86,32,34,snow],[86,96,34,34,snow]],
    pools:[],wind:14,
    drops:[{left:96,right:Infinity,bottom:23,kind:'cloud'}],
    objective:'Jump across the ice pillars, or drop into the mountain and fight or dodge the trolls and spiders.',
  },
  {
    land:[[3,12,51,51,snow],[12,23,51,45,ice],[23,25,45,45,ice],[28,31,43,43,ice],
      [31,38,43,39,ice],[38,40,39,39,ice],[44,50,36,36,snow],[50,58,36,31,ice],
      [58,61,30,29,snow],[61,69,29,29,ice],[91,98,29,29,snow]],
    pools:[],wind:8,
    drops:[{left:25,right:28,bottom:32,kind:'cloud'},{left:40,right:44,bottom:25,kind:'cloud'},
      {left:69,right:91,bottom:14,kind:'cloud'},{left:98,right:Infinity,bottom:18,kind:'cloud'}],
    objective:'Time two jumps down the icy slope. Then roll down the long runway and jump off the last ramp.',
  },
];

export function mountainLevel(pass:number):{level:AuthoredLevel;portal:{x:number;y:number};objective:string} {
  const {land,pools,drops,shelter,wind,objective}=passes[pass];
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  for(const [left,right,first,last,surface] of land) for(let x=left;x<right;x++) {
    const height=Math.round(first+(last-first)*(x-left)/Math.max(1,right-left-1));
    for(let y=0;y<height-1;y++) solid[x+y*WIDTH]=Material.Stone;
    if(surface===snow && (x+pass*5)%17>=12) solid[x+(height-2)*WIDTH]=ice;
    solid[x+(height-1)*WIDTH]=surface;
  }
  for(const [left,right,surface] of pools) for(let y=1;y<surface;y++) for(let x=left;x<right;x++) {
    const i=x+y*WIDTH;
    if(!solid[i]) water[i]=Math.min(1,surface-y);
  }
  for(const {left,right,bottom,kind} of drops) if(kind==='rock') {
    for(let x=left;x<right;x++) {
      const top=bottom+(x===left || x===right-1 ? 1 : 0);
      for(let y=0;y<top;y++) solid[x+y*WIDTH]=Material.Bedrock;
    }
  }
  if(shelter) {
    const [left,right,y]=shelter;
    solid.fill(Material.Wood,left+y*WIDTH,right+y*WIDTH);
  }
  if(pass===2) {
    // The den opens onto the ridge, with headroom for a jump past the troll.
    const ceiling=[51,52,52,52,51,50,46,46];
    const summit=[53,54,55,56,57,58,58,57];
    for(let i=0;i<ceiling.length;i++) {
      const x=88+i,top=summit[i];
      for(let y=ceiling[i];y<top-1;y++) solid[x+y*WIDTH]=Material.Stone;
      solid[x+(top-1)*WIDTH]=Material.Snow;
    }
  }
  if(pass===3) {
    // The tunnel runs below the pillars. The slots between pillars open into it.
    for(const [left,right,height,cap] of frostfangPillars) for(let x=left;x<right;x++) {
      for(let y=37;y<height-1;y++) solid[x+y*WIDTH]=Material.Stone;
      solid[x+(height-1)*WIDTH]=cap;
    }
  }
  if(pass===4) {
    // The descent starts under a snowy rock shelf and runs out onto the open slope.
    for(let x=2;x<12;x++) {
      const top=61-Math.floor((x-2)/4);
      for(let y=x===2 ? 0 : 56;y<top-1;y++) solid[x+y*WIDTH]=Material.Stone;
      solid[x+(top-1)*WIDTH]=snow;
    }
  }
  return {
    level:{layout:{solid,water,lava},spawn:{x:pass===0 ? 8.5 : 6.5,y:land[0][2]+.81},leftBoundary:3.1,
      startingGear:[],crates:[],
      pickups:pass===2 ? [{kind:'shovel',x:55.5,y:42.85}] :
        pass===3 ? [{kind:'pickaxe',x:11.5,y:40.85}] :
        pass===4 ? [{kind:'roll',x:9.5,y:51.85}] : [],
      troll:pass===2 ? {x:90.6,y:46,left:89,right:91.85} : undefined,
      patrols:pass===3 ? [
        {kind:'spider',x:30.3,y:32,left:28.7,right:33.5},
        {kind:'troll',x:43.9,y:32,left:41.5,right:46.5},
        {kind:'spider',x:56.2,y:32,left:54,right:59},
        {kind:'troll',x:69.5,y:32,left:67,right:72},
      ] : undefined,
      mountain:{wind,phase:pass*2.15,drops,interior:pass===3 ?
        {left:19,right:82,floor:31,ceiling:37,supports:frostfangPillars.map(([left,right])=>(left+right)*.5)} :
        pass===4 ? {left:3,right:12,floor:50,ceiling:56} : undefined}},
    portal:{x:pass===4 ? 95.5 : 92.5,y:land.at(-1)![3]+.88},objective,
  };
}

export function mountainGust(time:number,strength:number,phase:number) {
  const cycle=(time+phase)/8.5,age=(cycle-Math.floor(cycle))*8.5;
  if(age<3.25 || age>6.05) return 0;
  const t=(age-3.25)/2.8;
  return (Math.floor(cycle)%2 ? -1 : 1)*strength*Math.sin(Math.PI*t)**1.5;
}
