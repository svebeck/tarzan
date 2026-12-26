import {Material as M} from './generator.ts';
import {depth} from './world-depth.ts';

// Carve in upper-world coordinates before expandWorld raises the terrain.
export function firstDescent(box:(x:number,y:number,w:number,h:number,m:number)=>void,hatch:number){
  const passages:{x:number;y:number;width:number}[]=[];
  const rib=(x:number,bottom:number,right:number,top:number)=>box(x,bottom,right-x,top-bottom,M.Bedrock);
  function throat(x:number,y:number,width:number){
    rib(x,y-1,x+width,y+2);
    box(x,y,width,1,M.Air);
    passages.push({x,y:y+depth,width});
  }

  // Follow the existing roof of the switchbacks. A pickaxe can still
  // open internal shortcuts, including the original two shaft plugs.
  rib(106,78,107,92);
  rib(106,91,135,92);
  rib(133,91,135,106);
  rib(156,97,159,106);
  rib(158,97,166,98);
  rib(165,97,166,101);
  rib(165,100,184,101);
  rib(183,94,184,101);
  rib(183,93,195,95);
  rib(194,90,195,94);
  rib(194,90,236,91);
  rib(235,90,236,93);
  rib(235,92,260,93);
  rib(259,78,260,93);
  rib(106,78,139,79);
  rib(169,78,260,79);
  throat(156,100,4);
  box(160,100,1,2,M.Air);
  throat(130,100,5);
  box(129,100,1,3,M.Air);
  box(128,100,1,2,M.Air);

  // The haul road spans the upper gallery. Leave its ladder mouths clear.
  rib(137,49,139,79);
  rib(169,49,171,79);
  // The amber pocket can still be excavated from the outer gallery.
  // Both of its entrances to the starting area are Ball-sized.
  throat(169,56,1);
  box(170,56,1,3,M.Air);
  box(168,56,1,3,M.Air);
  box(167,56,1,3,M.Clay);

  rib(169,54,175,55);
  rib(174,54,175,60);
  throat(174,56,2);
  for(const x of [137,169]){
    box(x-1,hatch,4,2,M.Air);
    rib(x-1,hatch-1,x+3,hatch);
    throat(x,hatch,x===169 ? 1 : 2);
  }
  // Match the timberworks incline on the far side of the eastern gap.
  for(let x=162;x<=181;x++){
    if(x>=169 && x<171)continue;
    const floor=x<=171 ? hatch : Math.round(hatch+(68-hatch)*(x-171)/10);
    box(x,floor,1,4,M.Air);
    box(x,floor-1,1,1,M.Stone);
  }
  // Keep the diggable seam outside the Ball-sized lip at x169.
  box(170,59,2,hatch-59,M.Dirt);
  box(170,hatch,2,2,M.Air);
  // The nest exits to the existing east ladder and amber pocket.
  rib(137,49,147,50);
  box(135,48,10,1,M.Air);
  // A low arch above the web nest keeps both volleys in view.
  rib(159,47,169,50);
  rib(161,46,166,47);
  rib(169,48,178,50);
  rib(145,38,147,49);
  rib(176,38,178,49);
  rib(145,38,178,39);
  throat(145,39,2);
  throat(176,39,2);

  // Optional return ledge above the quarry. Climb past the shaft fork.
  box(250,89,2,3,M.Stone);
  box(252,90,7,2,M.Air);
  box(252,89,4,1,M.Wood);
  box(254,90,1,2,M.Clay);
  box(256,86,2,6,M.Air);
  return passages;
}
