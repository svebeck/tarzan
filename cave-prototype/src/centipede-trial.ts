import {arenas} from './exploration.ts';
import {tombRunes} from './tomb.ts';
import {Game} from './game.ts';
import {openWorld} from './open-world.ts';

// Rehearsals use the live rooms and progression rewards in a disposable world.
export function guardianTrial(seed:number,kind:'scarab'|'orchid'|'bellwing'|'locksmith'|'sentries'|'echo-king'|'choir'){
  const {level}=openWorld(seed);
  if(kind==='sentries' || kind==='echo-king' || kind==='choir'){
    level.spawn=kind==='choir'?{x:271,y:3.82}:{x:kind==='sentries'?323:337,y:13.82};
    level.startingGear=['shovel','pickaxe','roll','spin','grapple','drill','jet'];
    const game=new Game(seed,level);
    const e=game.expedition!;
    e.relics.add('hammer');
    if(kind!=='sentries')for(const guard of e.abyss.guards)guard.setSummoned(false);
    if(kind==='choir'){
      game.king!.setSummoned(false);
      e.victory(game,arenas.find(a=>a.id==='king')!,true);
    }
    return {game,level};
  }
  if(kind==='locksmith'){
    const hall=level.locksmith!;
    level.spawn={x:hall.x-5,y:hall.y+.82};
    level.startingGear=['shovel','pickaxe','roll','spin','grapple','drill','jet'];
    const game=new Game(seed,level);
    for(const rune of tombRunes)game.expedition!.relics.add(rune.id);
    return {game,level};
  }
  if(kind==='bellwing'){
    const peak=level.yeti!;
    level.spawn={x:peak.x-5,y:peak.y+.82};
    level.startingGear=['shovel','pickaxe','roll','spin','grapple','drill','gravityBoots'];
    return {game:new Game(seed,level),level};
  }
  const boss=level.patrols!.find(p=>p.guardian===kind)!;
  level.spawn={x:boss.x-6,y:boss.y+.82};
  level.startingGear=['shovel','pickaxe','roll','spin','grapple'];
  if(kind==='orchid')level.startingGear=[...level.startingGear,'drill'];
  const game=new Game(seed,level);
  if(kind==='orchid')game.expedition!.relics.add('orchidHeart');
  return {game,level};
}

export function centipedeTrial(seed:number){
  const {level}=openWorld(seed);
  const {left,y}=level.centipede!;
  level.spawn={x:left+2.5,y:y+.82};
  level.startingGear=['shovel','pickaxe','roll'];
  return {game:new Game(seed,level),level};
}

export function shipTrial(seed:number){
  const {level}=openWorld(seed);
  const captain=level.patrols!.find(p=>p.boss==='captain')!;
  level.spawn={x:24,y:captain.y+.82};
  level.startingGear=['shovel','pickaxe','roll','spin','gravityBoots'];
  const game=new Game(seed,level);
  game.bootsOff=true;
  game.facing=-1;
  return {game,level};
}
