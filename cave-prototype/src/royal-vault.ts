import {Material as M} from './generator.ts';
import type {PatrolMonster} from './patrol-monster.ts';

export const stairRoom={x:287,y:83};
export const skyArch={x:595,y:140};
export const vault={left:320,right:349,floor:13,ceiling:21};
export function insideVault({x,y}:{x:number;y:number}){
  return x>=vault.left && x<vault.right && y>=vault.floor && y<vault.ceiling;
}
export const royalBolt={id:'stair',x:291.5,y:83,inside:-1} as const;

export function carveRoyalPassage(box:(x:number,y:number,w:number,h:number,m:number)=>void){
  // A sealed side chapel on the west wall of the grand staircase.
  // The door has a solid lintel and a two-tile landing on its outer side.
  box(283,82,11,7,M.Foundation);
  box(284,83,7,4,M.Air);
  box(285,87,5,1,M.Air);
  box(291,83,8,3,M.Air);
  box(294,82,2,1,M.Air);
  box(stairRoom.x-1,82,2,1,M.Bedrock);
  box(skyArch.x-1,139,2,1,M.Bedrock);

  // A ladder replaces the foot of the stairs so eastbound travellers
  // can walk to the camp instead of getting routed back up the slope.
  box(284,66,4,5,M.Air);
  // The broken bell shaft cuts through the stepped dais. Stagger the
  // openings so each drop has a catch floor. The old east lift still works.
  box(299,58,3,14,M.Air);
  box(302,67,2,4,M.Air);
  box(291,58,9,5,M.Air);
  box(291,51,4,8,M.Air);
  box(290,50,6,1,M.Wood);
  box(285,46,5,1,M.Wood);
  box(296,46,7,1,M.Wood);
  // Keep the blink points and the key supported, even after heavy mining.
  for(const x of [288,302])box(x-1,38,2,1,M.Bedrock);
}

// Both fronts of the impact follow the unbreakable vault floor. They stop
// at the walls, even when the door behind the player is still open.
export class RoyalSlam {
  private struck=false;
  private cooldown=0;
  origin=0;
  radius=-1;
  get impact(){return this.radius===0;}
  clear(){
    this.struck=false;
    this.cooldown=0;
    this.radius=-1;
  }
  step(king:PatrolMonster,x:number,foot:number,dt:number){
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(king.canAttack && !this.cooldown && Math.abs(king.x-x)<16)
      king.beginAttack(Math.sign(x-king.x) || king.facing);
    const t=king.attackTime;
    if(this.radius>=0)this.radius+=dt*10;
    if(t===null || t<king.rules.windup)this.struck=false;
    else if(!this.struck){
      this.struck=true;
      this.cooldown=king.hearts>king.rules.hearts/2 ? 2.6 : 1.95;
      this.origin=king.x+king.facing*1.35;
      this.radius=0;
    }
    if(this.radius<0)return 0;
    if(this.radius>Math.max(vault.right-this.origin,this.origin-vault.left)+.5)this.radius=-1;
    const dx=x-this.origin;
    return this.radius>=0 && foot<vault.floor+.79 && Math.abs(Math.abs(dx)-this.radius)<.52 ?
      Math.sign(dx) || king.facing : 0;
  }
}
