import RAPIER from '@dimforge/rapier2d-compat';
import type { PatrolMonster } from './patrol-monster.ts';
import type { Cave } from './cave.ts';

type Point=RAPIER.Vector;
type Missile=Point & {vx:number;vy:number;age:number};
const arrowHeight=1.28;
const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED;
const GRAVITY=19;

// Shots can outlive their attacker. Keep them on the encounter rather
// than on scenery such as castle traps or jungle vines.
export class EnemyProjectiles {
  readonly arrows:(Point & {vx:number})[]=[];
  readonly shots:(Point & {fire?:boolean})[]=[];
  readonly coconuts:Missile[]=[];
  readonly flames:Missile[]=[];
  private readonly flameShape=new RAPIER.Ball(.16);
  readonly impacts:Point[]=[];
  private readonly targets=new Map<PatrolMonster,Point>();
  private readonly throws=new Map<PatrolMonster,Pick<Missile,'vx'|'vy'>>();

  reset(){
    this.targets.clear();
    this.throws.clear();
    this.arrows.length=this.shots.length=this.coconuts.length=this.flames.length=this.impacts.length=0;
  }

  updateMaw(world:RAPIER.World,maw:PatrolMonster,p:Point){
    const y=maw.y+.65;
    if(maw.canAttack){
      const dx=p.x-maw.x,dy=p.y-y;
      if(Math.abs(dx)<.1 || Math.hypot(dx,dy)>maw.rules.trigger || Math.abs(dy)>Math.abs(dx)+.7 ||
        world.castRay(new RAPIER.Ray({x:maw.x,y},{x:dx,y:dy}),1,true,fixed))return;
      maw.beginAttack(Math.sign(dx)||maw.facing);
      this.targets.set(maw,{x:p.x,y:p.y});
    }
    if(!maw.strike())return;
    const target=this.targets.get(maw);
    this.targets.delete(maw);
    if(!target)return;
    // Lock aim when the throat lights up. All three shots leave together.
    const x=maw.x+.54*maw.facing;
    const aim=Math.atan2(target.y-y,Math.max(1,Math.abs(target.x-x),Math.abs(target.y-y)));
    if(world.castRay(new RAPIER.Ray({x:maw.x,y},{x:maw.facing,y:0}),.54,true,fixed))return;
    for(let i=-1;i<=1;i++){
      const angle=aim+i*(40*Math.PI/180);
      this.flames.push({x,y,vx:maw.facing*7.6*Math.cos(angle),vy:7.6*Math.sin(angle),age:0});
    }
    this.shots.push({x,y,fire:true});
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
    if(!monkey.ready){
      this.throws.delete(monkey);
      return;
    }
    const handX=.58,handY=1.15;
    if(monkey.canAttack){
      if(monkey.attackFromX!==undefined && player.x<monkey.attackFromX)return;
      const dx=player.x-monkey.x,dy=player.y-monkey.y;
      if(Math.abs(dx)>monkey.rules.trigger || Math.abs(dy)>=8)return;
      monkey.beginAttack(Math.sign(dx) || monkey.facing);
      // Commit the entire arc on the first frame of the raised-coconut pose.
      const distance=dx-handX*monkey.facing,flight=.78+Math.abs(distance)*.022;
      this.throws.set(monkey,{vx:distance/flight,vy:(dy-handY)/flight+GRAVITY*flight/2});
      return;
    }
    if(!monkey.strike())return;
    const velocity=this.throws.get(monkey);
    this.throws.delete(monkey);
    if(velocity)this.coconuts.push({x:monkey.x+handX*monkey.facing,y:monkey.y+handY,...velocity,age:0});
  }

  step(world:RAPIER.World,cave:Cave,p:Point,halfHeight:number,shape:RAPIER.Shape,dt:number){
    let impact:{cause:'arrow'|'coconut'|'fireball';away:number}|undefined;
    for(let i=this.flames.length-1;i>=0;i--){
      const shot=this.flames[i],velocity={x:shot.vx,y:shot.vy};
      const wall=world.castShape(shot,0,velocity,this.flameShape,0,dt,true,fixed);
      const contact=this.flameShape.castShape(shot,0,velocity,shape,p,0,{x:0,y:0},0,wall?.time_of_impact ?? dt,true);
      shot.age+=dt;
      shot.x+=shot.vx*dt;
      shot.y+=shot.vy*dt;
      const wet=cave.isWaterAt(shot.x,shot.y);
      if(contact && !wet)impact={cause:'fireball',away:Math.sign(shot.vx)};
      if(wet || wall || contact || shot.age>1.8)this.flames.splice(i,1);
    }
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
