import RAPIER from '@dimforge/rapier2d-compat';
import { WIDTH, type Cave } from './cave.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import type { JunglePlan } from './jungle-levels.ts';

export type JungleFeatures=Pick<JunglePlan,'id'|'slug'|'vines'|'walls'|'thorns'|'patrols'|'hints'|'afterKey'>;
type Point=RAPIER.Vector;
type Vine=Point & {length:number};
type Coconut=Point & {vx:number;vy:number;age:number};

export const CROC_BACK=.72;
export const CROC_WIDTH=.82;
const GRAVITY=19;

export class Jungle {
  readonly plan:JungleFeatures;
  // Like dug terrain, cut bushes stay gone through a respawn. A new level
  // gets a fresh set without modifying the shared map definition.
  readonly thorns:Set<Point>;
  readonly coconuts:Coconut[]=[];
  readonly impacts:Point[]=[];
  private readonly targets=new Map<PatrolMonster,Point>();
  growth=1;
  held?:Vine;
  private radius=0;
  private slack=0;
  private recoil=0;
  get stretch() {return this.held ? this.slack : 0;}
  private released?:Vine;
  private cooldown=0;

  constructor(plan:JungleFeatures) {
    this.plan=plan;
    if(plan.id===146)this.growth=0;
    this.thorns=new Set(plan.thorns);
  }

  hasThorn(plant:Point,solid:Uint8Array) {
    return this.thorns.has(plant) && !!solid[plant.x+(plant.y-1)*WIDTH];
  }

  release() {
    if(!this.held) return;
    this.released=this.held;
    this.cooldown=.38;
    this.held=undefined;
  }

  reset() {
    this.held=this.released=undefined;
    this.targets.clear();
    this.coconuts.length=this.impacts.length=0;
  }

  // The grip can catch anywhere along the hanging vine. Keep the tangential
  // component of the jump and let Rapier resolve the motion against terrain.
  swing(p:Point,v:Point,axis:number,vertical:number,free:boolean,dt:number,wind=0) {
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!free || vertical<0) { this.release();return; }
    if(!this.held && vertical>0) {
      this.held=this.plan.vines.find(vine=>!(this.cooldown && vine===this.released) &&
        Math.abs(p.x-vine.x)<.69 && p.y<vine.y-1.6 && p.y+.65>=vine.y-vine.length*this.growth);
      if(this.held) {
        this.radius=Math.hypot(p.x-this.held.x,p.y-this.held.y);
        this.slack=0;this.recoil=Math.min(3,Math.max(0,-v.y*.3));
      }
    }
    const vine=this.held;
    if(!vine) return;
    const angle=Math.atan2(p.x-vine.x,vine.y-p.y);
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const speed=(v.x*cos+v.y*sin+((axis*18+wind*.32)*cos-25*sin)*dt)*Math.exp(-.32*dt);
    const load=Math.min(.38,speed*speed*.0028);
    this.recoil+=((load-this.slack)*115-this.recoil*14)*dt;
    this.slack+=this.recoil*dt;
    const length=this.radius+this.slack;
    const next=Math.max(-1.22,Math.min(1.22,angle+Math.max(-11,Math.min(11,speed))*dt/length));
    return {x:(vine.x+length*Math.sin(next)-p.x)/dt,y:(vine.y-length*Math.cos(next)-p.y)/dt};
  }

  updateMonkey(monkey:PatrolMonster,player:Point) {
    if(!monkey.ready) return;
    // Leave the tutorial grip and the court's recovery ladder safe until
    // the player has actually reached the monkey's bank.
    if(monkey.canAttack && ((this.plan.id===25 && player.x<32) ||
        (this.plan.id===147 && player.x<25.5)))return;
    // Commit to the target when the monkey raises its arm, so a player
    // who sees the windup can dodge the throw even in mid-swing.
    if(monkey.canAttack && Math.abs(player.x-monkey.x)<=monkey.rules.trigger && Math.abs(player.y-monkey.y)<8) {
      monkey.beginAttack(Math.sign(player.x-monkey.x) || monkey.facing);
      this.targets.set(monkey,{x:player.x,y:player.y});
    }
    if(!monkey.strike()) return;
    const p=this.targets.get(monkey);
    this.targets.delete(monkey);
    if(!p) return;
    const x=monkey.x+.58*monkey.facing,y=monkey.y+1.15;
    const flight=.78+Math.abs(p.x-x)*.022;
    this.coconuts.push({x,y,vx:(p.x-x)/flight,vy:(p.y-y)/flight+GRAVITY*flight/2,age:0});
  }

  step(world:RAPIER.World,cave:Cave,p:Point,halfHeight:number,dt:number) {
    this.impacts.length=0;
    let hit:{cause:'coconut'|'thorns';away:number}|undefined;
    for(let i=this.coconuts.length-1;i>=0;i--) {
      const nut=this.coconuts[i];
      nut.age+=dt;
      nut.vy-=GRAVITY*dt;
      const wall=world.castRay(new RAPIER.Ray(nut,{x:nut.vx,y:nut.vy}),dt,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
      nut.x+=nut.vx*dt;nut.y+=nut.vy*dt;
      const contact=!wall && Math.abs(p.x-nut.x)<.49 && Math.abs(p.y-nut.y)<halfHeight+.14;
      if(contact) hit={cause:'coconut',away:Math.sign(nut.vx) || 1};
      if(contact || wall || nut.age>3 || cave.isWaterAt(nut.x,nut.y)) {
        this.impacts.push(nut);
        this.coconuts.splice(i,1);
      }
    }
    for(const plant of this.thorns) {
      const {x,y}=plant;
      if(this.hasThorn(plant,cave.solid) && Math.abs(p.x-x-.5)<.63 && p.y-halfHeight<y+.5 && p.y+halfHeight>y+.05)
        return {cause:'thorns' as const,away:Math.sign(p.x-x-.5) || -1};
    }
    return hit;
  }
}
