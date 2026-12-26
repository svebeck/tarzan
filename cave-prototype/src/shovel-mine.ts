import {Material as M,ridge} from './generator.ts';
import {patrolBetween} from './enemy-catalog.ts';
import {depth} from './world-depth.ts';
import type {Machine} from './mechanisms.ts';

export const toolCache={x:146.5,y:86.8};
export const toolGate={
  id:'toolGate',control:'pull',stations:[{x:139.5,y:86+depth}],
  target:{x:149,y:86+depth},width:1,travel:4
} satisfies Machine;
export const mineFire={x:237,y:79};
export const mineHeart={id:'heart8',x:253,y:90.8,label:'Heart container'} as const;
// Patrols and treasures are raised with the upper world. Roosts and
// chests are placed after the deep caves have been added.
export const mineSpider=patrolBetween('spider',176.6,183.2,86);
export const mineRoosts=[
  {kind:'bat',x:238.5,roof:depth+92},
  {kind:'spider',x:189.5,roof:depth+84},
  {kind:'bat',x:141.5,roof:depth+84}
] as const;
export const mineGold=[
  ['hopper',195.5,depth+86,3],
  ['haul-road',177.5,depth+81,3]
] as const;
type Carvers={
  box:(x:number,y:number,w:number,h:number,m:number)=>void;
  fillWater:(left:number,right:number,bed:number,top:number)=>void;
  shaft:(x:number,bottom:number,top:number)=>void;
};

export function carveToolRoom(box:Carvers['box']){
  // The left alcove ends at a wall. Leave space to step back with the grip.
  box(134,86,3,2,M.Dirt);
  box(134,88,3,3,M.Stone);
  box(134,88,3,1,M.Wood);
  box(137,86,3,3,M.Air);
  box(137,90,3,1,M.Stone);
  box(137,89,3,1,M.Wood);
  box(140,86,3,5,M.Stone);
  box(140,86,1,2,M.Bedrock);
  // Shovel down to the haul road without opening a second path to the prize.
  box(135,83,2,3,M.Dirt);
  box(141,83,1,1,M.Air); // Leave five clear tiles under the relocated roost.
  box(143,86,7,4,M.Air);
  box(143,90,7,1,M.Wood);
  box(toolGate.target.x,86,toolGate.width,toolGate.travel,M.Bedrock);
}

// The haul road crosses the starter shaft one floor below the tool room.
// Leave the lower caverns intact, including their ladder mouths and ore.
export function carveShovelMine({box,fillWater,shaft}:Carvers,switchback=false){
  function ladder(x:number,bottom:number,top:number){
    box(x,bottom,2,top-bottom+2,M.Air);
    shaft(x,bottom,top);
  }
  function passage(points:[number,number][],clearance:number){
    ridge(points,(x,y)=>{
      const h=clearance+Math.round(.7*Math.sin(x*.48)+.35*Math.cos(x*.93));
      box(x,y-1,1,1,M.Stone);
      box(x,y,1,h,M.Air);
    });
  }
  // The cuttings have a continuous rock roof. Shovelling straight down
  // from the overworld should not drop you onto the last shelf.
  box(106,78,44,14,M.Stone);
  box(152,78,108,12,M.Stone);
  box(152,90,35,3,M.Stone);
  box(159,93,26,6,M.Stone);
  box(164,99,19,2,M.Stone);
  box(234,90,26,4,M.Stone);

  // Follow the roots beyond the map. The ledge looks down into the
  // sand hopper, with a ladder back to the landing for a retreat.
  passage([[159,94],[164,94],[168,96],[173,96],[176,94],[183,94]],3);
  box(159,94,4,3,M.Dirt);
  box(159,96,2,1,M.Wood);
  box(161,97,5,1,M.Stone);
  box(167,98,8,1,M.Wood);
  box(169,96,4,2,M.Clay);
  box(171,96,1,1,M.Gravel);
  box(178,93,4,1,M.Wood);
  passage([[178,86],[194,86],[199,87],[204,87],[206,86],[214,86],
    [219,87],[225,86],[235,86],[241,88],[246,88],[251,86],[259,86]],3);
  if(switchback){
    // Double back past the original shaft. A single stone rib separates
    // the foot of the west ladder from the shortcut opened by the pickaxe.
    box(153,90,28,3,M.Air);
    box(163,90,8,1,M.Stone);
    box(166,93,7,1,M.Wood);
    box(157,90,4,3,M.Dirt);
    box(165,91,5,2,M.Gravel);
    box(174,90,3,3,M.Clay);
    ladder(179,90,94);
    ladder(153,86,90);
    box(155,86,24,3,M.Air);
    box(156,86,5,3,M.Sand);
    box(162,89,6,1,M.Wood);
    box(165,86,4,3,M.Clay);
    box(171,86,5,3,M.Dirt);
  }else ladder(179,86,94);

  // Break the clay toe and the loose centre spills down into the cut.
  box(184,88,10,5,M.Air);
  box(185,86,8,2,M.Clay);
  box(185,88,8,5,M.Sand);
  box(184,93,10,1,M.Stone);
  box(194,90,17,1,M.Stone);
  box(196,89,6,1,M.Wood);
  // A spring under the roots. Shallow banks, a submerged clay plug and
  // dry space on both sides of the short underwater swim.
  box(205,84,12,4,M.Air);
  box(204,85,1,1,M.Air);
  box(217,85,1,1,M.Air);
  box(209,87,5,3,M.Stone);
  box(211,84,2,3,M.Clay);
  fillWater(205,211,84,87);
  fillWater(213,217,84,87);
  box(222,86,3,3,M.Dirt);
  box(227,86,5,2,M.Gravel);
  box(227,88,5,1,M.Wood);
  // The east end opens up into the remains of an old quarry.
  box(237,89,22,3,M.Air);
  box(240,91,5,1,M.Foundation);
  box(244,88,2,1,M.Wood);
  box(249,86,3,3,M.Clay);
  box(252,86,4,5,M.Sand);

  // Return under the pool. Timber piers divide a shallow flooded trench.
  // The fire is on the dry lip so a missed jump is cheap to retry.
  passage([[152,79],[162,79],[169,81],[176,81],[181,79],[188,79],
    [195,80],[201,80],[205,79],[214,79],[220,80],[226,79],[259,79]],4);
  ladder(256,79,86);
  box(247,79,4,3,M.Dirt);
  box(246,82,6,1,M.Wood);
  box(236,78,2,1,M.Bedrock);
  box(236,79,2,3,M.Air);
  box(218,79,12,6,M.Air);
  fillWater(218,230,79,81);
  for(const x of [220,225])box(x,79,2,2,M.Wood);
  box(216,79,1,1,M.Stone);
  box(217,79,1,2,M.Stone);
  box(230,79,1,2,M.Stone);
  box(231,79,1,1,M.Stone);
  box(204,83,14,1,M.Stone);
  box(202,79,4,3,M.Clay);
  box(192,82,6,1,M.Wood);
  box(193,80,5,2,M.Sand);
  box(184,79,4,3,M.Gravel);
  box(171,81,4,2,M.Dirt);
  box(156,79,6,3,M.Clay);
  // Cross the mine ladder, but leave the deeper galleries behind stone.
  box(150,78,2,1,M.Stone);
  passage([[107,79],[113,79],[118,81],[125,81],[130,79],[139,79],[144,80],[150,79]],4);
  box(137,79,4,3,M.Dirt);
  box(125,81,3,2,M.Clay);
  box(115,79,2,2,M.Gravel);
  // The last climb loops back towards the original ladder. A single
  // stone partition beside the pickaxe is its first immediate use.
  passage([[107,86],[117,86],[123,87],[128,87],[133,86],[149,86]],4);
  ladder(108,79,86);
  box(113,86,4,3,M.Sand);
  box(120,89,7,1,M.Wood);
  box(122,87,3,2,M.Dirt);
  box(130,86,3,3,M.Clay);
  box(136,88,6,1,M.Wood);
  box(136,86,5,2,M.Dirt);
  box(142,89,7,1,M.Wood);
  box(149,85,1,6,M.Stone);
}

