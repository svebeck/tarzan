import {Material, type Cave} from './cave.ts';
import type {caps} from './mine-depths.ts';

type Cap=ReturnType<typeof caps>[number];
export function rooted(cave:Cave,g:Cap){
  const i=Math.floor(g.x)+g.y*cave.width;
  return !!cave.solid[i-cave.width] && !cave.solid[i] && !cave.isWaterAt(g.x,g.y+.3);
}

// Use the same air volume for drifting motes and the miner's breathing point.
export const cloudRadius=3.6;
export function inCloud(cave:Cave,g:Cap,x:number,y:number){
  const dx=x-g.x,dy=y-g.y-1.1;
  if(dx*dx+dy*dy>cloudRadius*cloudRadius)return false;
  for(let n=0;n<=12;n++){
    const u=g.x+dx*n/12,v=g.y+1.1+dy*n/12;
    if(cave.solid[Math.floor(u)+Math.floor(v)*cave.width] || cave.isWaterAt(u,v))return false;
  }
  return true;
}

// Scan only a local square of the current streamed band. Mining a source
// removes its field immediately, even when it was just behind a wall.
function geiger(cave:Cave,x:number,y:number){
  let nearest=100;
  for(let j=Math.max(0,Math.floor(y)-10);j<=Math.min(cave.height-1,y+10);j++)
    for(let i=Math.max(0,Math.floor(x)-10);i<=Math.min(cave.width-1,x+10);i++)
      if(cave.solid[i+j*cave.width]===Material.Uraninite)
        nearest=Math.min(nearest,(x-i-.5)**2+(y-j-.5)**2);
  return Math.min(1,(10-Math.sqrt(nearest))/9);
}

export type ExposureSave={suit:boolean;filter:boolean;dose:number;spores:number;sick:boolean;repeat:number};

export class MineExposure {
  suit=false;
  filter=false;
  signal=0;
  cloud=false;
  dose=0;
  spores=0;
  sick=false;
  private repeat=0;
  get hot(){return this.signal>.5;}
  save():ExposureSave{
    const {suit,filter,dose,spores,sick,repeat}=this;
    return {suit,filter,dose,spores,sick,repeat};
  }
  restore(data:ExposureSave){
    this.suit=data.suit;
    this.filter=data.filter;
    this.dose=data.dose;
    this.spores=data.spores;
    this.sick=data.sick;
    this.repeat=data.repeat;
  }
  clear(){
    this.signal=this.dose=this.spores=this.repeat=0;
    this.cloud=this.sick=false;
  }
  step(cave:Cave,plants:Cap[],x:number,y:number,breathY:number,dt:number){
    this.signal=geiger(cave,x,y);
    this.cloud=plants.some(g=>g.toxic && Math.abs(g.y-y)<6 && rooted(cave,g) && inCloud(cave,g,x,breathY));
    // The outer half of the meter is advance warning. Even directly on
    // the seam there are four seconds to mine it or get clear.
    this.dose=this.suit ? 0 : this.hot ? this.dose+dt*this.signal/4 : Math.max(0,this.dose-dt/3);
    if(this.filter || !this.cloud){
      this.spores=this.filter ? 0 : Math.max(0,this.spores-dt/5);
      if(!this.spores)this.sick=false;
    }else{
      this.spores=Math.min(1,this.spores+dt/4);
      if(this.spores>=1)this.sick=true;
    }
    if(!this.sick)this.repeat=0;
    if(this.dose>=1){
      this.dose=0;
      return 'radiation';
    }
    // Retreat stops damage, but re-entering before recovery is risky.
    if(this.sick && this.cloud && (this.repeat-=dt)<=0){
      this.repeat=4;
      return 'sickness';
    }
  }
}
