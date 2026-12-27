import {Material as M} from './generator.ts';
import type {Branch} from './mine-depths.ts';

// Use absolute depths and distance outwards from the shaft. Both ends of
// a passage must agree even if only one of its caverns is currently loaded.
export function chimney(upper:Branch,lower:Branch,surface:number,roll:(stream:number)=>number){
  if(upper.side!==lower.side)return;
  const from=upper.start+upper.width,to=lower.start+lower.width;
  // Leave the nine-column fault stair at the lower end and both world
  // boundary columns intact, even on the widest cavern pair.
  const nearest=Math.max(from+8,to+13);
  if(nearest>110)return;
  const axis=nearest+Math.floor(roll(0)*Math.min(7,111-nearest));
  const top=surface-upper.floor-upper.cache,bottom=surface-lower.floor-lower.cache;
  const plunge=roll(1)<.45,phase=roll(2)*2*Math.PI;
  const steps=Math.ceil((bottom-top)/(plunge ? 7 : 5));
  const ledges=Array.from({length:steps-1},(_,i)=>Math.round(top+(bottom-top)*(i+1)/steps));
  const name=plunge ? 'The Blue Drop' : 'Crystal Stair';
  return {axis,from,to,top,bottom,plunge,phase,ledges,name,side:upper.side,
    upper:upper.name,lower:lower.name,stair:lower.outlet};
}
export type Chimney=NonNullable<ReturnType<typeof chimney>>;

export function carveChimney(c:Chimney,put:(t:number,d:number,m:number,gold?:number,water?:number)=>void){
  const {axis,from,to,top,bottom,plunge,phase,ledges}=c;
  const rock=plunge ? M.Stone : M.Crystal;
  // A scalloped chimney. The dry route overlaps its opposing shelves so
  // there is no straight fall. The wet one leaves a clear central dive.
  for(let d=top-6;d<bottom;d++){
    const h=d-top;
    const left=5+Math.round(Math.sin(.41*h+phase)),right=5+Math.round(Math.cos(.54*h-phase));
    const n=ledges.findIndex(k=>d>=k && d<=k+2);
    const reach=plunge ? -2 : Math.round(Math.sin(n+phase));
    for(let u=-left-1;u<=right+1;u++){
      const bank=u< -left || u>right;
      const roof=h<=-5-Math.round(Math.cos(u*.65+phase));
      // Taper the underside into the wall and leave the tip thin enough
      // to break off. Keep the centre of the dive entirely clear.
      const outward=n%2 ? -u : u;
      const lip=n>=0 && outward>=3*(d-ledges[n])-reach;
      const rich=lip && !bank && n%3!==1 && outward===3 && d===ledges[n];
      put(axis+u,d,bank || roof || lip ? rock : M.Air,rich ? 6 : 0);
    }
  }
  // Line the basin down to the adjacent column to avoid leaks at steep banks.
  const depth=(u:number)=>plunge ? Math.max(0,6-Math.round(u*u*.34+.5*Math.sin(phase+u))) : 0;
  for(let u=-6;u<=6;u++){
    const bed=depth(u),base=Math.max(bed,depth(u-1)-1,depth(u+1)-1);
    for(let h=0;h<bed;h++)put(axis+u,bottom+h,M.Air,0,h ? 1 : .65);
    for(let h=bed;h<=base;h++)put(axis+u,bottom+h,rock,h===bed && bed>=5 ? 12 : 0);
  }
  // Join the two cache lips without covering the existing descent.
  for(const [start,floor,end] of [[from,top,axis-2],[to,bottom,axis-5]]){
    for(let t=start+1;t<=end;t++){
      const height=4+Math.round(Math.sin(.6*t+phase));
      for(let h=1;h<=height;h++)put(t,floor-h,M.Air);
      if(t<axis-6)put(t,floor-height-1,rock);
      if(floor===bottom && c.stair && t>=to+5 && t<=to+6)continue;
      put(t,floor,rock);
    }
  }
}
