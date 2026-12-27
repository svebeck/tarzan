import RAPIER from '@dimforge/rapier2d-compat';
import type { PatrolMonster } from './patrol-monster.ts';

type Point=RAPIER.Vector;
type Weapon='pistol'|'grenade';
type Projectile={kind:Weapon;position:Point;velocity:Point;age:number;landed:boolean};
const FIXED=RAPIER.QueryFilterFlags.ONLY_FIXED;
const GRAVITY=22, FLIGHT=1.04;
export const BLAST_RADIUS=2.35;
export const CAPTAIN_SIZE=2;
export const PISTOL_HEIGHT=1.41,PISTOL_REACH=2;
const THROW_HEIGHT=2.65;
export const macawPerch=(boss:PatrolMonster)=>({x:boss.x-boss.facing*.94,y:boss.y+2.24});
const LIFT=.68,SWOOP=.78,RETURN=1.05;
type Flight={returnFrom?:Point;from:Point;target:Point;position:Point;age:number;facing:number;spent:boolean};
export const FUSE=FLIGHT+.68;
const windup={pistol:.68,grenade:.64};

const expeditionWindup={pistol:1.15,grenade:1.25};

export class CaptainArsenal {
  expedition=false;
  private readonly spore:boolean;
  private doubleThrow=false;
  constructor(spore=false){this.spore=spore;}
  private get warning(){return this.expedition ? expeditionWindup : windup;}
  private readonly pellet=new RAPIER.Ball(.075);
  private readonly bomb=new RAPIER.Ball(.22);
  private readonly blast=new RAPIER.Ball(BLAST_RADIUS);
  private readonly beak=new RAPIER.Ball(.19);
  private rest=0;
  get resting(){return this.rest>0 && !this.aiming && !this.shot && (!this.flight || this.flight.age>=LIFT+SWOOP);}
  private birdCooldown=0;
  flight:Flight|null=null;
  diving=false;
  private hooks=0;
  private sinceHook=0;
  parry=false;
  // Snag a predictable volley. The captain cannot catch a line while
  // aiming or recovering from a sabre cut.
  catchHook() {
    this.sinceHook=1.15;
    if(++this.hooks<4 || this.aiming)return false;
    this.hooks=0;
    this.parry=true;
    return true;
  }
  private next:Weapon='pistol';
  private callOnShot=false;
  private cooldown=.4;
  private target=0;
  action:Weapon|null=null;
  elapsed=0;
  shot:Projectile|null=null;
  fired:Point|null=null;
  impact:Point|null=null;
  explosion:Point|null=null;
  get aiming() {return this.action!==null;}
  get callingBird() {return !!this.flight && this.flight.age<LIFT;}
  get holdingGround() {
    return this.rest>0 || this.aiming || (!!this.flight && this.flight.age<LIFT+SWOOP) ||
      (this.expedition ? !!this.shot : this.shot?.kind==='grenade');
  }
  get progress() {return this.action ? this.elapsed/this.warning[this.action] : 0;}

  clear() {
    this.action=this.shot=this.fired=this.impact=this.explosion=null;
    this.doubleThrow=false;
    this.rest=0;this.flight=null;this.diving=false;this.birdCooldown=0;
    this.callOnShot=false;
    this.parry=false;this.hooks=this.sinceHook=0;
    this.elapsed=0;this.next='pistol';this.cooldown=.4;
  }

  interrupt() {
    if(!this.action)return;
    this.action=null;
    this.cooldown=.6;
  }

  private launch(boss:PatrolMonster,kind:Weapon) {
    const gun=kind==='pistol';
    const position={x:boss.x+boss.facing*(gun?PISTOL_REACH:.9),y:boss.y+(gun?PISTOL_HEIGHT:THROW_HEIGHT)};
    // Lock the landing point at windup so the player can run clear.
    const velocity=gun ? {x:boss.facing*21,y:0} :
      {x:(this.target-position.x)/FLIGHT,y:GRAVITY*FLIGHT/2-(THROW_HEIGHT-this.bomb.radius)/FLIGHT};
    this.shot={kind,position,velocity,age:0,landed:false};
    this.fired={...position};
    this.next=gun?'grenade':'pistol';
    this.cooldown=gun?1.52:2.28;
  }

  private advance(world:RAPIER.World,p:Point,shape:RAPIER.Shape,dt:number) {
    const shot=this.shot!;
    const {position,velocity,kind}=shot;
    const gun=kind==='pistol';
    shot.age+=dt;
    if(!shot.landed) {
      if(!gun) velocity.y-=GRAVITY*dt;
      const wall=world.castShape(position,0,velocity,gun?this.pellet:this.bomb,0,dt,true,FIXED);
      const hit=gun && this.pellet.castShape(position,0,velocity,shape,p,0,{x:0,y:0},0,wall?.time_of_impact ?? dt,true);
      const travel=hit ? hit.time_of_impact : wall?.time_of_impact ?? dt;
      position.x+=velocity.x*travel;
      position.y+=velocity.y*travel;
      if(gun && (hit || wall || shot.age>1.1)) {
        this.shot=null;
        if(hit || wall)this.impact=position;
        if(hit)return {cause:kind,away:Math.sign(velocity.x)};
      } else if(!gun && wall) {
        shot.landed=true;
        velocity.x=velocity.y=0;
      }
    }
    if(!gun && shot.age>=FUSE) {
      this.shot=null;
      this.explosion=position;
      if(!this.blast.intersectsShape(position,0,shape,p,0))return;
      const dx=p.x-position.x,dy=p.y-position.y;
      if(!world.castRay(new RAPIER.Ray(position,{x:dx,y:dy}),1,true,FIXED))
        return {cause:kind,away:Math.sign(dx)||1};
    }
  }

