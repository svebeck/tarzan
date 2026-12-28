import type {PatrolMonster} from './patrol-monster.ts';

export type Guardian='scarab'|'orchid';
type Phase='lift'|'plunge'|'pulse'|'paw'|'rush'|'bloom'|'spit'|'coil'|'snap'|'rest';
type Shot={x:number;y:number;vx:number;vy:number;spent:boolean};
const smooth=(t:number)=>t*t*(3-2*t);

// Attack coordinates, weak spots and animated parts all use the same local floor.
export class SealGuardian {
  readonly name:string;
  readonly title:string;
  readonly shots:Shot[]=[];
  phase:Phase;
  age=0;
  active=false;
  cue?:'landHard'|'plateClick'|'shovelDirt'|'hookFire'|'steamHiss'|'waterExit'|'hookPlink';
  private remaining=0;
  private spent=false;
  private next:Phase;
  private start=0;
  private end=0;
  private duration=1;
  readonly kind:Guardian;
  constructor(kind:Guardian){
    this.kind=kind;
    this.name=kind==='scarab'?'The Sun Scarab':'The Orchid Viper';
    this.title=kind==='scarab'?'Furnace of the Sun Tomb':'Fangs of the Drowned Shrine';
    this.phase=this.next=kind==='scarab'?'lift':'bloom';
  }
  get open(){return this.phase==='rest';}
  get progress(){return Math.min(1,this.age/this.duration);}
  get weakPoint(){
    if(this.kind==='scarab')return {x:0,y:1.04};
    const t=this.progress;
    if(this.phase==='coil')return {x:.76-.43*t,y:1.05+1.4*smooth(Math.min(1,t*3))-.9*smooth(Math.max(0,(t-.6)/.4))};
    if(this.phase==='snap')return {x:.33+.43*Math.min(1,t*4),y:1.55};
    if(this.open){
      const drop=this.next==='coil' ? 1.4 : .5;
      return {x:.76,y:1.05+drop*(1-smooth(Math.min(1,this.age*5)))};
    }
    return {x:.76,y:1.05+1.4*smooth(Math.min(1,this.age*4+(this.phase==='spit' || this.shots.length ? 1 : 0)))};
  }
  get hint(){
    if(this.open)return this.kind==='scarab'?'Strike the open furnace!':'Strike the glowing venom gland!';
    switch(this.phase){
      case 'lift':case 'plunge':case 'pulse':return 'Move clear of the landing. Jump the sparks.';
      case 'paw':case 'rush':return 'Jump over the charging horn.';
      case 'coil':case 'snap':return 'Duck under the fangs.';
      default:return 'Dodge the falling venom.';
    }
  }
  reset(){
    this.shots.length=0;
    this.active=false;
    this.phase=this.next=this.kind==='scarab'?'lift':'bloom';
    this.age=0;
    this.cue=undefined;
  }
  private enter(phase:Phase,duration:number,cue?:SealGuardian['cue']){
    this.age=0;
    this.duration=duration;
    this.phase=phase;
    this.cue=cue;
    this.spent=false;
  }
  step(m:PatrolMonster,dt:number,x:number){
    const {left,right,y}=m.spawnPoint;
    const fast=m.bossPhase===2;
    const clamp=(n:number)=>Math.max(left,Math.min(right,n));
    const face=()=>{m.facing=Math.sign(x-m.x)||m.facing;};
    const prepare=()=>{
      face();
      const p=this.next;
      this.enter(p,(p==='lift'?1.35:p==='bloom'?1.15:1.3)*(fast ? .82 : 1),
        this.kind==='orchid'?'waterExit':'plateClick');
      this.remaining=fast?3:2;
    };
    const recover=(next:Phase)=>{
      this.next=next;
      this.enter('rest',fast?2.85:3.35,this.kind==='orchid'?'waterExit':'steamHiss');
    };
    this.cue=undefined;
    if(!this.active){this.active=true;prepare();}
    this.age+=dt;
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i];
      s.x+=s.vx*dt;
      if(this.kind==='orchid')s.vy-=17*dt;
      s.y+=s.vy*dt;
      if(s.y<0 || s.x<left-7 || s.x>right+6)this.shots.splice(i,1);
    }
    const t=this.progress;
    switch(this.phase){
      case 'lift':
        if(t<.6)face();
        if(t===1){
          this.start=m.x;
          this.end=clamp(x);
          this.enter('plunge',fast ? .98 : 1.14,'shovelDirt');
        }
        break;
      case 'plunge':
        m.x=this.start+(this.end-this.start)*smooth(Math.min(1,t*1.6));
        m.y=y+3.1*4*t*(1-t);
        if(t===1){
          this.enter('pulse',1.65,'landHard');
          for(const d of [-1,1])this.shots.push({x:m.x,y:.33,vx:d*(fast?9:7.6),vy:0,spent:false});
        }
        break;
      case 'pulse':
        if(t===1){this.shots.length=0;recover('paw');}
        break;
      case 'paw':
      case 'coil':
        if(t===1){
          this.start=m.x;
          this.end=clamp(x+m.facing*1.25);
          if(this.phase==='paw'){
            this.end=m.facing===1?right:left;
            this.enter('rush',Math.max(.5,Math.abs(this.end-m.x)/(fast?14:12)),'shovelDirt');
          }else this.enter('snap',fast ? .53 : .68,'hookFire');
        }
        break;
      case 'snap':case 'rush':
        m.x=this.start+(this.end-this.start)*(this.phase==='rush' ? t : smooth(t));
        if(t===1)recover(this.phase==='snap'?'bloom':'lift');
        break;
      case 'bloom':
        face();
        if(t===1){
          // Venom leaves the fangs on a ballistic arc. Its target never tracks.
          const mouth=m.x+m.facing*1.62,flight=fast ? .93 : 1.12;
          this.shots.push({x:mouth,y:2.35,vx:(x-mouth)/flight,vy:8.5*flight-2.35/flight,spent:false});
          this.remaining--;
          this.enter('spit',this.remaining ? .42 : flight+.1,'hookFire');
        }
        break;
      case 'spit':
        if(t===1){
          if(this.remaining)this.enter('bloom',fast ? .41 : .62,'waterExit');
          else recover('coil');
        }
        break;
      case 'rest':
        if(t===1)prepare();
        break;
    }
  }
  contact(m:PatrolMonster,x:number,feet:number,top:number){
    const floor=m.spawnPoint.y;
    for(const s of this.shots){
      if(!s.spent && Math.abs(s.x-x)<.59 && feet<floor+s.y+.26 && top>floor+s.y-.26){
        s.spent=true;
        return {cause:this.kind==='scarab'?'spark' as const:'seed' as const,away:Math.sign(s.vx)||m.facing};
      }
    }
    if(this.spent)return;
    const dx=(x-m.x)*m.facing;
    if(this.phase==='snap' && dx>0 && dx<2.05 && top>floor+1.32 && feet<floor+1.85){
      this.spent=true;
      return {cause:'bite' as const,away:m.facing};
    }
    if((this.phase==='plunge' && this.progress>.7 || this.phase==='rush') &&
      dx>-.94 && dx<1.46 && feet<m.y+(this.phase==='rush' ? 1.05 : 1.46) && top>m.y+.06){
      this.spent=true;
      return {cause:'horn' as const,away:Math.sign(x-m.x)||m.facing};
    }
  }
}
