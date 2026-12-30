import RAPIER from '@dimforge/rapier2d-compat';
import {ammoTypes,ammoBundle,type AmmoType} from './upgrades.ts';
import type {Game} from './game.ts';
import type {PatrolMonster} from './patrol-monster.ts';

type Point={x:number;y:number};
export type CombatDrop=Point & {ammo?:AmmoType;torch?:boolean;full?:boolean;placed?:boolean;vx?:number;vy:number;age:number;bounced:boolean};
const wildlife=new Set(['spider','bat','maggot','caveHopper','lavaFly','thornBeetle','puffer','sunfin','dartFrog','crystalSlime',
  'rimebell','capling','cinderRay']);
const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED;

export function lifeChance(m:PatrolMonster){
  if(m.summoned || m.bossId)return 0;
  if(m.eliteId || m.blackKnight || m.kind==='knight' || m.kind==='vaultFiend')return .5;
  if(wildlife.has(m.kind) || m.kind==='piranha')return .1;
  switch(m.kind){
    case 'troll':case 'bear':case 'ram':case 'shark':case 'axeman':case 'vampire':
    case 'crocodile':case 'bandit':return .35;
    default:return m.infernal ? .35 : .2;
  }
}

export class CombatRewards {
  readonly drops:CombatDrop[]=[];
  private criticalMisses=0;
  private returning=new Map<PatrolMonster,number>();
  private shape=new RAPIER.Ball(.22);
  inView?:(point:Point)=>boolean;
  onAmmo?:(point:Point,kind:AmmoType)=>void;
  onTorch?:(point:Point)=>void;
  onChestGold?:(point:Point,source:'cache'|'chest')=>void;
  onBossCoins?:(point:Point)=>void;
  onHeal?:(point:Point,slot:number,permanent?:boolean)=>void;
  random=()=>Math.random();

  private readonly sites:Point[]=[];
  placeHeart(p:Point){
    this.sites.push(p);
    this.spawnHeart(p);
  }
  private spawnHeart(p:Point){
    this.drops.push({...p,full:true,placed:true,vy:0,age:0,bounced:true});
  }
  cacheHeart(p:Point){
    this.drops.push({x:p.x,y:p.y+.7,full:true,vy:4,age:0,bounced:false});
  }
  bossBurst(p:Point,coins:boolean){
    // Four ordinary half-hearts fan out from the last spark of the finale.
    for(const vx of [-3,-1.25,1.25,3]){
      this.drops.push({x:p.x,y:p.y+.45,vx,vy:7-Math.abs(vx)*.75,age:0,bounced:false});
    }
    if(coins)this.onBossCoins?.(p);
  }
  reset(){
    this.returning.clear();
    this.drops.length=this.criticalMisses=0;
    for(const site of this.sites)this.spawnHeart(site);
  }

  private nearby(m:PatrolMonster,p:Point){
    const home=m.spawnPoint;
    return Math.abs(home.x-p.x)<=26 && Math.abs(home.y-p.y)<=24 || this.inView?.(home);
  }

  // Resting is automatic. Never pop a patrol back into a visible fight.
  deferAtCamp(m:PatrolMonster,p:Point){
    if(!this.nearby(m,p) && !this.inView?.(m))return false;
    if(!m.hearts)this.returning.set(m,0);
    return true;
  }

  defeat(game:Game,m:PatrolMonster){
    const chance=lifeChance(m);
    if(!chance)return;
    if(game.expedition){
      if(m.eliteId)game.expedition.revision++;
      else if(wildlife.has(m.kind))this.returning.set(m,game.simulationTime+180);
      if(game.expedition.torchStock<game.expedition.torchCapacity && this.random()<.2){
        this.drops.push({...m.center,torch:true,vx:1.75,vy:4.2,age:0,bounced:false});
      }
    }
    // Roll separately from healing, only for owned weapons with room in the pack.
    const capacity=game.maxAmmo;
    const eligible=ammoTypes.filter(kind=>game.owned.has(kind) && game.ammo[kind]<capacity[kind]);
    if(eligible.length && this.random()<.3){
      const ammo=eligible.length===1 ? eligible[0] : eligible[this.random()<.5 ? 0 : 1];
      this.drops.push({...m.center,ammo,vy:4.7,age:0,bounced:false});
    }
    const hp=game.hearts;
    if(hp>1)this.criticalMisses=0;
    if(hp<=0 || hp>=game.maxHearts)return;
    const rolled=this.random()<chance*(hp<game.maxHearts/2 ? 2 : 1);
    if(!rolled){
      if(hp>1)return;
      this.criticalMisses++;
      if(this.criticalMisses<3)return;
    }
    this.criticalMisses=0;
    this.drops.push({...m.center,vy:3.8,age:0,bounced:false});
  }

  step(game:Game,p:Point,dt:number){
    for(const [enemy,due] of this.returning){
      if(game.simulationTime<due || this.nearby(enemy,p))continue;
      this.returning.delete(enemy);
      game.restorePatrol(enemy);
    }
    if(game.hearts>1)this.criticalMisses=0;
    for(let i=this.drops.length-1;i>=0;i--){
      const d=this.drops[i];
      d.age+=dt;
      const dx=p.x-d.x,dy=p.y-d.y,r=Math.hypot(dx,dy);
      if(!d.placed && (d.age>12 || r>25 || d.ammo && !game.owned.has(d.ammo))){
        this.drops.splice(i,1);
        continue;
      }
      if(d.placed && r>25)continue;
      const e=game.expedition;
      const needed=d.torch ? e && e.torchStock<e.torchCapacity :
        d.ammo ? game.ammo[d.ammo]<game.maxAmmo[d.ammo] : game.hearts<game.maxHearts;
      if(d.age>=(d.vx ? .52 : .28) && needed && r<(d.placed ? 1.15 : 2.35) &&
        (r<.01 || !game.physics.castRay(new RAPIER.Ray(d,{x:dx,y:dy}),1,true,fixed))){
        if(r<.52){
          this.drops.splice(i,1);
          if(d.torch && e){
            e.addTorches(1);
            e.revision++;
            this.onTorch?.(d);
          }else if(d.ammo){
            game.ammo[d.ammo]=Math.min(game.maxAmmo[d.ammo],game.ammo[d.ammo]+ammoBundle[d.ammo]);
            this.onAmmo?.(d,d.ammo);
          }else{
            game.hearts=Math.min(game.maxHearts,game.hearts+(d.full ? 1 : .5));
            this.onHeal?.(d,Math.ceil(game.hearts)-1);
          }
        }else{
          const pull=Math.min(1,dt*9/r);
          d.x+=dx*pull;
          d.y+=dy*pull;
          d.vx=0;
          d.vy=0;
        }
        continue;
      }
      if(d.vx){
        const wall=game.physics.castShape(d,0,{x:Math.sign(d.vx),y:0},this.shape,0,Math.abs(d.vx)*dt,false,fixed);
        if(wall)d.vx=0;
        else d.x+=d.vx*dt;
      }
      // Recheck support so a heart falls if the player mines the floor.
      d.vy=Math.max(-10,d.vy-16*dt);
      const dir=Math.sign(d.vy);
      const hit=game.physics.castShape(d,0,{x:0,y:dir},this.shape,0,Math.abs(d.vy)*dt,false,fixed);
      if(!hit)d.y+=d.vy*dt;
      else{
        d.y+=dir*Math.max(0,hit.time_of_impact-.005);
        d.vy=dir<0 && !d.bounced ? 2.45 : 0;
        if(dir<0){d.bounced=true;d.vx=0;}
      }
    }
  }
}
