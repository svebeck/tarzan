import { MathUtils } from 'three';

const {lerp,smoothstep}=MathUtils;
const WINDUP=3, FOLLOW_THROUGH=10;
export const STRIKE_TICK=7;
export const SWING_TICKS=14;

// Keep angles unwrapped. A high strike winds up behind the miner's back
// and sweeps over the helmet, even when the start angle passes pi.
function arc(tick:number,strike:number,rest:number,up:number,blocked:boolean) {
  const raised=2.98+.45*up-.58*Math.max(0,-Math.sin(strike));
  if(tick<WINDUP) return lerp(rest,raised,smoothstep(tick,0,WINDUP));
  if(tick<STRIKE_TICK) {
    const t=(tick-WINDUP)/(STRIKE_TICK-WINDUP);
    return lerp(raised,strike,t*(.32+.68*t));
  }
  if(blocked) {
    const rebound=lerp(strike,strike+.82,smoothstep(tick,STRIKE_TICK,9));
    return lerp(rebound,rest,smoothstep(tick,9,SWING_TICKS));
  }
  const finish=strike-.53-.47*up;
  if(tick<FOLLOW_THROUGH) {
    const t=(FOLLOW_THROUGH-tick)/(FOLLOW_THROUGH-STRIKE_TICK);
    return lerp(finish,strike,t*t);
  }
  return lerp(finish,rest,smoothstep(tick,FOLLOW_THROUGH,SWING_TICKS));
}

export function toolSwing(tick:number,strike:number,rest:number,blocked:boolean) {
  const up=Math.max(0,Math.sin(strike));
  const windup=smoothstep(tick,0,WINDUP)*(1-smoothstep(tick,WINDUP,STRIKE_TICK));
  const drive=smoothstep(tick,WINDUP,STRIKE_TICK)*(1-smoothstep(tick,8,SWING_TICKS));
  const active=windup+drive;
  const angle=arc(tick,strike,rest,up,blocked);
  // Sample the blade's path, stopping the trail at contact on a parry.
  const end=blocked ? STRIKE_TICK : FOLLOW_THROUGH;
  const lead=Math.min(tick,end);
  const tail=Math.min(lead,Math.max(WINDUP,tick-3.5));
  return {
    angle,windup,drive,up,active,
    lift:active*(.035+.19*Math.max(0,Math.sin(angle)))+.12*up*windup,
    size:1+.16*smoothstep(tick,2,6)*(1-smoothstep(tick,9,SWING_TICKS)),
    lead:arc(lead,strike,rest,up,blocked)-angle,
    tail:arc(tail,strike,rest,up,blocked)-angle,
    opacity:.85*smoothstep(tick,WINDUP,5.5)*(1-smoothstep(tick,end-1,end+1.5))
  };
}
