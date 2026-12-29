import {Material, type Cave} from './cave.ts';

// Each exposed shale tile holds one dose of oil. Index the veins once,
// so even an off-screen fire can finish without scanning the world.
const warning=.6,spread=.16,duration=4;
export type OilTile={index:number;x:number;y:number;age:number};
// Sparse surface film. One unit is 1/16 tile, so splitting a dose across
// a shelf never creates extra fuel or leaves an invisible residue.
export type Slick=OilTile & {units:number;falling:boolean};
export type OilSave=[index:number,units:number,age:number][];
export class OilFire {
  readonly slicks=new Map<number,Slick>();
  private flowTime=0;
  private alternate=false;
  get active(){return this.tiles.size>0 || this.slicks.size>0;}
  readonly tiles=new Map<number,OilTile>();
  private readonly cave:Cave;
  private readonly acidic:boolean;
  constructor(cave:Cave,acidic=false){
    this.acidic=acidic;
    this.cave=cave;
    this.reindex(0);
  }
  reindex(dy:number){
    const {solid,width}=this.cave;
    if(dy){
      const shifted=this.save(dy);
      this.slicks.clear();
      this.restore(shifted);
    }
    const old=new Map(this.tiles);
    this.tiles.clear();
    for(let i=solid.indexOf(Material.OilShale);i>=0;i=solid.indexOf(Material.OilShale,i+1)){
      this.tiles.set(i,{index:i,x:i%width+.5,y:Math.floor(i/width)+1,age:old.get(i-dy*width)?.age ?? 0});
    }
  }

  save(dy=0):OilSave{
    return Array.from(this.slicks.values(),s=>[s.index+dy*this.cave.width,s.units,s.age]);
  }

  restore(data:OilSave=[]){
    for(const [i,units,age] of data){
      if(Number.isSafeInteger(i) && Number.isSafeInteger(units) && units>0 && Number.isFinite(age))
        this.add(i,units,age);
    }
  }

  release(i:number){
    const seam=this.tiles.get(i);
    if(!seam)return;
    this.add(i,6,seam.age);
    this.tiles.delete(i);
  }

  private add(i:number,units:number,age:number){
    const existing=this.slicks.get(i);
    if(existing){
      existing.units+=units;
      if(age && (!existing.age || age>existing.age))existing.age=age;
      return;
    }
    const {width:w}=this.cave;
    this.slicks.set(i,{index:i,x:(i%w+w)%w+.5,y:Math.floor(i/w),units,age,falling:false});
  }

  private move(s:Slick,to:number,units=s.units){
    this.add(to,units,s.age);
    s.units-=units;
    if(!s.units)this.slicks.delete(s.index);
  }

  // Oil rides the pool surface. The falling jet above it cannot hold
  // a slick suspended in midair.
  private waterDepth(i:number){
    const c=this.cave;
    if(!c.water[i])return 0;
    const y=Math.floor(i/c.width);
    return Math.max(0,Math.min(1,c.waterSurfaceAt(i%c.width,y)-y));
  }

