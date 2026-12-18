import RAPIER from '@dimforge/rapier2d-compat';
import type { Cave } from './cave.ts';
import type { PatrolMonster } from './patrol-monster.ts';

type Point=RAPIER.Vector;
const FIXED=RAPIER.QueryFilterFlags.ONLY_FIXED;
export const MUZZLE_X=1.04, MUZZLE_Y=.78;

// The gun fires along the beach. Once the fuse is lit the barrel can't
// track a jump or change sides, even if the player vaults the gunner.
export class Cannon {
  private readonly ball=new RAPIER.Ball(.19);
  shot:(Point & {vx:number;vy:number})|null=null;
  fired=false;
  impact:Point|null=null;

  private readonly bowGun:boolean;
  private readonly mortar:boolean;
  constructor(bowGun=false,mortar=false) {this.bowGun=bowGun;this.mortar=mortar;}

  clear() {
    this.shot=this.impact=null;
    this.fired=false;
  }

  step(world:RAPIER.World,cave:Cave,gunner:PatrolMonster,player:Point,shape:RAPIER.Shape,dt:number) {
    this.fired=false;
    this.impact=null;
    const dx=player.x-gunner.x,y=gunner.y+MUZZLE_Y;
    const boarding=this.bowGun && dx<0 && player.y<y-1.6;
    if(gunner.canAttack && !this.shot && Math.abs(dx)<=(this.mortar?26:boarding?15:gunner.rules.trigger) && Math.abs(player.y-y)<(this.mortar?10:boarding?7:3.5) &&
      !cave.isWaterAt(gunner.x,y)) gunner.beginAttack(Math.sign(dx) || gunner.facing);
    if(gunner.strike()) {
      this.fired=true;
      // Clear the bow before dropping onto the rafts. The firing direction
      // is fixed when the fuse lights, so a jump can still dodge the shot.
      this.shot={x:gunner.x,y,vx:gunner.facing*(this.mortar?8:11),vy:this.mortar?13:boarding?-.85:1.75};
    }
    const shot=this.shot;
    if(!shot) return 0;
    // Include the barrel in the first sweep so a point-blank shot can
    // neither skip over the miner nor fire through a thin wall.
    shot.vy-=(this.mortar?17:5)*dt;
    const velocity={x:shot.vx,y:shot.vy};
    if(this.fired) velocity.x+=Math.sign(shot.vx)*MUZZLE_X/dt;
    const wall=world.castShape(shot,0,velocity,this.ball,0,dt,true,FIXED);
    const contact=this.ball.castShape(shot,0,velocity,shape,player,0,{x:0,y:0},0,wall?.time_of_impact ?? dt,true);
    const elapsed=contact?.time_of_impact ?? wall?.time_of_impact ?? dt;
    shot.x+=velocity.x*elapsed;
    shot.y+=velocity.y*elapsed;
    if(contact || wall || cave.isWaterAt(shot.x,shot.y) || shot.y<0) {
      this.impact=shot;
      this.shot=null;
    }
    return contact ? Math.sign(shot.vx) : 0;
  }
}
