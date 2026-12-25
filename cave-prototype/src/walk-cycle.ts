export class WalkCycle {
  private lastX:number|undefined;
  private phase=0;
  private armPhase=0;
  private direction=1;
  private weight=0;
  private stride=1.28;
  private lift=.20;
  private run=0;
  private planted=.56;

  get torsoBob() { return .025*(1-Math.cos(4*Math.PI*this.phase))*this.weight; }
  get strideSwing() { return Math.cos(2*Math.PI*this.phase)*this.weight*this.direction; }
  get armSwing() { return Math.cos(2*Math.PI*this.armPhase)*this.weight*this.direction; }
  get hipInset() { return .11*this.weight; }

  // The near hand leads when the far boot lands. Keep the tool in front
  // of the body and let the heavier wrist follow its own slower beat.
  travelPose(facing:number,hasTool:boolean,crouch:number) {
    const swing=Math.round(this.strideSwing*(2+this.run-crouch));
    const carry=this.armSwing>.35 || crouch>.5 ? 3 : 4;
    const lean=Math.round(this.run*this.weight)*this.direction*facing;
    return {
      near:swing,far:hasTool ? carry : -swing,
      torsoX:lean,headX:lean,headY:-Math.abs(lean),
      lanternX:Math.round(-this.strideSwing)
    };
  }

  reset() {
    this.lastX=undefined;
    this.phase=0;
    this.armPhase=0;
    this.weight=0;
    this.run=0;
    this.planted=.56;
  }

  update(x:number,speed:number,dt:number,crouch:number,slope:number,armRate=1) {
    const dx=x-(this.lastX ?? x);
    this.lastX=x;
    const direction=Math.sign(dx || speed) || this.direction;
    if(direction!==this.direction) {
      // Reverse through the same foot positions when the miner turns around.
      this.phase=(this.planted-this.phase+1)%1;
      this.armPhase=(1.5-this.armPhase)%1;
      this.direction=direction;
    }
    // At full tilt give the feet room to extend instead of speeding up
    // the short walking loop. This never changes the player's velocity.
    const speedBlend=Math.min(1,Math.max(0,(Math.abs(speed)-4)/2.2));
    this.run=speedBlend*speedBlend*(3-2*speedBlend)*(1-crouch);
    // Walking has overlapping contacts. Running has a brief airborne phase.
    this.planted=.56-.14*this.run;
    this.stride=(1.28+.54*this.run-.42*crouch)/(1+.65*Math.abs(slope));
    this.lift=.20+.06*this.run-.09*crouch;
    const advance=Math.abs(dx)/this.stride;
    this.phase=(this.phase+advance)%1;
    this.armPhase=armRate===1 ? this.phase : (this.armPhase+advance*armRate)%1;
    const target=Math.min(1,Math.abs(speed)/1.4);
    this.weight+=(target-this.weight)*Math.min(1,dt*12);
  }

  foot(index:number) {
    const phase=(this.phase+index*.5)%1;
    const swing=Math.max(0,(phase-this.planted)/(1-this.planted));
    // While planted, the sole moves back relative to the hip by exactly the
    // distance the body moves forward. Ease the next step from that contact.
    const advance=swing*swing*(3-2*swing);
    const offset=(this.planted*.5-phase+advance)*this.stride*this.direction*this.weight;
    return {
      x:(index ? 1 : -1)*(.14-this.hipInset)+offset,
      planted:phase<=this.planted,
      lift:Math.sin(Math.PI*swing)*this.lift*this.weight,
      pitch:-this.direction*Math.sin(2*Math.PI*swing)*.38*this.weight
    };
  }
}
