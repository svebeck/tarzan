import {depth} from './world-depth.ts';

import {vaultBeats} from './heartbeat.ts';
export const homeReply=2.65;
export const homeBeats=vaultBeats.map(offset=>homeReply+offset);
export const floorY=depth+98;
export const shaftX=151;

// Three approaching footfalls give the family time to react before the
// ground fails. Keep the camera on the child through the call for help.
export const stomps=[.84,1.66,2.4] as const;
export const helpAt=stomps[2]+.12;
export const morningReply=helpAt+1.02;
export const tremors=[morningReply,morningReply+1.3,morningReply+2.84] as const;
export const collapseAt=tremors[2]+.08;
export const titleAt=collapseAt+1.74;
export const walkAt=titleAt+1.31;
export const morningEnd=walkAt+2.15;

function shake(t:number,length:number,i:number){
  if(t<0 || t>=length)return 0;
  const wave=Math.sin(t*46+i)+.47*Math.sin(t*78)+.25*Math.sin(t*119);
  return wave*(1-t/length)**2;
}

export function shudder(age:number){
  return vaultBeats.reduce<number>((sum,at,i)=>sum+.7*shake(age-at,.48,i),0);
}

const stompStrength=[.4,.51,.73] as const;
const tremorStrength=[.79,1,1.35] as const;

export function morningShake(t:number){
  let strength=0;
  for(let i=0;i<stomps.length;i++)
    strength+=stompStrength[i]*shake(t-stomps[i],.65+.05*i,i);
  for(let i=0;i<tremors.length;i++)
    strength+=tremorStrength[i]*shake(t-tremors[i],.93+.34*i,i);
  return strength;
}

// A small break in the facing under the hearth spreads out along the
// buried gallery. Lower clods lose support first. Depth is below the turf.
export function dirtRelease(x:number,depth:number,variation:number){
  const reach=Math.abs(x-142.6)+.52*Math.abs(depth-3.75);
  const stage=reach<1.95 ? 0 : reach<5.4 ? 1 : 2;
  const distance=stage===2 ? Math.abs(x-shaftX) : reach;
  return tremors[stage]+.08+Math.min(.47,distance*.046)+
    Math.max(0,5-depth)*.065+variation*.24;
}

export function ease(t:number,from:number,to:number){
  const u=Math.max(0,Math.min(1,(t-from)/(to-from)));
  return u*u*(3-2*u);
}

export function mineReveal(t:number,pan:boolean,vertical=false){
  if(!pan)return Number(t>=collapseAt-.82 && t<walkAt);
  return ease(t,morningReply+(vertical ? .12 : 1.12),collapseAt-.12)*
    (1-ease(t,titleAt+(vertical ? .32 : .41),walkAt+(vertical ? .46 : .5)));
}

export function morningCamera(t:number,x:number,halfWidth:number,pan:boolean){
  const reveal=mineReveal(t,pan);
  const follow=ease(t,titleAt+.54,walkAt+.64);
  const start=142.25+(x+1-142.25)*follow;
  const mine=shaftX-Math.min(4.5,halfWidth*.35);
  return start+(mine-start)*reveal;
}

// Use ordinary movement and pickup collision, including the normal
// equipment reveal. Stop as soon as the hero touches the shovel.
export function morningWalk(t:number,x:number,hasShovel:boolean){
  return t>=walkAt && t<morningEnd && !hasShovel && x<146 ? .69 : 0;
}
