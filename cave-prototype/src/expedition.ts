import { type Patrol, type PatrolKind, patrol } from './enemy-catalog.ts';
import {duneChapters,desertMaps,desertMap,type DesertMap} from './desert-maps.ts';
import {HEIGHT,WIDTH,Material as M} from './generator.ts';
import {environmentLevel} from './environments.ts';
import type {StoryChapter} from './story.ts';
import type {AuthoredLevel} from './game.ts';
import {pines,furnace,floodLevel} from './flood.ts';
import {alpineLevel,alpineNames} from './alpine-levels.ts';
import {caveLevel,lateCaves} from './cave-trials.ts';
import {islandLevel,islandNames} from './island-levels.ts';
import {riverLevel} from './river-levels.ts';
import {monsoon} from './jungle-levels.ts';
import type {Upgrade} from './upgrades.ts';
import {millrace,millraceLevel,switchback,switchbackLevel} from './watercourses.ts';
import {canopyLevel,canopyNames} from './canopy.ts';
import type {Ladder} from './woodlands.ts';

type World='cave'|'snow'|'swamp'|'forest'|'desert'|'island'|'castle';
type Route={id:number;world:World;name:string;rooms:string;index:number;desert?:DesertMap};
export const routes=new Map<number,Route>();
export const caves=lateCaves.map(([id,name],index)=>{
  routes.set(id,{id,name,index,rooms:'',world:'cave'});
  return id;
});
export const snows=alpineNames.map((name,index)=>{
  const id=120+index;
  routes.set(id,{id,name,index,rooms:'',world:'snow'});
  return id;
});
export const swamps=[
  'Reed Crossing','Lily Narrows','Thorn Ferry','Mossback Lagoon','The Green Teeth','Fishbone Run',
  'The Hanging Garden','Monkey Court','The Sunken Causeway','Coiled Roots','Flooded Idols',
  'Mangrove Maze','Orchid Falls','The Crooked Banks','Temple of Scales','The River Coil'
].map((name,index)=>{
  const id=140+index;
  routes.set(id,{id,name,index,rooms:'',world:'swamp'});
  return id;
});
// Insert after Orchid Falls without renumbering saved chapters.
const crossing=swamps.indexOf(152)+1;
swamps.splice(crossing,0,monsoon.id);
routes.set(monsoon.id,{id:monsoon.id,name:monsoon.name,world:'swamp',rooms:'',index:crossing});
export const forests=canopyNames.map((name,index)=>{
  const id=160+index;
  routes.set(id,{id,name,index,rooms:'',world:'forest'});
  return id;
});
// Insert the two watercourses between existing stops, preserving save IDs.
for(const [map,world,order,after] of [[switchback,'swamp',swamps,148],[millrace,'forest',forests,165]] as const) {
  const index=order.indexOf(after)+1;
  order.splice(index,0,map.id);
  routes.set(map.id,{...map,world,rooms:'',index});
}
export const deserts:number[]=duneChapters.map(map=>map.id);
duneChapters.forEach((map,index)=>{
  routes.set(map.id,{id:map.id,name:map.name,world:'desert',rooms:'',index,desert:map});
});
// Insert handcrafted stops without shifting any saved map IDs or the pharaoh finale.
for(const map of desertMaps) {
  const index=deserts.indexOf(map.after)+1;
  deserts.splice(index,0,map.id);
  routes.set(map.id,{id:map.id,name:map.name,world:'desert',rooms:'',index,desert:map});
}
export const islands=islandNames.map((name,index)=>{
  const id=200+index;
  routes.set(id,{id,name,index,rooms:'',world:'island'});
  return id;
});
// In save order. The three encounter floors stay level under their props.
// The last value sets the rise of each vaulted ceiling above its spring line.
const halls=[
  ['whk','The Servants’ Stairs',[24,27,31],3],
  ['klw','The Broken Gallery',[30,26,24],1],
  ['hsk','Guardroom Below',[25,21,26],2],
  ['slk','The Coal Lift',[27,23,28],4],
  ['khs','The Cloisters',[31,28,25],2],
  ['lkw','Foundry Gate',[25,30,28],3],
  ['swk','The Cracked Chapel',[23,28,31],5],
  ['hkl','The Bell Tower',[29,32,27],4],
  ['ksw','The Armour Vault',[24,29,25],1],
  ['wlk','The Red Arcade',[31,27,24],4],
  ['shk','The Watchtower',[25,29,31],3],
  ['lhk','The Iron Choir',[29,24,26],2],
  ['kls','The Inner Ward',[30,28,26],3],
  ['hkw','The Black Library',[28,24,29],5],
  ['lsk','The Execution Hall',[26,22,27],2],
  ['khw','The Wizard’s Stair',[23,26,29],4],
] as const;
export const castles=halls.map(([rooms,name],index)=>{
  const id=220+index;
  routes.set(id,{id,world:'castle',rooms:id===223||id===227?'':rooms,name,index});
  return id;
});
for(const [map,world,order,after] of [[pines,'forest',forests,166],[furnace,'castle',castles,225]] as const) {
  const index=order.indexOf(after)+1;
  order.splice(index,0,map.id);
  routes.set(map.id,{...map,world,rooms:'',index});
}
export const setbacks=new Map<number,{items:Upgrade[];message:string}>([
  [25,{items:['jet'],message:'The vines tore off my jet pack! I’ll have to swing across.'}],
  [27,{items:['drill','jet'],message:'Sand in the motors! I’ll have to dig with my shovel.'}],
  [28,{items:['jet','gravityBoots'],message:'The tide took my gear! I’ll have to swim or use the driftwood.'}]
]);
export function entryGear(id:number,gear:readonly Upgrade[]) {
  const loss=setbacks.get(id);
  return gear.filter(item=>!loss?.items.includes(item));
}

