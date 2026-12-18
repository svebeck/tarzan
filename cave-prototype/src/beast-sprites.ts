import {pixelSheet,spriteInk} from './pixel-sheet.ts';
import {PATROL_SPIDER_SCALE,SPIDER_BOSS_SCALE} from './patrol-monster.ts';

// Source bounds, then the part size and joint in the local 22 px/tile rig.
// Re-sample the arachnid art at each final size, before the edge/ink pass.
const mask=[848,437,384,320,31,26,15,12] as const;
const shell=[31,808,359,396,36,33,18,16] as const;
const parts={
  grizzly:[24,28,374,354,15,14,6,6],
  hump:[421,26,431,345,25,15,13,8],
  paw:[940,20,260,367,8,11,3.8,2],
  viper:[11,415,392,334,17,15,6,8],
  coil:[450,443,353,303,9,8,4.5,4],
  mask,shell,smallMask:mask,smallShell:shell,iceMask:mask,iceShell:shell,
  queenMask:mask,queenShell:shell,
  crown:[413,787,342,421,21,21,10,15],
  wraps:[847,787,359,455,18,21,9,0]
} as const;
export type BeastPart=keyof typeof parts;
export const BEAST_SCALE=2.1,PHARAOH_SCALE=1.54;

function makeSheet(){
  const fur=spriteInk('kdvbBcsgynhpwRre',1.45,-6);
  const gold=spriteInk('kvoNitahMLWwpcgybBZX',1.39,-5);
  const scales=spriteInk('kvdJqGATjfFwgcyoBRerh',1.34,-5);
  const spiderKeys='kvdumMUQhWpswRreO';
  const carapace=spriteInk(spiderKeys,1.46,-4);
  const frost=spriteInk(spiderKeys,1.46,-4,{
    v:'i',d:'a',u:'i',m:'h',M:'W',U:'h',Q:'W',p:'l',s:'a',w:'W',R:'o',r:'T',e:'l',O:'W'
  });
  return pixelSheet(new URL('./assets/emberdeep/beasts.png',import.meta.url).href,parts,
    name=>name.startsWith('queen') ? SPIDER_BOSS_SCALE :
      name.startsWith('small') || name.startsWith('ice') ? PATROL_SPIDER_SCALE :
      name==='mask'||name==='shell' ? 1 :
      name==='crown'||name==='wraps' ? PHARAOH_SCALE : BEAST_SCALE,
    name=>name==='grizzly'||name==='hump'||name==='paw' ? fur :
      name==='viper'||name==='coil' ? scales :
      name==='crown'||name==='wraps' ? gold :
      name.startsWith('ice') ? frost : carapace);
}

let sheet:ReturnType<typeof makeSheet>|undefined;
export function loadBeasts(){return (sheet??=makeSheet()).ready;}
export function beastPart(name:BeastPart,x:number,y:number,z:number){
  const mesh=(sheet??=makeSheet()).part(name);
  mesh.name=name;
  mesh.position.set(x/22,y/22,z);
  return mesh;
}
