import { type Patrol, type PatrolKind, patrolBetween } from './enemy-catalog.ts';
import { Grove } from './canopy.ts';
import { HEIGHT, WIDTH, Material as M, ridge } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { AuthoredLevel } from './game.ts';
import type { Pickup, Upgrade } from './upgrades.ts';

export const lanternForest={id:26,slug:'lantern',name:'Lantern Forest',
  objective:'Climb with Up. Follow the bridges to the zip line across the ravine.'} as const;
export const woods=[
  {id:30,slug:'oak',name:'The Hollow Oak',objective:'Ride across the first ravine. Climb down by the oak and dig for the key.'},
  {id:31,slug:'den',name:'Wolfroot Den',objective:'Dig down and turn left for the brass key. Watch for wolves.'},
  {id:32,slug:'camp',name:'Bandit Lookout',objective:'Climb the ridge. Dig under the camp and find the key between the roots.'},
  {id:40,slug:'relay',name:'The Crown Relay',objective:'Ride the three cables. Cut the striped post on the second landing to lower the key.'},
  {id:41,slug:'windbreak',name:'The Windbreak',objective:'Cross the guarded bridge. Cut the striped oak at its base to drop a ramp.'},
  {id:42,slug:'vault',name:'The Root Vault',objective:'Ride down into the gorge. Free the key. Cut the wooden sluice to float the log up to the ladder.'},
  {id:43,slug:'skyhook',name:'Skyhook Run',objective:'Hold Right and Up. Jump just after each lantern lights to catch the next cable.'}
] as const;
export type Woodland=typeof woods[number] | typeof lanternForest;
export type Ladder={x:number;bottom:number;top:number;landing?:boolean};
export type Zipline={bend?:number;loadX?:number;left:number;right:number;start:number;end:number;signalX?:number;transfer?:boolean};
export const ziplineHang=1.26;
// Pulleys straddle tile boundaries. Either half of the post can rest on
// a ledge, including a one-tile deck above a much deeper shaft.
export function postFoot(solid:Uint8Array,width:number,x:number,pulleyY:number) {
  for(let y=Math.floor(pulleyY);y>=0;y--){
    const i=x+y*width;
    if(solid[i-1] || solid[i])return y+1;
  }
  return 0;
}
export function cableDeflection(line:Zipline,x:number) {
  if(!line.bend || line.loadX===undefined || x<=line.left || x>=line.right) return 0;
  const u=(x-line.left)/(line.right-line.left);
  const v=(line.loadX-line.left)/(line.right-line.left);
  // A point load on a taut cable. Both anchors remain fixed.
  return line.bend*Math.sin(v*Math.PI)*4*Math.min(u,v)*(1-Math.max(u,v));
}
export function cableY(line:Zipline,x:number) {
  const t=Math.max(0,Math.min(1,(x-line.left)/(line.right-line.left)));
  return line.start+(line.end-line.start)*t-2.2*t*(1-t)-cableDeflection(line,x);
}
export type ForestPlan={
  id:number;
  slug:Woodland['slug']|'canopy';
  surface:Uint8Array;
  trees:{x:number;y:number;width:number;top:number}[];
  decks:{left:number;right:number;y:number;bridge:boolean}[];
  arrows:{x:number;y:number}[];
  lights:[number,number][];
  afterKey:string;
};

