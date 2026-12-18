import type { pixelRig } from './forest-enemies.ts';
import { CAPTAIN_SIZE } from './captain.ts';
import { pixelSheet, spriteInk } from './pixel-sheet.ts';

// Atlas coordinates (top-left, width, height), then size and pivot in the
// rig's 22 px/tile space.
const parts={
  head:  [4,10,416,404,26,25,14.5,20],
  coat:  [443,16,372,403,22,20,11,16.5],
  sleeve:[831,125,423,173,12,5.5,1.5,2.7],
  peg:   [117,430,184,394,6,10,3,0],
  boot:  [483,432,264,392,8,10,3.2,0],
  bird:  [860,429,384,403,18,18,11,7],
  sabre: [130,838,150,416,11,32,3,26],
  pistol:[412,926,417,253,17,10,2.3,7.4],
  bomb:  [910,842,310,382,11,14,4.4,9.5],
} as const;

type Part=keyof typeof parts;
export const MACAW_SIZE=1.65;
function captainSheet(){
  const ink=spriteInk('kdmMhwvBbDcgypnsRreotiTal',1.56,-16);
  return pixelSheet(new URL('./assets/emberdeep/black-gale.png',import.meta.url).href,parts,
    name=>name==='bird'?MACAW_SIZE:CAPTAIN_SIZE,()=>ink);
}

let atlas:ReturnType<typeof captainSheet>|undefined;
export function captainSprites({body,materials}:ReturnType<typeof pixelRig>) {
  const {part}=atlas??=captainSheet();
  return (name:Part,x:number,y:number,z:number)=>{
    const mesh=part(name);
    materials.push(mesh.material);
    mesh.position.set(x/22,y/22,z);
    body.add(mesh);
    return mesh;
  };
}

export type CaptainSprites=ReturnType<typeof captainSprites>;
