import type {Game} from './game.ts';
import {caches,stalls} from './forgotten-depths.ts';
import {supplies} from './secret-rooms.ts';
import {ammoBundle,capacity} from './upgrades.ts';

export const sealGold=3;
export const wares=[
  {id:'frog',name:'Frog Juice',cost:5,seconds:60,help:'Jump higher, steer less in the air.'},
  {id:'mad',name:'Miner’s Madness',cost:6,seconds:45,help:'Dig twice as fast. Brace for recoil.'},
  {id:'storm',name:'Bottled Thunder',cost:7,seconds:12,help:'Unlimited thrust, then 5s without flight.'},
  {id:'ghost',name:'Ghost Brew',cost:8,seconds:30,help:'Slip past enemies. Attacking breaks the spell.'},
  {id:'soup',name:'Suspicious Soup',cost:4,seconds:20,help:'Restore three hearts. Expect hiccups.'},
  {id:'gold',name:'Golden Tonic',cost:10,seconds:0,help:'Two bonus hearts until lost or killed.'}
] as const;
export const upgradesForSale=[
  {id:'lens',name:'Gold Lens',cost:6,help:'Sense hidden gold within 14 m. Map gold in explored areas.'},
  {id:'pocket',name:'Hidden Pocket',cost:12,help:'Drop only a quarter of your gold on death.'},
  {id:'quench',name:'Quench Stone',cost:16,help:'Recover from drill overheating twice as fast.'},
  {id:'bellows',name:'Brass Bellows',cost:22,help:'Refuel the jet pack 50% faster on the ground.'}
] as const;
export const stock=[...wares,...upgradesForSale];
export type StockId=typeof stock[number]['id'];
type Upgrade=typeof upgradesForSale[number]['id'];
type Brew=typeof wares[number]['id'];
type Footing={x:number;y:number};
type Backpack=Footing & {coins:number};
export type Purse={taken:string[];upgrades?:Upgrade[];coins:number;lost?:Backpack;active?:Brew;remaining:number;lock:number;bonus:number};

