import {reinforceFloor} from './cave.ts';
import { HEIGHT, Material, WIDTH } from './generator.ts';
import type { AuthoredLevel } from './game.ts';

export const MOUNTAIN_NAMES=['Whitecap Pass','Gale Ridge','The Frozen Divide','Frostfang Hollow','The Avalanche Run','The Icicle Vault','Cloudspire Crossing','Frostbite Summit'] as const;
export const MOUNTAIN_SLIP_START=.18;
export const MOUNTAIN_GEAR_LOSS=.62;
export const MOUNTAIN_INTRO_SECONDS=2.15;

type Stretch = [left:number,right:number,firstHeight:number,lastHeight:number,material:number];
type Pool = [left:number,right:number,surface:number];
export type MountainDrop = {left:number;right:number;bottom:number;kind:'cloud'|'rock'};
export type MountainMouth = {ceiling:number;edge:readonly [height:number,inset:number][]};
export type MountainInterior = {
  left:number;right:number;floor:number;ceiling:number;
  supports?:readonly number[];
  leftMouth?:MountainMouth;
  rightMouth?:MountainMouth;
};
export type MountainSettings = {wind:number;phase:number;drops:readonly MountainDrop[];interior?:MountainInterior;backing?:Uint8Array};
const snow=Material.Snow,ice=Material.Ice;
const frostfangPillars:Stretch[]=[[19,26,39,41,ice],[28,32,42,42,snow],[35,42,40,39,ice],[44,48,39,40,snow],
  [51,58,40,42,ice],[60,64,43,43,snow],[67,74,41,40,ice],[76,85,40,43,snow]];
