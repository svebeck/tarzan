import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, HEIGHT, SPAWN, Material, HAND_REACH, inPickaxeReach, MATERIAL_HARDNESS, digTool, type CaveLayout, type DigMode } from './cave.ts';
import { lavaDepthAt } from './fluid-surface.ts';
import { Crates } from './crates.ts';
import { Grapple } from './grapple.ts';
import { FUEL_SECONDS, placePickups, type AbilityInput, type Pickup, type Upgrade } from './upgrades.ts';
import { drillAim, pickaxeAim } from './tool-aim.ts';

export const STEP = 1 / 60;
export const OXYGEN_SECONDS = 12;
export const LAVA_BURN_TICKS = 36;
export const DRILL_COOLDOWN_SECONDS = 2.5;
const DRILL_COOLDOWN_TICKS = DRILL_COOLDOWN_SECONDS / STEP;
const DRILL_OVERHEAT = .94;
const DRILL_HEAT_PER_HARDNESS = .012;
const DRILL_WATER_COOLING_RATE = 2.6;
const DRILL_WATER_COOLDOWN_TICKS = 6;
const DRILL_WATER_SAMPLES = [.32,.66,1.05];
const MAX_STEP_UP = .55;
const STEP_CLEARANCE = .02;
const STEP_FORWARD = .24;
const PLAYER_RADIUS = .32;
const STAND_HALF_HEIGHT = .80;
const CROUCH_HALF_HEIGHT = .48;
const BALL_RADIUS = .43;
const FOOT_RADIUS = .29;
const WATER_SINK_SPEED = 1.15;
const LAVA_SINK_SPEED = .48;
const BOOTS_LAVA_SINK_SPEED = 1.8;
const LAVA_SINK_DELAY_TICKS = 12;
type Stance = 'stand' | 'crouch' | 'roll';
export type AuthoredLevel = {
  layout:CaveLayout;
  spawn:RAPIER.Vector;
  pickups:Pickup[];
  crates:readonly RAPIER.Vector[];
  startingGear:readonly Upgrade[];
  leftBoundary?:number;
};

export class Game {
  cave: Cave;
  physics = new RAPIER.World({ x: 0, y: -25 });
  player: RAPIER.RigidBody;
  readonly pickups: Pickup[];
  readonly spawn:RAPIER.Vector;
  readonly crates: Crates;
  readonly grapple:Grapple;
  grappleImpact:ReturnType<Grapple['step']>=null;
  readonly owned = new Set<Upgrade>();
  private readonly capsule = new RAPIER.Capsule(STAND_HALF_HEIGHT-PLAYER_RADIUS,PLAYER_RADIUS);
  private readonly crouchCapsule = new RAPIER.Capsule(CROUCH_HALF_HEIGHT-PLAYER_RADIUS,PLAYER_RADIUS);
  private readonly stepProbe = new RAPIER.Capsule(.48,.31);
  private readonly crouchProbe = new RAPIER.Capsule(.16,.31);
  private readonly footProbe = new RAPIER.Ball(FOOT_RADIUS);
  private readonly headProbe = new RAPIER.Ball(PLAYER_RADIUS);
  private readonly ball = new RAPIER.Ball(BALL_RADIUS);
  private stance:Stance = 'stand';
  private rollLatched = false;
  get rolling() { return this.stance==='roll'; }
  get crouching() { return this.stance==='crouch'; }
  get footOffset() { return this.rolling ? BALL_RADIUS : this.crouching ? CROUCH_HALF_HEIGHT : STAND_HALF_HEIGHT; }
  private get headCenterOffset() { return this.footOffset-PLAYER_RADIUS; }
  spinning = false;
  jetting = false;
  fuel = FUEL_SECONDS;
  oxygen = OXYGEN_SECONDS;
  inWater = false;
  get swimming() { return this.inWater && !this.owned.has('gravityBoots'); }
  drillDirection: {x:number;y:number} | null = null;
  drillImpact: RAPIER.Vector | null = null;
  drillHeat = 0;
  private drillCooldownTicks = 0;
  get drillCoolingDown() { return this.drillCooldownTicks>0; }
  get drillHeatFraction() { return this.drillCoolingDown ? this.drillHeat : Math.min(1,this.drillHeat/DRILL_OVERHEAT); }
  drilling = false;
  private drillCoast = 0;
  private rollFlight = false;
  private terrain = new Map<number,{version:number; collider?:RAPIER.Collider}>();
  private normal={x:0,y:1};
  get groundSlope() { return -this.normal.x/this.normal.y; }
  private revision = -1;
  private frame = 0;
  private grace = 0;
  private jumpBuffer = 0;
  private grappleJumpPending = false;
  private airborne = false;
  grounded = false;
  slideSpeed = 0;
  private moveAxis = 0;
  completed = false;
  facing = -1;
  respawns = 0;
  respawnReason: 'oxygen' | 'hazard' | 'lava' = 'hazard';
  lavaBurnTicks = 0;
  private lavaSinkFloor = 0;
  digCooldown = 0;

