import { type Patrol, type PatrolKind, patrolBetween, bossPatrol } from './enemy-catalog.ts';
import {HEIGHT,WIDTH,Material as M,profile,ridge} from './generator.ts';
import type {AuthoredLevel} from './game.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';
import type {Ladder} from './woodlands.ts';

type Basin={left:number;right:number;y:number};
export type DustDevil={x:number;y:number;height:number;sway:number};
export type Oil=Basin & {phase:number;drain?:number};
export type Seal={x:number;y:number};
export type Leap={direction:1|-1;lip:number;top:number;left:number;right:number;y:number;restart:number;restartY?:number;takeoff:number};
export type DesertPlan={
  id:number;
  jumps?:Leap[];
  spans?:[number,number,number][];
  backRidge?:[number,number][];
  seal?:Seal;
  markers?:[number,number,'down'][];
  sand:Basin[];
  oil:Oil[];
  winds:DustDevil[];
  springs:Basin[];
  ruins:{left:number;right:number;y:number;height:number;enclosed:boolean}[];
};

export const sealedSpringSuccessor={retired:188,next:189} as const;

// IDs belong to save files. Story order is independent of the layout.
export const duneChapters=[
  {id:180,name:'The Lost Caravan',objective:'Find the key beneath the caravan. Follow the buried ladder back up.'},
  {id:181,name:'The Sand Clock',objective:'Dig up through the clay in the middle of the hourglass. Let sand weigh down the brass floor.'},
  {id:182,name:'Buried Cistern',objective:'Dig through the clay in the pool floor. Follow the drain into the vault.'},
  {id:183,name:'The Grain Vault',objective:'Dig through the grain from the side. Climb over the middle shelf.'},
  {id:184,name:'The Hidden Well',objective:'Climb down the dry well. The way out is behind the water on the left.'},
  {id:185,name:'Under the Sphinx',objective:'Follow the torchlit passage under the paws. Dig through the nose from inside.'},
  {id:186,name:'Palmwater',objective:'Cross the lagoon on the palm stumps. Watch the water for teeth.'},
  {id:187,name:'Fallen Columns',objective:'Leap down the broken colonnade. Catch the key between the pillars.'},
  {id:189,name:'Dune Passage',objective:'Double-tap Down to roll. Jump at the gold arrows. Drop into each pool, hold Up and turn back.'},
  {id:190,name:'The Scarab Key',objective:'Pull the piston to drain the sand. Climb down for the scarab key.'},
  {id:191,name:'The Sand Engines',objective:'Ride the dust devil. Shovel through the sand cap above you to reach the upper gallery.'},
  {id:192,name:'The Hollow Obelisk',objective:'Climb inside the obelisk. Find the side opening and jump to the eastern balcony.'},
  {id:193,name:'The Three Hoppers',objective:'Recover the drill in the middle hopper. Bore east through the obsidian for the key.'},
  {id:194,name:'The Sunken Court',objective:'Swim through the flooded court. Surface in the air pocket before the last dive.'},
  {id:195,name:'The Dry Canal',objective:'Double-tap Down to roll. Jump uphill at the arrows. Ride the wind and race back over the oil.'},
  {id:196,name:'The Last Offering',objective:'Dig the sand from beneath the crate. If it slips away, break it for another offering.'},
  {id:197,name:'Valley of Kings',objective:'Drop through the royal terraces. Catch the wind at the valley floor to reach the crown.'},
  {id:198,name:'Tomb of the Sun',objective:'Defeat the pharaoh. Dodge his counterattack when he guards against the drill.'}
] as const;

