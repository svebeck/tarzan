import type {AuthoredLevel} from './game.ts';
import {Material as M} from './generator.ts';

export const tombFire={x:329,y:77};
export const oldSunKing={x:375,y:79};
export const burialChamber={x:375,y:59};
export const burialFire={x:365,y:59};
export const launch={takeoff:348.4,top:77,direction:1};

// Live coordinates, after the old galleries have been raised. Keep the
// original tomb generator intact for the terrain diff on pre-v21 saves.
export function connectSunTomb(level:AuthoredLevel){
  const {solid,water,lava,swamp,width}=level.layout;
  function box(x:number,y:number,w:number,h:number,m:number=M.Air){
    for(let j=y;j<y+h;j++){
      const i=x+j*width!;
      solid.fill(m,i,i+w);
      for(const field of [water,lava,swamp])field?.fill(0,i,i+w);
    }
  }
  function ladder(x:number,bottom:number,top:number){
    box(x-1,bottom,2,top-bottom+2);
    level.ladders=[...level.ladders!,{x,bottom,top,landing:true}];
  }
  // The old causeway now opens into the eastern dungeon. Stitch together
  // the existing landings at 162 and 135 and catch the ladder at 109.
  ladder(378,162,175);
  box(373,162,6,4);
  box(360,135,15,4);
  box(358,107,9,2,M.Wood);
  box(358,109,9,5);
  // Fast crossing over the open shaft. A slower climb on the west wall
  // doubles as an escape for miners arriving from the flooded depths.
  box(370,108,5,2);
  level.ziplines=[...level.ziplines!,{left:367,right:385,start:111.7,end:89}];
  box(382,84,7,2,M.Wood);
  box(382,86,7,5);
  box(386,84,2,2);
  box(385,69,4,2,M.Wood);
  box(377,69,5,2,M.Wood);
  box(366,69,7,2,M.Wood);
  box(358,69,6,2,M.Wood);
  ladder(359,95,109);
  ladder(362,71,95);
  ladder(367,59,71);

  // Camp on the western apron, outside aggro range. Leave the gap west
  // of the apron open to the plunge pool and the original haulway.
  box(361,57,28,2,M.Foundation);
  box(361,59,21,8);
  // A missed jump lands on the recessed roof. Both ends lead back up
  // to the timber walk, and the ladder still passes through the lintel.
  box(361,66,5,3,M.Foundation);
  box(368,66,14,1,M.Foundation);
  for(const x of [368,379])box(x,67,3,2,M.Foundation);
  // Drill a side exit to the ore cage. Keep its top landing separate
  // from the ladder to the jungle and the original cross-gallery.
  box(382,57,7,12,M.Bedrock);
  box(382,59,7,4);
  box(382,59,2,4,M.Tungsten);
  box(389,57,4,2,M.Foundation);
  box(389,59,4,120);
  box(389,179,4,1,M.Foundation);
  box(388,175,2,4);
  level.ladders=level.ladders!.map(l=>(l.x===388 && l.top===175) || (l.x===387 && l.top===86)
    ? {...l,landing:true} : l);
  level.tracks!.push({kind:'chain',x:391,stops:[59,175],dx:0,width:3.6});
}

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
