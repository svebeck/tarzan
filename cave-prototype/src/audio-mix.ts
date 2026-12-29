// Distance in tiles. Keep the whole melee range at full volume and retain
// boss warnings even when the fight extends beyond a small screen.
export function combatGain(distance:number,boss:boolean){
  if(distance<=3)return 1;
  const t=Math.min(1,(distance-3)/21);
  const gain=(1-t)**2;
  return boss ? .68+.32*gain : gain;
}

// Gather all the physics ticks in one rendered frame. Gas fronts arrive
// 160 ms apart and lit neighbours follow after about 340 ms.
export class DemolitionMix {
  private impact?:{radius:number;gain:number};
  private fuse?:{gain:number;submerged:boolean};
  private lastBlast=-Infinity;
  private lastFuse=-Infinity;

  ignite(gain:number,submerged:boolean){
    if(gain>(this.fuse?.gain ?? 0))this.fuse={gain,submerged};
  }

  blast(radius:number,gain:number){
    if(gain<=0)return;
    const old=this.impact;
    if(!old || gain>old.gain || gain===old.gain && radius>old.radius)this.impact={radius,gain};
  }

  flush(now:number){
    const {impact,fuse}=this;
    this.impact=this.fuse=undefined;
    const elapsed=now-this.lastBlast;
    if(impact){
      if(elapsed<.22)return;
      this.lastBlast=now;
      const secondary=elapsed<.85;
      return {kind:'blast' as const,secondary,radius:impact.radius,gain:impact.gain*(secondary ? .38 : 1)};
    }
    if(fuse && elapsed>.4 && now-this.lastFuse>.45){
      this.lastFuse=now;
      return {kind:'fuse' as const,...fuse};
    }
  }
}

// A transparent centre with a soft shoulder for simultaneous impacts.
// Web Audio saturates at the ends of the curve for inputs outside [-1,1].
export function peakCurve(){
  const curve=new Float32Array(2049);
  for(let i=0;i<curve.length;i++){
    const x=i/1024-1;
    const over=Math.max(0,Math.abs(x)-.75);
    curve[i]=x-Math.sign(x)*2*over*over;
  }
  return curve;
}

// Music and sustained sounds share the same envelope, but retain their own
// mute controls and underwater filters. The audio clock stops during pause.
export class BackgroundMix {
  readonly music:GainNode;
  readonly ambient:GainNode;
  readonly submerged:GainNode;
  private until=0;
  constructor(context:BaseAudioContext,master:AudioNode,dry:AudioNode,wet:AudioNode){
    this.music=context.createGain();
    this.ambient=context.createGain();
    this.submerged=context.createGain();
    this.music.connect(master);
    this.ambient.connect(dry);
    this.submerged.connect(wet);
  }

  duck(duration:number){
    const now=this.music.context.currentTime;
    if(now+duration<=this.until)return;
    this.until=now+duration;
    for(const bus of [this.music,this.ambient,this.submerged]){
      const gain=bus.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(.64,now,.018);
      gain.setTargetAtTime(1,this.until,.15);
    }
  }

  reset(){
    const now=this.music.context.currentTime;
    this.until=0;
    for(const bus of [this.music,this.ambient,this.submerged]){
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(1,now,.04);
    }
  }
}
