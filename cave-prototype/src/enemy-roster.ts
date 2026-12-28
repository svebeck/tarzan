import type { Vector } from '@dimforge/rapier2d-compat';
import {patrol,type Patrol,type PatrolArea} from './enemy-catalog.ts';
import {SHELF,type Cave} from './cave.ts';
import {sandboxRoosts,type Roost} from './ceiling.ts';
import { PatrolMonster } from './patrol-monster.ts';
import { WizardDuel, type WizardArena } from './wizard-duel.ts';
import { YetiFight, type Summit } from './yeti.ts';

export type EnemyPlan={
  patrols?:readonly Patrol[];
  roosts?:readonly Roost[];
  // Older authored rooms also specify single enemies.
  spider?:PatrolArea;
  centipede?:PatrolArea;
  troll?:PatrolArea;
  webSpider?:PatrolArea & {arenaLeft:number;dropSpots:readonly Vector[]};
  wizard?:boolean|WizardArena;
  locksmith?:PatrolArea;
  yeti?:Summit;
};

export function generatedEnemies(cave:Cave):EnemyPlan{
  const {width:w,solid}=cave;
  const fly=patrol('lavaFly',26,SHELF+1.45,2.7);
  const eel=patrol('eel',6.5,SHELF+1.3,1.9);
  const roosts=sandboxRoosts(cave);
  // Find a dry ledge in a side gallery, beyond the starting slope.
  for(let x=72;x<w-3;x++){
    for(let y=cave.height-4;y>2;y--){
      const i=x+y*w;
      if(solid[i] || solid[i+1] || solid[i-1] || !solid[i-w] || !solid[i-w+1] || !solid[i-w-1])continue;
      return {patrols:[fly,eel,patrol('maggot',x+.5,y)],roosts};
    }
  }
  return {patrols:[fly,eel,patrol('maggot',18.5,SHELF)],roosts};
}

// Keep arena controllers paired with their actual actors. No scene, biome
// or game mode is required to construct the same roster in another room.
export function spawnEnemies(plan:EnemyPlan,icyAt:(x:number,y:number)=>boolean=()=>false){
  const monsters:PatrolMonster[]=[];
  function spawn(kind:Patrol['kind']|'webSpider'|'centipede'|'yeti'|'wizard',area:PatrolArea){
    const m=new PatrolMonster(kind,{...area,icy:area.icy ?? icyAt(area.x,area.y)});
    monsters.push(m);
    return m;
  }
  const spider=plan.webSpider && spawn('webSpider',plan.webSpider);
  if(plan.centipede)spawn('centipede',plan.centipede);
  for(const area of plan.patrols ?? [])spawn(area.kind,area);
  if(plan.troll)spawn('troll',plan.troll);
  if(plan.spider)spawn('spider',plan.spider);
  // The key and saved victory still belong to the original 'wizard' slot.
  if(plan.locksmith)spawn('wizard',{...plan.locksmith,guardian:'locksmith'});
  const duel=plan.wizard ? new WizardDuel(plan.wizard===true ? undefined : plan.wizard) : null;
  // Keep the summit encounter ID for existing Frost seals and rewards.
  const peak=plan.yeti;
  if(peak?.bellwing)spawn('yeti',{x:peak.x,y:peak.y,left:peak.x-9,right:peak.x+8,guardian:'bellwing'});
  const yeti=peak && !peak.bellwing ? new YetiFight(peak) : null;
  if(duel)monsters.push(duel.boss);
  if(yeti)monsters.push(yeti.boss);
  for(const home of plan.roosts ?? [])monsters.push(PatrolMonster.fromRoof(home,icyAt(home.x,home.roof-1)));
  return {monsters,spider,duel,yeti};
}
