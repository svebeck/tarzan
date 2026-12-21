import {Material as M} from './generator.ts';

export const tombFire={x:329,y:77};
export const sunKing={x:375,y:79};
export const launch={takeoff:348.4,top:77,direction:1};

export function carveSunTomb(surface:Uint8Array,
  box:(x:number,y:number,w:number,h:number,m:number)=>void,
  shaft:(x:number,bottom:number,top:number)=>void){
  function ladder(x:number,base:number,top:number){
    box(x-1,base,2,top-base+1,M.Air);
    shaft(x-1,base,top);
  }
  // Stay above the y=72 dungeon lintel and below the oasis. A solid
  // sill at the mouth of the well keeps the water out of the tomb.
  box(318,73,66,16,M.Stone);
  for(const x of [330,333])box(x,92,1,4,M.Foundation);
  ladder(332,82,96);
  box(319,82,14,5,M.Air);
  box(324,82,5,5,M.Sand);
  box(325,87,3,1,M.Sand);
  box(319,77,14,4,M.Air);
  ladder(321,77,82);
  // Launch out of the low drain. Enough headroom for a fully boosted
  // arc, with room to brake on the landing before waking the guard.
  box(333,77,9,1,M.Air);
  box(333,78,9,3,M.Bedrock);
  box(342,77,19,8,M.Air);
  box(343,85,4,1,M.Air);
  box(353,85,8,2,M.Air);
  box(346,76,4,1,M.Foundation);
  box(350,74,11,3,M.Air);
  ladder(351,74,77);
  // A seam from the dune steps down to the runway. Players arriving
  // without the ball can excavate their own entrance and use the underpass.
  for(let x=344;x<=355;x++){
    const bottom=85+Math.max(0,x-347);
    const top=x>=351 ? surface[x] : bottom+4;
    box(x,bottom,1,top-bottom,M.Sand);
    if(x<=347)box(x,85,1,1,M.Clay);
  }
  // A buried service passage beneath the far lip and a ladder out.
  box(359,74,9,3,M.Air);
  box(360,74,5,3,M.Sand);
  box(361,77,3,1,M.Sand);
  box(361,79,21,9,M.Air);
  for(const x of [361,368,379])box(x,86,3,2,M.Foundation);
  ladder(367,74,79);
  // The new drill opens a side exit onto the jungle shaft. That shaft
  // connects to the east dungeon gallery even when approached from above.
  box(382,79,2,4,M.Tungsten);
  // Offset the lower ladder so breaking through leaves room to stop.
  box(384,78,5,1,M.Stone);
  box(384,79,5,4,M.Air);
  ladder(385,79,surface[385]);
  ladder(388,66,79);
  box(386,66,3,4,M.Air);
  box(386,65,3,1,M.Stone);
}
