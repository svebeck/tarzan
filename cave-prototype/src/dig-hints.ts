import {Material, type DigTool} from './cave.ts';
import type {Game} from './game.ts';
import {seamFor,seams} from './mining-requirements.ts';
import {pickaxeAim, type ToolAim} from './tool-aim.ts';

export const thoughts={
  shovel:{icon:'shovel',label:'Shovel'},
  pickaxe:{icon:'pickaxe',label:'Pickaxe'},
  drill:{icon:'drill',label:'Drill'},
  steel:{icon:'pickaxe',label:seams[0].tool},
  diamond:{icon:'drill',label:seams[2].tool},
  plasma:{icon:'drill',label:seams[3].tool},
  repair:{icon:'drill',label:'Repair drill'},
  bedrock:{icon:null,label:'Bedrock'},
  reinforced:{icon:null,label:'Reinforced'}
} as const;
type Suggestion=keyof typeof thoughts;
type Contact=ReturnType<Game['terrainImpact']>;
type Tool=DigTool|'drill';

function requirement(game:Game,tool:Tool,i:number):Suggestion|undefined{
  const {cave,owned,goldshaft}=game,material=cave.solid[i];
  if(!material)return;
  if(material===Material.Bedrock)return 'bedrock';
  if(cave.isReinforced(i))return 'reinforced';
  const broken=goldshaft?.drillBroken;
  if(cave.mineable(i,tool))return tool==='drill' && broken ? 'repair' : undefined;

  const ready=owned.has('drill') && !broken && !game.drillCoolingDown && cave.mineable(i,'drill');
  const seam=seamFor[material];
  if(seam){
    if(material===Material.Granite){
      if(ready && !cave.mineable(i,'pickaxe'))return 'drill';
      return 'steel';
    }
    return broken && cave.mineable(i,'drill') ? 'repair' : seam.hint;
  }
  if(material===Material.Obsidian && ready)return 'drill';
  // Prefer a suitable tool already in the pack. If it hasn't been found
  // yet, show the first tool that would work instead of staying silent.
  const shovel=cave.mineable(i,'shovel');
  if(shovel && owned.has('shovel'))return 'shovel';
  if(owned.has('pickaxe') && cave.mineable(i,'pickaxe'))return 'pickaxe';
  if(ready)return 'drill';
  return shovel ? 'shovel' : 'pickaxe';
}

export class DigHints {
  private last?:{tool:Suggestion;x:number;y:number;at:number;until:number};
  clear(){this.last=undefined;}

  // A pickaxe still makes progress in loose material. Suggest the faster
  // tool on first contact, using the material from before the tile broke.
  dug(tool:DigTool,material:number,x:number,y:number,time:number){
    if(tool==='pickaxe' && (material===Material.Snow || material===Material.Sand))
      this.suggest('shovel',x,y,time,true);
    else this.clear();
  }

  blocked(game:Game,tool:Tool,{direction,keyboard}:ToolAim,hit:Contact,time:number){
    const {cave}=game;
    let tile=hit?.tile;
    // At a shallow corner the centre ray may miss the scoop or upper pick hit.
    if(!tile && tool!=='drill'){
      for(const other of ['shovel','pickaxe'] as const){
        if(other===tool)continue;
        const target=game.digTarget(direction.x,direction.y,other,keyboard);
        if(!target)continue;
        const aim=pickaxeAim(direction,keyboard);
        const i=other==='pickaxe' && aim.x && aim.y ?
          game.diagonalDigHits(target.x,target.y,aim)[0]?.tile : target.x+target.y*cave.width;
        if(i!==undefined && !cave.mineable(i,tool)){
          tile={x:i%cave.width,y:Math.floor(i/cave.width)};
          break;
        }
      }
    }
    const next=tile && requirement(game,tool,tile.x+tile.y*cave.width);
    if(!tile || !next){this.clear();return;}
    const immediate=tool==='drill' || next==='steel' || next==='diamond' || next==='plasma' || next==='repair';
    this.suggest(next,tile.x+.5,tile.y+.5,time,immediate);
  }

  private suggest(next:Suggestion,x:number,y:number,time:number,immediate:boolean){
    const prev=this.last;
    if(!prev || prev.tool!==next || time-prev.at>4 || Math.hypot(x-prev.x,y-prev.y)>1.5){
      this.last={tool:next,x,y,at:time,until:immediate ? time+2.6 : 0};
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
