import type {Game} from './game.ts';
import {caches,stalls} from './forgotten-depths.ts';

export const wares=[
  {id:'frog',name:'Frog Juice',cost:5,seconds:60,help:'Jump higher, steer less in the air.'},
  {id:'mad',name:'Miner’s Madness',cost:8,seconds:45,help:'Dig twice as fast. Brace for recoil.'},
  {id:'storm',name:'Bottled Thunder',cost:10,seconds:12,help:'Unlimited thrust, then 5s without flight.'},
  {id:'ghost',name:'Ghost Brew',cost:12,seconds:30,help:'Slip past enemies. Attacking breaks the spell.'},
  {id:'soup',name:'Suspicious Soup',cost:4,seconds:20,help:'Restore three hearts. Expect hiccups.'},
  {id:'gold',name:'Golden Tonic',cost:15,seconds:0,help:'Two bonus hearts until lost or killed.'}
] as const;
type Brew=typeof wares[number]['id'];
type Footing={x:number;y:number};
type Backpack=Footing & {coins:number};
export type Purse={taken:string[];coins:number;lost?:Backpack;active?:Brew;remaining:number;lock:number;bonus:number};

// Coordinates are tile centres at floor height. Check the actual terrain,
// including unloaded chunks, since digging or a flood can spoil old footing.
function dry(g:Game,x:number,y:number){
  const {width,height,solid,water,lava}=g.cave;
  if(x<0 || x>=width || y<1 || y+1>=height)return false;
  const i=Math.floor(x)+y*width;
  return !!solid[i-width] && !solid[i] && !solid[i+width] &&
    water[i]<.1 && water[i+width]<.1 && !lava[i] && !lava[i+width];
}
export class Purveyor {
  taken=new Set<string>();
  coins=0;
  lost?:Backpack;
  private readonly trail:Footing[]=[];
  rememberGround(g:Game,x:number,feet:number){
    const y=Math.round(feet);
    x=Math.floor(x)+.5;
    if(Math.abs(feet-y)>.28 || !dry(g,x,y))return;
    if(this.trail[0]?.x===x && this.trail[0].y===y)return;
    this.trail.unshift({x,y});
    if(this.trail.length>16)this.trail.pop();
  }
  private refuge(g:Game){
    const p=g.expedition!.checkpoint ?? g.spawn;
    return {x:p.x,y:Math.floor(p.y-.1)};
  }
  drop(g:Game){
    this.reset();
    const coins=Math.floor(this.coins/2);
    this.coins-=coins;
    const spot=this.trail.find(p=>dry(g,p.x,p.y)) ?? this.refuge(g);
    // A second death forfeits the old pack even when the new one is empty.
    this.lost=coins ? {...spot,coins} : undefined;
    this.trail.length=0;
  }
  active?:Brew;
  remaining=0;
  lock=0;
  bonus=0;
  hiccup=0;
  near(g:Game){
    if(!g.grounded || g.dead || g.stunned || g.rolling || g.expedition?.active)return;
    const p=g.player.translation();
    return stalls.find(s=>Math.hypot(s.x-p.x,s.y+.8-p.y)<2.1);
  }
  restriction(g:Game,item:typeof wares[number]){
    if(this.active)return 'Finish your current brew first.';
    if(this.coins<item.cost)return 'You need more gold.';
    if(item.id==='storm' && (!g.owned.has('jet') || this.lock))return 'Bring a working jet pack.';
    if(item.id==='soup' && g.hearts>=g.maxHearts)return 'You are already healthy.';
    return '';
  }
  buy(g:Game,index:number){
    const item=wares[index];
    if(!item || !this.near(g) || this.restriction(g,item))return false;
    this.coins-=item.cost;
    this.active=item.id;
    this.remaining=item.seconds;
    if(item.id==='gold')this.bonus=2;
    if(item.id==='soup')g.hearts=Math.min(g.maxHearts,g.hearts+3);
    if(item.id==='storm')g.fuel=g.maxFuel;
    g.expedition!.revision++;
    return true;
  }
  breakVeil(){if(this.active==='ghost'){this.active=undefined;this.remaining=0;}}
  reset(){this.bonus=this.remaining=this.lock=this.hiccup=0;this.active=undefined;}
  tick(g:Game,dt:number){
    const p=g.player.translation(),e=g.expedition!;
    if(this.lost){
      if(!dry(g,this.lost.x,this.lost.y)){
        const refuge=this.refuge(g);
        if(refuge.x!==this.lost.x || refuge.y!==this.lost.y){
          this.lost={...refuge,coins:this.lost.coins};
          e.revision++;
        }
      }
      const {x,y,coins}=this.lost;
      if(Math.hypot(p.x-x,p.y-y-.55)<.94){
        this.coins+=coins;
        this.lost=undefined;
        e.notice='Backpack recovered · +'+coins+' gold';
        e.revision++;
      }
    }
    for(const [id,x,y,n] of caches){
      if(Math.abs(x-p.x)>1 || Math.abs(y+.75-p.y)>1 || this.taken.has(id))continue;
      this.taken.add(id);this.coins+=n;
      e.notice='+'+n+' gold · '+this.coins+' in purse';e.revision++;
    }
    this.lock=Math.max(0,this.lock-dt);
    this.hiccup=Math.max(0,this.hiccup-dt);
    if(!this.active)return;
    if(this.active==='gold'){
      if(!this.bonus)this.active=undefined;
      return;
    }
    const before=this.remaining;
    this.remaining=Math.max(0,before-dt);
    if(this.active==='soup' && Math.floor(before/6)!==Math.floor(this.remaining/6))this.hiccup=.65;
    if(this.remaining>1e-6)return;
    if(this.active==='storm')this.lock=5;
    this.active=undefined;e.revision++;
  }
  save():Purse{
    const {coins,lost,active,remaining,lock,bonus}=this;
    return {taken:[...this.taken],coins,lost,active,remaining,lock,bonus};
  }
  restore(data:Purse){
    this.taken=new Set(data.taken);
    this.lost=data.lost;
    this.coins=data.coins;this.active=data.active;this.remaining=data.remaining;
    this.lock=data.lock;this.bonus=data.bonus;
  }
}
