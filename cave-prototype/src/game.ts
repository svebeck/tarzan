import {spellContact} from './guardian-attacks.ts';
import {deepContact} from './deep-attacks.ts';
import {WallTorches,type Torch} from './wall-torches.ts';
import {Car,moveCars,type Track} from './deep-transit.ts';
import {portalAt,safeLanding,type Passage} from './relic-portals.ts';
import {alpineAt,drawbridge} from './open-world.ts';
import {depth} from './world-depth.ts';
import {vents} from './deep-world.ts';
import {boardingHatches,inCove} from './coastal-pass.ts';
import {fallAt,fallVelocity} from './water-spray.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, SPAWN, Material, HAND_REACH, inPickaxeReach, MATERIAL_HARDNESS, digTool, type CaveLayout, type DigMode } from './cave.ts';
import { lavaDepthAt, type Drop } from './fluid-surface.ts';
import { CRATE_HALF, Crates } from './crates.ts';
import { Grapple } from './grapple.ts';
import { capacity,readAmmo,starterAmmo,usesAmmo,type Ammo,type AmmoType,FUEL_SECONDS, isEquipment, placePickups, type AbilityInput, type Pickup, type Upgrade } from './upgrades.ts';
import { drillAim, pickaxeAim } from './tool-aim.ts';
import { Powder } from './powder.ts';
import { OilFire } from './oil-fire.ts';
import type {Flood} from './flood.ts';
import {meltGate, quarryLift, tarnValve, type AlpinePass} from './alpine-pass.ts';
import { basinRig, lanternRig, type CaveTrial } from './cave-trials.ts';
import type {IslandTrial} from './island-trial.ts';
import {TempleScales} from './temple-scales.ts';
import type {RiverTrial} from './river-trial.ts';
import {mossHeight,mossSpeed,type Grove} from './canopy.ts';
import {Sarcophagi} from './sarcophagi.ts';
import {oilState,windCenter,within,type DesertPlan} from './desert-maps.ts';
import type { BossId } from './enemy-catalog.ts';
import { CombatRewards } from './combat-rewards.ts';
import type { PatrolMonster, MonsterAttack, MonsterWeapon } from './patrol-monster.ts';
import { generatedEnemies, spawnEnemies, type EnemyPlan } from './enemy-roster.ts';
import { Weather } from './weather.ts';
import type { MountainSettings } from './mountain-levels.ts';
import { SpiderWebs } from './spider-web.ts';
import { KEEP, type WizardDuel } from './wizard-duel.ts';
import type { YetiFight } from './yeti.ts';
import { CastleHall } from './castle.ts';
import { EnemyProjectiles } from './enemy-projectiles.ts';
import { KeyDoor } from './key-door.ts';
import { StorySled } from './story-sled.ts';
import {courtLiftY, LIFT, THRONE, type UpperPlan } from './upper-castle.ts';
import { cableY, ziplineHang, type Ladder, type Zipline } from './woodlands.ts';
import { Jungle, CROC_BACK, CROC_WIDTH } from './jungle.ts';
import type { JunglePlan } from './jungle-levels.ts';
import { FallingIcicle, type IciclePlacement } from './icicles.ts';

export const STEP = 1 / 60;
export const OXYGEN_SECONDS = 12;
export const MAX_HEARTS = 3;
export const DEATH_TICKS = 36;
export const DEATH_FADE_TICKS = 14;
export const HURT_TICKS = 18;
export const SNOWBALL_RADIUS=.14;
export const MAX_SNOWBALLS=12;
const SNOWBALL_SPEED=14;
const SNOWBALL_GRAVITY=14;
const TICKS_PER_SECOND=1/STEP;
const WATER_EFFECT_TICKS=2*TICKS_PER_SECOND;
const DAMP_TICKS=3*TICKS_PER_SECOND;
const CHILLED_SPEED=.72;
const BACKPEDAL_SPEED=.88;
const LAVA_DAMAGE_RATE=4;
const FIRE_EXTINGUISH_SPEED=13;
const FIRE_EXTINGUISH_TICKS=12;
const ATTACK_RECOVERY_TICKS=66;
const KNOCKDOWN_TICKS=63;
const CLUB_STUN_TICKS=42;
const SHOCK_TICKS=18;
const WEB_SLOW_TICKS=66;
export const DRILL_COOLDOWN_SECONDS = 2.5;
const DRILL_COOLDOWN_TICKS = DRILL_COOLDOWN_SECONDS / STEP;
const DRILL_OVERHEAT = .94;
const DRILL_HEAT_PER_HARDNESS = .012;
const DRILL_WATER_COOLING_RATE = 2.6;
const DRILL_WATER_COOLDOWN_TICKS = 6;
const DRILL_WATER_SAMPLES = [.32,.66,1.05];
const SHOVEL_SWING_REACH=1.8;
const MAX_STEP_UP = .55;
const STEP_CLEARANCE = .02;
const STEP_FORWARD = .24;
const PLAYER_RADIUS = .32;
const STAND_HALF_HEIGHT = .80;
// A crouched miner clears waist-high attacks, but only Ball fits a one-tile bore.
const CROUCH_HALF_HEIGHT = .625;
const BALL_RADIUS = .43;
const FOOT_RADIUS = .29;
// The shell sits below the crab's eyes. Leave both outer claws exposed.
const CRAB_SHELL={height:.85,halfWidth:.5};
const CROC_PLATFORM={height:CROC_BACK,halfWidth:CROC_WIDTH};
type Driftwood={x:number;y:number;rest:number;load:number;hearts:number};
type MovingPlatform={bankAccess?:boolean;machine?:boolean;rung?:boolean;monster:Pick<PatrolMonster,'x'|'y'|'hearts'>;height:number;halfWidth:number};
const WATER_SINK_SPEED = 1.15;
const DROWNED_RISE_SPEED = 1.2;
const SWIM_STROKE_TICKS=26;
const LAVA_SINK_SPEED = .48;
const BOOTS_LAVA_SINK_SPEED = 1.8;
const LAVA_SINK_DELAY_TICKS = 12;
type Stance = 'stand' | 'crouch' | 'roll';
type TerrainImpact = RAPIER.Vector & {material:number};
type TerrainContact = TerrainImpact & {tile:{x:number;y:number}};
type DamageCause = 'blast' | 'vaultKey' | 'radiation' | 'sickness' | 'sand' | 'oxygen' | 'hazard' | 'lava' | 'poison' | 'fall' | 'avalanche' | 'club' | 'web' | 'icicle' | 'magic' | 'bite' | 'blade' | 'thorns' | 'coconut'
  | 'pinch' | 'sabre' | 'tide' | 'spark' | 'horn' | 'seed' | 'stab' | 'cannon' | 'pistol' | 'grenade' | 'parrot' | 'cactus' | 'mummy' | 'snowball'
  | 'spikes' | 'maiden' | 'pendulum' | 'arrow' | 'knight' | 'skeleton' | 'vampire' | 'ram' | 'lavaFly' | 'shock' | 'fireball' | 'sunfin'
  | 'rimebell' | 'capling' | 'cinderRay';
type Snowball={position:RAPIER.Vector; previous:RAPIER.Vector; velocity:RAPIER.Vector; remaining:number; hostile?:boolean};
type CrateGate = {
  catchOffering?:boolean;
  plate:RAPIER.Vector;
  crateHome:RAPIER.Vector;
  tiles:{x:number;y:number;height:number};
};
import { Expedition,treasures,bossChests } from './exploration.ts';
import { BossEnding,revealSeconds,type RewardReveal } from './boss-ending.ts';

import type {Fire,FireSave} from './story-fires.ts';
import {Machinery,type Machine} from './mechanisms.ts';
export type AuthoredLevel = EnemyPlan & {
  seamHeart?:RAPIER.Vector;
  rollPassages?:{x:number;y:number;width:number}[];
  machines?:Machine[];
  fires?:Fire[];
  tracks?:Track[];
  surface?:Uint8Array;
  layout:CaveLayout;
  spawn:RAPIER.Vector;
  pickups:Pickup[];
  crates:readonly RAPIER.Vector[];
  startingGear:readonly Upgrade[];
  startingAmmo?:Ammo;
  goldshaft?:import('./goldshaft.ts').Goldshaft;
  powder?:import('./powder.ts').PowderSave;
  oilSpills?:import('./oil-fire.ts').OilSave;
  torches?:Torch[];
  startingPurse?:import('./mora.ts').Purse;
  keyDoor?:RAPIER.Vector;
  storySled?:boolean;
  leftBoundary?:number;
  keep?:boolean;
  upper?:UpperPlan;
  jungle?:JunglePlan;
  mangrove?:Jungle['plan'];
  grove?:Grove;
  flood?:Flood;
  river?:RiverTrial;
  alpine?:AlpinePass;
  trial?:CaveTrial;
  island?:IslandTrial;
  course?:DesertPlan['jumps'];
  desert?:DesertPlan;
  ladders?:readonly Ladder[];
  driftwood?:{x:number;y:number}[];
  ziplines?:readonly Zipline[];
  key?:RAPIER.Vector;
  crateGate?:CrateGate;
  mountain?:MountainSettings;
  icicles?:readonly IciclePlacement[];
};

export class Game {
  readonly surface?:Uint8Array;
  private bridge?:RAPIER.RigidBody;
  private bridgeProgress=0;
  get bridgeAngle() {return this.bridge?.rotation() ?? 0;}
  cave: Cave;
  readonly machinery:Machinery;
  readonly fires:Fire[];
  camp?:Fire;
  private combatStarted=false;
  get campSave():FireSave|undefined{
    if(!this.camp)return;
    const {hasKey,keyUsed,opened,doors}=this.checkpointProgress;
    return {id:this.camp.id,hasKey,keyUsed,opened,doors,wizardDown:this.duel?.throne==='key'||this.camp.id==='throne'};
  }
  resumeCamp(saved:FireSave){
    const fire=this.fires.find(f=>f.id===saved.id);
    if(!fire)return;
    this.camp=fire;
    this.checkpointProgress={...this.captureProgress(),...saved};
    this.restoreStoryProgress();
    this.lastStoryCheckpoint=this.storyCheckpoint;
    this.player.setTranslation(this.storyCheckpoint!,true);
    if(saved.wizardDown && this.duel){
      this.duel.boss.setSummoned(false);
      this.duel.throne='key';
    }
  }
  get keyHidden(){
    return !!this.castle && this.duel?.throne==='wizard' ||
      this.island?.id===215 && !this.island.open ||
      this.machinery.devices.some(m=>m.id==='chute' && !m.latched);
  }
  private resetThrone(){
    if(!this.duel || !this.king || this.expedition)return;
    for(const enemy of this.monsters)if(enemy.kind==='knight')enemy.setSummoned(false);
    this.king.slam?.clear();
    this.duel.throne=this.duel.boss.hearts?'wizard':'key';
    this.duel.rescue=0;
    this.castle?.sealCourt(this.duel,true);
  }
  private advanceThrone(p:RAPIER.Vector){
    const d=this.duel!,king=this.king!;
    if(d.throne==='wizard' && !d.boss.hearts){
      d.throne='key';
      this.combatStarted=false;
      this.key!.x=d.boss.x;
    }
    if(d.throne==='key'){
      // Keep the drop, carried key or open gate if the player dies before resting.
      if(this.camp?.id==='keep' && (this.hasKey!==this.checkpointProgress.hasKey ||
         this.keyDoor?.unlocked!==this.checkpointProgress.opened))this.rememberCheckpoint();
      if(this.keyDoor?.unlocked && p.y>=KEEP.throne && p.x<KEEP.courtGate-1.5){
        d.throne='guards';
        this.combatStarted=true;
        for(const m of this.monsters)if(m.kind==='knight' && !m.king){
          m.setSummoned(true);
          m.facing=1;
        }
      }
    }else if(d.throne==='guards' && !this.monsters.some(m=>m.kind==='knight' && !m.king && m.hearts)){
      d.throne='king';
      king.setSummoned(true);
      king.facing=1;
    }else if(d.throne==='king' && !king.hearts)d.throne='won';
  }
  private restAtFire(){
    if(!this.fires.length || this.combatStarted || this.onFire || this.yeti?.thrown || this.yeti?.grabbing)return;
    const p=this.player.translation();
    for(const f of this.fires){
      if(this.camp===f || f.id==='keep' && p.y>=KEEP.throne)continue;
      // Single-approach boss rooms also save jumps over the fire. A flooded
      // approach can share a checkpoint with the dry hearth above its vent.
      const atHearth=Math.abs(p.x-f.x)<=1.65 &&
        (Math.abs(p.y-this.footOffset-f.y)<=1.65 || f.overhead && p.y>=f.y);
      const atVent=f.vent && Math.abs(p.x-f.vent.x)<=1.25 && p.y>=f.vent.y && p.y<=f.y+1;
      if(!atHearth && !atVent)continue;
      if(f.id==='keep' && this.camp?.id==='throne' || f.id==='aqueduct' && !this.hasKey || f.id==='throne' && !this.keyDoor?.unlocked ||
        f.id==='keep' && this.castle?.doors.some(d=>!d.unlocked))continue;
      if(this.duel?.engaged && this.duel.boss.hearts)return;
      for(const m of this.monsters)m.cannon?.clear();
      this.camp=f;
      this.hearts=this.maxHearts;
      this.oxygen=this.maxOxygen;
      this.fuel=this.maxFuel;
      this.rememberCheckpoint();
    }
  }
  readonly powder?:Powder;
  readonly oil:OilFire;
  physics = new RAPIER.World({ x: 0, y: -25 });
  player: RAPIER.RigidBody;
  readonly pickups: Pickup[];
  readonly spawn:RAPIER.Vector;
  readonly castle?:CastleHall;
  readonly projectiles=new EnemyProjectiles();
  private readonly courtLift?:RAPIER.Collider;
  readonly crates: Crates;
  readonly crateGate:CrateGate|undefined;
  crateOnPlate=false;
  cratePlatePressed=false;
  crateGateLift=0;
  get crateGateOpen() { return this.crateGateLift>0; }
  readonly grapple:Grapple;
  monsters:readonly PatrolMonster[];
  readonly expedition?:Expedition;
  readonly torches:WallTorches;
  readonly goldshaft?:import('./goldshaft.ts').Goldshaft;
  onShatter?:(x:number,y:number,material:number)=>void;
  readonly king?:PatrolMonster;
  private readonly storyBoss?:PatrolMonster;
  get worldBoss() {return this.expedition?.active ?? this.storyBoss;}
  readonly storyBossHearts=new Set<BossId>();
  seamHeart?:RAPIER.Vector;
  hasSeamHeart=false;
  get maxHearts() {
    return this.expedition?.maxHearts ?? MAX_HEARTS+(this.goldshaft ?
      this.goldshaft.extraHearts+this.goldshaft.guardianHearts : this.storyBossHearts.size+Number(this.hasSeamHeart));
  }
  restoreStoryHearts(ids:readonly BossId[]=[],seamHeart=false){
    for(const id of ids)this.storyBossHearts.add(id);
    if(seamHeart){
      this.hasSeamHeart=true;
      this.seamHeart=undefined;
    }
    this.hearts=this.maxHearts;
  }
  guardianChest(){
    const p=this.player.translation();
    return this.expedition?.chestAt(p) ?? this.goldshaft?.chestAt(p);
  }
  openGuardianChest(){
    if(this.dead || this.stunned || this.bossEnding || this.rewardReveal)return false;
    if(!this.expedition && !this.goldshaft)return false;
    // Commit the entire claim before the UI starts. Saving at any point in
    // the presentation must resume with the item and an empty chest.
    const before=this.maxHearts,p=this.player.translation();
    const prize=this.expedition?.openChest(this,p) ?? this.goldshaft?.openChest(p);
    if(!prize)return false;
    const heart=this.maxHearts>before;
    if(heart)this.hearts=Math.min(this.maxHearts,this.hearts+1);
    return {...prize,heart};
  }
  private gainStoryHeart(point:RAPIER.Vector){
    this.hearts=Math.min(this.maxHearts,this.hearts+1);
    this.rewards.onHeal?.(point,this.maxHearts-1,true);
  }
  get maxAmmo(){return this.expedition?.purse.maxAmmo ?? capacity;}
  get heatProtected(){return this.goldshaft?.thermo || !!this.expedition?.relics.has('thermo');}
  get maxOxygen() {
    const base=this.goldshaft?.scuba || this.expedition?.relics.has('tank') ? 2*OXYGEN_SECONDS : OXYGEN_SECONDS;
    return base+(this.goldshaft?.discoveries.has('lake') ? 3 : this.expedition?.relics.has('mask') ? 6 : 0);
  }
  get maxFuel(){return this.goldshaft?.fuelLimit ?? (this.expedition?.relics.has('twin') ? 4.5 : FUEL_SECONDS);}
  get brew(){return this.expedition?.purse.active;}
  swingRate(tool:string){
    if(this.goldshaft && (tool==='pickaxe' || tool==='shovel')){
      const rate=tool==='pickaxe' ? this.goldshaft.pickRate : this.goldshaft.shovelRate;
      return rate*(this.goldshaft.condition(tool) ? 1 : .5)*(this.goldshaft.loadout.equipment==='gloves' ? 1.25 : 1);
    }
    return (tool==='shovel' && this.expedition?.relics.has('spade') ? 1.3 : 1)*(this.brew==='mad' && tool!=='hands' ? 2 : 1);
  }
  readonly driftwood:Driftwood[]=[];
  private readonly army:PatrolMonster[];
  private waveTime=0;
  private summoned=0;
  readonly duel:WizardDuel|null;
  readonly yeti:YetiFight|null;
  readonly jungle:Jungle|null;
  readonly grove?:Grove;
  readonly flood?:Flood;
  readonly river?:RiverTrial;
  readonly scales?:TempleScales;
  readonly alpine?:AlpinePass;
  readonly trial?:CaveTrial;
  private readonly slidingGate?:{body:RAPIER.RigidBody;x:number;base:number;travel:number};
  readonly island?:IslandTrial;
  readonly course?:DesertPlan['jumps'];
  readonly desert?:DesertPlan;
  readonly sarcophagi?:Sarcophagi;
  private springTicks=0;
  sealOpen=false;
  landings=0;
  private runStart?:RAPIER.Vector;
  get simulationTime() {return this.frame*STEP;}
  readonly cars:Car[];
  onCarBell?:(car:Car)=>void;
  private readonly platforms:MovingPlatform[]=[];
  private riding?:MovingPlatform;
  get onQuarryLift() { return this.alpine?.id===123 && this.riding?.monster===this.alpine.lift; }
  readonly ladders:Ladder[];
  readonly ziplines:readonly Zipline[];
  readonly litSignals=new Set<Zipline>();
  zipline?:Zipline;
  private releasedZipline?:Zipline;
  private transferTarget?:Zipline;
  get litCables() { return this.litSignals.size; }
  wheelsLit=0;
  get nextWheel() { return this.cave.chutes[this.wheelsLit]?.wheel; }
  get trailLocked() {
    if(this.bossEnding)return true;
    // Traversal cues and checkpoints are optional on these Story routes.
    // The Tarn key operates the current, not the exit.
    if((this.jungle || this.alpine) && !this.expedition) return !!this.keyDoor && !this.keyDoor.unlocked;
    return !!this.trial?.locked || (this.keyDoor ? !this.keyDoor.unlocked : this.needsKey) || (!!this.nextWheel && !this.nextWheel.optional) || !!this.worldBoss?.hearts ||
      !!this.course?.[this.landings] || !!this.flood?.locked || !!this.island?.locked || !!this.grove?.locked;
  }
  readonly key: RAPIER.Vector|undefined;
  hasKey=false;
  get needsKey() { return !!this.key && !this.hasKey; }
  readonly keyDoor?:KeyDoor;
  readonly storySled?:StorySled;
  keyDoorOpened=false;
  private keyUsed=false;
  restoreVault(taken:boolean,opened:boolean) {
    this.hasKey=taken;
    this.keyUsed=opened;
    if(opened)this.keyDoor?.restoreOpen();
    else this.keyDoor?.restoreClosed();
  }
  get keysCarried() {
    const looseKey=Number(this.hasKey && !this.keyUsed);
    return looseKey+(this.castle?.doors.filter(door=>door.taken && !door.unlocked).length ?? 0);
  }
  get keyRequiredAt() {
    return this.keyDoor?.needsKey ? this.keyDoor : this.castle?.doors.find(door=>door.needsKey);
  }
  private ladder?:Ladder;
  private releasedLadder?:{rung:Ladder;vertical:number};
  get climbing() { return !!this.ladder; }
  bossEnding?:BossEnding;
  rewardReveal?:RewardReveal;
  onMonsterHit?:(monster:PatrolMonster,weapon:MonsterAttack)=>void;
  readonly icicles:readonly FallingIcicle[];
  get monster() { return this.monsters[0] ?? null; }
  get activeBoss() {
    if(this.expedition)return this.expedition.active;
    if(this.goldshaft){
      const p=this.player.translation(),mine=this.goldshaft;
      return this.monsters.find(m=>m.boss && m.hearts && mine.fighting(m,p)) ?? null;
    }
    if(this.fires.length && this.protectedAtFire(this.player.translation()))return null;
    if(this.worldBoss?.hearts){
      // Introduce the Sun King when he calls his first wave. For patrols
      // close to the camp, wait until the player steps beyond its shelter.
      const start=this.worldBoss.attackFromX ?? this.worldBoss.arenaLeft-7;
      const campEdge=this.worldBoss.boss && this.fires.length ? this.fires[0].x+2.25 : -Infinity;
      const {x}=this.player.translation();
      if(this.river?.coilSealed || (x>=start && x>campEdge))return this.worldBoss;
    }
    if(this.yeti?.boss.hearts && this.yeti.inArena(this.player.translation())) return this.yeti.boss;
    if(this.duel?.engaged && this.duel.boss.hearts>0) return this.duel.boss;
    if(this.webSpider && this.webSpider.hearts>0 && this.player.translation().x>=this.spiderArenaLeft)
      return this.webSpider;
    return null;
  }
  readonly webs:SpiderWebs|null;
  readonly webSpider?:PatrolMonster;
  private readonly spiderArenaLeft:number;
  private readonly webDropSpots:readonly RAPIER.Vector[];
  stolenPickup:Pickup|null=null;
  readonly pickedUp:Upgrade[]=[];
  grappleImpact:ReturnType<Grapple['step']>=null;
  readonly ammo:Ammo;
  readonly missiles:(RAPIER.Vector & {kind:AmmoType;vx:number;vy:number;remaining:number})[]=[];
  readonly blasts:(RAPIER.Vector & {age:number;radius:number})[]=[];
  private shotDelay=0;
  get reloading(){return this.shotDelay>0;}
  private readonly arrowShape=new RAPIER.Ball(.075);
  private readonly bombShape=new RAPIER.Ball(.23);
  readonly owned = new Set<Upgrade>();
  private readonly capsule = new RAPIER.Capsule(STAND_HALF_HEIGHT-PLAYER_RADIUS,PLAYER_RADIUS);
  private readonly crouchCapsule = new RAPIER.Capsule(CROUCH_HALF_HEIGHT-PLAYER_RADIUS,PLAYER_RADIUS);
  private readonly stepProbe = new RAPIER.Capsule(.48,.31);
  private readonly crouchProbe = new RAPIER.Capsule(CROUCH_HALF_HEIGHT-PLAYER_RADIUS,.31);
  private readonly footProbe = new RAPIER.Ball(FOOT_RADIUS);
  private readonly capsuleEnd = new RAPIER.Ball(PLAYER_RADIUS);
  private readonly ball = new RAPIER.Ball(BALL_RADIUS);
  private readonly snowballShape=new RAPIER.Ball(SNOWBALL_RADIUS);
  private readonly hookShape=new RAPIER.Ball(.13);
  private readonly tileShape=new RAPIER.Cuboid(.5,.5);
  holdingSnowball=false;
  readonly snowballs:Snowball[]=[];
  readonly snowballImpacts:(RAPIER.Vector & {vx:number;monster?:PatrolMonster})[]=[];
  private stance:Stance = 'stand';
  private rollLatched = false;
  get rolling() { return this.stance==='roll'; }
  // The authored courses and Classic Cave grant both abilities together.
  get ballBoost() { return this.owned.has('roll') && (!this.expedition || this.owned.has('ballBoost')); }
  get crouching() { return this.stance==='crouch'; }
  get footOffset() { return this.rolling ? BALL_RADIUS : this.crouching ? CROUCH_HALF_HEIGHT : STAND_HALF_HEIGHT; }
  private get headCenterOffset() { return this.footOffset-PLAYER_RADIUS; }
  private get bodyWaterOffset() { return this.stance==='stand' ? .35 : .25; }
  isHeadUnderwater(p=this.player.translation()) {
    return !this.trial?.breathes(p) && this.cave.isWaterAt(p.x,p.y+(this.stance==='stand' ? .58 : .31));
  }
  private isBodyInWater(p=this.player.translation()) {
    const probe=p.y-this.bodyWaterOffset;
    const surface=this.cave.waterSurfaceAt(p.x,probe);
    if(surface<0 || probe>=surface) return false;
    // On the uphill side of a bevel a shallow stream can touch the torso
    // probe for one tick. Keep the boots planted until the water gets deep.
    if(this.grounded && Math.abs(this.normal.x)>.25 && surface<p.y+.16 &&
        this.cave.slopeFlow(p.x,p.y-this.footOffset,Math.sign(this.normal.x))>.012) return false;
    return true;
  }
  spinning = false;
  jetting = false;
  fuel = FUEL_SECONDS;
  oxygen = OXYGEN_SECONDS;
  inWater = false;
  suitHeat=0;
  bootsOff=false;
  get weighted() {return this.owned.has('gravityBoots') && !this.island?.bootsOff && !this.bootsOff;}
  toggleBoots(){
    if(!this.expedition || !this.owned.has('gravityBoots') || this.dead)return;
    this.bootsOff=!this.bootsOff;
    this.expedition.notice=this.bootsOff ? 'Gravity boots off · Swim' : 'Gravity boots on · Walk underwater';
    this.expedition.revision++;
  }
  get swimming() { return this.inWater && !this.weighted; }
  private chilledUntil=0;
  private muddyUntil=0;
  private dampUntil=0;
  get chilled() { return this.frame<this.chilledUntil; }
  get chillTint() { return Math.min(1,Math.max(0,this.chilledUntil-this.frame)/24); }
  get mudStain() { return Math.min(1,Math.max(0,this.muddyUntil-this.frame)/30); }
  get dampness() { return Math.max(0,this.dampUntil-this.frame)/DAMP_TICKS; }
  private soak(p:RAPIER.Vector) {
    this.dampUntil=this.frame+DAMP_TICKS;
    if(this.mountain || this.surface && alpineAt(p.x,p.y)) this.chilledUntil=this.frame+WATER_EFFECT_TICKS;
    if(this.goldshaft)return 0;
    const mud=this.cave.swampAt(p.x,p.y-this.bodyWaterOffset);
    if(mud>.3) this.muddyUntil=this.frame+WATER_EFFECT_TICKS;
    return mud;
  }
  private swimStrokeTicks=0;
  get swimStrokeProgress() { return this.swimStrokeTicks ? 1-this.swimStrokeTicks/SWIM_STROKE_TICKS : null; }
  drillDirection: {x:number;y:number} | null = null;
  drillImpact: TerrainImpact & {tile?:TerrainContact['tile']} | null = null;
  drillHeat = 0;
  private drillCooldownTicks = 0;
  get drillCoolingDown() { return this.drillCooldownTicks>0; }
  get drillHeatFraction() { return this.drillCoolingDown ? this.drillHeat : Math.min(1,this.drillHeat/DRILL_OVERHEAT); }
  drilling = false;
  private drillCoast = 0;
  private rollFlight = false;
  private terrain = new Map<number,{version:number; collider?:RAPIER.Collider}>();
  private normal={x:0,y:1};
  get logSurfaceSpeed() { return this.grove?.kind==='logs' && this.riding ? -mossSpeed : 0; }
  get groundSlope() { return -this.normal.x/this.normal.y; }
  private revision = -1;
  private frame = 0;
  private readonly mountain:AuthoredLevel['mountain'];
  weather=new Weather();
  get wind() { return this.weather.wind; }
  mountainDropAt(x:number) { return this.mountain?.drops.find(drop=>x>=drop.left && x<drop.right); }
  isSkyExposed(p=this.player.translation()) {
    const column=Math.floor(p.x);
    if(column<0 || column>=this.cave.width) return true;
    for(let y=Math.max(0,Math.floor(p.y+this.headCenterOffset));y<this.cave.height-(this.surface ? 1 : 0);y++) {
      if(this.cave.solid[column+y*this.cave.width]) return false;
    }
    return true;
  }
  private grace = 0;
  private jumpBuffer = 0;
  private lastWall = 0;
  private kickTicks = 0;
  private grappleJumpPending = false;
  jumped = false;
  landingSpeed = 0;
  private airborne = false;
  grounded = false;
  groundMaterial:number=Material.Air;
  slideSpeed = 0;
  wetSlide = 0;
  private moveAxis = 0;
  completed = false;
  facing = -1;
  respawns = 0;
  respawnReason:DamageCause='hazard';
  defeatedByBoss=false;
  hearts=MAX_HEARTS;
  deathTicks=0;
  private fallingTicks=0;
  deathCause:DamageCause|null=null;
  get dead() { return this.deathTicks>0; }
  hurtTicks=0;
  hurtDirection=0;
  lastDamage:DamageCause|null=null;
  onFire=false;
  inLava=false;
  private fireTicks=0;
  private fastFireTicks=0;
  private drowningTicks=0;
  private attackRecovery=0;
  get combatGrace(){return this.dead ? 0 : this.attackRecovery/ATTACK_RECOVERY_TICKS;}
  private stunTicks=0;
  private knockedDown=false;
  get knockdown() {
    return this.knockedDown ? Math.min(1,(KNOCKDOWN_TICKS-this.stunTicks+1)/12,this.stunTicks/17) : 0;
  }
  get stunned() { return this.stunTicks>0 || !!(this.yeti?.grabbing || this.yeti?.thrown); }
  private webSlowTicks=0;
  get webbed() { return this.webSlowTicks>0; }
  private lavaSinkFloor = 0;
  digCooldown = 0;

