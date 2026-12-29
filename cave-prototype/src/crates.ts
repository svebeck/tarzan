import RAPIER from '@dimforge/rapier2d-compat';
import { Material, PICKAXE_REACH, SHELF, WIDTH, type Cave } from './cave.ts';
import { touchesLava } from './fluid-surface.ts';
import type { Pickup } from './upgrades.ts';

export const CRATE_HALF = .36;
export const CRATE_LAVA_BURN_SECONDS = .9;
const GRAB_REACH = 1.75;
const BREAK_SPEED = 8;
const MOMENTUM_BOOST = 1.35;
const AIM_BELOW_CENTER = .14;
const AIM_RADIUS = .17;
const STILL = {x:0,y:0};

export type Crate = {body:RAPIER.RigidBody;collider:RAPIER.Collider;burnRemaining:number};

export class Crates {
  readonly active = new Map<number,Crate>();
  readonly broken:RAPIER.Vector[] = [];
  carried:Crate|null = null;
  get hasBurningCrate() {
    for(const crate of this.active.values()) if(crate.burnRemaining>0) return true;
    return false;
  }
  private readonly events = new RAPIER.EventQueue(true);
  private readonly shape = new RAPIER.Cuboid(CRATE_HALF,CRATE_HALF);
  private readonly aimShape = new RAPIER.Ball(AIM_RADIUS);
  private readonly world:RAPIER.World;
  private readonly cave:Cave;

  constructor(world:RAPIER.World,cave:Cave,pickups:readonly Pickup[],authoredSpots?:readonly RAPIER.Vector[]) {
    this.world=world;
    this.cave=cave;
    if(authoredSpots) {
      for(const spot of authoredSpots) this.spawn(spot);
      return;
    }
    // One crate on the authored starting ledge and up to two on dry shelves.
    const spots=[{x:31.5,y:SHELF+1.4}];
    for(const goal of [43.5,55.5]){
      let closest=Infinity, spot:RAPIER.Vector|undefined;
      for(let y=SHELF-12;y<SHELF+11;y++) for(let x=38;x<65;x++){
        const i=x+y*WIDTH;
        if(cave.solid[i] || cave.solid[i+WIDTH] || cave.water[i] || cave.lava[i] || !cave.solid[i-WIDTH]) continue;
        if(cave.solid[i-1] || cave.solid[i+1] || !cave.solid[i-WIDTH-1] || !cave.solid[i-WIDTH+1]) continue;
        const p={x:x+.5,y:y+.4};
        if([...spots,...pickups].some(o=>Math.hypot(p.x-o.x,p.y-o.y)<2)) continue;
        const score=(p.x-goal)**2+(p.y-SHELF-2)**2;
        if(score<closest){closest=score;spot=p;}
      }
      if(spot) spots.push(spot);
    }
    for(const spot of spots) this.spawn(spot);
  }

