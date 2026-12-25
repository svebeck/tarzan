import {Material as M,ridge} from './generator.ts';

// Each find lives in the same world coordinates as its shelf and map marker.
// The relic IDs are also the permanent journal entries in the world save.
export const finds=[
  {id:'whistle',label:'Foreman’s whistle',icon:'wheel',x:238,y:20.8},
  {id:'mill',label:'Mill gear',icon:'wheel',x:446,y:21.8},
  {id:'runner',label:'Sled bearing',icon:'bearing',x:598,y:99.8},
  {id:'bell',label:'Diver’s bell',icon:'shell',x:81,y:30.8},
  {id:'pearl',label:'River pearl',icon:'shell',x:423,y:29.8},
  {id:'conch',label:'Frozen conch',icon:'shell',x:550,y:31.8},
  {id:'feather',label:'Copper feather',icon:'wing',x:143,y:46.8},
  {id:'kite',label:'Royal kite',icon:'wing',x:240,y:46.8},
  {id:'plume',label:'Frost plume',icon:'wing',x:575,y:47.8},
  {id:'amber',label:'Root amber',icon:'gem',x:171,y:56.8},
  {id:'jade',label:'Jade beetle',icon:'gem',x:398,y:56.8},
  {id:'coral',label:'Red coral',icon:'gem',x:22,y:57.8},
  {id:'spool',label:'Silk spool',icon:'spool',x:166,y:56.8}
] as const;

export function galleryName(x:number,y:number){
  if(x<104)return y<24 ? 'Cinder Reef' : y<53 ? 'Drowned Chapel' : 'Coral Grotto';
  if(x<253){
    if(y<28)return x>=181 ? 'Copper Run' : 'The Deep Fault';
    if(y<56)return x<148 ? 'Root Loft' : x<195 ? 'Silk Hollow' : 'Bellows Mine';
    if(x>=163 && x<=180)return 'Amber Roots';
    return x>195 ? 'Old Timberworks' : 'Caves';
  }
  if(x<387)return y>73 ? 'Tomb of the Sun' : 'Caves';
  if(x<502)return y<25 ? 'Broken Mill' : y<53 ? 'Jade Aqueduct' : 'Hanging Gardens';
  if(x>=551 && y>79)return 'Glacier Run';
  if(y<25)return 'Ember Vein';
  if(y<58)return x<564 ? 'Ice Cathedral' : 'Frost Chimney';
  return 'Blue Galleries';
}

type Carvers={
  box:(x:number,y:number,w:number,h:number,m:number)=>void;
  fillWater:(x:number,right:number,bed:number,top:number)=>void;
  shaft:(x:number,bottom:number,top:number)=>void;
  floors:Uint8Array[];
};
export const silkCamp={x:145,y:51};

// The Echo Crystal sits inside the root, between two drill faces. Keep a
// walking route under its shelf even on seeds with a high gallery floor.
export function carveEchoLoft(box:Carvers['box'],floor:Uint8Array){
  for(let x=103;x<=122;x++){
    const bottom=Math.min(floor[x],35+Math.max(108-x,0,x-117));
    box(x,bottom,1,Math.max(floor[x]+3,42)-bottom,M.Air);
  }
  // Taper the pocket into the ladder throat. Overlap the corners so
  // excavating every neighbouring stone never exposes a diagonal gap.
  box(109,38,8,6,M.Bedrock);
  box(108,40,1,3,M.Bedrock);
  box(110,43,6,3,M.Bedrock);
  box(111,46,4,9,M.Bedrock);
  box(110,49,1,4,M.Bedrock);
  box(115,45,1,4,M.Bedrock);
  box(110,39,5,4,M.Air);
  box(111,43,4,1,M.Air);
  box(112,44,2,9,M.Air);
  box(112,53,2,2,M.Tungsten);
  // Approach from the lower gallery as well, with room to stand and drill.
  box(115,39,1,3,M.Tungsten);
  box(116,39,1,3,M.Air);
  box(117,38,3,1,M.Stone);
  box(117,39,3,4,M.Air);
}

