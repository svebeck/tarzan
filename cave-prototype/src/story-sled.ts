import RAPIER from '@dimforge/rapier2d-compat';

export const sledRest=28.7;
export const sledLaunch=1.75;
export const sledArrival=sledLaunch+2.4;
export const frostfangIntroSeconds=sledArrival+2.1;

export class StorySled {
  x=17.8;
  y=35.12;
  readonly hearts=1;
  readonly width=4.2;
  angle=-.64;
  parked=false;
  private scripted=false;
  private fall=0;

  park() {
    this.x=sledRest;
    this.y=25.38;
    this.angle=0;
    this.fall=0;
    this.parked=true;
    this.scripted=false;
  }

  playIntro(world:RAPIER.World,time:number) {
    if(time>=sledArrival) {
      if(!this.parked)this.park();
      return;
    }
    this.scripted=true;
    this.parked=false;
    const t=Math.max(0,Math.min(1,(time-sledLaunch)/(sledArrival-sledLaunch)));
    this.x=17.8+(sledRest-17.8)*t*t*(3-2*t);
    const surface=Math.max(25,36-(this.x-16));
    const ray=new RAPIER.Ray({x:this.x,y:surface+1.1},{x:0,y:-1});
    const hit=world.castRayAndGetNormal(ray,2.4,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    this.y=(hit ? ray.origin.y-hit.timeOfImpact : surface)+.38;
    this.angle=hit ? Math.atan2(-hit.normal.x,hit.normal.y) : -.64;
  }

  step(world:RAPIER.World,dt:number) {
    if(this.scripted)return;
    const ray=new RAPIER.Ray({x:this.x,y:this.y+.22},{x:0,y:-1});
    const hit=world.castRayAndGetNormal(ray,2,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    const deck=hit ? ray.origin.y-hit.timeOfImpact+.38 : -Infinity;
    this.fall+=24*dt;
    const next=this.y-this.fall*dt;
    this.y=Math.max(next,deck);
    if(hit && this.y===deck) {
      this.fall=0;
      const slope=Math.atan2(-hit.normal.x,hit.normal.y);
      this.angle+=(slope-this.angle)*Math.min(1,dt*12);
    }
  }
}
