import RAPIER from '@dimforge/rapier2d-compat';
import {SPIDER_BOSS_SCALE,SPIDER_PIVOT} from './enemy-catalog.ts';
import type { PatrolMonster } from './patrol-monster.ts';

const WEB_SPEED=13;
const WEB_OVERSHOOT=2.2;
const FIXED=RAPIER.QueryFilterFlags.ONLY_FIXED;
type Point=RAPIER.Vector;
type Shot={origin:Point;position:Point;direction:Point;remaining:number;snare:boolean};
export type WebImpact={position:Point;hitPlayer:boolean;snare:boolean};

export type NestPhase='ground'|'rest'|'silk'|'climb'|'roof'|'drop'|'land';
export class SpiderWebs {
  phase:NestPhase='ground';
  private count=0;
  private elapsed=0;
  private wait=0;
  private floor=0;
  private roof=0;
  private next(phase:NestPhase,seconds=0) {
    this.phase=phase;
    this.elapsed=0;
    this.wait=seconds;
    this.count=0;
    this.aim=null;
  }

  private travel(world:RAPIER.World,m:PatrolMonster,dt:number){
    this.elapsed+=dt;
    const t=Math.min(1,this.elapsed/this.wait);
    const high=this.roof-2*SPIDER_PIVOT*SPIDER_BOSS_SCALE;
    switch(this.phase){
      case 'rest':{
        if(t<1)return;
        // Anchor to the actual roof. In an excavated shaft without a ceiling,
        // stay grounded rather than hanging from an empty patch of sky.
        const origin=m.center;
        const wall=world.castRay(new RAPIER.Ray(origin,{x:0,y:1}),16,true,FIXED);
        if(!wall || wall.timeOfImpact<2.8){this.next('ground');return;}
        this.floor=m.y;
        this.roof=origin.y+wall.timeOfImpact;
        this.next('silk',.32);
        return;
      }
      case 'silk':
        m.silkTip=m.center.y+t*(this.roof-m.center.y);
        if(t===1)this.next('climb',1.05);
        return;
      case 'climb':
        m.y=this.floor+(high-this.floor)*t*t*(3-2*t);
        m.inverted=t>.72;
        m.stride+=dt*26;
        if(t===1)this.next('roof');
        return;
      case 'drop':
        m.inverted=t<.18;
        m.y=high-(high-this.floor)*t*t;
        if(t===1){
          m.silkTip=0;
          this.next('land',m.bossPhase===2 ? 3.2 : 4);
        }
        return;
      case 'land':
        if(t===1)this.next('ground');
        return;
    }
  }
  shot:Shot|null=null;
  fired=false;
  impact:WebImpact|null=null;
  aim:Point|null=null;
  private snare=false;

  clear() {
    this.next('ground');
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

    // Finish the last projectile before starting the safe part of the cycle.
    if(this.phase!=='ground' && this.phase!=='roof'){
      this.travel(world,spider,dt);
      spider.nest=this.phase;
      return;
    }
    if(this.count===3){
      if(this.shot)return;
      spider.finishWebCast();
      if(this.phase==='roof')this.next('drop',.78);
      else this.next('rest',spider.bossPhase===2 ? 3 : 3.8);
      spider.nest=this.phase;
      return;
    }
    // A hook can provoke the opening shot, never an extra shot during a rest.
    if(spider.attackTime===null || (spider.countering && spider.attackTime<spider.rules.windup && !this.aim)) {
      this.aim=null;
      const from=spider.center;
      const dx=player.x-from.x,dy=player.y-from.y,distance=Math.hypot(dx,dy);
      if((!spider.canAttack && !spider.countering) || this.shot || distance>spider.rules.trigger || distance<.1) return;
      const direction={x:dx/distance,y:dy/distance};
      if(world.castRay(new RAPIER.Ray(from,direction),distance,true,FIXED)) return;
      if(!spider.countering) spider.beginAttack(Math.sign(dx) || spider.facing);
      spider.nest=this.phase;
      this.aim=direction;
      this.snare=canSteal && Math.random()<.45;
    } else if(this.aim && spider.strike()) {
      const origin=spider.center;
      // Reacquire a retreating attacker at release. Once airborne the web
      // flies straight, so a jump can still send it into the obsidian.
      const dx=player.x-origin.x,dy=player.y-origin.y,distance=Math.hypot(dx,dy);
      const direction=spider.countering && distance>.1 ? {x:dx/distance,y:dy/distance} : this.aim;
      this.shot={origin,position:origin,direction,remaining:spider.rules.trigger+WEB_OVERSHOOT,snare:this.snare};
      this.aim=null;
      this.count++;
      this.fired=true;
    }
  }
}
