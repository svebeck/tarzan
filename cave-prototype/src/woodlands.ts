import { type Patrol, type PatrolKind, patrolBetween } from './enemy-catalog.ts';
import { reinforceFloor } from './cave.ts';
import { Grove } from './canopy.ts';
import { HEIGHT, WIDTH, Material as M, ridge } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { AuthoredLevel } from './game.ts';
import type { Pickup, Upgrade } from './upgrades.ts';

export const lanternForest={id:26,slug:'lantern',name:'Lantern Forest',
  objective:'Climb with Up. Jump the broken treetop path, then ride across the ravine.'} as const;
export const woods=[
  {id:30,slug:'oak',name:'The Hollow Oak',objective:'Ride across the first ravine. Climb down by the oak and dig for the key.'},
  {id:31,slug:'den',name:'Wolfroot Den',objective:'Follow the wolves into the den. Grapple up to the key between the roots.'},
  {id:32,slug:'camp',name:'Bandit Lookout',objective:'Climb the watchtower and pull the lever beneath the red pennants.'},
  {id:40,slug:'relay',name:'The Crown Relay',objective:'Jump right at the second cable’s lantern. Cut the striped post to lower the key.'},
  {id:41,slug:'windbreak',name:'The Windbreak',objective:'Cross the guarded bridge. Cut the striped oak at its base to drop a ramp.'},
  {id:42,slug:'vault',name:'The Root Vault',objective:'Ride down into the gorge. Free the key. Cut the wooden sluice to float the log up to the ladder.'},
  {id:43,slug:'skyhook',name:'Skyhook Run',objective:'Hold Right and Up. Jump just after each lantern lights to catch the next cable.'}
] as const;
export type Woodland=typeof woods[number] | typeof lanternForest;
export type Ladder={x:number;bottom:number;top:number;landing?:boolean;spring?:boolean};
export type Zipline={bend?:number;loadX?:number;left:number;right:number;start:number;end:number;signalX?:number;transfer?:boolean;jumpOff?:boolean};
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
  shafts?:{left:number;right:number}[];
  trees:{x:number;y:number;width:number;top:number}[];
  decks:{left:number;right:number;y:number;bridge:boolean}[];
  arrows:{x:number;y:number;direction?:'up'|'down'|'upRight'}[];
  lights:[number,number][];
  afterKey:string;
};

