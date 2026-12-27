import {Material as M} from './generator.ts';
import {lowerWalk,type Crossing} from './mine-crossings.ts';
import type {caps} from './mine-depths.ts';
import type {MinePools} from './mine-pools.ts';
import {patrol} from './enemy-catalog.ts';

// Even crossings have a vacant flank opposite the regular cavern. Heights
// are relative to the lower walk. Keep the previous fault above the roof
// and the next ore pocket and guardian shell below the approach.
const regions=[
  {name:'Cascade Lakes',hint:'The falls feed a second lake. Swim under the ice.'},
  {name:'Drowned Gardens',hint:'Flood the violet caps to clear the spores.'},
  {name:'Steam Rift',hint:'Break the clay under the spring to cool the lava.'}
] as const;

export function ecosystem(c:Crossing,center:number,surface:number,pools:MinePools,roll:(n:number)=>number){
  const index=c.index/2-2;
  // Shuffle the first two habitats of each later trio together. The
  // volcanic finale keeps two identical regions from meeting at a seam.
  const slot=index%3;
  const kind=index>=3 && slot<2 && roll(0)<.5 ? 1-slot : slot;
  const start=50+Math.floor(roll(1)*6),width=112+Math.floor(roll(2)*5)-start;
  const spill=20+Math.floor(roll(3)*7),phase=roll(4)*Math.PI*2;
  const side=-c.side,x=(u:number)=>center+side*(start+u),landing=surface-c.d-lowerWalk;
  const mouth=c.seam+4-start;
  const left=Math.min(x(0),x(width)),right=Math.max(x(0),x(width));
  const flow={left:left-2,right:right+2,bottom:landing-15,top:landing+18,pools};
  const fin=Math.floor((spill+width-5)/2)+Math.floor(roll(5)*7)-3;
  const native=index<3 || roll(6)<.6;
  return {...regions[kind],kind,d:c.d,x,side,start,width,spill,phase,fin,landing,mouth,flow,tail:c.tail,native};
}
export type Ecosystem=ReturnType<typeof ecosystem>;
type Put=(x:number,y:number,rock:number,gold?:number,water?:number,lava?:number)=>void;

// Separate the banks from the inclines so changes in lake depth don't
// move the sill, the supply ledge or the clay holding the spring back.
function bed(e:Ecosystem,u:number){
  const {kind,spill:s,phase:p,width:w}=e;
  const wave=Math.sin(u*.39+p)+.6*Math.cos(u*.84-p);
  if(u>=w-6)return 0;
  if(u<0)return u>-19 ? Math.round(wave*.8) : 0;
  if(kind===0){
    if(u<5)return 0;
    if(u<s)return -Math.max(1,Math.round(6*Math.sin(Math.PI*(u-4)/(s-3))+wave));
    if(u===s)return -2;
    if(Math.abs(u-e.fin)<=3)return -11;
    const bank=Math.min(u-s,w-6-u);
    return -Math.min(12,2+bank*2,Math.round(10+2*wave));
  }
  if(kind===1){
    if(u<5)return Math.min(3,u);
    if(u<s)return -Math.max(1,Math.round(3+wave));
    if(u===s)return 3;
    if(u<w-14){
      // An unbroken channel carries water beneath both overhangs.
      return (u-s)%11<=4 ? -3 : Math.min(-3,Math.round(-3.3+wave));
    }
    return Math.max(0,Math.round(2+wave));
  }
  if(u<s-14)return Math.max(0,Math.round((u/(s-14))**2*6+.65*wave));
  if(u<s-7)return Math.round(1.3*Math.sin(u*.31)+.5*wave);
  if(u>=w-10)return 1;
  const bank=Math.min(u-s+8,w-10-u);
  return -Math.min(2*bank,Math.round(7+1.6*wave));
}

// Raised roots form a second, dry route above the spore beds.
function canopy(e:Ecosystem,u:number){
  return 4+Math.round(1.4*Math.sin(e.phase+u*.19));
}
function gap(e:Ecosystem,u:number){
  return Math.abs(u-e.spill-11)<=2;
}
export function gardenCaps(e:Ecosystem){
  const plants:ReturnType<typeof caps>=[];
  if(e.kind===1)for(let u=e.spill+1;u<e.width-14;u++){
    const root=(u-e.spill)%11;
    const toxic=root>=2 && root<=4 && u-e.spill<22;
    plants.push({x:e.x(u)+.5,y:e.landing+bed(e,u),toxic,size:toxic ? 1.65 : root===8 ? 3.8 : .85});
    if(!gap(e,u) && root%3===1)plants.push({x:e.x(u)+.5,y:e.landing+canopy(e,u)+1,toxic:false,size:1.65});
  }
  return plants;
}

