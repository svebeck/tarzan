import type {PatrolArea} from './enemy-catalog.ts';

// Each lap returns to the low point over the vent. Change the radii and
// tempo there, so successive loops vary without teleporting the fly.
export class LavaOrbit {
  private phase=0;
  private direction:number;
  private seed:number;
  private width=0;
  private height=0;
  private rate=0;

  constructor(home:PatrolArea){
    // Keep ambient motion independent of the random rolls used by combat.
    this.seed=Math.imul(Math.round(home.x*100),73856093)^Math.imul(Math.round(home.y*100),19349663);
    this.direction=this.random()<.5 ? -1 : 1;
  }

  private random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }

  advance(home:PatrolArea,dt:number){
    if(!this.rate || this.phase>=2*Math.PI){
      this.phase%=2*Math.PI;
      this.width=Math.min(home.x-home.left,home.right-home.x)*(.58+this.random()*.42);
      this.height=.74+this.random()*.58;
      this.rate=1.5+this.random()*.95;
    }
    this.phase+=dt*this.rate;
    const side=this.direction*Math.sin(this.phase);
    return {x:home.x+this.width*side,y:home.y+this.height*(1-Math.cos(this.phase)),
      facing:this.direction*Math.sign(Math.cos(this.phase))};
  }
}
