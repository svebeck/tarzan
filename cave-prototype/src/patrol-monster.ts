import RAPIER from '@dimforge/rapier2d-compat';
import type { Pickup } from './upgrades.ts';
import type { Cave } from './cave.ts';

export type PatrolArea = {x:number;y:number;left:number;right:number;carriedPickup?:Pickup;caveTroll?:boolean};
const STAGGER_SECONDS=.32;
// Recover, plant the feet, then brace against a repeated frontal swing.
const GUARD_SECONDS=.42;
const GUARD_DELAY=STAGGER_SECONDS+.05;
const HIT_FLASH_SECONDS=.13;
const DEFEAT_SECONDS=.44;
export const MONSTER_CRUMBLE_PROGRESS=.50;
export const PATROL_SPIDER_SCALE=.50;
export const SPIDER_BITE_WINDUP=.24;
const STRIKE_WINDOW=.09;
export const SPIDER_BITE_DURATION=.57;
export const TROLL_BASH_WINDUP=.50;
export const TROLL_BASH_DURATION=1.22;
export const CAVE_TROLL_SCALE=.73;
export const SPIDER_BOSS_SCALE=1.40;
export const BOSS_WEB_WINDUP=.48;
export const BOSS_WEB_DURATION=1.65;
const monsters={
  monkey:{hearts:2,speed:1.12,height:1.08,contact:.58,trigger:10,reach:0,attackHeight:0,
    windup:.85,duration:2.55,halfWidth:.51,halfHeight:.58,strikeY:.57,centerY:.57},
  snake:{hearts:2,speed:1.24,height:.76,contact:.57,trigger:1.72,reach:1.45,attackHeight:.85,
    windup:.38,duration:1.36,halfWidth:.58,halfHeight:.42,strikeY:.43,centerY:.43},
  piranha:{hearts:1,speed:2.18,height:.54,contact:0,trigger:1.35,reach:.87,attackHeight:.54,
    windup:.23,duration:1.03,halfWidth:.45,halfHeight:.28,strikeY:.27,centerY:.27},
  crocodile:{hearts:3,speed:1.24,height:1.18,contact:0,trigger:2.44,reach:2.03,attackHeight:1.08,
    windup:.44,duration:1.68,halfWidth:1.44,halfHeight:.39,strikeY:.42,centerY:.42},
  wolf:{hearts:2,speed:2.55,height:.82,contact:.83,trigger:2.45,reach:1.04,attackHeight:.78,
    windup:.33,duration:1.14,halfWidth:.82,halfHeight:.47,strikeY:.52,centerY:.49},
  bandit:{hearts:3,speed:1.55,height:1.34,contact:.68,trigger:1.87,reach:1.66,attackHeight:1.22,
    windup:.39,duration:1.08,halfWidth:.44,halfHeight:.76,strikeY:.82,centerY:.81},
  wizard:{hearts:6,speed:0,height:2.18,contact:.8,trigger:10,reach:0,attackHeight:0,
    windup:.72,duration:1.88,halfWidth:.64,halfHeight:1.18,strikeY:1.18,centerY:1.18},
  spider:{hearts:2,speed:1.6,height:.61,contact:.70,trigger:.70,reach:.77,attackHeight:.61,
    windup:SPIDER_BITE_WINDUP,duration:SPIDER_BITE_DURATION,halfWidth:.70,halfHeight:.35,strikeY:.43,centerY:.32},
  troll:{hearts:3,speed:1.15,height:1.22,contact:.79,trigger:2.05,reach:1.85,attackHeight:1.13,
    windup:TROLL_BASH_WINDUP,duration:TROLL_BASH_DURATION,halfWidth:.55,halfHeight:.78,strikeY:.83,centerY:.83},
  webSpider:{hearts:6,speed:1.4,height:1.16,contact:1.02,trigger:8.2,reach:0,attackHeight:0,
    windup:BOSS_WEB_WINDUP,duration:BOSS_WEB_DURATION,halfWidth:1.28,halfHeight:1.03,strikeY:1.17,centerY:1.15},
};
const caveTrollRules={...monsters.troll,hearts:2,speed:1.28,height:.89,contact:.58,trigger:1.50,reach:1.35,
  attackHeight:.83,halfWidth:.40,halfHeight:.57,strikeY:.61,centerY:.61};
const TOOL_REACH=1.3;
const TOOL_SWING_ANGLE=Math.acos(.67);
const KNOCKBACK={
  shovel:{speed:1.9,lift:1.3},
  pickaxe:{speed:3.1,lift:2.4},
  drill:{speed:4.2,lift:1.65},
  snowball:{speed:2.2,lift:1.25},
};
export type MonsterAttack = keyof typeof KNOCKBACK;
export type MonsterWeapon = Exclude<MonsterAttack,'snowball'>;