  constructor(seed?:number,level?:AuthoredLevel) {
    this.seamHeart=level?.seamHeart;
    this.fires=level?.fires ?? [];
    this.machinery=new Machinery(level?.machines);
    for(const m of this.machinery.devices)if(['coal','bell','gallery','timber'].includes(m.id))
      this.platforms.push({machine:true,monster:m.deck,height:0,halfWidth:m.width/2+.6});
    this.surface=level?.surface;
    this.spawn=level?.spawn ?? SPAWN;
    if(level?.storySled) {
      this.storySled=new StorySled();
      this.platforms.push({monster:this.storySled,height:0,halfWidth:this.storySled.width/2});
    }
    this.desert=level?.desert;
    for(const oil of this.desert?.oil ?? [])if(oil.drain!==undefined)oil.drain=0;
    this.course=level?.course ?? this.desert?.jumps;
    this.flood=level?.flood;
    this.alpine=level?.alpine;
    if(this.alpine?.id===123)this.platforms.push({monster:this.alpine.lift,height:0,halfWidth:quarryLift.width/2});
    this.trial=level?.trial;
    this.island=level?.island;
    for(const s of this.island?.pads ?? []) this.platforms.push({monster:s,height:0,halfWidth:s.width/2});
    this.river=level?.river;
    for(const s of this.river?.pads ?? []) this.platforms.push({bankAccess:s.kind==='lily' || s.kind==='raft' || s.kind==='bloom' || s.kind==='spring' || s.kind==='pan',monster:s,height:0,halfWidth:s.width/2});
    this.grove=level?.grove;
    for(const s of this.grove?.supports ?? []) this.platforms.push({bankAccess:this.grove?.kind==='sluice' || this.grove?.kind==='lift',monster:s,height:0,halfWidth:s.width/2});
    const jungle=level?.jungle ?? level?.mangrove;
    this.jungle=jungle ? new Jungle(jungle) : null;
    this.cars=(level?.tracks ?? []).map(t=>new Car(t));
    for(const car of this.cars)this.platforms.push({monster:car,height:0,halfWidth:car.track.width/2});
    this.ladders=level?.ladders?.slice() ?? [];
    if(this.surface || this.desert?.ruins.some(r=>r.enclosed))this.sarcophagi=new Sarcophagi(this.desert,this.ladders);
    // The top rung supports a step sideways. Pressing Down engages
    // the ladder and lets the player pass through the rung again.
    // Overlap the sloped collider at either lip of an Expedition shaft.
    // Otherwise a walking miner can sink below the rung before reaching it.
    for(const {x,top,landing} of this.ladders)if(landing)
      this.platforms.push({rung:true,monster:{x,y:top,hearts:1},height:0,halfWidth:this.surface ? 1.4 : 1});
    this.ziplines=level?.ziplines ?? [];
    this.key=level?.key;
    this.mountain=level?.mountain;
    this.cave=new Cave(seed,level?.layout);
    this.goldshaft=level?.goldshaft;
    if(this.goldshaft)this.hearts=this.maxHearts;
    this.torches=new WallTorches(level?.torches,seed);
    if(this.surface || this.goldshaft)this.powder=new Powder(this.cave,this.goldshaft,level?.powder);
    this.cave.onTileBroken=(x,y,m)=>{
      if(m===Material.OilShale && this.cave.freeFlow)this.oil.release(x+y*this.cave.width);
      this.powder?.broken(x,y);
      this.goldshaft?.excavate(x,y);
      this.onShatter?.(x,y,m);
    };
    this.cave.freeFlow=!!(this.surface || this.goldshaft);
    this.oil=new OilFire(this.cave,!!this.goldshaft);
    this.oil.restore(level?.oilSpills);
    this.cave.focus(this.spawn);
    this.flood?.rise(this.cave,0);
    const roster=spawnEnemies(level ?? generatedEnemies(this.cave),
      (x,y)=>!!this.mountain || !!this.surface && alpineAt(x,y));
    this.monsters=roster.monsters;
    this.king=this.monsters.find(m=>m.king);
    this.webSpider=roster.spider;
    this.duel=roster.duel;
    this.yeti=roster.yeti;
    this.icicles=[...(level?.icicles ?? []).map(placement=>new FallingIcicle(placement)),
      ...this.monsters.flatMap(enemy=>enemy.icicle ?? [])];
    if(level?.keep)this.resetThrone();
    if(this.surface){
      this.expedition=new Expedition(this);
      this.platforms.push({monster:this.expedition.city.float,height:0,halfWidth:2});
    }
    else if(this.goldshaft)this.goldshaft.prepare(this.monsters);
    else this.storyBoss=this.king ?? this.monsters.find(monster=>monster.boss);
    this.army=this.monsters.filter(monster=>monster.summoned);
    for(const log of level?.driftwood ?? []) {
      const raft={...log,rest:log.y,load:0,hearts:1};
      this.driftwood.push(raft);
      this.platforms.push({monster:raft,height:0,halfWidth:1.25});
    }
    for(const monster of this.monsters) {
      if(monster.kind==='crab') this.platforms.push({monster,...CRAB_SHELL});
      if(monster.kind==='crocodile') this.platforms.push({monster,...CROC_PLATFORM});
    }
    this.webs=level?.webSpider ? new SpiderWebs() : null;
    this.spiderArenaLeft=level?.webSpider?.arenaLeft ?? Infinity;
    this.webDropSpots=level?.webSpider?.dropSpots ?? [];
    this.grapple=new Grapple(this.cave,(origin,direction,limit)=>{
      const button=this.machinery.trace(origin,direction,limit);
      const hit=this.projectileTarget(this.hookShape,origin,direction,button?.distance ?? limit);
      if(!hit && button){
        this.machinery.start(this,button.m);
        return button.distance;
      }
      if(!hit) return;
      this.damageMonster(hit.monster,Math.sign(direction.x) || Math.sign(hit.monster.x-origin.x) || this.facing,'grapple');
      return hit.elapsed;
    });
    if(this.nextWheel) this.facing=this.nextWheel.direction;
    if(level?.startingPurse)this.expedition?.purse.restore(level.startingPurse);
    this.ammo=readAmmo(level?.startingGear ?? [],level?.startingAmmo,this.maxAmmo);
    this.pickups=level ? [...level.pickups] : placePickups(this.cave);
    for(const upgrade of level?.startingGear ?? []) this.owned.add(upgrade);
    this.physics.timestep = STEP;
    this.rebuild();
    if(this.surface) {
      const {x,length}=drawbridge,y=drawbridge.y+depth;
      this.bridge=this.physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(x,y+length/2).setRotation(-Math.PI/2));
      this.physics.createCollider(RAPIER.ColliderDesc.cuboid(length/2,.25).setFriction(0),this.bridge);
    }
    const gate=this.trial?.kind==='lantern' ? lanternRig.door : this.trial?.kind==='basin' ? basinRig.door :
      this.alpine?.id===121 ? meltGate : undefined;
    if(gate) {
      const {x,bottom,top,width}=gate;
      const base=(bottom+top)/2;
      const body=this.physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x,base));
      this.physics.createCollider(RAPIER.ColliderDesc.cuboid(width/2,(top-bottom)/2+.08),body);
      this.slidingGate={body,x,base,travel:top-bottom+.08};
    }
    if(level?.keep || level?.upper)this.castle=new CastleHall(this.physics,level.upper);
    if(level?.upper?.map.id===THRONE.id) {
      this.courtLift=this.physics.createCollider(RAPIER.ColliderDesc.cuboid((LIFT.right-LIFT.left)/2,.325)
        .setTranslation((LIFT.left+LIFT.right)/2,courtLiftY(null)-.325));
    }
    if(level?.keyDoor) this.keyDoor=new KeyDoor(this.physics,level.keyDoor.x,level.keyDoor.y);
    if(level?.leftBoundary!==undefined) {
      this.physics.createCollider(RAPIER.ColliderDesc.cuboid(.25,this.cave.height).setTranslation(level.leftBoundary-.25,0).setFriction(0));
    }
    this.player = this.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(this.spawn.x,this.spawn.y).lockRotations().setCcdEnabled(true));
    this.setPlayerCollider(this.capsule);
    this.crates=new Crates(this.physics,this.cave,this.pickups,level?.crates);
    if(this.river?.id===154)this.scales=new TempleScales(this);
    this.crateGate=level?.crateGate;
    this.rememberCheckpoint();
  }

  private get storyCheckpoint(){
    if(this.camp)return {x:this.camp.x,y:this.camp.y+.81};
    return this.alpine?.checkpoint ?? this.trial?.checkpoint ?? this.flood?.checkpoint ?? this.castle?.checkpoint ?? this.runStart;
  }
  private lastStoryCheckpoint?:RAPIER.Vector;
  checkpointProgress!:ReturnType<Game['captureProgress']>;

  private captureProgress(){
    const gear=[...this.owned];
    if(this.stolenPickup)gear.push(this.stolenPickup.kind);
    return {gear,ammo:{...this.ammo},pickups:[...this.pickups],
      hasKey:this.hasKey,keyUsed:this.keyUsed,opened:!!this.keyDoor?.unlocked,
      doors:this.castle?.doors.map(d=>({taken:d.taken,opened:d.unlocked}))};
  }
  rememberCheckpoint(){
    this.lastStoryCheckpoint=this.storyCheckpoint;
    this.checkpointProgress=this.captureProgress();
  }
  private checkStoryCheckpoint(){
    const point=this.storyCheckpoint;
    const last=this.lastStoryCheckpoint;
    if(point && (point.x!==last?.x || point.y!==last.y))this.rememberCheckpoint();
  }
  private restoreStoryProgress(){
    const saved=this.checkpointProgress;
    Object.assign(this.ammo,saved.ammo);
    this.owned.clear();
    for(const kind of saved.gear)this.owned.add(kind);
    this.pickups.splice(0,this.pickups.length,...saved.pickups);
    this.pickedUp.length=0;
    this.stolenPickup=null;
    this.restoreVault(saved.hasKey,saved.opened);
    this.keyUsed=saved.keyUsed;
    this.keyDoorOpened=false;
    this.castle?.doors.forEach((door,i)=>{
      const state=saved.doors![i];
      door.taken=state.taken;
      if(state.opened)door.restoreOpen();
      else door.restoreClosed();
    });
  }
  readonly rewards=new CombatRewards();

  restorePatrol(enemy:PatrolMonster){
    enemy.restoreSpawn();
    const item=enemy.carriedPickup?.kind;
    if(item && (this.owned.has(item) || this.pickups.some(p=>p.kind===item)))enemy.carriedPickup=undefined;
    enemy.icicle?.reset(true);
  }

  resetPatrols(camp?:RAPIER.Vector){
    this.projectiles.reset();
    this.rewards.reset();
    for(const enemy of this.monsters){
      if(enemy.summoned || enemy.bossId || enemy.blackKnight || (enemy.eliteId && !enemy.hearts))continue;
      if(camp && this.rewards.deferAtCamp(enemy,camp))continue;
      this.restorePatrol(enemy);
    }
  }

  keyTarget() {
    if(this.dead || this.stunned) return;
    const p=this.player.translation();
    if(!this.hasKey || this.keyUsed) return;
    if(this.flood?.atValve(p.x,p.y-this.footOffset))return {kind:'cistern'} as const;
    if(this.alpine?.id===127 && !this.alpine.open && Math.hypot(p.x-tarnValve.x,p.y-tarnValve.y)<1.55)
      return {kind:'tarn'} as const;
  }

  positionCourtLift(intro:number|null) {
    if(!this.courtLift)return;
    const p=this.courtLift.translation(),y=courtLiftY(intro)-.325;
    if(Math.abs(p.y-y)>.0001)this.courtLift.setTranslation({x:p.x,y});
  }

  useKey() {
    const target=this.keyTarget();
    if(!target) return;
    if(target.kind==='cistern') {
      const p=this.player.translation();
      if(!this.flood?.turn(this.cave,p.x,p.y-this.footOffset))return;
    } else if(target.kind==='tarn' && this.alpine) {
      this.alpine.open=true;
      this.alpine.checkpoint={x:39,y:27.5};
    }
    this.keyUsed=true;
    this.checkStoryCheckpoint();
    return target.kind;
  }

  // The door can keep rising during a camera cutaway with the rest of play paused.
  raiseCrateGate() {
    if(this.cratePlatePressed)this.crateGateLift=Math.min(1,this.crateGateLift+STEP/.3);
  }

  private updateCrateGate() {
    const gate=this.crateGate;
    if(!gate) return;
    const player=this.player.translation();
    if(!this.crates.active.size) {
      if(Math.hypot(player.x-gate.crateHome.x,player.y-gate.crateHome.y)>1.1) this.crates.spawn(gate.crateHome);
    }
    this.crateOnPlate=false;
    for(const crate of this.crates.active.values()) {
      if(crate===this.crates.carried || crate.burnRemaining>0) continue;
      const p=crate.body.translation(),v=crate.body.linvel();
      const dx=Math.abs(p.x-gate.plate.x),height=p.y-gate.plate.y-CRATE_HALF;
      const settled=dx<=.85 && Math.abs(height)<=.18 && Math.hypot(v.x,v.y)<=.7;
      if(gate.catchOffering){
        // Catch the vertical drop as soon as the support is dug away, before
        // a running miner can knock the box sideways into the next sand tile.
        const cell=Math.floor(gate.plate.x)+gate.plate.y*this.cave.width;
        const dropping=dx<.14 && height>0 && height<=1.1 && v.y<=0 &&
          Math.abs(v.x)<.7 && !this.cave.solid[cell];
        if(crate.body.isDynamic()){
          if(!settled && !dropping) continue;
          crate.body.setBodyType(RAPIER.RigidBodyType.Fixed,true);
          crate.body.setRotation(0,true);
          crate.collider.setEnabled(false);
          crate.collider.setCollisionGroups(0);
        }
        const remaining=Math.max(0,height-STEP*4);
        if(Math.abs(height)>.001 || dx>.001)
          crate.body.setTranslation({x:gate.plate.x,y:gate.plate.y+CRATE_HALF+remaining},true);
        if(remaining>.001) continue;
      }else if(!settled) continue;
      this.crateOnPlate=true;
      break;
    }
    const standing=Math.abs(player.x-gate.plate.x)<=.85 && Math.abs(player.y-this.footOffset-gate.plate.y)<.1;
    const {x,y,height}=gate.tiles;
    this.cratePlatePressed=standing || this.crateOnPlate;
    if(this.cratePlatePressed) {
      if(!this.crateGateOpen) this.cave.openGate(x,y,height);
      this.raiseCrateGate();
    } else if(this.crateGateOpen) {
      // Never restore solid terrain around a body already in the doorway.
      for(let row=y;row<y+height;row++) if(this.tileOccupied(x+.5,row+.5)) return;
      this.crateGateLift=Math.max(0,this.crateGateLift-STEP/.25);
      if(!this.crateGateOpen) this.cave.closeGate(x,y,height);
    }
  }

  private rebuild() {
    const chunks=this.cave.chunks;
    if(this.cave.streamed) for(const [id,old] of this.terrain) {
      if(chunks.has(id)) continue;
      if(old.collider) this.physics.removeCollider(old.collider,false);
      this.terrain.delete(id);
    }
    for(const [id,chunk] of chunks) {
      const old=this.terrain.get(id);
      if(old?.version===chunk.version) continue;
      if(old?.collider) this.physics.removeCollider(old.collider,true);
      const vertices:number[]=[], indices:number[]=[], lookup=new Map<number,number>();
      for(const edge of chunk.edges) for(const v of edge){
        const key=v.x*2 + v.y*2*(this.cave.width*2+1);
        let i=lookup.get(key);
        if(i===undefined){i=vertices.length/2; lookup.set(key,i); vertices.push(v.x,v.y);}
        indices.push(i);
      }
      const collider=indices.length ? this.physics.createCollider(RAPIER.ColliderDesc
        .polyline(Float32Array.from(vertices),Uint32Array.from(indices)).setFriction(0)) : undefined;
      this.terrain.set(id,{version:chunk.version,collider});
    }
    this.revision=this.cave.revision;
  }

  private pickaxeHeadTarget(p:RAPIER.Vector, dx:number) {
    // Follow the ground tangent uphill so a level swing can clear a low roof
    // that blocks the next stride even while the miner's center is in open air.
    const step={x:dx,y:Math.max(0,-dx*this.normal.x/this.normal.y)};
    const head=this.physics.castShape({x:p.x,y:p.y+this.headCenterOffset},0,step,this.capsuleEnd,0,.72,false,
      RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,this.player);
    if(!head || head.normal1.y>.05 || head.normal1.x*dx+head.normal1.y*step.y>=-.05) return null;

    // Slopes run between tile centers. Find the solid sample on the rock
    // side of the contact, which may be in a different cell from the tip.
    const target=this.nearbySolidTile(head.witness1.x-head.normal1.x*.01,head.witness1.y-head.normal1.y*.01);
    if(!target || !this.cave.canDig(target.x,target.y,p.x,p.y)) return null;
    return {...target,overhead:head.normal1.y<-.05};
  }

  private nearbySolidTile(contactX:number,contactY:number) {
    const x0=Math.floor(contactX-.5), y0=Math.floor(contactY-.5);
    let target:{x:number;y:number}|null=null, nearest=Infinity;
    for(let y=y0;y<=y0+1;y++) for(let x=x0;x<=x0+1;x++) {
      if(!this.cave.inside(x,y) || !this.cave.solid[x+y*this.cave.width]) continue;
      const distance=(x+.5-contactX)**2+(y+.5-contactY)**2;
      if(distance>=nearest) continue;
      target={x,y};nearest=distance;
    }
    return target;
  }

  private terrainContact(p:RAPIER.Vector,direction:RAPIER.Vector,reach:number):TerrainContact|null {
    const length=Math.hypot(direction.x,direction.y);
    if(!Number.isFinite(length) || length<.001) return null;
    const dx=direction.x/length,dy=direction.y/length;
    const hit=this.physics.castRayAndGetNormal(new RAPIER.Ray(p,{x:dx,y:dy}),reach,true,
      RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,this.player);
    if(!hit) return null;
    const x=p.x+dx*hit.timeOfImpact,y=p.y+dy*hit.timeOfImpact;
    const tile=this.nearbySolidTile(x-hit.normal.x*.04,y-hit.normal.y*.04);
    if(!tile) return null;
    return {x,y,tile,material:this.cave.solid[tile.x+tile.y*this.cave.width]};
  }

  // The capsule can straddle two rows. Measure upward cuts from the head,
  // and downhill cuts from the feet while standing on a slope.
  private digReachY(py:number,direction?:RAPIER.Vector) {
    if(direction && direction.y>0)return py+this.headCenterOffset;
    if(direction && direction.y<0 && this.grounded && direction.x*this.normal.x>0 && Math.abs(this.normal.x)>.25)
      return py-this.headCenterOffset;
    return py;
  }

  terrainImpact(direction:RAPIER.Vector,reach:number,adjacent=false):TerrainContact|null {
    const p=this.player.translation();
    let hit=this.terrainContact(p,direction,reach);
    if(!adjacent)return hit;
    const reachY=this.digReachY(p.y,direction);
    if(hit && inPickaxeReach(hit.tile.x,hit.tile.y,p.x,p.y))return hit;
    if(reachY!==p.y){
      if(!hit || !inPickaxeReach(hit.tile.x,hit.tile.y,p.x,reachY))
        hit=this.terrainContact({x:p.x,y:reachY},direction,reach);
      return hit && inPickaxeReach(hit.tile.x,hit.tile.y,p.x,reachY) ? hit : null;
    }
    // On a bevel the rounded foot rests uphill of the centre ray. If that ray
    // misses the adjacent floor, trace toward the actual sole contact instead.
    if(direction.x===0 && direction.y<0 && this.grounded && this.normal.x){
      hit=this.terrainContact(p,{
        x:-this.normal.x*PLAYER_RADIUS,
        y:-this.footOffset+PLAYER_RADIUS*(1-this.normal.y)
      },reach);
    }
    return hit && inPickaxeReach(hit.tile.x,hit.tile.y,p.x,p.y) ? hit : null;
  }

  shovelImpact(direction:RAPIER.Vector):TerrainContact|null {
    const length=Math.hypot(direction.x,direction.y);
    if(!Number.isFinite(length) || length<.001) return null;
    const p=this.player.translation(),column=Math.floor(p.x);
    const nearby=this.terrainImpact(direction,SHOVEL_SWING_REACH,true);
    const forward=Math.abs(direction.x)/length>=.42 && direction.y/length<=.17;
    if(!forward || nearby && nearby.tile.x!==column) return nearby;

    // A low ledge can block the helmet even when the centre ray is clear.
    const next=column+Math.sign(direction.x);
    if(!nearby && this.grounded && Math.abs(direction.y)/length<=.17){
      const ledge=this.terrainContact({x:p.x,y:p.y+this.headCenterOffset},direction,SHOVEL_SWING_REACH);
      if(ledge?.tile.x===next && inPickaxeReach(next,ledge.tile.y,p.x,p.y))return ledge;
    }
    // Let a forward swing scoop the next tile at boot level. Trace the scoop
    // against the same terrain contour so an intervening ledge still blocks it.
    const scoop=this.terrainContact(p,{x:next+.5-p.x,y:-this.footOffset-.10},SHOVEL_SWING_REACH);
    if(scoop?.tile.x===next && inPickaxeReach(scoop.tile.x,scoop.tile.y,p.x,p.y)) return scoop;
    // Near the crest the lower landing is out of range. Catch the downhill
    // edge of the slope underfoot, just as a diagonal pickaxe cut does.
    if(!nearby && direction.y/length<-.17 && this.grounded && direction.x*this.normal.x>0)
      return this.terrainImpact({x:0,y:-1},SHOVEL_SWING_REACH,true);
    // At the toe of a dirt slope, the obstruction can already be in
    // the same column as the miner. Catch that lip on a level swing.
    if(this.expedition && !nearby && this.grounded) {
      const lip=this.terrainContact(p,{x:Math.sign(direction.x)*.42,y:-1},SHOVEL_SWING_REACH);
      if(lip && lip.tile.x===column && lip.tile.y>=Math.floor(p.y-this.footOffset))return lip;
    }
    return nearby;
  }

  footGround(x:number,baseY:number) {
    if(this.riding && Math.abs(x-this.riding.monster.x)<this.riding.halfWidth+.25){
      const {monster,halfWidth,height}=this.riding;
      if(this.grove?.kind==='logs'){
        const dx=Math.max(-halfWidth,Math.min(halfWidth,x-monster.x));
        return {y:monster.y+mossHeight(dx),angle:-Math.asin(dx/halfWidth),material:Material.Wood};
      }
      return {y:monster.y+height,angle:0,material:Material.Air};
    }
    const ray=new RAPIER.Ray({x,y:baseY+.5},{x:0,y:-1});
    const hit=this.physics.castRayAndGetNormal(ray,1.05,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,undefined,this.player);
    if(!hit || hit.normal.y<=.65) return null;
    const y=baseY+.5-hit.timeOfImpact;
    const tile=hit.collider.parent() ? null : this.nearbySolidTile(x-hit.normal.x*.04,y-hit.normal.y*.04);
    const material=hit.collider===this.grove?.landedLog ? Material.Wood : tile ? this.cave.solid[tile.x+tile.y*this.cave.width] : Material.Air;
    return {y,angle:Math.atan2(-hit.normal.x,hit.normal.y),material};
  }

  diagonalDigHits(x:number,y:number,direction:{x:number;y:number},p=this.player.translation()) {
    return this.cave.diagonalDigHits(x,y,p.x,p.y,direction,this.digReachY(p.y,direction));
  }

  digTiles(x:number,y:number,mode:DigMode,direction:RAPIER.Vector,keyboard:boolean,p=this.player.translation()) {
    const reachY=digTool(mode)==='hands' ? p.y : this.digReachY(p.y,direction);
    return this.cave.digTiles(x,y,p.x,p.y,mode,direction,keyboard,reachY);
  }

  digTarget(dx:number, dy:number, mode:DigMode='pickaxe', keyboard=false) {
    const length=Math.hypot(dx,dy);
    if(!Number.isFinite(length) || length<.001) return null;
    const tool=digTool(mode), byHand=tool==='hands';
    const p = this.player.translation();
    if(tool==='shovel') {
      const tile=this.shovelImpact({x:dx,y:dy})?.tile;
      return tile && this.digTiles(tile.x,tile.y,tool,{x:dx,y:dy},keyboard,p).length ? tile : null;
    }
    if(tool==='pickaxe') ({x:dx,y:dy}=pickaxeAim({x:dx,y:dy},keyboard));
    else {dx/=length;dy/=length;}
    const column=Math.floor(p.x);
    if(tool==='pickaxe' && dx && dy) {
      const x=column+Math.sign(dx), y=Math.floor(p.y)+Math.sign(dy);
      return this.diagonalDigHits(x,y,{x:dx,y:dy},p).length ? {x,y} : null;
    }
    // A ladder centres the miner on the seam between two columns. Once
    // the first half of a plug is clear, aim at the other half.
    if(this.expedition && this.ladder && tool==='pickaxe' && !dx && dy){
      const y=Math.floor(p.y)+Math.sign(dy);
      for(const x of [column,2*this.ladder.x-1-column]){
        if(this.cave.canDig(x,y,p.x,p.y,tool))return {x,y};
      }
    }
    const headroom=keyboard && !dy && tool==='pickaxe' && this.grounded ? this.pickaxeHeadTarget(p,dx) : null;
    const reachY=!byHand && dy>0 ? p.y+this.headCenterOffset : p.y;
    for (let d=.6;!byHand || d<=HAND_REACH;d+=.2) {
      const x = Math.floor(p.x + dx * d), y = Math.floor(p.y + dy * d);
      if(!byHand && !inPickaxeReach(x,y,p.x,reachY)) break;
      // Keep diagonal hand digs ahead of the miner on flat ground.
      if(keyboard && dx && dy && x===column) continue;
      if(this.cave.inside(x,y) && this.cave.solid[x+y*this.cave.width]) {
        if(headroom && (x-headroom.x)*dx>=(headroom.overhead ? 0 : 1)) break;
        return this.cave.canDig(x,y,p.x,reachY,tool) ? {x,y} : null;
      }
      if(!keyboard && !dy && this.cave.inside(x,y+1) && this.cave.solid[x+(y+1)*this.cave.width]) {
        return this.cave.canDig(x,y+1,p.x,p.y,tool) ? {x,y:y+1} : null;
      }
    }
    if(tool==='pickaxe' && !dx && dy<0 && this.grounded && this.normal.x){
      const tile=this.terrainImpact({x:dx,y:dy},1.55,true)?.tile;
      return tile && this.cave.canDig(tile.x,tile.y,p.x,p.y,tool) ? tile : null;
    }
    return headroom ? {x:headroom.x,y:headroom.y} : null;
  }

  dig(x: number, y: number, mode:DigMode='pickaxe', direction?:{x:number;y:number}, keyboard=false) {
    const tool=digTool(mode);
    if(this.dead || this.stunned || this.digCooldown>0 || (tool!=='hands' && !this.owned.has(tool))) return false;
    const p = this.player.translation();
    const reachY=tool==='hands' ? p.y : this.digReachY(p.y,direction);
    if(!this.cave.dig(x,y,p.x,p.y,tool,direction,keyboard,reachY,tool==='pickaxe' && ((this.goldshaft?.pickLevel ?? 0)>=2 || this.expedition?.relics.has('hammer')))) return false;
    this.digCooldown = tool==='hands' ? .65 : .16/this.swingRate(tool);
    if(tool!=='hands')this.goldshaft?.wearTool(tool);
    return true;
  }

  jump() {
    if(this.dead || this.stunned) return;
    this.jumpBuffer=.12;
    if(this.grapple.attached || this.jungle?.held || this.zipline || this.goldshaft?.carts.riding) {
      this.goldshaft?.carts.release();
      if(this.zipline?.transfer)
        this.transferTarget=this.ziplines[this.ziplines.indexOf(this.zipline)+1];
      this.releasedZipline=this.zipline;
      this.zipline=undefined;
      this.jungle?.release();
      this.grapple.release();
      this.grappleJumpPending=true;
    }
  }

  useGrapple(direction:RAPIER.Vector) {
    if(this.owned.has('grapple') && !this.dead && !this.stunned && !this.rolling && !this.carrying)
      this.grapple.toggle(this.player.translation(),direction);
  }

  cleanseStatusEffects() {
    this.onFire=false;
    this.knockedDown=false;
    this.fireTicks=this.fastFireTicks=this.attackRecovery=this.stunTicks=this.webSlowTicks=0;
    if(this.lastDamage==='poison' || this.lastDamage==='lava') {
      this.lastDamage=null;
      this.hurtTicks=0;
    }
  }

  requestStance(next:'stand'|'roll') {
    if(this.dead || this.stunned) return;
    if(next==='roll' && (!this.owned.has('roll') || this.carrying)) return;
    this.rollLatched=next==='roll';
  }

  thornTarget(direction:RAPIER.Vector,keyboard=false) {
    if(!this.jungle || !this.owned.has('pickaxe') || this.dead || this.stunned || this.rolling || this.carrying) return null;
    const aim=pickaxeAim(direction,keyboard);
    if(aim.y>0 || (!aim.x && !aim.y)) return null;
    const p=this.player.translation();
    let target:{x:number;y:number;thorn:RAPIER.Vector}|null=null,nearest=Infinity;
    for(const thorn of this.jungle.thorns) {
      if(!inPickaxeReach(thorn.x,thorn.y,p.x,p.y) || !this.jungle.hasThorn(thorn,this.cave.solid)) continue;
      const x=thorn.x+.5,y=thorn.y+.35,dx=x-p.x,dy=y-p.y;
      // The forward arc reaches low brush. A straight down strike only
      // clears the bush directly underfoot, never one on the next ledge.
      if(aim.x ? dx*aim.x<0 : thorn.x!==Math.floor(p.x)) continue;
      if(dy>.3 || (!aim.y && dy<-.85)) continue;
      const distance=Math.hypot(dx,dy);
      if(distance>=nearest || this.terrainContact(p,{x:dx,y:dy},distance)) continue;
      nearest=distance;
      target={x,y,thorn};
    }
    return target;
  }

  strikeThorn(direction:RAPIER.Vector,keyboard=false) {
    const hit=this.thornTarget(direction,keyboard);
    if(!hit || this.digCooldown>0) return null;
    this.jungle!.thorns.delete(hit.thorn);
    this.digCooldown=.16;
    return hit;
  }

  monsterTarget(direction:RAPIER.Vector,tool:MonsterWeapon,keyboard=false) {
    if(!this.monsters.length || this.dead || this.stunned || !this.owned.has(tool) || this.carrying) return null;
    const p=this.player.translation();
    const origin={x:p.x,y:p.y-(keyboard && !direction.y ? .24 : 0)};
    let target:(RAPIER.Vector & {monster:PatrolMonster})|null=null,nearest=Infinity;
    for(const monster of this.monsters) {
      if(!monster.ready || monster.dive || monster.concealed || this.waitingInCourt(monster))continue;
      const point=monster.strikePoint(this.physics,origin,direction);
      if(!point) continue;
      const distance=Math.hypot(point.x-origin.x,point.y-origin.y);
      if(distance<nearest) {nearest=distance;target={...point,monster};}
    }
    return target;
  }

  strikeMonster(direction:RAPIER.Vector,tool:MonsterWeapon,keyboard=false) {
    const point=this.monsterTarget(direction,tool,keyboard);
    if(!point) return null;
    const {monster}=point;
    const away=Math.sign(monster.x-this.player.translation().x) || this.facing;
    if(!this.damageMonster(monster,away,tool)) return null;
    if(monster.blockFlash) this.digCooldown=Math.max(this.digCooldown,.24);
    return point;
  }

  private waitingInCourt(m:PatrolMonster){
    const e=this.expedition;
    return !!e && (m.king && e.abyss.seated || m.blackKnight && !e.active?.king || m.demon && !!m.hearts && !e.active?.demon);
  }

  private damageMonster(monster:PatrolMonster,away:number,attack:MonsterAttack) {
    if(this.bossEnding || this.waitingInCourt(monster))return false;
    if(this.castle && monster===this.duel?.boss && !this.duel.engaged)return false;
    if(this.river?.waitingForCoil && monster===this.worldBoss)return false;
    if(this.fires.length && this.protectedAtFire(this.player.translation()) && monster.bossId)return false;
    if(this.expedition?.bosses.has(monster) && this.expedition.active!==monster)return false;
    if(this.goldshaft && monster.boss && this.activeBoss!==monster)return false;
    if(monster.vulnerableFromX!==undefined && this.player.translation().x<monster.vulnerableFromX) return false;
    const relics=this.expedition?.relics;
    const enhanced=this.goldshaft?.enhanced(attack) || !!relics && (attack==='pickaxe' && relics.has('hammer') || attack==='shovel' && relics.has('spade') ||
      attack==='drill' && relics.has('cooler') || attack==='grapple' && relics.has('cable'));
    this.expedition?.purse.breakVeil();
    if(!monster.hit(away,attack,enhanced)) return false;
    if(!monster.blockFlash) this.onMonsterHit?.(monster,attack);
    const fight=this.expedition?.bosses.get(monster);
    if(monster.hearts)return true;
    const id=monster.bossId;
    this.rewards.onScore?.(id ? 'boss' : 'kill',monster.center);
    // The Expedition king already has a longer, playable transformation scene.
    if(id && !(fight && monster.king)){
      const drop=this.goldshaft && monster.spawnPoint.warden ? this.goldshaft.chestPosition(monster) :
        fight && fight.reward!=='key' && fight.reward!=='crown' ? bossChests.find(c=>c.id===fight.id) :
        fight?.reward ? treasures.find(t=>t.id===fight.reward) ?? {x:fight.x,y:fight.y+.8} :
        id==='king' && this.castle ? {x:KEEP.cage,y:KEEP.throne+1.3} :
        monster.carriedPickup ?? (id==='wizard' && this.castle && this.key ? {x:monster.x,y:this.key.y} : undefined);
      if(monster===this.webSpider)this.webs?.clear();
      if(monster===this.yeti?.boss)this.yeti.clear();
      if(monster===this.duel?.boss)this.duel.clearMagic();
      if(monster.demon)this.expedition?.abyss.clear();
      monster.arsenal?.clear();
      monster.slam?.clear();
      this.bossEnding=new BossEnding(monster,id,fight,drop);
    }else{
      if(fight)this.expedition!.victory(this,fight);
      this.releaseLoot(monster);
    }
    return true;
  }

  private releaseLoot(monster:PatrolMonster,origin=monster.center){
    const id=monster.bossId;
    if(this.goldshaft){
      this.goldshaft.defeated(monster);
    }else if(id && !this.expedition && !this.storyBossHearts.has(id)){
      this.storyBossHearts.add(id);
      this.gainStoryHeart(monster.center);
    }
    if(id)this.rewards.bossBurst(origin,!!(this.expedition || this.goldshaft));
    this.rewards.defeat(this,monster);
    if(monster.carriedPickup) {
      const pickup=monster.carriedPickup;
      monster.carriedPickup=undefined;
      if(!this.owned.has(pickup.kind)) {
        const floor=this.footGround(monster.x,monster.y);
        const dryFloor=floor && !this.cave.isWaterAt(monster.x,floor.y+.25) &&
          lavaDepthAt(this.cave.lava,this.cave.solid,this.cave.width,this.cave.height,this.frame*STEP,{x:monster.x,y:floor.y})===null;
        this.pickups.push(dryFloor ? {kind:pickup.kind,x:monster.x,y:floor.y+.82} : pickup);
      }
    }
  }

  scoopSnowball() {
    if(this.dead || this.stunned || this.rolling || this.carrying || this.holdingSnowball ||
        !this.grounded || this.groundMaterial!==Material.Snow || this.inWater) return false;
    const {x,y}=this.player.translation();
    if(this.cave.isWaterAt(x,y-this.footOffset+.07)) return false;
    this.holdingSnowball=true;
    return true;
  }

  throwSnowball(direction:RAPIER.Vector) {
    if(!this.holdingSnowball || this.dead || this.stunned || this.rolling || this.carrying) return false;
    const length=Math.hypot(direction.x,direction.y);
    if(!Number.isFinite(length) || length<.001 || this.snowballs.length>=MAX_SNOWBALLS) return false;
    const {x,y}=this.player.translation();
    const position={x,y:y-.14};
    const velocity={x:direction.x/length*SNOWBALL_SPEED,y:direction.y/length*SNOWBALL_SPEED+.9};
    this.expedition?.purse.breakVeil();
    this.snowballs.push({position,previous:position,velocity,remaining:1.15});
    this.holdingSnowball=false;
    return true;
  }

  private projectileTarget(shape:RAPIER.Shape,origin:RAPIER.Vector,velocity:RAPIER.Vector,limit:number) {
    let target:{monster:PatrolMonster;elapsed:number}|undefined;
    for(const monster of this.monsters) {
      if(!monster.hearts || monster.dive || monster.concealed || this.waitingInCourt(monster)) continue;
      const elapsed=monster.projectileHit(shape,origin,velocity,limit);
      if(elapsed!==undefined && elapsed<limit) {
        target={monster,elapsed};
        limit=elapsed;
      }
    }
    return target;
  }

  fireWeapon(kind:AmmoType,aim:RAPIER.Vector){
    if(!this.owned.has(kind) || !this.ammo[kind] || this.shotDelay>0 || this.dead || this.stunned ||
       this.rolling || this.carrying || this.zipline || this.bossEnding || this.grapple.deployed)return false;
    const length=Math.hypot(aim.x,aim.y);
    if(!Number.isFinite(length) || length<.001)return false;
    const bow=kind==='bow',speed=bow ? 21 : 10.5;
    this.ammo[kind]--;
    this.shotDelay=bow ? .36 : .85;
    this.expedition?.purse.breakVeil();
    const {x,y}=this.player.translation();
    this.missiles.push({kind,x,y,vx:speed*aim.x/length,vy:speed*aim.y/length+(bow ? 0 : 4),
      remaining:bow ? 1 : 1.25});
    return true;
  }

  private explode(p:RAPIER.Vector,powder=false,radius=2.5){
    const player=this.player.translation();
    if(powder && !this.dead && !this.attackRecovery && this.brew!=='ghost' &&
       Math.hypot(player.x-p.x,player.y-p.y)<radius+.1 && this.powder?.clear(p,player)){
      this.knockBack('blast',Math.sign(player.x-p.x) || this.facing);
    }
    this.blasts.push({x:p.x,y:p.y,age:0,radius});
    for(const enemy of this.monsters){
      if(!enemy.hearts || enemy.dive || enemy.concealed)continue;
      for(const target of enemy.damageCentersFrom(p.x)){
        const dx=target.x-p.x,dy=target.y-p.y;
        if(Math.hypot(dx,dy)>radius+.5)continue;
        if(powder ? !this.powder?.clear(p,target) :
           this.physics.castRay(new RAPIER.Ray(p,{x:dx,y:dy}),1,true,RAPIER.QueryFilterFlags.ONLY_FIXED))continue;
        this.damageMonster(enemy,Math.sign(dx) || this.facing,'bombs');
        break; // One blast can reach both eyes, but only deals damage once.
      }
    }
    // Resolve cover against the intact wall before opening the passage.
    if(this.powder)this.powder.blast(p,this.oil,radius);
    else this.cave.blast(p.x,p.y);
  }

  private updateMissiles(){
    this.shotDelay=Math.max(0,this.shotDelay-STEP);
    for(let i=this.blasts.length-1;i>=0;i--)if((this.blasts[i].age+=STEP)>.35)this.blasts.splice(i,1);
    for(let i=this.missiles.length-1;i>=0;i--){
      const shot=this.missiles[i],bomb=shot.kind==='bombs';
      shot.remaining-=STEP;
      shot.vy-=(bomb ? 18 : 2)*STEP;
      const v={x:shot.vx,y:shot.vy},shape=bomb ? this.bombShape : this.arrowShape;
      const wall=this.physics.castShape(shot,0,v,shape,0,STEP,true,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,this.player);
      const limit=wall?.time_of_impact ?? STEP;
      const hit=this.projectileTarget(shape,shot,v,limit);
      const elapsed=hit?.elapsed ?? limit;
      if(!bomb && this.powder){
        const speed=Math.hypot(v.x,v.y) || 1;
        const dir={x:v.x/speed,y:v.y/speed};
        const target=this.machinery.trace(shot,dir,speed*elapsed,'bullseye');
        if(target){
          this.machinery.start(this,target.m);
          this.missiles.splice(i,1);
          continue;
        }
        if(this.powder.strike(shot,dir,speed*elapsed+.34)){
          this.missiles.splice(i,1);
          continue;
        }
      }
      shot.x+=v.x*elapsed;
      shot.y+=v.y*elapsed;
      if(bomb && !hit && shot.remaining>0){
        if(wall){
          // A thrown bomb settles on the floor, or drops straight down a wall.
          shot.vx=shot.vy=0;
          shot.x+=wall.normal1.x*.002;
          shot.y+=wall.normal1.y*.002;
        }
        continue;
      }
      if(!hit && !wall && shot.remaining>0)continue;
      if(bomb)this.explode(shot);
      else if(hit)this.damageMonster(hit.monster,Math.sign(v.x) || this.facing,'bow');
      this.missiles.splice(i,1);
    }
  }

  private updateSnowballs() {
    for(let i=this.snowballs.length-1;i>=0;i--) {
      const snowball=this.snowballs[i],{position,velocity}=snowball;
      velocity.y-=SNOWBALL_GRAVITY*STEP;
      const obstruction=this.physics.castShape(position,0,velocity,this.snowballShape,0,STEP,true,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,snowball.hostile ? undefined : this.player);
      const limit=obstruction?.time_of_impact ?? STEP;
      const hit=snowball.hostile ? undefined : this.projectileTarget(this.snowballShape,position,velocity,limit);
      const elapsed=hit?.elapsed ?? limit,target=hit?.monster;
      snowball.previous=position;
      snowball.position={x:position.x+velocity.x*elapsed,y:position.y+velocity.y*elapsed};
      snowball.remaining-=STEP;
      if(target || obstruction) {
        if(snowball.hostile && obstruction?.collider.parent()===this.player && !this.attackRecovery && !this.dead)
          this.knockBack('snowball',Math.sign(velocity.x) || 1);
        if(target) this.damageMonster(target,Math.sign(velocity.x) || Math.sign(target.x-position.x) || 1,'snowball');
        this.snowballImpacts.push({...snowball.position,vx:velocity.x,monster:target});
        this.snowballs.splice(i,1);
      } else if(snowball.remaining<=0) this.snowballs.splice(i,1);
    }
  }

  private setPlayerCollider(shape:RAPIER.Shape) {
    // Replace resting contacts along with the shape so the old capsule can't
    // push the miner upward after a crouch.
    if(this.player.numColliders()) this.physics.removeCollider(this.player.collider(0),true);
    this.physics.createCollider(new RAPIER.ColliderDesc(shape).setFriction(0).setRestitution(0),this.player);
  }

  private readonly tileOccupied=(x:number,y:number)=>
    !!this.physics.intersectionWithShape({x,y},0,this.tileShape,RAPIER.QueryFilterFlags.ONLY_DYNAMIC) ||
    this.monsters.some(monster=>monster.hearts>0 && Math.abs(monster.x-x)<.5+monster.rules.halfWidth &&
      Math.abs(monster.y+monster.rules.centerY-y)<.5+monster.rules.halfHeight);

  private updateStance(wanted:Stance) {
    if(wanted===this.stance || wanted==='crouch' && !this.grounded) return;
    const p=this.player.translation();
    const height=wanted==='roll' ? BALL_RADIUS : wanted==='crouch' ? CROUCH_HALF_HEIGHT : STAND_HALF_HEIGHT;
    const shape=wanted==='roll' ? this.ball : wanted==='crouch' ? this.crouchCapsule : this.capsule;
    const needsClearance=wanted==='roll' || height>this.footOffset;
    // Keep the feet planted on the ground and the center on its path during an aerial tuck.
    const aerialTuck=!this.grounded && (wanted==='roll' || this.rolling);
    const center=aerialTuck ? p : {x:p.x,y:p.y+height-this.footOffset+(needsClearance ? .01 : 0)};
    if(this.grounded && (wanted==='roll' || this.rolling)) {
      // The wider ball touches a ramp higher up, even just before the slope
      // begins. Probe with the incoming radius, in both directions of the swap.
      const foot=wanted==='roll' ? this.ball : this.capsuleEnd;
      const lift=.08;
      const from={x:p.x,y:p.y-this.footOffset+foot.radius+lift};
      const support=this.physics.castShape(from,0,{x:0,y:-1},foot,0,2*lift,true,
        undefined,undefined,undefined,this.player);
      if(support && support.time_of_impact>0 && support.normal1.y>.65)
        center.y+=lift-support.time_of_impact;
    }
    if(needsClearance && this.physics.intersectionWithShape(center,0,shape,
        undefined,undefined,undefined,this.player)) return;
    this.player.setTranslation(center,true);
    this.setPlayerCollider(shape);
    this.stance=wanted;
  }

  private readonly heatDrill=(material:number)=>{
    const hardness=MATERIAL_HARDNESS[material];
    const heatFactor=this.goldshaft?.drillHeatFactor ?? (this.expedition?.relics.has('cooler') ? .65 : 1);
    const firstContactHeat=heatFactor*.76*hardness/MATERIAL_HARDNESS[Material.Obsidian];
    this.drillHeat=Math.max(firstContactHeat,this.drillHeat+hardness*DRILL_HEAT_PER_HARDNESS*heatFactor);
  };

  private updateDrill(held:boolean, axis:number, vertical:number, aim?:AbilityInput['drillAim']) {
    const wasDrilling=this.drilling;
    this.drilling=false;
    this.drillImpact=null;
    const activated=held && this.owned.has('drill') && !this.goldshaft?.drillBroken;
    if(!activated && this.drillHeat===0) {
      this.drillDirection=null;
      this.drillCoast=0;
      return;
    }
    const p=this.player.translation();
    const dir=aim || !this.drillDirection ? drillAim(axis,vertical,this.facing,this.player.linvel(),aim) : this.drillDirection;
    const submerged=DRILL_WATER_SAMPLES.some(distance=>this.cave.isWaterAt(p.x+dir.x*distance,p.y+dir.y*distance));
    if(this.drillCoolingDown) {
      const rate=(submerged ? DRILL_WATER_COOLDOWN_TICKS : 1)*(this.expedition?.purse.upgrades.has('quench') ? 2 : 1);
      this.drillCooldownTicks=Math.max(0,this.drillCooldownTicks-rate);
      this.drillHeat=this.drillCooldownTicks/DRILL_COOLDOWN_TICKS;
    } else {
      // Short gaps in a dry bore shed less heat than a break from drilling.
      const coolingRate=submerged ? DRILL_WATER_COOLING_RATE : activated && wasDrilling ? .12 : .55;
      this.drillHeat=Math.max(0,this.drillHeat-STEP*coolingRate);
    }
    if(!activated || this.drillCoolingDown) {
      this.drillDirection=null;
      this.drillCoast=0;
      return;
    }
    this.drillDirection=dir;
    const struck=this.strikeMonster(dir,'drill')?.monster;
    if(!struck)this.powder?.strike(this.player.translation(),dir,1.3);
    if(!submerged && this.expedition && struck && (struck.king || struck.demon || struck.blackKnight)){
      // The bit heats against royal armour even when it hits no terrain.
      this.drillHeat+=this.expedition.relics.has('cooler') ? .14 : .22;
    }
    // Sample the face before cutting it. The bore can also hit rock beside the ray.
    const face=this.terrainImpact(dir,1.2);
    let cutMaterial:number=Material.Air;
    const removed=this.cave.drillAhead(p.x,p.y,dir.x,dir.y,(material,i)=>{
      if(MATERIAL_HARDNESS[material]>MATERIAL_HARDNESS[cutMaterial]) cutMaterial=material;
      if(!submerged) this.heatDrill(material);
      if(!submerged && material===Material.OilShale && this.drillHeatFraction>=.7)this.oil.igniteEdges(i);
    });
    if(removed)this.goldshaft?.wearTool('drill',removed);
    this.drillImpact=face ?? (removed ? {x:p.x+dir.x*1.05,y:p.y+dir.y*1.05,material:cutMaterial} : null);
    // Bridge the small spaces between terrain samples, then release the
    // thrust at a cavern opening so the cut ends cleanly.
    if(this.drillHeat>=DRILL_OVERHEAT) {
      this.drillCooldownTicks=DRILL_COOLDOWN_TICKS;
      this.drillHeat=1;
      this.drillCoast=0;
    } else {
      this.drillCoast=removed ? .17 : Math.max(0,this.drillCoast-STEP);
    }
    // The bit can cut overhead, but climbing still needs a ladder, jump
    // or jet pack. Never carry a previous bore's drive into an upward aim.
    if(dir.y>0)this.drillCoast=0;
    this.drilling=this.drillCoast>0;
  }

  private stepOntoLedge(p:RAPIER.Vector, direction:number) {
    // Test the whole capsule along the three legs of the step. The slightly
    // smaller probe clears resting contacts while still detecting walls and roofs.
    const cast=(position:RAPIER.Vector,velocity:RAPIER.Vector,distance:number)=>
      this.physics.castShape(position,0,velocity,this.crouching ? this.crouchProbe : this.stepProbe,0,distance,true,
        undefined,undefined,undefined,this.player);
    const lift=MAX_STEP_UP+STEP_CLEARANCE;
    if(cast(p,{x:0,y:1},lift)) return null;
    const raised={x:p.x,y:p.y+lift};
    if(cast(raised,{x:direction,y:0},STEP_FORWARD)) return null;
    const ahead={x:p.x+direction*STEP_FORWARD,y:raised.y};
    const support=cast(ahead,{x:0,y:-1},lift);
    if(!support || support.normal1.y<=.65) return null;
    const rise=lift-support.time_of_impact+.01/support.normal1.y+.003;
    if(rise<.08 || rise>MAX_STEP_UP) return null;
    const position={x:ahead.x,y:p.y+rise};
    // Confirm the real collider fits at the landing point, including its skin.
    if(this.physics.intersectionWithShape(position,0,this.crouching ? this.crouchCapsule : this.capsule,
        undefined,undefined,undefined,this.player)) return null;
    return {position,normal:support.normal1,timeOfImpact:this.footOffset};
  }

  private footSupport(p:RAPIER.Vector) {
    // The rounded foot can rest on a bevel even when the center ray misses it.
    const offset=this.footOffset-PLAYER_RADIUS;
    const hit=this.physics.castShape({x:p.x,y:p.y-offset},0,{x:0,y:-1},this.footProbe,0,.17,true,
      undefined,undefined,undefined,this.player);
    if(!hit) return null;
    const normal={x:-hit.normal2.x,y:-hit.normal2.y};
    if(normal.y<=.65) return null;
    return {normal,collider:hit.collider,timeOfImpact:offset+hit.time_of_impact+FOOT_RADIUS*normal.y};
  }

  get carrying(){return !!(this.crates.carried || this.powder?.carried);}
  private dropCarriedCrate() {
    this.powder?.release(this.player.translation(),{x:this.facing,y:0},false);
    if(this.crates.carried && !this.crates.drop(this.player,this.facing))
      this.crates.smash(this.crates.carried,this.player.translation());
  }

  private stopPlayer() {
    this.goldshaft?.carts.release();
    this.jungle?.reset();
    this.projectiles.reset();
    for(const monster of this.monsters) monster.cannon?.clear();
    this.worldBoss?.arsenal?.clear();
    this.riding=undefined;
    this.ladder=undefined;
    this.zipline=this.releasedZipline=this.transferTarget=undefined;
    for(const line of this.ziplines) line.bend=0;
    if(this.ziplines[0]?.transfer) this.litSignals.clear();
    this.releasedLadder=undefined;
    this.grapple.release();
    this.grappleImpact=null;
    this.grappleJumpPending=false;
    this.lastWall=this.kickTicks=0;
    this.player.setLinvel({x:0,y:0},true);
    this.holdingSnowball=false;
    this.missiles.length=this.blasts.length=this.shotDelay=0;
    this.snowballs.length=0;
    this.airborne=this.grounded=this.inWater=false;
    this.groundMaterial=Material.Air;
    this.wetSlide=this.slideSpeed=this.moveAxis=0;
    this.stance='stand';
    this.rollLatched=false;
    this.spinning=this.jetting=this.drilling=this.rollFlight=false;
    this.drillDirection=this.drillImpact=null;
    this.drillCoast=this.drillHeat=this.drillCooldownTicks=this.grace=this.jumpBuffer=0;
    this.swimStrokeTicks=0;
    this.stunTicks=0;
    this.knockedDown=false;
  }

  crossPortal(gate:Passage) {
    if(!this.expedition?.linked(gate) || this.dead || portalAt(this.player.translation())!==gate || !safeLanding(this,gate.to))return false;
    this.dropCarriedCrate();
    this.stopPlayer();
    this.expedition.leave(this);
    this.expedition.gliding=false;
    const landing={x:gate.to.x,y:gate.to.y+STAND_HALF_HEIGHT+.04};
    this.player.setTranslation(landing,true);
    this.cave.focus(landing);
    this.rebuild();
    this.setPlayerCollider(this.capsule);
    this.player.setGravityScale(1,true);
    this.expedition.arrive(gate);
    this.expedition.survey(this,landing);
    return true;
  }

  private respawn(reason:Game['respawnReason']) {
    this.respawnReason=reason;
    this.defeatedByBoss=!!this.worldBoss && Math.abs(this.worldBoss.x-this.player.translation().x)<4;
    this.dropCarriedCrate();
    this.stopPlayer();
    this.river?.resetCoil(this);
    this.island?.resetRace(this.landings);
    this.island?.resetRaft();
    this.flood?.reset(this.cave);
    this.trial?.reset(this.cave);
    if(this.expedition){
      // Leaving the map bounds can bypass the damage animation.
      if(!this.deathCause)this.expedition.onDeath(this);
      if(this.expedition.addTorches(this.expedition.torchCapacity))this.expedition.revision++;
      if(this.expedition.relics.has('bearskin') && this.expedition.checkpoint)this.expedition.bearskin=1;
      this.expedition.leave(this);
      if(this.stolenPickup)this.owned.add(this.stolenPickup.kind);
      this.stolenPickup=null;
      this.pickedUp.length=0;
    }else if(this.goldshaft){
      if(!this.deathCause)this.goldshaft.dropGold(this);
      this.goldshaft.rescue();
      const shift=-this.goldshaft.offset;
      this.goldshaft.shift(this.cave,0);
      this.oil.reindex(shift);
      this.powder?.reindex(shift);
      this.monsters=this.goldshaft.residents(this.cave,[],0);
      this.pickedUp.length=0;
    }else this.restoreStoryProgress();
    this.resetPatrols();
    for(const enemy of this.monsters)if(enemy.bossId)enemy.resetBoss();
    this.player.setTranslation(this.goldshaft?.home() ?? this.expedition?.checkpoint ?? this.lastStoryCheckpoint ?? this.spawn,true);
    if(this.cave.streamed) {
      this.cave.focus(this.player.translation());
      this.rebuild();
    }
    this.setPlayerCollider(this.capsule);
    this.player.setGravityScale(1,true);
    this.player.setEnabled(true);
    this.fuel=this.maxFuel;
    this.suitHeat=0;
    this.oxygen=this.maxOxygen;
    this.hearts=this.maxHearts;
    this.deathCause=this.lastDamage=null;
    this.springTicks=0;
    this.attackRecovery=this.hurtTicks=this.drowningTicks=0;
    this.chilledUntil=this.muddyUntil=this.dampUntil=0;
    this.inLava=false;
    this.webs?.clear();
    this.yeti?.clear();
    this.summoned=this.waveTime=0;
    for(const soldier of this.army) soldier.setSummoned(false);
    for(const log of this.driftwood) {log.load=0;log.y=log.rest;}
    this.combatStarted=false;
    this.duel?.reset();
    if(this.castle)this.resetThrone();
    for(const icicle of this.icicles) icicle.reset(this.icicleSupported(icicle));
    this.cleanseStatusEffects();
    this.respawns++;
  }

  private takeDamage(amount:number,cause:DamageCause,lavaDepth:number|null=null) {
    if(this.dead || this.bossEnding) return;
    const purse=this.expedition?.purse;
    const e=this.expedition;
    const armour=e?.bearskin ?? this.goldshaft?.shield;
    if(armour && !['radiation','sickness','sand','oxygen','hazard','lava','fall','avalanche','thorns','spikes','maiden','pendulum'].includes(cause)){
      const absorbed=Math.min(armour,amount);
      if(e){e.bearskin-=absorbed;e.revision++;}
      else if(this.goldshaft)this.goldshaft.shield-=absorbed;
      amount-=absorbed;
    }
    if(purse?.bonus){
      const absorbed=Math.min(purse.bonus,amount);
      amount-=absorbed;purse.bonus-=absorbed;
      this.expedition!.revision++;
    }
    this.hearts=Math.max(0,this.hearts-amount);
    this.lastDamage=cause;
    this.hurtTicks=HURT_TICKS;
    this.hurtDirection=0;
    if(this.hearts) return;

    this.expedition?.onDeath(this);
    this.goldshaft?.dropGold(this);
    this.deathCause=cause;
    this.deathTicks=DEATH_TICKS;
    this.fallingTicks=0;
    this.onFire=cause==='lava';
    const p=this.player.translation();
    const velocity=this.player.linvel();
    const standingY=p.y-this.footOffset+STAND_HALF_HEIGHT;
    this.dropCarriedCrate();
    this.stopPlayer();
    if(lavaDepth===null) {
      // The torso keeps its momentum and falls onto the terrain even if
      // the fatal blow landed in midair. A round collider lets it tip over.
      this.setPlayerCollider(this.capsuleEnd);
      this.inWater=cause==='oxygen';
      this.player.setGravityScale(this.inWater ? 0 : 1,true);
      this.player.setLinvel({x:velocity.x*.4,y:this.inWater ? Math.max(-.3,Math.min(.6,velocity.y)) :
        cause==='fall' ? 0 : Math.min(1.7,velocity.y+1.7)},true);
      return;
    }
    this.player.setTranslation({x:p.x,y:standingY},false);
    this.player.setEnabled(false);
    this.lavaSinkFloor=standingY-Math.max(0,lavaDepth-.02);
  }

  private updateCourse(p:RAPIER.Vector) {
    const jumps=this.course;
    if(this.desert?.seal && !this.sealOpen)this.machinery.weigh(this);
    if(!this.grounded || this.jumped || !jumps?.[this.landings] ||
      this.jungle?.plan.slug==='temple' && !this.hasKey) return;
    const foot=p.y-this.footOffset;
    const leap=jumps[this.landings];
    if((p.x-leap.lip)*leap.direction<.6 && Math.abs(foot-leap.top)<.75) {
      this.runStart={x:leap.restart,y:(leap.restartY ?? leap.top)+.81};
    }
    // Alternate routes can rejoin on any later platform. The powder switches
    // are physical triggers and still need to be reached in sequence, on time.
    const powderRace=this.island?.id===216;
    if(powderRace && this.island?.missedSwitch)return;
    const last=powderRace ? this.landings : jumps.length-1;
    for(let i=last;i>=this.landings;i--) {
      const landing=jumps[i];
      if(p.x<landing.left-.25 || p.x>landing.right+.25 || Math.abs(foot-landing.y)>=.8)continue;
      this.landings=i+1;
      this.runStart={x:landing.direction>0 ? landing.left+1 : landing.right-1,y:landing.y+.81};
      break;
    }
  }

  private quicksand(x:number,foot:number){
    const sand=this.desert?.sand.find(b=>within(b,x,foot,4,.03));
    if(sand)return sand;
    const pit=this.goldshaft?.branchAt({x,y:foot})?.pit;
    return pit && within(pit,x,foot,4,.03) ? pit : undefined;
  }
  private updateHazards(p:RAPIER.Vector,v:RAPIER.Vector,headUnderwater:boolean,lavaDepth:number|null,startX:number,runoff?:Drop) {
    this.inLava=lavaDepth!==null;
    const foot=p.y-this.footOffset,desert=this.desert;
    const pit=this.quicksand(p.x,foot);
    const buried=pit && p.y+this.headCenterOffset<pit.y;
    if(this.goldshaft){
      const harm=this.goldshaft.exposure.step(this.cave,this.goldshaft.growths,p.x,p.y,p.y+this.headCenterOffset,STEP);
      if(harm && !this.hurtTicks)this.takeDamage(1,harm);
    }
    if(this.goldshaft && !this.hurtTicks && Math.max(runoff?.mud ?? 0,this.cave.swampAt(p.x,foot+.1),this.cave.swampAt(p.x,p.y))>.3)
      this.takeDamage(1,'poison');
    const spring=this.goldshaft?.springAt(this.cave,p);
    const breathless=buried || (headUnderwater && !spring && !this.river?.breathes(p));
    const outOfAir=breathless && this.oxygen===0;
    const airCost=!buried && this.goldshaft?.loadout.artifact==='pearl' ? STEP*.5 : STEP;
    this.oxygen=breathless ? Math.max(0,this.oxygen-airCost) : Math.min(this.maxOxygen,this.oxygen+STEP*5);
    if(this.goldshaft){
      if(spring && this.hearts<this.maxHearts && !this.dead){
        if(++this.springTicks>=TICKS_PER_SECOND){
          this.hearts=Math.min(this.maxHearts,this.hearts+1);
          this.rewards.onHeal?.(spring,Math.ceil(this.hearts)-1);
          this.springTicks=0;
        }
      }else this.springTicks=0;
    }
    const wet=this.inWater || this.cave.isWaterAt(p.x,p.y-this.footOffset+.03);
    const oilFire=this.oil.active && this.oil.contact(p.x,foot,!wet && this.onFire,this.jetting,wet);
    if(desert) {
      if(desert.oil.some(b=>within(b,p.x,foot,0,1.1) && oilState(b,this.simulationTime)==='fire')) this.onFire=true;
      if(this.inWater && desert.springs.some(b=>within(b,p.x,foot,6)) && this.hearts<this.maxHearts) {
        if(++this.springTicks>=TICKS_PER_SECOND) {this.hearts=Math.min(this.maxHearts,this.hearts+1);this.springTicks=0;}
      } else this.springTicks=0;
    }
    const exposed=this.inLava || oilFire || !!runoff?.hot;
    if(!exposed && Math.hypot(v.x,v.y)>=FIRE_EXTINGUISH_SPEED) this.fastFireTicks++;
    else this.fastFireTicks=0;
    const suited=this.heatProtected;
    if(suited)this.suitHeat=exposed ? Math.min(1,this.suitHeat+STEP/(this.expedition?.relics.has('lining') ? 14 : this.goldshaft?.discoveries.has('caldera') ? 12 : 9)) :
      Math.max(0,this.suitHeat-STEP*(wet ? 1 : this.grounded ? .35 : 0));
    // The suit sheds burning residue as soon as it can cool on solid ground.
    this.onFire=!(suited && (exposed ? this.suitHeat<1 : this.grounded)) && (!wet || oilFire) &&
      this.fastFireTicks<FIRE_EXTINGUISH_TICKS && (exposed || this.onFire);
    if(!this.onFire) this.fireTicks=0;
    else this.fireTicks+=this.inLava ? LAVA_DAMAGE_RATE : 1;
    if(this.fireTicks>=TICKS_PER_SECOND) {
      this.fireTicks-=TICKS_PER_SECOND;
      this.takeDamage(1,'lava',lavaDepth);
    }

    if(!outOfAir) this.drowningTicks=0;
    else if(++this.drowningTicks>=TICKS_PER_SECOND) {
      this.drowningTicks=0;
      this.takeDamage(1,buried?'sand':'oxygen');
    }

    if(this.expedition?.abyss.busy)return;
    this.projectiles.shots.length=this.projectiles.impacts.length=0;
    for(const monster of this.monsters) if(this.brew!=='ghost' && this.inRange(monster,p)) this.updateMonsterContact(monster,p,v,startX);
    const king=this.worldBoss;
    const abyss=this.expedition?.abyss;
    if(abyss && king?.hearts && (king.king || king.demon) && !this.dead){
      const away=abyss.fight(king,p,foot,STEP);
      if(away && !this.attackRecovery && this.brew!=='ghost')this.knockBack(abyss.seated?'knight':'magic',away);
    }
    if(king?.slam && !abyss?.seated && !this.dead && king.hearts && this.activeBoss===king){
      const away=king.slam.step(king,p.x,foot,STEP);
      if(away && !this.attackRecovery)this.knockBack('knight',away);
    }
    if(this.dead)return;
    const trap=this.castle?.step(this.physics,p,this.footOffset,STEP);
    if(this.castle && this.rewards.onScore)for(const cue of this.castle.events){
      if(cue.type==='key')this.rewards.onScore('pickup',cue);
    }
    const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
    const shot=this.projectiles.step(this.physics,this.cave,p,this.footOffset,shape,STEP);
    const thorn=this.jungle?.thornContact(this.cave,p,this.footOffset);
    const hit=shot?.cause==='arrow' ? shot : trap ?? thorn ?? shot;
    if(hit && !this.attackRecovery)this.knockBack(hit.cause,hit.away);
  }

  private protectedAtFire(p:RAPIER.Vector){
    return this.fires.length>0 && !this.combatStarted && this.fires.some(f=>Math.abs(p.x-f.x)<=2.25 && Math.abs(p.y-f.y)<3);
  }

  private inRange(monster:PatrolMonster,p:RAPIER.Vector) {
    if(this.waitingInCourt(monster))return false;
    if(this.river?.waitingForCoil && monster===this.worldBoss && monster.hearts)return false;
    if(this.protectedAtFire(p) && (monster.bossId || monster.summoned || monster.cannon))return false;
    if(this.expedition?.bosses.has(monster) && monster.hearts)return this.expedition.active===monster;
    if(this.goldshaft && monster.boss && monster.hearts)return this.goldshaft.fighting(monster,p);
    return !this.cave.streamed || Math.abs(monster.x-p.x)<=26 && Math.abs(monster.y-p.y)<=24;
  }

  private separatePlayer(p:RAPIER.Vector,v:RAPIER.Vector,away:number,gap:number){
    const shape=this.rolling ? this.ball : this.crouching ? this.crouchProbe : this.stepProbe;
    const obstruction=this.physics.castShape(p,0,{x:away,y:0},shape,0,gap,false,RAPIER.QueryFilterFlags.ONLY_FIXED);
    this.player.setTranslation({x:p.x+away*(obstruction?.time_of_impact ?? gap),y:p.y},true);
    if(v.x*away<0)this.player.setLinvel({x:0,y:v.y},true);
  }

  private updateMonsterContact(monster:PatrolMonster,p:RAPIER.Vector,v:RAPIER.Vector,startX:number) {
    if(monster.gargoyle?.dangerous && monster.facing>0 && this.castle?.strikeScreen(this.cave,monster.x,monster.y))
      monster.gargoyle.retreat();
    if(monster.spawnPoint.sentry){
      // Abyss owns both fronts of the bell wave. The lance stays at
      // the height chosen when the windup began.
      if(monster.spawnPoint.sentry==='lance' && monster.attackTime!==null && !this.attackRecovery){
        const dx=(p.x-monster.x)*monster.facing;
        const tip=monster.y+(monster.charging?.86:1.49);
        if(dx>=-.28 && dx<=2.46 && p.y-this.footOffset<tip+.14 && p.y+this.footOffset>tip-.13 && monster.strike())
          this.knockBack('knight',monster.facing);
      }
      return;
    }
    const guardian=monster.guardian ?? monster.ghost;
    if(guardian){
      const hit=guardian.contact(monster,p.x,p.y-this.footOffset,p.y+this.footOffset);
      if(hit && monster.hearts && !this.attackRecovery)this.knockBack(hit.cause,hit.away);
      return;
    }
    if(monster.centipede){
      const engine=monster.centipede;
      if(engine.attacking && monster.hearts && !this.attackRecovery &&
        Math.abs(p.x-engine.head.x)<1.07 && Math.abs(p.y-engine.head.y)<this.footOffset+.48){
        engine.spent=true;
        this.knockBack('bite',Math.sign(p.x-engine.head.x) || engine.direction);
      }
      return;
    }
    if(monster.demon || monster.echoCast || monster.kind==='yeti' || monster.travel?.moving) return;
    if(monster.cannon && !this.dead) {
      const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
      const away=monster.cannon.step(this.physics,this.cave,monster,p,shape,STEP);
      if(away && !this.attackRecovery) this.knockBack('cannon',away);
    }
    if(!monster.hearts || monster.dive || this.dead) return;
    if(monster.caster==='toad'){
      const away=Math.sign(startX-monster.x)||monster.facing;
      const edge=monster.mawEdge(away,p.y-this.footOffset,p.y+this.footOffset);
      const gap=edge+.3-(p.x-monster.x)*away;
      // Slide clear of a landing without snapping across the bank.
      if(edge && gap>0)this.separatePlayer(p,v,away,Math.min(.16,gap));
    }
    if(monster.preparingSpell)monster.beginSpell(p);
    if(monster.spell && (monster.boss==='bear' || monster.boss==='serpent') &&
      p.y-this.footOffset<monster.y+monster.rules.height && p.y+this.footOffset>monster.y){
      const away=Math.sign(startX-monster.x)||monster.facing;
      const gap=monster.rules.contact-(p.x-monster.x)*away;
      if(gap>0)this.separatePlayer(p,v,away,gap);
    }
    if(monster.spell){
      const away=spellContact(monster,p,this.footOffset);
      if(away && !this.attackRecovery){
        const cause=monster.spell==='elder' || monster.spell==='hart' ? 'spikes' :
          monster.spell==='knocker' ? 'club' : 'magic';
        this.knockBack(cause,away);
      }
      return;
    }
    if(monster.caster){
      const away=deepContact(monster,p,this.footOffset);
      if(away && !this.attackRecovery)this.knockBack(monster.caster==='elder' ? 'spikes' : 'bite',away);
      return;
    }
    if(monster.spawnPoint.warden==='bell' && monster.slam){
      const away=monster.slam.step(monster,p.x,p.y-this.footOffset,STEP);
      if(away && !this.attackRecovery)this.knockBack('knight',away);
      if(this.dead)return;
    }
    if(monster.arsenal) {
      const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
      const hit=monster.arsenal.step(this.physics,monster,p,shape,STEP);
      if(hit && !this.attackRecovery)this.knockBack(hit.cause,hit.away);
      if(this.dead)return;
    }
    const {height,contact,trigger,reach,attackHeight}=monster.rules;
    const distance=Math.abs(p.x-monster.x),foot=p.y-this.footOffset;
    if(monster.contactOnly){
      if(!monster.hearts || this.attackRecovery || distance>=1.2)return;
      if(monster.gargoyle && !monster.gargoyle.dangerous)return;
      if(monster.fish && !monster.breach?.airborne && !this.cave.isWaterAt(monster.x,monster.center.y))return;
      const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
      if(monster.touches(shape,p)){
        monster.gargoyle?.retreat();
        const cause=monster.kind==='rimebell' || monster.kind==='capling' || monster.kind==='cinderRay' ? monster.kind :
          monster.breach ? 'sunfin' : monster.gargoyle || monster.kind==='jay' || monster.kind==='dartFrog' ? 'bite' : monster.kind==='eel' ? 'shock' : monster.kind==='lavaFly' ? 'lavaFly' : 'spikes';
        this.knockBack(cause,Math.sign(p.x-monster.x) || monster.facing);
      }
      return;
    }
    if(monster.leap){
      if(!monster.ready || distance>trigger || p.y+this.footOffset<=monster.y)return;
      const center=monster.center;
      if(Math.abs(p.y-center.y)>2.4 ||
        this.physics.castRay(new RAPIER.Ray(center,{x:p.x-center.x,y:p.y-center.y}),1,true,RAPIER.QueryFilterFlags.ONLY_FIXED))return;
      const toward=Math.sign(p.x-monster.x) || monster.facing;
      if(monster.canAttack)monster.beginAttack(toward,false,distance);
      if(this.attackRecovery)return;
      const slam=monster.kind==='vaultFiend' && monster.leap.impact>0;
      const hit=slam ? distance<reach && foot<monster.y+attackHeight :
        monster.touches(this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule,p);
      if(hit && monster.strike())this.knockBack(monster.kind==='vaultFiend'?'club':'bite',toward);
      return;
    }
    if(monster.kind==='gnome') {
      if(distance>trigger || Math.abs(p.y-monster.y)>4 || !monster.ready) return;
      const position={x:monster.x,y:monster.y+(monster.inSnow ? 1.32 : .9)};
      const dx=p.x-position.x,dy=p.y-position.y;
      if(this.physics.castRay(new RAPIER.Ray(position,{x:dx,y:dy}),1,true,RAPIER.QueryFilterFlags.ONLY_FIXED)) return;
      monster.facing=Math.sign(dx) || monster.facing;
      if(monster.canAttack) monster.beginAttack(monster.facing);
      if(monster.strike() && this.snowballs.length<MAX_SNOWBALLS) {
        const flight=.32+distance*.055;
        const velocity={x:dx/flight,y:dy/flight+SNOWBALL_GRAVITY*(flight+STEP)/2};
        this.snowballs.push({position,previous:position,velocity,remaining:1.55,hostile:true});
      }
      return;
    }
    if(monster.ceiling) {
      if(monster.kind==='bat' && !this.attackRecovery && distance<=reach &&
        foot<monster.y+attackHeight && p.y+this.footOffset>monster.y) {
        const center=monster.center;
        const ray=new RAPIER.Ray(center,{x:p.x-center.x,y:p.y-center.y});
        if(!this.physics.castRay(ray,1,true,RAPIER.QueryFilterFlags.ONLY_FIXED) && monster.ceiling.bite())
          this.knockBack('bite',Math.sign(p.x-monster.x) || monster.facing);
      }
      return;
    }
    if(monster.kind==='cinderMaw'){
      this.projectiles.updateMaw(this.physics,monster,p);
      return;
    }
    if(monster.kind==='archer')this.projectiles.updateArcher(this.physics,monster,p);
    if(monster.kind==='monkey') {
      this.projectiles.updateMonkey(monster,p);
      return;
    }
    if(monster.kind==='crocodile' && distance<=CROC_WIDTH) return;
    if(monster.kind==='crab' && distance<=CRAB_SHELL.halfWidth && foot>=monster.y+CRAB_SHELL.height-.09) return;
    if(monster.fish && (!this.cave.isWaterAt(monster.x,monster.y+.1) || !this.inWater)) return;
    // The two-paw blow hits the floor on both sides. A jump or retreat
    // evades it, and the bowed head stays open even from the front.
    if(monster.pawSlam && monster.attackTime!==null){
      if(!this.attackRecovery && distance<4.2 && foot<monster.y+.85 && p.y>monster.y && monster.strike())
        this.knockBack('club',Math.sign(p.x-monster.x)||monster.facing);
      return;
    }
    // A normal jump peaks at 1.67 tiles. Both bosses lower their heads
    // during the rush, so the player can dodge before earning Spin Jump.
    const lowCharge=(monster.boss==='bear' || monster.boss==='serpent' || monster.charging) && monster.attackTime!==null &&
      monster.attackTime>=monster.rules.windup && monster.attackTime<monster.rules.windup+monster.rush;
    if(distance>Math.max(trigger,reach) || foot>=monster.y+(lowCharge ? 1.13 : height) || p.y+this.footOffset<=monster.y) return;
    // A swimming bite can carry the fish's center past the swimmer before
    // its jaws shut. Keep the attack direction while their bodies overlap.
    const away=monster.fish && distance<.43 ? monster.facing : Math.sign(startX-monster.x) || -monster.facing;
    if(contact && distance<=contact && !(this.knockedDown && monster.boss==='bear')) {
      const gap=contact-(p.x-monster.x)*away;
      this.separatePlayer(p,v,away,gap);
    }

    const committed=monster.boss==='bear' ||
      monster.attackTime!==null && (monster.blackKnight || (this.expedition || this.goldshaft) && monster.bossId);
    if((!monster.ready && !committed) || this.attackRecovery || monster.cannon ||
      monster.kind==='archer' || monster.kind==='webSpider' || monster.kind==='wizard')return;
    const club=monster.kind==='troll';
    if(monster.boss!=='bear' && this.physics.castRay(new RAPIER.Ray({x:monster.x,y:monster.y+height*.55},{x:away,y:0}),
      distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED)) return;
    if(monster.attackTime===null) {
      if(distance<=trigger) monster.beginAttack(away,false,distance);
      return;
    }
    // The thrust passes at chest height. Duck under it or jump clear.
    if(monster.sabre?.move==='stab' && p.y+this.footOffset<=monster.y+1.32) return;
    if(distance>reach || foot>=monster.y+attackHeight || monster.facing!==away || !monster.strike()) return;
    if(monster.boss==='bear') {
      this.knockBack('bite',away,!monster.spawnPoint.arenaSide && monster.spawnPoint.warden!=='beetle');
      return;
    }
    if(monster.kind==='vampire') {
      monster.hearts=Math.min(monster.rules.hearts,monster.hearts+1);
      this.knockBack('vampire',away);
      return;
    }
    if(monster.kind==='knight') {
      this.knockBack('knight',away);
      return;
    }
    if(monster.kind==='swordsman' || monster.kind==='axeman') {
      this.knockBack('skeleton',away);
      return;
    }
    this.knockBack(monster.kind==='cactus' || monster.kind==='mummy' || monster.kind==='ram' ? monster.kind :
      club ? 'club' : monster.kind==='bandit' || monster.kind==='imp' ? 'blade' :
      monster.kind==='crab' ? 'pinch' : monster.sabre ? (monster.sabre.move==='stab' ? 'stab' : 'sabre') :
      monster.kind==='snake' || monster.kind==='spider' || monster.kind==='scorpion' ? 'poison' : 'bite',away);
  }

  // Scripted impacts can use the same fall and recovery as a charge
  // without dealing damage or starting the combat invulnerability flash.
  knockDown(vx:number,vy:number){
    this.knockedDown=true;
    this.facing=-Math.sign(vx) || this.facing;
    this.stunTicks=KNOCKDOWN_TICKS;
    this.jumpBuffer=this.swimStrokeTicks=this.grace=0;
    this.spinning=this.jetting=this.drilling=this.rollFlight=this.rollLatched=false;
    this.grounded=false;
    this.player.setLinvel({x:vx,y:vy},true);
  }

  private knockBack(cause:DamageCause,away:number,maul=false) {
    const club=cause==='club';
    this.attackRecovery=ATTACK_RECOVERY_TICKS;
    this.takeDamage(1,cause);
    this.hurtDirection=Math.sign(away);
    if(!this.dead) {
      this.jungle?.release();
      this.riding=undefined;
      this.grapple.release();
      const recoil=this.goldshaft?.loadout.equipment==='plate' ? .5 : 1;
      if(maul){
        this.knockDown(away*(this.expedition ? 7.5 : 15.5)*recoil,5.2*recoil);
        return;
      }
      if(club || cause==='shock') {
        this.knockedDown=false;
        this.stunTicks=club ? CLUB_STUN_TICKS : SHOCK_TICKS;
        this.jumpBuffer=this.swimStrokeTicks=0;
        this.spinning=this.jetting=this.drilling=this.rollFlight=this.rollLatched=false;
      }
      const push=cause==='snowball' || cause==='grenade' || cause==='ram' ? 9 : cause==='sabre' ? 7.2 : cause==='stab' ? 6.6 : club ? 6.2 : 4.7;
      const lift=cause==='grenade' ? 6.5 : cause==='sabre' ? 4.6 : cause==='stab' ? 1.65 : club ? 3.8 : 3.4;
      this.player.setLinvel({x:away*push*recoil,y:lift*recoil},true);
      this.grounded=false;
      this.grace=0;
    } else {
      this.facing=-away;
      this.player.setLinvel({x:away*2.15,y:1.75},true);
    }
  }

  private updateSpiderWebs(player:RAPIER.Vector) {
    if(!this.webs || !this.webSpider) return;
    const gear=this.stolenPickup ? [] : [...this.owned].filter(kind=>isEquipment(kind) || kind==='jet' || kind==='gravityBoots');
    const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
    this.webs.step(this.physics,this.webSpider,player,shape,STEP,gear.length>0);
    const impact=this.webs.impact;
    if(!impact?.hitPlayer || this.attackRecovery) return;
    this.webSlowTicks=WEB_SLOW_TICKS;
    if(impact.snare && gear.length) {
      let spot:RAPIER.Vector|undefined,best=Infinity;
      for(const location of this.webDropSpots) {
        const distance=Math.hypot(location.x-player.x,location.y-player.y);
        if(distance>2 && distance<best) { spot=location;best=distance; }
      }
      if(spot) {
        const kind=gear[Math.floor(Math.random()*gear.length)];
        this.owned.delete(kind);
        this.stolenPickup={...spot,kind};
        const earlier=this.pickups.findIndex(pickup=>pickup.kind===kind);
        if(earlier>=0) this.pickups[earlier]=this.stolenPickup;
        else this.pickups.push(this.stolenPickup);
        if(kind==='grapple') this.grapple.release();
        if(kind==='drill') {
          this.drillDirection=this.drillImpact=null;
          this.drillCoast=0;
          this.drilling=false;
        }
        if(kind==='jet') this.jetting=false;
        return;
      }
    }
    this.attackRecovery=ATTACK_RECOVERY_TICKS;
    this.takeDamage(1,'web');
  }

  private icicleSupported(icicle:FallingIcicle) {
    if(icicle.carrier) return !!icicle.carrier.ceiling && icicle.carrier.hearts>0;
    return !!this.cave.solid[Math.floor(icicle.x)+Math.floor(icicle.anchorY)*this.cave.width];
  }

  private updateIcicles(position?:RAPIER.Vector) {
    if(!this.icicles.length) return;
    const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
    const target=position ? {position,shape,headY:position.y+this.footOffset} : undefined;
    for(const icicle of this.icicles) {
      if(icicle.step(this.physics,STEP,this.icicleSupported(icicle),this.dead ? undefined : target) && !this.attackRecovery){
        this.attackRecovery=ATTACK_RECOVERY_TICKS;
        this.takeDamage(1,'icicle');
      }
    }
  }

  private rideCable(p:RAPIER.Vector,vertical:number,free:boolean) {
    for(const line of this.ziplines) {
      const loaded=this.zipline===line;
      if(loaded) line.loadX=Math.max(line.left,Math.min(p.x,line.right));
      const target=loaded ? Math.min(.95,(line.right-line.left)*.038) : 0;
      const bend=(line.bend ?? 0)+(target-(line.bend ?? 0))*STEP*10;
      line.bend=bend>.001?bend:0;
    }
    if(vertical<=0) this.releasedZipline=undefined;
    if(this.transferTarget && (this.grounded || this.jetting || this.grapple.deployed ||
      p.x>this.transferTarget.left+4)) this.transferTarget=undefined;
    if(!free || vertical<0 || (this.zipline && p.x>=this.zipline.right)) {
      this.zipline=undefined;
      return;
    }
    if(!this.zipline && vertical>0 && !this.jumpBuffer) {
      const withinReach=(line:Zipline,reachAbove:number)=>{
        if(line===this.releasedZipline || p.x<line.left-.65 || p.x>=line.right) return false;
        const height=p.y-(cableY(line,p.x)-ziplineHang);
        return height>=-1.65 && height<reachAbove;
      };
      const transfer=this.transferTarget;
      this.zipline=transfer && withinReach(transfer,3.6) ? transfer : this.ziplines.find(line=>withinReach(line,1.65));
      if(this.zipline){
        this.transferTarget=undefined;
        if(this.zipline.jumpOff && p.x<(this.zipline.signalX ?? 0))this.litSignals.delete(this.zipline);
      }
    }
    if(!this.zipline) return;
    const line=this.zipline;
    const grade=(line.start-line.end)/(line.right-line.left);
    // Limit speed along the slope. Clamping vertical speed independently
    // lets the pulley outrun the rider on the steepest descents.
    const vx=Math.min(13,15/Math.hypot(1,grade),Math.max(3,this.player.linvel().x)+25*grade*STEP);
    const here=cableY(line,p.x);
    const descent=(cableY(line,p.x+vx*STEP)-here)/STEP;
    const correction=Math.max(-18,Math.min(11,(here-ziplineHang-p.y)/STEP));
    return {x:vx,y:descent+correction};
  }

  private updateLadder(axis:number,vertical:number,free:boolean) {
    if(vertical!==this.releasedLadder?.vertical) this.releasedLadder=undefined;
    const p=this.player.translation(),foot=p.y-this.footOffset;
    if(this.alpine?.id===124 && this.ladder && !this.alpine.solidFall(this.ladder))this.ladder=undefined;
    // Swim and jump share a button. A stroke just after taking a submerged
    // rung must not lock out that ladder for the rest of a held ascent.
    if(this.ladder && this.inWater && !this.weighted && vertical>0 && !axis)this.jumpBuffer=0;
    const jumping=!!this.ladder && this.jumpBuffer>0;
    if(jumping) this.grace=.09;
    // Finish the last rung when the player switches from Up to sideways.
    // Use normal climbing motion, and leave low ceilings and mid-shaft exits alone.
    const finishRung=this.expedition && this.ladder && axis && !vertical &&
      foot>=this.ladder.top-.38 && foot<this.ladder.top+.08 &&
      !this.physics.castShape({x:p.x,y:p.y+this.headCenterOffset},0,{x:0,y:1},this.capsuleEnd,0,
        this.ladder.top+.14-foot,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,this.player);
    const steppingOff=this.ladder && axis && (!vertical && !finishRung || vertical>0 && foot>=this.ladder.top+.08);
    // Transfer directly to the spring when the climber clears the last rung.
    const ontoSpring=this.ladder?.spring && vertical>=0 && foot>=this.ladder.top-.001;
    if(ontoSpring && free && !jumping)this.player.setLinvel({x:0,y:0},true);
    if(!free || jumping || steppingOff || ontoSpring || this.attackRecovery>ATTACK_RECOVERY_TICKS-12) {
      if(this.ladder && vertical) this.releasedLadder={rung:this.ladder,vertical};
      this.ladder=undefined;
      return;
    }
    // Holding Up on a cable must not snag a recovery ladder underneath it.
    if(!this.ladder && !this.zipline && vertical && !this.jumpBuffer) {
      const chain=this.goldshaft?.hoistAt(p);
      if(chain && chain!==this.releasedLadder?.rung && Math.abs(p.x-chain.x)<.85 &&
        foot>=chain.bottom-.35 && foot<=chain.top+.24 && (vertical>0 || foot>chain.bottom+.08)){
        this.ladder=chain;
      }else this.ladder=this.ladders.find(rung=>{
        if(this.expedition?.cove.sealed && boardingHatches.some(h=>rung.x===h.x))return false;
        if(this.alpine?.id===124 && !this.alpine.solidFall(rung))return false;
        if(rung===this.releasedLadder?.rung || (rung.spring && (this.riding || foot>=rung.top)))return false;
        const fromLedge=vertical<0 && foot>=rung.top-.2 && p.x>rung.x;
        const fromRaft=rung===this.grove?.sluiceLadder && this.riding?.monster===this.grove.supports[0];
        return Math.abs(p.x-rung.x)<(fromLedge ? 1.24 : fromRaft || this.island?.id===208 ? 1.1 : .75) &&
          foot>=rung.bottom-.35 && foot<=rung.top+.24 && (vertical>0 || foot>rung.bottom+.08);
      });
    }
    if(this.ladder && (Math.abs(p.x-this.ladder.x)>1.3 || vertical<0 && foot<=this.ladder.bottom+.08))
      this.ladder=undefined;
  }

  step(axis: number, input: AbilityInput = {}) {
    // Give the revealed item its own beat. Holding movement must never let
    // someone walk past a pickup while collection is still suspended.
    if(this.rewardReveal){
      if((this.rewardReveal.age+=STEP)>=this.rewardReveal.duration)this.rewardReveal=undefined;
      return;
    }
    // A real simulation pause, including for a kill between physics ticks.
    // No boss loot exists until the last spark has reached the pedestal.
    const ending=this.bossEnding;
    if(ending){
      this.pickedUp.length=0;
      if(ending.advance(STEP)){
        this.bossEnding=undefined;
        const {arena,boss}=ending;
        if(this.castle && this.duel && this.king && (boss===this.duel.boss || boss===this.king)){
          this.advanceThrone(this.player.translation());
          this.castle.sealCourt(this.duel);
        }
        // Give the family a beat on screen after the prison spell breaks.
        if(ending.hasDrop)this.rewardReveal={...ending.destination,age:0,
          duration:this.castle && boss===this.king ? 1 : revealSeconds};
        if(arena)this.expedition!.victory(this,arena);
        this.releaseLoot(boss,ending.hasDrop ? ending.destination : ending.origin);
      }
      return;
    }
    if(this.machinery.busy){this.machinery.tick(this);return;}
    // Let water and the hoist keep moving during the cutaway without
    // spending oxygen or letting held drill input carry the miner away.
    if(this.trial?.hoistPreview && this.slidingGate){
      this.drilling=this.jetting=false;
      this.drillDirection=this.drillImpact=null;
      if(++this.frame%2===0)this.cave.flow(this.player.translation());
      this.trial.step(this.cave,this.player.translation(),STEP);
      const {body,x,base,travel}=this.slidingGate;
      body.setTranslation({x,y:base+travel*this.trial.motion},true);
      if(this.revision!==this.cave.revision)this.rebuild();
      return;
    }
    if(this.expedition?.abyss.busy){
      // Controls and combat pause, but the hero must still land after a
      // midair killing blow or fall with the shattered floor.
      if(!this.expedition.abyss.age){
        this.grapple.release();
        this.drilling=this.jetting=this.spinning=this.expedition.gliding=false;
        this.player.setGravityScale(1,true);
        this.player.setLinvel({x:0,y:Math.min(0,this.player.linvel().y)},true);
      }
      this.expedition.abyss.reveal(this,STEP);
      if(this.revision!==this.cave.revision)this.rebuild();
      this.crates.step(this.player,this.simulationTime);
      this.grounded=Math.abs(this.player.linvel().y)<.01;
      return;
    }
    if(this.expedition?.city.tick(this,STEP))return;
    if(this.expedition?.tomb.tick(this,STEP))return;
    if(this.goldshaft && !this.dead){
      const p=this.player.translation(),dy=this.goldshaft.follow(this,p);
      if(dy){
        this.player.setTranslation({x:p.x,y:p.y+dy},true);
        if(this.ladder)this.ladder=this.goldshaft.hoistAt(this.player.translation());
        this.cave.focus(this.player.translation());
        this.rebuild();
      }
      this.goldshaft.corruption.step(this,this.player.translation(),STEP);
      const lash=this.goldshaft.echoes.step(this,this.player.translation(),STEP);
      if(lash && !this.attackRecovery)this.knockBack('bite',lash);
    }
    if(this.cave.streamed) this.cave.focus(this.player.translation());
    if(!this.combatStarted && this.fires.length && !this.dead){
      const f=this.fires[0],p=this.player.translation();
      if(f.id!=='aqueduct' && f.id!=='court' && p.x>f.x+2.25 &&
         (!this.duel || this.duel.boss.hearts>0))this.combatStarted=true;
    }
    this.frame++;
    if(this.expedition && !this.dead) {
      if(input.swing || input.drill)this.expedition.purse.breakVeil();
      const was=this.expedition.active;
      this.expedition.update(this,this.player.translation(),this.frame,STEP);
      if(was?.boss==='pharaoh' && was!==this.expedition.active){
        this.summoned=this.waveTime=0;
        for(const m of this.army)m.setSummoned(false);
      }
    }
    this.keyDoorOpened=false;
    this.weather.step(this.simulationTime,STEP,this.mountain);
    this.pickedUp.length=0;
    this.snowballImpacts.length=0;
    this.grappleImpact=null;
    this.jumped=false;
    this.landingSpeed=0;
    this.hurtTicks=Math.max(0,this.hurtTicks-1);
    this.attackRecovery=Math.max(0,this.attackRecovery-1);
    this.webSlowTicks=Math.max(0,this.webSlowTicks-1);
    if(this.stunned) {
      if(this.stunTicks>0 && --this.stunTicks===0) this.knockedDown=false;
      axis=0;input={};
    }
    this.digCooldown = Math.max(0, this.digCooldown - STEP);
    if(this.flood?.kind==='lava' && (input.vertical ?? 0)>0 && this.keyTarget()?.kind==='cistern')this.useKey();
    if (this.frame % 2 === 0) {
      if(!this.dead)this.flood?.rise(this.cave,2*STEP);
      const listener=this.player.translation(),b=this.goldshaft?.flowAt(listener);
      if(!this.goldshaft || b && b.bottom>=1 && b.top<=this.cave.height)
        this.cave.flow(listener,this.tileOccupied,b);
      else this.cave.nearbyFlow.water=this.cave.nearbyFlow.lava=this.cave.nearbySand=0;
      if(this.flood?.released && !this.flood.stopped){
        this.flood.checkCooling(this.cave);
        const grate=this.machinery.devices.find(m=>m.id==='cistern');
        if(this.flood.stopped && grate)this.machinery.start(this,grate);
      }
      if(this.flood?.kind==='lava') {
        for(const guard of this.monsters) {
          if(guard.hearts && guard.y+.6<this.flood.surface){
            guard.hearts=0;
            this.rewards.onScore?.('kill',guard.center);
          }
        }
      }
    }
    const time=this.frame*STEP;
    if(this.oil.active)this.oil.step(STEP);
    if(this.dead) {
      if(this.revision!==this.cave.revision) this.rebuild();
      if(this.deathCause==='oxygen') {
        const {x,y}=this.player.translation();
        this.inWater=this.cave.isWaterAt(x,y-.22);
        this.player.setGravityScale(this.inWater ? 0 : 1,true);
        if(this.inWater) {
          const velocity=this.player.linvel();
          const rise=this.cave.isWaterAt(x,y+.10) ? DROWNED_RISE_SPEED : 0;
          this.player.setLinvel({x:velocity.x*.93,y:velocity.y+(rise-velocity.y)*.18},true);
        }
      }
      this.crates.step(this.player,time);
      this.updateCrateGate();
      const corpse=this.player.translation();
      for(const monster of this.monsters) {
        if(!this.inRange(monster,corpse)) continue;
        monster.step(this.physics,STEP,this.cave);
      }
      this.updateIcicles();
      if(this.inLava && this.deathCause==='lava' && this.deathTicks<=DEATH_TICKS-LAVA_SINK_DELAY_TICKS) {
        const p=this.player.translation();
        const speed=this.owned.has('gravityBoots') ? BOOTS_LAVA_SINK_SPEED : LAVA_SINK_SPEED;
        this.player.setTranslation({x:p.x,y:Math.max(this.lavaSinkFloor,p.y-speed*STEP)},false);
      }
      // Wait for a midair casualty to land before fading. Bound the wait
      // for bottomless gaps and steep slopes.
      if(this.deathTicks===DEATH_FADE_TICKS && this.player.linvel().y < -1 &&
        this.deathCause!=='oxygen' && this.fallingTicks++<TICKS_PER_SECOND) return;
      if(--this.deathTicks===0) this.respawn(this.deathCause!);
      return;
    }
    const facing=input.facing ?? axis;
    if(facing) this.facing=Math.sign(facing);
    if(input.drillRetarget) {
      this.drillDirection=null;
      this.drillCoast=0;
    }
    this.trial?.step(this.cave,this.player.translation(),STEP);
    // Keep the miner clear until the falling bridge or pillar lands.
    if(this.trial?.bridgeFalling || this.trial?.kind==='fault' && this.trial.released && !this.trial.open){
      if(this.revision!==this.cave.revision)this.rebuild();
      return;
    }
    if(this.bridge && this.bridgeProgress<1) {
      const {x,length}=drawbridge,y=drawbridge.y+depth;
      const p=this.player.translation();
      if(this.bridgeProgress || (p.x>x-length-8 && p.x<x+7 && p.y>y-7)) {
        const t=this.bridgeProgress=Math.min(1,this.bridgeProgress+STEP/1.12);
        const angle=(t*t*(3-2*t)-1)*Math.PI/2;
        this.bridge.setNextKinematicRotation(angle);
        this.bridge.setNextKinematicTranslation({x:x-Math.cos(angle)*length/2,y:y-Math.sin(angle)*length/2});
      }
    }
    if(this.slidingGate) {
      const {body,x,base,travel}=this.slidingGate;
      const rise=this.alpine?.gateRise ?? travel*(this.trial?.motion ?? 0);
      body.setNextKinematicTranslation({x,y:base+rise});
    }
    this.updateDrill(!!input.drill,axis,input.vertical ?? 0,input.drillAim);
    if (this.revision !== this.cave.revision) this.rebuild();
    const grappleJump=this.grappleJumpPending;
    this.grappleJumpPending=false;
    const wantsThrust=!!input.jet && !this.alpine?.frozen && this.owned.has('jet') && !this.expedition?.purse.lock && this.fuel>0 && !this.drilling && !grappleJump;
    const canRoll=this.owned.has('roll') && (!wantsThrust || this.isBodyInWater()) &&
      !this.drilling && !this.carrying && !this.grapple.deployed;
    const temporaryRoll=input.roll && (this.grounded || this.rolling);
    if(this.ladders.length || this.goldshaft) this.updateLadder(axis,input.vertical ?? 0,!wantsThrust && !this.drilling && !this.goldshaft?.carts.riding &&
      !this.grapple.deployed && !this.carrying && !this.stunned && !this.rollLatched && !temporaryRoll);
    const wanted=canRoll && (temporaryRoll || this.rollLatched) ? 'roll' :
      (input.vertical ?? 0)<0 && !this.ladder && !this.goldshaft?.carts.riding ? 'crouch' : 'stand';
    this.updateStance(wanted);
    const start=this.player.translation();
    this.grappleImpact=this.grapple.step(start,input.grappleReel ?? 0,STEP);
    if(this.machinery.busy && this.grappleImpact?.kind==='enemy'){
      // A brass button takes the hook back immediately, without a combat hit.
      this.grapple.release();
      this.grappleImpact=null;
    }
    const inWater=this.isBodyInWater(start);
    const bodyMud=inWater ? this.soak(start) : 0;
    this.jetting=wantsThrust && !inWater;
    const heatSwim=this.inLava && this.heatProtected;
    const boots=this.weighted && !heatSwim;
    const waterDrag=inWater && !boots;
    const mud=boots || this.goldshaft ? 0 : Math.max(bodyMud,this.cave.swampAt(start.x,start.y-this.footOffset+.1));
    const lavaDrag=this.inLava && !boots;
    const canStroke=!boots && !this.drilling && !this.jetting && !this.rolling && !grappleJump && !this.grapple.attached;
    this.swimStrokeTicks=canStroke && (inWater || !this.grounded) ? Math.max(0,this.swimStrokeTicks-1) : 0;
    if(canStroke && waterDrag && !lavaDrag && (this.jumpBuffer>0 || input.stroke)) {
      if(!this.swimStrokeTicks) this.swimStrokeTicks=SWIM_STROKE_TICKS;
      this.jumpBuffer=0;
    }
    const stroke=waterDrag && !lavaDrag ? this.swimStrokeProgress : null;
    const strokePower=stroke===null ? 0 : Math.sin(Math.PI*stroke);
    const velocity = this.player.linvel();
    const rain=this.weather.kind==='rain' || this.weather.kind==='thunderstorm' ? this.weather.intensity : 0;
    const exposed=(this.wind || rain) && !inWater && start.y>=(this.weather.floor?.[Math.floor(start.x)] ?? 0) && this.isSkyExposed(start);
    const wind=exposed ? this.wind : 0;
    const cableVelocity=this.ziplines.length ? this.rideCable(start,input.vertical ?? 0,
      !this.ladder && !this.rolling && !this.drilling && !this.jetting && !this.grapple.deployed &&
      !grappleJump && !inWater && !this.stunned && !this.carrying && !input.swing) : undefined;
    const cartVelocity=this.goldshaft?.carts.step(this,start,axis,STEP);
    const swingVelocity=cartVelocity ?? cableVelocity ?? this.jungle?.swing(start,velocity,axis,input.vertical ?? 0,
      !this.ladder && !this.grounded && !this.rolling && !this.drilling && !this.jetting && !this.grapple.deployed &&
      !grappleJump && !inWater && !this.stunned && this.attackRecovery<ATTACK_RECOVERY_TICKS-10,STEP,wind);
    const fast=this.rolling || this.rollFlight;
    let kick=0;
    if(this.grounded || this.ladder || inWater)this.lastWall=this.kickTicks=0;
    if(this.kickTicks>0)this.kickTicks--;
    if(this.jumpBuffer>0 && !this.grace && !this.grounded && !this.ladder && !grappleJump &&
       !this.grapple.deployed && !this.rolling && !this.crouching && !this.carrying &&
       !this.stunned && !this.jetting && !this.drilling && !inWater && !this.inLava &&
       this.expedition?.relics.has('wallJump')){
      // Check the actual collision face, even when the player is already
      // steering away. Require the opposite wall or a landing to reset.
      const side=Math.sign(axis) || this.facing;
      for(const dir of [side,-side]){
        if(dir===this.lastWall)continue;
        const hit=this.physics.castRayAndGetNormal(new RAPIER.Ray(start,{x:dir,y:0}),
          PLAYER_RADIUS+.16,true,RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,this.player);
        if(!hit || dir*hit.normal.x>-.92)continue;
        this.lastWall=dir;
        this.kickTicks=10;
        kick=-dir;
        this.machinery.kick(this,{x:start.x+dir*hit.timeOfImpact,y:start.y});
        break;
      }
    }
    const jumping=!!kick || grappleJump || (this.grace>0 && this.jumpBuffer>0 && !waterDrag && !this.drilling && !this.jetting);
    const swimming=(waterDrag || lavaDrag) && !jumping;
    const wasGrounded=this.grounded;
    const walking=!this.ladder && !this.rolling && !jumping && !swimming && !this.drilling && !this.jetting;
    const followingGround=this.grounded && walking && !fast && !this.grapple.attached;
    const footY=start.y-this.footOffset;
    const quicksand=this.quicksand(start.x,footY);
    const slick=this.desert?.oil.some(b=>b.drain!==1 && within(b,start.x,footY,0,.24));
    const onIce=wasGrounded && (this.groundMaterial===Material.Ice || this.groundMaterial===Material.OilShale || !!slick);
    const onGravel=wasGrounded && this.groundMaterial===Material.Gravel;
    const inSnow=wasGrounded && this.groundMaterial===Material.Snow;
    const downhill=followingGround && !inWater && !quicksand && !this.riding && Math.abs(this.normal.x)>.25 ? Math.sign(this.normal.x) : 0;
    const film=downhill && exposed && !onIce ? rain : 0;
    const flow=downhill ? this.cave.slopeFlow(start.x,footY,downhill) : 0;
    // Swimming up a bank can overcome shallow runoff. A fed chute keeps
    // carrying the player downhill even while they hold the swim control.
    const climbingBank=input.swim && !this.cave.chutes.length && axis*downhill<0;
    const current=Math.min(climbingBank ? .25 : 1,Math.max(0,(flow-.006)/.055));
    const traction=onIce ? (axis ? .22 : .075) : (onGravel ? (axis ? .63 : .32) : 1)*(1-film*.48);
    const sliding=!axis && this.grounded && walking && !fast && !inWater && !this.grapple.attached &&
      (this.slideSpeed*velocity.x>0 || velocity.x*Math.sign(this.moveAxis)>1.3 || ((onIce || onGravel) && Math.abs(velocity.x)>.15));
    this.moveAxis=axis;
    const chillSpeed=this.chilled ? CHILLED_SPEED : 1;
    const stride=followingGround && axis*this.facing<0 ? BACKPEDAL_SPEED : 1;
    let target = axis * (fast ? 17 : this.crouching ? 3.1 : 6.2) * stride * (lavaDrag ? .52 : waterDrag ? .65+.13*strokePower : 1) *
      (inSnow ? .58 : 1) * (1-.46*mud) * chillSpeed * (this.webbed ? .63 : 1) +
      wind*(wasGrounded ? onIce ? .17 : axis ? .04 : 0 : .18);
    // A wet incline is still walkable. A running stream builds speed
    // downhill, with some braking authority left to an uphill input.
    target+=downhill*film*.72;
    if(current) target+=(downhill*10.5+axis*3.2-target)*current;
    if(quicksand) target=axis*2.35;
    // Drive the step through the normal ground controller so walls, slopes and
    // braking still work. Never use repeated swings as midair propulsion.
    const swing=input.swing;
    if(swing && followingGround && !this.carrying && this.attackRecovery<=ATTACK_RECOVERY_TICKS-9) {
      const {x,contactTick:t,blocked}=swing;
      const drive=blocked ? -Math.max(0,1-t/4) : Math.max(0,1-Math.abs(t)/3.5);
      target+=x*drive*(this.brew==='mad' && t>=0 ? -1.6 : 1)*(swing.tool==='pickaxe' ? 3.6 : 2.8)*(this.crouching ? .45 : 1);
    }
    if(!jumping)target+=this.logSurfaceSpeed;
    const drift=this.river?.id===142 ? this.river.ferryMomentum(this,this.riding?.monster,jumping,STEP) : 0;
    if(!axis && !jumping)target+=drift;
    const acceleration = fast ? (axis ? (this.grounded ? 29 : 9) : 1.8) : sliding ? 42 : this.grounded ? 65 : 36;
    const change=this.kickTicks>0 || (this.knockedDown && !this.grounded) || grappleJump || (this.transferTarget && axis>0) || this.yeti?.thrown || this.attackRecovery>ATTACK_RECOVERY_TICKS-9 || (this.grapple.attached && !axis && !this.grounded)
      ? 0 : acceleration*STEP*traction*(waterDrag ? .72 : 1)*(this.brew==='frog' && !wasGrounded ? .55 : 1);
    const grip=current ? Math.min(change,STEP*(17+9*Math.max(0,-axis*downhill))) : change;
    let vx=velocity.x + Math.max(-grip,Math.min(grip,target-velocity.x));
    if(onIce && followingGround && !axis && Math.abs(this.normal.x)>.1) vx+=this.normal.x*9*STEP;
    if(onIce && followingGround) vx+=wind*STEP*.50;
    // Follow the ground tangent and let the miner rest on an incline.
    let vy=this.grounded ? -vx*this.normal.x/this.normal.y : velocity.y;
    const restingSlope=followingGround && !axis && Math.abs(vx)<.001 && Math.abs(this.normal.x)>.01;
    if(followingGround && vy>.15) {
      // An uphill velocity is only useful while the miner can move forward.
      // A wall would otherwise turn it into a repeated vertical hop.
      const direction=Math.sign(vx);
      const ahead=this.physics.castShape(start,0,{x:direction,y:0},this.crouching ? this.crouchProbe : this.stepProbe,
        0,Math.abs(vx)*STEP,true,undefined,undefined,undefined,this.player);
      if(ahead && ahead.normal1.y<=.65 && ahead.normal1.x*direction<-.05) vy=0;
    }
    if (jumping) {
      if(!axis)vx+=drift;
      this.jumped=true;
      this.swimStrokeTicks=0;
      this.rollFlight=this.rolling && this.ballBoost && Math.abs(vx)>9;
      this.spinning=!!axis && this.owned.has('spin') && (!this.rolling || this.ballBoost);
      vy = this.rollFlight ? Math.max(9.2,Math.abs(vx)*.72) : 9.2;
      // Push off the seabed with both boots. Give a straight jump enough
      // hang time to catch a high rung without requiring a sideways spin.
      if(this.expedition && boots && inWater && !axis && inCove(start))vy=10.6;
      if(this.spinning && this.goldshaft)vy*=1+.12*Math.max(0,this.goldshaft.spinLevel-1);
      if(this.brew==='frog' && !this.rollFlight)vy*=1.24;
      if(grappleJump) vy=Math.max(vy,velocity.y);
      if(kick){
        vx=kick*7.5;
        vy=11.4;
        this.spinning=false;
      }
      this.jumpBuffer = this.grace = 0;
      this.airborne = true;
    }
    if(this.grapple.attached) this.spinning=false;
    if(swingVelocity) {
      vx=swingVelocity.x;vy=swingVelocity.y;
      this.spinning=this.rollFlight=false;
      this.grace=this.jumpBuffer=0;
    } else if(this.ladder) {
      const {x,top}=this.ladder;
      const vertical=input.vertical || (axis ? 1 : 0);
      vx=Math.max(-5,Math.min(5,(x-start.x)/STEP));
      // Move clear of the top lip before starting down the side of the bank.
      const speed=this.goldshaft ? 7.5 : 4.6;
      vy=vertical<0 && start.x>x+.25 ? 0 : Math.min(vertical*speed,(top+.14+this.footOffset-start.y)/STEP);
      this.spinning=this.rollFlight=false;
    } else if (this.drilling && this.drillDirection) {
      const speed=this.goldshaft?.drillSpeed ?? 9;
      vx=this.drillDirection.x*speed;
      vy=this.drillDirection.y*speed;
      this.spinning=this.rollFlight=false;
    } else if (this.jetting) {
      vy=Math.min(8,vy+34*STEP);
      if(this.brew!=='storm')this.fuel=Math.max(0,this.fuel-STEP*(this.goldshaft?.loadout.equipment==='turbine' ? .75 : 1));
      if(!this.fuel && this.goldshaft)this.fuel=this.goldshaft.emergencyRefill(start.y);
      this.spinning=this.rollFlight=false;
    } else if (swimming) {
      const rising=stroke!==null || input.swim || (input.vertical ?? 0)>0 || this.jumpBuffer>0;
      const diving=this.expedition && waterDrag && (input.vertical ?? 0)<0 && inCove(start);
      vy=rising ? Math.min(lavaDrag ? 3.6 : (5.2+1.1*strokePower)*(1-.42*mud)*chillSpeed,Math.max(-2.8,velocity.y)+(26+16*strokePower)*STEP) :
        diving ? Math.max(-4,velocity.y-15*STEP) :
        Math.max(lavaDrag ? -LAVA_SINK_SPEED : -WATER_SINK_SPEED*(1-.45*mud),velocity.y*Math.exp(-STEP*4));
      if(rising) this.spinning=this.rollFlight=false;
      // Finish the stroke over a half-tile bank when swimming into its bevel.
      if(rising && axis && waterDrag && !lavaDrag && !mud && canStroke && vy>0) {
        const probe=start.y-this.bodyWaterOffset;
        const surface=this.cave.waterSurfaceAt(start.x,probe);
        const row=Math.floor(surface),x=Math.floor(start.x+Math.sign(axis)*.85);
        const bank=x+row*this.cave.width;
        const rise=row+1-surface;
        if(surface-probe<.12 && rise>0 && rise<=MAX_STEP_UP &&
            this.cave.solid[bank] && !this.cave.solid[bank+this.cave.width])vy=Math.max(vy,7.5);
      }
      if(heatSwim){
        if((input.vertical ?? 0)<0)vy=-4;
        else if(rising)vy=Math.min(6,vy+2.6);
      }
    }
    if((this.desert || quicksand) && !this.jetting && !this.drilling && !this.ladder && !this.grapple.attached) {
      if(quicksand) {
        // Resist entry without cancelling the upward impulse as the feet clear the sand.
        const rising=(input.vertical ?? 0)>0 || input.swim || input.stroke || this.jumpBuffer>0;
        vx+=(target-vx)*.19;
        if(!jumping && vy<4) vy=rising ? (footY>quicksand.y-.45 ? 8.6 : 3.8) : Math.max(-.55,vy*.92);
        if(this.jumpBuffer>0) {this.jumpBuffer=0;vy=8.6;this.jumped=true;}
        this.spinning=this.rollFlight=false;
      }
      for(const w of this.desert?.winds ?? []) {
        const offset=windCenter(w,time)-start.x;
        if(Math.abs(offset)>1.65 || footY<w.y-.3 || footY>w.y+w.height) continue;
        vy=Math.min(9,Math.max(-2,vy)+STEP*54);
        if(!axis) vx+=offset*.35;
        this.spinning=this.rollFlight=false;
      }
    }
    if(this.alpine && inWater)vy=this.alpine.current(start,vy);
    if(this.expedition && inWater && !boots && !this.ladder && (!this.grapple.attached || start.x>=58 && start.x<62) &&
       vents.some(v=>start.x>=v.x && start.x<v.x+v.width && start.y>=v.bottom && start.y<v.top))
      vy=Math.max(vy,5);
    const overhead=fallAt(this,start.x,start.y+this.footOffset);
    // Keep boarding, climbing and powered traversal under player control.
    if(overhead && !this.ladder && !this.grapple.attached && !this.riding && !this.jetting && !this.drilling &&
       !this.grounded && !swingVelocity && !this.yeti?.thrown)
      vy=fallVelocity(vy,overhead,STEP);
    if(this.trial && inWater)vy=this.trial.lift(start,vy);
    if(this.island) ({vx,vy}=this.island.current(start,inWater,input.vertical ?? 0,STEP,vx,vy));
    if (!this.jetting && !this.drilling && this.grounded && !input.jet && this.owned.has('jet')) {
      const refill=(this.expedition?.relics.has('coil') ? 2.4 : 1.5)*(this.expedition?.purse.upgrades.has('bellows') ? 1.5 : 1);
      this.fuel=this.goldshaft ? this.goldshaft.refill(this.fuel,STEP) : Math.min(this.maxFuel,this.fuel+STEP*refill);
    }
    const bank=this.trial?.bank(start,this.rolling,vx,STEP);
    if(bank)({vx,vy}=bank);
    let gravity=bank || swingVelocity || this.ladder || this.drilling || restingSlope ? 0 : this.jetting ? .35 : swimming ? .24 : this.spinning ? .52 : this.rollFlight ? .66 : 1;
    if(this.goldshaft?.corruption.weightless && !this.jetting && !swimming && !this.rolling)gravity*=.55;
    if(this.expedition){
      this.expedition.gliding=!!input.stroke && vy<0 && !this.grounded && !this.rolling &&
        !this.jetting && !this.drilling && !inWater && !this.inLava && !this.ladder && !this.yeti?.thrown &&
        !this.grapple.attached && this.expedition.relics.has('glider');
      if(this.expedition.gliding)vy=Math.max(-2.2,vy);
    }
    this.player.setGravityScale(gravity,true);
    const climb=this.grounded ? -vx*this.normal.x/this.normal.y : 0;
    if(this.worldBoss?.arsenal?.parry) {
      // A caught line gives a short, collision-checked tug toward the captain.
      vx=Math.max(-14,Math.min(14,(this.worldBoss.x-start.x)*1.25));
      vy=3;
      this.grounded=false;
    }
    const incoming=this.grapple.constrain(start,{x:vx,y:vy},STEP);
    this.player.setLinvel(incoming,true);
    this.crates.step(this.player,time);
    this.updateCrateGate();
    for(const log of this.driftwood) {
      if(this.flood?.kind==='water') {
        // Buoyant timber rises with the river, unlike sinking island logs.
        log.y=this.flood.surface+.48;
        continue;
      }
      let surface=log.rest,bed=surface-1.6;
      if(this.expedition){
        // Excavating the lagoon can drain it. Follow the local water or
        // settle on the exposed sand rather than floating over the cut.
        const x=Math.floor(log.x);
        let floor=Math.floor(log.rest);
        while(floor>0 && !this.cave.solid[x+floor*this.cave.width])floor--;
        const water=this.cave.waterSurfaceAt(x,floor+1);
        surface=water<0 ? floor+1 : water+.16;
        bed=Math.max(floor+1,surface-1.6);
      }
      log.load=this.riding?.monster===log ? log.load+STEP : 0;
      const target=log.load>.18 ? bed : surface;
      log.y+=Math.max(-STEP*1.35,Math.min(STEP*.84,target-log.y));
    }
    const rideX=this.riding?.monster.x,rideY=this.riding?.monster.y;
    if(this.cars.length)moveCars(this,this.riding?.monster,input.vertical ?? 0,STEP);
    this.storySled?.step(this.physics,STEP);
    if(this.alpine?.id===123)this.alpine.moveLift(start,start.y-this.footOffset,
      this.onQuarryLift,input.vertical ?? 0,STEP);
    const hazard=this.island?.update(this,this.riding?.monster,input.vertical ?? 0,STEP) ??
      this.river?.update(this,this.riding?.monster) ??
      this.grove?.update(this,this.riding?.monster,axis,input.vertical ?? 0);
    if(hazard && !this.attackRecovery) this.knockBack(hazard,-1);
    if(!this.dead)this.sarcophagi?.step(this,start,STEP);
    for(const monster of this.monsters) {
      if(!this.inRange(monster,start)) continue;
      monster.step(this.physics,STEP,this.cave,this.brew==='ghost' ? undefined : start);
    }
    if(this.army.length && this.worldBoss?.boss==='pharaoh') {
      if(!this.worldBoss.hearts) {
        for(const soldier of this.army) soldier.hearts=0;
      } else if((!this.fires.length || this.combatStarted) && start.x>=(this.worldBoss.attackFromX ?? -Infinity) && this.summoned<this.army.length &&
          // In the longer tomb fight, wake one sarcophagus per quarter.
          (!this.expedition || (this.worldBoss.attackTime===null && !this.army.some(m=>m.hearts) &&
            this.worldBoss.hearts/this.worldBoss.rules.hearts<=1-this.summoned/this.army.length)) &&
          (this.expedition || (this.waveTime-=STEP)<=0)) {
        this.army[this.summoned++].setSummoned(true);
        this.waveTime=this.summoned%2 ? .55 : 3.2;
      }
      // Levitate above the raised guard until it falls.
      this.worldBoss.commanding=!!this.expedition && this.army.some(m=>m.hearts>0);
    }
    this.updateMissiles();
    this.powder?.step(STEP,this.oil,(p,radius)=>this.explode(p,true,radius),this);
    this.updateSnowballs();
    let p=this.player.translation(), v=this.player.linvel();
    // Braking against a current can leave velocity opposite the input.
    // Only assist a blocked step when actually driving in the requested direction.
    const stopped=vx*axis>0 && v.x*axis<vx*axis*.45;
    const stepUp=stopped && this.grounded && walking ? this.stepOntoLedge(p,Math.sign(axis)) : null;
    if(stepUp) {
      p=stepUp.position;v={x:vx,y:0};
      this.player.setTranslation(p,true);
      this.player.setLinvel(v,true);
    }
    const ray = new RAPIER.Ray(p, { x: 0, y: -1 });
    const centerHit=stepUp ?? this.physics.castRayAndGetNormal(ray,this.rolling ? .67 : this.footOffset+.19,true,
      undefined,undefined,undefined,this.player);
    const checkingRamp=!stepUp && walking && axis && (!centerHit || centerHit.normal.x*axis>=-.05);
    const support=!stepUp && (followingGround || checkingRamp) ? this.footSupport(p) : null;
    const stayingOnGround=followingGround && !!support;
    const hit=support && (stayingOnGround || support.normal.x*axis<-.05) ? support : centerHit;
    if(stayingOnGround) {
      const tangentY=-v.x*support.normal.x/support.normal.y;
      if(v.y>tangentY+.15) {
        // Keep ordinary footsteps against the next slope as it levels out.
        v={x:v.x,y:tangentY};
        this.player.setLinvel(v,true);
      }
    }
    this.grounded=!!stepUp || stayingOnGround || (!!hit && hit.normal.y>.65 && v.x*hit.normal.x+v.y*hit.normal.y<.6 &&
      !(this.jetting && v.y>0));
    if(this.rolling && this.ballBoost && !this.jetting && !this.drilling && Math.abs(vx)>9 && climb>4 &&
        (!this.grounded || (hit && -vx*hit.normal.x/hit.normal.y < climb*.55))) {
      this.player.setLinvel({x:vx,y:Math.max(v.y, Math.min(14,climb*.9))},true);
      this.rollFlight=this.airborne=true;
      this.grounded=false;
    }
    this.groundMaterial=Material.Air;
    if(this.grounded && hit) {
      this.normal=hit.normal;
      const tile=this.nearbySolidTile(p.x-hit.normal.x*.05,p.y-hit.timeOfImpact-hit.normal.y*.05);
      if(this.grove?.landedLog && 'collider' in hit && hit.collider===this.grove.landedLog) this.groundMaterial=Material.Wood;
      else if(tile) this.groundMaterial=this.cave.solid[tile.x+tile.y*this.cave.width];
    }
    // Land only from above and carry the rider along as the creature patrols.
    if(this.platforms.length) {
      const ride=this.riding;
      this.riding=undefined;
      const onDock=this.island?.onDock;
      const quarry=this.alpine?.id===123;
      const transit=this.cars.length>0 && !jumping && !this.ladder && !this.jetting;
      const crossing=this.machinery.devices.length>0 && !jumping && !this.ladder && !this.jetting;
      // The bank can still support the feet as they cross onto a lily, raft or lift.
      const atBank=this.grove?.kind==='sluice' || this.grove?.kind==='lift';
      const boarding=(this.river || atBank) && !jumping && !this.jetting && !this.ladder;
      if((!this.grounded || onDock || quarry || transit || crossing || boarding) && v.y<=(quarry ? .5 : 0) && !(quarry && jumping) && !swingVelocity && !(onDock && this.ladder)) {
        for(const platform of this.platforms) {
          const {monster,height,halfWidth}=platform;
          const car=monster instanceof Car;
          if(!monster.hearts || (this.ladder && monster.y===this.ladder.top && monster.x===this.ladder.x))continue;
          // A foot can still touch the bevel as it crosses onto a rung.
          const supported=(crossing && platform.machine) || (transit && platform.rung) || (boarding && platform.bankAccess);
          if(car ? !transit : this.grounded && !onDock && !quarry && !supported)continue;
          const x=p.x+(ride===platform && this.grove?.kind!=='rope' ? monster.x-rideX! : 0);
          const log=this.grove?.kind==='logs';
          if(Math.abs(x-monster.x)>halfWidth*(log ? .86 : 1))continue;
          const top=monster.y+height+(log?mossHeight(x-monster.x):0);
          // Use the previous deck height for an existing rider. A fast
          // falling platform can move much farther than the contact margin.
          const sled=monster===this.storySled;
          const contact=log ? monster.y+mossHeight(start.x-monster.x) :
            ride===platform && (this.island || quarry || sled || car || platform.bankAccess) ? rideY!+height : top;
          const margin=quarry || sled || car || atBank ? .24 : this.grove?.kind==='rope' ? .55 : onDock ? .35 : .09;
          // Follow the curved crown downhill once aboard. New landings still come from above.
          if(!(log && ride===platform) &&
            (start.y-this.footOffset<contact-margin || p.y-this.footOffset>(log ? top : contact)+(car ? .26 : quarry ? .17 : .03)))continue;
          this.riding=platform;
          this.grounded=true;
          this.normal={x:0,y:1};
          p={x,y:top+this.footOffset};v={x:v.x,y:0};
          this.player.setTranslation(p,true);
          this.player.setLinvel(v,true);
          break;
        }
      }
    }
    this.grace = this.grounded ? 0.09 : Math.max(0, this.grace - STEP);
    if(this.alpine?.step(this,STEP)){
      this.takeDamage(this.maxHearts,'avalanche');
      return;
    }
    if(this.zipline?.signalX!==undefined && start.x<this.zipline.signalX && p.x>=this.zipline.signalX)
      this.litSignals.add(this.zipline);
    if(this.key && !this.keyHidden && !this.hasKey && !this.river?.keySuspended && !this.trial?.keyBlocked && !this.alpine?.keyBuried &&
       Math.hypot(p.x-this.key.x,p.y-this.key.y)<.94) {
      this.hasKey=true;
      this.rewards.onScore?.('pickup',this.key);
    }
    if(this.keyDoor?.step(this.physics,p,p.y-this.footOffset,this.hasKey && !this.keyUsed &&
       (!this.expedition || this.expedition.vaultReady),STEP)) {
      this.keyUsed=true;
      this.keyDoorOpened=true;
      if(this.expedition)this.expedition.revision++;
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - STEP);
    for (const pickup of this.pickups) {
      if (!this.owned.has(pickup.kind) && Math.hypot(p.x-pickup.x,p.y-pickup.y)<.9) {
        if(usesAmmo(pickup.kind) && pickup.kind!==this.stolenPickup?.kind)
          this.ammo[pickup.kind]=starterAmmo[pickup.kind];
        this.owned.add(pickup.kind);
        this.rewards.onScore?.('pickup',pickup);
        if(pickup.kind==='gravityBoots')this.expedition?.cove.takeBoots(p);
        this.pickedUp.push(pickup.kind);
        if(pickup===this.stolenPickup) this.stolenPickup=null;
      }
    }
    this.inWater=this.isBodyInWater(p);
    if(this.inWater) {
      this.soak(p);
      this.jetting=false;
    }
    this.wetSlide=this.grounded && !this.inWater && downhill*v.x>0 ? Math.max(film,current) : 0;
    this.slideSpeed=this.wetSlide && (current || !axis) ? v.x :
      sliding && this.grounded && !this.inWater && v.x*velocity.x>0 ? v.x : 0;
    const wheel=this.nextWheel;
    if(wheel && current>0 && this.wetSlide && v.x*wheel.direction>4 &&
        Math.abs(p.x-wheel.x)<.72 && Math.abs(p.y-this.footOffset-wheel.y)<1.1) this.wheelsLit++;
    const headUnderwater=this.isHeadUnderwater(p);
    const foot={x:p.x,y:p.y-this.footOffset};
    if(this.grounded) this.trial?.rememberVaultBank(p.x,foot.y);
    const lavaDepth=lavaDepthAt(this.cave.lava,this.cave.solid,this.cave.width,this.cave.height,time,foot);
    const drop=this.mountainDropAt(p.x);
    if(p.y< -2) {
      this.respawn('hazard');
      return;
    }
    if(this.yeti?.thrown && this.grounded) {
      this.yeti.thrown=false;
      this.player.setLinvel({x:0,y:0},true);
      this.landingSpeed=12;
    } else if(!wasGrounded && this.grounded && hit && !this.inWater && lavaDepth===null) {
      const speed=(-incoming.x*hit.normal.x+(25*gravity*STEP-incoming.y)*hit.normal.y)*
        (this.groundMaterial===Material.Snow ? .62 : 1);
      if(!jumping && incoming.y<-2) this.landingSpeed=Math.max(0,speed);
      // The bevel against a pit wall can support the capsule above the centre ray.
      const hitRock=(drop?.kind==='rock' && p.y<=drop.bottom+2.5) || this.trial?.isPitRock(p.y-hit.timeOfImpact);
      const damage=hitRock || speed>=32 ? this.maxHearts : speed>=24 ? 2 : speed>=17 ? 1 : 0;
      if(damage) this.takeDamage(damage,'fall');
    }
    if(!this.dead) this.updateHazards(p,v,headUnderwater,lavaDepth,start.x,overhead);
    if(!this.dead && (this.desert || this.course)) this.updateCourse(p);
    if(!this.dead && (!this.expedition || this.expedition.active===this.webSpider)) this.updateSpiderWebs(p);
    if(!this.dead && this.yeti && (!this.fires.length || this.combatStarted) && (!this.expedition || this.expedition.active===this.yeti.boss)) {
      const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
      this.yeti.step(this.physics,this.player,shape,STEP);
      if(this.yeti.event==='grab') {
        this.grapple.release();
        this.grappleJumpPending=this.jetting=this.drilling=this.spinning=this.rollLatched=false;
        this.holdingSnowball=false;
        this.jumpBuffer=this.grace=0;
        this.updateStance('stand');
      }
      if(this.yeti.grabbing || this.yeti.thrown) this.grounded=false;
      if(this.yeti.event==='hit' && !this.attackRecovery) this.knockBack('snowball',-1);
    }
    if(!this.dead && !this.bossEnding && this.castle && this.duel && this.king)this.advanceThrone(p);
    if(!this.dead && this.duel && (!this.castle || !this.duel.boss.hearts || !this.protectedAtFire(p)) && (!this.expedition || this.expedition.active===this.duel.boss)) {
      const shape=this.rolling ? this.ball : this.crouching ? this.crouchCapsule : this.capsule;
      const away=this.duel.step(this.physics,p,shape,STEP);
      if(away && !this.attackRecovery) {
        this.attackRecovery=ATTACK_RECOVERY_TICKS;
        this.takeDamage(1,'magic');
        if(!this.dead) {
          this.grapple.release();
          this.player.setLinvel({x:away*5,y:3.2},true);
          this.grounded=false;
          this.grace=0;
        }
      }
    }
    if(this.castle && this.duel && !this.dead)this.castle.sealCourt(this.duel);
    this.updateIcicles(p);
    const heart=this.seamHeart;
    if(heart && !this.dead && Math.hypot(p.x-heart.x,p.y-heart.y)<.8 &&
       !this.physics.castRay(new RAPIER.Ray(p,{x:heart.x-p.x,y:heart.y-p.y}),1,true,RAPIER.QueryFilterFlags.ONLY_FIXED)){
      this.seamHeart=undefined;
      this.hasSeamHeart=true;
      this.rewards.onScore?.('pickup',heart);
      this.gainStoryHeart(heart);
    }
    if(!this.dead)this.rewards.step(this,p,STEP);
    if(!this.dead && this.goldshaft){
      this.goldshaft.stepOre(this.cave,p,STEP);
      const cache=this.goldshaft.collect(p);
      if(cache && this.hearts<this.maxHearts)this.rewards.cacheHeart(cache);
      this.goldshaft.recoverGold(this,p);
      this.goldshaft.trade.step(this.goldshaft,p);
      this.goldshaft.tremors.step(this,p,STEP);
      this.goldshaft.visitLodge(this,p);
      this.goldshaft.wander(this,STEP);
    }
    if(this.expedition && !this.dead && this.grounded && !this.riding && !this.inWater && !this.inLava && !this.onFire)
      this.expedition.purse.rememberGround(this,p.x,foot.y);
    if(!this.dead && !this.expedition){
      this.restAtFire();
      this.checkStoryCheckpoint();
    }
    if(this.grounded) {
      const below=Math.floor(p.x)+Math.floor(p.y-(hit?.timeOfImpact ?? this.footOffset+.06)-.08)*this.cave.width;
      if(!this.cave.streamed && this.airborne && this.cave.solid[below]===Material.Obsidian) this.completed=true;
      this.airborne=this.spinning=this.rollFlight=false;
    }
  }

  dispose() { this.crates.dispose();this.physics.free(); }
}
