import {Material, type DigTool} from './cave.ts';
import type {Game} from './game.ts';
import {pickaxeAim, type ToolAim} from './tool-aim.ts';

type Suggestion='shovel'|'pickaxe'|'drill';
type Contact=ReturnType<Game['terrainImpact']>;

// Use the same aim and material rules as a real swing, including diagonal
// corners and low ceilings where the centre ray can miss the obstruction.
function alternative(game:Game,tool:DigTool,{direction,keyboard}:ToolAim,hit:Contact){
  if(hit?.material===Material.Bedrock)return;
  const {cave,owned}=game,p=game.player.translation();
  // Prefer a ready drill on obsidian, but never interrupt a pickaxe that
  // is already chipping away at it. Tungsten can only be bored.
  if(hit && cave.canDig(hit.tile.x,hit.tile.y,p.x,p.y,tool))return;
  const drill=hit && owned.has('drill') && !game.drillCoolingDown &&
    cave.drillTiles(p.x,p.y,direction.x,direction.y).includes(hit.tile.x+hit.tile.y*cave.width)
    ? {tool:'drill' as const,x:hit.tile.x+.5,y:hit.tile.y+.5} : undefined;
  if(drill && hit?.material===Material.Obsidian)return drill;
  for(const next of ['shovel','pickaxe'] as const){
    if(tool===next || !owned.has(next))continue;
    const target=game.digTarget(direction.x,direction.y,next,keyboard);
    if(!target)continue;
    const aim=pickaxeAim(direction,keyboard);
    const tiles=next==='pickaxe' && aim.x && aim.y
      ? game.diagonalDigHits(target.x,target.y,aim,p).map(h=>h.tile)
      : [target.x+target.y*cave.width];
    for(const tile of tiles){
      const x=tile%cave.width,y=Math.floor(tile/cave.width);
      if(hit && (x!==hit.tile.x || y!==hit.tile.y))continue;
      if(!cave.canDig(x,y,p.x,p.y,tool))return {tool:next,x:x+.5,y:y+.5};
    }
  }
  return drill;
}

export class DigHints {
  private last?:{tool:Suggestion;x:number;y:number;at:number;until:number};
  clear(){this.last=undefined;}

  blocked(game:Game,tool:DigTool,aim:ToolAim,hit:Contact,time:number){
    const next=alternative(game,tool,aim,hit);
    if(!next){this.clear();return;}
    const prev=this.last;
    if(!prev || prev.tool!==next.tool || time-prev.at>4 || Math.hypot(next.x-prev.x,next.y-prev.y)>1.5){
      this.last={...next,at:time,until:0};
      return;
    }
    // One thought per attempt, even if the player holds the swing button.
    prev.at=time;
    if(!prev.until)prev.until=time+2.6;
  }

  current(p:{x:number;y:number},time:number){
    const hint=this.last;
    if(!hint)return;
    if(Math.hypot(p.x-hint.x,p.y-hint.y)>2.35 || time-hint.at>4)this.clear();
    else if(time<hint.until)return hint.tool;
  }
}
