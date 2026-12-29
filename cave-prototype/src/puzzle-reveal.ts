// A cutaway owns the camera for a fixed number of physics ticks. The caller
// advances only the visible mechanism, never enemies, oxygen or the player.
type Point={x:number;y:number};
export type RevealKind='crate'|'drain'|'result'|'wharf';
type Shot=Point & {kind:RevealKind;tick:number;travel:number;hold:number};

// A bouncing crate or a wave rocking a floating gate is still one activation.
// Rearm only after the gate actually closes.
export class GateFeedback {
  private framed=false;
  private cleared=false;
  update(lift:number,loaded:boolean,clearance=1){
    if(lift<=0){
      this.framed=this.cleared=false;
      return;
    }
    if(!loaded)return;
    if(lift>=clearance && !this.cleared){
      this.framed=this.cleared=true;
      return 'solved';
    }
    if(!this.framed){
      this.framed=true;
      return 'preview';
    }
  }
}

export class PuzzleReveal {
  current?:Shot;
  private readonly seen=new Set<string>();

  reset(){
    this.current=undefined;
    this.seen.clear();
  }

  // Use world-space viewport bounds, including the space occupied by the HUD.
  start(id:string,target:Point,kind:RevealKind,center:Point,halfWidth:number,halfHeight:number){
    if(this.current || (Math.abs(target.x-center.x)<halfWidth-1.2 &&
      Math.abs(target.y-center.y)<halfHeight-2))return false;
    const repeat=this.seen.has(id);
    this.seen.add(id);
    this.current={x:target.x,y:target.y,kind,tick:0,travel:repeat?23:46,hold:repeat?32:52};
    return true;
  }

  weight(pans:boolean){
    if(!this.current)return 0;
    const {tick,travel,hold}=this.current;
    const t=Math.min(1,tick/travel,(2*travel+hold-tick)/travel);
    return pans ? t*t*(3-2*t) : Number(t>=.5);
  }

  step(){
    const shot=this.current!;
    if(++shot.tick>=shot.travel*2+shot.hold)this.current=undefined;
    return shot;
  }
}
