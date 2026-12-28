import type {PatrolMonster} from './patrol-monster.ts';

type Phase='mark'|'drop'|'strike'|'draw'|'cast'|'turn'|'recall'|'rest';
type Key={x:number;y:number;spent:boolean};
const smooth=(t:number)=>t*t*(3-2*t);

// Keys use their centre for both collision and drawing. The hanging key
// commits to a column as soon as the player can see it.
export class Locksmith {
  readonly kind='locksmith';
  readonly name='The Royal Locksmith';
  readonly title='Warden of the Seven Flights';
  readonly shots:Key[]=[];
  readonly weakPoint={x:.2,y:1.13};
  phase:Phase='mark';
  cue?:'plateClick'|'landHard'|'hookFire'|'hookPlink'|'steamHiss';
  active=false;
  age=0;
  private duration=1;
  private remaining=0;
  private next:'mark'|'draw'='mark';
  private edge=0;
  get open(){return this.phase==='rest';}
  get progress(){return Math.min(1,this.age/this.duration);}
  get casting(){return this.phase==='cast' || this.phase==='turn' || this.phase==='recall';}
  get hint(){
    if(this.open)return 'Strike the glowing keyhole!';
    if(this.phase==='turn' || this.phase==='recall')return 'Duck under the returning key.';
    if(this.phase==='draw' || this.phase==='cast')return 'Jump the low throw.';
    return 'Move after each key appears.';
  }
  private enter(phase:Phase,duration:number,cue?:Locksmith['cue']){
    this.age=0;
    this.duration=duration;
    this.phase=phase;
    this.cue=cue;
  }
  reset(){
    this.shots.length=0;
    this.active=false;
    this.next='mark';
    this.enter('mark',1);
  }
  step(m:PatrolMonster,dt:number,x:number){
    const {left,right}=m.spawnPoint;
    const fast=m.bossPhase===2;
    const mark=()=>{
      m.facing=Math.sign(x-m.x)||m.facing;
      this.shots[0]={x:Math.max(left,Math.min(right,x)),y:4.25,spent:false};
      this.enter('mark',fast?.72:.94,'plateClick');
    };
    const prepare=()=>{
      if(this.next==='mark'){
        this.remaining=3;
        mark();
      }else{
        m.facing=Math.sign(x-m.x)||m.facing;
        this.edge=m.facing<0?left:right;
        this.enter('draw',fast?1.06:1.32,'plateClick');
      }
    };
    const rest=(next:'mark'|'draw')=>{
      this.next=next;
      this.shots.length=0;
      this.enter('rest',fast?3.25:3.85,'steamHiss');
    };
    this.cue=undefined;
    if(!this.active){this.active=true;prepare();}
    this.age+=dt;
    const t=this.progress,s=this.shots[0];
    const tip=m.x+m.facing*1.25;
    const travel=Math.abs(this.edge-tip)/(fast?11:9);
    switch(this.phase){
      case 'mark':
        s.y=4.25+.43*smooth(t);
        if(t===1)this.enter('drop',fast?.29:.37,'hookFire');
        break;
      case 'drop':
        s.y=4.68-3.98*t*t;
        if(t===1)this.enter('strike',.31,'landHard');
        break;
      case 'strike':
        if(t===1){
          if(--this.remaining)mark();
          else rest('draw');
        }
        break;
      case 'draw':
        if(t===1){
          this.shots.push({x:tip,y:.41,spent:false});
          this.enter('cast',travel,'hookFire');
        }
        break;
      case 'cast':
        s.x=tip+(this.edge-tip)*t;
        if(t===1)this.enter('turn',fast?.65:.89,'hookPlink');
        break;
      case 'turn':
        s.y=.41+1.35*smooth(t);
        if(t===1){
          s.spent=false;
          this.enter('recall',travel,'hookFire');
        }
        break;
      case 'recall':
        s.x=this.edge+(tip-this.edge)*t;
        if(t===1)rest('mark');
        break;
      case 'rest':
        if(t===1)prepare();
    }
  }
  contact(m:PatrolMonster,x:number,feet:number,top:number){
    const s=this.shots[0];
    if(!s || s.spent || this.phase==='mark' || this.phase==='turn' || this.phase==='strike')return;
    const across=this.casting;
    const y=m.y+s.y,h=across?.32:.76;
    if(Math.abs(x-s.x)>(across?1.28:.55) || feet>=y+h || top<=y-h)return;
    s.spent=true;
    return {cause:'vaultKey' as const,away:across ? (this.phase==='cast'?m.facing:-m.facing) : Math.sign(x-s.x)||m.facing};
  }
}
