import RAPIER from '@dimforge/rapier2d-compat';
import type { PatrolMonster } from './patrol-monster.ts';

export type IciclePlacement = {x:number;y:number;length:number};
type IcicleTarget = {position:RAPIER.Vector;shape:RAPIER.Shape;headY:number};
const WARNING_SECONDS=.48;
const DOWN={x:0,y:-1};
const FIXED=RAPIER.QueryFilterFlags.ONLY_FIXED;

export class FallingIcicle {
  x:number;
  anchorY:number;
  readonly length:number;
  y:number;
  previousY:number;
  private speed=0;
  private warningTime=0;
  state:'hanging'|'warning'|'falling'|'shattered'='hanging';
  event:'crack'|'shatter'|null=null;
  get tipY() { return this.y-this.length; }
  get warning() { return this.state==='warning' ? Math.min(1,this.warningTime/WARNING_SECONDS) : 0; }

  readonly carrier?:PatrolMonster;
  constructor({x,y,length}:IciclePlacement,carrier?:PatrolMonster) {
    this.carrier=carrier;
    this.x=x;
    this.anchorY=this.y=this.previousY=y;
    this.length=length;
  }

  reset(supported:boolean) {
    this.y=this.previousY=this.anchorY;
    this.speed=this.warningTime=0;
    this.state=supported ? 'hanging' : 'shattered';
    this.event=null;
  }

  step(world:RAPIER.World,dt:number,supported:boolean,target?:IcicleTarget) {
    this.event=null;
    this.previousY=this.y;
    if(this.state==='shattered') return false;
    if(this.carrier && this.state==='hanging') {
      this.x=this.carrier.x;
      this.anchorY=this.y=this.carrier.y+.04;
    }
    const tip=this.tipY;
    if(!supported && this.state!=='falling') {
      if(this.state==='hanging') this.event='crack';
      this.state='falling';
    }
    if(this.state==='hanging') {
      if(!target || Math.abs(target.position.x-this.x)>1.65 || target.headY>tip+.12 || tip-target.headY>10) return false;
      const gap=Math.max(0,tip-target.headY);
      if(world.castRay(new RAPIER.Ray({x:this.x,y:tip},DOWN),gap,true,FIXED)) return false;
      this.state='warning';
      this.event='crack';
      return false;
    }
    if(this.state==='warning') {
      this.warningTime+=dt;
      if(this.warningTime<WARNING_SECONDS) return false;
      this.state='falling';
    }
    this.speed=Math.min(27,this.speed+31*dt);
    const travel=this.speed*dt;
    const ray=new RAPIER.Ray({x:this.x,y:tip},DOWN);
    const floor=world.castRay(ray,travel,true,FIXED);
    const player=target?.shape.castRay(ray,target.position,0,travel,true) ?? -1;
    const hitPlayer=player>=0 && (!floor || player<floor.timeOfImpact);
    this.y-=hitPlayer ? player : floor?.timeOfImpact ?? travel;
    if(hitPlayer || floor || this.tipY< -2) {
      this.state='shattered';
      this.event='shatter';
    }
    return hitPlayer;
  }
}
