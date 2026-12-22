import RAPIER from '@dimforge/rapier2d-compat';
import type { Pickup } from './upgrades.ts';
import { Material, type Cave } from './cave.ts';
import { Cannon } from './cannon.ts';
import { CaptainArsenal } from './captain.ts';
import { CeilingAmbush, type Roost } from './ceiling.ts';
import { FallingIcicle } from './icicles.ts';

export type WorldBoss='bear'|'serpent'|'captain'|'pharaoh';
export type PatrolArea = {king?:boolean;boss?:WorldBoss;summon?:boolean;bowGun?:boolean;mortar?:boolean;x:number;y:number;left:number;right:number;carriedPickup?:Pickup;caveTroll?:boolean;icicle?:boolean};
const STAGGER_SECONDS=.32;
// Recover, plant the feet, then brace against a repeated frontal swing.
const GUARD_SECONDS=.42;
const GUARD_DELAY=.05;
const HIT_FLASH_SECONDS=.13;
const DEFEAT_SECONDS=.44;
const FADE_START=.50;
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
const overhead={
  move:'overhead',hearts:3,speed:1.72,height:1.46,contact:.68,trigger:2.35,reach:1.94,attackHeight:1.46,
  windup:.66,duration:1.68,halfWidth:.48,halfHeight:.8,strikeY:.82,centerY:.81,travel:.78,drive:.22
} as const;
const stab={
  ...overhead,move:'stab',reach:2.24,attackHeight:1.22,windup:.42,duration:1.23,travel:1.03,drive:.16
} as const;
const monsters={
  bear:{hearts:3,speed:1.15,height:1.05,contact:.84,trigger:4.7,reach:1.45,attackHeight:1.05,
    windup:.72,duration:2.1,halfWidth:1,halfHeight:.77,strikeY:.8,centerY:.8},
  ram:{hearts:2,speed:1.45,height:1.04,contact:.76,trigger:7.8,reach:1.18,attackHeight:1.04,
    windup:.86,duration:2.55,halfWidth:.89,halfHeight:.68,strikeY:.72,centerY:.68},
  gnome:{hearts:1,speed:0,height:1.55,contact:0,trigger:7,reach:0,attackHeight:0,
    windup:1.5,duration:3.3,halfWidth:.42,halfHeight:.63,strikeY:.87,centerY:.87},
  yeti:{hearts:6,speed:0,height:4,contact:0,trigger:13,reach:3.25,attackHeight:5.25,
    windup:.85,duration:2.5,halfWidth:1.55,halfHeight:2.15,strikeY:2.18,centerY:2.2},
  swordsman:{hearts:2,speed:1.55,height:1.53,contact:.66,trigger:2.1,reach:1.75,attackHeight:1.29,
    windup:.41,duration:1.25,halfWidth:.47,halfHeight:.81,strikeY:.82,centerY:.82},
  knight:{hearts:4,speed:1.28,height:1.92,contact:.78,trigger:2.68,reach:2.32,attackHeight:1.72,
    windup:.66,duration:1.74,halfWidth:.58,halfHeight:.98,strikeY:1,centerY:1},
  axeman:{hearts:3,speed:1.05,height:1.58,contact:.7,trigger:2.32,reach:1.98,attackHeight:1.58,
    windup:.74,duration:1.86,halfWidth:.51,halfHeight:.83,strikeY:.83,centerY:.83},
  archer:{hearts:2,speed:0,height:1.5,contact:.64,trigger:7.6,reach:0,attackHeight:0,
    windup:.81,duration:2.28,halfWidth:.46,halfHeight:.81,strikeY:.82,centerY:.82},
  vampire:{hearts:2,speed:1.65,height:1.55,contact:.67,trigger:2.58,reach:1.36,attackHeight:1.39,
    windup:.56,duration:1.74,halfWidth:.5,halfHeight:.83,strikeY:.83,centerY:.83},
  scorpion:{hearts:2,speed:2.08,height:.95,contact:.78,trigger:2.38,reach:1.88,attackHeight:1.12,
    windup:.51,duration:1.62,halfWidth:.88,halfHeight:.53,strikeY:.51,centerY:.45},
  cactus:{hearts:2,speed:0,height:1.39,contact:.7,trigger:1.8,reach:1.68,attackHeight:1.14,
    windup:.46,duration:1.45,halfWidth:.52,halfHeight:.72,strikeY:.72,centerY:.72},
  mummy:{hearts:2,speed:1.15,height:1.56,contact:.65,trigger:2.18,reach:1.4,attackHeight:1.28,
    windup:.64,duration:1.65,halfWidth:.46,halfHeight:.84,strikeY:.85,centerY:.85},
  bat:{hearts:1,speed:0,height:.64,contact:0,trigger:6,reach:.64,attackHeight:.62,
    windup:.34,duration:1,halfWidth:.52,halfHeight:.36,strikeY:.33,centerY:.33},
  crab:{hearts:2,speed:1.04,height:1,contact:.94,trigger:2.08,reach:1.86,attackHeight:1.02,
    windup:.5,duration:1.57,halfWidth:.89,halfHeight:.53,strikeY:.55,centerY:.55},
  pirate:overhead,
  gunner:{hearts:2,speed:0,height:1.45,contact:.84,trigger:10,reach:0,attackHeight:0,
    windup:.88,duration:2.94,halfWidth:.72,halfHeight:.8,strikeY:.8,centerY:.81},
  monkey:{hearts:2,speed:1.12,height:1.08,contact:.58,trigger:10,reach:0,attackHeight:0,
    windup:.85,duration:2.55,halfWidth:.51,halfHeight:.58,strikeY:.57,centerY:.57},
  snake:{hearts:2,speed:1.24,height:.76,contact:.57,trigger:1.72,reach:1.45,attackHeight:.85,
    windup:.38,duration:1.36,halfWidth:.58,halfHeight:.42,strikeY:.43,centerY:.43},
  shark:{hearts:2,speed:1.8,height:.88,contact:0,trigger:2.85,reach:1.51,attackHeight:.85,
    windup:.54,duration:1.72,halfWidth:1.04,halfHeight:.45,strikeY:.45,centerY:.45},
  piranha:{hearts:1,speed:2.18,height:.54,contact:0,trigger:1.35,reach:.87,attackHeight:.54,
    windup:.23,duration:1.03,halfWidth:.45,halfHeight:.28,strikeY:.27,centerY:.27},
  crocodile:{hearts:3,speed:1.24,height:1.18,contact:0,trigger:2.44,reach:2.03,attackHeight:1.08,
    windup:.44,duration:1.68,halfWidth:1.44,halfHeight:.39,strikeY:.42,centerY:.42},
  wolf:{hearts:2,speed:2.55,height:.82,contact:.83,trigger:2.45,reach:1.04,attackHeight:.78,
    windup:.33,duration:1.14,halfWidth:.82,halfHeight:.47,strikeY:.52,centerY:.49},
  bandit:{hearts:3,speed:1.55,height:1.34,contact:.68,trigger:2.20,reach:1.92,attackHeight:1.22,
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
  grapple:{speed:1.5,lift:.9},
};
export type MonsterAttack = keyof typeof KNOCKBACK;
export type MonsterWeapon = Exclude<MonsterAttack,'snowball'|'grapple'>;

const bosses={
  bear:{...monsters.wolf,hearts:10,speed:2.1,height:1.75,contact:1.12,trigger:12,reach:2.12,attackHeight:1.42,
    windup:.72,duration:3.18,halfWidth:1.25,halfHeight:.88,strikeY:.93,centerY:.95},
  serpent:{...monsters.snake,hearts:9,speed:3.3,height:1.75,contact:.84,trigger:7,reach:1.54,attackHeight:1.38,
    windup:.53,duration:2.85,halfWidth:.85,halfHeight:.9,strikeY:.92,centerY:.95},
  pharaoh:{...monsters.mummy,hearts:10,speed:1.45,height:2.6,contact:.85,trigger:2.6,reach:2.1,attackHeight:2,
    halfWidth:.72,halfHeight:1.34,strikeY:1.32,centerY:1.34},
  captain:{...overhead,hearts:11,speed:2.3,height:3.35,contact:1.05,trigger:3.2,reach:3.15,attackHeight:2.45,
    halfWidth:.88,halfHeight:1.64,strikeY:1.42,centerY:1.66}
};
const kingRules={...monsters.knight,hearts:14,speed:1.55,height:2.55,halfWidth:1,halfHeight:1.18,
  centerY:1.26,strikeY:1.24,trigger:3.3,reach:2.95,attackHeight:2.25,windup:.64};
const captainStab={...bosses.captain,windup:stab.windup,duration:stab.duration,reach:3.85,attackHeight:1.85};

type MonsterRules=(typeof monsters)[keyof typeof monsters];

export class PatrolMonster {
  x:number;
  y:number;
  facing=-1;
  hearts:number;
  stride=0;
  stagger=0;
  private staggerDuration=STAGGER_SECONDS;
  private startStagger(duration=STAGGER_SECONDS){
    this.stagger=this.staggerDuration=duration;
  }
  defeat=0;
  justFading=false;
  carriedPickup:Pickup|undefined;
  private attackElapsed:number|null=null;
  private attackSpent=false;
  private biteTravel=0;
  private guardTimer=0;
  private counter=false;
  private blockedTime=0;
  private defeatTime=0;
  private vx=0;
  private vy=0;
  private readonly hurtbox:RAPIER.Cuboid;
  private readonly area:PatrolArea;
  readonly kind:keyof typeof monsters;
  private nextStab=false;
  private drillHits=0;
  dive=0;
  get exposed() {
    return this.boss==='serpent' && this.attackElapsed!==null && this.attackElapsed>=this.rules.windup+this.rush;
  }
  private sabreMove:typeof overhead | typeof stab=overhead;
  get sabre() { return this.kind==='pirate' ? this.sabreMove : undefined; }
  get king() { return this.area.king===true; }
  get boss() {return this.area.boss;}
  get summoned() {return !!this.area.summon;}
  get arenaLeft() {return this.area.left;}
  get rush() {return this.boss==='bear' ? 1.04 : this.boss==='serpent' ? .64 :
    this.kind==='ram' ? .72 : this.kind==='bear' ? .32 : 0;}
  private standard:MonsterRules;
  private thrust?:MonsterRules;
  private expedition=false;
  get rules() {return this.thrust && this.sabreMove===stab ? this.thrust : this.standard;}

  // Bind both sabre stances once. Switching moves and resetting an arena
  // must keep the same health cap without changing shared Story stats.
  setExpeditionHealth(hearts:number){
    this.expedition=true;
    this.standard={...this.standard,hearts};
    if(this.thrust)this.thrust={...this.thrust,hearts};
    if(this.hearts)this.hearts=hearts;
  }
  readonly caveTroll:boolean;
  readonly cannon?:Cannon;
  lureX?:number;
  readonly arsenal?:CaptainArsenal;
  ceiling?:CeilingAmbush;
  readonly icicle?:FallingIcicle;
  inSnow=false;
  get concealed() {
    return this.kind==='gnome' && this.inSnow && this.hearts>0 &&
      (this.attackElapsed===null || this.attackElapsed<.12 || this.attackElapsed>2.12);
  }

  static fromRoof(home:Roost) {
    const {x,roof,kind}=home;
    return new PatrolMonster(kind,{x,y:roof-1,left:x-3.5,right:x+3.5},home);
  }

  constructor(kind:keyof typeof monsters,area:PatrolArea,roost?:Roost) {
    this.kind=kind;
    if(roost)this.ceiling=new CeilingAmbush(roost);
    else if(kind==='bat')this.ceiling=new CeilingAmbush({kind,x:area.x,roof:area.y+1},area);
    if(kind==='gunner') this.cannon=new Cannon(area.bowGun,area.mortar);
    if(area.boss==='captain') this.arsenal=new CaptainArsenal();
    this.area=area;
    this.caveTroll=kind==='troll' && area.caveTroll===true;
    this.standard=this.king ? kingRules : area.boss ? bosses[area.boss] : this.caveTroll ? caveTrollRules : monsters[kind];
    if(kind==='pirate')this.thrust=area.boss==='captain' ? captainStab : stab;
    this.hurtbox=new RAPIER.Cuboid(this.rules.halfWidth,this.rules.halfHeight);
    this.hearts=this.rules.hearts;
    this.carriedPickup=area.carriedPickup;
    this.x=area.x;
    this.y=area.y;
    if(kind==='bat' && area.icicle) this.icicle=new FallingIcicle({x:this.x,y:this.y,length:1.3},this);
    this.inSnow=kind==='gnome';
    if(this.summoned) this.setSummoned(false);
  }

  get center() { return {x:this.x,y:this.y+this.rules.centerY}; }
  get fish() { return this.kind==='piranha' || this.kind==='shark'; }
  get ready() { return this.hearts>0 && this.stagger===0; }
  get guarding() { return this.guardTimer>0 && this.guardTimer<=GUARD_SECONDS; }
  get canAttack() { return this.ready && !this.guardTimer && this.attackElapsed===null && !this.arsenal?.aiming; }
  get countering() { return this.counter && this.attackElapsed!==null; }
  get blockFlash() { return Math.min(1,this.blockedTime/.13); }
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
  get fade() {
    const t=Math.max(0,(this.defeat-FADE_START)/(1-FADE_START));
    return t*t*(3-2*t);
  }
  get hitFlash() { return Math.max(0,1-(this.staggerDuration-this.stagger)/HIT_FLASH_SECONDS); }

  setSummoned(active:boolean) {
    this.hearts=active ? this.rules.hearts : 0;
    this.defeat=active ? 0 : 1;
    this.defeatTime=0;
    if(active) {
      this.resetBoss();
      this.stagger=.28;
    }
  }

  resetBoss() {
    this.arsenal?.clear();
    // A won fight stays won even if the player dies on the way to the portal.
    if(!this.hearts) return;
    this.hearts=this.rules.hearts;
    this.drillHits=this.dive=0;
    this.x=this.area.x;
    this.y=this.area.y;
    this.facing=-1;
    this.vx=this.vy=this.stride=this.stagger=0;
    this.attackElapsed=null;
    this.attackSpent=this.counter=false;
    this.guardTimer=this.blockedTime=0;
  }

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

  private damage(weapon:MonsterAttack,enhanced:boolean) {
    if(this.kind==='yeti'){
      if(!this.expedition)return weapon==='snowball' ? 1 : .5;
      if(weapon==='snowball')return 2;
      if(weapon==='grapple')return enhanced ? 1.5 : 1;
      return .5;
    }
    const weakSpot=this.boss==='bear' || this.boss==='serpent';
    if(weapon==='grapple')return (weakSpot ? 1 : .5)+(enhanced ? .5 : 0);
    if(weapon==='pickaxe'){
      if(this.expedition)return enhanced ? 3 : weakSpot ? 2 : 1.5;
      return weakSpot ? 2 : enhanced ? 1.5 : 1;
    }
    if(weapon==='drill'){
      if(this.expedition)return enhanced ? 2.5 : 2;
      if(this.kind==='troll')return 2;
    }
    return weapon==='shovel' && enhanced && this.expedition ? 1.5 : 1;
  }

  hit(direction:number,weapon:MonsterAttack,enhanced=false) {
    if(!this.hearts || this.concealed || (weapon!=='snowball' && weapon!=='grapple' && !this.ready)) return false;
    const damage=this.damage(weapon,enhanced);
    if(this.boss==='serpent') {
      // The plated snout deflects even the grapple until the lunge is over.
      if(this.dive) return false;
      if(!this.exposed) {this.blockedTime=.16;return true;}
      if(!this.ready) return false;
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger();
      if(!this.hearts)this.attackElapsed=null;
      return true;
    }
    if(this.boss==='bear') {
      // Neither a blocked hit nor a rear hit turns the bear mid-charge.
      if(direction!==this.facing) {
        this.blockedTime=.16;
        return true;
      }
      if(!this.ready) return false;
      this.blockedTime=0;
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger();
      if(!this.hearts) this.attackElapsed=null;
      return true;
    }
    // A committed mace slam cannot be stun-locked with the hook or drill.
    if(this.king && this.attackElapsed!==null){
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger();
      if(!this.hearts)this.attackElapsed=null;
      return true;
    }
    if(this.boss==='pharaoh' && weapon==='drill') {
      if(this.counter && this.attackElapsed!==null) return false;
      if(++this.drillHits===3) {
        this.drillHits=0;
        this.attackElapsed=null;
        this.guardTimer=0;
        this.blockedTime=.3;
        this.beginAttack(-direction,true);
        return true;
      }
    }
    if(this.kind==='yeti') {
      // Thick fur absorbs close blows. Hits flash without cancelling the throw.
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger();
      return true;
    }
    if(this.arsenal && weapon==='grapple' && this.attackElapsed===null && this.arsenal.catchHook()) {
      this.blockedTime=.25;
      return true;
    }
    const melee=weapon==='pickaxe' || weapon==='shovel';
    const frontal=direction===-this.facing;
    // A counter commits to its direction. A rear strike can still interrupt it.
    if(melee && frontal && this.counter && this.attackElapsed!==null && this.attackElapsed<this.rules.windup) return false;
    const blocked=melee && frontal && this.guarding;
    const {speed,lift}=KNOCKBACK[weapon];
    this.hearts=Math.max(0,this.hearts-(blocked ? .5 : damage));
    if(this.arsenal) {
      if(!this.hearts)this.arsenal.clear();
      // Grapples still chip away health, but can't cancel every ranged attack.
      else if(this.arsenal.aiming && weapon==='grapple') {
        this.startStagger();
        return true;
      } else this.arsenal.interrupt();
    }
    this.guardTimer=0;
    this.blockedTime=blocked ? .13 : 0;
    if(blocked && this.hearts>0) {
      this.beginAttack(this.facing,true);
      return true;
    }
    this.attackElapsed=null;
    this.ceiling=undefined;
    const heavyGuard=this.expedition && this.kind==='knight';
    const stun=enhanced && weapon==='shovel' && !this.boss && !this.king && this.kind!=='wizard' && this.kind!=='webSpider';
    this.startStagger(stun ? .6 : STAGGER_SECONDS);
    if(this.hearts && melee) {
      this.facing=-direction;
      this.guardTimer=this.stagger+(this.king || heavyGuard ? 0 : GUARD_DELAY)+GUARD_SECONDS;
    }
    const weight=this.boss || this.king ? .2 : heavyGuard ? .4 : this.kind==='webSpider' || this.kind==='wizard' || this.kind==='gunner' ? .34 :
      this.kind==='troll' || this.kind==='crab' || this.kind==='shark' ? .68 : 1;
    this.vx=direction*speed*weight*1.22;
    this.vy=lift*weight;
    return true;
  }

  beginAttack(towardPlayer:number,counter=false,distance=Infinity) {
    if(!this.canAttack) return;
    // Commit at windup so the animation and hit test always use the same move.
    if(this.kind==='pirate') {
      this.sabreMove=counter || this.nextStab ? stab : overhead;
      this.nextStab=this.sabreMove===overhead;
    }
    // Aim the snout at the swimmer's initial position. A point-blank
    // attack should snap in place, and the player can dodge after windup.
    if(this.kind==='shark') this.biteTravel=Math.min(1.42,Math.max(0,distance-.95));
    this.facing=towardPlayer;
    this.counter=counter;
    this.attackElapsed=0;
    this.attackSpent=false;
  }

  strike() {
    const time=this.attackElapsed;
    if(this.attackSpent || time===null || time<this.rules.windup || time>=this.rules.windup+(this.rush || STRIKE_WINDOW)) return false;
    this.attackSpent=true;
    return true;
  }

  step(world:RAPIER.World,dt:number,cave?:Cave,player?:RAPIER.Vector) {
    this.justFading=false;
    if(!this.visible) return;
    if(this.boss==='serpent' && this.hearts && player) {
      // Pin the breach point before surfacing so a runner can evade it.
      if(this.dive>0) {
        this.dive=Math.max(0,this.dive-dt);
        if(!this.dive)this.beginAttack(Math.sign(player.x-this.x)||this.facing);
        return;
      }
      if(this.canAttack && player.x>=this.area.left-5 && Math.abs(player.x-this.x)>this.rules.trigger) {
        this.x=Math.min(this.area.right-1,Math.max(this.area.left+1,player.x));
        this.y=this.area.y;
        this.vx=this.vy=0;
        this.dive=.85;
        return;
      }
    }
    const terrain=RAPIER.QueryFilterFlags.ONLY_FIXED;
    if(this.ceiling && cave) {
      if(this.ceiling.step(this,world,cave,dt,player)) return;
      this.ceiling=undefined;
    }
    const floorAt=(x:number,y:number,distance:number)=>
      world.castRayAndGetNormal(new RAPIER.Ray({x,y},{x:0,y:-1}),distance,true,terrain);
    const swimmer=this.fish || this.kind==='crocodile';
    const surface=swimmer && cave ? cave.waterSurfaceAt(this.x,this.y+.1) : -1;
    const supported=(x:number)=>{
      if(surface>=0) return cave!.isWaterAt(x,this.y+.1);
      const ground=floorAt(x,this.y+.48,1);
      return ground && ground.normal.y>.65;
    };
    this.stagger=Math.max(0,this.stagger-dt);
    if(this.kind==='yeti' && this.hearts) return;
    this.guardTimer=Math.max(0,this.guardTimer-dt);
    this.blockedTime=Math.max(0,this.blockedTime-dt);
    if(this.attackElapsed!==null) {
      this.attackElapsed+=dt*this.attackRate;
      // Avoid delaying a throw by a tick when 90 steps add up to 1.4999999999999996.
      if(Math.abs(this.attackElapsed-this.rules.windup)<1e-10)this.attackElapsed=this.rules.windup;
      if(this.attackElapsed>=this.rules.duration) this.attackElapsed=null;
    }
    // Stay out of the blast, but keep the sabre available if rushed.
    if(this.arsenal?.holdingGround && this.attackElapsed===null) {
      this.vx=0;
    } else if((this.kind==='cactus' || this.kind==='gnome') && this.hearts) {
      // The roots stay planted during a punch, but dug-out sand still drops the plant.
      this.vx=0;
      this.vy=Math.min(0,this.vy);
    } else if((this.kind==='wizard' || this.kind==='gunner' || this.kind==='archer' || this.kind==='monkey' && this.attackElapsed!==null ||
        this.fish && surface<0) && this.ready) {
      // Plant ranged attackers while casting or throwing. Stranded fish stop swimming.
      this.vx=0;
    } else if(this.rush && this.attackElapsed!==null) {
      const t=this.attackElapsed-this.rules.windup;
      this.vx=t>=0 && t<this.rush ? this.facing*(this.boss==='bear'?14:11) : 0;
      const next=this.x+this.vx*dt;
      if(next<this.area.left || next>this.area.right || !supported(next)) this.vx=0;
      if(this.boss==='bear' && this.vx && cave) {
        const x=Math.floor(next+this.facing*1.35),y=Math.floor(this.y+.2);
        if(cave.solid[x+y*cave.width]===Material.Wood) cave.openGate(x,y,3);
      }
    } else if(this.attackElapsed!==null) {
      // Accelerate into the impact and stop on the planted front foot.
      // The web boss only needs a small step to launch its shot.
      const duration=this.sabre?.drive ?? (this.kind==='spider' ? .14 : this.kind==='shark' ? .26 : .19);
      const phase=1+(this.attackElapsed-this.rules.windup-.035)/duration;
      const travel=this.kind==='scorpion' ? .64 : this.kind==='vampire' ? 1.32 : this.kind==='knight' ? .82 : this.kind==='axeman' ? .65 :
        this.kind==='webSpider' ? .16 : this.kind==='wolf' ? 1.58 : this.kind==='mummy' ? .82 : this.kind==='piranha' ? .68 :
        this.kind==='shark' ? this.biteTravel : this.sabre ? this.sabre.travel : this.countering ? (this.kind==='spider' ? 1.06 : .68) : .37;
      this.vx=phase>0 && phase<1 ? this.facing*travel*this.attackRate*Math.sin(phase*Math.PI)*Math.PI/(2*duration) : 0;
      if(this.vx) {
        const ahead=this.x+this.vx*dt;
        // Allow one sword lunge beyond the patrol, but never over a ledge.
        const margin=this.sabre ? stab.travel : 0;
        if(!supported(ahead) || (ahead<this.area.left-margin && this.vx<0) ||
          (ahead>this.area.right+margin && this.vx>0)) this.vx=0;
      }
    } else if(this.lureX!==undefined && this.ready) {
      const distance=this.lureX-this.x;
      this.vx=Math.max(-5,Math.min(5,distance*3));
      if(Math.abs(distance)>.1)this.facing=Math.sign(distance);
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
      // Keep shark knockback within the deep channel, away from shallow shelves.
      if(this.kind==='shark' && this.lureX===undefined) this.x=Math.max(this.area.left,Math.min(this.area.right,this.x));
      const targetY=this.kind==='shark' ? this.area.y+.16*Math.sin(this.stride*.15) :
        this.kind==='crocodile' ? surface-.5 : surface-1.2-.22*Math.sin(this.stride*.19);
      this.y+=(targetY-this.y)*Math.min(1,dt*9);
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
    if((this.kind==='gnome' || this.kind==='ram' || this.kind==='bear') && this.hearts)
      this.inSnow=!!landed && cave?.solid[Math.floor(this.x)+Math.floor(this.y-.1)*cave.width]===Material.Snow;
    if(!this.hearts) {
      this.defeatTime+=dt;
      if(landed || this.defeat>0 || this.defeatTime>=1.25) {
        const before=this.defeat;
        this.defeat=Math.min(1,this.defeat+dt/DEFEAT_SECONDS);
        this.justFading=before<FADE_START && this.defeat>=FADE_START;
      }
    }
  }
}
