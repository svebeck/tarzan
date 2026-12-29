import type {AuthoredLevel} from './game.ts';
import {terrainBox} from './deep-transit.ts';
import {Material as M} from './generator.ts';

// Live world coordinates. Leave the existing through roads, shafts, cables and
// flooded arches open. The flared ends of each rib give the mouths a silhouette.
type Rib={x:number;from:number;to:number;openings:[number,number][]};
export const divides:Rib[]=[
  {x:98,from:2,to:99,openings:[[19,35],[44,50],[65,83]]}, // city / roots
  {x:177,from:31,to:105,openings:[[48,54],[57,70]]}, // ore lifts and return cable
  {x:353,from:36,to:107,openings:[[36,43],[54,59],[65,70]]}, // east castle wall
  {x:402,from:2,to:103,openings:[[45,62],[85,89]]}, // shaft / aqueduct
  {x:499,from:2,to:79,openings:[[11,21],[55,71]]}, // aqueduct / spires
];
export function divideRegions(level:AuthoredLevel){
  const box=terrainBox(level);
  const {solid,width:w}=level.layout;
  for(const {x,from,to,openings} of divides){
    for(let y=from;y<=to;y++){
      if(openings.some(([lo,hi])=>y>=lo && y<=hi))continue;
      const left=Math.round(1.3+Math.sin(y*.34+x)+.6*Math.cos(y*.68));
      const right=Math.round(1.3+Math.cos(y*.39+x)*1.1+.5*Math.sin(y*.65));
      box(x-left,y,1+left+right,1,M.Bedrock);
    }
  }
  // Fold a layer of hard stone through the banks between the three old
  // mining galleries. Preserve deposits and vertical access at every depth.
  for(const y of [103,126,156]){
    for(let x=3;x<637;x++){
      if(x>=246 && x<=392 || x>=105 && x<=183 && y>126)continue;
      const base=y+Math.round(1.65*Math.sin(x*.115)+Math.cos(x*.29));
      const thickness=2+Math.round(Math.cos(x*.59));
      for(let j=0;j<thickness;j++){
        const i=x+(base+j)*w!;
        if(solid[i]===M.Stone && solid[i-1] && solid[i+1] && solid[i-w!] && solid[i+w!])solid[i]=M.Bedrock;
      }
    }
  }
}

export function linkEquipmentRoutes(level:AuthoredLevel){
  const box=terrainBox(level);
  const ladders=[...level.ladders!];
  function shaft(x:number,bottom:number,top:number){
    box(x-1,bottom,2,top-bottom+2);
    ladders.push({x,bottom,top,landing:true});
  }
  // Old shore quarry to the belfry. The ore cutting opens into the old
  // flooded gallery. The existing city bolt gives a shorter return east.
  box(75,158,13,1,M.Stone);
  box(75,159,13,4);
  shaft(78,159,176);
  box(77,176,3,3);
  box(79,176,1,2,M.Stone);
  shaft(86,135,159);
  box(84,135,11,4);
  box(88,134,6,1,M.Foundation);
  shaft(91,112,135);
  box(73,111,20,1,M.Stone);
  box(73,112,20,3);
  shaft(80,78,112);
  // Reseat the procedural guard on the new gallery floor, clear of the rung.
  for(const p of level.patrols??[]){
    if(p.x<73 || p.x>=93 || p.y<103 || p.y>115 || !p.caveTroll && !p.icy)continue;
    Object.assign(p,{x:85.5,left:83.5,right:87.5,y:112});
  }
  level.ladders=ladders;

  // A timber overhang faces the nursery's central perch. The cable chest
  // is reached across the gap, never by dropping through the gallery roof.
  box(107,89,2,12,M.Bedrock);
  box(109,89,9,1,M.Bedrock);
  box(109,100,15,2,M.Bedrock);
  box(109,98,6,2,M.Bedrock);

  // Anchor the coil balcony and the inside bolt to a rib, preventing a
  // straight cut up through the reward from the catch pool.
  box(238,81,12,2,M.Bedrock);
  box(247,88,3,10,M.Bedrock);
  for(let x=197;x<248;x++){
    const roof=97+Math.round(1.7*Math.sin((x-201)*.23));
    box(x,roof,1,2,M.Bedrock);
  }
  for(let i=0;i<3;i++)box(238+i,80-i,12-i,1,M.Bedrock);
  // Cap the drill seams. Leave a cooling shelf after each plug and the
  // lower kiln loop accessible from both ends.
  for(let x=115;x<151;x++){
    const roof=37+Math.round(Math.sin(x*.48));
    box(x,roof,1,2,M.Bedrock);
  }
  for(const x of [117,132,145]){
    box(x-1,35,4,2,M.Bedrock);
    box(x,37,2,3,M.Bedrock);
  }
  // No side shaft from the ice ledge directly into the twin tank.
  box(635,78,2,15,M.Bedrock);
  box(623,91,13,2,M.Bedrock);
}
