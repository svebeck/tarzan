import {ArenaTravel,localColumn,arenaFloor} from './mine-arenas.ts';
import {castDuration,type DeepCaster} from './deep-attacks.ts';
import {ART_PIXELS} from './render-scale.ts';
import {bearPose,castLength,hartHeart,dreamerEye,dreamerEyePosition,emberEye,emberhornPose,lanternPose,mawLamp,mothEye,mothEyePosition,rootKingPose,rootMask,type Spell} from './guardian-attacks.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import type { Pickup } from './upgrades.ts';
import { Material, type Cave } from './cave.ts';
import type { NestPhase } from './spider-web.ts';
import { RoyalSlam } from './royal-slam.ts';
import { Cannon } from './cannon.ts';
import { CaptainArsenal } from './captain.ts';
import {IronCentipede} from './iron-centipede.ts';
import {Helmsman} from './helmsman.ts';
import {Locksmith} from './locksmith.ts';
import {Bellwing} from './bellwing.ts';
import {SealGuardian} from './seal-guardian.ts';
import { CeilingAmbush, type Roost } from './ceiling.ts';
import { FallingIcicle } from './icicles.ts';
import { SurfaceCrawl } from './surface-crawl.ts';
import { Gargoyle } from './gargoyle.ts';
import { LavaOrbit } from './lava-orbit.ts';

import { bossId, enemyRules, overhead, stab, type EnemyKind, type MonsterRules, type PatrolArea } from './enemy-catalog.ts';
export { PATROL_SPIDER_SCALE, SPIDER_BITE_WINDUP, SPIDER_BITE_DURATION, TROLL_BASH_WINDUP,
  TROLL_BASH_DURATION, CAVE_TROLL_SCALE, SPIDER_BOSS_SCALE, BOSS_WEB_WINDUP, BOSS_WEB_DURATION,
  type WorldBoss, type PatrolArea } from './enemy-catalog.ts';

export const BEAR_ROAR_AT=.22;
const STAGGER_SECONDS=.32;
// Recover, plant the feet, then brace against a repeated frontal swing.
const GUARD_SECONDS=.42;
const GUARD_DELAY=.05;
const HIT_FLASH_SECONDS=.13;
const DEFEAT_SECONDS=.44;
const FADE_START=.50;
const STRIKE_WINDOW=.09;
const TOOL_REACH=1.3;
const TOOL_SWING_ANGLE=Math.acos(.67);
// One smooth step. Its velocity integrates to the signed distance in tiles.
function stepDrive(t:number,duration:number,travel:number){
  return t>0 && t<duration ? travel*Math.PI/(2*duration)*Math.sin(Math.PI*t/duration) : 0;
}
const KNOCKBACK={
  bow:{speed:2,lift:1},
  bombs:{speed:5,lift:3.5},
  shovel:{speed:1.9,lift:1.3},
  pickaxe:{speed:3.1,lift:2.4},
  drill:{speed:4.2,lift:1.65},
  snowball:{speed:2.2,lift:1.25},
  grapple:{speed:1.5,lift:.9},
};
export type MonsterAttack = keyof typeof KNOCKBACK;
// Ordinary hits, before individual enemy resistances and weak spots.
export function toolDamage(weapon:MonsterAttack,enhanced:boolean,veteran:boolean){
  if(weapon==='pickaxe')return veteran ? enhanced ? 3 : 1.5 : enhanced ? 1.5 : 1;
  if(weapon==='drill' && veteran)return enhanced ? 3.5 : 2;
  if(weapon==='shovel' && enhanced && veteran)return 2.5;
  return 1;
}
export type MonsterWeapon = Exclude<MonsterAttack,'bow'|'bombs'|'snowball'|'grapple'>;

type DamageShape=RAPIER.Shape & {halfExtents:RAPIER.Vector};

// The reach precheck uses the bounds. Actual hits use the pixel contour.
function weakSpotContour({width,height}:{width:number;height:number},pixels:number[]):DamageShape{
  const contour=Float32Array.from(pixels,px=>px/ART_PIXELS);
  return Object.assign(new RAPIER.ConvexPolygon(contour,false),{
    halfExtents:{x:width/(2*ART_PIXELS),y:height/(2*ART_PIXELS)}
  });
}