  constructor(seed?:number,level?:AuthoredLevel) {
    this.spawn=level?.spawn ?? SPAWN;
    this.cave=new Cave(seed,level?.layout);
    this.grapple=new Grapple(this.cave);
    this.pickups=level?.pickups ?? placePickups(this.cave);
    for(const upgrade of level?.startingGear ?? []) this.owned.add(upgrade);
    this.physics.timestep = STEP;
    this.rebuild();
    if(level?.leftBoundary!==undefined) {
      this.physics.createCollider(RAPIER.ColliderDesc.cuboid(.25,HEIGHT).setTranslation(level.leftBoundary-.25,0).setFriction(0));
    }
    this.player = this.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(this.spawn.x,this.spawn.y).lockRotations().setCcdEnabled(true));
    this.setPlayerCollider(this.capsule);
    this.crates=new Crates(this.physics,this.cave,this.pickups,level?.crates);
  }

  private rebuild() {
    for(const [id,chunk] of this.cave.chunks) {
      const old=this.terrain.get(id);
      if(old?.version===chunk.version) continue;
      if(old?.collider) this.physics.removeCollider(old.collider,true);
      const vertices:number[]=[], indices:number[]=[], lookup=new Map<number,number>();
      for(const edge of chunk.edges) for(const v of edge){
        const key=v.x*2 + v.y*2*(WIDTH*2+1);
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
    const head=this.physics.castShape({x:p.x,y:p.y+this.headCenterOffset},0,step,this.headProbe,0,.72,false,
      RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,this.player);
    if(!head || head.normal1.y>.05 || head.normal1.x*dx+head.normal1.y*step.y>=-.05) return null;

    // Slopes run between tile centers. Find the solid sample on the rock
    // side of the contact, which may be in a different cell from the tip.
    const contactX=head.witness1.x-head.normal1.x*.01, contactY=head.witness1.y-head.normal1.y*.01;
    const x0=Math.floor(contactX-.5), y0=Math.floor(contactY-.5);
    let target:{x:number;y:number}|null=null, nearest=Infinity;
    for(let y=y0;y<=y0+1;y++) for(let x=x0;x<=x0+1;x++) {
      if(!this.cave.inside(x,y) || !this.cave.solid[x+y*WIDTH]) continue;
      const distance=(x+.5-contactX)**2+(y+.5-contactY)**2;
      if(distance>=nearest) continue;
      target={x,y};nearest=distance;
    }
    if(!target || !this.cave.canDig(target.x,target.y,p.x,p.y)) return null;
    return {...target,overhead:head.normal1.y<-.05};
  }

  footGround(x:number,baseY:number) {
    const ray=new RAPIER.Ray({x,y:baseY+.5},{x:0,y:-1});
    const hit=this.physics.castRayAndGetNormal(ray,1.05,true,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,undefined,this.player);
    if(!hit || hit.normal.y<=.65) return null;
    return {y:baseY+.5-hit.timeOfImpact,angle:Math.atan2(-hit.normal.x,hit.normal.y)};
  }

  diagonalDigHits(x:number,y:number,direction:{x:number;y:number},p=this.player.translation()) {
    return this.cave.diagonalDigHits(x,y,p.x,p.y,direction,p.y+this.headCenterOffset);
  }

  digTarget(dx:number, dy:number, mode:DigMode='pickaxe', keyboard=false) {
    const length=Math.hypot(dx,dy);
    if(!Number.isFinite(length) || length<.001) return null;
    const tool=digTool(mode), byHand=tool==='hands';
    if(tool==='pickaxe') ({x:dx,y:dy}=pickaxeAim({x:dx,y:dy},keyboard));
    else {dx/=length;dy/=length;}
    const p = this.player.translation();
    const column=Math.floor(p.x);
    if(tool==='pickaxe' && dx && dy) {
      const x=column+Math.sign(dx), y=Math.floor(p.y)+Math.sign(dy);
      return this.diagonalDigHits(x,y,{x:dx,y:dy},p).length ? {x,y} : null;
    }
    const headroom=keyboard && !dy && tool==='pickaxe' && this.grounded ? this.pickaxeHeadTarget(p,dx) : null;
    for (let d=.6;!byHand || d<=HAND_REACH;d+=.2) {
      const x = Math.floor(p.x + dx * d), y = Math.floor(p.y + dy * d);
      if(!byHand && !inPickaxeReach(x,y,p.x,p.y)) break;
      // Keep diagonal hand digs ahead of the miner on flat ground.
      if(keyboard && dx && dy && x===column) continue;
      if(this.cave.inside(x,y) && this.cave.solid[x+y*WIDTH]) {
        if(headroom && (x-headroom.x)*dx>=(headroom.overhead ? 0 : 1)) break;
        return this.cave.canDig(x,y,p.x,p.y,tool) ? {x,y} : null;
      }
      if(!keyboard && !dy && this.cave.inside(x,y+1) && this.cave.solid[x+(y+1)*WIDTH]) {
        return this.cave.canDig(x,y+1,p.x,p.y,tool) ? {x,y:y+1} : null;
      }
    }
    return headroom ? {x:headroom.x,y:headroom.y} : null;
  }

  dig(x: number, y: number, mode:DigMode='pickaxe', direction?:{x:number;y:number}, keyboard=false) {
    const tool=digTool(mode);
    if(this.lavaBurnTicks || this.digCooldown>0 || (tool!=='hands' && !this.owned.has(tool))) return false;
    const p = this.player.translation();
    if(!this.cave.dig(x,y,p.x,p.y,tool,direction,keyboard,p.y+this.headCenterOffset)) return false;
    this.digCooldown = tool==='hands' ? .65 : .16;
    return true;
  }

  jump() {
    if(this.lavaBurnTicks) return;
    this.jumpBuffer=.12;
    if(this.grapple.attached) {
      this.grapple.release();
      this.grappleJumpPending=true;
    }
  }

  useGrapple(direction:RAPIER.Vector) {
    if(this.owned.has('grapple') && !this.lavaBurnTicks && !this.rolling && !this.crates.carried)
      this.grapple.toggle(this.player.translation(),direction);
  }

  requestStance(next:'stand'|'roll') {
    if(this.lavaBurnTicks) return;
    if(next==='roll' && (!this.owned.has('roll') || this.crates.carried)) return;
    this.rollLatched=next==='roll';
  }

  private setPlayerCollider(shape:RAPIER.Shape) {
    // Replace resting contacts along with the shape so the old capsule can't
    // push the miner upward after a crouch.
    if(this.player.numColliders()) this.physics.removeCollider(this.player.collider(0),true);
    this.physics.createCollider(new RAPIER.ColliderDesc(shape).setFriction(0).setRestitution(0),this.player);
  }

  private updateStance(wanted:Stance) {
    if(wanted===this.stance || (wanted!=='stand' && !this.grounded)) return;
    const p=this.player.translation();
    const height=wanted==='roll' ? BALL_RADIUS : wanted==='crouch' ? CROUCH_HALF_HEIGHT : STAND_HALF_HEIGHT;
    const shape=wanted==='roll' ? this.ball : wanted==='crouch' ? this.crouchCapsule : this.capsule;
    const needsClearance=wanted==='roll' || height>this.footOffset;
    const center={x:p.x,y:p.y+height-this.footOffset+(needsClearance ? .01 : 0)};
    if(needsClearance && this.physics.intersectionWithShape(center,0,shape,
        undefined,undefined,undefined,this.player)) return;
    this.player.setTranslation(center,true);
    this.setPlayerCollider(shape);
    this.stance=wanted;
  }

  private readonly heatDrill=(material:number)=>{
    const hardness=MATERIAL_HARDNESS[material];
    const firstContactHeat=.76*hardness/MATERIAL_HARDNESS[Material.Obsidian];
    this.drillHeat=Math.max(firstContactHeat,this.drillHeat+hardness*DRILL_HEAT_PER_HARDNESS);
  };

  private updateDrill(held:boolean, axis:number, vertical:number, aim?:AbilityInput['drillAim']) {
    const wasDrilling=this.drilling;
    this.drilling=false;
    this.drillImpact=null;
    const activated=held && this.owned.has('drill');
    if(!activated && this.drillHeat===0) {
      this.drillDirection=null;
      this.drillCoast=0;
      return;
    }
    const p=this.player.translation();
    const dir=aim || !this.drillDirection ? drillAim(axis,vertical,this.facing,this.player.linvel(),aim) : this.drillDirection;
    const submerged=DRILL_WATER_SAMPLES.some(distance=>this.cave.isWaterAt(p.x+dir.x*distance,p.y+dir.y*distance));
    if(this.drillCoolingDown) {
      this.drillCooldownTicks=Math.max(0,this.drillCooldownTicks-(submerged ? DRILL_WATER_COOLDOWN_TICKS : 1));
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
    const removed=this.cave.drillAhead(p.x,p.y,dir.x,dir.y,submerged ? undefined : this.heatDrill);
    // The existing colliders still show the face before the cut. The ray
    // also catches bedrock, and the bore can cut its sides even if the ray misses.
    const hit=this.physics.castRay(new RAPIER.Ray(p,dir),1.2,true,
      RAPIER.QueryFilterFlags.ONLY_FIXED,undefined,undefined,this.player);
    if(hit || removed) {
      const distance=hit?.timeOfImpact ?? 1.05;
      this.drillImpact={x:p.x+dir.x*distance,y:p.y+dir.y*distance};
    }
    // Bridge the small spaces between terrain samples, then release the
    // thrust at a cavern opening so the cut ends cleanly.
    if(this.drillHeat>=DRILL_OVERHEAT) {
      this.drillCooldownTicks=DRILL_COOLDOWN_TICKS;
      this.drillHeat=1;
      this.drillCoast=0;
    } else {
      this.drillCoast=removed ? .17 : Math.max(0,this.drillCoast-STEP);
    }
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
    return {normal,timeOfImpact:offset+hit.time_of_impact+FOOT_RADIUS*normal.y};
  }

  private dropCarriedCrate() {
    if(this.crates.carried && !this.crates.drop(this.player,this.facing))
      this.crates.smash(this.crates.carried,this.player.translation());
  }

  private stopPlayer() {
    this.grapple.release();
    this.grappleImpact=null;
    this.grappleJumpPending=false;
    this.player.setLinvel({x:0,y:0},true);
    this.airborne=this.grounded=this.inWater=false;
    this.slideSpeed=this.moveAxis=0;
    this.stance='stand';
    this.rollLatched=false;
    this.spinning=this.jetting=this.drilling=this.rollFlight=false;
    this.drillDirection=this.drillImpact=null;
    this.drillCoast=this.drillHeat=this.drillCooldownTicks=this.grace=this.jumpBuffer=0;
  }

  private respawn(reason:Game['respawnReason']) {
    this.respawnReason=reason;
    this.dropCarriedCrate();
    this.stopPlayer();
    this.player.setTranslation(this.spawn,true);
    this.setPlayerCollider(this.capsule);
    this.player.setGravityScale(1,true);
    this.player.setEnabled(true);
    this.fuel=FUEL_SECONDS;
    this.oxygen=OXYGEN_SECONDS;
    this.respawns++;
  }

  step(axis: number, input: AbilityInput = {}) {
    this.frame++;
    this.grappleImpact=null;
    this.digCooldown = Math.max(0, this.digCooldown - STEP);
    if (this.frame % 2 === 0) this.cave.flow();
    const time=this.frame*STEP;
    if(this.lavaBurnTicks) {
      if(this.revision!==this.cave.revision) this.rebuild();
      this.crates.step(this.player,time);
      if(this.lavaBurnTicks<=LAVA_BURN_TICKS-LAVA_SINK_DELAY_TICKS) {
        const p=this.player.translation();
        const speed=this.owned.has('gravityBoots') ? BOOTS_LAVA_SINK_SPEED : LAVA_SINK_SPEED;
        this.player.setTranslation({x:p.x,y:Math.max(this.lavaSinkFloor,p.y-speed*STEP)},false);
      }
      if(--this.lavaBurnTicks===0) this.respawn('lava');
      return;
    }
    const facing=input.facing ?? axis;
    if(facing) this.facing=Math.sign(facing);
    if(input.drillRetarget) {
      this.drillDirection=null;
      this.drillCoast=0;
    }
    this.updateDrill(!!input.drill,axis,input.vertical ?? 0,input.drillAim);
    if (this.revision !== this.cave.revision) this.rebuild();
    const grappleJump=this.grappleJumpPending;
    this.grappleJumpPending=false;
    this.jetting=!!input.jet && this.owned.has('jet') && this.fuel>0 && !this.drilling && !grappleJump;
    const canRoll=this.owned.has('roll') && !this.jetting && !this.drilling && !this.crates.carried && !this.grapple.deployed;
    const wanted=canRoll && (input.roll || this.rollLatched) ? 'roll' :
      (input.vertical ?? 0)<0 ? 'crouch' : 'stand';
    this.updateStance(wanted);
    const start=this.player.translation();
    this.grappleImpact=this.grapple.step(start,input.grappleReel ?? 0,STEP);
    const bodyOffset=this.stance==='stand' ? .35 : .25;
    const inWater=this.cave.isWaterAt(start.x,start.y-bodyOffset);
    const waterDrag=inWater && !this.owned.has('gravityBoots');
    const headOffset=this.stance==='stand' ? .58 : .31;
    const velocity = this.player.linvel();
    const fast=this.rolling || this.rollFlight;
    const jumping=grappleJump || (this.grace>0 && this.jumpBuffer>0 && !this.drilling && !this.jetting
      && (!waterDrag || !this.cave.isWaterAt(start.x,start.y+headOffset)));
    const swimming=waterDrag && !jumping;
    const walking=!this.rolling && !jumping && !swimming && !this.drilling && !this.jetting;
    const followingGround=this.grounded && walking && !fast && !this.grapple.attached;
    const sliding=!axis && this.grounded && walking && !fast && !inWater && !this.grapple.attached &&
      (this.slideSpeed*velocity.x>0 || velocity.x*Math.sign(this.moveAxis)>1.3);
    this.moveAxis=axis;
    const target = axis * (fast ? 17 : this.crouching ? 3.1 : 6.2) * (waterDrag ? .65 : 1);
    const acceleration = fast ? (axis ? (this.grounded ? 29 : 9) : 1.8) : sliding ? 42 : this.grounded ? 65 : 36;
    const change=grappleJump || (this.grapple.attached && !axis && !this.grounded) ? 0 : acceleration*STEP*(waterDrag ? .72 : 1);
    let vx=velocity.x + Math.max(-change,Math.min(change,target-velocity.x));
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
      this.rollFlight=this.rolling && Math.abs(vx)>9;
      this.spinning=!!axis && this.owned.has('spin');
      vy = this.rollFlight ? Math.max(9.2,Math.abs(vx)*.72) : 9.2;
      if(grappleJump) vy=Math.max(vy,velocity.y);
      this.jumpBuffer = this.grace = 0;
      this.airborne = true;
    }
    if(this.grapple.attached) this.spinning=false;
    if (this.drilling && this.drillDirection) {
      vx=this.drillDirection.x*9;
      vy=this.drillDirection.y*9;
      this.spinning=this.rollFlight=false;
    } else if (this.jetting) {
      vy=Math.min(8,vy+34*STEP);
      this.fuel=Math.max(0,this.fuel-STEP);
      this.spinning=this.rollFlight=false;
    } else if (swimming) {
      const rising=input.swim || (input.vertical ?? 0)>0 || this.jumpBuffer>0;
      vy=rising ? Math.min(5.2,Math.max(-2.8,velocity.y)+26*STEP) : Math.max(-WATER_SINK_SPEED,velocity.y*Math.exp(-STEP*4));
      if(rising) this.spinning=this.rollFlight=false;
    }
    if (!this.jetting && !this.drilling && this.grounded && !input.jet && this.owned.has('jet')) {
      this.fuel=Math.min(FUEL_SECONDS,this.fuel+STEP*1.5);
    }
    const gravity=this.drilling || restingSlope ? 0 : this.jetting ? .35 : swimming ? .24 : this.spinning ? .52 : this.rollFlight ? .66 : 1;
    this.player.setGravityScale(gravity,true);
    const climb=this.grounded ? -vx*this.normal.x/this.normal.y : 0;
    this.player.setLinvel(this.grapple.constrain(start,{x:vx,y:vy},STEP),true);
    this.crates.step(this.player,time);
    let p=this.player.translation(), v=this.player.linvel();
    const stopped=axis!==0 && v.x*axis<vx*axis*.45;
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
    if(this.rolling && !this.jetting && !this.drilling && Math.abs(vx)>9 && climb>4 &&
        (!this.grounded || (hit && -vx*hit.normal.x/hit.normal.y < climb*.55))) {
      this.player.setLinvel({x:vx,y:Math.max(v.y, Math.min(14,climb*.9))},true);
      this.rollFlight=this.airborne=true;
      this.grounded=false;
    }
    if(this.grounded && hit) this.normal=hit.normal;
    this.grace = this.grounded ? 0.09 : Math.max(0, this.grace - STEP);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - STEP);
    const below = Math.floor(p.x) + Math.floor(p.y - (hit?.timeOfImpact ?? this.footOffset+.06) - .08) * WIDTH;
    if (this.grounded) {
      if (this.airborne && this.cave.solid[below] === Material.Obsidian) this.completed = true;
      this.airborne = false;
      this.spinning=this.rollFlight=false;
    }
    for (const pickup of this.pickups) {
      if (!this.owned.has(pickup.kind) && Math.hypot(p.x-pickup.x,p.y-pickup.y)<.9)
        this.owned.add(pickup.kind);
    }
    this.inWater=this.cave.isWaterAt(p.x,p.y-bodyOffset);
    this.slideSpeed=sliding && this.grounded && !this.inWater && v.x*velocity.x>0 ? v.x : 0;
    const headUnderwater=this.cave.isWaterAt(p.x,p.y+headOffset);
    this.oxygen=headUnderwater ? Math.max(0,this.oxygen-STEP) : Math.min(OXYGEN_SECONDS,this.oxygen+STEP*5);
    const foot={x:p.x,y:p.y-this.footOffset};
    const lavaDepth=lavaDepthAt(this.cave.lava,this.cave.solid,WIDTH,HEIGHT,time,foot);
    if (lavaDepth!==null) {
      this.dropCarriedCrate();
      const burnY=foot.y+STAND_HALF_HEIGHT;
      this.stopPlayer();
      this.player.setTranslation({x:p.x,y:burnY},false);
      this.player.setEnabled(false);
      this.lavaSinkFloor=burnY-Math.max(0,lavaDepth-.02);
      this.lavaBurnTicks=LAVA_BURN_TICKS;
    } else if (p.y < -2 || this.oxygen<=0) {
      this.respawn(this.oxygen<=0 ? 'oxygen' : 'hazard');
    }
  }

  dispose() { this.crates.dispose();this.physics.free(); }
}
