import type {Cave} from './cave.ts';
import {CHUNK_SIZE,type Edge} from './contour.ts';

// Contour edges are clockwise around rock. Following them in order keeps
// the belly against the same surface through both inside and outside turns.
export class SurfaceCrawl {
  angle=0;
  private edge?:Edge;
  private revision=-1;
  private along=0;

  private attach(cave:Cave,x:number,y:number,joining:boolean) {
    const chunks=cave.chunks;
    this.edge=undefined;
    this.revision=cave.revision;
    let best=joining ? .001 : .42;
    for(let cy=Math.floor((y-1.5)/CHUNK_SIZE);cy<=Math.floor(y/CHUNK_SIZE);cy++){
      for(let cx=Math.floor((x-1.5)/CHUNK_SIZE);cx<=Math.floor(x/CHUNK_SIZE);cx++){
        if(cx<0 || cx>=cave.columns || cy<0)continue;
        const chunk=chunks.get(cx+cy*cave.columns);
        if(!chunk)continue;
        for(const edge of chunk.edges){
          const [a,b]=edge;
          if(Math.abs(x-a.x)>1.5 || Math.abs(y-a.y)>1.5)continue;
          if(joining && (a.x!==x || a.y!==y))continue;
          const dx=b.x-a.x,dy=b.y-a.y;
          const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
          const distance=Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
          if(distance>=best)continue;
          best=distance;
          this.edge=edge;
          this.along=t*Math.hypot(dx,dy);
        }
      }
    }
    return this.edge;
  }

  advance(cave:Cave,center:{x:number;y:number},radius:number,travel:number) {
    const free=!this.edge;
    if(free || this.revision!==cave.revision) {
      // Reacquire the foot after excavation. If its support disappeared,
      // let normal gravity take over until the next landing.
      if(!this.attach(cave,center.x+radius*Math.sin(this.angle),center.y-radius*Math.cos(this.angle),false)){
        this.angle=0;
        return;
      }
    }
    this.along+=travel;
    while(this.edge){
      const [a,b]=this.edge,dx=b.x-a.x,dy=b.y-a.y;
      const length=Math.hypot(dx,dy);
      if(this.along>=length) {
        const remainder=this.along-length;
        if(!this.attach(cave,b.x,b.y,true))return;
        this.along=remainder;
        continue;
      }
      const heading=Math.atan2(dy,dx),turn=heading-this.angle;
      this.angle=free ? heading : this.angle+Math.atan2(Math.sin(turn),Math.cos(turn))*.23;
      if(Math.abs(this.angle)>Math.PI)this.angle-=Math.sign(this.angle)*2*Math.PI;
      return {x:a.x+dx*this.along/length-radius*Math.sin(this.angle),
        y:a.y+dy*this.along/length+radius*Math.cos(this.angle)};
    }
  }
}
