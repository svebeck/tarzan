import RAPIER from '@dimforge/rapier2d-compat';

export type SpiderPatrol = {x:number;y:number;left:number;right:number};
const PATROL_SPEED=1.6;
const STAGGER_SECONDS=.32;
const HIT_FLASH_SECONDS=.13;
const DEFEAT_SECONDS=.44;
export const SPIDER_CRUMBLE_PROGRESS=.50;
export const PATROL_SPIDER_SCALE=.50;
export const SPIDER_BITE_WINDUP=.24;
const BITE_WINDOW=.09;
export const SPIDER_BITE_DURATION=.57;
const HURTBOX_HALF_WIDTH=.70;
const HURTBOX_HALF_HEIGHT=.35;
const hurtbox=new RAPIER.Cuboid(HURTBOX_HALF_WIDTH,HURTBOX_HALF_HEIGHT);
const TOOL_REACH=1.3;
const TOOL_SWING_ANGLE=Math.acos(.67);
const KNOCKBACK={
  shovel:{speed:1.9,lift:1.3},
  pickaxe:{speed:3.1,lift:2.4},
  drill:{speed:4.2,lift:1.65}
};
export type SpiderWeapon = keyof typeof KNOCKBACK;

export class PatrolSpider {
  x:number;
  y:number;
  facing=-1;
  hearts=2;
  stride=0;
  stagger=0;
  defeat=0;
  private attackElapsed:number|null=null;
  private biteSpent=false;
  private defeatTime=0;
  private vx=0;
  private vy=0;
  private readonly area:SpiderPatrol;

  constructor(area:SpiderPatrol) {
    this.area=area;
    this.x=area.x;
    this.y=area.y;
  }

  get center() { return {x:this.x,y:this.y+.32}; }
  get canBite() { return this.hearts>0 && this.stagger===0; }
  get attackTime() { return this.attackElapsed; }
  get visible() { return this.hearts>0 || this.defeat<1; }
  get collapse() { return Math.min(1,this.defeatTime/.30); }
  get hitFlash() { return Math.max(0,1-(STAGGER_SECONDS-this.stagger)/HIT_FLASH_SECONDS); }

  strikePoint(world:RAPIER.World,origin:RAPIER.Vector,direction:RAPIER.Vector) {
    if(Math.hypot(direction.x,direction.y)<.001) return null;
    const center={x:this.x,y:this.y+.43};
    const x=center.x-origin.x,y=center.y-origin.y;
    const nearX=Math.sign(x)*Math.max(0,Math.abs(x)-HURTBOX_HALF_WIDTH);
    const nearY=Math.sign(y)*Math.max(0,Math.abs(y)-HURTBOX_HALF_HEIGHT);
    if(Math.hypot(nearX,nearY)>TOOL_REACH) return null;

    const aim=Math.atan2(direction.y,direction.x);
    const toward=(x:number,y:number)=>{
      const angle=Math.atan2(direction.x*y-direction.y*x,direction.x*x+direction.y*y);
      return aim+Math.max(-TOOL_SWING_ANGLE,Math.min(TOOL_SWING_ANGLE,angle));
    };
    // Let a swing connect with the near legs or the body while checking the
    // actual point of contact for terrain in the way.
    for(const angle of [aim,toward(x,y),toward(nearX,nearY)]) {
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const ray=new RAPIER.Ray(origin,{x:dx,y:dy});
      const distance=hurtbox.castRay(ray,center,0,TOOL_REACH,true);
      if(distance>=0 && !world.castRay(ray,distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED))
        return {x:origin.x+dx*distance,y:origin.y+dy*distance};
    }
    return null;
  }

  hit(direction:number,weapon:SpiderWeapon) {
    if(!this.canBite) return false;
    const {speed,lift}=KNOCKBACK[weapon];
    this.hearts--;
    this.attackElapsed=null;
    this.stagger=STAGGER_SECONDS;
    this.vx=direction*speed;
    this.vy=lift;
    return true;
  }

  beginAttack(towardPlayer:number) {
    this.facing=towardPlayer;
    this.attackElapsed=0;
    this.biteSpent=false;
  }

  bite() {
    const time=this.attackElapsed;
    if(this.biteSpent || time===null || time<SPIDER_BITE_WINDUP || time>=SPIDER_BITE_WINDUP+BITE_WINDOW) return false;
    this.biteSpent=true;
    return true;
  }

  step(world:RAPIER.World,dt:number) {
    if(!this.visible) return;
    const terrain=RAPIER.QueryFilterFlags.ONLY_FIXED;
    const floorAt=(x:number,y:number,distance:number)=>
      world.castRayAndGetNormal(new RAPIER.Ray({x,y},{x:0,y:-1}),distance,true,terrain);
    this.stagger=Math.max(0,this.stagger-dt);
    if(this.attackElapsed!==null) {
      this.attackElapsed+=dt;
      if(this.attackElapsed>=SPIDER_BITE_DURATION) this.attackElapsed=null;
    }
    if(this.attackElapsed!==null) {
      this.vx=0;
    } else if(this.canBite) {
      const ahead=this.x+this.facing*.36;
      const ground=floorAt(ahead,this.y+.48,1);
      if(ahead<this.area.left || ahead>this.area.right || !ground || ground.normal.y<=.65)
        this.facing*=-1;
      this.vx=this.facing*PATROL_SPEED;
    } else {
      this.vx*=Math.exp(-dt*5);
    }
    const distance=Math.abs(this.vx)*dt;
    const wall=distance>0 && world.castRay(new RAPIER.Ray(this.center,{x:Math.sign(this.vx),y:0}),distance+.31,true,terrain);
    if(!wall) {
      this.x+=this.vx*dt;
      this.stride+=distance*12;
    } else if(this.canBite) this.facing*=-1;
    this.vy-=22*dt;
    const floor=floorAt(this.x,this.y+.48,.53+Math.max(0,-this.vy*dt));
    const landed=this.vy<=0 && floor && floor.normal.y>.65;
    if(landed) {
      this.y+=.48-floor.timeOfImpact;
      this.vy=0;
    } else {
      this.y+=this.vy*dt;
    }
    if(!this.hearts) {
      this.defeatTime+=dt;
      if(landed || this.defeat>0 || this.defeatTime>=1.25) this.defeat=Math.min(1,this.defeat+dt/DEFEAT_SECONDS);
    }
  }
}