export class PatrolMonster {
  x:number;
  y:number;
  facing=-1;
  hearts:number;
  stride=0;
  stagger=0;
  defeat=0;
  justCrumbled=false;
  carriedPickup:Pickup|undefined;
  private attackElapsed:number|null=null;
  private attackSpent=false;
  private guardTimer=0;
  private counter=false;
  private blockedTime=0;
  private defeatTime=0;
  private vx=0;
  private vy=0;
  private readonly hurtbox:RAPIER.Cuboid;
  private readonly area:PatrolArea;
  readonly kind:keyof typeof monsters;
  readonly rules:(typeof monsters)[keyof typeof monsters];
  readonly caveTroll:boolean;

  constructor(kind:keyof typeof monsters,area:PatrolArea) {
    this.kind=kind;
    this.area=area;
    this.caveTroll=kind==='troll' && area.caveTroll===true;
    this.rules=this.caveTroll ? caveTrollRules : monsters[kind];
    this.hurtbox=new RAPIER.Cuboid(this.rules.halfWidth,this.rules.halfHeight);
    this.hearts=this.rules.hearts;
    this.carriedPickup=area.carriedPickup;
    this.x=area.x;
    this.y=area.y;
  }

  get center() { return {x:this.x,y:this.y+this.rules.centerY}; }
  get ready() { return this.hearts>0 && this.stagger===0; }
  get guarding() { return this.guardTimer>0 && this.guardTimer<=GUARD_SECONDS; }
  get canAttack() { return this.ready && !this.guardTimer && this.attackElapsed===null; }
  get countering() { return this.counter && this.attackElapsed!==null; }
  get blockFlash() { return this.blockedTime/.13; }
  get guardPose() {
    if(!this.guarding) return this.blockFlash;
    return Math.min(1,(GUARD_SECONDS-this.guardTimer)/.07,this.guardTimer/.07);
  }
  get attackRate() {
    return this.countering ? (this.kind==='spider' ? 1 : 1.65) : 1;
  }
  get attackTime() { return this.attackElapsed; }
  get visible() { return this.hearts>0 || this.defeat<1; }
  get collapse() { return Math.min(1,this.defeatTime/.30); }
  get hitFlash() { return Math.max(0,1-(STAGGER_SECONDS-this.stagger)/HIT_FLASH_SECONDS); }

  strikePoint(world:RAPIER.World,origin:RAPIER.Vector,direction:RAPIER.Vector) {
    if(Math.hypot(direction.x,direction.y)<.001) return null;
    const {halfWidth,halfHeight,strikeY}=this.rules;
    const center={x:this.x,y:this.y+strikeY};
    const x=center.x-origin.x,y=center.y-origin.y;
    const nearX=Math.sign(x)*Math.max(0,Math.abs(x)-halfWidth);
    const nearY=Math.sign(y)*Math.max(0,Math.abs(y)-halfHeight);
    if(Math.hypot(nearX,nearY)>TOOL_REACH) return null;

    const aim=Math.atan2(direction.y,direction.x);
    const toward=(x:number,y:number)=>{
      const angle=Math.atan2(direction.x*y-direction.y*x,direction.x*x+direction.y*y);
      return aim+Math.max(-TOOL_SWING_ANGLE,Math.min(TOOL_SWING_ANGLE,angle));
    };
    // Check terrain along each path to the near side of the monster.
    for(const angle of [aim,toward(x,y),toward(nearX,nearY)]) {
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const ray=new RAPIER.Ray(origin,{x:dx,y:dy});
      const distance=this.hurtbox.castRay(ray,center,0,TOOL_REACH,true);
      if(distance>=0 && !world.castRay(ray,distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED))
        return {x:origin.x+dx*distance,y:origin.y+dy*distance};
    }
    return null;
  }

  projectileHit(shape:RAPIER.Shape,origin:RAPIER.Vector,velocity:RAPIER.Vector,limit:number) {
    const center={x:this.x,y:this.y+this.rules.strikeY};
    return shape.castShape(origin,0,velocity,this.hurtbox,center,0,{x:0,y:0},0,limit,true)?.time_of_impact;
  }

  hit(direction:number,weapon:MonsterAttack) {
    if(!this.hearts || (weapon!=='snowball' && !this.ready)) return false;
    const melee=weapon==='pickaxe' || weapon==='shovel';
    const frontal=direction===-this.facing;
    // A counter commits to its direction. A rear strike can still interrupt it.
    if(melee && frontal && this.counter && this.attackElapsed!==null && this.attackElapsed<this.rules.windup) return false;
    const blocked=melee && frontal && this.guarding;
    const {speed,lift}=KNOCKBACK[weapon];
    const damage=blocked ? .5 : this.kind==='troll' && weapon==='drill' ? 2 : 1;
    this.hearts=Math.max(0,this.hearts-damage);
    this.guardTimer=0;
    this.blockedTime=blocked ? .13 : 0;
    if(blocked && this.hearts>0) {
      this.beginAttack(this.facing,true);
      return true;
    }
    this.attackElapsed=null;
    if(this.hearts && melee) {
      this.facing=-direction;
      this.guardTimer=GUARD_DELAY+GUARD_SECONDS;
    }
    this.stagger=STAGGER_SECONDS;
    const weight=this.kind==='webSpider' || this.kind==='wizard' ? .34 : this.kind==='troll' ? .68 : 1;
    this.vx=direction*speed*weight*1.22;
    this.vy=lift*weight;
    return true;
  }