export function woodlandLevel(map:Woodland,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  const surface=new Uint8Array(WIDTH);
  const forest:ForestPlan={id:map.id,slug:map.slug,surface,trees:[],decks:[],arrows:[],lights:[],afterKey:''};
  const ziplines:Zipline[]=[];
  let grove:Grove|undefined,machines:AuthoredLevel['machines'];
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
  // A ladder cut only removes the front face of the hill. Keep the rear
  // bank separate from the floor used by weather, vegetation and lighting.
  function openShaft(left:number,right:number,bottom:number){
    fill(left,right,bottom,surface[left],M.Air);
    surface.fill(bottom,left,right);
    (forest.shafts??=[]).push({left,right});
  }
  function ladder(edge:number,bottom:number,top:number) {
    ladders.push({x:edge-.69,bottom,top});
  }
  function deck(left:number,right:number,y:number,bridge=false) {
    fill(left,right,y-1,y,M.Wood);
    forest.decks.push({left,right,y,bridge});
  }
  function zip(left:number,start:number,right:number,end:number,route?:'signal'|'transfer'|'jump') {
    const transfer=route==='transfer';
    ziplines.push({left,right,start:start+3.45,end:end+3.45,transfer,
      jumpOff:route==='jump',signalX:route==='jump' ? right-2.4 : route ? right-(transfer ? 4 : 1.5) : undefined});
  }
  function gear(kind:Upgrade,x:number,y:number) {
    if(!startingGear.includes(kind)) pickups.push({kind,x,y:y+.82});
  }
  function patrol(kind:PatrolKind,left:number,right:number,y:number) {
    patrols.push(patrolBetween(kind,left,right,y));
  }
  // The pickaxe is the fallback for both bark and soil on every route.
  if(map.slug==='lantern' || map.slug==='den' || map.slug==='camp') gear('pickaxe',14.5,26);
  if(map.slug==='lantern') {
    bank(0,27,26);bank(27,34,23);bank(34,43,26);bank(82,WIDTH,26);
    ridge([[43,26],[49,23],[52,23],[59,29],[64,29],[69,26]],(x,y)=>bank(x,x+1,y));
    for(let y=23;y<26;y++) water.fill(1,27+y*WIDTH,34+y*WIDTH);
    ladder(17,26,32);deck(17,23,32);
    ladder(22,32,38);deck(22,26,38);
    deck(26,35,38,true);deck(35,41,38);
    patrol('thornBeetle',27,34,38);
    ladder(39,38,44);deck(39,46,44);
    // Practice on the broken upper walk. The intact lower span leads back to the ladder.
    deck(41,59,38,true);
    deck(49,54,45);deck(57,61,44);
    patrol('jay',49,56,45.55);
    ladder(59,44,50);deck(59,65,50);
    ladder(64,50,54);deck(64,69,54);
    zip(67,54,84,46,'signal');
    deck(82,88,46);deck(88,94,46,true);deck(94,99,46);
    gear('spin',36.5,38);
    patrol('spider',41,45,44);
    patrols.push({kind:'troll',caveTroll:true,x:37.5,y:26,left:35.6,right:40.4});
    forest.lights=[[16,26],[18,32],[24,38],[36,38],[45,44],[51,45],[57,44],[61,50],[65,54],[86,46],[94,46]];
    portal={x:96.5,y:46.88};
  } else if(map.slug==='oak') {
    bank(35,50,32);bank(50,81,38);bank(91,WIDTH,29);
    spawn={x:11.5,y:52.81};
    deck(6,26,52);gear('pickaxe',14.5,52);
    zip(24,52,43,46,'signal');deck(41,49,46);ladder(41,32,46);
    oak(35,3,32,41);
    gear('shovel',41,32);
    patrol('jay',18,25,52.65);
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
    forest.lights=[[12,52],[42,25],[57,25],[69,29]];
    key={x:71.5,y:29.88};
    openShaft(72,75,29);
    grove=new Grove('oak');fill(72,75,35,37,M.Bedrock);
    ladder(75,29,55);deck(75,81,55);
    zip(79,55,93,43,'signal');deck(91,99,43);
    forest.lights.push([21,52],[47,46],[76,55],[95,43]);
    forest.afterKey='Climb out on the right. Ride the steep cable to the locked door.';
    portal={x:96.5,y:43.88};
  } else if(map.slug==='den') {
    // Walk into a hollow beneath the oak. The lit fork is in sight from
    // the den floor. A missed hook drops the miner back among the wolves.
    bank(0,16,26);
    ridge([[16,26],[21,22],[25,22]],(x,y)=>bank(x,x+1,y));
    ridge([[25,33],[33,38],[42,40],[50,40],[58,36],[64,32]],(x,y)=>bank(x,x+1,y));
    oak(40,6,40,52);
    ridge([[25,22],[33,22],[37,20],[49,20],[54,23],[59,23],[64,21]],(x,y)=>{
      fill(x,x+1,y,31,M.Air);
      fill(x,x+1,y-2,y,M.Stone);
    });
    ridge([[25,27],[29,26],[36,28],[39,27],[43,31],[47,31],[51,27],[57,29],[64,26]],
      (x,y)=>fill(x,x+1,y,32,M.Stone));
    // Three roots frame the key. The centre root doubles as the hook anchor.
    fill(37,40,26,34,M.Wood);fill(39,42,30,36,M.Wood);
    fill(43,46,30,39,M.Wood);fill(46,50,27,34,M.Wood);
    gear('grapple',27,22);
    key={x:44.5,y:26.25};
    patrol('wolf',29,32,22);
    patrol('wolf',41,48,20);
    patrol('spider',54,59,23);
    // Emerge at a brook. Jump across the two stumps or swim out downstream.
    bank(64,69,21);bank(69,86,16);bank(86,WIDTH,22);
    patrol('thornBeetle',64.5,68,21);
    for(let y=16;y<20;y++)water.fill(1,69+y*WIDTH,86+y*WIDTH);
    fill(72,76,16,22,M.Wood);fill(79,83,16,21,M.Wood);
    ladder(72,16,22);ladder(79,16,21);ladder(86,16,22);
    forest.lights=[[23,22],[36,21],[59,23],[87,22]];
    forest.afterKey='Leave the den to the right. Cross the brook on the stumps.';
    portal={x:95.5,y:22.88};
  } else if(map.slug==='camp') {
    // Raid the stockade from above or roll under the sentry.
    bank(0,22,26);bank(22,35,33);bank(35,74,30);
    ridge([[74,30],[80,26],[86,26]],(x,y)=>bank(x,x+1,y));
    bank(86,WIDTH,26);
    ladder(22,26,33);
    fill(22,35,30,31,M.Air);
    patrol('bandit',25,33,33);
    gear('drill',39,30);
    fill(42,46,29,32,M.Obsidian);fill(43,45,32,34,M.Obsidian);
    // Switch back across the watchtower. A fall lands in the yard below.
    ladder(49,30,36);deck(49,57,36);deck(60,70,36);
    ladder(66,36,42);deck(54,65,42);
    ladder(56,42,48);deck(56,69,48);
    patrol('bandit',60,64,36);
    patrol('bandit',58,63,42);
    patrol('jay',56,62,48.55);
    patrol('wolf',56,64,30);
    zip(68,48,85,26);
    // The portcullis and vault are one continuous shell, including below
    // the gate. The lever is the only way in, even with a drill.
    fill(88,WIDTH,24,26,M.Bedrock);
    fill(88,WIDTH,30,33,M.Bedrock);
    fill(93,98,30,31,M.Air); // Leave five tiles of headroom under the portal arch.
    fill(99,WIDTH,26,30,M.Bedrock);
    fill(88,90,26,30,M.Bedrock);
    machines=[{id:'bars',control:'lever',stations:[{x:62.5,y:48}],
      target:{x:88,y:26},width:2,travel:4}];
    forest.lights=[[18,26],[34,33],[47,30],[50,36],[64,36],[55,42],[61,48],[86,26]];
    forest.afterKey='The gate is up. Ride the escape cable down to the portal.';
    portal={x:95.5,y:26.88};
  } else if(map.slug==='relay') {
    ridge([[0,20],[9,20],[18,26],[22,26],[30,21],[38,20],[49,28],[53,28],[66,20],
      [75,23],[83,22],[91,27],[WIDTH,24]],(x,y)=>bank(x,x+1,y));
    spawn={x:8.5,y:51.81};
    deck(6,16,51);gear('pickaxe',11,51);
    ladder(6,20,51); // A way back up for survivors of a missed crossing.
    zip(14,51,32,43);deck(30,37,43);
    deck(37,44,43,true);deck(44,50,43);patrol('bandit',39,43,43);
    ladder(48,43,48);deck(48,54,48);
    // The short cable ends below the winch. Retrace the catwalk after a miss.
    zip(52,48,62,43,'jump');deck(65,74,44);
    deck(50,69,37,true);ladders.push({x:50.68,bottom:37,top:43});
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
    deck(47,56,45,true);deck(56,61,45);
    patrol('bandit',49,54,45);
    fill(57,60,45,54,M.Wood);
    grove=new Grove('branch');
    ladder(41,25,45); // Return to the stump if the runner misses the falling trunk.
    ladder(66,48,55);deck(66,71,55);
    key={x:66.7,y:55.9};
    zip(67,55,88,36,'signal');deck(86,93,36);
    ladder(92,36,43);deck(92,99,43);
    patrol('jay',85,92,36.55);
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
    openShaft(64,67,24);
    grove=new Grove('sluice');
    fill(63,64,24,30,M.Wood);
    fill(67,72,24,41,M.Air);fill(67,68,24,41,M.Wood);fill(63,72,21,24,M.Bedrock);
    for(let row=24;row<41;row++) water.fill(1,row*WIDTH+68,row*WIDTH+72);
    fill(72,73,24,41,M.Bedrock);
    ladders.push(grove.sluiceLadder!);deck(67,72,49);
    zip(70,49,93,43,'signal');deck(91,99,43);
    forest.lights=[[8,54],[38,33],[43,24],[58,24],[68,49],[95,43]];
    forest.afterKey='Break the striped boards on the right. Ride the log up to the ladder.';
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
  const layout={solid,water,swamp:map.slug==='den' || map.slug==='vault' ? new Float32Array(water.length):water.slice(),lava:new Float32Array(solid.length)};
  if(map.slug==='windbreak')reinforceFloor(layout,56,61,44,45);
  if(map.slug==='den')reinforceFloor(layout,43,46,30,31);
  if(map.slug==='camp')for(const d of forest.decks)reinforceFloor(layout,d.left,d.right,d.y-1,d.y);
  return {name:map.name,objective:map.objective,portal,forest,outdoors:true,environment:'forest',
    level:{layout,
      spawn,leftBoundary:5,grove,machines,startingGear,pickups,crates:[],patrols,ladders,key,ziplines}};
}
