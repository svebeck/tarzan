import RAPIER from '@dimforge/rapier2d-compat';
import type { PatrolMonster } from './patrol-monster.ts';

const WEB_SPEED=13;
const WEB_OVERSHOOT=2.2;
const FIXED=RAPIER.QueryFilterFlags.ONLY_FIXED;
type Point=RAPIER.Vector;
type Shot={origin:Point;position:Point;direction:Point;remaining:number;snare:boolean};
export type WebImpact={position:Point;hitPlayer:boolean;snare:boolean};

export class SpiderWebs {
  shot:Shot|null=null;
  fired=false;
  impact:WebImpact|null=null;
  aim:Point|null=null;
  private snare=false;

  clear() {
    this.shot=this.impact=this.aim=null;
    this.fired=false;
  }

  step(world:RAPIER.World,spider:PatrolMonster,player:Point,shape:RAPIER.Shape,dt:number,canSteal:boolean) {
    this.fired=false;
    this.impact=null;
    const shot=this.shot;
    if(shot) {
      const length=Math.min(shot.remaining,WEB_SPEED*dt);
      const ray=new RAPIER.Ray(shot.position,shot.direction);
      const wall=world.castRay(ray,length,true,FIXED);
      const contact=shape.castRay(ray,player,0,length,true);
      const hitPlayer=contact>=0 && (!wall || contact<wall.timeOfImpact);
      shot.position=ray.pointAt(hitPlayer ? contact : wall?.timeOfImpact ?? length);
      shot.remaining-=length;
      if(hitPlayer || wall) this.impact={position:shot.position,hitPlayer,snare:shot.snare};
      if(this.impact || shot.remaining<=0) this.shot=null;
    }
    // Defeating the spider stops new attacks, not silk already in flight.
    if(!spider.hearts) {this.aim=null;return;}

    // Blocks and hook hits can start a counter before the normal targeting pass.
    if(spider.attackTime===null || (spider.countering && !this.aim)) {
      this.aim=null;
      const from=spider.center;
      const dx=player.x-from.x,dy=player.y-from.y,distance=Math.hypot(dx,dy);
      if((!spider.canAttack && !spider.countering) || this.shot || distance>spider.rules.trigger || distance<.1) return;
      const direction={x:dx/distance,y:dy/distance};
      if(world.castRay(new RAPIER.Ray(from,direction),distance,true,FIXED)) return;
      if(!spider.countering) spider.beginAttack(Math.sign(dx) || spider.facing);
      this.aim=direction;
      this.snare=canSteal && Math.random()<.45;
    } else if(this.aim && spider.strike()) {
      const origin=spider.center;
      // Reacquire a retreating attacker at release. Once airborne the web
      // flies straight, so a jump can still send it into the obsidian.
      const dx=player.x-origin.x,dy=player.y-origin.y,distance=Math.hypot(dx,dy);
      const direction=spider.countering && distance>.1 ? {x:dx/distance,y:dy/distance} : this.aim;
      this.shot={origin,position:origin,direction,remaining:spider.rules.trigger+WEB_OVERSHOOT,snare:this.snare};
      this.fired=true;
    }
  }
}
