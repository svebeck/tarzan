import {Material as M,type Cave} from './cave.ts';
import type {Goldshaft} from './goldshaft.ts';
import type {OilFire} from './oil-fire.ts';
import type {Game} from './game.ts';
import {Firedamp,type GasSave} from './firedamp.ts';

type Point={x:number;y:number};
export type Charge=Point & {barrel:boolean;dynamite?:boolean;fuse:number;index:number;vy?:number;stuck?:Point};
export type PowderSave={taken:number[];loose:Charge[];gas:GasSave};
const stores=[[169,176],[199,175],[128,158],[243,161],[194,131],[89,111],
  [144,107],[438,107],[504,162],[565,112],[164,47],[331,57],[508,25]] as const;
const sites=[
  ...[[181,163],[140,158],[171,151],[237,134],[128,113],[558,112],[91,77],[397,151],[237,106]]
    .map(([x,y])=>({kind:'dynamite',x,y})),
  ...[[153,160],[206,164],[45,111],[164,133],[217,163],[186,133],[119,160],[224,155]]
    .map(([x,y])=>({kind:'gas',x,y}))
];
const fuseTime=1.45;

export class Powder {
  // Fixed charges use their floor/vein index. Portable charges get a negative
  // handle so mining the original tile can never ignite a barrel in hand.
  readonly charges=new Map<number,Charge>();
  readonly gas:Firedamp;
  private taken=new Set<number>();
  private nextHandle=-1;
  carried?:Charge;
  private cave:Cave;
  private mine?:Goldshaft;
  onIgnite?:(p:Point)=>void;

  constructor(cave:Cave,mine?:Goldshaft,save?:PowderSave){
    this.cave=cave;
    this.mine=mine;
    this.gas=new Firedamp(cave,save?.gas);
    this.gas.onIgnite=p=>this.onIgnite?.(p);
    this.taken=new Set(save?.taken);
    this.reindex(0);
    for(const entry of save?.loose ?? []){
      const c=this.translate(entry,this.offset);
      c.index=this.nextHandle--;
      this.charges.set(c.index,c);
    }
  }

  private get offset(){return this.mine?.offset ?? 0;}
  private translate(c:Charge,dy:number):Charge{
    return {...c,y:c.y+dy,stuck:c.stuck && {...c.stuck,y:c.stuck.y+dy}};
  }
  save():PowderSave{
    const taken=new Set(this.taken),loose:Charge[]=[];
    for(const c of this.charges.values()){
      if(c.index>=0 && !c.fuse)continue;
      if(c.index>=0)taken.add(c.index-this.offset*this.cave.width);
      loose.push(this.translate(c,-this.offset));
    }
    return {taken:[...taken],loose,gas:this.gas.save(this.offset)};
  }

  reindex(dy:number){
    const {solid,width:w,height}=this.cave;
    const pending=[...this.charges.values()].filter(c=>c.fuse>0 || c.index<0);
    this.charges.clear();
    const available=(i:number)=>!this.taken.has(i-this.offset*w);
    for(let i=solid.indexOf(M.Blaststone);i>=0;i=solid.indexOf(M.Blaststone,i+1)){
      if(!this.cave.isReinforced(i) && available(i))this.charges.set(i,{index:i,x:i%w+.5,y:Math.floor(i/w)+.5,barrel:false,fuse:0});
    }
    const supply=(x:number,y:number,dynamite:boolean)=>{
      const i=x+y*w;
      if(y<1 || y>=height-1 || solid[i+w] || !solid[i] || solid[i]===M.Blaststone || !available(i))return;
      if(dynamite ? solid[i]===M.Bedrock || this.cave.isReinforced(i) : !this.cave.blastable(i))return;
      this.charges.set(i,{index:i,x:x+.5,y:y+1.5,barrel:!dynamite,dynamite,fuse:0});
    };
    for(const [x,y] of this.mine?.powderShelves() ?? stores)supply(x,y,false);
    this.gas.unload(this.offset-dy);
    for(const {kind,x,y} of this.mine?.demolitionSites() ?? sites){
      if(kind==='gas')this.gas.add(x,y,this.offset);
      else supply(x,y,true);
    }
    for(const c of pending){
      c.y+=dy;
      if(c.stuck)c.stuck.y+=dy;
      if(c.index>=0){
        c.index+=dy*w;
        if(c.index<0 || c.index>=solid.length){
          this.taken.add(c.index-this.offset*w);
          c.index=this.nextHandle--;
        }
      }
      this.charges.set(c.index,c);
    }
  }

  hint(p:Point,seen:ReadonlySet<string>){
    const gas='Explosive gas · Keep flames away';
    if(!seen.has(gas) && this.gas.pockets.some(g=>g.cells.size && Math.hypot(g.x-p.x,g.y-p.y)<7 && this.clear(p,g)))return gas;
    for(const c of this.charges.values()){
      if(c.fuse || !c.dynamite && !c.barrel || Math.hypot(c.x-p.x,c.y-p.y)>3.4)continue;
      const tip=c.dynamite ? 'Dynamite · Lift with Hands' : 'Powder barrel · Lift with Hands or strike to light';
      if(!seen.has(tip) && this.clear(p,c))return tip;
    }
  }

