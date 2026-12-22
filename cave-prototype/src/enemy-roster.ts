import type { Vector } from '@dimforge/rapier2d-compat';
import type { Patrol, PatrolArea } from './enemy-catalog.ts';
import { PatrolMonster } from './patrol-monster.ts';
import type { Roost } from './ceiling.ts';
import { WizardDuel, type WizardArena } from './wizard-duel.ts';
import { YetiFight, type Summit } from './yeti.ts';

export type EnemyPlan={
  patrols?:readonly Patrol[];
  roosts?:readonly Roost[];
  // Older authored rooms also specify single enemies.
  spider?:PatrolArea;
  troll?:PatrolArea;
  webSpider?:PatrolArea & {arenaLeft:number;dropSpots:readonly Vector[]};
  wizard?:boolean|WizardArena;
  yeti?:Summit;
};

// Keep arena controllers paired with their actual actors. No scene, biome
// or game mode is required to construct the same roster in another room.
export function spawnEnemies(plan:EnemyPlan,icyAt:(x:number,y:number)=>boolean=()=>false){
  const monsters:PatrolMonster[]=[];
  function spawn(kind:Patrol['kind']|'webSpider',area:PatrolArea){
    const m=new PatrolMonster(kind,{...area,icy:area.icy ?? icyAt(area.x,area.y)});
    monsters.push(m);
    return m;
  }
  const spider=plan.webSpider && spawn('webSpider',plan.webSpider);
  for(const area of plan.patrols ?? [])spawn(area.kind,area);
  if(plan.troll)spawn('troll',plan.troll);
  if(plan.spider)spawn('spider',plan.spider);
  const duel=plan.wizard ? new WizardDuel(plan.wizard===true ? undefined : plan.wizard) : null;
  const yeti=plan.yeti ? new YetiFight(plan.yeti) : null;
  if(duel)monsters.push(duel.boss);
  if(yeti)monsters.push(yeti.boss);
  for(const home of plan.roosts ?? [])monsters.push(PatrolMonster.fromRoof(home,icyAt(home.x,home.roof-1)));
  return {monsters,spider,duel,yeti};
}
