import RAPIER from '@dimforge/rapier2d-compat';
import type {PatrolMonster} from './patrol-monster.ts';

const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED;
const foldTime=.42;
const arc=(t:number)=>4*t*(1-t);

// A statue keeps its original perch. One committed swoop, then retrace
// the clear part of the arc so a missed attack can't chase around corners.
export class Gargoyle {
  phase:'stone'|'wake'|'swoop'|'return'|'settle'='stone';
  private clock=0;
  private travel=0;
  private duration=1;
  private dx=0;
  private dy=0;
  private lift=0;
  unfold=0;
  get dangerous(){return this.phase==='swoop';}

  retreat(){
    if(this.phase==='swoop')this.phase='return';
    if(this.phase==='wake')this.phase='settle';
  }

  step(m:PatrolMonster,world:RAPIER.World,box:RAPIER.Cuboid,dt:number,player?:RAPIER.Vector){
    const {x,y}=m.spawnPoint;
    const {trigger,windup,speed,centerY,duration}=m.rules;
    if(this.phase==='settle'){
      this.unfold=Math.max(0,this.unfold-dt/foldTime);
      if(!this.unfold){
        this.phase='stone';
        this.clock=duration;
        m.facing=-1;
      }
      return;
    }
    if(this.phase==='stone' || this.phase==='wake'){
      const waking=this.phase==='wake';
      this.clock=Math.max(0,this.clock-dt);
      if(this.clock>0){
        if(waking)this.unfold=1-this.clock/windup;
        return;
      }
      if(!m.ready || !player || Math.hypot(player.x-x,player.y-y-centerY)>trigger+(waking?2:0) ||
        world.castRay(new RAPIER.Ray(m.center,{x:player.x-x,y:player.y-y-centerY}),1,true,fixed)){
        if(waking)this.retreat();
        return;
      }
      m.facing=Math.sign(player.x-x)||m.facing;
      if(!waking){
        this.phase='wake';
        this.clock=windup;
        return;
      }
      this.phase='swoop';
      this.unfold=1;
      this.dx=player.x-x;
      this.dy=player.y-y-centerY;
      this.duration=Math.max(.36,Math.hypot(this.dx,this.dy)/speed);
      this.lift=Math.min(.92,.24+Math.abs(this.dx)*.12);
    }
    const returning=this.phase==='return';
    const t=Math.max(0,Math.min(1,this.travel+dt*(returning?-.72:1)/this.duration));
    const nextX=x+this.dx*t,nextY=y+this.dy*t+this.lift*arc(t);
    const delta={x:nextX-m.x,y:nextY-m.y};
    if(world.castShape(m.center,0,delta,box,0,1,false,fixed)){
      // A moving door can close behind us. Wait until it clears.
      this.phase='return';
      return;
    }
    m.facing=Math.sign(delta.x)||m.facing;
    m.x=nextX;
    m.y=nextY;
    m.stride+=dt*16;
    this.travel=t;
    if(t===1)this.phase='return';
    if(t===0)this.phase='settle';
  }
}
