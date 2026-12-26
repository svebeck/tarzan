import {Material as M} from './generator.ts';
import {depth} from './world-depth.ts';

export const seaCurrent={x:35,bottom:depth+84,top:depth+93,width:4};

export function coastalPass(surface:Uint8Array,
  box:(x:number,y:number,w:number,h:number,m:number)=>void,
  fillWater:(left:number,right:number,bed:number,top:number)=>void){
  // Keep the takeoff flat. A roll jump can clear a long gap, but only
  // a spin jump clears the face of the coastal shelf from this side.
  for(let x=103;x<130;x++){
    const y=x<114 ? Math.min(99,94+Math.floor((x-103)*.7)) : Math.max(96,100-Math.floor((129-x)/2));
    surface[x]=y;
    box(x,y,1,104-y,M.Air);
    box(x,y-2,1,2,x<110 ? M.Sand : M.Dirt);
  }
  box(101,94,4,1,M.Sand);
  surface.fill(95,101,105);
  // A root arch interrupts the downhill run. Come up the west rungs
  // onto a dry takeoff. There is room to spin but no long roll launch.
  box(110,92,13,4,M.Bedrock);
  box(122,96,1,1,M.Air);
  surface[122]=96;
  box(110,96,4,3,M.Bedrock);
  box(116,93,6,2,M.Air);
  for(let x=118;x<130;x++){
    const bottom=surface[x]+3;
    const top=102+Math.min(4,Math.floor((x-118)*.55));
    box(x,bottom,1,top-bottom,M.Bedrock);
  }
  box(118,95,2,4,M.Bedrock);
  box(116,95,2,3,M.Air);
  box(120,95,2,3,M.Air);
  box(105,92,6,1,M.Bedrock);
  // A return-only shortcut to the gallery. The sea floor and the ribs
  // above and below the bolt prevent digging around it from the east.
  box(2,79,105,1,M.Bedrock);
  box(96,80,11,13,M.Bedrock);
  box(80,80,22,4,M.Air);
  box(82,80,20,1,M.Bedrock);
  box(100,79,2,2,M.Air);
  box(80,80,2,18,M.Air);
  box(82,90,5,1,M.Stone);
  box(82,91,5,3,M.Air);
  box(83,91,1,3,M.Clay);

  // The boots are visible under the camp. Enter from the last log,
  // swim under the sandstone lip, then surface on the same side.
  box(29,80,17,4,M.Bedrock);
  box(29,84,17,11,M.Air);
  box(39,84,1,11,M.Bedrock);
  box(40,84,6,2,M.Bedrock);
  box(40,90,5,4,M.Bedrock);
  box(40,94,4,1,M.Sand);
  box(44,93,1,1,M.Sand);
  box(45,86,4,8,M.Air);
  box(45,85,4,1,M.Stone);
  box(45,91,1,2,M.Bedrock);
  box(38,92,1,1,M.Bedrock);
  fillWater(40,49,86,93);
  // Air on both sides. The ship ladder stops clear of the current.
  box(27,84,2,9,M.Air);
  box(27,83,2,1,M.Bedrock);
  fillWater(27,39,84,93);
  box(31,87,4,8,M.Bedrock);
  // A sea arch above the ship closes the aerial approach, including
  // late returns with Boost or a jet pack. The high gate clears the cable.
  for(let x=2;x<35;x++){
    const curve=Math.sqrt(1-((x-18)/17)**2);
    const roof=x>=31 ? 103 : Math.round(103+8*curve+Math.sin(x*.84));
    box(x,roof,1,Math.round(108+6*curve)-roof,M.Bedrock);
  }
}