export const desertMaps=[
  {id:240,after:181,name:'The Whispering Sands',objective:'Jump between the stone ribs. Hold Up or tap Jump to escape quicksand.'},
  {id:241,after:184,name:'Scorpion Pass',objective:'Watch the raised stingers. Dig under the guard tower for the key.'},
  {id:242,after:187,name:'The Wind Steps',objective:'Ride the whirlwinds up. Steer out near the top to reach the next ledge.'},
  {id:243,after:190,name:'The Black Wells',objective:'Watch for sparks. Snatch the key between flare-ups and drop into the spring if you catch fire.'},
  {id:244,after:192,name:'The Hidden Oasis',objective:'Dive beneath the arch. Follow the lower passage left to the key.'},
  {id:245,after:195,name:'Tomb of the Twins',objective:'Throw the west lever to drain the oil, or time the flames. The key lies east.'},
  {id:246,after:197,name:'Temple of the Four Winds',objective:'Climb the temple on four winds. Turn left at the second gust, then cross the high gallery.'}
] as const;
export type DesertMap=typeof desertMaps[number]|typeof duneChapters[number];

export function windCenter(w:DustDevil,seconds:number) {
  return w.x+w.sway*Math.sin(seconds*1.35+w.x);
}
export function oilState(oil:Oil,seconds:number) {
  if(oil.drain===1)return 'dry';
  const phase=(seconds+oil.phase)%5.5;
  return phase<2.8?'cool':phase<3.8?'sparks':'fire';
}
export function within(b:Basin,x:number,foot:number,depth:number,above=0) {
  return x>=b.left && x<b.right && foot>=b.y-depth-.15 && foot<=b.y+above;
}

