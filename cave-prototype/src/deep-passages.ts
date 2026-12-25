import type {AuthoredLevel} from './game.ts';
import {terrainBox} from './deep-transit.ts';
import {Material as M} from './generator.ts';

// Appended after the existing fires. Camp indices are part of Expedition saves.
export const passageCamps=[{x:615,y:64},{x:237,y:38},{x:110,y:48}];
export const passageBolts=[
  {id:'iceFlue',x:611.5,y:75,inside:1},
  {id:'copperLanding',x:248.5,y:85,inside:-1},
  {id:'bellExit',x:224.5,y:48,inside:1}
] as const;

export function connectDepths(level:AuthoredLevel){
  const box=terrainBox(level);
  // The Observatory's second shelf opens back onto the high spire.
  // Alternate refuelling perches leave a clear fall back to the sill.
  box(605,75,10,5);
  box(600,73,15,2,M.Ice);
  box(600,75,3,6,M.Stone);
  box(601,80,2,2,M.Ice);
  box(603,78,7,18);
  box(603,75,3,3);
  box(602,81,4,2,M.Ice);
  box(607,87,4,2,M.Ice);
  box(602,83,2,1,M.Snow);
  box(609,89,1,1,M.Snow);

  // The mine cage starts flush with the gallery. The middle landing
  // unbolts from the far side of the boosted jump across Copper Run.
  box(250,48,4,65);
  box(250,47,4,1,M.Bedrock);
  box(246,83,4,2,M.Wood);
  box(246,85,4,5);
  box(249,56,1,23,M.Foundation);
  // Give the returning rider time to step into the ball tunnel instead
  // of having to jump off a moving cage between floors.
  const tracks=level.tracks!;
  const freight=tracks.find(t=>t.x===183)!;
  freight.stops.splice(-1,0,88);
  // Call from the takeoff lip, before the ball is airborne over the pool.
  tracks.push({x:252,stops:[48,85,109],kind:'chain',width:4.7,dx:0,startAtTop:true,callDistance:34});

  // Open the foundry from inside after crossing the casting pit.
  // The descending cut joins the switchback above the suit ladder.
  box(221,48,7,5);
  box(221,46,6,2,M.Foundation);
  for(let x=215;x<=220;x++){
    const floor=48-(221-x);
    box(x,floor,1,6+(x%3));
  }
  // The cut meets the caldera roof. Span its open throat so following
  // the slope on foot can't drop a miner into lava before the suit.
  box(222,34,12,1,M.Wood);
  box(234,35,2,1,M.Stone);
  box(235,36,2,1,M.Stone);
  box(235,37,1,1);
  box(236,37,3,1,M.Stone);
  box(235,38,4,3);

  // A low volcanic arch connects the last tungsten plug to the west
  // cooling island. Keep the exposed lava between the two dry lips.
  for(const [i,y] of [26,25,23,23,22,22,21,21,20,20].entries()){
    box(152+i,y,1,7+Math.round(1.5*Math.sin(i*.65)));
  }
  box(153,22,1,3,M.Obsidian);
  box(154,21,2,2,M.Obsidian);
  box(155,19,2,3,M.Obsidian);

  // Above the Furnace, the old grapple route stays high. The cable
  // carries returning swimmers down past the hanging huts to the lifts.
  level.ziplines=[...level.ziplines!,{left:110,right:161,start:74,end:54}];
  for(const {x,y} of passageBolts){
    const col=Math.floor(x);
    box(col-1,y-2,3,2,M.Bedrock);
    box(col-1,y+3,3,3,M.Bedrock);
    box(col-1,y,3,3);
  }
  for(const {x,y} of passageCamps){
    box(x-1,y-1,2,1,M.Bedrock);
    box(x-1,y,2,3);
  }
}