export function expedition(route:Route,gear:readonly Upgrade[]):StoryChapter {
  const {world,name,rooms,index,id}=route;
  if(id===pines.id || id===furnace.id)return floodLevel(id,gear);
  if(id===millrace.id) return millraceLevel(gear);
  if(id===switchback.id) return switchbackLevel(gear);
  if(world==='cave') return caveLevel(id,name,gear);
  if(world==='forest') return canopyLevel(id,name,gear);
  if(route.desert) return desertMap(route.desert,gear);
  if(id===monsoon.id) return {...environmentLevel(monsoon,gear),rain:true};
  if(world==='island') return islandLevel(id,name,gear);
  if(world==='snow') return alpineLevel(id,gear);
  if(world==='swamp') return riverLevel(id,name,gear);
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length),lava=water.slice();
  function fill(a:number,b:number,low:number,high:number,m:number=M.Bedrock) {
    for(let y=low;y<high;y++) {
      solid.fill(m,a+y*WIDTH,b+y*WIDTH);
      if(m!==M.Air) water.fill(0,a+y*WIDTH,b+y*WIDTH);
    }
  }
  function pool(a:number,b:number,low:number,high:number) {
    fill(a,b,low,high,M.Air);
    for(let y=low;y<high;y++) lava.fill(1,a+y*WIDTH,b+y*WIDTH);
  }
  const patrols:Patrol[]=[],ladders:Ladder[]=[];
  const base=27;
  const level:AuthoredLevel={layout:{solid,water,lava},spawn:{x:8.5,y:base+.81},leftBoundary:5,
    startingGear:gear,crates:[],pickups:[],patrols,ladders};
  const portal={x:92.5,y:base+.88};
  const chapter:StoryChapter={level,name,portal,outdoors:true,objective:'',
    environment:world};
  function item(kind:Upgrade,x:number,y=base) {
    if(!gear.includes(kind)) level.pickups.push({kind,x,y:y+.85});
  }
  function guard(kind:PatrolKind,x:number,y=base,r=2) {
    patrols.push(patrol(kind,x,y,r));
  }
  function ladder(x:number,bottom:number,top:number) {
    ladders.push({x:x-.68,bottom,top});
  }
  const [,,floors,rise]=halls[index];
  fill(0,WIDTH,0,HEIGHT);
  let edge=4,height=base;
  function approach(end:number,target:number) {
    // Spread the stairs between rooms, preserving a landing at each end.
    for(let x=edge;x<end;x++) {
      const y=height+Math.round((target-height)*(x-edge+1)/(end-edge+1));
      fill(x,x+1,y,y+7,M.Air);
    }
    edge=end;height=target;
  }
  item('pickaxe',11);
  chapter.objective='Find the brass key and unlock the stair gate. Strike cracked bricks with the pickaxe.';
  let key={x:84.5,y:base+.86};
  let wall:NonNullable<AuthoredLevel['upper']>['crackedWall'];
  const lights:[number,number][]=[[10,base+4]];
  approach(13,base);
  if(id===223){
    approach(34,base);
    fill(34,39,27,47,M.Air);
    fill(39,60,39,47,M.Air);
    level.machines=[{id:'coal',control:'lever',stations:[{x:33.7,y:27},{x:39.3,y:39}],
      target:{x:36.5,y:27},width:5,travel:12}];
    lights.push([30,31],[42,44],[57,44]);
    guard('swordsman',48,39,3);
    key={x:55,y:39.85};
    edge=60;height=39;
    chapter.objective='Ride the coal cage to the guarded balcony.';
  }else if(id===227){
    approach(33,base);
    fill(33,46,16,39,M.Air);
    fill(46,66,27,37,M.Air);
    ladder(34.5,16,27);
    item('grapple',24);
    level.machines=[{id:'bell',control:'button',stations:[{x:42.5,y:27}],
      target:{x:39.5,y:17},width:13,travel:10}];
    key={x:60,y:27.85};
    guard('axeman',55,27);
    lights.push([29,31],[50,32]);
    edge=66;
    chapter.objective='Hook the brass button across the bell shaft.';
  }else floors.forEach((y,i)=>{
    const code=rooms[i],x=14+i*24+(index+2*i)%3;
    const left=x+(code==='l'?0:3),right=x+(code==='l'?21:18);
    approach(left,y);
    const clearance=code==='k'?10:code==='h'?9:7;
    for(let col=left;col<right;col++) {
      const arch=Math.min(rise,col-left,right-1-col);
      fill(col,col+1,y,y+clearance+arch,M.Air);
    }
    edge=right;
    lights.push([left+1,y+4]);
    if(code==='k') {
      fill(x+6,x+16,y+5,y+6);ladder(x+6,y,y+6);
      key={x:x+14,y:y+6.85};guard('swordsman',x+10,y+6);
    } else if(code==='l') {
      // A running jump travels almost nine tiles. Leave a raised landing
      // between the two furnaces, with room to take a second jump.
      const ledge=rise<=2?1:2;
      pool(x+2,x+7,y-3,y);fill(x+7,x+11,y,y+ledge);
      pool(x+11,x+16,y-3,y);
      guard('archer',x+19,y,0);
    } else if(code==='s'||code==='w') {
      wall={x:x+8,y,w:3,h:4};
      fill(x+8,x+11,y,y+4,M.Stone);
      fill(x+8,x+11,y+4,HEIGHT);
      guard('axeman',x+15,y);
    } else {
      fill(x+5,x+15,y,y+4);ladder(x+5,y,y+4);ladder(x+15.99,y,y+4);
      // The cloisters, watchtower and library have carved sentries on the dais.
      if(id===224 || id===230 || id===233) guard('gargoyle',x+7,y+4,0);
      else guard('vampire',x+10,y+4);
    }
  });
  approach(86,base);
  fill(86,89,base,base+4,M.Air);
  fill(89,97,base,base+9,M.Air);
  level.upper={crackedWall:wall,map:{id,gate:87.5,key:key.x,keyY:key.y},bars:[],arrows:[],
    lights,hints:[[0,chapter.objective]]};
  return chapter;
}