// The mine meets the middle gallery on the west side of the Queen's nest.
// Both ends remain climbable, even before a player has won the ball.
export function carveSilkHollow({box,shaft,floors}:Carvers){
  function ladder(x:number,bottom:number,top:number){
    box(x,bottom,2,top-bottom+2,M.Air);
    shaft(x,bottom,top);
  }
  // Descend beside the starter shaft. The return bolt is visible here
  // before the route doubles back through the roots from the far side.
  box(138,50,15,10,M.Stone);
  box(139,56,19,3,M.Air);
  box(142,59,5,1,M.Air);
  box(146,56,2,4,M.Stone);
  box(145,59,2,1,M.Gravel);
  box(149,58,4,1,M.Wood);
  box(154,59,7,1,M.Stone);
  // Match the mine landing, including when a seed slopes up across the hatch.
  const hatch=floors[0][150];
  for(let x=154;x<163;x++){
    const y=hatch+Math.round((floors[0][x]-hatch)*Math.max(0,x-156)/7);
    box(x,y-1,1,1,M.Stone);
    box(x,y,1,5,M.Air);
  }
  ladder(154,56,hatch);
  box(154,hatch-1,2,1,M.Wood);
  box(139,51,12,4,M.Air);
  box(143,54,4,1,M.Wood);
  box(silkCamp.x-1,silkCamp.y-1,2,1,M.Bedrock);
  ladder(140,51,56);
  ladder(148,39,51);

  // The brood chamber opens onto the deep ladder at x180. Keep those
  // rungs intact and blend the east bank back into each seed’s slope.
  for(let x=178;x<=195;x++){
    if(x===179 || x===180)continue;
    const floor=39+Math.round((floors[1][x]-39)*Math.max(0,x-187)/8);
    box(x,floor-1,1,1,M.Stone);
    box(x,floor,1,6,M.Air);
  }
  // Floorboards across the deep shaft keep the run to the east ladder
  // safe. Mine through from either side to reopen the deep descent.
  box(179,39,2,6,M.Air);
  box(179,38,2,1,M.Wood);
  // A low basalt channel delivers an ordinary ball into the amber pocket.
  // Leave the original dirt seam overhead as a second way to find it.
  box(173,55,14,5,M.Stone);
  box(173,56,1,3,M.Air);
  box(174,55,8,3,M.Bedrock);
  box(174,56,8,1,M.Air);
  box(182,56,5,3,M.Air);
  ladder(184,39,56);
}