  grab(p:Point,dir:Point){
    if(this.carried)return false;
    const c=this.target(p,dir,1.75);
    if(!c || c.fuse)return false;
    if(c.index>=0){
      this.charges.delete(c.index);
      this.taken.add(c.index-this.offset*this.cave.width);
      c.index=this.nextHandle--;
      this.charges.set(c.index,c);
    }
    this.carried=c;
    c.vy=0;
    return true;
  }

  private open(x:number,y:number){
    const {solid,width:w}=this.cave;
    const l=Math.floor(x-.34),r=Math.floor(x+.34),b=Math.floor(y-.45),t=Math.floor(y+.45);
    return this.cave.inside(l,b) && this.cave.inside(r,t) &&
      !solid[l+b*w] && !solid[r+b*w] && !solid[l+t*w] && !solid[r+t*w];
  }

  // Stick dynamite to the first face along the aim ray. A missed throw
  // stays in hand. Changing tools or dying always sets it down unlit.
  release(p:Point,dir:Point,plant=true){
    const c=this.carried;
    if(!c)return false;
    if(c.dynamite && plant){
      const {solid,width:w}=this.cave;
      for(let j=1;j<=20;j++){
        const d=j/10,x=Math.floor(p.x+dir.x*d),y=Math.floor(p.y+dir.y*d);
        if(!this.cave.inside(x,y))break;
        if(!solid[x+y*w])continue;
        c.stuck={x,y};
        c.x=p.x+dir.x*(d-.32);
        c.y=p.y+dir.y*(d-.32);
        this.carried=undefined;
        this.light(c,2.4);
        return true;
      }
      return false;
    }
    const x=p.x+(Math.sign(dir.x) || 0)*.95,y=p.y+.06;
    if(this.open(x,y) && this.clear(p,{x,y})){c.x=x;c.y=y;}
    else {c.x=p.x;c.y=p.y;}
    this.carried=undefined;
    return true;
  }

  private fall(c:Charge,dt:number){
    if(c.stuck && this.cave.solid[c.stuck.x+c.stuck.y*this.cave.width])return;
    c.stuck=undefined;
    c.vy=Math.max(-16,(c.vy ?? 0)-26*dt);
    const y=c.y+c.vy*dt;
    const row=Math.floor(y-.5);
    if(row<0 || this.cave.solid[Math.floor(c.x)+row*this.cave.width]){
      c.y=row+1.5;c.vy=0;
    }else c.y=y;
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
      if(c===this.carried || !c.barrel && !c.dynamite)continue;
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

  blast(p:Point,oil:OilFire,radius=2.5){
    const loose=new Map<number,Charge[]>();
    const w=this.cave.width;
    for(const [key,c] of this.charges){
      if(key>=0 || Math.abs(c.x-p.x)>radius+1 || Math.abs(c.y-p.y)>radius+1)continue;
      const cell=Math.floor(c.x)+Math.floor(c.y)*w;
      const pile=loose.get(cell) ?? [];
      pile.push(c);
      loose.set(cell,pile);
    }
    this.cave.blast(p.x,p.y,i=>{
      const here=this.charges.get(i),below=i>=w ? this.charges.get(i-w) : undefined;
      if(here)this.light(here,.34);
      if(below?.barrel || below?.dynamite)this.light(below,.34);
      loose.get(i)?.forEach(c=>this.light(c,.34));
      this.gas.spark(i);
      if(oil.tiles.has(i) || oil.slicks.has(i))oil.igniteEdges(i);
    },radius);
  }

  step(dt:number,oil:OilFire,explode:(c:Point,radius:number)=>void,game?:Game){
    const {width:w,lava,height}=this.cave;
    if(this.carried && game)Object.assign(this.carried,game.crates.carryPosition(game.player,game.facing));
    this.gas.step(dt,oil,p=>explode(p,3),game);
    for(const [i,c] of this.charges){
      if(c.y<0 || c.y>=height)continue;
      if(i<0 && c!==this.carried && (c.barrel || c.dynamite))this.fall(c,dt);
      if(!c.fuse){
        const center=Math.floor(c.x)+Math.floor(c.y)*w;
        const floor=c.barrel || c.dynamite ? center-w : center;
        if(oil.burning(center) || oil.burning(floor) || lava[center]>.05 || lava[center-1]>.05 || lava[center+1]>.05 || lava[center+w]>.05 ||
           lava[center-w]>.05 || (oil.tiles.get(floor)?.age ?? 0)>0 ||
           (oil.tiles.get(floor-1)?.age ?? 0)>0 || (oil.tiles.get(floor+1)?.age ?? 0)>0)this.light(c);
      }else if((c.fuse-=dt)<=0){
        this.charges.delete(i);
        // Bundles can sit on hard ledges that survive the detonation.
        if(i>=0 && c.dynamite)this.taken.add(i-this.offset*w);
        if(c===this.carried)this.carried=undefined;
        explode(c,c.dynamite ? 5 : c.barrel ? 4 : 2.5);
      }
    }
  }
}
