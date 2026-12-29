import type {Game, AuthoredLevel} from './game.ts';
import {reinforceFloor,Material as M} from './cave.ts';
import {terrainBox} from './deep-transit.ts';
import {mapAir,mapWater} from './survey.ts';
import {smooth} from './tomb.ts';

export const valve={x:60,y:39};
export const sluice={x:62,y:39}, portcullis={x:86,y:30};
const duration=14;
export function buildDrain(level:AuthoredLevel){
  const box=terrainBox(level),{water,width}=level.layout;
  // A capped standpipe. The rising water is the only way to the valve.
  box(56,37,8,18,M.Bedrock);
  box(58,39,4,26);
  for(let y=39;y<65;y++)water.fill(1,y*width!+58,y*width!+62);
  // A second, dry shaft lets explorers see the sunken float before they
  // have boots. The parapet keeps the two water levels independent.
  box(64,37,6,29,M.Bedrock);
  box(66,39,2,28);
  box(68,34,18,12,M.Bedrock);
  box(63,39,10,5);
  box(70,34,16,10);
  box(69,32,5,2,M.Bedrock);
  box(73,19,13,15,M.Bedrock);
  box(74,21,11,13);
  box(85,30,1,4);
  for(let y=21;y<23;y++)water.fill(1,y*width!+74,y*width!+85);
  box(85,34,2,12,M.Bedrock);
  box(86,29,1,1,M.Bedrock);
  // A last breath above the turn before diving under the cathedral.
  box(91,34,8,4,M.Bedrock);
  box(92,34,6,3);
  // Gate tiles stop fluid and explosions too. The lifting mechanism removes
  // one row at a time, keeping the opening aligned with the artwork.
  for(const {x,y} of [sluice,portcullis]){
    box(x,y,1,4,M.Foundation);
    reinforceFloor(level.layout,x,x+1,y,y+4);
  }
  // Water used to carry swimmers up to these ledges. Leave maintenance
  // rungs into the remaining lake and a way out of the empty float well.
  for(const [x,base,top] of [[19,35,68],[56,37,65],[77,46,60]]){
    for(let y=base;y<top;y++)for(const u of [x-1,x]){
      if(!level.layout.solid[y*width!+u])continue;
      box(u,y,1,1);
      if(y<65)water[y*width!+u]=1;
    }
  }
  for(let y=46;y<50;y++)for(let x=74;x<76;x++){
    box(x,y,1,1);
    water[y*width!+x]=1;
  }
  level.ladders=[
    ...level.ladders!.map(l=>l.x===77 && l.bottom===60 ? {...l,bottom:46} : l),
    {x:19,bottom:35,top:68,landing:true},{x:56,bottom:37,top:65,landing:true},
    {x:67,bottom:39,top:66,landing:true},{x:71,bottom:34,top:39,landing:true},
    {x:75,bottom:21,top:34,landing:true}
  ];
}

export class GreatDrain {
  age=0;
  started=false;
  readonly float={hearts:1,x:79.5,y:23.5};
  get opened(){return this.age>=duration;}
  get busy(){return this.started && !this.opened;}
  get drop(){return smooth((this.age-1.6)/6);}
  get rise(){return smooth((this.age-5)/5);}
  get lift(){return smooth((this.age-8.5)/3);}
  get release(){return smooth((this.age-7.5)/1.2);}
  nearby(g:Game){
    if(this.started || g.dead || g.stunned)return false;
    const p=g.player.translation();
    return Math.abs(p.x-valve.x)<1.9 && Math.abs(p.y-valve.y-1)<1.35;
  }
  use(g:Game){
    if(!this.nearby(g))return false;
    this.started=true;
    g.grapple.release();
    g.player.setLinvel({x:0,y:0},true);
    return true;
  }
  // Apply only the changing bands rather than simulating the entire city
  // while physics is suspended. The excess drains out through the culvert.
  private apply(g:Game,settled=false){
    const c=g.cave,w=c.width;
    const line=65-27*this.drop,top=23+11*this.rise;
    const drain=(x:number,y:number,n:number,fill:number)=>{
      for(let i=y*w+x;i<y*w+x+n;i++){
        c.water[i]=Math.min(c.water[i],fill);
        c.swamp[i]=Math.min(c.swamp[i],c.water[i]);
      }
    };
    if(!settled){
      for(let y=Math.floor(line);y<65;y++)drain(4,y,90,Math.max(0,line-y));
      for(let y=21;y<top;y++){
        const i=y*w+74;
        c.water.fill(Math.min(1,top-y),i,i+(y>=30?12:11));
      }
    }
    this.float.y=top+.5;
    for(const [gate,t] of [[sluice,this.release],[portcullis,this.lift]] as const){
      for(let j=0;j<Math.floor(4*t);j++){
        if(c.solid[gate.x+(gate.y+j)*w])c.openGate(gate.x,gate.y+j,1);
      }
    }
    if(this.opened){
      for(let y=30;y<34;y++)c.water[y*w+86]=settled ? c.water[y*w+87] : 1;
      const e=g.expedition!;
      for(let y=21;y<65;y++)for(let x=4;x<94;x++){
        const i=x+y*w;
        if(e.chart[i] && !c.solid[i] && !c.lava[i] && !c.swamp[i])e.chart[i]=c.water[i]>.1 ? mapWater : mapAir;
      }
      // Relocate aquatic patrols to the remaining water below the old nave.
      for(const m of g.monsters){
        if(!m.fish || m.x<4 || m.x>=94 || m.y<38 || m.y>=65)continue;
        for(let y=36;y>=15;y--)if(c.isWaterAt(m.x,y) && c.isWaterAt(m.x,y+1)){m.y=y;break;}
      }
      e.revision++;
    }
    c.waterRevision++;
  }
  tick(g:Game,dt:number){
    if(!this.busy)return false;
    this.age=Math.min(duration,this.age+dt);
    this.apply(g);
    return true;
  }
  finish(g:Game,settled=false){
    this.started=true;
    this.age=duration;
    this.apply(g,settled);
  }
  frame(x:number,y:number,pans:boolean){
    if(!this.busy)return;
    const t=this.age;
    const follow=(start:number,length:number)=>pans?smooth((t-start)/length):Number(t>=start+length/2);
    const up=follow(.6,1.7),down=follow(3.2,3.2),across=follow(7.7,2.1),back=follow(12,2);
    return {
      x:x+(1-back)*((60-x)*up+18*down+8*across),
      y:y+(1-back)*((62-y)*up-36*down+6*across+5*this.rise)
    };
  }
}
