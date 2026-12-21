import {Material as M} from './generator.ts';
import type {Zipline} from './woodlands.ts';

export const lookout={x:180,y:118};
export const spans=[
  {left:153,right:168,y:117},
  {left:182,right:188,y:118},
  {left:206,right:215,y:115},
  {left:217,right:224,y:117},
];

export function canopyLines():Zipline[]{
  return [
    {left:164,right:181,start:130,end:121},
    {left:224,right:247,start:125,end:105}
  ];
}

// Two switchbacks lead to the high cable. The forest floor remains open
// in both directions for players who want to come back with different gear.
export function growCanopy(surface:Uint8Array,
  box:(x:number,y:number,w:number,h:number,m:number)=>void,
  shaft:(x:number,bottom:number,top:number)=>void){
  const deck=(left:number,right:number,y:number)=>box(left,y-1,right-left,1,M.Wood);
  function climb(x:number,bottom:number,top:number){
    box(x,bottom,2,top-bottom+2,M.Air);
    shaft(x,bottom,top);
  }
  deck(158,167,110);
  deck(169,175,111);
  deck(168,173,117);
  deck(147,153,117);
  deck(147,158,126);
  deck(160,166,127);
  for(const {left,right,y} of spans)deck(left,right,y);
  climb(161,surface[161],110);
  climb(170,111,117);
  climb(149,117,126);
  // Cut through the trunk to reach the cable launch.
  box(153,126,2,5,M.Wood);

  // The bear stays on the broad log. The landing is outside its patrol.
  deck(178,182,118);
  box(188,116,18,2,M.Wood);
  // Miss a running leap and the lower rope walk leads back to the lip.
  deck(211,217,120);
  deck(221,226,122);
  deck(215,217,116);
  climb(206,115,118);
}
