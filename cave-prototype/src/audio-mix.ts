// Distance in tiles. Keep the whole melee range at full volume and retain
// boss warnings even when the fight extends beyond a small screen.
export function combatGain(distance:number,boss:boolean){
  if(distance<=3)return 1;
  const t=Math.min(1,(distance-3)/21);
  const gain=(1-t)**2;
  return boss ? .68+.32*gain : gain;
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
