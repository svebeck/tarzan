import {Material as M} from './generator.ts';
import type {Game} from './game.ts';
import {glowcaps} from './deep-materials.ts';

export function strikeSound(tool:'shovel'|'pickaxe',material:number,ore:boolean){
  if(ore || material===M.Tungsten || material===M.Uraninite)return 'oreHit';
  switch(material){
    case M.Ice:case M.Glass:return 'iceSplit';
    case M.Blaststone:case M.Crystal:case M.Starstone:return 'gemTap';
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

// Story and Expedition have no mine biome metadata. Check the live terrain
// only when a sound is due, so broken timbers and drained pools go quiet.
function nearbyAccent(game:Game,roll:number){
  const {x,y}=game.player.translation();
  const {width,height,solid,water,lava}=game.cave;
  if(game.surface && y>=game.surface[Math.floor(x)]-3)return;
  if(game.inWater)return 'poolBubbles';
  const col=Math.floor(x),row=Math.floor(y);
  let pool=0,heat=0,timber=0;
  for(let j=Math.max(0,row-5);j<=Math.min(height-1,row+5);j++){
    for(let i=Math.max(0,col-7);i<=Math.min(width-1,col+7);i++){
      const k=i+j*width;
      if(solid[k]===M.Wood)timber++;
      pool+=water[k];
      heat+=lava[k];
    }
  }
  if(roll<.7){
    if(game.surface && glowcaps.some(([i,j])=>Math.abs(i-col)<=5 && Math.abs(j-row)<=4 && solid[i+(j-1)*width]))
      return 'sporePops';
    if(pool>=2 && pool>=heat)return 'poolBubbles';
    if(heat>=2)return 'steamHiss';
    if(timber>=2)return 'gateCreak';
  }
  return roll>.88 && (!game.surface || game.surface[col]-y>35) ? 'deepBreath' : 'fallingRocks';
}

// Occasional distant sounds yield to boss fights, tremor warnings and music.
export function caveAccent(game:Game,roll:number){
  const mine=game.goldshaft;
  if(game.dead || game.activeBoss || game.bossEnding || mine?.tremors.rift)return;
  if(!mine)return nearbyAccent(game,roll);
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
