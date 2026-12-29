import type {Game} from './game.ts';

type Claim=Exclude<ReturnType<Game['openGuardianChest']>,false>;

// The existing overhead pickup pose runs on its own paused clock. The
// remaining beats resume here once the miner puts the item away.
export class GuardianReveal {
  readonly itemFlightMs=360;
  readonly heartFlightMs=750;
  readonly claim:Claim;
  readonly heartAt:number;
  readonly goldAt:number;
  readonly duration:number;
  age=0;
  constructor(claim:Claim){
    this.claim=claim;
    this.heartAt=claim.item ? .36+this.itemFlightMs/1000+.1 : .38;
    this.goldAt=this.heartAt+(claim.heart ? this.heartFlightMs/1000+.08 : 0);
    this.duration=this.goldAt+.94;
  }
  advance(dt:number){
    const before=this.age;
    this.age+=dt;
    const reached=(t:number)=>before<t && this.age>=t;
    return {
      item:reached(.36) ? this.claim.item : undefined,
      heart:this.claim.heart && reached(this.heartAt),
      gold:reached(this.goldAt),
      done:this.age>=this.duration
    };
  }
}
