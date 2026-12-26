import {camps} from './exploration.ts';
import type {Game} from './game.ts';

export type Torch={x:number;y:number};
export function inTorchRange(game:Game){
  if(!game.expedition && !game.goldshaft)return false;
  const p=game.player.translation();
  const top=game.goldshaft?.surface ?? game.surface?.[Math.floor(p.x)];
  return top!==undefined && top-p.y>=3;
}

// Positions are on the back wall, independent of destructible foreground
// tiles. Store world rows so an elevator ride never moves a torch.
export class WallTorches {
  readonly placed:Torch[]=[];
  private readonly seed:number;
  private offset=NaN;
  private fixed:Torch[]=[];
  constructor(saved?:Torch[],seed=0){
    this.seed=seed;
    if(saved)for(const {x,y} of saved)this.placed.push({x,y});
  }

  // Permanent sconces belong to the scenery. Only the player's trail is saved.
  fixtures(game:Game){
    const offset=game.goldshaft?.offset ?? 0;
    if(this.offset!==offset){
      this.offset=offset;
      this.fixed=game.goldshaft?.galleryTorches() ?? this.landings(game);
    }
    return this.fixed;
  }

  private landings(game:Game){
    const lights:Torch[]=[];
    if(!game.expedition || !game.surface)return lights;
    for(const {x,bottom,top} of game.ladders){
      const roll=Math.sin(this.seed+x*127.1+bottom*311.7)*43758.5453;
      const chance=roll-Math.floor(roll);
      if(chance>.38)continue;
      const y=(chance<.19 ? top : bottom)+1.5;
      if(game.surface[Math.floor(x)]-y<12)continue;
      if(camps.some(c=>Math.hypot(c.x-x,c.y-y)<10) ||
         lights.some(t=>Math.hypot(t.x-x,t.y-y)<14))continue;
      const side=chance%0.19<.095 ? -1 : 1;
      lights.push({x:x+side*1.5,y});
    }
    return lights;
  }

  toggle(game:Game){
    if(!inTorchRange(game) || game.dead || game.stunned)return;
    const p=game.player.translation(),offset=game.goldshaft?.offset ?? 0;
    const row=Math.floor(p.y+.35),column=Math.floor(p.x);
    const nearby=this.placed.findIndex(t=>Math.hypot(t.x-p.x,t.y+offset-p.y-.35)<1.65);
    if(nearby>=0){
      this.placed.splice(nearby,1);
      return 'Torch removed';
    }
    if(game.inWater || game.inLava)return 'Find a dry wall';
    const {cave}=game;
    for(const x of [column+game.facing,column]){
      const i=row*cave.width+x;
      if(cave.solid[i] || cave.water[i]>.1 || cave.lava[i]>.1)continue;
      if(this.fixtures(game).some(t=>t.x===x+.5 && t.y===row+.5))continue;
      this.placed.push({x:x+.5,y:row+.5-offset});
      return 'Torch placed';
    }
    return 'Find a dry wall';
  }
}