  // Commit to the target on takeoff,
  // then track the moving shoulder only on the harmless flight back.
  private fly(world:RAPIER.World,boss:PatrolMonster,p:Point,shape:RAPIER.Shape,dt:number) {
    this.diving=false;
    this.birdCooldown=Math.max(0,this.birdCooldown-dt);
    const cut=(boss.sabre?.move==='stab' || boss.attackPhase===2) && (boss.attackTime??0)>boss.rules.windup &&
      (boss.attackTime??0)<boss.rules.windup+.12;
    // A dive belongs to the attack, never to a block during recovery.
    const cover=this.callOnShot && this.shot?.kind==='pistol';
    if((!this.expedition || boss.bossPhase===2) && !this.flight && !this.birdCooldown && (this.explosion || cut || cover) &&
       Math.abs(p.x-boss.x)<17 && p.y>boss.y-.1) {
      const from=macawPerch(boss);
      this.flight={from,position:{...from},target:{x:p.x,y:boss.y+1.52},
        age:0,facing:Math.sign(p.x-from.x)||boss.facing,spent:false};
      this.birdCooldown=5;
      this.cooldown=Math.max(this.cooldown,LIFT+SWOOP);
    }
    const f=this.flight;
    if(!f)return;
    const {from,target,position}=f,dir=Math.sign(target.x-from.x)||boss.facing;
    f.age+=dt;
    const apex=from.y+2.55;
    const start=from.x+dir,finish=target.x+dir*1.55;
    if(f.age<LIFT) {
      const u=f.age/LIFT;
      position.x=from.x+dir*u;
      position.y=from.y+(apex-from.y)*u*(2-u);
    } else if(f.age<LIFT+SWOOP) {
      this.diving=f.age-dt<LIFT;
      const u=(f.age-LIFT)/SWOOP;
      const x=start+(finish-start)*u,y=target.y+(apex-target.y)*Math.max(0,1-u*1.45)**2;
      const v={x:x-position.x,y:y-position.y};
      const wall=world.castShape(position,0,v,this.beak,0,1,true,FIXED);
      const hit=!f.spent && this.beak.castShape(position,0,v,shape,p,0,{x:0,y:0},0,wall?.time_of_impact??1,true);
      if(wall) {
        f.age=LIFT+SWOOP;
      } else {
        position.x=x;position.y=y;
      }
      if(hit) {
        f.spent=true;
        return {cause:'parrot' as const,away:dir};
      }
    } else {
      const home=macawPerch(boss),u=Math.min(1,(f.age-LIFT-SWOOP)/RETURN);
      const back=f.returnFrom??={...position};
      f.facing=Math.sign(home.x-back.x)||boss.facing;
      position.x=back.x+(home.x-back.x)*u;
      position.y=back.y+(home.y-back.y)*u+Math.sin(Math.PI*u)*2.65;
      if(u>=1)this.flight=null;
    }
  }

  step(world:RAPIER.World,boss:PatrolMonster,p:Point,shape:RAPIER.Shape,dt:number) {
    this.parry=false;
    if((this.sinceHook-=dt)<=0)this.hooks=0;
    this.fired=this.impact=this.explosion=null;
    const wasAttacking=!!this.shot || !!this.flight && this.flight.age<LIFT+SWOOP;
    const wasResting=this.rest>0;
    this.rest=Math.max(0,this.rest-dt);
    // Give the Dreamer a tick to leave its perch before acquiring another target.
    if(this.spore && boss.travel && wasResting && !this.rest)return;
    const hit=this.shot ? this.advance(world,p,shape,dt) : undefined;
    const peck=this.spore ? undefined : this.fly(world,boss,p,shape,dt);
    // Start the whole opening after the last threat has passed, including
    // a phase-two parrot that follows the grenade or sabre.
    if(this.expedition && wasAttacking && !this.shot && (!this.flight || this.flight.age>=LIFT+SWOOP)){
      // The spore caster telegraphs each landing with a full throwing pose. At half
      // health he follows the first blast with one more, then rests.
      if(this.spore){
        this.doubleThrow=boss.bossPhase===2 && !this.doubleThrow;
        this.cooldown=this.doubleThrow ? .18 : 0;
        this.rest=this.doubleThrow ? 0 : boss.bossPhase===2 ? 1.95 : 2.3;
      }else this.rest=boss.bossPhase===2 ? 1.85 : 2.35;
    }
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(this.action) {
      const before=this.elapsed;
      this.elapsed+=dt;
      const release=this.warning[this.action];
      if(before<release && this.elapsed>=release)this.launch(boss,this.action);
      if(this.elapsed>=release+.32)this.action=null;
    } else if(!this.shot && !this.cooldown && boss.canAttack) {
      const dx=p.x-boss.x,distance=Math.abs(dx);
      if(distance>boss.rules.trigger && distance<=(this.spore ? 21 : 16) && p.y>=boss.y-(this.spore ? 1.15 : .1) &&
         (p.x>=boss.arenaLeft-3 || boss.hearts<boss.rules.hearts)) {
        boss.facing=Math.sign(dx);
        this.target=p.x;
        this.action=this.spore ? 'grenade' : this.next;
        this.callOnShot=boss.bossPhase===2;
        this.elapsed=0;
      }
    }
    return hit ?? peck;
  }
}