export function shapeStarterMine(surface:Uint8Array,box:Carvers['box'],solid:Uint8Array,width:number){
  // Two outcrops frame the clearing. Their steep faces are on the camp
  // side, so a returning explorer can drop in from either direction.
  function outcrop(x:number,base:number,heights:number[]){
    for(const top of heights){
      surface[x]=top;
      box(x,base,1,top-base-1,M.Stone);
      box(x,top-1,1,1,M.Grass);
      x++;
    }
  }
  outcrop(129,91,[101,102,104,106,107,106]);
  outcrop(156,97,[106,107,107,104,103]);
  // Bring the footpaths up to the grade on the far side. A horizontal
  // pickaxe cut should open onto grass, not leave the miner under it.
  for(const [x,h] of [[135,2],[136,1],[154,1],[155,2]]){
    surface[x]+=h;
    box(x,97,1,h,M.Dirt);
    box(x,97+h,1,1,M.Grass);
  }
  // Seal the backs of the cuttings, including the sides of the sand
  // hopper and the quarry beside the dune. Keep the ladder mouths open.
  box(110,91,36,1,M.Stone);
  box(110,85,40,1,M.Stone);
  box(153,85,26,1,M.Stone);
  box(159,97,5,1,M.Stone);
  box(178,98,5,1,M.Stone);
  box(183,94,1,5,M.Stone);
  box(194,90,1,4,M.Stone);
  box(218,84,1,1,M.Stone);
  box(259,78,1,16,M.Stone);

  // Buried root beds and short pockets of alluvium, with open ground
  // between them for running, jumping and catching a breath.
  function pack(x:number,y:number,w:number,h:number,m:number){
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
      const index=i+j*width;
      if(solid[index]===M.Air)solid[index]=m;
    }
  }
  pack(174,96,1,2,M.Gravel);
  pack(198,87,2,2,M.Dirt);
  pack(201,87,3,2,M.Clay);
  pack(218,87,3,2,M.Gravel);
  pack(232,86,4,3,M.Dirt);
  pack(241,88,3,3,M.Gravel);
  pack(241,79,4,3,M.Clay);
  pack(233,79,3,3,M.Gravel);
  pack(209,79,5,3,M.Dirt);
  pack(180,79,2,3,M.Clay);
  pack(162,79,2,3,M.Gravel);
  pack(144,80,3,3,M.Clay);
  pack(132,79,3,3,M.Dirt);
  pack(119,81,3,3,M.Gravel);
  pack(118,86,2,3,M.Gravel);
}
