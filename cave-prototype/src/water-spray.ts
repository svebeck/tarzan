import {basinSheet} from './cave-trials.ts';
import type {Game} from './game.ts';
import {fluidPatches,sluicePatches,streamRadius,type Drop,type FluidPatch} from './fluid-surface.ts';
import {falls as iceFalls} from './alpine-pass.ts';
import {falls as caveFalls} from './deep-world.ts';
import {falls as channel} from './island-trial.ts';
import {jungleFalls} from './river-trial.ts';

type Scene=Pick<Game,'river'|'alpine'|'island'|'expedition'|'trial'>;
const jungle=new Map(Object.entries(jungleFalls).map(([id,falls])=>[Number(id),falls!.map(f=>({
  x:f.x,half:f.width/2-.24,top:f.top,bottom:f.pool,power:f.width>5 ? .24 : .46,landed:true
}))]));
const ice=iceFalls.map(f=>({x:f.x+.1,half:.95,top:f.top+.55,bottom:f.bottom,power:.62,landed:true}));
const deep=caveFalls.map(f=>({x:f.x+1,half:1,top:f.top+1,bottom:f.bottom,power:1,landed:true}));
const channelWidth=.35+7.6;
const plunge=[{x:channel.lip+channelWidth/2,half:channelWidth/2,top:channel.top,bottom:channel.pool,power:.8,landed:true,arc:true}];

// Only physical outlets belong here. Painted background water never interacts.
export function activeFalls(game:Scene):readonly Drop[]{
  if(game.trial?.basinFlow)return [basinSheet(game.trial)];
  if(game.river)return jungle.get(game.river.id) ?? [];
  const alpine=game.alpine;
  if(alpine?.id===124)return ice.filter((_,i)=>alpine.frozenSeconds(iceFalls[i])<=0);
  if(game.expedition)return deep;
  if(game.island?.id===202)return plunge;
  return [];
}

function rightEdge(f:Drop,y:number){
  return f.arc ? channel.lip+.35+7.6*Math.sqrt((f.top-y)/(f.top-f.bottom)) : f.x+f.half;
}

export function landingLevel(f:Drop,x:number,y:number){
  const dx=Math.max(0,Math.abs(x-f.x)-f.half);
  return f.landed ? Math.max(0,1-Math.hypot(dx,f.bottom-y)/10) : 0;
}

// The landing is louder than the lip. Take the strongest audible strand,
// so three neighbouring slats never triple the volume.
export function rushLevel(drops:readonly Drop[],x:number,y:number){
  let level=0;
  for(const f of drops){
    const row=Math.min(f.top,Math.max(y,f.bottom));
    const dx=Math.max(0,f.x-f.half-x,x-rightEdge(f,row));
    const rush=.54*Math.max(0,1-Math.hypot(dx,row-y)/14);
    const impact=.4*landingLevel(f,x,y);
    level=Math.max(level,(rush+impact)*f.power);
  }
  return level;
}

export function fallingStreams(patches:readonly FluidPatch[]){
  const drops=new Set<Drop>();
  for(const p of patches)if(p.drop)drops.add(p.drop);
  return [...drops];
}

function contact(sources:readonly Drop[],streams:readonly FluidPatch[],x:number,y:number){
  for(const f of sources){
    if(y<f.bottom || y>=f.top)continue;
    const u=Math.max(f.x-f.half,Math.min(x,rightEdge(f,y)));
    if(Math.abs(x-u)<=.29)return {x:u,drop:f};
  }
  // Match the clipped faces, including glancing hits across the helmet.
  for(const {face,fall,drop} of streams){
    if(!drop || Math.abs(drop.x-x)>.8 || y<drop.bottom || y>=drop.top)continue;
    let left=Infinity,right=-Infinity;
    for(let i=0;i<face.length;i++){
      const a=face[i],b=face[(i+1)%face.length];
      if((a.y>y)===(b.y>y))continue;
      const u=a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
      left=Math.min(left,u);right=Math.max(right,u);
    }
    const half=fall ? streamRadius(Math.max(fall,Math.min(.9,fall*12)*(1-2*(drop.top-y)))) : drop.half;
    const a=Math.max(left,drop.x-half),b=Math.min(right,drop.x+half);
    const u=Math.max(a,Math.min(x,b));
    if(a<=b && Math.abs(x-u)<=.29)return {x:u,drop};
  }
}

export function sprayContact(game:Scene,streams:readonly FluidPatch[],x:number,y:number){
  return streamContact(game,streams,x,y)?.x;
}

export function streamContact(game:Scene,streams:readonly FluidPatch[],x:number,y:number){
  return contact(activeFalls(game),streams,x,y);
}

// Physics is independent of mesh refresh rate. Query only the columns under
// the helmet, and skip geometry work entirely in dry air and swimming pools.
export function fallAt(game:Pick<Game,keyof Scene|'cave'|'machinery'>,x:number,y:number){
  const outlet=contact(activeFalls(game),[],x,y);
  if(outlet)return outlet.drop;
  const c=game.cave;
  const left=Math.max(c.left,Math.floor(x-.3)),right=Math.min(c.right,Math.floor(x+.3));
  if(y<1 || y>=c.height-1 || left>right)return;
  for(let col=left;col<=right;col++){
    const i=col+Math.floor(y)*c.width;
    if(c.solid[i] || !(c.water[i] || c.water[i+c.width] || c.lava[i]))continue;
    const hot=c.lava[i]>0;
    const mass=hot ? c.lava : c.water;
    if(!hot && c.isWaterAt(col+.5,y))continue;
    const gate=!hot && game.machinery.sluice;
    const patches=gate && gate.used ? sluicePatches(c,gate) :
      fluidPatches(mass,c.solid,c.width,c.height,0,hot,undefined,hot?undefined:c.swamp,{left:col,right:col});
    const hit=contact([],patches,x,y);
    if(hit)return hit.drop;
  }
}

export function fallVelocity(vy:number,drop:Drop,dt:number){
  return Math.min(vy,Math.max(-7,vy-dt*26*drop.power));
}
