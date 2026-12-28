import {Material as M} from './generator.ts';
import type {Game} from './game.ts';

export function strikeSound(tool:'shovel'|'pickaxe',material:number,ore:boolean){
  if(ore || material===M.Tungsten || material===M.Uraninite)return 'oreHit';
  switch(material){
    case M.Ice:case M.Glass:return 'iceSplit';
    case M.Crystal:case M.Starstone:return 'gemTap';
    case M.Wood:return 'woodThud';
    case M.Snow:return 'snowStep';
    case M.Sand:case M.Gravel:return 'grit';
    case M.Granite:case M.Obsidian:case M.DenseObsidian:case M.Foundation:return 'rockKnock';
    case M.Stone:case M.Bedrock:return tool==='pickaxe'?'pickaxeHard':'shovelHard';
    default:return tool==='pickaxe'?'pickaxeDirt':'shovelDirt';
  }
}

export function stepSound(material:number,wet:boolean){
  if(wet)return 'wetStep';
  switch(material){
    case M.Snow:return 'snowStep';
    case M.Grass:case M.Dirt:case M.Gravel:case M.Clay:case M.Sand:return 'grit';
    case M.Wood:return 'woodThud';
    case M.Ice:case M.Glass:return 'scuff';
    default:return 'landSoft';
  }
}

// Occasional distant sounds yield to boss fights, tremor warnings and music.
export function caveAccent(game:Game,roll:number){
  const mine=game.goldshaft;
  if(!mine || game.dead || game.activeBoss || mine.tremors.rift)return;
  const p=game.player.translation(),depth=mine.depth(p.y);
  if(depth<12)return;
  const ruin=mine.ruinAt(p),branch=mine.branchAt(p),region=mine.ecosystemAt(p);
  if(game.inWater || ruin?.kind==='temple' || branch?.kind==='lake' || region?.kind===0)return 'poolBubbles';
  if(mine.corruption.awake || branch?.kind==='vault' || depth>600 && roll<.25)return 'deepBreath';
  if(branch?.kind==='grove' || region?.kind===1)return 'sporePops';
  if(ruin?.kind==='mine' || mine.carts.nearby(game))return roll<.5?'chain':'gateCreak';
  if(ruin?.kind==='forge')return 'hammer';
  if(region?.kind===2 || branch?.kind==='vents' || branch?.kind==='caldera')return 'steamHiss';
  if(depth>70)return roll<.65?'fallingRocks':'gateCreak';
}

export function wheelMix(speed:number){
  const travel=Math.min(1,Math.abs(speed)/16);
  return {rate:.6+travel*1.1,volume:.22+travel*.78};
}
