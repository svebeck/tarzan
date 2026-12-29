import type {PatrolMonster} from './patrol-monster.ts';
import type {BossId} from './enemy-catalog.ts';
import type {Encounter} from './exploration.ts';

export const burstAt=1.05;
export const revealSeconds=.4;
export type RewardReveal={x:number;y:number;age:number;duration:number};
export class BossEnding {
  readonly boss:PatrolMonster;
  readonly id:BossId;
  readonly origin:{x:number;y:number};
  readonly destination:{x:number;y:number};
  readonly duration:number;
  readonly hasDrop:boolean;
  readonly arena?:Encounter;
  age=0;

  constructor(boss:PatrolMonster,id:BossId,arena:Encounter|undefined,drop?:{x:number;y:number}){
    this.boss=boss;
    this.id=id;
    this.arena=arena;
    this.origin=boss.center;
    this.hasDrop=!!drop;
    this.destination=drop ?? {x:boss.x,y:boss.y+.8};
    this.duration=id==='demon' ? 3.2 : 2.45;
  }

  // Follow the loot horizontally and vertically without bobbing the camera
  // with the arc of the sparks.
  get flightStart(){return this.duration-1.08;}
  flightAt(age:number){
    const t=Math.max(0,Math.min(1,(age-this.flightStart)/.98));
    return t*t*(3-2*t);
  }
  get point(){
    const t=this.flightAt(this.age);
    return {x:this.origin.x+t*(this.destination.x-this.origin.x),
      y:this.origin.y+t*(this.destination.y-this.origin.y)};
  }
  advance(dt:number){
    this.age+=dt;
    this.boss.poseDefeat(this.age,burstAt,dt);
    return this.age>=this.duration;
  }
}
