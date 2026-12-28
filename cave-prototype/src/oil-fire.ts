import {Material, type Cave} from './cave.ts';

// Each exposed shale tile holds one dose of oil. Index the veins once,
// so even an off-screen fire can finish without scanning the world.
const warning=.6,spread=.16,duration=4;
export type OilTile={index:number;x:number;y:number;age:number};
export class OilFire {
  readonly tiles=new Map<number,OilTile>();
  private readonly cave:Cave;
  constructor(cave:Cave){
    this.cave=cave;
    this.reindex(0);
  }
  reindex(dy:number){
    const {solid,width}=this.cave;
    const old=new Map(this.tiles);
    this.tiles.clear();
    for(let i=solid.indexOf(Material.OilShale);i>=0;i=solid.indexOf(Material.OilShale,i+1)){
      this.tiles.set(i,{index:i,x:i%width+.5,y:Math.floor(i/width)+1,age:old.get(i-dy*width)?.age ?? 0});
    }
  }

  private wet(i:number){
    return this.cave.water[i+this.cave.width]>.04;
  }

  private spark(i:number,delay=warning){
    const tile=this.tiles.get(i);
    if(!tile || this.wet(i) || this.cave.solid[i]!==Material.OilShale || this.cave.solid[i+this.cave.width])return;
    // Negative time is the visible warning. Zero is cold.
    if(tile.age===0 || tile.age < -delay)tile.age=-delay;
  }

  // Hot drills and blasts cut the shale away immediately. Sparks catch the oil
  // still on the cut edges, never an empty space left by the drill.
  igniteEdges(i:number){
    this.spark(i-1);
    this.spark(i+1);
  }

  step(dt:number){
    const {solid,lava,width}=this.cave;
    let ignited=false;
    for(const [i,tile] of this.tiles){
      if(solid[i]!==Material.OilShale){this.tiles.delete(i);continue;}
      if(this.wet(i) || solid[i+width]){
        if(tile.age>0 && this.wet(i))this.cave.onCooled?.(i);
        tile.age=0;
        continue;
      }
      if(!tile.age){
        if(lava[i+width]>.01 || lava[i-width]>.01 || lava[i-1]>.01 || lava[i+1]>.01)this.spark(i);
        continue;
      }
      if(tile.age<0 && tile.age+dt>=0){
        tile.age=dt;
        ignited=true;
      }else tile.age+=dt;
      if(tile.age>=duration){
        this.cave.burnOffOil(i);
        this.tiles.delete(i);
      }
    }
    // Both sides start their countdown on the same simulation tick.
    if(ignited)for(const [i,tile] of this.tiles)if(tile.age===dt){
      this.spark(i-1,spread);
      this.spark(i+1,spread);
    }
  }

  contact(x:number,foot:number,burning:boolean,thrust:boolean){
    let hit=false;
    for(const tile of this.tiles.values()){
      const height=foot-tile.y;
      if(height<-.2 || height>1.1 || Math.abs(tile.x-x)>.73 || this.cave.solid[tile.index]!==Material.OilShale)continue;
      if(tile.age>0)hit=true;
      else if(thrust || burning && height<.45)this.spark(tile.index);
    }
    return hit;
  }
}
