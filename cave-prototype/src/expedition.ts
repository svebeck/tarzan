import {castleNames,castleLevel} from './castle-levels.ts';
import {duneChapters,desertMaps,desertMap,type DesertMap} from './desert-maps.ts';
import {environmentLevel} from './environments.ts';
import type {StoryChapter} from './story.ts';
import {pines,furnace,floodLevel} from './flood.ts';
import {alpineLevel,alpineNames} from './alpine-levels.ts';
import {caveLevel,lateCaves} from './cave-trials.ts';
import {islandLevel,islandNames} from './island-levels.ts';
import {riverLevel} from './river-levels.ts';
import {monsoon} from './jungle-levels.ts';
import type {Upgrade} from './upgrades.ts';
import {millrace,millraceLevel,switchback,switchbackLevel} from './watercourses.ts';
import {canopyLevel,canopyNames} from './canopy.ts';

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
export const castles=castleNames.map((name,index)=>{
  const id=220+index;
  routes.set(id,{id,world:'castle',rooms:'',name,index});
  return id;
});
for(const [map,world,order,after] of [[pines,'forest',forests,166],[furnace,'castle',castles,225]] as const) {
  const index=order.indexOf(after)+1;
  order.splice(index,0,map.id);
  routes.set(map.id,{...map,world,rooms:'',index});
}
export const setbacks=new Map<number,{items:Upgrade[];message?:string}>([
  [25,{items:['jet']}],
  [27,{items:['drill','jet'],message:'Sand in the motors! I’ll have to dig with my shovel.'}],
  [28,{items:['jet','gravityBoots'],message:'The tide took my gear! I’ll have to swim or use the driftwood.'}]
]);
export function entryGear(id:number,gear:readonly Upgrade[]) {
  const loss=setbacks.get(id);
  return gear.filter(item=>!loss?.items.includes(item));
}

export function expedition(route:Route,gear:readonly Upgrade[]):StoryChapter {
  const {world,name,id}=route;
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
  return castleLevel(id,name,gear);
}
