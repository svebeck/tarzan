import RAPIER from '@dimforge/rapier2d-compat';
import { PatrolMonster } from './patrol-monster.ts';

type Point=RAPIER.Vector;
export type Summit={x:number;y:number;landing:Point;bellwing?:boolean};
type Boulder={position:Point;velocity:Point;age:number};
export const BOULDER_RADIUS=.72;
const LIFT=.62, GRAVITY=24;

export class YetiFight {
  readonly boss:PatrolMonster;
  private readonly landing:Point;
  private readonly ball=new RAPIER.Ball(BOULDER_RADIUS);
  shot:Boulder|null=null;
  impact:Point|null=null;
  event:'grab'|'toss'|'windup'|'fire'|'hit'|null=null;
  private target:Point|null=null;
  private caught:Point|null=null;
  private timer=0;
  private cooldown=.48;
  private pair=0;
  resting=false;
  fastball=false;
  recovery=0;
  thrown=false;
  get grabbing() { return !!this.caught; }
  get lift() { return this.caught ? this.timer/LIFT : 0; }
  get windup() { return this.target ? this.timer/this.boss.rules.windup : 0; }
  get release() { return {x:this.boss.x-1.8,y:this.boss.y+4.25}; }
  constructor({x,y,landing}:Summit) {
    this.boss=new PatrolMonster('yeti',{x,y,left:x,right:x});
    this.landing=landing;
  }

  inArena(p:Point) {
    return p.x>=this.boss.x-this.boss.rules.trigger && p.y>this.landing.y+4;
  }

  clear() {
    this.target=this.caught=this.shot=this.event=this.impact=null;
    this.timer=0;
    this.cooldown=.48;
    this.resting=false;
    this.pair=0;
    this.fastball=false;
    this.recovery=0;
    this.thrown=false;
  }

  private moveBoulder(world:RAPIER.World,p:Point,shape:RAPIER.Shape,dt:number) {
    const shot=this.shot!;
    const {position,velocity}=shot;
    velocity.y-=GRAVITY*dt;
    const wall=world.castShape(position,0,velocity,this.ball,0,dt,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    const player=this.ball.castShape(position,0,velocity,shape,p,0,{x:0,y:0},0,dt,true);
    const hit=player && (!wall || player.time_of_impact<wall.time_of_impact);
    const travel=hit ? player.time_of_impact : wall?.time_of_impact ?? dt;
    position.x+=velocity.x*travel;
    position.y+=velocity.y*travel;
    shot.age+=dt;
    if(hit || wall || shot.age>2) {
      if(hit) this.event='hit';
      this.impact=position;
      this.shot=null;
    }
  }

  step(world:RAPIER.World,player:RAPIER.RigidBody,shape:RAPIER.Shape,dt:number) {
    this.event=this.impact=null;
    const boss=this.boss,p=player.translation();
    if(!boss.hearts) { this.clear();return; }
    this.recovery=Math.max(0,this.recovery-dt*2.6);
    if(this.thrown) return;
    // The hand sweeps up from the near lip, then releases into a real gravity arc.
    if(!this.caught && Math.abs(p.x-boss.x)<boss.rules.reach && p.y>boss.y-.4 && p.y<boss.y+boss.rules.attackHeight) {
      this.clear();
      this.caught=p;
      this.event='grab';
    }
    if(this.caught) {
      this.timer+=dt;
      const end=this.release,t=Math.min(1,this.lift),ease=t*t*(3-2*t);
      player.setTranslation({x:this.caught.x+(end.x-this.caught.x)*ease+.72*Math.sin(t*Math.PI),
        y:this.caught.y+(end.y-this.caught.y)*ease},true);
      player.setLinvel({x:0,y:0},true);
      if(t===1) {
        const vy=7,gravity=-world.gravity.y;
        const flight=(vy+Math.sqrt(vy*vy+2*gravity*(end.y-this.landing.y-.8)))/gravity;
        player.setLinvel({x:(this.landing.x-end.x)/flight,y:vy},true);
        this.caught=null;
        this.thrown=true;
        this.recovery=1;
        this.event='toss';
      }
      return;
    }
    if(this.shot){
      this.moveBoulder(world,p,shape,dt);
      if(!this.shot && this.pair===2){
        this.resting=true;
        this.pair=0;
        this.cooldown=boss.bossPhase===2 ? 2.45 : 2.95;
      }
    }
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(this.target) {
      this.timer+=dt;
      if(this.timer<boss.rules.windup) return;
      const position=this.release;
      const arc=Math.max(.88,Math.min(1.15,Math.abs(this.target.x-position.x)/12));
      const flight=this.fastball ? arc*.68 : arc;
      const velocity={x:(this.target.x-position.x)/flight,
        y:(this.target.y-position.y)/flight+GRAVITY*flight/2};
      this.shot={position,velocity,age:0};
      this.pair++;
      this.event='fire';
      this.recovery=1;
      this.target=null;
      this.cooldown=boss.bossPhase===2 ? 1.15 : 1.65;
    } else if(!this.shot && !this.cooldown && this.inArena(p)) {
      // Commit to the current pillar during the windup, so a jump can dodge the throw.
      this.fastball=boss.bossPhase===2 && !this.fastball;
      this.target=p;
      this.timer=0;
      this.resting=false;
      this.event='windup';
    }
  }
}
