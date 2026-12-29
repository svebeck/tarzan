import { type Patrol, type PatrolKind, patrol } from './enemy-catalog.ts';
import { HEIGHT, WIDTH, Material as M } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { AuthoredLevel } from './game.ts';
import type { Upgrade, Pickup } from './upgrades.ts';
import type { Ladder } from './woodlands.ts';

export const upperMaps=[
  {id:36,slug:'gatehouse',name:'The Gatehouse',reward:'shovel',gate:81.5,key:68.5,keyY:22.84},
  {id:37,slug:'armoury',name:'The Shattered Armoury',reward:'pickaxe',gate:81.5,key:70.5,keyY:27.84},
  {id:38,slug:'throne',name:'The Old Throne Room',reward:'spin',gate:86.5,key:76,keyY:34.84}
] as const;
export const [ENTRY,ARMOURY,THRONE]=upperMaps;
export const gateSeal={x:9,y:32};
export const stairWindow={x:35,y:45};
export const LIFT={left:9,right:20,y:27};
export function courtLiftY(time:number|null) {
  const t=time===null ? 1 : Math.max(0,Math.min(1,(time-3.55)/2));
  return LIFT.y-31*t*t*(3-2*t);
}
export const COURT_SECONDS=10.6;
export const spinGaps=[[34,40],[48,55],[62,69]] as const;
// Frame the approach while movement stays live. Existing machinery reveals take
// over when operated. Leave the normal follow camera alone on wide screens.
export function castleLook(id:number,x:number,y:number,halfWidth:number,halfHeight:number,
  hasSpin:boolean,button?:{x:number;y:number}){
  let dx=1,dy:number|undefined;
  const lead=(offset:number,extent:number,normal:number,pad:number)=>{
    const limit=Math.max(0,extent-(extent<4 ? 1.05 : 1.6));
    const delta=offset-normal;
    const shift=Math.sign(delta)*Math.max(0,Math.abs(delta)+pad-extent);
    return Math.max(-limit,Math.min(limit,normal+shift));
  };
  if(button && y>=button.y && y<button.y+2.6 && x>button.x-10 && x<button.x){
    dx=lead(button.x-x,halfWidth,1,1.35);
  }else if(id===THRONE.id && !hasSpin && y>30 && x>=22 && x<28){
    dx=lead(22-x,halfWidth,1,1.5);
  }else if(id===ARMOURY.id && x>53 && x<59 && y>29){
    dx=lead(62-x,halfWidth,1,1.35);
    dy=lead(28-y,halfHeight,1,3.55);
  }else if(id===235 && y>39 && x>32){
    dx=lead(stairWindow.x-x,halfWidth,1,2.7);
    dy=lead(stairWindow.y+1-y,halfHeight,1,1.8);
  }
  return {dx,dy};
}
type Wing=typeof upperMaps[number];
export type UpperPlan={
  map:Wing|{id:number;gate:number;key:number;keyY:number}|{id:number;gate?:never;key?:never;keyY?:never};
  axes?:number[];
  spikes?:{x:number;y:number;width:number}[];
  hatches?:number[];
  beams?:{x:number;y:number}[];
  bars:{x:number;y:number;h:number}[];
  crackedWall?:{x:number;y:number;w:number;h:number;swoop?:boolean};
  highHint?:[number,string];
  arrows:{x:number;y:number}[];
  lights:[number,number][];
  hints:[number,string][];
};

