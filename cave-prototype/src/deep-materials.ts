import {Material as M} from './generator.ts';
import type {CaveLayout} from './cave.ts';
import {spires} from './deep-world.ts';

// Coordinates mark the air cell above the supporting tile. Both the
// journal and the scenery check the support after excavation.
export const glowcaps=[
  [80,78],[96,78],[107,69],[111,69],[110,48],[111,48],[118,66],[120,66],
  [127,51],[130,51],[143,55],[146,55],[163,48],[166,48],[171,48],[177,48],
  [327,97],[340,89],[343,89],[332,58],[358,22],[366,25],[374,59],
  [409,56],[410,56],[419,66],[427,66],[458,66],[461,66],[469,135],[484,66],
  [545,47],[538,37],[533,31],[571,12],[572,12]
] as const;

export function deepMaterials({solid,water,swamp,width}:CaveLayout){
  const w=width!;
  // Follow local folds without painting over timber, vault masonry,
  // platforms, or any of the authored passage and reservoir boundaries.
  function lens(x:number,y:number,rx:number,ry:number,slope:number,material:number){
    for(let i=-rx;i<=rx;i++){
      const mid=y+i*slope+Math.sin((x+i)*.37)*.87;
      const span=ry*Math.sqrt(1-i*i/(rx*rx));
      for(let j=Math.ceil(mid-span);j<=Math.floor(mid+span);j++){
        const k=x+i+j*w;
        if(solid[k]!==M.Stone && solid[k]!==M.Gravel && solid[k]!==M.Clay)continue;
        if(material===M.Sand && !solid[k-w])continue;
        solid[k]=material;
      }
    }
  }
  // Silt fans on the lake bed, then damp banks beneath the roots.
  lens(35,21,24,6,-.26,M.Sand);
  lens(77,32,14,7,.54,M.Sand);
  lens(85,76,15,4,-.17,M.Dirt);
  lens(101,58,8,14,-.38,M.Dirt);
  lens(143,41,43,5,.06,M.Dirt);
  lens(174,49,10,9,-.35,M.Dirt);
  for(let y=39;y<46;y++)for(let x=113;x<162;x++){
    const k=x+w*y;
    swamp![k]=water[k];
  }
  // Dry pockets around Copper Run. The oil is a slick on the rock
  // itself, so mining it removes both its sheen and its low traction.
  lens(201,82,16,5,-.14,M.Sand);
  lens(203,49,15,4,.48,M.Sand);
  lens(242,36,9,3,.25,M.Sand);
  for(const [left,right,y] of [[186,191,48],[243,248,38],[345,351,36]]){
    for(let x=left;x<right;x++)solid[x+(y-1)*w]=M.OilShale;
  }
  // Volcanic glass runs along the caldera and up the fault.
  lens(177,32,16,3,.24,M.Obsidian);
  lens(218,32,13,3,-.25,M.Obsidian);
  lens(245,17,7,9,-.5,M.Obsidian);
  lens(264,33,12,4,.27,M.Obsidian);
  lens(357,64,6,19,-.82,M.Obsidian);
  lens(394,34,11,5,.46,M.Obsidian);
  lens(331,43,10,4,-.33,M.Sand);
  lens(409,54,9,4,.18,M.Dirt);
  lens(441,28,21,5,-.28,M.Sand);
  lens(486,37,11,8,.75,M.Sand);
  // Follow the needles into the ice grotto, leaving their caps intact.
  for(const [x,top,width] of spires){
    lens(x+Math.floor(width/2),top-6,width,2,.56,M.Crystal);
  }
  lens(537,23,14,4,-.3,M.Crystal);
  lens(507,51,10,4,-.53,M.Crystal);
  lens(591,101,17,6,.22,M.Crystal);
}
