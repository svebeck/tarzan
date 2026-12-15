import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, SPAWN, Material, VISIBLE_FLUID } from './cave.ts';
import { FUEL_SECONDS, placePickups, type AbilityInput, type Pickup, type Upgrade } from './upgrades.ts';

export const STEP = 1 / 60;
export const OXYGEN_SECONDS = 12;

export class Game {
  cave: Cave;
  physics = new RAPIER.World({ x: 0, y: -25 });
  player: RAPIER.RigidBody;
  readonly pickups: Pickup[];
  readonly owned = new Set<Upgrade>();
  private readonly capsule = new RAPIER.Capsule(.48,.32);
  private readonly ball = new RAPIER.Ball(.43);
  rolling = false;
  spinning = false;
  jetting = false;
  fuel = FUEL_SECONDS;
  oxygen = OXYGEN_SECONDS;
  inWater = false;
  drillDirection: {x:number;y:number} | null = null;
  drilling = false;
  private drillCoast = 0;
  private rollFlight = false;
  private terrain = new Map<number,{version:number; collider?:RAPIER.Collider}>();
  private normal={x:0,y:1};
  private revision = -1;
  private frame = 0;
  private grace = 0;
  private jumpBuffer = 0;
  private airborne = false;
  grounded = false;
  completed = false;
  facing = -1;
  respawns = 0;
  respawnReason: 'oxygen' | 'hazard' = 'hazard';
  digCooldown = 0;

  constructor(seed?:number) {
    this.cave=new Cave(seed);
    this.pickups=placePickups(this.cave);
    this.physics.timestep = STEP;
    this.rebuild();
    this.player = this.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(SPAWN.x, SPAWN.y).lockRotations().setCcdEnabled(true));
    this.physics.createCollider(RAPIER.ColliderDesc.capsule(0.48, 0.32)
      .setFriction(0).setRestitution(0), this.player);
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

  keyboardTarget(dx: number, dy: number) {
    const p = this.player.translation();
    for (let d = 0.6; d <= 3.3; d += 0.2) {
      const x = Math.floor(p.x + dx * d), y = Math.floor(p.y + dy * d);
      if (this.cave.inside(x, y) && this.cave.solid[x + y * WIDTH]) return { x, y };
      if (!dy && this.cave.inside(x,y+1) && this.cave.solid[x+(y+1)*WIDTH]) return {x,y:y+1};
    }
    return { x: Math.floor(p.x + dx), y: Math.floor(p.y + dy) };
  }

  dig(x: number, y: number) {
    const p = this.player.translation();
    if (this.digCooldown > 0 || !this.cave.dig(x, y, p.x, p.y)) return false;
    this.digCooldown = 0.16;
    return true;
  }

  jump() { this.jumpBuffer = 0.12; }

  private updateRoll(wanted: boolean) {
    if (wanted===this.rolling || (wanted && !this.grounded)) return;
    const p=this.player.translation();
    const center={x:p.x,y:p.y+(wanted ? -.37 : .38)};
    if (!wanted && this.physics.intersectionWithShape(center,0,this.capsule,
        undefined,undefined,undefined,this.player)) return;
    this.player.collider(0).setShape(wanted ? this.ball : this.capsule);
    this.player.setTranslation(center,true);
    this.rolling=wanted;
  }

  private updateDrill(held:boolean, axis:number, vertical:number, aim?:AbilityInput['drillAim']) {
    this.drilling=false;
    if (!held || !this.owned.has('drill')) {
      this.drillDirection=null;
      this.drillCoast=0;
      return;
    }
    if (!this.drillDirection) {
      const velocity=this.player.linvel();
      const useVelocity=!axis && !vertical && Math.hypot(velocity.x,velocity.y)>1;
      const aimed=aim && Math.hypot(aim.x,aim.y)>.001;
      const dx=aimed ? aim.x : useVelocity ? velocity.x : axis || (vertical ? 0 : this.facing);
      const dy=aimed ? aim.y : useVelocity ? velocity.y : vertical;
      const length=Math.hypot(dx,dy);
      this.drillDirection={x:dx/length,y:dy/length};
    }
    const p=this.player.translation(), dir=this.drillDirection;
    const removed=this.cave.drillAhead(p.x,p.y,dir.x,dir.y);
    // Bridge the small spaces between terrain samples, then release the
    // thrust at a cavern opening so the cut ends cleanly.
    this.drillCoast=removed ? .17 : Math.max(0,this.drillCoast-STEP);
    this.drilling=this.drillCoast>0;
  }