export function woodlandLevel(map:Woodland,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  const surface=new Uint8Array(WIDTH);
  const forest:ForestPlan={id:map.id,slug:map.slug,surface,trees:[],decks:[],arrows:[],lights:[],afterKey:''};
  const ziplines:Zipline[]=[];
  let grove:Grove|undefined;
  const water=new Float32Array(solid.length);
  let spawn={x:11.5,y:26.81};
  const ladders:Ladder[]=[],pickups:Pickup[]=[];
  const patrols:Array<Patrol>=[];
  let key:AuthoredLevel['key'],portal:NonNullable<StoryChapter['portal']>;
  function fill(a:number,b:number,low:number,high:number,material:number) {
    for(let y=low;y<high;y++) solid.fill(material,a+y*WIDTH,b+y*WIDTH);
  }
  function bank(a:number,b:number,y:number) {
    surface.fill(y,a,b);
    fill(a,b,0,15,M.Bedrock);
    fill(a,b,15,y-4,M.Stone);
    fill(a,b,y-4,y-1,M.Dirt);
    fill(a,b,y-1,y,M.Grass);
  }
  function oak(x:number,width:number,y:number,top:number) {
    forest.trees.push({x,y,width,top});
    fill(x,x+width,y,top,M.Wood);
    fill(x-1,x+width+1,y,y+1,M.Wood);
  }
  function shaft(x:number,y:number,ceiling:number) {
    forest.arrows.push({x:x+.5,y});
    fill(x-2,x+3,ceiling,y,M.Dirt);
    fill(x-1,x+2,y-1,y,M.Sand);
  }
  function ladder(edge:number,bottom:number,top:number) {
    ladders.push({x:edge-.69,bottom,top});
  }
  function deck(left:number,right:number,y:number,bridge=false) {
    fill(left,right,y-1,y,M.Wood);
    forest.decks.push({left,right,y,bridge});
  }
  function zip(left:number,start:number,right:number,end:number,route?:'signal'|'transfer') {
    const transfer=route==='transfer';
    ziplines.push({left,right,start:start+3.45,end:end+3.45,transfer,
      signalX:route ? right-(transfer ? 4 : 1.5) : undefined});
  }
  function gear(kind:Upgrade,x:number,y:number) {
    if(!startingGear.includes(kind)) pickups.push({kind,x,y:y+.82});
  }
  function patrol(kind:PatrolKind,left:number,right:number,y:number) {
    patrols.push(patrolBetween(kind,left,right,y));
  }
  // The pickaxe is the fallback for both bark and soil on every route.
  if(map.slug==='lantern' || map.slug==='oak' || map.slug==='den' || map.slug==='camp') gear('pickaxe',14.5,26);
  if(map.slug==='lantern') {
    bank(0,27,26);bank(27,34,23);bank(34,43,26);bank(82,WIDTH,26);
    ridge([[43,26],[49,23],[52,23],[59,29],[64,29],[69,26]],(x,y)=>bank(x,x+1,y));
    for(let y=23;y<26;y++) water.fill(1,27+y*WIDTH,34+y*WIDTH);
    ladder(17,26,32);deck(17,23,32);
    ladder(22,32,38);deck(22,26,38);
    deck(26,35,38,true);deck(35,41,38);
    patrol('thornBeetle',27,34,38);
    ladder(39,38,44);deck(39,46,44);
    deck(46,55,44,true);deck(55,61,44);
    ladder(59,44,50);deck(59,65,50);
    ladder(64,50,54);deck(64,69,54);
    zip(67,54,84,46,'signal');
    deck(82,88,46);deck(88,94,46,true);deck(94,99,46);
    gear('spin',36.5,38);
    patrol('spider',41,45,44);
    patrols.push({kind:'troll',caveTroll:true,x:37.5,y:26,left:35.6,right:40.4});
    forest.lights=[[16,26],[18,32],[24,38],[36,38],[45,44],[56,44],[61,50],[65,54],[86,46],[94,46]];
    portal={x:96.5,y:46.88};
  } else if(map.slug==='oak') {
    bank(0,22,26);bank(35,50,32);bank(50,81,38);bank(91,WIDTH,29);
    ladder(16,26,38);deck(16,22,38);
    ladder(20,38,52);deck(20,26,52);
    zip(24,52,43,46,'signal');deck(41,49,46);ladder(41,32,46);
    oak(35,3,32,41);
    gear('shovel',41,32);
    // Keep the key chamber below the hill, with a solid roof.
    fill(41,61,25,30,M.Air);
    fill(58,75,29,35,M.Air);
    fill(49,56,30,31,M.Air);
    fill(51,54,31,32,M.Air);
    fill(64,68,34,35,M.Stone);
    ladder(61,25,29);
    shaft(45,32,30);
    patrol('spider',49,56,25);
    patrol('wolf',63,68,29);
    forest.lights=[[12,26],[17,38],[42,25],[57,25],[69,29]];
    key={x:71.5,y:29.88};
    fill(72,75,29,38,M.Air);surface.fill(29,72,75);
    grove=new Grove('oak');fill(72,75,35,37,M.Bedrock);
    ladder(75,29,55);deck(75,81,55);
    zip(79,55,93,43,'signal');deck(91,99,43);
    forest.lights.push([21,52],[47,46],[76,55],[95,43]);
    forest.afterKey='Climb out on the right. Ride the steep cable to the locked door.';
    portal={x:96.5,y:43.88};
  } else if(map.slug==='den') {
    bank(0,19,26);bank(19,49,31);bank(49,62,33);bank(62,WIDTH,39);
    ladder(19,26,31);
    patrol('spider',21,27,31);
    oak(36,5,31,43);
    fill(20,49,24,29,M.Air);
    shaft(31,31,29);
    fill(46,49,29,31,M.Air);
    surface.fill(24,46,49);
    ladder(49,24,33);
    fill(38,40,24,29,M.Wood);
    fill(36,41,28,30,M.Wood);
    fill(37,39,27,28,M.Wood);
    fill(20,23,28,29,M.Stone);
    patrol('wolf',24,28,24);
    patrol('wolf',41,45,24);
    key={x:21.5,y:24.9};
    // Keep auto-equip out of the wolf's patrol so a pickup can't interrupt a swing.
    gear('grapple',22.9,24);
    // A hook can latch onto the overhanging limb above the second climb.
    oak(64,3,39,48);
    fill(59,66,43,44,M.Wood);
    ladder(62,33,39);
    patrol('bandit',53,58,33);
    forest.lights=[[16,26],[20,31],[29,24],[44,24],[50,33],[62,39]];
    // Pass over the spider and climb down beside the dig marker.
    ladder(13,26,37);deck(13,18,37);
    ladder(17,37,48);deck(17,22,48);
    zip(20,48,31,40);deck(29,35,40);ladder(29,31,40);
    ladder(56,33,54);deck(56,61,54);
    zip(59,54,78,46);deck(76,82,46);
    deck(82,90,46,true);deck(90,99,46);
    patrol('thornBeetle',84,88,46);
    forest.lights.push([14,37],[18,48],[33,40],[57,54],[80,46],[92,46]);
    forest.afterKey='Cut through the roots. Climb past the bandit and ride above the treetops.';
    portal={x:95.5,y:46.88};
  } else if(map.slug==='camp') {
    bank(0,22,26);bank(22,66,33);bank(66,77,40);bank(77,WIDTH,45);
    patrol('wolf',16,20,26);
    ladder(22,26,33);
    oak(25,3,33,43);
    patrol('bandit',30,34,33);
    fill(34,66,26,31,M.Air);
    shaft(36,33,31);
    // A one-tile foxhole lets a rolling miner slip beneath
    // the first sentry from the ladder, landing beside the drill.
    fill(22,35,30,31,M.Air);
    fill(33,36,26,30,M.Air);
    fill(40,44,30,31,M.Wood);
    fill(44,47,26,31,M.Wood);
    fill(55,58,26,31,M.Wood);
    fill(56,60,30,31,M.Wood);
    fill(50,53,31,32,M.Air);
    fill(63,66,31,33,M.Air);
    surface.fill(26,63,66);
    ladder(66,26,40);
    ladder(77,40,45);
    gear('drill',42,26);
    patrol('spider',48,53,26);
    patrol('bandit',59,62,26);
    patrol('wolf',68,74,40);
    patrol('bandit',79,83,45);
    key={x:54,y:26.9};
    forest.afterKey='Climb the lookout above the wolf. Ride the cable over the sentry.';
    forest.lights=[[12,26],[23,33],[35,26],[49,26],[60,26],[67,40],[78,45],[84,45]];
    // A longer ride reaches the far side of the bandit's barricade.
    ladder(15,26,39);deck(15,22,39);
    ladder(20,39,54);deck(20,26,54);
    zip(24,54,40,45);deck(38,44,45);ladder(38,33,45);
    ladder(72,40,54);deck(72,79,54);
    zip(77,54,93,48);deck(91,99,48);
    forest.lights.push([17,39],[21,54],[41,45],[73,54],[95,48]);
    portal={x:96.5,y:48.88};
  } else if(map.slug==='relay') {
    ridge([[0,20],[9,20],[18,26],[22,26],[30,21],[38,20],[49,28],[53,28],[66,20],
      [75,23],[83,22],[91,27],[WIDTH,24]],(x,y)=>bank(x,x+1,y));
    spawn={x:8.5,y:51.81};
    deck(6,16,51);gear('pickaxe',11,51);
    ladder(6,20,51); // A way back up for survivors of a missed crossing.
    zip(14,51,32,43);deck(30,37,43);
    deck(37,44,43,true);deck(44,50,43);patrol('bandit',39,43,43);
    ladder(48,43,48);deck(48,54,48);
    zip(52,48,68,44);deck(66,74,44);
    ladder(72,44,50);deck(72,78,50);
    ladder(76,50,55);deck(76,82,55);
    grove=new Grove('cage');
    fill(69,70,44,47,M.Wood);
    key={x:71,y:52};
    zip(80,55,94,48);deck(92,99,48);
    forest.lights=[[7,51],[34,43],[46,43],[49,52],[70,44],[73,50],[96,48]];
    forest.afterKey='Take the last zip line to the portal.';
    portal={x:97,y:48.88};
  } else if(map.slug==='windbreak') {
    bank(0,17,26);bank(39,44,25);bank(86,WIDTH,20);
    ridge([[44,25],[51,29],[55,28],[64,21],[69,21]],(x,y)=>bank(x,x+1,y));
    spawn={x:8.5,y:49.81};
    deck(6,17,49);gear('pickaxe',11,49);
    zip(15,49,43,45,'signal');deck(41,47,45);
    deck(47,56,45,true);deck(56,63,45);
    patrol('bandit',49,54,45);
    oak(57,3,45,54);
    grove=new Grove('branch');fill(60,63,44,45,M.Air);
    ladder(41,25,45); // Return to the stump if the runner misses the falling trunk.
    ladder(66,48,55);deck(66,71,55);
    key={x:66.7,y:55.9};
    zip(67,55,88,36,'signal');deck(86,93,36);
    ladder(92,36,43);deck(92,99,43);
    forest.lights=[[7,49],[45,45],[55,45],[68,55],[90,36],[94,43]];
    forest.afterKey='Ride the steep drop, then climb the last ladder to the portal.';
    portal={x:96.5,y:43.88};
  } else if(map.slug==='vault') {
    bank(0,18,31);bank(34,49,33);bank(49,72,41);bank(91,WIDTH,28);
    spawn={x:9.5,y:54.81};
    deck(6,18,54);gear('pickaxe',12,54);
    zip(16,54,36,33,'signal');
    fill(38,67,24,30,M.Air);shaft(41,33,30);
    fill(47,50,24,30,M.Wood);fill(46,52,29,30,M.Wood);
    patrol('wolf',52,57,24);
    key={x:65.5,y:24.9};
    fill(64,67,30,41,M.Air);surface.fill(24,64,67);
    grove=new Grove('sluice');
    fill(63,64,24,30,M.Wood);
    fill(67,72,24,41,M.Air);fill(67,68,24,41,M.Wood);fill(63,72,21,24,M.Bedrock);
    for(let row=24;row<41;row++) water.fill(1,row*WIDTH+68,row*WIDTH+72);
    fill(72,73,24,41,M.Bedrock);
    ladder(67,24,49);deck(67,72,49);
    zip(70,49,93,43,'signal');deck(91,99,43);
    forest.lights=[[8,54],[38,33],[43,24],[58,24],[68,49],[95,43]];
    forest.afterKey='Break the wooden sluice on the right. Ride the log to the ladder.';
    portal={x:96.5,y:43.88};
  } else {
    // No landing decks between the lines. Each catch sits above the
    // preceding runout, so the rider needs to leap off with momentum.
    bank(0,15,24);bank(89,WIDTH,19);
    spawn={x:8.5,y:55.81};
    deck(6,15,55);deck(89,99,32);
    zip(13,55,35,49,'transfer');
    zip(37.5,50.5,60,37,'transfer');
    zip(62.5,38.5,91,32,'signal');
    forest.lights=[[7,55],[94,32]];
    portal={x:97,y:32.88};
  }
  return {name:map.name,objective:map.objective,portal,forest,outdoors:true,environment:'forest',
    level:{layout:{solid,water,swamp:water.slice(),lava:new Float32Array(solid.length)},
      spawn,leftBoundary:5,grove,startingGear,pickups,crates:[],patrols,ladders,key,ziplines}};
}
