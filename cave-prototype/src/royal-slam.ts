import type { PatrolMonster } from './patrol-monster.ts';

// Both fronts of the impact follow the arena floor. They stop
// at the walls, even when the door behind the player is still open.
export class RoyalSlam {
  floor:number;
  readonly left:number;
  readonly right:number;
  constructor(floor:number,bounds:{left:number;right:number}){
    this.floor=floor;
    this.left=bounds.left;
    this.right=bounds.right;
  }
  private struck=false;
  private cooldown=0;
  heavy=false;
  origin=0;
  radius=-1;
  get impact(){return this.radius===0;}
  clear(){
    this.heavy=false;
    this.struck=false;
    this.cooldown=0;
    this.radius=-1;
  }
  step(king:PatrolMonster,x:number,foot:number,dt:number){
    this.cooldown=Math.max(0,this.cooldown-dt);
    // Walk into view before raising the mace in the narrow Story hall.
    const range=king.storyKing ? 8 : 16;
    if(!king.spawnPoint.sentry && king.canAttack && !this.cooldown && Math.abs(king.x-x)<range)
      king.beginAttack(Math.sign(x-king.x) || king.facing);
    const t=king.echoCast ? null : king.attackTime;
    if(this.radius>=0)this.radius+=dt*(this.heavy?12:10);
    if(t===null || t<king.rules.windup)this.struck=false;
    else if(!this.struck){
      this.struck=true;
      this.heavy=king.attackPhase===2;
      this.cooldown=this.heavy ? 1.95 : 2.6;
      this.origin=king.x+king.facing*1.35;
      this.radius=0;
    }
    if(this.radius<0)return 0;
    if(this.radius>Math.max(this.right-this.origin,this.origin-this.left)+.5)this.radius=-1;
    const dx=x-this.origin;
    return this.radius>=0 && x>=this.left && x<this.right && foot<this.floor+(this.heavy?1.15:.79) && Math.abs(Math.abs(dx)-this.radius)<.52 ?
      Math.sign(dx) || king.facing : 0;
  }
}
