import {seams as gates} from './mining-requirements.ts';
import {Material as M} from './generator.ts';

// A fold lives halfway between two ore pockets. Heights are relative to its
// upper walk. Even the tall end of a gallery clears the guardian floor above.
export const firstFold=25,foldGap=42,lowerWalk=7;
const places=['Timber drift','Drowned arch','Glowcap grotto','Ember steps','Crystal choir','Buried shrine'] as const;

export function crossing(index:number,zone:number,random:(stream:number)=>number){
  const d=firstFold+index*foldGap;
  const side=random(0)<.5 ? -1 : 1;
  const turn=index===0 ? 14+Math.floor(random(1)*4) : 21+Math.floor(random(1)*Math.min(28,index*4+4));
  const tail=index===0 ? 19 : 21+Math.floor(random(2)*29);
  const gate=index===0 ? undefined : gates[d<109 ? 0 : d<277 ? 1 : d<529 ? 2 : 3];
  const seam=8+Math.floor(random(3)*5);
  const kind=index<6 ? index : (zone+index+Math.floor(random(4)*3))%6;
  const pool=5+Math.floor(random(5)*Math.max(1,turn-17));
  const span=kind===1 ? 7 : 6;
  return {d,side,turn,tail,gate,seam,kind,pool,span,name:places[kind],index,phase:random(6)*6.28};
}
export type Crossing=ReturnType<typeof crossing>;

function profile(c:Crossing,t:number){
  return Math.sin(t*.44+c.phase)+.55*Math.cos(t*.81-c.phase);
}
export function seamThickness(c:Crossing,t:number){
  return profile(c,t)>.65 ? 4 : 3;
}

// Cart stops need a level footing. Derive it from the original profile
// so mining a tile later can't shuffle a track or move its parked cart.
export function lowerDip(c:Crossing,t:number){
  return t>=5 && t<c.turn-3 && c.index>0 && Math.sin(t*.35+c.phase)<-.4;
}

// The long route can always be retraced with the starter pack. The opposite
// arm ends above a short drillable seam. Nothing checks route completion.
export function carveCrossing(c:Crossing,put:(t:number,h:number,m:number,gold?:number,liquid?:number)=>void){
  const {kind,index,phase,turn,tail,seam,gate,pool,span}=c;
  const water=kind===1,hot=kind===3,wet=water || hot;
  const rock=[M.Clay,M.Ice,M.Stone,M.Obsidian,M.Crystal,M.Foundation][kind];
  const reach=gate ? seam+3 : 4;
  for(let t=-tail;t<=turn+11;t++){
    const wave=profile(c,t);
    const shaft=t>=turn && t<turn+3;
    const bank=wet && t>=pool && t<pool+span;
    const approach=t>=3 && t<turn-7;
    // Broad crystal steps, scalloped grottoes and raised masonry bays
    // change the silhouette and footing even on dry crossings.
    const edge=wet && (t===pool-1 || t===pool+span);
    const terrace=kind===4 ? Math.round(1+Math.sin(phase+t*.46)) :
      kind===5 ? Number(t%9>=5) : Number(index>0 && wave>.68);
    const rim=edge ? 1 : approach && !bank ? terrace : 0;
    const height=Math.min(4,3+Number(wave>0 || rim>0 || kind===2));
    // A rounded sill under the drop breaks the fall before the lower walk.
    // Even an unpowered run off the lip should be safe.
    const bottom=shaft ? -5 : t===turn-1 || t===turn+3 ? -6 :
      lowerDip(c,t) ? -8 : -7;
    const under=Math.abs(t)>4 && t<turn-2 && !bank ? -seamThickness(c,t) : -3;
    const shortcut=gate && t>=-seam-1 && t<=-seam+1;
    // Keep an irregular, solid spine right across the old vertical dig.
    // Outside the hollow walks its far edge tapers into unworked rock.
    if(t<turn){
      for(let h=under;h<0;h++){
        if(t<-tail+3 && h<-1 && t+tail<-h-1)continue;
        put(t,h,shortcut ? gate.material : M.Bedrock,shortcut && h===-1 ? 3+Math.min(10,index) : 0);
      }
    }
    if(t< -reach)continue;
    if(shaft){
      for(let h=-lowerWalk-1;h<height;h++)put(t,h,h<bottom ? rock : M.Air);
    }else if(t<turn){
      for(let h=0;h<height;h++)put(t,h,h<rim ? rock : M.Air);
      // The flooded arch has a short submerged passage with air at both
      // ends. The hot route has a dry island and room for two timed hops.
      if(bank){
        const u=t-pool,arch=water && u>=2 && u<=4;
        for(let h=-2;h<0;h++)put(t,h,hot && u===3 ? M.Bedrock : M.Air,0,hot ? (u===3 ? 0 : -1) : 1);
        if(arch)for(let h=0;h<=4;h++)put(t,h,M.Bedrock);
        else if(hot && u===3)put(t,0,M.Bedrock);
        else put(t,0,M.Air,0,hot ? -.48 : .58);
      }
      if(t>3 && t<turn-6 && !(water && bank)){
        for(let h=height;h<=4;h++)put(t,h,rock);
      }
    }
    if(!shaft){
      // A low return tunnel widens at both ends. Leave the central
      // shaft and the footing of the first lift intact.
      const ceiling=t>=turn+3 ? (kind===5 ? -1 : -2) : under;
      for(let h=bottom;h<ceiling;h++)put(t,h,M.Air);
      if(t>turn+3)put(t,ceiling,rock);
    }
    if(!shaft && (t>2 || t< -5)){
      for(let h=Math.min(-lowerWalk-1,bottom-1);h<bottom;h++)put(t,h,t>turn+2 ? M.Bedrock : rock);
    }
    if(t===turn-2 || t===turn-1){
      put(t,-1,M.Air);
      put(t,3,rock,2+Math.min(index,8));
    }
    // Treasure behind a short face, away from the through route.
    if(t>=turn+9){
      for(let h=-7;h<=-3;h++)put(t,h,rock,h===-6 ? 4+Math.min(9,index) : 0);
    }
  }
}
