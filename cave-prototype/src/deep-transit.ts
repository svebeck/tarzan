import type {Game} from './game.ts';
import type {AuthoredLevel} from './game.ts';
import {Material as M} from './generator.ts';

export type Track={
  x:number;stops:number[];kind:'chain'|'wood'|'water'|'ice'|'press'|'crumble';dx:number;width:number;
  startAtTop?:boolean;callDistance?:number;
};
export class Car {
  hearts=1;
  x:number;
  y:number;
  private target=0;
  private dir=1;
  private wait=0;
  private boarded=false;
  private crack=0;
  get shaking(){return this.crack>0 && this.crack<.38;}
  bell=false;
  readonly track:Track;
  constructor(track:Track){
    this.track=track;
    this.x=track.x;
    if(track.startAtTop)this.target=track.stops.length-1;
    this.y=track.kind==='crumble'?track.stops.at(-1)!:track.stops[this.target];
  }
  advance(p:{x:number;y:number},foot:number,riding:boolean,axis:number,dt:number){
    const {x,dx,stops,kind}=this.track,last=stops.length-1;
    this.bell=false;
    if(!riding && (Math.abs(x-p.x)>34 || foot<stops[0]-25 || foot>stops[last]+25))return;
    if(kind==='crumble'){
      // The slab drops onto the recovery shelf and reforms only when clear.
      if(riding || this.crack>0)this.crack+=dt;
      if(this.crack>.38){
        this.y=Math.max(stops[0],stops[last]-14*(this.crack-.38)**2);
        if(this.crack>2.8 && !riding && (Math.abs(x-p.x)>this.track.width/2+.5 || foot>stops[last]+.5)){
          this.y=stops[last];this.crack=0;
        }
      }
      return;
    }
    const automatic=kind!=='chain';
    if(!automatic && !riding){
      // Call from the landing, including an intermediate stop after a missed ride.
      const call=stops.findIndex(y=>Math.abs(foot-y)<.6);
      if(call>=0 && Math.abs(p.x-x)<(this.track.callDistance ?? 9))this.target=call;
      this.boarded=false;
    }
    const here=this.y===stops[this.target];
    if(here && (riding || automatic)){
      if(!this.boarded){this.wait=.65;this.boarded=true;}
      this.wait-=dt;
      if(!automatic && axis!==0 && stops[this.target+Math.sign(axis)]!==undefined){
        this.dir=Math.sign(axis);this.wait=0;
      }
      if(this.wait<=0){
        if(this.target===last)this.dir=-1;
        if(!this.target)this.dir=1;
        this.target+=this.dir;
      }
    }
    const delta=stops[this.target]-this.y;
    if(!delta)return;
    const speed=automatic ? kind==='press' ? 4 : 6 : 14;
    const step=Math.min(Math.abs(delta),dt*speed,dt*(3+Math.sqrt(100*Math.abs(delta))));
    this.y=step===Math.abs(delta) ? stops[this.target] : this.y+Math.sign(delta)*step;
    this.x=x+dx*(this.y-stops[0])/(stops[last]-stops[0]);
    if(this.y===stops[this.target]){
      this.bell=true;
      this.wait=automatic ? .8 : 1.25;
      // Park at the end until the rider gets off, or explicitly requests a return.
      if(!automatic && (this.target===last || !this.target))this.wait=Infinity;
    }
  }
}

export function terrainBox(level:AuthoredLevel){
  const {solid,water,lava,swamp,width}=level.layout,w=width!;
  return function box(x:number,y:number,n:number,h:number,m:number=M.Air){
    for(let row=y;row<y+h;row++){
      const i=x+row*w;
      solid.fill(m,i,i+n);water.fill(0,i,i+n);lava.fill(0,i,i+n);swamp?.fill(0,i,i+n);
    }
  };
}
export function buildTransit(level:AuthoredLevel){
  const box=terrainBox(level);
  const tracks:Track[]=[];
  function track(x:number,stops:number[],kind:Track['kind']='chain',dx=0,width=3.4){
    tracks.push({x,stops,kind,dx,width});
  }
  const replace=new Set([18,169,183,194,309,447,489,522]);
  level.ladders=level.ladders!.filter(({x,bottom,top})=>{
    if(bottom>96 || !replace.has(x))return true;
    if(x===169)return false;
    if(x===447){
      track(x,[54,66],'water',0,1.9);
      return false;
    }
    if(x===522){
      box(519,26,6,29);
      box(519,25,6,1,M.Ice);
      box(514,50,5,1,M.Ice);
      track(523,[26,51],'ice',-2,3);
      return false;
    }
    box(x-2,bottom,4,top-bottom+4);
    if(x!==309)box(x-2,bottom-1,4,1,M.Foundation);
    if(x===309){
      // Keep the gallery bolt on the west wall, with no route around the vault.
      box(307,99,4,3);
      box(315,14,1,1);
      track(x,[bottom,63,top]);
    }else if(x===183)track(x,[bottom,82,top]);
    else if(x===194)track(x,[bottom,69,top]);
    else if(x===18)track(x,[bottom,86,top]);
    else track(x,[bottom,top]);
    return false;
  });
  // Branch landing. Either jump to the next pulley or let go above the hanging hut.
  for(let x=169;x<181;x++){
    const y=x<175 ? 79-(x-169)*2 : 65-(x-175)*2.8;
    box(x,Math.floor(y)-5,1,10);
  }
  box(170,62,11,8);
  box(171,64,5,1,M.Wood);
  box(170,48,11,8);
  box(166,47,15,1,M.Stone);
  box(165,48,4,34);
  box(169,78,2,1,M.Wood);
  track(167,[48,65,78],'wood',0,3.8);
  level.ziplines=[...level.ziplines!,{left:169,right:175,start:81,end:67,transfer:true},
    {left:175,right:181,start:67,end:50}];
  // Brace the loose runway above the widened freight lift.
  box(192,85,5,1,M.Stone);
  // The freight lift opens west onto the workshop arch.
  box(188,82,4,4);
  box(188,81,4,1,M.Stone);
  // Dry landings at both ends of each shortcut.
  for(const [x,y] of [[189,82],[232,194],[486,66],[425,193]]){
    box(x-1,y-1,2,1,M.Bedrock);
    box(x-1,y,2,4);
  }
  level.tracks=tracks;
  return {box,track};
}

export function moveCars(game:Game,ride:unknown,vertical:number,dt:number){
  const p=game.player.translation();
  for(const car of game.cars){
    car.advance(p,p.y-game.footOffset,ride===car,vertical,dt);
    if(car.bell && Math.abs(p.x-car.x)<13 && Math.abs(p.y-car.y)<10)game.onCarBell?.(car);
  }
}
