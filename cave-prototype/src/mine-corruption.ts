import type {Game} from './game.ts';
import type {Goldshaft} from './goldshaft.ts';
import type {Cave} from './cave.ts';
import {Material as M} from './generator.ts';

type Point={x:number;y:number};
type Eye=Point & {depth:number;tier:number};
const hosts=new Set<number>([M.Stone,M.Clay,M.Gravel,M.Obsidian,M.Crystal,M.Ice]);
const awaken=.9;
export const firstEye=420;

// Like a torch, the influence has to travel through open air. Stop at
// the last clear cell in front of the eye so valuables stay reachable.
export function approach(cave:Cave,p:Point,eye:Point){
  const dx=eye.x-p.x,dy=eye.y-p.y;
  const steps=Math.ceil(Math.hypot(dx,dy)*4);
  let x=Math.floor(p.x),y=Math.floor(p.y);
  for(let j=0;j<=steps;j++){
    const u=Math.floor(p.x+j*dx/steps),v=Math.floor(p.y+j*dy/steps);
    if(u+.5===eye.x && v+.5===eye.y)return {x:x+.5,y:y+.5};
    const i=u+v*cave.width;
    if(cave.solid[i] || cave.water[i]>.1 || cave.lava[i]>.1)return;
    x=u;y=v;
  }
}

export class MineCorruption {
  readonly eyes=new Map<number,Eye>();
  active?:Eye;
  private age=0;
  sheltered=false;
  get opening(){return Math.min(1,this.age/awaken);}
  get awake(){return this.opening===1 ? this.active : undefined;}
  get weightless(){return (this.awake?.tier ?? 0)>=2;}
  get calling(){return this.awake?.tier===3 && this.age>=4;}
  get hint(){
    if(!this.active)return;
    if(this.sheltered)return 'Torchlight keeps the eye shut. Mine it for star quartz.';
    if(this.calling)return 'The eye calls its brood. Light a torch or mine the eye.';
    if(this.weightless)return 'Gravity is weak here. Torchlight shuts the eye.';
    return 'The eye draws in ore. Light a torch or mine it.';
  }

  // Choose one exposed stone per patch on the original, uncut terrain.
  // Patches fit inside the 64-row streaming strips. Removing an eye
  // therefore cannot cause another tile to win on a subsequent visit.
  generate(mine:Goldshaft,raw:Uint8Array|undefined,solid:Uint8Array,width:number,begin:number,end:number,
    roll:(column:number,depth:number)=>number){
    const was=[...this.eyes.values()];
    this.eyes.clear();
    for(const eye of was){
      const y=mine.surface-eye.depth-1;
      if(y<0 || y>=solid.length/width || y>=begin && y<end)continue;
      eye.y=y+.5;
      this.eyes.set(Math.floor(eye.x)+y*width,eye);
    }
    if(this.active && this.eyes.get(Math.floor(this.active.x)+Math.floor(this.active.y)*width)!==this.active)this.clear();
    if(!raw)return;
    const sockets=new Set<number>();
    for(let row=begin;row<end;row+=8){
      const d=mine.surface-row-1;
      if(d<mine.eyesFrom)continue;
      for(let col=0;col<width;col+=12){
        if(roll(col,d)>(d<640 ? .48 : d<840 ? .7 : .93))continue;
        let best=0,cell=-1;
        for(let y=row;y<row+8;y++){
          const depth=mine.surface-y-1;
          if(depth<mine.eyesFrom)continue;
          for(let x=Math.max(3,col);x<Math.min(width-3,col+12);x++){
            const i=x+y*width,j=i-begin*width;
            if(!hosts.has(raw[j]) || mine.pools.reserved[i] || mine.pools.protectedCells[i])continue;
            if(raw[j-1] && raw[j+1] && (y===row || raw[j-width]) && (y===row+7 || raw[j+width]))continue;
            if(mine.stationAtRail(x,y) || mine.arenaTint(x+.5,y))continue;
            const score=roll(x+width,depth);
            if(score>best){best=score;cell=i;}
          }
        }
        if(cell<0)continue;
        sockets.add(cell);
        if(!hosts.has(solid[cell]) || mine.ore[cell])continue;
        const x=cell%width,y=Math.floor(cell/width),depth=mine.surface-y-1;
        this.eyes.set(cell,{x:x+.5,y:y+.5,depth,tier:depth>=840?3:depth>=640?2:1});
      }
    }
    return sockets;
  }

  remove(i:number){
    const eye=this.eyes.get(i);
    if(!eye)return false;
    this.eyes.delete(i);
    if(eye===this.active)this.clear();
    return true;
  }
  clear(){
    this.active=undefined;
    this.age=0;
    this.sheltered=false;
  }
  step(game:Game,p:Point,dt:number){
    if(!this.eyes.size)return;
    const mine=game.goldshaft!;
    let target:Eye|undefined,face:Point|undefined,nearest=Infinity;
    if(!game.activeBoss && !game.bossEnding && !game.dead && !mine.carts.riding){
      for(const eye of this.eyes.values()){
        const dx=eye.x-p.x,dy=eye.y-p.y,r=dx*dx+dy*dy;
        if(r>=nearest || r>(5+eye.tier)**2)continue;
        const edge=approach(game.cave,p,eye);
        if(!edge)continue;
        target=eye;nearest=r;face=edge;
      }
    }
    if(!target || !face){this.clear();return;}
    if(target!==this.active){this.clear();this.active=target;}
    this.sheltered=game.torches.lightsAt(game,p.x,p.y) || game.torches.lightsAt(game,face.x,face.y);
    const previous=this.age;
    this.age=this.sheltered ? 0 : this.age+dt;
    if(previous<awaken && this.awake)this.onWake?.(target);
  }
  onWake?:(eye:Point)=>void;

  pull(cave:Cave,drop:Point & {vx:number;vy:number;age:number},dt:number){
    const eye=this.awake;
    if(!eye || drop.age<.25 || Math.hypot(drop.x-eye.x,drop.y-eye.y)>5+eye.tier)return false;
    const edge=approach(cave,drop,eye);
    if(!edge)return false;
    const amount=Math.min(1,dt*7);
    drop.vx+=(Math.max(-3,Math.min(3,(edge.x-drop.x)*4))-drop.vx)*amount;
    drop.vy+=(Math.max(-3,Math.min(3,(edge.y-drop.y)*4))-drop.vy)*amount;
    return true;
  }
}
