import RAPIER from '@dimforge/rapier2d-compat';
import type { PatrolMonster } from './patrol-monster.ts';
import type { Cave } from './cave.ts';

type Point=RAPIER.Vector;
type Coconut=Point & {vx:number;vy:number;age:number};
const arrowHeight=1.28;
const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED;
const GRAVITY=19;

// Shots can outlive their attacker. Keep them on the encounter rather
// than on scenery such as castle traps or jungle vines.
export class EnemyProjectiles {
  readonly arrows:(Point & {vx:number})[]=[];
  readonly shots:Point[]=[];
  readonly coconuts:Coconut[]=[];
  readonly impacts:Point[]=[];
  private readonly targets=new Map<PatrolMonster,Point>();

  reset(){
    this.targets.clear();
    this.arrows.length=this.shots.length=this.coconuts.length=this.impacts.length=0;
  }

  updateArcher(world:RAPIER.World,guard:PatrolMonster,p:Point){
    const dx=p.x-guard.x,y=guard.y+arrowHeight;
    if(guard.canAttack && Math.abs(dx)<guard.rules.trigger && Math.abs(p.y-y)<3.5 &&
      !world.castRay(new RAPIER.Ray({x:guard.x,y},{x:Math.sign(dx)||1,y:0}),Math.abs(dx),true,fixed))
      guard.beginAttack(Math.sign(dx)||guard.facing);
    if(guard.strike()) {
      this.arrows.push({x:guard.x,y,vx:guard.facing*13});
      this.shots.push({x:guard.x,y});
    }
  }

  updateMonkey(monkey:PatrolMonster,player:Point) {
    if(!monkey.ready) return;
    if(monkey.canAttack && monkey.attackFromX!==undefined && player.x<monkey.attackFromX)return;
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

  step(world:RAPIER.World,cave:Cave,p:Point,halfHeight:number,shape:RAPIER.Shape,dt:number){
    let impact:{cause:'arrow'|'coconut';away:number}|undefined;
    for(let i=this.arrows.length-1;i>=0;i--) {
      const arrow=this.arrows[i],ray=new RAPIER.Ray(arrow,{x:Math.sign(arrow.vx),y:0});
      const length=Math.abs(arrow.vx)*dt;
      const wall=world.castRay(ray,length,true,fixed);
      const contact=shape.castRay(ray,p,0,wall?.timeOfImpact ?? length,true)>=0;
      if(contact) impact={cause:'arrow',away:Math.sign(arrow.vx)};
      arrow.x+=arrow.vx*dt;
      if(contact || wall || arrow.x<0 || arrow.x>cave.width || cave.streamed && Math.abs(arrow.x-p.x)>26) this.arrows.splice(i,1);
    }
    for(let i=this.coconuts.length-1;i>=0;i--) {
      const nut=this.coconuts[i];
      nut.age+=dt;
      nut.vy-=GRAVITY*dt;
      const wall=world.castRay(new RAPIER.Ray(nut,{x:nut.vx,y:nut.vy}),dt,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
      nut.x+=nut.vx*dt;nut.y+=nut.vy*dt;
      const contact=!wall && Math.abs(p.x-nut.x)<.49 && Math.abs(p.y-nut.y)<halfHeight+.14;
      if(contact) impact??={cause:'coconut',away:Math.sign(nut.vx) || 1};
      if(contact || wall || nut.age>3 || cave.isWaterAt(nut.x,nut.y)) {
        this.impacts.push(nut);
        this.coconuts.splice(i,1);
      }
    }
    return impact;
  }
}
