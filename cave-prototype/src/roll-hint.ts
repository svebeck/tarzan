import type {Game} from './game.ts';
import {vaultTakeoffs} from './cave-trials.ts';

type Takeoff=typeof vaultTakeoffs[number] | NonNullable<Game['course']>[number];

// Use the same runway coordinates as the painted arrows. A failed jump
// can bring the player back up a ladder to the very same takeoff.
export class RollHint {
  private last?:Takeoff;
  private until=0;

  reset(){this.last=undefined;}

  update(game:Game,p:{x:number;y:number},time:number,canShow:boolean){
    const markers=game.trial?.kind==='vault' ? vaultTakeoffs : game.course;
    if(!markers || !game.owned.has('roll') || game.dead){
      this.reset();
      return false;
    }
    const foot=p.y-game.footOffset;
    if(this.last && (Math.abs(p.x-this.last.takeoff)>8 || Math.abs(foot-this.last.top)>2.5))this.reset();
    if(game.rolling)this.until=0;
    if(!canShow || game.rolling || !game.grounded || game.climbing || game.inWater ||
      game.jungle?.plan.slug==='temple' && !game.hasKey)return false;
    const marker=markers.find((m,i)=>{
      const ahead=(m.takeoff-p.x)*m.direction;
      return i>=game.landings && ahead>=-1.6 && ahead<=5 && Math.abs(foot-m.top)<1.25;
    });
    if(!marker)return false;
    if(this.last!==marker){
      this.last=marker;
      this.until=time+1.65;
    }
    return time<this.until;
  }
}