  step(axis: number, input: AbilityInput = {}) {
    this.frame++;
    this.digCooldown = Math.max(0, this.digCooldown - STEP);
    if (axis) this.facing = Math.sign(axis);
    if (this.frame % 2 === 0) this.cave.flow();
    this.updateDrill(!!input.drill,axis,input.vertical ?? 0,input.drillAim);
    if (this.revision !== this.cave.revision) this.rebuild();
    this.jetting=!!input.jet && this.owned.has('jet') && this.fuel>0 && !this.drilling;
    this.updateRoll(!!input.roll && this.owned.has('roll') && !this.jetting && !this.drilling);
    const start=this.player.translation();
    const bodyOffset=this.rolling ? .25 : .35;
    const inWater=this.cave.isWaterAt(start.x,start.y-bodyOffset);
    const headOffset=this.rolling ? .31 : .58;
    const velocity = this.player.linvel();
    const fast=this.rolling || this.rollFlight;
    const target = axis * (fast ? 17 : 6.2);
    const acceleration = fast ? (axis ? (this.grounded ? 29 : 9) : 1.8) : (this.grounded ? 65 : 36);
    const change=acceleration*STEP;
    let vx=velocity.x + Math.max(-change,Math.min(change,target-velocity.x));
    // Follow the ground tangent. Cancel gravity along a resting incline so the
    // miner can stop to aim without sliding down the slope between strokes.
    let vy=this.grounded ? -vx*this.normal.x/this.normal.y : velocity.y;
    if(this.grounded && Math.abs(this.normal.x)>.01 && !axis) vy+=25*STEP;
    const jumping=this.grace>0 && this.jumpBuffer>0 && !this.drilling && !this.jetting
      && (!inWater || !this.cave.isWaterAt(start.x,start.y+headOffset));
    const swimming=inWater && !jumping;
    if (jumping) {
      this.rollFlight=this.rolling && Math.abs(vx)>9;
      this.spinning=!!axis && this.owned.has('spin');
      vy = this.rollFlight ? Math.max(9.2,Math.abs(vx)*.72) : 9.2;
      this.jumpBuffer = this.grace = 0;
      this.airborne = true;
    }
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
      vy=rising ? Math.min(5.2,Math.max(-2.8,velocity.y)+26*STEP) : Math.max(-2.8,velocity.y*Math.exp(-STEP*4));
      if(rising) this.spinning=this.rollFlight=false;
    }
    if (!this.jetting && !this.drilling && this.grounded && !input.jet && this.owned.has('jet')) {
      this.fuel=Math.min(FUEL_SECONDS,this.fuel+STEP*1.5);
    }
    const gravity=this.drilling ? 0 : this.jetting ? .35 : swimming ? .24 : this.spinning ? .52 : this.rollFlight ? .66 : 1;
    this.player.setGravityScale(gravity,true);
    const climb=this.grounded ? -vx*this.normal.x/this.normal.y : 0;
    this.player.setLinvel({ x:vx, y:vy }, true);
    this.physics.step();
    const p = this.player.translation();
    const ray = new RAPIER.Ray(p, { x: 0, y: -1 });
    const hit = this.physics.castRayAndGetNormal(ray, this.rolling ? .67 : .99, true, undefined, undefined, undefined, this.player);
    const v=this.player.linvel();
    this.grounded=!!hit && hit.normal.y>.65 && v.x*hit.normal.x+v.y*hit.normal.y<.6 &&
      !(this.jetting && v.y>0);
    if(this.rolling && !this.jetting && !this.drilling && Math.abs(vx)>9 && climb>4 &&
        (!this.grounded || (hit && -vx*hit.normal.x/hit.normal.y < climb*.55))) {
      this.player.setLinvel({x:vx,y:Math.max(v.y, Math.min(14,climb*.9))},true);
      this.rollFlight=this.airborne=true;
      this.grounded=false;
    }
    if(this.grounded && hit) this.normal=hit.normal;
    this.grace = this.grounded ? 0.09 : Math.max(0, this.grace - STEP);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - STEP);
    const below = Math.floor(p.x) + Math.floor(p.y - (hit?.timeOfImpact ?? .86) - .08) * WIDTH;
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
    const headUnderwater=this.cave.isWaterAt(p.x,p.y+headOffset);
    this.oxygen=headUnderwater ? Math.max(0,this.oxygen-STEP) : Math.min(OXYGEN_SECONDS,this.oxygen+STEP*5);
    const foot = Math.floor(p.x) + Math.floor(p.y - (this.rolling ? .33 : .65)) * WIDTH;
    if (this.cave.lava[foot]>=VISIBLE_FLUID || p.y < -2 || this.oxygen<=0) {
      this.respawnReason=this.oxygen<=0 ? 'oxygen' : 'hazard';
      this.player.setTranslation(SPAWN, true);
      this.player.setLinvel({ x: 0, y: 0 }, true);
      this.airborne = this.grounded = false;
      this.player.collider(0).setShape(this.capsule);
      this.player.setGravityScale(1,true);
      this.rolling=this.spinning=this.jetting=this.drilling=this.rollFlight=false;
      this.drillDirection=null; this.drillCoast=0; this.fuel=FUEL_SECONDS;
      this.oxygen=OXYGEN_SECONDS;this.inWater=false;
      this.grace = this.jumpBuffer = 0;
      this.respawns++;
    }
  }

  dispose() { this.physics.free(); }
}
