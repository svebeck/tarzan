import {Material as M,type Cave} from './cave.ts';
import type {Goldshaft} from './goldshaft.ts';
import type {OilFire} from './oil-fire.ts';

type Point={x:number;y:number};
export type Charge=Point & {barrel:boolean;fuse:number;index:number};
const stores=[[169,176],[199,175],[128,158],[243,161],[194,131],[89,111],
  [144,107],[438,107],[504,162],[565,112],[164,47],[331,57],[508,25]] as const;
const fuseTime=1.45;

// A keg is a passable prop anchored to a mineable floor cell. Digging the
// anchor also lights the keg. The existing terrain save records its loss.
export class Powder {
  readonly charges=new Map<number,Charge>();
  private cave:Cave;
  private mine?:Goldshaft;
  onIgnite?:(p:Point)=>void;

  constructor(cave:Cave,mine?:Goldshaft){
    this.cave=cave;
    this.mine=mine;
    this.reindex(0);
  }

  reindex(dy:number){
    const {solid,width:w,height}=this.cave;
    const pending=[...this.charges.values()].filter(c=>c.fuse>0);
    this.charges.clear();
    for(let i=solid.indexOf(M.Blaststone);i>=0;i=solid.indexOf(M.Blaststone,i+1)){
      if(!this.cave.isReinforced(i))this.charges.set(i,{index:i,x:i%w+.5,y:Math.floor(i/w)+.5,barrel:false,fuse:0});
    }
    for(const [x,y] of this.mine?.powderShelves() ?? stores){
      const i=x+y*w;
      if(y<1 || y>=height-1 || solid[i+w] || !this.cave.blastable(i) || solid[i]===M.Blaststone)continue;
      this.charges.set(i,{index:i,x:x+.5,y:y+1.5,barrel:true,fuse:0});
    }
    // A cut vein can still be sizzling when the mine window scrolls.
    for(const c of pending){
      c.y+=dy;c.index+=dy*w;
      if(c.index>=0 && c.index<solid.length)this.charges.set(c.index,c);
    }
  }

  private light(c:Charge,delay=fuseTime){
    if(c.fuse>0){
      c.fuse=Math.min(c.fuse,delay);
      return;
    }
    c.fuse=delay;
    this.onIgnite?.(c);
  }

  broken(x:number,y:number){
    const c=this.charges.get(x+y*this.cave.width);
    if(c)this.light(c);
  }

  // Check cover in the live cells. The source can be inside a vein, and
  // physics colliders can still include the last cut during a chain blast.
  clear(from:Point,to:Point){
    const dx=to.x-from.x,dy=to.y-from.y,n=Math.ceil(Math.hypot(dx,dy)*5);
    for(let j=1;j<n;j++){
      const x=Math.floor(from.x+dx*j/n),y=Math.floor(from.y+dy*j/n);
      if(x===Math.floor(from.x) && y===Math.floor(from.y))continue;
      if(this.cave.solid[x+y*this.cave.width])return false;
    }
    return true;
  }

  target(p:Point,dir:Point,reach=1.5){
    let target:Charge|undefined;
    for(const c of this.charges.values()){
      if(!c.barrel)continue;
      const dx=c.x-p.x,dy=c.y-p.y,along=dx*dir.x+dy*dir.y;
      if(along<-.1 || along>reach || Math.abs(dx*dir.y-dy*dir.x)>.54 || !this.clear(p,c))continue;
      target=c;reach=along;
    }
    return target;
  }

  strike(p:Point,dir:Point,reach=1.5){
    const target=this.target(p,dir,reach);
    if(target)this.light(target);
    return target;
  }

  blast(p:Point,oil:OilFire){
    this.cave.blast(p.x,p.y,i=>{
      // Use the blast's actual path. Its edge can touch the top of a keg
      // without reaching its floor, or expose oil at the lip of the crater.
      const here=this.charges.get(i),below=this.charges.get(i-this.cave.width);
      if(here)this.light(here,.34);
      if(below?.barrel)this.light(below,.34);
      if(oil.tiles.has(i))oil.igniteEdges(i);
    });
  }

  step(dt:number,oil:OilFire,explode:(c:Charge)=>void){
    const {width:w,lava}=this.cave;
    for(const [i,c] of this.charges){
      if(!c.fuse){
        const center=c.barrel ? i+w : i;
        if(lava[center]>.05 || lava[center-1]>.05 || lava[center+1]>.05 || lava[center+w]>.05 ||
           lava[center-w]>.05 || (oil.tiles.get(i-1)?.age ?? 0)>0 || (oil.tiles.get(i+1)?.age ?? 0)>0)this.light(c);
      }else if((c.fuse-=dt)<=0){
        this.charges.delete(i);
        explode(c);
      }
    }
  }
}
