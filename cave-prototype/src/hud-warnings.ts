// Stateful per player HUD, never part of a save or a particular game mode.
export class HudWarnings {
  private lastBeat=-Infinity;
  private critical=false;
  private lowFuel=false;
  private lowAir=false;
  private hot=false;
  private nextFuel=0;
  private nextAir=0;
  private nextHeat=0;

  heartbeat(time:number,hearts:number){
    if(hearts<=0 || hearts>1){this.lastBeat=-Infinity;this.critical=false;return false;}
    const critical=hearts<=.5,urgent=critical && !this.critical;
    this.critical=critical;
    if(!urgent && time-this.lastBeat<(critical ? 2.8 : 5))return false;
    this.lastBeat=time;
    return true;
  }

  update(time:number,lowFuel:boolean,lowAir:boolean,hot:boolean){
    const fuel=lowFuel && !this.lowFuel && time>=this.nextFuel;
    const air=lowAir && !this.lowAir && time>=this.nextAir;
    const heat=hot && !this.hot && time>=this.nextHeat;
    if(fuel)this.nextFuel=time+6;
    if(air)this.nextAir=time+6;
    if(heat)this.nextHeat=time+6;
    this.lowFuel=lowFuel;
    this.lowAir=lowAir;
    this.hot=hot;
    return {fuel,air,heat};
  }
}