export function resident(e:Ecosystem,native=e.native){
  if(native){
    if(e.kind===0)return patrol('rimebell',e.x(Math.floor((e.spill+4)/2))+.5,e.landing-4,3);
    if(e.kind===1)return patrol('capling',e.x(e.spill+4)+.5,e.landing+canopy(e,e.spill+4)+1,3);
    return patrol('cinderRay',e.x(e.spill+13)+.5,e.landing,2.7);
  }
  if(e.kind===0)return patrol('wispToad',e.x(2)+.5,e.landing,2);
  if(e.kind===1)return patrol('graveSnail',e.x(e.spill+4)+.5,e.landing+canopy(e,e.spill+4)+1,3);
  return patrol('lavaFly',e.x(e.spill+13)+.5,e.landing,2);
}

export function carveEcosystem(e:Ecosystem,put:Put){
  const {kind,x,landing,width:w,spill:s,phase:p}=e;
  const stone=kind===0 ? M.Ice : kind===1 ? M.Dirt : M.Obsidian;
  for(let u=e.mouth;u<=w;u++){
    const ripple=Math.sin(.45*u+p)+.55*Math.cos(.87*u-p);
    const floor=u+e.start<=e.tail ? 0 : bed(e,u);
    if(u<0){
      // Run under the closed crossing seam, keeping its entire spine.
      const height=u+e.start<=e.tail ? 3 : Math.max(3,4+Math.round(1.5*ripple));
      put(x(u),landing+floor-1,M.Stone);
      for(let h=floor;h<floor+height;h++)put(x(u),landing+h,M.Air);
      if(u+e.start>e.tail)put(x(u),landing+floor+height,stone);
      continue;
    }
    const dome=Math.max(0,Math.sin(Math.PI*u/w));
    const roof=Math.min(15,Math.max(floor+5,Math.round(6+7*dome+2*ripple),
      kind===2 && u>=s-14 && u<=s+2 ? 13 : kind===1 && u>=s && u<=w-14 ? 10 : 0));
    const base=Math.min(floor,bed(e,u-1),bed(e,u+1))-2;
    for(let h=base;h<=roof+1;h++){
      let m:number=h<floor || h>=roof || u===w ? stone : M.Air;
      let wet=0,hot=0,gold=0;
      if(h===floor-1 && u===w-3)m=M.Bedrock;
      if(!m && kind===0){
        // Water spills naturally over the low lip, then settles. A fin
        // separates the deeper lake into two air bells with a swim beneath.
        const fin=Math.abs(u-e.fin);
        if(fin<=1+Math.floor(Math.max(0,h+3)/4) && h>=-6+fin)m=M.Ice;
        const line=u<s ? -1 : -6;
        if(h<=line)wet=h===line ? .65 : 1;
      }else if(kind===1){
        if(u>=5 && u<s && h>=floor && h<=2)wet=h===2 ? .65 : 1;
        if(u===s && h>=-2 && h<3)m=M.Clay;
        if(u>=s && u<=w-14 && !gap(e,u)){
          const cap=canopy(e,u);
          if(h<=cap && (h>=cap-1 || u===s || u===w-14) && h>=floor)m=M.Dirt;
        }
      }else if(kind===2){
        // A spring in the overhanging basalt feeds the central vent.
        // Beyond it, uneven fins provide dry recharge stops.
        if(u>=s-14 && u<=s+3 && h>=4 && h<10){
          const lip=4+Math.max(0,Math.round((Math.abs(u-s)/6)**2+.75*ripple));
          if(u===s-14 || u===s+3 || u===s+2 && h<8 || h<=(u===s ? 4 : lip))
            m=u===s && h===4 ? M.Clay : M.Obsidian;
          else wet=h===9 ? .65 : 1;
        }
        if(u===s-14 && h<4)m=M.Obsidian;
        if(u>=s+6 && u<w-10){
          const ridge=Math.abs((u-s-6)%10-2);
          if(ridge<=2 && h<Math.round(2+Math.sin(u+p))-ridge)m=M.Obsidian;
        }
        if(u>=s-7 && u<w-10 && h>=floor && h<0)hot=h===-1 ? .65 : 1;
      }
      if(m===M.Clay || h===floor-1 && (u===s+4 || u===w-12))gold=8;
      put(x(u),landing+h,m,gold,m ? 0 : wet,m ? 0 : hot);
    }
  }
}
