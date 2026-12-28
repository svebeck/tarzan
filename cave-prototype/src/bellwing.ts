import type {PatrolMonster} from './patrol-monster.ts';

type Phase='toll'|'frost'|'rise'|'swoop'|'return'|'rest';
const smooth=(t:number)=>t*t*(3-2*t);

// Match the west ice lip and the two-step east bank in carveHighPass.
function lip(dx:number){
  return Math.max(0,Math.min(1,-dx-5.4),Math.min(2,dx-4.4));
}
const crestHalfHeight=.54;
const clearance=1.44;
const launch=5.9;

export class Bellwing {
  readonly kind='bellwing';
  readonly name='The Bellwing';
  readonly title='Voice of the Frozen Pass';
  readonly shots:{x:number;y:number;vx:number;spent:boolean}[]=[];
  phase:Phase='toll';
  cue?:'toll'|'landSoft'|'hookFire'|'steamHiss';
  age=0;
  active=false;
  private length=1;
  private count=0;
  private spent=false;
  private next:'toll'|'rise'='toll';
  get progress(){return Math.min(1,this.age/this.length);}
  get open(){return this.phase==='rest';}
  get weakPoint(){return {x:.26,y:1};}
  get hint(){
    if(this.open)return 'Strike the glowing clapper!';
    if(this.phase==='toll' || this.phase==='frost')return 'Jump each crest of ice.';
    return 'Duck beneath the talons.';
  }
  reset(){
    this.shots.length=0;
    this.active=false;
    this.next='toll';
    this.enter('toll',1);
  }
  private enter(phase:Phase,length:number,cue?:Bellwing['cue']){
    this.age=0;
    this.length=length;
    this.phase=phase;
    this.cue=cue;
    this.spent=false;
  }
  step(m:PatrolMonster,dt:number,x:number){
    const home=m.spawnPoint,fast=m.bossPhase===2;
    const prepare=()=>{
      m.facing=x<m.x ? -1 : 1;
      this.count=0;
      if(this.next==='toll')this.enter('toll',fast?1:1.28,'steamHiss');
      else this.enter('rise',fast?1.06:1.4,'hookFire');
    };
    const rest=(next:'toll'|'rise')=>{
      this.next=next;
      m.facing=x<m.x ? -1 : 1;
      this.enter('rest',fast?3.15:3.7,'landSoft');
    };
    this.cue=undefined;
    if(!this.active){this.active=true;prepare();}
    this.age+=dt;
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i];
      s.x+=dt*s.vx;
      s.y=crestHalfHeight+lip(s.x-home.x);
      if(s.x<home.x-9 || s.x>home.x+7.8)this.shots.splice(i,1);
    }
    const t=this.progress;
    switch(this.phase){
      case 'toll':
        if(t===1){
          for(const d of [-1,1])this.shots.push({x:m.x,y:crestHalfHeight,vx:d*(fast?9:7),spent:false});
          this.count++;
          this.enter('frost',fast?1.1:1.4,'toll');
        }
        break;
      case 'frost':
        if(t===1){
          if(this.count<3)this.enter('toll',fast?.24:.38);
          else rest('rise');
        }
        break;
      case 'rise':
        m.facing=-1;
        m.x=home.x+launch*smooth(t);
        m.y=home.y+(clearance+lip(launch))*smooth(t)+1.55*Math.sin(t*Math.PI);
        if(t===1)this.enter('swoop',fast?1.68:2.08,'hookFire');
        break;
      case 'swoop':
        m.x=home.x+launch-(launch+9)*t;
        m.y=home.y+clearance+lip(m.x-home.x);
        if(t===1){
          m.facing=1;
          this.enter('return',fast?1.2:1.6);
        }
        break;
      case 'return':
        m.x=home.x-9*(1-smooth(t));
        m.y=home.y+(clearance+1)*(1-t)+2.35*Math.sin(t*Math.PI);
        if(t===1){
          m.y=home.y;
          if(fast && this.count===0){
            this.count++;
            this.enter('rise',.76,'hookFire');
          }else rest('toll');
        }
        break;
      case 'rest':
        if(t===1)prepare();
    }
  }
  contact(m:PatrolMonster,x:number,feet:number,top:number){
    const floor=m.spawnPoint.y;
    for(const s of this.shots){
      if(!s.spent && Math.abs(x-s.x)<.55 && feet<floor+s.y+crestHalfHeight && top>floor+s.y-crestHalfHeight){
        s.spent=true;
        return {cause:'icicle' as const,away:Math.sign(s.vx)};
      }
    }
    // On the slopes, test the talons at the player's side of the wingspan.
    const height=floor+clearance+lip(x-m.spawnPoint.x);
    if(this.phase==='swoop' && !this.spent && Math.abs(x-m.x)<1.07 &&
      top>height && feet<height+1.96){
      this.spent=true;
      return {cause:'icicle' as const,away:-1};
    }
  }
}
