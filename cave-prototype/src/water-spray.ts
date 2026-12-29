import type {Game} from './game.ts';
import type {FluidPatch} from './fluid-surface.ts';
import {falls as iceFalls} from './alpine-pass.ts';
import {falls as caveFalls} from './deep-world.ts';
import {falls as channel} from './island-trial.ts';
import {jungleFalls} from './river-trial.ts';

// Return the impact position across the helmet, including glancing hits at the edge.
export function sprayContact(game:Pick<Game,'river'|'alpine'|'island'|'expedition'>,
    streams:readonly FluidPatch[],x:number,y:number){
  function hit(left:number,right:number){
    const u=Math.max(left,Math.min(x,right));
    if(Math.abs(x-u)<=.29)return u;
  }
  if(game.river)for(const f of jungleFalls[game.river.id] ?? []){
    if(y>=f.pool && y<f.top){
      const u=hit(f.x-f.width/2+.24,f.x+f.width/2-.24);
      if(u!==undefined)return u;
    }
  }
  if(game.alpine?.id===124)for(const f of iceFalls){
    if(y>=f.bottom && y<f.top+.55 && game.alpine.frozenSeconds(f)<=0){
      const u=hit(f.x-.85,f.x+1.05);
      if(u!==undefined)return u;
    }
  }
  if(game.expedition)for(const f of caveFalls){
    if(y>=f.bottom && y<f.top+1){
      const u=hit(f.x,f.x+2);
      if(u!==undefined)return u;
    }
  }
  if(game.island?.id===202 && y>=channel.pool && y<channel.top){
    // Match the widening parabolic curtain in channelFalls.
    const drop=(channel.top-y)/(channel.top-channel.pool);
    const u=hit(channel.lip,channel.lip+.35+7.6*Math.sqrt(drop));
    if(u!==undefined)return u;
  }
  // Drainage uses the same clipped faces and narrowing as the water shader.
  for(const {face,fall} of streams){
    if(!fall || Math.abs(face[0].x-x)>1)continue;
    let left=Infinity,right=-Infinity;
    for(let i=0;i<face.length;i++){
      const a=face[i],b=face[(i+1)%face.length];
      if((a.y>y)===(b.y>y))continue;
      const u=a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
      left=Math.min(left,u);right=Math.max(right,u);
    }
    if(left>=right)continue;
    const center=Math.floor((left+right)/2)+.5,radius=(1+13*Math.sqrt(fall))/22;
    const a=Math.max(left,center-radius),b=Math.min(right,center+radius);
    if(a<=b){
      const u=hit(a,b);
      if(u!==undefined)return u;
    }
  }
}
