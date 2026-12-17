import { HEIGHT, WIDTH, Material as M } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { AuthoredLevel } from './game.ts';
import type { Pickup, Upgrade } from './upgrades.ts';

export const woods=[
  {id:30,slug:'oak',name:'The Hollow Oak',objective:'Climb with Up and Down. Cut through the oak with a pickaxe. Dig down at the arrow.'},
  {id:31,slug:'den',name:'Wolfroot Den',objective:'Dig down and turn left for the brass key. Watch for wolves.'},
  {id:32,slug:'camp',name:'Bandit Lookout',objective:'Climb the ridge. Dig under the camp and find the key between the roots.'}
] as const;
export type Woodland=typeof woods[number];
export type Ladder={x:number;bottom:number;top:number};
export type ForestPlan={
  id:number;
  slug:Woodland['slug'];
  surface:Uint8Array;
  trees:{x:number;y:number;width:number;top:number}[];
  arrows:{x:number;y:number}[];
  lights:[number,number][];
  afterKey:string;
};

export function woodlandLevel(map:Woodland,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  const surface=new Uint8Array(WIDTH);
  const forest:ForestPlan={id:map.id,slug:map.slug,surface,trees:[],arrows:[],lights:[],afterKey:''};
  const ladders:Ladder[]=[],pickups:Pickup[]=[];
  const patrols:Array<NonNullable<AuthoredLevel['patrols']>[number]>=[];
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
  function gear(kind:Upgrade,x:number,y:number) {
    if(!startingGear.includes(kind)) pickups.push({kind,x,y:y+.82});
  }
  function patrol(kind:'spider'|'wolf'|'bandit',left:number,right:number,y:number) {
    patrols.push({kind,left,right,x:(left+right)/2,y});
  }
  // The pickaxe is the fallback for both bark and soil on every route.
  gear('pickaxe',14.5,26);
  if(map.slug==='oak') {
    bank(0,21,26);bank(21,50,32);bank(50,WIDTH,38);
    ladder(21,26,32);
    patrol('spider',24,30,32);
    oak(33,4,32,42);
    gear('shovel',40,32);
    // Keep the portal chamber below the hill, with a solid roof.
    fill(41,61,25,30,M.Air);
    fill(58,75,29,35,M.Air);
    fill(49,56,30,31,M.Air);
    fill(51,54,31,32,M.Air);
    fill(64,68,34,35,M.Stone);
    ladder(61,25,29);
    shaft(45,32,30);
    patrol('spider',49,56,25);
    patrol('wolf',63,68,29);
    forest.lights=[[17,26],[22,32],[39,32],[42,25],[57,25],[69,29]];
    portal={x:71.5,y:29.88};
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
    forest.afterKey='Cut through the roots. Use the hook or ladder to climb, then cut through the last tree.';
    portal={x:69.5,y:39.88};
  } else {
    bank(0,22,26);bank(22,66,33);bank(66,77,40);bank(77,WIDTH,45);
    patrol('wolf',16,20,26);
    ladder(22,26,33);
    oak(25,3,33,43);
    patrol('bandit',30,34,33);
    fill(34,66,26,31,M.Air);
    shaft(36,33,31);
    // A one-tile foxhole lets a rolling or crouched miner slip beneath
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
    forest.afterKey='Climb both ladders to the lookout. Get past the last sentry to the portal.';
    forest.lights=[[12,26],[23,33],[35,26],[49,26],[60,26],[67,40],[78,45],[84,45]];
    portal={x:87,y:45.88};
  }
  return {name:map.name,objective:map.objective,portal,forest,outdoors:true,environment:'forest',
    level:{layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
      spawn:{x:11.5,y:26.81},leftBoundary:5,startingGear,pickups,crates:[],patrols,ladders,key}};
}
