import type {PatrolMonster} from './patrol-monster.ts';

type Phase='toll'|'tide'|'drift'|'draw'|'cut'|'rest';
type Wave={x:number;dir:number;spent:boolean};
const smooth=(t:number)=>t*t*(3-2*t);

// The deck bell calls water in both directions. The high cut crosses the
// last observed position. Neither attack follows the player after release.
export class Helmsman {
  readonly name='The Last Helmsman';
  readonly title='Keeper of the Silent Bell';
  readonly waves:Wave[]=[];
  phase:Phase='toll';
  age=0;
  active=false;
  cue?:'toll'|'draw'|'cut'|'drift'|'rest';
  private from=0;
  private to=0;
  private next:'toll'|'drift'='drift';
  private second=false;
  private spent=false;
  get open(){return this.phase==='rest';}
  get ghostly(){return this.phase==='drift';}
  reset(){
    this.active=false;
    this.enter('toll');
    this.cue=undefined;
    this.waves.length=0;
  }
  private enter(phase:Phase){
    this.phase=phase;
    this.age=0;
    this.cue=phase==='tide' ? 'toll' : phase==='toll' ? undefined : phase;
  }
  private ring(x:number){
    for(const dir of [-1,1])this.waves.push({x,dir,spent:false});
    this.cue='toll';
  }
  step(m:PatrolMonster,dt:number,playerX:number){
    this.cue=undefined;
    this.active=true;
    const {left,right,y}=m.spawnPoint;
    const fast=m.bossPhase===2;
    const deck=(x:number)=>Math.max(left,Math.min(right,x));
    this.age+=dt;
    switch(this.phase){
      case 'toll':
        m.facing=Math.sign(playerX-m.x)||m.facing;
        if(this.age>(fast ? 1.05 : 1.4)){
          this.second=fast;
          this.enter('tide');
          this.ring(m.x);
        }
        break;
      case 'tide':
        for(const wave of this.waves)wave.x+=wave.dir*dt*(fast ? 9.5 : 8);
        for(let i=this.waves.length-1;i>=0;i--){
          if(this.waves[i].x<left-1 || this.waves[i].x>right+1)this.waves.splice(i,1);
        }
        if(this.second && this.age>=1.35){
          this.second=false;
          this.ring(m.x);
        }
        if(!this.waves.length && !this.second){
          this.next='drift';
          this.enter('rest');
        }
        break;
      case 'rest':
        if(this.age>(fast ? 2.45 : 2.95)){
          this.from=m.x;
          this.to=deck(playerX+(playerX>(left+right)/2 ? -5 : 5));
          this.enter(this.next);
        }
        break;
      case 'drift': {
        const t=Math.min(1,this.age/1.1);
        m.x=this.from+(this.to-this.from)*smooth(t);
        m.y=y+Math.sin(Math.PI*t)*1.6;
        if(t===1){
          m.y=y;
          m.facing=Math.sign(playerX-m.x)||m.facing;
          this.from=m.x;
          this.to=deck(playerX+m.facing*1.35);
          this.enter('draw');
        }
        break;
      }
      case 'draw':
        if(this.age>(fast ? .89 : 1.18)){
          this.spent=false;
          this.enter('cut');
        }
        break;
      case 'cut': {
        const t=Math.min(1,this.age/.52);
        m.x=this.from+(this.to-this.from)*smooth(t);
        if(t===1){
          this.next='toll';
          this.enter('rest');
        }
        break;
      }
    }
  }
  contact(m:PatrolMonster,x:number,feet:number,top:number){
    if(this.phase==='cut' && !this.spent && Math.abs(x-m.x-m.facing*.6)<1.25 &&
      feet<m.y+1.66 && top>m.y+1.32){
      this.spent=true;
      return {cause:'sabre' as const,away:m.facing};
    }
    for(const wave of this.waves){
      if(!wave.spent && Math.abs(x-wave.x)<.7 && feet<m.y+.65 && top>m.y){
        wave.spent=true;
        return {cause:'tide' as const,away:wave.dir};
      }
    }
  }
}