export class PatrolMonster {
  readonly travel?:ArenaTravel;
  readonly caster?:DeepCaster;
  spell?:Spell;
  private alternate=false;
  private breachNext=false;
  private diveFrom=0;
  diveTo=0;
  get divingProgress(){return 1-this.dive/1.36;}
  get preparingSpell(){return this.alternate && !this.spell;}
  castX=0;
  castY=0;
  nest?:NestPhase;
  readonly centipede?:IronCentipede;
  readonly ghost?:Helmsman;
  readonly guardian?:SealGuardian|Bellwing|Locksmith;
  silkTip=0;
  inverted=false;
  get restingSpider(){return this.nest==='rest' || this.nest==='land';}
  finishWebCast(){
    this.attackElapsed=null;
    this.counter=this.attackSpent=false;
    this.guardTimer=0;
    this.vx=this.vy=0;
  }
  crawler?:SurfaceCrawl;
  private orbit?:LavaOrbit;
  // The cap closes first, then the creature bolts once in a fixed direction.
  private flightTimer=-1;
  get hiding(){return this.kind==='capling' && this.flightTimer>.74;}
  get scurrying(){return this.kind==='capling' && this.flightTimer>0 && !this.hiding && !!this.vx;}
  get bellPulse(){
    const t=this.poseTime%2.6;
    return t<.46 ? t/.46 : 1-(t-.46)/2.14;
  }
  gargoyle?:Gargoyle;
  get contactOnly(){return !!(this.crawler || this.orbit || this.gargoyle || this.hop || this.breach) ||
    this.kind==='jay' || this.kind==='rimebell' || this.kind==='cinderRay' || this.kind==='capling' ||
    this.kind==='eel' || this.kind==='puffer' || this.kind==='thornBeetle' || this.kind==='graveSnail' || this.kind==='eyeSpawn';}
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
  // Sample the phase when winding up. A hit during anticipation must never
  // shorten the current warning or change the attack the player is dodging.
  get bossPhase(){return this.bossId && this.hearts*2<=this.rules.hearts ? 2 : 1;}
  attackPhase=1;
  echoCast=false;
  private nextEcho=false;
  private comboOpener=false;
  commanding=false;
  private rise=0;
  pawSlam=false;
  get slamOpening(){
    return this.pawSlam && this.attackElapsed!==null && this.attackElapsed>=this.rules.windup+.18;
  }
  // Recovery belongs to the committed move. A hit here never cancels the
  // pause or turns it into a faster counterattack.
  get opening():boolean{
    if(this.ghost)return this.ghost.open;
    if(this.guardian)return this.guardian.open;
    if(this.centipede)return this.centipede.open;
    if(this.spell)return this.attackElapsed!==null && this.attackElapsed>=this.rules.windup+castLength[this.spell];
    if(this.caster)return this.attackElapsed!==null &&
      this.attackElapsed>=this.rules.windup+castDuration(this.caster,this.attackPhase===2);
    if(this.area.warden==='beetle' || this.area.warden==='hart')return this.slamOpening || (!this.pawSlam && this.attackElapsed!==null &&
      this.attackElapsed>=this.rules.windup+this.rush+.08);
    if(this.arsenal?.resting || this.slamOpening || this.restingSpider || this.exposed)return true;
    if(this.attackElapsed===null || !this.expedition)return false;
    const after=this.attackElapsed-this.rules.windup;
    if(this.boss==='captain')return after>.25 && !this.arsenal?.holdingGround;
    if(this.boss==='pharaoh' || this.blackKnight)return after>this.rush+.18;
    if(this.echoCast && this.attackPhase===2)return after>.85;
    if(this.king || this.kind==='wizard')return after>.45;
    return false;
  }
  get attackDuration(){
    if(this.spell)return this.rules.windup+castLength[this.spell]+(this.attackPhase===2 ? 1.65 : 2.08);
    if(this.expedition){
      const late=this.attackPhase===2;
      if(this.caster)return this.rules.windup+castDuration(this.caster,late)+(this.caster==='toad' ? late ? 1.42 : 1.72 : late ? 1.95 : 2.4);
      if(this.boss==='serpent')return late ? 3.15 : 3.5;
      if(this.boss==='pharaoh')return late ? 3.2 : 3.6;
      if(this.boss==='captain')return late ? 3.25 : 3.65;
      if(this.kind==='wizard')return late ? 3.45 : 3.9;
      if(this.king)return late ? 3.6 : 4;
      if(this.area.sentry)return this.rules.windup+this.rush+2.35;
      if(this.blackKnight)return this.charging ? 3.45 : 2.6;
    }
    if(this.comboOpener){
      if(this.boss==='bear')return this.rules.windup+this.rush+1.62;
      // Hook counters already accelerate the cast. Stacking both bonuses
      // would make the second web arrive during damage immunity.
      if(this.kind==='webSpider' && !this.countering)return 1.15;
    }
    return this.rules.duration;
  }
  private attackSpent=false;
  private biteTravel=0;
  readonly leap?:{target:number;airborne:boolean;impact:number};
  // Unlike the attacking leapers, these animals never sample a player position.
  readonly breach?:{wait:number;airborne:boolean;surface:number;splash:'in'|'out'|null};
  get breachSpeed(){return this.breach?.airborne ? this.vy : 0;}
  readonly hop?:{wait:number;airborne:boolean;shortPause:boolean};
  private guardTimer=0;
  private regroup=0;
  private get skittish(){return this.kind==='spider' || this.kind==='monkey' || this.kind==='imp';}
  get retreating(){return this.regroup>0 && this.ready && this.skittish;}
  private secondSwipe=false;
  private counter=false;
  private blockedTime=0;
  private defeatTime=0;
  private vx=0;
  private vy=0;
  private readonly hurtbox:RAPIER.Cuboid;
  private readonly weakSpotBox?:DamageShape;
  get hasWeakSpot(){return !!this.weakSpotBox || !!this.centipede || !!this.guardian;}
  poseTime=0;
  private get damageParts(){
    if(this.guardian){
      const shape=this.jointBox ??=new RAPIER.Cuboid(.68,.56);
      return [{shape,...this.guardian.weakPoint}];
    }
    const engine=this.centipede;
    if(engine){
      const shape=this.jointBox ??=new RAPIER.Cuboid(.54,.51);
      // Closed plates return a metal deflection. Once open, aim at a
      // glowing coupling, with identical targets for all weapons.
      return engine.links.filter((_,i)=>!engine.open || engine.exposed(i))
        .map(p=>({shape,x:(p.x-this.x)*this.facing,y:p.y-this.y}));
    }
    const shape=this.weakSpotBox;
    if(!shape)return;
    if(this.area.warden==='moth'){
      const {x,y}=mothEyePosition(this);
      return [{shape,x,y},{shape,x:-x,y}];
    }
    const {x,y}=this.area.warden==='spore' ? dreamerEyePosition(this) :
      this.area.warden==='hart' ? bearPose(this) :
      this.area.warden==='elder' ? rootKingPose(this) :
      this.area.warden==='toad' ? lanternPose(this) : emberhornPose(this);
    return [{shape,x,y}];
  }
  private jointBox?:RAPIER.Cuboid;
  get damageCenter(){
    return this.hasWeakSpot ? this.partCenter(this.damageParts![0]) : this.center;
  }
  damageCentersFrom(x:number){
    if(this.area.warden!=='moth' && !this.centipede)return [this.damageCenter];
    const points=this.damageParts!.map(part=>this.partCenter(part));
    if(this.centipede)return points.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));
    if((x-this.x)*this.facing<0)points.reverse();
    return points;
  }
  private readonly mawParts?:{shape:RAPIER.Cuboid;x:number;y:number}[];
  private partCenter(part:{x:number;y:number}){
    return {x:this.x+this.facing*part.x,y:this.y+part.y};
  }
  private readonly area:PatrolArea;
  readonly kind:EnemyKind;
  private nextStab=false;
  private drillHits=0;
  dive=0;
  get exposed() {
    if(this.spell)return this.spell==='wyrm' && this.opening;
    return this.boss==='serpent' && this.attackElapsed!==null && this.attackElapsed>=this.rules.windup+this.rush;
  }
  private sabreMove:typeof overhead | typeof stab=overhead;
  get sabre() { return this.kind==='pirate' ? this.sabreMove : undefined; }
  get demon(){return !!this.area.demon;}
  get blackKnight(){return !!this.area.blackKnight;}
  approaching=false;
  charging=false;
  get king() { return this.area.king===true; }
  get storyKing() { return this.king && !this.expedition; }
  get boss() {return this.area.boss;}
  get bossId() {return bossId(this.kind,this.area);}
  get vulnerableFromX() {return this.area.vulnerableFromX;}
  get attackFromX() {return this.area.attackFromX;}
  get summoned() {return !!this.area.summon;}
  get spawnPoint() {return this.area;}
  get eliteId() {return this.area.eliteId;}
  get arenaLeft() {return this.area.left;}
  private get rushSpeed() {
    if(this.boss==='bear')return this.expedition ? (this.attackPhase===1 ? 8 : 12) : this.attackPhase===1 ? 10 : 14;
    return this.charging ? 15 : 11;
  }
  get rush() {
    if(this.spell || this.pawSlam)return 0;
    if(this.charging)return .69;
    // Keep a dodged lunge within running distance of the exposed head.
    // Movement, pose, contact and the weak spot all use the same clock.
    if(this.boss==='serpent')return this.expedition ? .46 : .64;
    // Both phases must reach the barricade, even on the slower opening run.
    if(this.boss==='bear')return (this.expedition ? 12 : 14.5)/this.rushSpeed;
    return this.kind==='ram' ? .72 : this.kind==='bear' ? .32 : 0;
  }
  private standard:MonsterRules;
  private thrust?:MonsterRules;
  private expedition=false;
  get rules() {return this.thrust && this.sabreMove===stab ? this.thrust : this.standard;}

  // Bind both sabre stances once. Switching moves and resetting an arena
  // must keep the same health cap without changing shared Story stats.
  setExpeditionHealth(hearts:number){
    this.expedition=true;
    if(this.arsenal)this.arsenal.expedition=true;
    // Veteran melee patrols close distance faster and leave less time
    // between attacks. Preserve the warning before each strike.
    const veteran=!this.bossId && !this.blackKnight && hearts>=6 &&
      ['swordsman','axeman','knight','troll','vampire','wolf','mummy','snake'].includes(this.kind);
    const pace=veteran ? (hearts>=9 ? 1.2 : 1.1) : 1;
    const {speed,windup,duration}=this.standard;
    this.standard={...this.standard,hearts,speed:speed*pace,duration:windup+(duration-windup)/pace};
    // Leave room to jump the low sweep even when the army blocks retreat.
    if(this.boss==='pharaoh')this.standard.attackHeight=1.35;
    if(this.area.warden==='bell')this.standard.windup=.96;
    // The wider Expedition nest also has to cover the 22-tile cable.
    if(this.kind==='webSpider')this.standard.trigger=24;
    if(this.boss==='bear')this.standard.duration=4.65;
    if(this.thrust)this.thrust={...this.thrust,hearts};
    if(this.boss==='captain' && this.thrust){
      this.standard.windup=.95;
      this.thrust.windup=.75;
    }
    if(this.hearts)this.hearts=hearts;
  }
  readonly caveTroll:boolean;
  readonly icy:boolean;
  readonly infernal:boolean;
  readonly cannon?:Cannon;
  readonly slam?:RoyalSlam;
  lureX?:number;
  readonly arsenal?:CaptainArsenal;
  ceiling?:CeilingAmbush;
  private readonly roost?:Roost;
  readonly icicle?:FallingIcicle;
  inSnow=false;
  get concealed() {
    if(this.area.warden==='elder' && this.travel?.moving)return true;
    return this.kind==='gnome' && this.inSnow && this.hearts>0 &&
      (this.attackElapsed===null || this.attackElapsed<.12 || this.attackElapsed>2.12);
  }

  static fromRoof(home:Roost,icy=false) {
    const {x,roof,kind}=home;
    return new PatrolMonster(kind,{x,y:roof-1,left:x-3.5,right:x+3.5,icy,infernal:home.infernal},home);
  }

  constructor(kind:EnemyKind,area:PatrolArea,roost?:Roost) {
    this.kind=kind;
    if(kind==='centipede')this.centipede=new IronCentipede(area);
    if(area.guardian)this.guardian=area.guardian==='locksmith' ? new Locksmith() :
      area.guardian==='bellwing' ? new Bellwing() : new SealGuardian(area.guardian);
    if(area.arenaSide){
      this.facing=-area.arenaSide;
      if(area.warden!=='hart' && area.warden!=='wyrm' && area.warden!=='beetle')this.travel=new ArenaTravel();
    }
    if(area.warden==='elder' || area.warden==='moth' || area.warden==='toad')this.caster=area.warden;
    if(kind==='sunfin')this.breach={wait:0,airborne:false,surface:-1,splash:null};
    if(kind==='crystalSlime' || kind==='dartFrog' || kind==='wispToad')this.hop={wait:.65,airborne:false,shortPause:false};
    if(kind==='caveHopper' || kind==='vaultFiend')this.leap={target:area.x,airborne:false,impact:0};
    if(kind==='gargoyle')this.gargoyle=new Gargoyle();
    if(kind==='maggot')this.crawler=new SurfaceCrawl();
    if(kind==='lavaFly')this.orbit=new LavaOrbit(area);
    this.roost=roost;
    this.icy=area.icy ?? false;
    this.infernal=area.infernal ?? false;
    this.ceiling=this.ambush(area);
    if(area.king || area.warden==='bell' || area.sentry==='bellHammer')this.slam=new RoyalSlam(area.y,area.shockBounds ?? area);
    if(kind==='gunner') this.cannon=new Cannon(area.bowGun,area.mortar);
    if(area.boss==='captain' && area.haunted)this.ghost=new Helmsman();
    else if(area.boss==='captain')this.arsenal=new CaptainArsenal(area.warden==='spore');
    this.area=area;
    this.alternate=area.warden==='beetle' && !!area.arenaSide;
    this.caveTroll=kind==='troll' && area.caveTroll===true;
    const rules=enemyRules(kind,area);
    this.standard=rules.standard;
    this.thrust=rules.thrust;
    this.hurtbox=new RAPIER.Cuboid(this.rules.halfWidth,this.rules.halfHeight);
    const target=area.warden==='beetle' ? emberEye : area.warden==='spore' ? dreamerEye :
      area.warden==='moth' ? mothEye : area.warden==='toad' ? mawLamp : undefined;
    if(target)this.weakSpotBox=new RAPIER.Cuboid(target.width/(2*ART_PIXELS),target.height/(2*ART_PIXELS));
    else if(area.warden==='elder')this.weakSpotBox=weakSpotContour(rootMask,[
      -14,18,14,18,17,13,17,8,13,-1,8,-5,1,-18,-1,-18,-8,-5,-13,-1,-17,8,-17,13
    ]);
    else if(area.warden==='hart')this.weakSpotBox=weakSpotContour(hartHeart,[
      -6,8,6,8,9,5,9,1,1,-8,-1,-8,-9,1,-9,5
    ]);
    // The haunches and jaw block movement. Only the pendant takes damage.
    if(area.warden==='toad')this.mawParts=[
      {shape:new RAPIER.Cuboid(2.64,.52),x:-.19,y:.55},
      {shape:new RAPIER.Cuboid(2.46,.82),x:-.23,y:1.75},
      {shape:new RAPIER.Cuboid(1.95,.38),x:.06,y:2.79}
    ];
    this.hearts=this.rules.hearts;
    this.carriedPickup=area.carriedPickup;
    this.x=area.x;
    this.y=area.y;
    if(kind==='bat' && area.icicle) this.icicle=new FallingIcicle({x:this.x,y:this.y,length:1.3},this);
    this.inSnow=kind==='gnome';
    if(this.summoned) this.setSummoned(false);
  }

  private ambush(area:PatrolArea) {
    if(this.roost)return new CeilingAmbush(this.roost);
    if(this.kind==='bat')return new CeilingAmbush({kind:'bat',x:area.x,roof:area.y+1},area);
  }

  restoreSpawn() {
    if(this.gargoyle)this.gargoyle=new Gargoyle();
    if(this.crawler)this.crawler=new SurfaceCrawl();
    if(this.orbit)this.orbit=new LavaOrbit(this.area);
    this.cannon?.clear();
    this.carriedPickup=this.area.carriedPickup;
    this.justFading=this.nextStab=false;
    this.sabreMove=overhead;
    this.lureX=undefined;
    this.biteTravel=0;
    this.ceiling=this.ambush(this.area);
    this.inSnow=this.kind==='gnome';
    this.setSummoned(true);
    this.stagger=0;
  }

  get center() { return this.centipede ? {...this.centipede.head} : {x:this.x,y:this.y+this.rules.centerY}; }
  get fish() { return !!this.breach || this.kind==='piranha' || this.kind==='shark' || this.kind==='eel' || this.kind==='puffer' || this.kind==='rimebell'; }
  get ready() { return this.hearts>0 && this.stagger===0; }
  get guarding() { return this.commanding || this.guardTimer>0 && this.guardTimer<=GUARD_SECONDS; }
  get canAttack() { return !this.travel?.moving && !this.rise && !this.commanding && !this.contactOnly && this.ready && !this.guardTimer && !this.regroup && this.attackElapsed===null && !this.arsenal?.holdingGround; }
  get countering() { return this.counter && this.attackElapsed!==null; }
  get blockFlash() { return Math.min(1,this.blockedTime/.13); }
  get guardPose() {
    if(this.commanding)return 1;
    if(!this.guarding) return this.blockFlash;
    return Math.min(1,(GUARD_SECONDS-this.guardTimer)/.07,this.guardTimer/.07);
  }
  get attackRate() {
    if(!this.countering || (this.expedition && this.kind!=='webSpider' && (this.bossId || this.blackKnight)))return 1;
    // Keep consecutive volleys just outside the player's damage grace period.
    return this.kind==='webSpider' ? 1.45 : 1.65;
  }
  get attackTime() { return this.attackElapsed; }
  // Hold the final hit, then let the existing fallen pose dissolve into light.
  poseDefeat(age:number,burst:number,dt:number){
    this.stagger=Math.max(0,this.stagger-dt);
    this.defeatTime=Math.max(0,age-.24)*.46;
    this.defeat=Math.min(1,age/burst);
  }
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
    this.spell=undefined;
    this.breachNext=false;
    this.alternate=this.area.warden==='beetle' && !!this.area.arenaSide;
    this.arsenal?.clear();
    this.nest=undefined;
    this.silkTip=0;
    this.inverted=false;
    // Only unfinished fights reset.
    if(!this.hearts) return;
    this.centipede?.reset();
    this.ghost?.reset();
    this.guardian?.reset();
    this.hearts=this.rules.hearts;
    this.commanding=false;
    this.rise=0;
    this.pawSlam=false;
    this.approaching=this.charging=this.comboOpener=this.nextStab=false;
    this.echoCast=this.nextEcho=false;
    this.attackPhase=1;
    this.drillHits=this.dive=0;
    this.slam?.clear();
    this.travel?.reset();
    this.x=this.area.x;
    this.y=this.area.y;
    this.facing=-(this.area.arenaSide ?? 1);
    this.vx=this.vy=this.stride=this.stagger=this.poseTime=0;
    this.flightTimer=-1;
    this.attackElapsed=null;
    this.attackSpent=this.counter=false;
    if(this.leap){this.leap.airborne=false;this.leap.impact=0;}
    if(this.breach)Object.assign(this.breach,{wait:0,airborne:false,surface:-1,splash:null});
    if(this.hop){this.hop.wait=.65;this.hop.airborne=this.hop.shortPause=false;}
    this.guardTimer=this.blockedTime=0;
    this.regroup=0;
    this.secondSwipe=false;
  }

  strikePoint(world:RAPIER.World,origin:RAPIER.Vector,direction:RAPIER.Vector) {
    if(Math.hypot(direction.x,direction.y)<.001) return null;
    const parts=this.damageParts;
    if(!parts)return this.strikeBox(world,origin,direction,this.hurtbox,{x:this.x,y:this.y+this.rules.strikeY});
    let nearest:RAPIER.Vector|null=null;
    for(const part of parts){
      const hit=this.strikeBox(world,origin,direction,part.shape,this.partCenter(part));
      if(hit && (!nearest || Math.hypot(hit.x-origin.x,hit.y-origin.y)<Math.hypot(nearest.x-origin.x,nearest.y-origin.y)))nearest=hit;
    }
    return nearest;
  }

  private strikeBox(world:RAPIER.World,origin:RAPIER.Vector,direction:RAPIER.Vector,box:DamageShape,center:RAPIER.Vector){
    const {x:w,y:h}=box.halfExtents;
    const angle=this.crawler?.angle ?? 0;
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    const halfWidth=c*w+s*h,halfHeight=c*h+s*w;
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
      const distance=box.castRay(ray,center,this.crawler?.angle ?? 0,TOOL_REACH,true);
      if(distance>=0 && !world.castRay(ray,distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED))
        return {x:origin.x+dx*distance,y:origin.y+dy*distance};
    }
    return null;
  }

  projectileHit(shape:RAPIER.Shape,origin:RAPIER.Vector,velocity:RAPIER.Vector,limit:number) {
    const parts=this.damageParts;
    if(parts){
      let nearest:number|undefined;
      for(const part of parts){
        const hit=shape.castShape(origin,0,velocity,part.shape,this.partCenter(part),0,{x:0,y:0},0,limit,true);
        if(hit && (nearest===undefined || hit.time_of_impact<nearest))nearest=hit.time_of_impact;
      }
      return nearest;
    }
    const center={x:this.x,y:this.y+this.rules.strikeY};
    return shape.castShape(origin,0,velocity,this.hurtbox,center,this.crawler?.angle ?? 0,{x:0,y:0},0,limit,true)?.time_of_impact;
  }

  mawEdge(away:number,foot:number,head:number){
    let edge=0;
    for(const part of this.mawParts!){
      const h=part.shape.halfExtents;
      if(foot<this.y+part.y+h.y && head>this.y+part.y-h.y)
        edge=Math.max(edge,h.x+part.x*this.facing*away);
    }
    return edge;
  }

  touches(shape:RAPIER.Shape,position:RAPIER.Vector) {
    const parts=this.damageParts;
    if(parts)return parts.some(p=>shape.intersectsShape(position,0,p.shape,this.partCenter(p),0));
    return shape.intersectsShape(position,0,this.hurtbox,this.center,this.crawler?.angle ?? 0);
  }

  private damage(weapon:MonsterAttack,enhanced:boolean) {
    if(this.guardian?.kind==='bellwing' || this.guardian?.kind==='locksmith'){
      if(weapon==='snowball' || weapon==='bombs')return 4;
      if(weapon==='bow')return 3;
      if(weapon==='grapple')return enhanced ? 4 : 3;
      return 2*toolDamage(weapon,enhanced,true);
    }
    if(weapon==='bow')return this.expedition ? 1.5 : 1;
    if(weapon==='bombs')return this.expedition ? 4 : 3;
    if(this.kind==='yeti'){
      if(!this.expedition)return weapon==='snowball' ? 1 : .5;
      if(weapon==='snowball')return 2;
      if(weapon==='grapple')return enhanced ? 2 : 1;
      return .5;
    }
    const weakSpot=this.boss==='bear' || this.boss==='serpent';
    if(weapon==='grapple')return (weakSpot ? 1 : .5)+(enhanced ? 1 : 0);
    if(weapon==='pickaxe' && weakSpot && !(this.expedition && enhanced))return 2;
    if(weapon==='drill' && this.expedition && !enhanced && (this.kind==='knight' || this.kind==='axeman'))return 1.5;
    if(weapon==='drill' && !this.expedition && this.kind==='troll')return 2;
    return toolDamage(weapon,enhanced,this.expedition);
  }

  hit(direction:number,weapon:MonsterAttack,enhanced=false) {
    if(this.travel?.moving && (this.area.warden==='bell' || this.area.warden==='elder'))return false;
    if(!this.hearts || this.concealed || (weapon!=='snowball' && weapon!=='grapple' && !this.ready)) return false;
    const damage=this.damage(weapon,enhanced);
    if(this.centipede || this.ghost || this.guardian){
      if(!this.ready)return false;
      if(!this.opening){this.blockedTime=.16;return true;}
      this.blockedTime=0;
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger(.55);
      return true;
    }
    // The Queen's shell deflects frontal blows while spinning silk.
    // Once her legs fold she cannot parry, retaliate or lose her place in the volley.
    if(this.nest){
      if(!this.ready)return false;
      const braced=!this.restingSpider && this.expedition;
      if(braced)this.blockedTime=.16;
      this.hearts=Math.max(0,this.hearts-(braced ? Math.min(.5,damage) : damage));
      if(!this.hearts)this.finishWebCast();
      else if(weapon==='grapple' && this.nest==='ground' && this.attackElapsed!==null)this.counter=true;
      // Give the hook time to recoil between hits on the folded shell.
      const recovery=weapon==='grapple' ? (this.restingSpider ? .9 : .4) :
        this.expedition && this.restingSpider ? .45 : STAGGER_SECONDS;
      this.startStagger(recovery);
      return true;
    }
    // A hook provokes return fire. Speed up an existing windup or recovery
    // in place so another hook can't restart it.
    if(this.kind==='webSpider' && weapon==='grapple'){
      this.hearts=Math.max(0,this.hearts-damage);
      if(!this.hearts)this.attackElapsed=null;
      else if(this.attackElapsed===null)this.beginAttack(-direction,true);
      else this.counter=true;
      this.startStagger(HIT_FLASH_SECONDS);
      return true;
    }
    // Precise hits bypass the caster's guard without cancelling its attack.
    const weakSpotHit=this.weakSpotBox && this.boss!=='bear';
    const duelist=this.boss==='pharaoh' || this.boss==='captain' ||
      this.kind==='wizard' || this.blackKnight || this.king;
    if(weakSpotHit || this.expedition && duelist && (this.area.sentry || this.commanding || this.rise || this.attackElapsed!==null || this.arsenal?.holdingGround)){
      if(!this.ready)return false;
      const open=weakSpotHit || this.opening || (this.rise>0 && !this.commanding);
      if(!open)this.blockedTime=.16;
      this.hearts=Math.max(0,this.hearts-(open ? damage : Math.min(.5,damage)));
      this.startStagger(this.boss==='captain' ? .56 : open || this.commanding ? .45 : .3);
      if(!this.hearts){
        this.attackElapsed=null;
        this.arsenal?.clear();
      }
      return true;
    }
    if(this.demon || this.charging || this.king && weapon==='grapple'){
      // Armour holds through a committed attack. Damage still lands.
      if(!this.ready)return false;
      this.hearts=Math.max(0,this.hearts-damage);
      // Give the demon time to finish a pattern even against a held drill.
      this.startStagger(this.demon ? .72 : .24);
      if(!this.hearts)this.attackElapsed=null;
      return true;
    }
    if(this.boss==='serpent') {
      // The plated snout deflects even the grapple until the lunge is over.
      if(this.dive) return false;
      if(!this.exposed) {this.blockedTime=.16;return true;}
      if(!this.ready) return false;
      this.hearts=Math.max(0,this.hearts-damage);
      // A point-blank hook retracts instantly. Limit repeat hits during one opening.
      this.startStagger(weapon==='grapple' && !this.expedition && !this.area.warden ? .7 : STAGGER_SECONDS);
      if(!this.hearts)this.attackElapsed=null;
      return true;
    }
    if(this.boss==='bear') {
      // Neither a blocked hit nor a rear hit turns the bear mid-charge.
      if(!this.weakSpotBox && direction!==this.facing && !this.slamOpening && !this.opening) {
        this.blockedTime=.16;
        return true;
      }
      if(!this.ready) return false;
      this.blockedTime=0;
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger(this.expedition ? .42 : STAGGER_SECONDS);
      if(!this.hearts) this.attackElapsed=null;
      return true;
    }
    // A hook hit still hurts, but can't cancel every cast or mace slam.
    if(this.attackElapsed!==null && (this.king || this.kind==='wizard' && weapon==='grapple')){
      if(!this.ready)return false;
      this.hearts=Math.max(0,this.hearts-damage);
      this.startStagger();
      if(!this.hearts)this.attackElapsed=null;
      return true;
    }
    if(this.boss==='pharaoh' && weapon==='drill') {
      if(this.counter && this.attackElapsed!==null) return false;
      if(++this.drillHits>=(this.bossPhase===2 ? 2 : 3)) {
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
    if(this.hearts && this.gargoyle){
      this.gargoyle.retreat();
      this.startStagger();
      return true;
    }
    if(this.hearts && this.kind==='bat' && this.ceiling){
      this.ceiling.retreat();
      this.startStagger();
      return true;
    }
    this.ceiling=undefined;
    if(this.leap){this.leap.airborne=false;this.leap.impact=0;}
    const heavyGuard=this.expedition && this.kind==='knight';
    const stun=enhanced && weapon==='shovel' && !this.boss && !this.king && this.kind!=='wizard' && this.kind!=='webSpider';
    this.startStagger(stun ? .6 : STAGGER_SECONDS);
    this.regroup=0;
    if(this.hearts && melee && !this.contactOnly && !this.leap) {
      this.facing=this.skittish ? direction : -direction;
      const veteranBlade=(this.kind==='swordsman' || this.kind==='axeman') && this.rules.hearts>=9;
      const parry=this.expedition && (this.kind==='webSpider' || this.kind==='wizard' ||
        this.boss==='pharaoh' || this.boss==='captain' && this.hearts<=this.rules.hearts*.75 ||
        veteranBlade && this.hearts<=this.rules.hearts/2);
      // Only a weapon or a full-sized troll's club can catch the next swing.
      if(this.bossId || this.kind==='knight' || this.kind==='swordsman' || this.kind==='pirate' ||
          this.kind==='troll' && !this.caveTroll || parry){
        this.guardTimer=this.stagger+(this.king || heavyGuard || parry ? 0 : GUARD_DELAY)+GUARD_SECONDS;
      }else{
        // An interrupted attack still gives the player a safe follow-up.
        // This is a vulnerable pause, with no parry or damage reduction.
        this.regroup=this.kind==='spider' ? .36 : this.skittish ? .52 :
          this.kind==='crab' || this.kind==='cactus' ? .65 : .47;
      }
    }
    const weight=this.boss || this.king ? .2 : heavyGuard ? .4 : this.kind==='webSpider' || this.kind==='wizard' || this.kind==='gunner' ? .34 :
      this.kind==='troll' || this.kind==='crab' || this.kind==='shark' ? .68 : 1;
    this.vx=direction*speed*weight*1.22;
    this.vy=lift*weight;
    return true;
  }

  beginSpell(player:RAPIER.Vector){
    const style=this.area.warden;
    if(!this.canAttack || !style || style==='spore' || !this.alternate)return;
    this.beginAttack(Math.sign(player.x-this.x)||this.facing);
    this.spell=style;
    this.castX=player.x;
    this.castY=player.y-this.y;
  }

  beginAttack(towardPlayer:number,counter=false,distance=Infinity) {
    if(!this.canAttack) return;
    this.attackPhase=this.bossPhase;
    if(this.area.echoKing){
      this.echoCast=this.nextEcho;
      this.nextEcho=!this.nextEcho;
    }
    // Alternate a quick follow-up with a full recovery. Both attacks get
    // their own windup, and a web must leave the field before the next cast.
    this.comboOpener=!this.area.warden && this.attackPhase===2 && !this.comboOpener &&
      (this.boss==='bear' || this.kind==='webSpider' || this.boss==='serpent');
    // The second roar in a late pair plants both paws instead of charging.
    this.pawSlam=!this.area.warden && this.boss==='bear' && this.attackPhase===2 && !this.comboOpener;
    // Commit at windup so the animation and hit test always use the same move.
    if(this.kind==='pirate') {
      this.sabreMove=counter || this.nextStab ? stab : overhead;
      this.nextStab=this.sabreMove===overhead;
    }
    // Aim the snout at the swimmer's initial position. A point-blank
    // attack should snap in place, and the player can dodge after windup.
    if(this.kind==='shark') this.biteTravel=Math.min(1.42,Math.max(0,distance-.95));
    if(this.leap){
      if(this.vy!==0)return;
      this.leap.target=Math.max(this.area.left,Math.min(this.area.right,this.x+towardPlayer*distance));
    }
    this.charging=this.blackKnight && this.area.sentry!=='bellHammer' && !counter && distance>=3.7;
    this.facing=towardPlayer;
    this.counter=counter;
    this.secondSwipe=false;
    this.attackElapsed=0;
    this.attackSpent=false;
  }

  strike() {
    const time=this.attackElapsed;
    if(this.attackSpent || time===null || time<this.rules.windup)return false;
    if(this.leap){
      if(!this.leap.airborne && !this.leap.impact)return false;
    }else if(time>=this.rules.windup+(this.rush || STRIKE_WINDOW))return false;
    this.attackSpent=true;
    return true;
  }

  // Time is relative to impact, positive velocity is towards the target.
  // A step can be cut short by terrain, including a backwards step.
  private attackMotion(t:number){
    if(this.spell || this.caster || this.area.arenaSide && this.area.warden==='bell')return 0;
    const lunge=(distance:number,duration=.19)=>stepDrive(t+duration-.035,duration,distance);
    if(this.sabre){
      // Leaving the captain on the boarding ladder would pin the player.
      const recoil=this.expedition && this.arsenal ? stepDrive(t-.2,.52,-this.sabre.travel) : 0;
      return lunge(this.sabre.travel,this.sabre.drive)+recoil;
    }
    if(this.boss==='pharaoh')return lunge(this.attackPhase===2 ? 1.62 : .82);
    if(this.boss==='serpent')return lunge(this.countering ? .68 : .37);
    switch(this.kind){
      case 'bandit':return stepDrive(t+.5,.25,-.46)+stepDrive(t+.16,.2,1.08);
      case 'wolf':return lunge(1.58)+stepDrive(t-.15,.39,-1.12);
      case 'snake':return lunge(.37)+stepDrive(t-.12,.23,-.52);
      case 'vampire':return lunge(1.32)+stepDrive(t-.25,.46,-.76);
      case 'imp':return lunge(.92);
      case 'mummy':return lunge(.82,.54);
      case 'knight':return this.echoCast ? 0 : lunge(.82);
      case 'axeman':return lunge(.65);
      case 'scorpion':return lunge(.64);
      case 'piranha':return lunge(.68);
      case 'shark':return lunge(this.biteTravel,.26);
      case 'webSpider':return lunge(.16);
      case 'spider':return lunge(.37,.14);
      default:return lunge(this.countering ? .68 : .37);
    }
  }

  step(world:RAPIER.World,dt:number,cave?:Cave,player?:RAPIER.Vector) {
    this.justFading=false;
    if(!this.visible) return;
    if(this.area.warden==='spore' || this.area.warden==='toad' || this.area.warden==='elder' || this.area.warden==='hart')this.poseTime+=dt;
    if(this.area.warden==='moth'){
      const winding=this.attackElapsed!==null && this.attackElapsed<this.rules.windup;
      this.poseTime+=dt*(winding || this.travel?.moving ? 9 : 4);
    }
    if(this.boss==='serpent' && !this.guardian && this.hearts && player) {
      // Pin the breach point before surfacing so a runner can evade it.
      if(this.dive>0) {
        this.dive=Math.max(0,this.dive-dt);
        if(this.area.warden==='wyrm'){
          const u=Math.min(1,Math.max(0,(this.divingProgress-.24)/.48));
          this.x=this.diveFrom+(this.diveTo-this.diveFrom)*u;
        }
        if(!this.dive)this.beginAttack(Math.sign(player.x-this.x)||this.facing);
        return;
      }
      const flank=this.breachNext || this.comboOpener && this.bossPhase===2;
      if(!this.preparingSpell && this.canAttack && (this.area.warden==='wyrm' || player.x>=this.area.left-5) && (flank || Math.abs(player.x-this.x)>this.rules.trigger)) {
        // Breach on the opposite side of the swimmer. The bubbles mark
        // a fixed spot for the entire dive, even if the player changes sides.
        let x=flank ? player.x+(Math.sign(player.x-this.x)||this.facing)*3.2 : player.x;
        if(this.area.arenaSide){
          const col=localColumn(this.area,x);
          // Surface on the wet side of the nearest bank, never through rock.
          const channel=col<14 ? Math.max(7,Math.min(11,col)) : Math.max(17,Math.min(21,col));
          x=this.area.x+(channel-16)*this.area.arenaSide;
        }
        this.diveFrom=this.x;
        this.diveTo=Math.min(this.area.right-1,Math.max(this.area.left+1,x));
        this.breachNext=false;
        if(this.area.warden!=='wyrm')this.x=this.diveTo;
        this.y=this.area.y;
        this.vx=this.vy=0;
        this.dive=this.area.warden==='wyrm' ? 1.36 : .85;
        return;
      }
    }
    const terrain=RAPIER.QueryFilterFlags.ONLY_FIXED;
    this.stagger=Math.max(0,this.stagger-dt);
    const guardian=this.guardian ?? this.ghost;
    if(guardian && this.hearts){
      this.blockedTime=Math.max(0,this.blockedTime-dt);
      guardian.step(this,dt,player?.x ?? this.x);
      return;
    }
    if(this.centipede && this.hearts && cave){
      this.blockedTime=Math.max(0,this.blockedTime-dt);
      this.centipede.step(dt,cave,player?.x ?? this.x,this.hearts<=this.rules.hearts/2);
      this.x=this.centipede.head.x;
      this.y=this.centipede.head.y-.74;
      this.facing=this.centipede.direction;
      return;
    }
    if(this.demon && this.hearts)return;
    if(this.gargoyle && this.hearts){
      this.gargoyle.step(this,world,this.hurtbox,dt,player);
      return;
    }
    if(this.kind==='jay' && this.hearts){
      // A low pass in one direction, then a long, high return. The bird
      // follows the same arc even if the player changes direction.
      if(this.ready)this.poseTime+=dt;
      const t=this.poseTime*1.52;
      const span=(this.area.right-this.area.left)/2;
      const side=this.area.x%2<1 ? 1 : -1;
      this.x=this.area.x+side*span*Math.sin(t);
      this.y=this.area.y+3.8*(1-((1+Math.cos(t))/2)**3);
      this.facing=side*(Math.cos(t)<0 ? -1 : 1);
      this.vx=this.vy=0;
      return;
    }
    if(this.kind==='cinderRay' && this.hearts){
      // Skim the vent in the middle, bank high over the basalt at each end.
      if(this.ready)this.poseTime+=dt;
      const angle=this.poseTime*1.35,arc=Math.sin(angle);
      this.x=this.area.x+arc*(this.area.right-this.area.left)/2;
      this.y=this.area.y+3.1*arc**4;
      this.facing=Math.cos(angle)<0 ? -1 : 1;
      this.vx=this.vy=0;
      return;
    }
    if(this.orbit && this.hearts){
      const {x,y,facing}=this.orbit.advance(this.area,dt);
      this.x=x;
      this.y=y;
      this.facing=facing;
      this.vx=this.vy=0;
      return;
    }
    if(this.crawler && this.hearts && cave){
      const travel=this.rules.speed*dt;
      const center=this.crawler.advance(cave,this.center,this.rules.centerY,travel);
      if(center){
        this.x=center.x;
        this.y=center.y-this.rules.centerY;
        this.facing=Math.sign(Math.cos(this.crawler.angle)) || this.facing;
        this.stride+=travel*9;
        this.vx=this.vy=0;
        return;
      }
    }
    if(this.ceiling && cave) {
      if(this.ceiling.step(this,world,cave,dt,player)) return;
      this.ceiling=undefined;
    }
    const floorAt=(x:number,y:number,distance:number)=>
      world.castRayAndGetNormal(new RAPIER.Ray({x,y},{x:0,y:-1}),distance,true,terrain);
    const swimmer=this.fish || this.kind==='crocodile';
    const depthPatrol=!!this.breach || this.kind==='eel' || this.kind==='puffer' || this.kind==='rimebell';
    const surface=swimmer && cave ? cave.waterSurfaceAt(this.x,this.y+.1) : -1;
    if(this.kind==='rimebell' && this.ready && surface>=0)this.poseTime+=dt;
    // The Wyrm swims across the channels. Emberhorn spans the furnace
    // slots with its legs and never has to turn at a one-tile break.
    const spansGaps=this.area.arenaSide && (this.area.warden==='beetle' || this.area.warden==='wyrm');
    const supported=(x:number)=>{
      if(spansGaps)return true;
      if(surface>=0) return cave!.isWaterAt(x,this.y+.1);
      const ground=floorAt(x,this.y+.48,1);
      return ground && ground.normal.y>.65;
    };
    if(this.kind==='yeti' && this.hearts) return;
    this.guardTimer=Math.max(0,this.guardTimer-dt);
    if(this.ready)this.regroup=Math.max(0,this.regroup-dt);
    this.blockedTime=Math.max(0,this.blockedTime-dt);
    if(this.leap)this.leap.impact=Math.max(0,this.leap.impact-dt);
    const wasAttacking=this.attackElapsed!==null;
    if(this.attackElapsed!==null) {
      this.attackElapsed+=dt*this.attackRate;
      // Avoid delaying a throw by a tick when 90 steps add up to 1.4999999999999996.
      if(Math.abs(this.attackElapsed-this.rules.windup)<1e-10)this.attackElapsed=this.rules.windup;
      // A missed first swipe doesn't track a player who jumped behind the imp.
      // Restart the actual pose and windup, then leave a long recovery.
      if(this.kind==='imp' && !this.secondSwipe && this.attackElapsed>=this.rules.windup+.32){
        this.secondSwipe=true;
        this.attackElapsed=0;
        this.attackSpent=false;
      }else if(this.attackElapsed>=this.attackDuration && !this.leap?.airborne){this.attackElapsed=null;this.charging=this.pawSlam=false;}
    }
    if(wasAttacking && this.attackElapsed===null && this.area.warden && this.area.warden!=='spore'){
      this.breachNext=this.spell==='wyrm';
      this.alternate=!this.spell;
      this.spell=undefined;
    }
    if(this.travel && this.hearts && player && this.travel.step(this,dt,wasAttacking && this.attackElapsed===null,player.x)){
      this.vx=this.vy=0;
      return;
    }
    // The silk owns vertical motion, including the inverted stance on the roof.
    if(this.nest && this.hearts)return;
    // Rise out of the guard's path, leaving the full floor for the duel.
    // The descent is also the warning before the next sweep.
    if(this.hearts && (this.commanding || this.rise)){
      this.rise=Math.max(0,Math.min(1,this.rise+dt*(this.commanding ? 1.8 : -1.35)));
      this.y=this.area.y+2.65*this.rise*this.rise*(3-2*this.rise);
      this.vx=this.vy=0;
      return;
    }
    if(player && this.hearts && this.area.sentry){
      if(this.attackElapsed===null)this.facing=Math.sign(player.x-this.x)||this.facing;
    }else if(player && this.hearts && (this.blackKnight || this.king)){
      const dx=player.x-this.x;
      // Leave space to see the travelling wave and jump it. Hold ground
      // when the player closes for melee instead of backing out of reach.
      const spacing=this.storyKing ? Math.min(5.5,Math.abs(dx)) : 1.48;
      this.lureX=Math.min(this.area.right,Math.max(this.area.left,player.x-Math.sign(dx)*spacing));
      if(this.blackKnight && this.canAttack && Math.abs(dx)>=3.7 && Math.abs(dx)<8)
        this.beginAttack(Math.sign(dx),false,Math.abs(dx));
    }
    // Swim to a bank, bubble up, then commit to the opposite side of the pool.
    const breach=this.breach;
    if(breach && this.hearts){
      if(breach.airborne && this.vy<0 && surface>=this.center.y){
        breach.airborne=false;
        breach.surface=surface;
        breach.splash='in';
      }
      if(!breach.airborne && (!this.ready || surface<this.y+this.rules.height-.05))breach.wait=0;
    }
    // Hold position through the shot, parrot dive and subsequent rest.
    if(this.travel && this.attackElapsed===null && this.hearts && this.area.warden!=='knocker'){
      this.vx=0;
    } else if(this.arsenal?.holdingGround && this.attackElapsed===null) {
      this.vx=0;
    } else if((this.kind==='cactus' || this.kind==='gnome' || this.kind==='cinderMaw') && this.hearts) {
      // The roots stay planted during a punch, but dug-out sand still drops the plant.
      this.vx=0;
      this.vy=Math.min(0,this.vy);
    } else if(breach && this.hearts && (breach.airborne || breach.wait>0)){
      if(!breach.airborne){
        this.vx=0;
        breach.wait=Math.max(0,breach.wait-dt);
        if(!breach.wait){
          const landing=this.x+this.facing*3;
          if(landing>=this.area.left && landing<=this.area.right && supported(landing) &&
            !world.castShape(this.center,0,{x:0,y:1},this.hurtbox,0,3.8,false,terrain)){
            this.vx=this.facing*2.7;
            this.vy=12.7;
            breach.airborne=true;
            breach.surface=surface;
            breach.splash='out';
          }
        }
      }
    } else if((this.kind==='wizard' || this.kind==='gunner' || this.kind==='archer' || this.kind==='monkey' && this.attackElapsed!==null ||
        this.fish && (surface<0 || depthPatrol && surface<this.y+this.rules.height-.05)) && this.ready) {
      // Plant ranged attackers while casting or throwing. Stranded fish stop swimming.
      this.vx=0;
    } else if(this.hop && this.ready){
      const hop=this.hop;
      if(!hop.airborne && this.vy===0 && supported(this.x)){
        this.vx=0;
        hop.wait=Math.max(0,hop.wait-dt);
        if(!hop.wait){
          const lift=this.kind==='dartFrog' ? 10.6 : this.kind==='wispToad' ? 7.8 : 5.2;
          const flight=2*lift/22-dt;
          const distance=Math.min(this.rules.speed*flight,this.area.right-this.area.left);
          const ahead=this.x+this.facing*distance;
          if(ahead<this.area.left || ahead>this.area.right || !supported(ahead))this.facing*=-1;
          const landing=Math.max(this.area.left,Math.min(this.area.right,this.x+this.facing*distance));
          // If both landings have been dug away, bounce in place.
          this.vx=supported(landing) ? (landing-this.x)/flight : 0;
          this.vy=lift;
          hop.airborne=true;
        }
      }
    } else if(this.leap && this.attackElapsed!==null){
      const t=this.attackElapsed-this.rules.windup;
      if(t>=0 && t<dt && !this.leap.airborne && supported(this.x)){
        // Aim once at the start of the crouch. The same gravity that drops
        // a knocked-back patrol brings the leap back to the cave floor.
        this.leap.airborne=true;
        this.vy=this.kind==='vaultFiend' ? 8.6 : 7.1;
        this.vx=(this.leap.target-this.x)/(2*this.vy/22-dt);
      }
      if(!this.leap.airborne)this.vx=0;
    } else if(this.area.sentry && !this.charging) {
      const ahead=this.x+this.facing*.12;
      this.vx=this.approaching && ahead>this.area.left && ahead<this.area.right ? this.facing*4.4 : 0;
    } else if((this.spell || this.pawSlam) && this.attackElapsed!==null) {
      this.vx=0;
    } else if(this.rush && this.attackElapsed!==null) {
      const t=this.attackElapsed-this.rules.windup;
      this.vx=t>=0 && t<this.rush ? this.facing*this.rushSpeed : 0;
      const next=this.x+this.vx*dt;
      // Leave room for the horn and the miner inside the mine's fight boundary.
      const inset=this.area.warden==='beetle' || this.area.arenaSide && this.area.warden==='hart' ? 1 : 0;
      if(next<this.area.left+inset || next>this.area.right-inset || !supported(next)) this.vx=0;
      if(this.boss==='bear' && this.vx && cave) {
        const x=Math.floor(next+this.facing*1.35),y=Math.floor(this.y+.2);
        if(cave.solid[x+y*cave.width]===Material.Wood) cave.openGate(x,y,3);
      }
    } else if(this.attackElapsed!==null) {
      this.vx=this.facing*this.attackRate*this.attackMotion(this.attackElapsed-this.rules.windup);
      if(this.vx) {
        const ahead=this.x+this.vx*dt;
        // Allow one sword lunge beyond the patrol, but never over a ledge.
        const margin=this.sabre ? stab.travel : 0;
        if(!supported(ahead) || (ahead<this.area.left-margin && this.vx<0) ||
          (ahead>this.area.right+margin && this.vx>0)) this.vx=0;
      }
    } else if(this.regroup && this.ready) {
      const ahead=this.x+this.facing*.36;
      this.vx=this.retreating && ahead>=this.area.left && ahead<=this.area.right && supported(ahead) ? this.facing*3 : 0;
    } else if(this.lureX!==undefined && (this.ready || this.storyKing)) {
      const distance=this.lureX-this.x;
      this.vx=Math.max(-5,Math.min(5,distance*3));
      if(Math.abs(distance)>.1)this.facing=Math.sign(distance);
    } else if(this.guardTimer>0 && this.ready) {
      this.vx=0;
    } else if(this.kind==='capling' && this.ready){
      this.flightTimer=Math.max(-1,this.flightTimer-dt);
      if(this.flightTimer<=-1 && player && Math.hypot(player.x-this.x,player.y-this.y)<4){
        this.facing=Math.sign(this.x-player.x) || this.facing;
        this.flightTimer=1.28;
      }
      const ahead=this.x+this.facing*.46;
      const safe=ahead>=this.area.left && ahead<=this.area.right && supported(ahead);
      this.vx=this.flightTimer>0 && !this.hiding && safe ? this.facing*this.rules.speed : 0;
    } else if(this.ready && !this.crawler) {
      const ahead=this.x+this.facing*(depthPatrol ? this.rules.halfWidth+.06 : .36);
      if((ahead<this.area.left && this.facing<0) || (ahead>this.area.right && this.facing>0) ||
        !supported(ahead)){
        this.facing*=-1;
        if(breach){
          breach.wait=.65;
          breach.surface=surface;
        }
      }
      this.vx=this.facing*this.rules.speed*(this.kind==='rimebell' ? (this.poseTime%2.6<.46 ? 2 : .36) : 1);
    } else {
      this.vx*=Math.exp(-dt*5);
    }
    if((this.leap?.airborne || this.hop?.airborne || breach?.airborne) && this.vy>0){
      const ceiling=world.castShape(this.center,0,{x:0,y:1},this.hurtbox,0,this.vy*dt,false,terrain);
      if(ceiling)this.vy=0;
    }
    const distance=Math.abs(this.vx)*dt;
    const horizontal={x:Math.sign(this.vx),y:0};
    const wall=distance>0 && (this.leap || this.hop || breach?.airborne ?
      world.castShape(this.center,0,horizontal,this.hurtbox,0,distance,false,terrain) :
      world.castRay(new RAPIER.Ray(this.center,horizontal),distance+(depthPatrol ? this.rules.halfWidth : .31),true,terrain));
    if(!wall) {
      this.x+=this.vx*dt;
      this.stride+=distance*12;
    } else if(this.hop || breach?.airborne){
      this.facing=-horizontal.x;
      this.vx=0;
    } else if(this.canAttack || depthPatrol || this.kind==='thornBeetle' || this.kind==='graveSnail' || this.kind==='eyeSpawn') this.facing*=-1;
    if(spansGaps && this.hearts){
      this.y=this.area.y;
      if(this.area.warden==='wyrm'){
        if(arenaFloor(this.area,this.x)<this.area.y)this.y-=.24;
      }
      this.vy=0;
      return;
    }
    if(this.hearts && !breach?.airborne && surface>=0 && (!depthPatrol || surface>=this.y+this.rules.height-.05)) {
      if(depthPatrol){
        // Patrol at the authored depth. Follow a receding surface and
        // let the normal gravity path strand the eel when the pool empties.
        const bob=this.kind==='rimebell' ? 1.65*this.bellPulse :
          this.kind==='puffer' ? .68*Math.sin(this.stride*.14) : .23*Math.sin(this.stride*.13);
        const target=breach ? surface-1.25 : Math.min(surface-this.rules.height-.08,this.area.y+bob);
        const next=this.y+(target-this.y)*Math.min(1,dt*9);
        if(cave!.isWaterAt(this.x,next+.04) && cave!.isWaterAt(this.x,next+this.rules.height-.04))this.y=next;
        this.vy=0;
        return;
      }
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
      if(breach)breach.airborne=false;
      if(this.hop?.airborne){
        this.hop.airborne=false;
        this.hop.shortPause=this.kind==='crystalSlime' && !this.hop.shortPause;
        this.hop.wait=this.hop.shortPause ? .18 : this.kind==='dartFrog' ? 1.26 : .94;
        this.vx=0;
      }
      if(this.leap?.airborne){
        this.leap.airborne=false;
        this.leap.impact=.14;
        this.vx=0;
      }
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