  spawn(p:RAPIER.Vector) {
    const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(p.x,p.y).setCcdEnabled(true).setAngularDamping(.55));
    const collider=this.world.createCollider(RAPIER.ColliderDesc.cuboid(CRATE_HALF,CRATE_HALF)
      .setFriction(.65).setRestitution(.12)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
      .setContactForceEventThreshold(65),body);
    this.active.set(collider.handle,{body,collider,burnRemaining:0});
  }

  target(player:RAPIER.RigidBody, direction:RAPIER.Vector, tool:'hands'|'pickaxe') {
    const p=player.translation();
    const reach=tool==='hands' ? GRAB_REACH : PICKAXE_REACH-AIM_RADIUS;
    // Give the reach a little width so a level aim can catch a crate on the
    // floor. Terrain participates in the same cast and blocks the reach.
    const hit=this.world.castShape({x:p.x,y:p.y-AIM_BELOW_CENTER},0,direction,this.aimShape,0,reach,true,
      undefined,undefined,undefined,player);
    return hit ? this.active.get(hit.collider.handle) ?? null : null;
  }

  grab(crate:Crate) {
    if(this.carried || !crate.body.isDynamic() || crate.burnRemaining>0 || !this.active.has(crate.collider.handle)) return false;
    this.carried=crate;
    crate.collider.setEnabled(false);
    crate.body.setEnabled(false);
    return true;
  }

  strike(crate:Crate,player:RAPIER.RigidBody) {
    if(!crate.body.isDynamic() || crate.burnRemaining>0 || !this.active.has(crate.collider.handle)) return false;
    const p=player.translation(),box=crate.body.translation();
    const dx=box.x-p.x,dy=box.y-p.y+AIM_BELOW_CENTER,distance=Math.hypot(dx,dy);
    if(distance<=.001 || this.target(player,{x:dx/distance,y:dy/distance},'pickaxe')!==crate)
      return false;
    this.smash(crate);
    return true;
  }

  carryPosition(player:RAPIER.RigidBody,facing:number) {
    const p=player.translation();
    const held={x:p.x+facing*.78,y:p.y+.07};
    const terrainAt=(at:RAPIER.Vector)=>this.world.intersectionWithShape(at,0,this.shape,RAPIER.QueryFilterFlags.ONLY_FIXED);
    if(!terrainAt(held)) return held;
    const tucked={x:p.x+facing*.49,y:p.y+.28};
    if(!terrainAt(tucked)) return tucked;
    return {x:p.x,y:p.y+.16};
  }

  drop(player:RAPIER.RigidBody,facing:number) {
    const crate=this.carried;
    if(!crate) return false;
    const p=player.translation();
    const positions=[
      {x:p.x+facing*.84,y:p.y+.07},
      {x:p.x+facing*.84,y:p.y+.46},
      {x:p.x,y:p.y+1.20},
      {x:p.x-facing*.84,y:p.y+.07}
    ];
    const open=positions.find(at=>{
      const x=Math.floor(at.x),y=Math.floor(at.y);
      return this.cave.inside(x,y) && this.cave.solid[x+y*this.cave.width]===Material.Air
        && !this.world.intersectionWithShape(at,0,this.shape,undefined,undefined,crate.collider);
    });
    if(!open) return false;
    const momentum=player.linvel();
    crate.body.setTranslation(open,true);
    crate.body.setRotation(0,true);
    crate.body.setAngvel(0,true);
    crate.collider.setEnabled(true);
    crate.body.setEnabled(true);
    crate.body.setLinvel({x:momentum.x*MOMENTUM_BOOST,y:momentum.y*MOMENTUM_BOOST},true);
    this.carried=null;
    return true;
  }

  smash(crate:Crate, at=crate.body.translation()) {
    if(!this.remove(crate)) return;
    this.broken.push(at);
  }

  private remove(crate:Crate) {
    if(!this.active.delete(crate.collider.handle)) return false;
    if(this.carried===crate) this.carried=null;
    this.world.removeRigidBody(crate.body);
    return true;
  }

  private inLava(crate:Crate,time:number) {
    const p=crate.body.translation();
    const angle=crate.body.rotation(),sin=Math.sin(angle),cos=Math.cos(angle);
    for(const u of [-CRATE_HALF,0,CRATE_HALF]) for(const v of [-CRATE_HALF,0,CRATE_HALF]) {
      const point={x:p.x+u*cos-v*sin,y:p.y+u*sin+v*cos};
      if(touchesLava(this.cave.lava,this.cave.solid,this.cave.width,this.cave.height,time,point)) return true;
    }
    return false;
  }

  step(player:RAPIER.RigidBody,time=0) {
    // Use the pre-impact velocity along the contact normal. A fast slide
    // along a wall, a gentle landing and resting weight do not shatter crates.
    const speeds=new Map<number,RAPIER.Vector>([[player.collider(0).handle,player.linvel()]]);
    for(const [handle,crate] of this.active) if(crate!==this.carried)
      speeds.set(handle,crate.body.linvel());
    this.world.step(this.events);
    for(const crate of this.active.values()) {
      if(crate.burnRemaining>0) {
        crate.burnRemaining-=this.world.timestep;
        if(crate.burnRemaining<=0) this.remove(crate);
      } else if(crate!==this.carried && this.inLava(crate,time)) {
        crate.burnRemaining=CRATE_LAVA_BURN_SECONDS;
        crate.collider.setEnabled(false);
        crate.body.setEnabled(false);
      }
    }
    const smashed=new Set<Crate>();
    this.events.drainContactForceEvents(event=>{
      const a=event.collider1(), b=event.collider2();
      const first=this.active.get(a), second=this.active.get(b);
      if(!first && !second) return;
      const va=speeds.get(a)??STILL, vb=speeds.get(b)??STILL;
      const normal=event.maxForceDirection();
      if(Math.abs((va.x-vb.x)*normal.x+(va.y-vb.y)*normal.y)<BREAK_SPEED) return;
      if(first && !first.burnRemaining) smashed.add(first);
      if(second && !second.burnRemaining) smashed.add(second);
    });
    for(const crate of smashed) this.smash(crate);
  }

  dispose() { this.events.free(); }
}