  private flow(){
    const {width:w,solid,lava}=this.cave;
    this.alternate=!this.alternate;
    // Snapshot the dose at the start of the sweep. Freshly transferred
    // oil must not race through a whole shaft in a single frame.
    for(const s of [...this.slicks.values()]){
      const i=s.index;
      if(i<w || i>=solid.length-w)continue; // outside Goldshaft's loaded window
      if(solid[i]){
        if(!solid[i+w])this.move(s,i+w);
        else this.slicks.delete(i);
        continue;
      }
      const water=this.waterDepth(i);
      if(water>=.98 && !solid[i+w]){this.move(s,i+w);continue;}
      if(!solid[i-w] && water<.008 && lava[i-w]<.04 && this.waterDepth(i-w)<.98 &&
          (this.slicks.get(i-w)?.units ?? 0)<16){
        this.move(s,i-w,Math.min(s.units,16-(this.slicks.get(i-w)?.units ?? 0)));
        continue;
      }
      // Level along the surface, then spill over open edges. A lip of
      // solid rock separates adjacent basins even at high tide.
      for(const side of this.alternate ? [1,-1] : [-1,1]){
        const j=i+side;
        if(!s.units || solid[j] || Math.floor(i/w)!==Math.floor(j/w))continue;
        const depth=this.slicks.get(j)?.units ?? 0;
        const otherWater=this.waterDepth(j);
        const drop=!solid[j-w] && otherWater<.008 && this.waterDepth(j-w)<.98 && lava[j-w]<.04;
        const diff=s.units-depth+Math.round(16*(water-otherWater));
        const amount=Math.min(s.units,16-depth,drop ? 3 : Math.floor(diff/2));
        if(amount>0)this.move(s,j,amount);
      }
      if(s.units>16 && !solid[i+w])this.move(s,i+w,s.units-16);
    }
    for(const [i,s] of this.slicks){
      if(i<w || i>=solid.length-w)continue;
      const depth=this.waterDepth(i);
      s.falling=!solid[i-w] && depth<.008 && this.waterDepth(i-w)<.98 && lava[i-w]<.04 && !this.slicks.has(i-w);
      s.y=Math.floor(i/w)+depth;
    }
  }

  private wet(i:number){
    const above=i+this.cave.width;
    const {water,swamp}=this.cave;
    return water[above]>.04 && (!this.acidic || swamp[above]<=.3*water[above]);
  }

  private spark(i:number,delay=warning){
    const tile=this.tiles.get(i);
    if(!tile || this.wet(i) || this.cave.solid[i]!==Material.OilShale || this.cave.solid[i+this.cave.width])return;
    // Negative time is the visible warning. Zero is cold.
    if(tile.age===0 || tile.age < -delay)tile.age=-delay;
  }

  ignite(i:number,delay=warning){
    const slick=this.slicks.get(i);
    if(slick && (!slick.age || slick.age < -delay))slick.age=-delay;
  }

  burning(i:number){
    return (this.slicks.get(i)?.age ?? 0)>0;
  }

  // A hot drill sparks just before the cut and blasts spark just after it.
  // Transfer the warning to the released oil in either order.
  igniteEdges(i:number){
    this.spark(i);
    this.ignite(i);
    this.spark(i-1);
    this.spark(i+1);
  }

  step(dt:number){
    const {solid,lava,width}=this.cave;
    if(this.slicks.size){
      this.flowTime+=dt;
      if(this.flowTime>=1/20){
        this.flowTime%=1/20;
        this.flow();
      }
      for(const [i,s] of this.slicks){
        if(i<width || i>=solid.length-width)continue;
        if(!s.age){
          if(lava[i]>.01 || lava[i-width]>.01 || lava[i+width]>.01 || lava[i-1]>.01 || lava[i+1]>.01 ||
            (this.tiles.get(i-width)?.age ?? 0)>0)this.ignite(i);
          continue;
        }
        s.age=s.age<0 && s.age+dt>=0 ? dt : s.age+dt;
        if(s.age<=0)continue;
        if(s.age>=duration){this.slicks.delete(i);continue;}
        for(const j of [i-1,i+1,i+width,i-width]){
          this.ignite(j,spread);
          this.spark(j,spread);
        }
        this.spark(i-width-1,spread);
        this.spark(i-width+1,spread);
      }
    }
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

  contact(x:number,foot:number,burning:boolean,thrust:boolean,wet=false){
    let hit=false;
    for(const s of this.slicks.values()){
      if(Math.abs(s.x-x)>.73 || foot>s.y+1.1 || foot<s.y-1.25)continue;
      if(s.age>0)hit=true;
      else if(thrust || burning)this.ignite(s.index);
    }
    if(wet)return hit;
    for(const tile of this.tiles.values()){
      const height=foot-tile.y;
      if(height<-.2 || height>1.1 || Math.abs(tile.x-x)>.73 || this.cave.solid[tile.index]!==Material.OilShale)continue;
      if(tile.age>0)hit=true;
      else if(thrust || burning && height<.45)this.spark(tile.index);
    }
    return hit;
  }
}
