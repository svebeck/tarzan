import RAPIER from '@dimforge/rapier2d-compat';
import { PatrolMonster } from './patrol-monster.ts';

type Point=RAPIER.Vector;
type Bolt={position:Point;direction:Point;remaining:number};
export const KEEP={floor:27,west:77,east:84,throne:41,seat:59,cage:47,portal:41,wall:94,
  wizardGate:72.5,courtGate:79.5,prisonGate:51.5};
export const keepGates=[
  {x:KEEP.wizardGate,y:KEEP.floor},
  {x:KEEP.courtGate,y:KEEP.throne},
  {x:KEEP.prisonGate,y:KEEP.throne}
];

export type WizardArena=Pick<typeof KEEP,'floor'|'west'|'east'>;

export class WizardDuel {
  readonly boss:PatrolMonster;
  readonly arena:WizardArena;
  constructor(arena:WizardArena=KEEP) {
    this.arena=arena;
    this.boss=new PatrolMonster('wizard',{x:arena.east,y:arena.floor,left:arena.west,right:arena.east});
  }
  readonly bolts:Bolt[]=[];
  aim:Point|null=null;
  fired=false;
  blink=0;
  engaged=false;
  rescue=0;
  throne:'wizard'|'key'|'guards'|'king'|'won'='wizard';
  private blinks=0;

  get familySafe() { return this.rescue>=1; }
  get charge() {
    return this.aim ? Math.min(1,(this.boss.attackTime ?? 0)/this.boss.rules.windup) : 0;
  }

  reset() {
    this.clearMagic();
    this.boss.resetBoss();
    this.engaged=false;
    this.blink=0;
    this.blinks=0;
  }

  clearMagic() {
    this.bolts.length=0;
    this.aim=null;
    this.fired=false;
  }

  // Return the direction of a hit for the player's knockback. Aim locks
  // during the windup, giving the player time to jump over the volley.
  step(world:RAPIER.World,player:Point,shape:RAPIER.Shape,dt:number) {
    const boss=this.boss;
    this.fired=false;
    this.blink=Math.max(0,this.blink-dt*3);
    if(!boss.hearts) {
      this.clearMagic();
      if(this.arena===KEEP && this.throne==='won' && !boss.visible && (this.rescue>0 || Math.hypot(player.x-KEEP.cage,player.y-KEEP.throne-1)<2))
        this.rescue=Math.min(1,this.rescue+dt/1.5);
      return 0;
    }

    let impact=0;
    for(let i=this.bolts.length-1;i>=0;i--) {
      const bolt=this.bolts[i],length=Math.min(bolt.remaining,dt*9.5);
      const ray=new RAPIER.Ray(bolt.position,bolt.direction);
      const wall=world.castRay(ray,length,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
      const hit=shape.castRay(ray,player,0,length,true);
      if(hit>=0 && (!wall || hit<wall.timeOfImpact)) impact=Math.sign(bolt.direction.x) || boss.facing;
      bolt.remaining-=length;
      if(hit>=0 || wall || bolt.remaining<=0) this.bolts.splice(i,1);
      else bolt.position=ray.pointAt(length);
    }

    if(boss.attackTime===null && boss.hearts*3<=boss.rules.hearts*(2-this.blinks)) {
      this.blinks++;
      const {east,west}=this.arena;
      boss.x=player.x<(east+west)/2 ? east : west;
      boss.facing=Math.sign(player.x-boss.x) || 1;
      this.blink=1;
      this.aim=null;
    }
    if(boss.attackTime===null) this.aim=null;
    const from=boss.center,dx=player.x-from.x,dy=player.y-from.y;
    const distance=Math.hypot(dx,dy);
    const counterWindup=boss.countering && (boss.attackTime ?? 0)<boss.rules.windup;
    if(!this.aim && (boss.canAttack || counterWindup) && distance<=boss.rules.trigger && distance>.01) {
      const direction={x:dx/distance,y:dy/distance};
      if(!world.castRay(new RAPIER.Ray(from,direction),distance,true,RAPIER.QueryFilterFlags.ONLY_FIXED)) {
        this.engaged=true;
        if(!boss.countering) boss.beginAttack(Math.sign(dx) || boss.facing);
        this.aim=direction;
      }
    }
    if(this.aim && boss.strike()) {
      const angle=Math.atan2(this.aim.y,this.aim.x);
      for(const offset of boss.attackPhase===2 ? [0,.28,-.28] : [0]) {
        const direction={x:Math.cos(angle+offset),y:Math.sin(angle+offset)};
        this.bolts.push({position:from,direction,remaining:13});
      }
      this.fired=true;
      this.aim=null;
    }
    return impact;
  }
}