// Only the plugs and cracked masonry can be mined through on the main route.
export function upperCastle(map:Wing,gear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT).fill(M.Bedrock);
  const upper:UpperPlan={map,bars:[],arrows:[],lights:[],hints:[]};
  const ladders:Ladder[]=[],pickups:Pickup[]=[];
  const patrols:Patrol[]=[];
  const index=upperMaps.indexOf(map);
  const startingGear:Upgrade[]=upperMaps.slice(0,index).map(m=>m.reward);
  if(gear.includes(map.reward)) startingGear.push(map.reward);
  function fill(a:number,b:number,y:number,top:number,m:number=M.Air) {
    for(let j=y;j<top;j++) solid.fill(m,j*WIDTH+a,j*WIDTH+b);
  }
  function pickup(x:number,y:number) {
    if(!startingGear.includes(map.reward)) pickups.push({kind:map.reward,x,y:y+.82});
  }
  function bars(x:number,y:number,h:number) {
    upper.bars.push({x,y,h});
  }
  function crackedWall(x:number,y:number,material:typeof M.Clay|typeof M.Stone) {
    // The crumbling mortar at the gate yields to the shovel. The armoury
    // has a stone core, so normal pickaxe damage and hit effects apply.
    const w=3,h=3;
    fill(x,x+w,y,y+h,material);
    upper.crackedWall={x,y,w,h};
  }
  function ladder(edge:number,bottom:number,top:number) {
    ladders.push({x:edge-.69,bottom,top});
  }
  function guard(kind:PatrolKind,x:number,y:number,r:number) {
    patrols.push(patrol(kind,x,y,r));
  }
  function lintel(x:number,y=27,top=36) {
    fill(x,x+2,y+4,top,M.Bedrock);
    fill(x-1,x+3,y+5,top,M.Bedrock);
  }
  const court=map.id===THRONE.id;
  const spawn={x:court ? 22.5 : 6.5,y:27.81};
  const portal={x:92.5,y:court ? 23.88 : 27.88};
  fill(4,96,27,36);
  if(map.id===ENTRY.id) {
    // The portcullis has no lock on this side. Excavate its old drain.
    fill(4,13,36,49);
    pickup(10,27);
    // A hook could pull you up to the timber and over the gate. Without it
    // the only way through is the drain.
    fill(16,25,36,39);
    fill(17,21,37,39,M.Wood);
    bars(20,27,6);
    fill(20,24,33,34,M.Bedrock);
    fill(14,27,22,25);
    fill(14,17,25,27,M.Dirt);
    fill(24,27,22,27);
    ladder(27,22,27);
    upper.arrows.push({x:15.5,y:27},{x:59.5,y:27});
    // Compacted earth seals the servants' hallway.
    lintel(30); lintel(36); lintel(45);
    fill(36,38,27,31,M.Clay);
    fill(49,52,27,36,M.Bedrock);
    crackedWall(49,27,M.Clay);
    // The lower sentry has the gate key. The upper gallery is barred.
    fill(54,62,36,39);fill(56,60,39,41);
    fill(66,78,36,38);fill(69,75,38,40);
    bars(64,27,9);
    fill(58,75,22,25);
    fill(58,61,25,27,M.Dirt);
    fill(73,75,22,27);
    ladder(75,22,27);
    guard('swordsman',68,22,2);
    upper.lights=[[8,27],[18,22],[29,27],[41,27],[55,27],[65,22],[72,22],[79,27],[90,27]];
    upper.hints=[
      [0,startingGear.includes('shovel') ? 'Use the shovel to open the drain below the sign.' :
        'The gate stripped your gear. Take the shovel by the arch.'],
      [10,'Dig down by the sign. Follow the drain under the bars.'],
      [23,'Climb the ladder with Up. Shovel through the clay seal.'],
      [40,'Use the shovel to break through the cracked bricks.'],
      [52,'Dig into the guardroom. The sentry has the gate key.'],
      [73,'The key is below. Climb down beside the bars.']
    ];
  } else if(map.id===ARMOURY.id) {
    // Tunnel into the rack from the left.
    fill(10,19,27,32,M.Bedrock);
    fill(10,13,27,30,M.Dirt);
    fill(13,19,27,30);
    bars(19,27,9);
    pickup(16,27);
    fill(10,12,30,36,M.Bedrock);
    // Break out through the back of the rack, then take the raised gallery.
    fill(16,23,23,26);
    fill(16,18,25,27,M.Stone);
    fill(21,23,23,27);
    ladder(23,23,27);
    upper.arrows.push({x:17.5,y:27},{x:57.5,y:34});
    guard('swordsman',27.5,27,2);
    bars(33,27,5);
    // The upper vent above the rack would be a jet pack shortcut.
    fill(23,30,36,48);
    fill(28,30,34,41,M.Bedrock);
    fill(28,36,41,45);
    fill(31,60,34,42);
    fill(31,60,32,34,M.Bedrock);
    ladder(31,27,34);
    fill(38,40,34,42,M.Stone);
    fill(46,49,34,42,M.Bedrock);
    crackedWall(46,34,M.Stone);
    fill(52,54,27,32,M.Bedrock);
    fill(56,59,27,34,M.Stone);
    fill(56,59,27,31);
    fill(59,60,34,42,M.Bedrock);
    guard('axeman',71,27,2);
    fill(62,73,36,38);fill(65,70,38,41);
    fill(36,41,30,32,M.Bedrock);fill(44,49,31,32,M.Bedrock);
    lintel(75);
    upper.lights=[[8,27],[15,27],[24,27],[34,34],[43,34],[53,34],[61,27],[74,27],[88,27]];
    upper.hints=[
      [0,'The weapon rack is buried. Dig right with the shovel.'],
      [13,'Use the pickaxe to break the stone floor under the rack.'],
      [21,'Climb to the armoury gallery. Break through the stone.'],
      [40,'Pick through the cracked wall to reach the armour chute.'],
      [49,'Dig down at the sign. Watch for the blades below.'],
      [59,'Hold Down to duck under the blades. Get past the axeman for the key.']
    ];
  } else {
    fill(4,27,36,46);
    fill(LIFT.left,LIFT.right,0,27);
    // Six connecting halls below the broken gallery. Missing a jump
    // drops you back on the route to the ladder, never into a sealed pit.
    for(const x of [30,39,48,57,66,75]) lintel(x,27,33);
    // A side balcony above the throne holds the missing spin ability.
    fill(20,25,33,34,M.Bedrock);
    fill(27,81,33,34,M.Bedrock);
    fill(27,81,34,44);
    for(const [x,end] of spinGaps) {
      fill(x,end,30,34);
      // Land on a stepped dais without taking fall damage on the return trip.
      fill(x-1,end+1,27,28,M.Bedrock);
      fill(x,end,28,29,M.Bedrock);
    }
    for(const x of [30,44,58,74]) lintel(x,35,44);
    ladder(27,27,34);
    pickup(22,34);
    fill(80,81,34,44,M.Bedrock);
    guard('vampire',75,34,2.4);
    for(let x=88;x<96;x++) fill(x,x+1,27-Math.min(4,x-87),27);
    upper.lights=[[22,36],[21,27],[28,34],[43,34],[57,34],[73,34],[28,27],[37,27],[46,27],[55,27],[64,27],[73,27],[83,27],[94,23]];
    upper.hints=[
      [0,'The lift is gone. Climb the ladder on the right to reach the key.'],
      [27,'The stair key is overhead. Return left and climb the ladder.']
    ];
  }
  const door=Math.floor(map.gate);
  fill(door-1,door+2,31,36,M.Bedrock);
  return {name:map.name,environment:'castle',outdoors:true,objective:upper.hints[0][1],portal,
    level:{layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
      spawn,startingGear,pickups,crates:[],patrols,ladders,upper}};
}
