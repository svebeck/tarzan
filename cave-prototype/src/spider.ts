import RAPIER from '@dimforge/rapier2d-compat';

export type SpiderPatrol = {x:number;y:number;left:number;right:number};
const PATROL_SPEED=1.6;
const STAGGER_SECONDS=.32;
const HIT_FLASH_SECONDS=.13;
const DEFEAT_SECONDS=.88;
export const SPIDER_CRUMBLE_PROGRESS=.64;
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
  get visible() { return this.hearts>0 || this.defeat<1; }
  get collapse() { return Math.min(1,this.defeatTime/.30); }
  get hitFlash() { return Math.max(0,1-(STAGGER_SECONDS-this.stagger)/HIT_FLASH_SECONDS); }

  hit(direction:number,weapon:SpiderWeapon) {
    if(!this.canBite) return false;
    const {speed,lift}=KNOCKBACK[weapon];
    this.hearts--;
    this.stagger=STAGGER_SECONDS;
    this.vx=direction*speed;
    this.vy=lift;
    return true;
  }

  step(world:RAPIER.World,dt:number) {
    if(!this.visible) return;
    const terrain=RAPIER.QueryFilterFlags.ONLY_FIXED;
    const floorAt=(x:number,y:number,distance:number)=>
      world.castRayAndGetNormal(new RAPIER.Ray({x,y},{x:0,y:-1}),distance,true,terrain);
    this.stagger=Math.max(0,this.stagger-dt);
    if(this.canBite) {
      const ahead=this.x+this.facing*.36;
      const ground=floorAt(ahead,this.y+.48,1);
      if(ahead<this.area.left || ahead>this.area.right || !ground || ground.normal.y<=.65)
        this.facing*=-1;
      this.vx=this.facing*PATROL_SPEED;
    } else {
      this.vx*=Math.exp(-dt*5);
    }
    const distance=Math.abs(this.vx)*dt;
    const wall=world.castRay(new RAPIER.Ray(this.center,{x:Math.sign(this.vx),y:0}),distance+.31,true,terrain);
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
