import type {Cave} from './cave.ts';
import type {OilFire} from './oil-fire.ts';
import type {Game} from './game.ts';

type Point={x:number;y:number};
type Pocket=Point & {id:number;cells:Set<number>;fuse:number;front:Point[]};
type Burning={id:number;fuse:number;front:Point[]};
export type GasSave={spent:number[];burning:Burning[]};

export class Firedamp {
  readonly pockets:Pocket[]=[];
  readonly spent:Set<number>;
  private cave:Cave;
  get width(){return this.cave.width;}
  private pending=new Map<number,Burning>();
  private refresh=0;
  private revision=-1;

  constructor(cave:Cave,save?:GasSave){
    this.cave=cave;
    this.spent=new Set(save?.spent);
    for(const entry of save?.burning ?? [])this.pending.set(entry.id,entry);
  }

  // Timers and queued bursts use world rows while the mine is unloaded.
  save(offset:number):GasSave{
    const burning=[...this.pending.values()];
    for(const {id,fuse,front} of this.pockets)if(fuse>0){
      burning.push({id,fuse,front:front.map(p=>({x:p.x,y:p.y-offset}))});
    }
    return {spent:[...this.spent],burning};
  }
  unload(offset:number){
    for(const entry of this.save(offset).burning)this.pending.set(entry.id,entry);
    this.pockets.length=0;
  }
  add(x:number,y:number,offset:number){
    const {width:w,height:h}=this.cave;
    const id=x+(y-offset)*w;
    const pending=this.pending.get(id);
    if(y<1 || y>=h-1 || (this.spent.has(id) && !pending))return;
    const pocket:Pocket={id,x:x+.5,y:y+.5,cells:new Set<number>(),fuse:pending?.fuse ?? 0,
      front:pending?.front.map(p=>({x:p.x,y:p.y+offset})) ?? []};
    this.pending.delete(id);
    this.fill(pocket);
    this.pockets.push(pocket);
  }

  // A finite pocket spreads along the roof and into side passages. Refill
  // its footprint after excavation or flooding, without crossing solid walls.
  private fill(p:Pocket){
    const {solid,width:w,water,lava,height}=this.cave;
    p.cells.clear();
    const cx=Math.floor(p.x),cy=Math.floor(p.y);
    const visit=(x:number,y:number)=>{
      if(x<1 || x>=w-1 || y<1 || y>=height-1 || (x-cx)**2+3*(y-cy)**2>21)return;
      const i=x+y*w;
      if(p.cells.has(i) || solid[i] || water[i]>.4 || lava[i]>.05)return;
      p.cells.add(i);
      visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1);
    };
    visit(cx,cy);
  }

  ignite(p:Pocket,delay:number){
    if(p.fuse>0 || !p.cells.size || this.spent.has(p.id))return;
    p.fuse=delay;
    this.onIgnite?.(p);
  }
  onIgnite?:(p:Point)=>void;

  spark(i:number){
    for(const p of this.pockets)if(p.cells.has(i))this.ignite(p,.28);
  }

  step(dt:number,oil:OilFire,explode:(at:Point)=>void,game?:Game){
    const {width:w,lava,revision}=this.cave;
    const update=(this.refresh-=dt)<=0 || revision!==this.revision;
    if(update){this.refresh=.22;this.revision=revision;}
    const player=game?.player.translation(),offset=game?.goldshaft?.offset ?? 0;
    for(let n=this.pockets.length-1;n>=0;n--){
      const p=this.pockets[n];
      if(!p.fuse && player && (Math.abs(player.x-p.x)>34 || Math.abs(player.y-p.y)>23))continue;
      if(!p.front.length && (update || p.fuse>0))this.fill(p);
      if(!p.fuse){
        if(!p.cells.size)continue;
        const inside=(x:number,y:number)=>p.cells.has(Math.floor(x)+w*Math.floor(y));
        if(game && player && (game.onFire && inside(player.x,player.y) ||
            game.jetting && inside(player.x,player.y-.65) ||
            game.drilling && game.drillHeatFraction>.7 && game.drillDirection &&
              inside(player.x+game.drillDirection.x,player.y+game.drillDirection.y) ||
            game.torches.placed.some(t=>inside(t.x,t.y+offset)))){
          this.ignite(p,1.45);
        }else if(update){
          for(const i of p.cells){
            if(oil.burning(i) || oil.burning(i-w) || lava[i-w]>.04 || lava[i+w]>.04 || lava[i-1]>.04 || lava[i+1]>.04 || (oil.tiles.get(i-w)?.age ?? 0)>0){
              this.ignite(p,1.15);
              break;
            }
          }
        }
        continue;
      }
      if((p.fuse-=dt)>0)continue;
      if(!p.front.length){
        // Freeze the connected air BEFORE the first blast opens any walls.
        if(!p.cells.size){p.fuse=0;continue;}
        p.front.push({x:p.x,y:p.y});
        for(const side of [-1,1]){
          let far=2,tip:Point|undefined;
          for(const i of p.cells){
            const x=i%w+.5;
            if((x-p.x)*side>far){far=(x-p.x)*side;tip={x,y:Math.floor(i/w)+.5};}
          }
          if(tip)p.front.push(tip);
        }
        this.spent.add(p.id);
      }
      explode(p.front.shift()!);
      if(p.front.length)p.fuse=.16;
      else this.pockets.splice(n,1);
    }
  }
}