export function desertMap(map:DesertMap,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  const desert:DesertPlan={id:map.id,sand:[],oil:[],winds:[],springs:[],ruins:[]};
  const patrols:Patrol[]=[],ladders:Ladder[]=[];
  const level:AuthoredLevel={layout:{solid,water,lava:water.slice()},spawn:{x:8.5,y:26.81},
    leftBoundary:5,startingGear,pickups:[],crates:[],desert,patrols,ladders};
  const portal={x:92.5,y:26.88};
  function rect(left:number,right:number,bottom:number,top:number,material:number=M.Bedrock) {
    for(let y=bottom;y<top;y++) solid.fill(material,y*WIDTH+left,y*WIDTH+right);
    if(material) for(let y=bottom;y<top;y++) water.fill(0,y*WIDTH+left,y*WIDTH+right);
  }
  function dunes(points:[number,number][]) {
    ridge(points,(x,top)=>{
      if(top<=26)return;
      rect(x,x+1,26,top-1,M.Dirt);
      rect(x,x+1,top-1,top,M.Sand);
    });
  }
  function guard(kind:PatrolKind,left:number,right:number,y=26) {
    patrols.push(patrolBetween(kind,left,right,y));
  }
  function key(x:number,y:number) {level.key={x,y:y+.85};}
  function climb(x:number,bottom:number,top:number) {ladders.push({x,bottom,top});}
  function ruin(left:number,right:number,y:number,height:number,enclosed=false) {
    desert.ruins.push({left,right,y,height,enclosed});
  }
  function sand(left:number,right:number,y=26) {
    // Line the entire pit, including its lips, so a dug bank can't leave a floating surface.
    rect(left-1,right+1,y-5,y);
    rect(left,right,y-4,y,M.Air);
    desert.sand.push({left,right,y});
  }
  function oil(left:number,right:number,phase:number,y=26) {
    rect(left-1,right+1,y-2,y);
    desert.oil.push({left,right,y,phase});
  }
  function spring(left:number,right:number,depth:number) {
    rect(left-1,right+1,25-depth,26);
    rect(left,right,26-depth,26,M.Air);
    for(let y=26-depth;y<26;y++) water.fill(1,y*WIDTH+left,y*WIDTH+right);
    desert.springs.push({left,right,y:26});
    climb(right-.7,26-depth,26);
    climb(left+.7,26-depth,26);
  }
  function wind(x:number,y:number,height:number,sway=1) {desert.winds.push({x,y,height,sway});}
  function supply(kind:Upgrade,x:number) {
    if(!startingGear.includes(kind)) level.pickups.push({kind,x,y:26.85});
  }
  function pool(left:number,right:number,bottom:number,top:number) {
    rect(left,right,bottom,top,M.Air);
    for(let y=bottom;y<top;y++) water.fill(1,y*WIDTH+left,y*WIDTH+right);
  }
  function sandSeal(x:number,y:number) {
    desert.seal={x,y};
    rect(x,x+1,y-6,HEIGHT);
    rect(x-1,x+2,y-3,y);
  }
  function buildRun(kind:'descent'|'ascent') {
    rect(4,97,0,HEIGHT,M.Air);
    level.pickups=[];
    const descent=kind==='descent';
    level.spawn.y=(descent?49:12)+.81;
    if(!startingGear.includes('roll')) level.pickups.push({kind:'roll',x:10,y:level.spawn.y});
    const jumps:Leap[]=[];
    desert.jumps=jumps;
    const spans:[number,number,number][]=[];
    desert.spans=spans;
    function span(left:number,right:number,y:number){
      rect(left,right,y-3,y);
      spans.push([left,right,y]);
    }
    function lane(direction:1|-1,platforms:[number,number,number][]) {
      for(const [i,[left,right,y]] of platforms.entries()) {
        span(left,right,y);
        if(!i) continue;
        const [l,r,top]=platforms[i-1];
        const lip=direction>0?r:l;
        // Distances from the lip are tuned for full rolling speed and the change in height.
        const lead=descent ? [7,4,4,5.75,4,5][jumps.length] : [3.5,3.5,5,6][jumps.length];
        jumps.push({direction,left,right,y,lip,top,restart:direction>0?l+1.5:r-1.5,takeoff:lip-direction*lead});
      }
    }
    if(descent) {
      lane(1,[[4,23,49],[47,58,48],[82,92,47]]);
      span(92,97,32);
      lane(-1,[[75,91,32],[40,52,32],[10,20,31]]);
      span(4,10,14);
      lane(1,[[11,25,14],[47,61,14],[82,97,13]]);
      pool(92,97,32,34);pool(4,10,14,16);
      rect(91,92,29,34);rect(10,11,11,16);
      climb(92.7,32,34);climb(9.3,14,16);
      portal.y=13.88;
    } else {
      lane(1,[[4,24,12],[42,56,15],[74,97,18]]);
      wind(91,18,26,.6);
      lane(-1,[[72,87,42],[38,50,39],[4,16,35]]);
      oil(39,42,1,39);
      portal.x=8.5;portal.y=35.88;
    }
  }
  rect(0,WIDTH,0,22);rect(0,WIDTH,22,26,M.Sand);
  rect(0,4,26,HEIGHT);rect(97,WIDTH,26,HEIGHT);
  supply('shovel',11);supply('spin',13);
  switch(map.id) {
    case 180:
      // A single, shallow archaeology lesson. The last wagon spans the dig.
      ruin(31,46,26,6);
      rect(22,39,18,26);
      rect(24,37,20,24,M.Air);
      rect(26,29,20,26,M.Air);
      rect(26,29,24,26,M.Sand);
      climb(27.5,20,26);
      key(35,20);
      ruin(23,38,20,4,true);
      dunes([[14,26],[18,28],[20,28],[24,26],[30,26],[36,29],[40,29],[47,26]]);
      rect(48,55,26,28,M.Wood);
      guard('cactus',58,59);
      guard('mummy',65,72);
      portal.x=78;
      break;
    case 181:
      rect(15,35,20,26);
      rect(16,31,22,26,M.Air);
      climb(16.7,22,26);climb(30.3,22,26);
      rect(22,24,24,26,M.Clay);
      rect(20,26,26,33,M.Sand);
      rect(19,20,26,34);rect(26,27,26,34);
      // The centre grains have no side support when the stopper breaks.
      ruin(15,32,22,12);
      sandSeal(36,26);
      level.machines=[{id:'balance',control:'plate',stations:[{x:23,y:22}],
        target:{x:36,y:26},width:1,travel:7}];
      rect(37,38,26,27);rect(38,47,26,28);
      guard('scorpion',41,45,28);
      dunes([[47,28],[49,27],[52,26],[56,26],[62,31],[72,27]]);
      portal.x=54;
      break;
    case 182: {
      // Low round dunes shelter the sinkhole. The settled sand caps sit on stable slopes.
      dunes([[4,26],[13,26],[17,29],[21,29],[26,26],[45,26],[50,28],[59,31],
        [67,32],[77,30],[87,27],[95,26],[97,26]]);
      rect(23,78,10,26);
      for(const [left,right] of [[23,27],[45,78]])rect(left,right,25,26,M.Sand);
      rect(25,49,15,21,M.Air);
      pool(27,45,22,25);
      rect(27,45,25,26,M.Air);
      rect(33,38,21,22,M.Clay);
      climb(27.7,22,26);climb(44.3,22,26);
      // The drain joins the vault. Its rising east passage stays above the settled water.
      climb(35.5,15,22);
      rect(46,51,17,22,M.Air);
      rect(49,54,18,23,M.Air);
      rect(53,62,18,24,M.Air);
      rect(62,77,12,22,M.Air);
      climb(62.7,12,18);
      ruin(24,62,15,8,true);ruin(62,77,12,9,true);
      guard('scorpion',16,21,29);
      guard('mummy',54,59,18);
      guard('scorpion',65,70,12);
      if(!startingGear.includes('pickaxe'))level.pickups.push({kind:'pickaxe',x:51.3,y:18.85});
      portal.x=73.5;portal.y=12.88;
      break;
    }
    case 183:
      rect(16,71,26,HEIGHT);
      rect(16,71,26,33,M.Air);
      profile(solid,16,33,[12,9,8,4,3,1,1],M.Air);
      profile(solid,64,33,[1,1,2,4,5,8,12],M.Air);
      desert.backRidge=[[13,25],[16,34],[20,38],[27,36],[62,36],[67,38],[71,33],[74,25]];
      rect(17,70,22,26);
      profile(solid,12,22,[1,1,2,3,3],M.Bedrock);
      profile(solid,70,22,[3,2,2,1],M.Bedrock);
      rect(21,29,28,33);rect(25,27,26,28,M.Sand);
      rect(32,42,26,28);
      rect(36,39,28,33,M.Sand);
      rect(45,53,29,33);
      rect(55,63,28,33);rect(59,60,26,28,M.Clay);
      ruin(16,71,26,7,true);
      guard('scorpion',66,71);
      portal.x=75;
      break;
    case 184:
      // The well is a U. Enter on the right, surface on the left.
      rect(5,66,8,26);
      rect(47,55,12,26,M.Air);
      rect(13,50,12,18,M.Air);
      rect(13,20,18,23,M.Air);
      rect(35,38,12,18,M.Sand);
      pool(14,32,12,16);
      climb(47.7,12,26);climb(53,12,26);climb(15.3,12,21);
      ruin(12,45,12,6,true);
      rect(16,20,20,21);
      dunes([[14,26],[20,30],[25,26],[30,26],[37,31],[40,31],[46,26],
        [56,26],[62,29],[66,29],[74,26]]);
      // Keep a solid cap under the dunes above the exit.
      rect(16,20,23,26,M.Air);
      rect(15,21,26,27);
      profile(solid,23,18,[1,1,2,2,3,2,2,1],M.Air);
      profile(solid,39,18,[-1,-1,-2,-2,-1],M.Bedrock);
      guard('cactus',27,28);
      guard('scorpion',40,46,12);
      desert.markers=[[53,26,'down']];
      portal.x=18;portal.y=21.88;
      break;
    case 185:
      rect(18,79,10,HEIGHT);
      // Windblown sand spills over the lip and down to the first gallery.
      rect(18,29,21,31,M.Air);
      profile(solid,16,26,[-1,-1],M.Air);
      profile(solid,18,21,[3,2,2,1,1],M.Sand);
      profile(solid,18,31,[12,8,7,5,2,1,1,2,2,1],M.Air);
      profile(solid,27,31,[-1,-2],M.Bedrock);
      desert.backRidge=[[15,25],[20,23],[23,25],[26,26],[30,34],[37,32],[56,33],
        [61,37],[68,36],[73,38],[75,35],[77,31],[80,25]];
      rect(23,42,16,23,M.Air);
      rect(39,45,16,26,M.Air);
      rect(44,63,22,26,M.Air);
      // Leave both rails clear of the shelf and support a step off either side.
      rect(47,58,16,21,M.Air);
      rect(50,52,21,22,M.Air);
      ladders.push({x:51,bottom:16,top:22,landing:true});
      rect(59,66,22,34,M.Air);
      rect(66,79,30,35,M.Air);
      rect(73,76,30,35,M.Clay);
      profile(solid,66,35,[1,2,2,2,1],M.Air);
      profile(solid,76,35,[1,3,7],M.Air);
      rect(79,97,22,30);
      climb(23.8,16,22);climb(42,16,22);climb(62,22,30);
      // Meet at the rock pier. Overlapping panels flicker at the shared depth.
      ruin(24,45,16,7,true);ruin(45,65,22,4,true);
      profile(solid,31,23,[1,2,2,2,1],M.Air);
      profile(solid,51,26,[1,1,2,2,2,1,1],M.Air);
      guard('mummy',30,37,16);guard('scorpion',54,57,16);
      portal.y=30.88;
      break;
    case 186:
      spring(19,79,5);
      // A sloping shelf at each bank gives swimmers a foothold. Keep both
      // ladder shafts free all the way to the bottom.
      for(const [x,h] of [[21,2],[22,1],[74,1],[75,2],[76,3]])
        rect(x,x+1,21,21+h);
      dunes([[11,26],[14,28],[17,26],[80,26],[85,26],[87,28],[90,26]]);
      for(const [x,w,h] of [[25,4,27],[35,3,29],[44,6,27],[55,5,29],[67,5,27]]) {
        rect(x,x+w,21,h,M.Wood);
      }
      for(const x of [30,39,50,61,72]) patrols.push({kind:'piranha',x:x+2,y:24,left:x,right:x+4});
      for(const x of [34.3,54.3])climb(x,21,29);
      guard('cactus',83,84);
      break;
    case 187:
      rect(5,22,26,41);
      // Reward a westward tunnel under the starting cliff, at any digging height.
      level.buriedHeart={x:10,bottom:22,top:26};
      level.spawn.y=41.81;
      for(const [x,w,y] of [[26,4,38],[36,4,34],[46,5,30],[57,4,33],[67,3,29]]) rect(x,x+w,26,y);
      sand(30,36);sand(51,56);sand(70,78);
      climb(25.3,26,38);climb(35.3,22,34);climb(45.3,26,30);
      ruin(19,78,26,10);
      key(56.5,26);
      climb(56.4,26,33);climb(61.7,26,33);
      guard('scorpion',80,88);
      break;
    case 189:
      buildRun('descent');
      break;
    case 190:
      sand(16,20);sand(55,62);
      rect(30,44,13,26);
      rect(31,43,22,26,M.Air);
      rect(31,43,14,21,M.Air);
      rect(33,37,22,26,M.Sand);
      rect(39,41,14,18);
      climb(31.6,14,26);climb(42.4,14,26);
      ruin(32,44,26,6);
      level.machines=[{id:'chute',control:'piston',stations:[{x:30.5,y:26}],
        target:{x:31,y:21},width:12,travel:0}];
      key(40,18);
      guard('scorpion',24,29);
      rect(45,51,26,27);guard('mummy',46,50,27);
      portal.x=70;
      break;
    case 191:
      rect(21,38,31,34);
      rect(27,31,31,34,M.Sand);
      rect(38,53,26,34);
      wind(29,26,11,.4);
      ruin(22,53,26,10);
      // The cap is wedged between stone ribs until cut from underneath.
      dunes([[14,26],[18,28],[22,26],[32,26],[35,27],[38,26]]);
      rect(22,25,30,31);rect(34,38,30,31);
      guard('mummy',39,48,34);
      rect(58,74,26,36);climb(53.7,26,34);
      portal.x=70;portal.y=36.88;
      break;
    case 192:
      rect(25,55,26,55);
      rect(25,52,26,31,M.Air);
      profile(solid,25,31,[3,2,1,1],M.Air);
      profile(solid,41,31,[1,2,2,1],M.Air);
      rect(47,52,31,39,M.Air);
      rect(28,48,35,39,M.Air);
      rect(28,32,39,48,M.Air);
      rect(32,55,44,48,M.Air);
      rect(38,41,44,48,M.Sand);
      dunes([[15,26],[19,29],[21,29],[25,26]]);
      profile(solid,30,26,[1,1,2,2,2,2,1,1],M.Bedrock);
      profile(solid,35,39,[1,1,2,2,2,1,1],M.Air);
      profile(solid,28,55,[1,1,2,2,2,2,2,1,1],M.Bedrock);
      climb(50,26,35);climb(29.5,35,44);
      ruin(28,52,35,4,true);ruin(28,54,44,4,true);
      guard('scorpion',35,42,35);
      climb(55.7,26,44);
      rect(61,74,26,42);guard('mummy',62,68,42);
      portal.x=72;portal.y=42.88;
      break;
    case 193:
      rect(12,77,12,26);
      rect(14,75,15,21,M.Air);
      for(const x of [18,39,62]) {
        rect(x,x+4,21,26,M.Air);
        rect(x,x+4,24,26,M.Sand);
        climb(x+2.5,15,26);
      }
      ruin(14,75,15,6,true);
      dunes([[23,26],[29,30],[32,30],[38,26],[44,26],[51,28],[57,27],[61,26],
        [67,26],[71,29],[75,26]]);
      rect(26,32,19,21);rect(28,30,18,19);rect(50,56,20,21);
      rect(68,73,19,21);
      guard('mummy',17,31,15);guard('scorpion',61,70,15);
      rect(36,38,15,21,M.Clay);rect(46,48,15,21,M.Obsidian);rect(58,60,15,21);
      if(!startingGear.includes('drill')) level.pickups.push({kind:'drill',x:41.5,y:18.25});
      key(54,15);
      portal.x=82;
      break;
    case 194:
      rect(15,84,9,HEIGHT);
      rect(15,22,25,31,M.Air);
      rect(18,24,14,30,M.Air);
      // Two weathered openings above the flooded court, with a rock rib
      // separating the central air pocket from the surface.
      profile(solid,15,31,[9,7,4,3,3,2,1],M.Air);
      profile(solid,11,22,[1,1,2,2],M.Bedrock);
      profile(solid,15,25,[1,1],M.Sand);
      profile(solid,17,24,[1],M.Sand);
      profile(solid,76,31,[1,1,2,1,2,3,6,8],M.Air);
      desert.backRidge=[[13,25],[17,24],[19,27],[24,34],[38,31],[46,33],[62,29],
        [74,35],[78,27],[83,24],[87,25]];
      pool(18,80,14,20);
      rect(40,52,20,26,M.Air);
      profile(solid,40,26,[2,2,2,2,3,4,4,3,2,1,1],M.Air);
      profile(solid,39,23,[3],M.Air);
      profile(solid,52,22,[3,1],M.Air);
      rect(51,52,20,22);
      rect(75,81,20,31,M.Air);
      rect(80,84,26,31,M.Air);
      rect(29,32,14,17);rect(34,37,17,20);climb(28.3,14,17);
      rect(55,57,14,20,M.Clay);rect(65,70,17,20);
      ruin(18,80,14,6,true);
      climb(18.8,14,25);climb(46,14,21);climb(78,14,26);
      rect(40,45,20,21);
      break;
    case 195:
      buildRun('ascent');
      break;
    case 196: {
      // The box survives one step down, but shatters if thrown at the altar.
      const crateHome={x:29.5,y:27.45};
      level.crates=[crateHome];
      rect(15,59,22,26);rect(15,59,34,HEIGHT);
      profile(solid,10,22,[1,1,2,2,3],M.Bedrock);
      profile(solid,59,22,[3,3,2,1],M.Bedrock);
      rect(26,33,26,27,M.Sand);
      rect(27,32,29,34);
      rect(43,44,26,34);
      level.crateGate={catchOffering:true,plate:{x:29.5,y:26},crateHome,tiles:{x:43,y:26,height:8}};
      ruin(15,59,26,8,true);
      desert.backRidge=[[10,25],[12,28],[13,32],[15,36],[20,38],[26,36],[50,36],[55,38],[59,36],[61,30],[64,25]];
      profile(solid,15,34,[9,8,5,4,2,1],M.Air);
      profile(solid,21,34,[-1,-1,-2,-2,-1],M.Bedrock);
      profile(solid,53,34,[1,2,3,6,7,10],M.Air);
      rect(47,51,32,34);rect(51,53,33,34);
      dunes([[58,26],[61,28],[64,26],[68,26],[74,30],[83,26]]);
      guard('mummy',48,56);
      portal.x=65;
      break;
    }
    case 197:
      rect(5,24,26,46);level.spawn.y=46.81;
      rect(24,34,26,42);rect(34,44,26,38);rect(44,53,26,34);rect(53,56,26,30);
      for(const [lip,y] of [[24,46],[34,42],[44,38],[53,34],[56,30]]){
        profile(solid,lip-3,y,[-1,-1,-2],M.Air);
        profile(solid,lip-3,y-1,[-1,-1],M.Sand);
        rect(lip-1,lip,y-3,y-2,M.Sand);
      }
      guard('mummy',26,32,42);guard('scorpion',45,52,34);
      oil(57,63,2);
      wind(69,26,22,1.35);
      rect(73,97,26,45);
      ruin(62,81,26,19);
      key(69,44);
      portal.y=45.88;
      break;
    case 198:
      // Keep the original painted throne hall and wave triggers.
      rect(15,97,36,HEIGHT);rect(15,97,0,26);rect(27,32,26,29);
      rect(39,43,31,36);
      profile(solid,15,36,[9,6,3,2,1],M.Air);
      // Keep the combat floor clear. Deep stepped bays frame the throne.
      for(const x of [18,46,74]) {
        rect(x,x+16,36,38,M.Air);rect(x+3,x+13,38,40,M.Air);
        rect(x+6,x+10,40,41,M.Air);
      }
      rect(63,66,33,36);rect(69,72,33,36);
      supply('pickaxe',12);
      patrols.push(bossPatrol('pharaoh',{attackFromX:45,x:78,y:26,left:63,right:90}));
      for(let i=0;i<8;i++) patrols.push({kind:'mummy',summon:true,x:54+i*4,y:26,left:43,right:92});
      break;
    case 240:
      sand(16,21);sand(24,32);sand(35,40);
      // A low stepping stone gives a player who sinks a shorter first climb.
      rect(21,24,25,26,M.Air);
      rect(21,24,22,25);
      guard('scorpion',42,49);
      ruin(45,76,26,8);
      sand(51,58);sand(61,66);sand(71,79);
      rect(58,61,26,28);rect(67,71,26,27);rect(79,81,26,27);
      key(69.5,27);
      guard('scorpion',81,88);
      break;
    case 241:
      ruin(26,36,26,9);
      dunes([[9,26],[12,28],[14,28],[16,26]]);
      profile(solid,25,26,[1,1],M.Bedrock);
      profile(solid,32,26,[1],M.Bedrock);
      guard('scorpion',17,24);
      rect(27,32,26,28);
      guard('scorpion',28,31,28);
      rect(37,66,15,26);
      rect(38,44,17,26,M.Air);
      rect(38,44,23,26,M.Clay);
      profile(solid,38,26,[-1,-1],M.Sand);
      profile(solid,42,26,[-1,-1],M.Sand);
      rect(44,63,17,22,M.Air);
      rect(52,55,17,22,M.Sand);
      rect(62,65,17,26,M.Air);climb(63.5,17,26);
      climb(40.5,17,26);
      ruin(38,64,17,5,true);
      guard('scorpion',55.8,61,17);
      key(61.5,17);
      rect(46,57,26,HEIGHT);
      profile(solid,46,28,[10,6,4,1],M.Air);
      profile(solid,53,28,[2,3,6,9],M.Air);
      dunes([[44,26],[46,28]]);
      dunes([[57,29],[59,27],[61,26]]);
      ruin(46,57,26,14);
      sand(68,74);
      guard('scorpion',81,88);
      break;
    case 242:
      wind(19,26,9,.7);rect(23,36,26,33);
      wind(32,33,10);rect(36,47,26,41);
      ruin(23,47,33,10);
      guard('scorpion',38,44,41);
      key(45,41);
      // A stepped descent makes a missed landing recoverable without a jet pack.
      rect(47,54,26,37);rect(54,61,26,32);
      sand(62,68);wind(74,26,10);
      rect(78,97,26,34);
      portal.y=34.88;
      break;
    case 243:
      oil(16,24,0);
      rect(28,38,26,32);climb(27.3,26,32);
      oil(30,37,2.7,32);
      spring(42,49,3);
      ruin(53,91,26,9);
      guard('scorpion',52,58);
      // The key hangs low over the middle burner. Cover prevents a high jump
      // from clearing both wells, with a dry refuge between their cycles.
      rect(59,83,29,HEIGHT);
      profile(solid,59,29,[10,4,1],M.Air);
      profile(solid,80,29,[1,4,9],M.Air);
      rect(69,72,29,32,M.Air);
      oil(60,69,.9);oil(72,81,3.8);
      key(65,26);spring(83,89,2);
      break;
    case 244:
      sand(16,21);
      guard('scorpion',24,31);
      spring(35,62,6);
      rect(44,52,24,29);
      // The upper swim lane looks down into a separate west-facing shrine.
      // Both shafts have a climb out for players wearing Gravity Boots.
      rect(39,60,14,20);
      pool(41,58,16,19);
      pool(47,51,19,20);pool(54,58,19,20);
      climb(50.2,16,23);climb(57.2,16,26);
      key(43,16);
      ruin(41,58,16,8,true);
      guard('mummy',65,71);
      oil(74,81,1);
      spring(84,89,2);
      break;
    case 245:
      rect(16,85,11,26);
      rect(18,23,14,26,M.Air);
      climb(22.3,14,26);
      rect(23,84,14,21,M.Air);
      ruin(18,45,14,7,true);ruin(45,84,14,7,true);
      dunes([[24,26],[27,28],[30,26],[67,26],[74,31],[79,31],[88,26]]);
      rect(23,27,19,21);rect(31,37,21,23,M.Air);
      rect(45,48,18,21);rect(57,60,19,21);rect(65,73,21,23,M.Air);
      rect(41,44,14,18,M.Sand);
      rect(41,44,18,21);
      guard('mummy',27,39,14);
      oil(49,56,1.8,14);
      desert.oil[0].drain=0;
      level.machines=[{id:'oilDrain',control:'lever',stations:[{x:38.5,y:14}],
        target:{x:52.5,y:14},width:7,travel:0}];
      guard('scorpion',59,67,14);
      key(70,14);
      // The exit is in the east chamber behind an ordinary key door.
      portal.x=80.5;portal.y=14.88;
      guard('mummy',31,65);
      break;
    case 246:
      // Stagger the galleries so each new gust rises past the preceding balcony.
      ruin(23,66,26,28,true);
      rect(23,26,26,55);rect(23,26,26,31,M.Air);
      rect(65,97,26,53);
      wind(31,26,8,.7);rect(35,55,31,32);
      wind(51,32,9,.65);rect(30,47,38,39);
      wind(34,39,9,.8);rect(38,65,45,46);
      guard('scorpion',46,53,46);
      wind(60,46,9,.7);
      dunes([[14,26],[18,29],[22,26],[39,26],[44,28],[48,28],[53,26],[56,26],[61,30],[65,30]]);
      profile(solid,67,53,[1,1,2,2,2,1],M.Bedrock);
      key(76,53);
      portal.x=85;portal.y=53.88;
      break;
  }
  // Starter gear follows the local crest, even on a sloped approach.
  for(const pickup of level.pickups) if(pickup.x<=13){
    pickup.y=level.spawn.y;
    while(pickup.y<HEIGHT-1 && solid[Math.floor(pickup.x)+Math.floor(pickup.y)*WIDTH])pickup.y++;
  }
  return {name:map.name,objective:map.objective,portal,level,environment:'desert',outdoors:true};
}