const vaultRoof=[
  [15,22,42,38],[22,30,38,38],[30,35,38,40],[35,43,40,42],[43,49,42,38],
  [49,54,38,41],[54,59,41,38],[59,63,38,38],[63,69,38,40],[69,74,40,38],[74,79,38,39],[79,88,39,43],
];
const vaultIcicles=[
  [24.5,1.35],[27.5,1.60],[33.5,1.45],[39.5,2.30],[44.5,1.80],[49.5,1.60],
  [54.5,2.15],[59.5,1.40],[64.5,1.80],[72.5,2.25],[79.5,1.10],[83.5,1.40],
];
// Trace the top and underside of each landing column to give every pillar a different silhouette.
const cloudspirePillars:readonly {left:number;cap:typeof snow|typeof ice;profile:readonly [top:number,bottom:number][]}[]=[
  {left:22,cap:snow,profile:[[43,40],[44,37],[45,33],[45,30],[45,29],[44,32],[44,36]]},
  {left:39,cap:ice,profile:[[46,42],[48,39],[49,35],[49,31],[49,30],[49,30],[48,34],[48,38],[47,43]]},
  {left:58,cap:snow,profile:[[43,40],[44,36],[44,33],[44,31],[43,35],[42,38]]},
  {left:74,cap:ice,profile:[[48,44],[49,40],[50,36],[51,32],[51,28],[51,29],[50,35],[49,40]]},
];
const passes:readonly {land:Stretch[];pools:Pool[];drops:MountainDrop[];shelter?:[number,number,number];wind:number;objective:string}[]=[
  {
    land:[[3,9,40,40,ice],[9,17,40,36,ice],[17,27,36,36,snow],[27,30,34,35,snow],
      [30,39,36,36,ice],[42,50,36,38,snow],[50,54,38,34,ice],
      [54,61,34,34,ice],[61,66,34,38,snow],[66,75,38,38,snow],[75,82,38,41,ice],[82,96,41,41,snow]],
    pools:[[51,65,37]],wind:11,
    drops:[{left:39,right:42,bottom:25,kind:'cloud'},{left:96,right:Infinity,bottom:29,kind:'cloud'}],
    objective:'Jump from the ice to the snow. Swim across the meltwater.',
  },
  {
    land:[[3,18,35,35,snow],[18,22,35,37,snow],[22,26,37,35,ice],[30,35,35,35,snow],[35,43,35,39,snow],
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
    land:[[3,12,40,40,snow],[12,16,40,40,ice],[16,28,36,25,snow],[28,32,25,25,Material.Stone],
      [32,36,25,21,Material.Stone],[36,41,21,21,Material.Stone],[41,46,21,25,Material.Stone],
      [46,60,25,25,Material.Stone],[64,74,25,25,Material.Stone],
      [74,89,25,39,snow],[89,96,39,39,snow]],
    pools:[[32,46,24.65]],wind:14,
    drops:[{left:60,right:64,bottom:14,kind:'rock'},{left:96,right:Infinity,bottom:27,kind:'cloud'}],
    objective:'Jump the ridge pillars or take the tunnel. Swim the meltwater pocket and jump the pit to reach daylight.',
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
  {
    land:[[3,11,39,39,snow],[11,22,39,32,snow],[22,30,32,32,Material.Stone],
      [30,34,32,28,ice],[34,41,28,28,Material.Stone],[41,47,28,32,ice],
      [47,51,32,34,snow],[51,55,34,32,ice],[55,62,32,32,Material.Stone],
      [62,66,32,31,ice],[66,70,31,33,snow],[70,76,33,33,Material.Stone],[76,91,33,39,snow],[91,97,39,39,snow]],
    pools:[[30,47,31.45]],wind:11,
    drops:[{left:97,right:Infinity,bottom:29,kind:'cloud'}],
    objective:'Keep moving when the icicles crack. Swim the meltwater pool and climb back to daylight.',
  },
  {
    land:[[3,13,40,40,snow],[92,98,47,47,snow]],pools:[],wind:6,
    drops:[{left:0,right:Infinity,bottom:34,kind:'cloud'}],
    objective:'Hold F or Fly to cross the gaps. Release to refuel. Take off early on the last icy crest.',
  },
  {
    land:[[3,26,18,18,ice],[26,33,18,22,snow],[33,35,19,19,snow],[35,42,24,24,ice],
      [42,46,22,22,snow],[46,51,31,31,snow],[51,55,29,29,ice],[55,60,37,37,ice],
      [60,63,37,35,snow],[63,70,35,35,snow],[70,74,39,39,ice],[74,76,36,36,snow],
      [76,79,46,46,snow],[79,81,39,39,snow],[81,84,49,49,ice],[84,85,42,42,snow],
      [85,88,48,48,snow],[88,90,43,43,ice],[90,98,48,48,snow]],
    pools:[],wind:9,drops:[{left:98,right:Infinity,bottom:37,kind:'cloud'}],
    objective:'Shovel the drift, mine the rock and roll under the ice. Climb to the summit.',
  },
];

export function slopeHeight(x:number,left:number,right:number,first:number,last:number) {
  return Math.round(first+(last-first)*(x-left)/Math.max(1,right-left-1));
}

export function mountainLevel(pass:number):{level:AuthoredLevel;portal:{x:number;y:number};objective:string} {
  const {land,pools,drops,shelter,wind,objective}=passes[pass];
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  for(const [left,right,first,last,surface] of land) for(let x=left;x<right;x++) {
    const height=slopeHeight(x,left,right,first,last);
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
  if(pass===0){
    // One shallow dip leads into a broad patch of grippy snow before the first ice run.
    solid[29+35*WIDTH]=snow;
    solid[30+35*WIDTH]=snow;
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
    for(const [left,right,first,last,cap] of frostfangPillars) for(let x=left;x<right;x++) {
      const height=slopeHeight(x,left,right,first,last);
      const ceiling=x<28 ? 38-Math.round((x-19)*.78) :
        x>=76 ? 32+Math.round((x-76)*.9) : 31+Number(x%9<5);
      for(let y=ceiling;y<height-1;y++) solid[x+y*WIDTH]=Material.Stone;
      solid[x+(height-1)*WIDTH]=cap;
    }
  }
  if(pass===4) {
    // Let the roof thin and lift as the ice track descends out of the cave.
    const shelf=[[56,61],[56,61],[55,61],[55,60],[55,60],[55,60],[55,59],
      [55,59],[55,59],[56,59],[56,58],[57,58],[57,58]];
    for(let i=0;i<shelf.length;i++) {
      const x=2+i,[ceiling,top]=shelf[i];
      for(let y=x===2 ? 0 : ceiling;y<top-1;y++) solid[x+y*WIDTH]=Material.Stone;
      solid[x+(top-1)*WIDTH]=snow;
    }
  }
  const icicles:NonNullable<AuthoredLevel['icicles']>[number][]=[];
  if(pass===5) {
    for(const [left,right,first,last] of vaultRoof) {
      for(let x=left;x<right;x++) {
        const ceiling=slopeHeight(x,left,right,first,last);
        const top=ceiling+4+Math.round(1.6*Math.sin(x*.31)**2);
        for(let y=ceiling;y<top-1;y++) solid[x+y*WIDTH]=Material.Stone;
        solid[x+(top-1)*WIDTH]=snow;
      }
      for(const [x,length] of vaultIcicles) if(x>=left && x<right)
        icicles.push({x,y:slopeHeight(Math.floor(x),left,right,first,last)+.025,length});
    }
  }
  // A low pocket between two icicles breaks up a full-speed series of ball jumps.
  if(pass===5)for(let y=35;y<39;y++)solid.fill(Material.Stone,60+y*WIDTH,64+y*WIDTH);
  if(pass===6) for(const {left,cap,profile} of cloudspirePillars) {
    for(let i=0;i<profile.length;i++) {
      const x=left+i,[top,bottom]=profile[i],capDepth=cap===ice ? 2 : 1;
      for(let y=bottom;y<top;y++) solid[x+y*WIDTH]=y>=top-capDepth ? cap : Material.Stone;
    }
  }
  if(pass===6) {
    // A snow lip catches a backwards slide without covering the spider's ice.
    solid[76+50*WIDTH]=snow;
    solid[77+50*WIDTH]=ice;
  }
  const layout={solid,water,lava};
  if(pass===7) {
    const fill=(left:number,right:number,bottom:number,top:number,material:number)=>{
      for(let y=bottom;y<top;y++) solid.fill(material,left+y*WIDTH,right+y*WIDTH);
    };
    // A buried trail opens onto a spin jump, a hookable overhang and a jet ascent.
    fill(3,25,22,25,Material.Bedrock);
    fill(3,25,25,26,snow);
    fill(10,12,18,22,snow);
    fill(15,17,18,22,Material.Stone);
    fill(20,25,19,22,Material.Bedrock);
    fill(20,25,19,20,ice);
    fill(39,47,35,37,Material.Stone);
    fill(40,47,37,38,snow);
    fill(58,60,37,42,Material.Obsidian);
    fill(54,63,42,45,Material.Bedrock);
    fill(54,63,45,46,snow);
    // Protect the landing bowl, pillars and snowy throwing platforms.
    fill(63,70,0,34,Material.Bedrock);
    fill(90,98,0,48,Material.Bedrock);
    reinforceFloor(layout,63,98,33,49);
  }
  return {
    level:{layout,spawn:{x:pass===0 ? 8.5 : 6.5,y:land[0][2]+.81},leftBoundary:3.1,
      startingGear:[],crates:[],storySled:pass===3,
      pickups:pass===2 ? [{kind:'shovel',x:55.5,y:42.85}] :
        pass===3 ? [{kind:'pickaxe',x:11.5,y:40.85}] :
        pass===4 ? [{kind:'roll',x:9.5,y:51.85}] :
        pass===5 ? [{kind:'pickaxe',x:8.5,y:39.85}] :
        pass===6 ? [{kind:'jet',x:11,y:40.85}] :
        pass===7 ? [{kind:'shovel',x:8,y:18.85},{kind:'pickaxe',x:13.5,y:18.85},
          {kind:'roll',x:18.5,y:18.85},{kind:'spin',x:28,y:19.85},
          {kind:'grapple',x:31.5,y:22.85},{kind:'jet',x:48,y:31.85},{kind:'drill',x:56.5,y:37.85}] : [],
      yeti:pass===7 ? {x:92,y:48,landing:{x:66.5,y:35}} : undefined,
      troll:pass===2 ? {x:90.6,y:46,left:89,right:91.85} : undefined,
      patrols:pass===0 ? [
        {kind:'spider',x:30,y:36,left:29.5,right:31.3},
        {kind:'spider',x:87,y:41,left:86,right:88.5},
      ] : pass===1 ? [
        {kind:'wolf',x:15,y:35,left:13,right:17},
        {kind:'spider',x:78.4,y:37,left:77.6,right:79.3},
      ] : pass===3 ? [
        {kind:'spider',x:29.8,y:25,left:28.2,right:31.4},
        {kind:'troll',x:49.7,y:25,left:47,right:52},
        {kind:'spider',x:55.5,y:25,left:53,right:58},
        {kind:'troll',x:70,y:25,left:67,right:73},
      ] : pass===5 ? [
        {kind:'spider',x:28,y:32,left:26.3,right:29.4},
        {kind:'spider',x:57,y:32,left:55,right:60.5},
        {kind:'spider',x:71.5,y:33,left:70,right:74},
      ] : pass===6 ? [{kind:'spider',x:78.9,y:51,left:78.1,right:79.48}] : undefined,
      icicles,
      mountain:{wind,phase:pass*2.15,drops,interior:pass===3 ?
        {left:15,right:88,floor:13,ceiling:32,
          leftMouth:{ceiling:38,edge:[[13,0],[28,0],[30.4,.65],[32.6,1.84],[34.1,1.35],[36.1,2.4],[37.1,2.1],[38.3,3.8]]},
          rightMouth:{ceiling:42,edge:[[13,0],[29,.45],[32.8,.90],[34.7,1.8],[36.5,.95],[38.5,1.55],[39.35,1.6],[40.1,2.7],[41.1,2.35],[42.15,3.1]]},
          supports:frostfangPillars.map(([left,right])=>(left+right)*.5)} :
        pass===4 ? {left:3,right:16,floor:48,ceiling:56,
          rightMouth:{ceiling:57,edge:[[48,.15],[49,.5],[50.2,1.35],[51.1,.72],[52.15,1.45],[52.88,1.1],
            [54.1,1.86],[54.85,1.37],[55.65,1.9],[56.26,1.38],[57.2,1.12]]}} :
        pass===5 ? {left:12,right:91,floor:26,ceiling:41,
          leftMouth:{ceiling:43,edge:[[26,.5],[35,.8],[37,1.7],[38.1,1.05],[39.1,2.2],[40,1.7],[41.4,2.8],[43.2,3.8]]},
          rightMouth:{ceiling:44,edge:[[26,0],[36,.35],[37.5,.9],[38.9,1.8],[40,1.25],[41.4,2.6],[42.7,2.15],[44.25,3.65]]},
          supports:[21.4,31.5,47.5,62.2,77.4]} :
        pass===7 ? {left:3,right:25.5,floor:17,ceiling:23,supports:[8.5,17.8],
          rightMouth:{ceiling:23,edge:[[17,.15],[18,.25],[18.6,.8],[19.3,.55],[20,1.3],[21.5,1.7],[23,2.4]]}} : undefined}},
    portal:{x:pass===4 || pass===6 || pass===7 ? 95.5 : 92.5,y:land.at(-1)![3]+.88},objective,
  };
}

export function mountainInteriorCeiling(interior:MountainInterior,x:number) {
  const {left,right,ceiling,leftMouth,rightMouth}=interior;
  const entry=Math.max(0,1-(x-left)/9),exit=Math.max(0,1-(right-x)/11);
  return ceiling+entry*((leftMouth?.ceiling ?? ceiling)-ceiling)+exit*((rightMouth?.ceiling ?? ceiling)-ceiling);
}

export function mountainInteriorShade(interior:MountainInterior,x:number) {
  const {left,right,leftMouth,rightMouth}=interior;
  if(x<left || x>right) return 0;
  const fromLeft=leftMouth ? x-left : Infinity;
  const fromRight=rightMouth ? right-x : Infinity;
  const t=Math.min(1,Math.min(fromLeft,fromRight)/4.2);
  return t*t*(3-2*t);
}

export function mountainGust(time:number,strength:number,phase:number) {
  const cycle=(time+phase)/8.5,age=(cycle-Math.floor(cycle))*8.5;
  if(age<3.25 || age>6.05) return 0;
  const t=(age-3.25)/2.8;
  return (Math.floor(cycle)%2 ? -1 : 1)*strength*Math.sin(Math.PI*t)**1.5;
}