export function carveUnderworld({box,fillWater,shaft,floors}:Carvers){
  // Ease back into the seeded galleries at both ends. Retain the mandated
  // floor at each existing shaft, even where the neighbouring seed is steep.
  function hall(tier:number,left:number,right:number,floor:number,roof:number) {
    const line=floors[tier];
    const blend=Math.max(Math.abs(line[left-1]-floor),Math.abs(line[right]-floor),4);
    for(let x=left;x<right;x++){
      const y=x-left<blend ? Math.round(floor+(line[left-1]-floor)*(1-(x-left+1)/blend)) :
        right-x<=blend ? Math.round(floor+(line[right]-floor)*(1-(right-x)/blend)) : floor;
      line[x]=y;
      box(x,y-2,1,2,M.Stone);
      const top=roof+Math.round(1.4*Math.cos(x*.42)+Math.sin(x*.77));
      box(x,y,1,Math.max(5,top-y),M.Air);
    }
  }
  function ladder(x:number,bottom:number,top:number){
    box(x,bottom,2,top-bottom+2,M.Air);
    shaft(x,bottom,top);
  }
  // An ore cart ramp over a dry haul road. Missing the lip lands on the
  // through route. Return up the west ladder or bore into the mine above.
  hall(2,181,250,11,28);
  box(188,13,11,2,M.Wood);
  ladder(186,11,15);
  for(let i=0;i<3;i++)box(199+i,13,1,3+i,M.Stone);
  box(204,24,24,7,M.Air);
  box(228,18,14,2,M.Wood);
  box(230,17,9,1,M.Wood);
  // Spoil heaps on the walking route beneath the broken track.
  ridge([[203,11],[208,13],[211,13],[216,10],[221,11],[225,11]],(x,y)=>{
    box(x,9,1,y-9,M.Gravel);box(x,y,1,4,M.Air);
  });
  // A reverse run in the east. Launch manually off the broken mill floor.
  hall(2,436,495,13,29);
  box(468,17,19,2,M.Wood);
  box(478,16,6,1,M.Wood);
  ladder(487,13,19);
  // A stone abutment catches longer flights with spin jump unlocked.
  box(436,19,15,2,M.Stone);
  box(436,21,2,4,M.Stone);
  box(441,18,9,1,M.Stone);
  box(445,17,3,1,M.Stone);
  ridge([[453,13],[461,10],[467,13]],(x,y)=>{
    box(x,y-1,1,1,M.Stone);box(x,y,1,5,M.Air);
  });
  fillWater(453,467,10,12);
  // Ice flume reached halfway up either mountain ladder. A stepped
  // downslope leads into a short kicker. The lower shelf rejoins the west.
  box(552,80,48,4,M.Stone);
  box(551,84,49,19,M.Air);
  box(552,83,48,1,M.Snow);
  box(552,93,12,2,M.Ice);
  ladder(552,84,95);
  ridge([[564,95],[571,89],[576,89],[580,93]],(x,y)=>{
    box(x,84,1,y-84,M.Stone);box(x,y-2,1,2,M.Ice);
  });
  box(580,98,20,12,M.Air);
  box(592,92,8,7,M.Ice);
  box(594,91,6,1,M.Stone);
  box(550,91,2,7,M.Air);
  ladder(580,84,92);
  // Air space under the flume gives a missed jump a way back.
  box(558,84,22,3,M.Air);
  // Ice teeth along the roof leave room for a full-speed crest launch.
  for(const [x,w,h] of [[554,4,3],[563,6,4],[573,4,5],[584,3,6],[593,5,4]]){
    const ceiling=x<580 ? 103 : 110;
    box(x,ceiling-h,w,h,M.Ice);box(x+1,ceiling-h-1,w-2,1,M.Ice);
  }

  // The old chapel, a broken aqueduct and an ice cave each have a dry
  // walkway above water. Rungs at both ends work even in gravity boots.
  function ruin(left:number,right:number,bed:number,top:number,stone:number) {
    hall(1,left-5,right+6,top,top+9);
    box(left-1,bed-2,right-left+2,top-bed+2,stone);
    box(left,bed,right-left,top-bed,M.Air);
    ladder(left,bed,top);ladder(right-2,bed,top);
  }
  ruin(50,87,30,39,M.Foundation);
  box(53,37,29,2,M.Foundation);
  for(const x of [57,66,75]){
    box(x,34,2,3,M.Foundation);box(x-1,36,4,1,M.Foundation);
    box(x,39,2,1,M.Foundation);
  }
  // A silted arch separates the bell from the east exit.
  box(82,30,3,9,M.Foundation);box(82,30,3,3,M.Clay);
  box(64,30,6,1,M.Foundation);
  fillWater(50,87,30,38);
  ruin(419,447,29,40,M.Stone);
  box(421,29,1,11,M.Stone);
  box(421,29,1,2,M.Gravel);
  box(422,37,9,3,M.Wood);
  box(431,39,3,1,M.Wood);
  box(434,36,10,4,M.Foundation);
  for(const x of [425,436,440])box(x,29,2,1,M.Gravel);
  box(431,34,2,5,M.Foundation);
  // A broken section vents to air behind the waterlogged wooden deck.
  box(429,37,2,3,M.Air);
  box(435,29,2,2,M.Stone);
  fillWater(419,447,29,39);
  ruin(510,555,31,40,M.Ice);
  for(let x=513;x<551;x++) {
    const depth=3+Math.round(1.45*Math.sin(x*.42)+Math.cos(x*.3));
    box(x,40-depth,1,depth,M.Ice);
  }
  box(527,36,5,4,M.Air);
  box(527,39,5,1,M.Ice);
  box(551,31,2,9,M.Ice);
  box(527,31,5,1,M.Ice);
  fillWater(510,555,31,38);

  // Broken upper exits give a returning miner a faster route. The chapel
  // has a stair of two broken capitals, the aqueduct a hanging catwalk,
  // and the frozen span a short landing where ice makes braking tricky.
  box(52,41,16,10,M.Air);
  box(59,41,4,1,M.Foundation);box(60,40,2,1,M.Foundation);
  box(52,44,5,1,M.Foundation);box(53,43,3,1,M.Foundation);
  ladder(53,45,floors[0][53]);
  box(432,41,13,9,M.Air);
  box(437,42,7,1,M.Wood);
  ladder(442,43,floors[0][442]);
  box(510,41,15,9,M.Air);
  box(513,42,4,1,M.Ice);
  ladder(513,43,floors[0][513]);

  // Perches under hookable beams. The loft is short and sheltered, the
  // mine opens into a long glide, the chimney climbs in the opposite direction.
  hall(1,128,147,39,54);
  box(129,51,6,1,M.Wood);box(135,48,2,1,M.Wood);
  box(141,44,5,2,M.Wood);
  box(138,39,3,2,M.Dirt);
  hall(1,211,252,39,55);
  box(214,52,7,1,M.Wood);box(221,49,4,1,M.Wood);
  box(236,44,8,2,M.Stone);box(237,43,6,1,M.Wood);
  box(230,54,2,3,M.Stone);
  box(220,39,6,1,M.Wood);
  box(222,40,3,1,M.Wood);
  hall(1,569,605,40,56);
  box(595,53,6,1,M.Wood);box(590,50,5,1,M.Ice);
  box(572,45,7,2,M.Ice);box(573,44,4,1,M.Ice);
  box(583,54,4,4,M.Ice);
  box(585,40,8,1,M.Ice);box(587,41,4,1,M.Snow);
  // Ore covers the rungs. After drilling the same ladder works both ways.
  for(const [x,y,tier] of [[234,20,1],[448,21,1],[573,47,0]]){
    const top=floors[tier][x],seal=y+7;
    ladder(x,y,top);
    box(x,seal,2,2,M.Tungsten);
  }
  // Small dig sites under a coloured seam. Preserve the walking surface
  // above the cache, even when the gallery is unusually low.
  for(const [x,y,cap] of [[171,56,M.Dirt],[398,56,M.Clay],[22,57,M.Gravel]]){
    const floor=floors[0][x];
    box(x-3,y-1,6,floor-y+1,M.Stone);
    box(x-2,y,4,3,M.Air);
    box(x-1,y+3,2,floor-y-3,cap);
    box(x-2,floor-1,4,1,cap);
    box(x-1,floor,2,3,M.Air);
    // A narrow service shaft runs alongside the cache. Break the clay
    // partition from either side for a way back up.
    if(x===171){
      box(152,y-1,17,1,M.Stone);
      box(152,y,17,3,M.Air);
      box(168,y,1,3,M.Clay);
    }else{
      box(x+2,y,1,3,M.Clay);
      box(x+3,y-1,2,1,M.Stone);
      ladder(x+3,y,floors[0][x+3]);
    }
  }
}
