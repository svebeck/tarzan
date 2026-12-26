import {Material as M} from './generator.ts';
import type {Zipline} from './woodlands.ts';

export const lookout={x:180,y:118};
const oldSpans=[
  {left:153,right:168,y:117},
  {left:182,right:188,y:118},
  {left:206,right:215,y:115},
  {left:217,right:224,y:117},
];

export const spans=[oldSpans[0],oldSpans[1],{left:188,right:206,y:114}];
export const forestSpin={x:200,y:118.8};
export const lairFire={x:212,y:121};
export const lair={x:226,y:121,left:216,right:235};

export function canopyLines(deep=false):Zipline[]{
  return [
    {left:164,right:181,start:130,end:121},
    deep ? {left:235,right:251,start:124,end:106} : {left:224,right:247,start:125,end:105}
  ];
}

type Fill=(x:number,y:number,w:number,h:number,m:number)=>void;

// West overhang above the forest camp, east face down to the desert trail.
// Each row runs from the left edge up to (but excluding) the right edge.
function lairCliff(box:Fill){
  const ledges=[
    [210,237], [211,237], [213,236], [214,236], [213,237],
    [214,237], [214,236], [213,236], [213,237], [215,238],
    [216,238], [216,237], [217,237], [219,236], [222,237],
    [225,238], [226,238], [230,237], [233,238], [234,238],
  ];
  for(const [i,[left,right]] of ledges.entries()){
    const y=lair.y-1-i;
    // Keep an unbroken spine and a permanent floor under the entire patrol.
    box(left,y,right-left,1,M.Bedrock);
    if(i>1){
      box(left,y,1+i%3,1,M.Stone);
      if(right>236)box(236,y,right-236,1,M.Stone);
    }
  }
  // Mine a short passage at ground level or ride the summit zipline.
  // Leave the return portal at x232 and the hatch at x225 in the recess.
  box(234,98,4,3,M.Stone);
  box(238,98,1,2,M.Stone);
  box(239,98,1,1,M.Stone);
}

// Two switchbacks lead to the high cable.
export function growCanopy(surface:Uint8Array,
  box:Fill,
  shaft:(x:number,bottom:number,top:number)=>void,layout:'old'|'log'|'cliff'|'horn'){
  const deep=layout!=='old';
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
  for(const {left,right,y} of deep ? spans : oldSpans)deck(left,right,y);
  climb(161,surface[161],110);
  climb(170,111,117);
  climb(149,117,126);
  // Cut through the trunk to reach the cable launch.
  box(153,126,2,5,M.Wood);

  if(deep){
    // Behind bark, off the first ladder. Leave the bridge west unobstructed.
    deck(173,178,117);
    box(173,117,1,2,M.Wood);
    deck(178,182,118);
    deck(190,195,119);
    deck(196,208,118);
    // Catch missed jumps below the forks and return to the last takeoff.
    climb(188,114,118);
    climb(195,114,119);
    const cliff=layout==='cliff' || layout==='horn';
    deck(208,cliff ? 214 : 211,114);
    if(cliff)lairCliff(box);
    else {
      // Preserve the v30 terrain for the save migration's three-way merge.
      deck(210,216,121);
      box(216,119,21,2,M.Wood);
      box(215,120,21,1,M.Bedrock);
      box(lairFire.x-1,120,2,1,M.Bedrock);
    }
    if(layout==='horn'){
      // Two spin leaps over the lair's western horn. The far face doubles
      // as a way back to the beach. Keep the low rescue deck accessible.
      for(const [x,w,y] of [[206,3,121],[209,2,124],[211,2,121]]){
        box(x,114,w,y-114,M.Bedrock);
      }
      box(206,114,1,4,M.Stone);
      box(212,115,2,4,M.Stone);
    }
    box(199,117,2,1,M.Bedrock);
    return;
  }
  // The bear stays on the broad log. The landing is outside its patrol.
  deck(178,182,118);
  box(188,116,18,2,M.Wood);
  // Miss a running leap and the lower rope walk leads back to the lip.
  deck(211,217,120);
  deck(221,226,122);
  deck(215,217,116);
  climb(206,115,118);
}