  beginAttack(towardPlayer:number,counter=false) {
    if(!this.canAttack) return;
    this.facing=towardPlayer;
    this.counter=counter;
    this.attackElapsed=0;
    this.attackSpent=false;
  }

  strike() {
    const time=this.attackElapsed;
    if(this.attackSpent || time===null || time<this.rules.windup || time>=this.rules.windup+STRIKE_WINDOW) return false;
    this.attackSpent=true;
    return true;
  }

  step(world:RAPIER.World,dt:number,cave?:Cave) {
    this.justCrumbled=false;
    if(!this.visible) return;
    const terrain=RAPIER.QueryFilterFlags.ONLY_FIXED;
    const floorAt=(x:number,y:number,distance:number)=>
      world.castRayAndGetNormal(new RAPIER.Ray({x,y},{x:0,y:-1}),distance,true,terrain);
    const swimmer=this.kind==='piranha' || this.kind==='crocodile';
    const surface=swimmer && cave ? cave.waterSurfaceAt(this.x,this.y+.1) : -1;
    const supported=(x:number)=>{
      if(surface>=0) return cave!.isWaterAt(x,this.y+.1);
      const ground=floorAt(x,this.y+.48,1);
      return ground && ground.normal.y>.65;
    };
    this.stagger=Math.max(0,this.stagger-dt);
    this.guardTimer=Math.max(0,this.guardTimer-dt);
    this.blockedTime=Math.max(0,this.blockedTime-dt);
    if(this.attackElapsed!==null) {
      this.attackElapsed+=dt*this.attackRate;
      if(this.attackElapsed>=this.rules.duration) this.attackElapsed=null;
    }
    if((this.kind==='wizard' || this.kind==='monkey' && this.attackElapsed!==null ||
        this.kind==='piranha' && surface<0) && this.ready) {
      // Plant ranged attackers while casting or throwing. Stranded fish stop swimming.
      this.vx=0;
    } else if(this.attackElapsed!==null) {
      // Accelerate into the impact and stop on the planted front foot.
      // The web boss only needs a small step to launch its shot.
      const duration=this.kind==='spider' ? .14 : .19;
      const phase=1+(this.attackElapsed-this.rules.windup-.035)/duration;
      const travel=this.kind==='webSpider' ? .16 : this.kind==='wolf' ? 1.58 : this.kind==='piranha' ? .68 :
        this.countering ? (this.kind==='spider' ? 1.06 : .68) : .37;
      this.vx=phase>0 && phase<1 ? this.facing*travel*this.attackRate*Math.sin(phase*Math.PI)*Math.PI/(2*duration) : 0;
      if(this.vx) {
        const ahead=this.x+this.vx*dt;
        if(!supported(ahead) || (ahead<this.area.left && this.vx<0) ||
          (ahead>this.area.right && this.vx>0)) this.vx=0;
      }
    } else if(this.guardTimer>0 && this.ready) {
      this.vx=0;
    } else if(this.ready) {
      const ahead=this.x+this.facing*.36;
      if((ahead<this.area.left && this.facing<0) || (ahead>this.area.right && this.facing>0) ||
        !supported(ahead))
        this.facing*=-1;
      this.vx=this.facing*this.rules.speed;
    } else {
      this.vx*=Math.exp(-dt*5);
    }
    const distance=Math.abs(this.vx)*dt;
    const wall=distance>0 && world.castRay(new RAPIER.Ray(this.center,{x:Math.sign(this.vx),y:0}),distance+.31,true,terrain);
    if(!wall) {
      this.x+=this.vx*dt;
      this.stride+=distance*12;
    } else if(this.canAttack) this.facing*=-1;
    if(this.hearts && surface>=0) {
      const depth=this.kind==='crocodile' ? .5 : 1.2+.22*Math.sin(this.stride*.19);
      this.y+=(surface-depth-this.y)*Math.min(1,dt*9);
      this.vy=0;
      return;
    }
    this.vy-=22*dt;
    const floor=floorAt(this.x,this.y+.48,.53+Math.max(0,-this.vy*dt));
    const landed=this.vy<=0 && floor && floor.normal.y>.65;
    if(landed) {
      this.y+=.48-floor.timeOfImpact;
      this.vy=0;
    } else {
      this.y+=this.vy*dt;
    }
    if(!this.hearts) {
      this.defeatTime+=dt;
      if(landed || this.defeat>0 || this.defeatTime>=1.25) {
        const before=this.defeat;
        this.defeat=Math.min(1,this.defeat+dt/DEFEAT_SECONDS);
        this.justCrumbled=before<MONSTER_CRUMBLE_PROGRESS && this.defeat>=MONSTER_CRUMBLE_PROGRESS;
      }
    }
  }
}