// Coordinates are tile centres at floor height. Check the actual terrain,
// including unloaded chunks, since digging or a flood can spoil old footing.
function dry(g:Game,x:number,y:number){
  const {width,height,solid,water,lava}=g.cave;
  if(x<0 || x>=width || y<1 || y+1>=height)return false;
  const i=Math.floor(x)+y*width;
  return !!solid[i-width] && !solid[i] && !solid[i+width] &&
    water[i]<.1 && water[i+width]<.1 && !lava[i] && !lava[i+width];
}
export function stallStanding(g:Game,stall:Footing){
  return dry(g,Math.floor(stall.x)+.5,stall.y);
}
const extraSlots=5;
export class Purveyor {
  taken=new Set<string>();
  // The claimed bundles are the source of truth, including in older saves.
  get maxAmmo(){
    const limits={...capacity};
    for(const {id,kind} of supplies)if(this.taken.has(id))limits[kind]+=extraSlots;
    return limits;
  }
  upgrades=new Set<Upgrade>();
  coins=0;
  lost?:Backpack;
  // Give a bearing, never a path through unexplored terrain. Recovery
  // takes precedence, even before the player can afford a lens.
  bearing(p:Footing){
    let target:Footing|undefined=this.lost;
    if(!target && this.upgrades.has('lens')){
      let nearest=14*14;
      for(const [id,x,y] of caches){
        const distance=(x-p.x)**2+(y+.55-p.y)**2;
        if(distance<=nearest && !this.taken.has(id)){
          nearest=distance;
          target={x,y};
        }
      }
    }
    if(!target)return '';
    const dx=target.x-p.x,dy=target.y+.55-p.y;
    const arrow='→↗↑↖←↙↓↘'[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
    return (this.lost?'Pack '+this.lost.coins+' G':'Gold')+' '+arrow+' '+Math.round(Math.hypot(dx,dy))+' m';
  }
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
    const coins=Math.floor(this.coins/(this.upgrades.has('pocket') ? 4 : 2));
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
    // Keep Use available for putting things down and releasing the hook.
    if(g.carrying || g.holdingSnowball || g.grapple.deployed || g.zipline)return;
    const p=g.player.translation();
    return stalls.find(s=>Math.hypot(s.x-p.x,s.y+.8-p.y)<1.8 && stallStanding(g,s));
  }
  greeting(g:Game,stall:typeof stalls[number]){
    const e=g.expedition!;
    if(this.lost)return 'Left a pack behind? Follow the bearing. I won’t fetch it twice.';
    if(stall.items.includes('lens') && !e.won.has('webSpider'))
      return 'That silk on the ladder? Her Majesty’s tablecloth.';
    if(stall.items.includes('pocket') && !e.won.has('pharaoh'))
      return 'They buried the Pharaoh under the oasis. Still hears every coin drop.';
    if(stall.items.includes('bellows') && g.owned.has('jet') && !e.tomb.opened){
      if(!e.relics.has('tideRune'))return 'Listen for the drowned bells. The Tide rune lies in the cathedral.';
      if(!e.relics.has('emberRune'))return 'Ember sits on dry rock in the lava. Let that suit cool there.';
      if(!e.relics.has('frostRune'))return 'The observatory froze solid. Its rune still shines.';
      return 'Three runes? Take them to the stone floor of the old king’s tomb.';
    }
    return stall.line;
  }
  restriction(g:Game,item:typeof stock[number]){
    if('seconds' in item){
      if(this.active)return 'Finish your current brew first.';
    }else{
      if(this.upgrades.has(item.id))return 'Already owned';
      if(item.id==='lens' && !g.expedition?.relics.has('map'))return 'Find the map first.';
      if(item.id==='quench' && !g.owned.has('drill'))return 'Find the drill first.';
      if(item.id==='bellows' && !g.owned.has('jet'))return 'Find the jet pack first.';
    }
    if(item.id==='storm' && (!g.owned.has('jet') || this.lock))return 'Bring a working jet pack.';
    if(item.id==='soup' && g.hearts>=g.maxHearts)return 'You are already healthy.';
    if(this.coins<item.cost)return 'Need '+(item.cost-this.coins)+' more gold';
    return '';
  }
  buy(g:Game,index:number){
    const item=stock[index];
    if(!item || !this.near(g)?.items.includes(item.id) || this.restriction(g,item))return false;
    this.coins-=item.cost;
    g.expedition!.revision++;
    if(!('seconds' in item)){
      this.upgrades.add(item.id);
      return true;
    }
    this.active=item.id;
    this.remaining=item.seconds;
    if(item.id==='gold')this.bonus=2;
    if(item.id==='soup')g.hearts=Math.min(g.maxHearts,g.hearts+3);
    if(item.id==='storm')g.fuel=g.maxFuel;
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
      g.rewards.onChestGold?.({x,y:y+.5},'cache');
      if(g.hearts<g.maxHearts)g.rewards.cacheHeart({x,y});
      const added=e.addTorches(2);
      if(added)g.rewards.onTorch?.({x,y:y+.5});
      e.notice='+'+n+' gold · '+(added ? '+'+added+(added===1?' torch':' torches') : this.coins+' in purse');
      e.revision++;
    }
    for(const {id,x,y,kind} of supplies){
      if(Math.abs(x-p.x)>.8 || Math.abs(y+.6-p.y)>.9 || this.taken.has(id) || !g.owned.has(kind))continue;
      this.taken.add(id);
      const max=this.maxAmmo[kind];
      g.ammo[kind]=Math.min(max,g.ammo[kind]+ammoBundle[kind]);
      g.rewards.onAmmo?.({x,y:y+.4},kind);
      e.notice=(kind==='bow'?'Arrow':'Bomb')+' capacity +'+extraSlots+' · '+g.ammo[kind]+'/'+max;
      e.revision++;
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
    return {taken:[...this.taken],upgrades:[...this.upgrades],coins,lost,active,remaining,lock,bonus};
  }
  restore(data:Purse){
    this.taken=new Set(data.taken);
    this.upgrades=new Set(data.upgrades);
    this.lost=data.lost;
    this.coins=data.coins;this.active=data.active;this.remaining=data.remaining;
    this.lock=data.lock;this.bonus=data.bonus;
  }
}
