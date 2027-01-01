import {MathUtils} from 'three';
import type {Game} from './game.ts';

// Seconds since the raiders appeared. The staff sweeps down as the wizard
// arrives, then the gust retreats with the slowest member of the party.
export function wizardX(t:number){
  return MathUtils.lerp(23.35,28.62,MathUtils.smoothstep(t,.8,2.52))
    -3.87*MathUtils.smoothstep(t,2.6,4.35)+7.5*MathUtils.smoothstep(t,4.3,7.28);
}

export function wizardHover(t:number){
  return 2.15*(1-MathUtils.smoothstep(t,1.08,2.52));
}

export function gustX(t:number){
  const child=21.14+11.11*MathUtils.smoothstep(t,2.53,6.22);
  return Math.min(child-1.95,wizardX(t)-2.55);
}

export const spellHit=.65;

export class CottageChase {
  private struck=false;

  step(game:Game,t:number){
    if(t>=7.25)return false;
    if(!this.struck && t>=spellHit){
      this.struck=true;
      // The gust is strongest close to the caster. A player watching
      // from the cottage should still see the family after landing.
      const near=MathUtils.smoothstep(game.player.translation().x,game.spawn.x,gustX(t));
      game.knockDown(-3-3*near,game.grounded ? 5.5 : 2);
      return true;
    }
    // The lingering wind slows pursuit without a second knockdown.
    const v=game.player.linvel(),limit=(gustX(t)-game.player.translation().x)*7;
    if(v.x>limit)game.player.setLinvel({x:limit,y:v.y},true);
    return false;
  }
}
