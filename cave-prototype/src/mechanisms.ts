import type {Game} from './game.ts';
import {Material as M} from './generator.ts';

type Point={x:number;y:number};
export type Machine={
  id:'coal'|'bell'|'balance'|'chute'|'rack'|'timber'|'bars';
  control:'lever'|'button'|'plate'|'piston';
  stations:Point[]; // feet of the operator
  target:Point; // deck centre or foot of gate
  width:number;
  travel:number;
};
function mechanism(m:Machine){
  return {...m,progress:0,used:false,latched:false,deck:{...m.target,hearts:m.id==='coal'?1:0}};
}
type Device=ReturnType<typeof mechanism>;
function ease(t:number){
  t=Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}

export class Machinery {
  readonly devices:Device[];
  private motion?:{device:Device;tick:number;duration:number;from:number;rider:boolean;near:boolean};
  constructor(plans:Machine[]=[]){this.devices=plans.map(mechanism);}
  get busy(){return !!this.motion;}
  get preview(){
    if(!this.motion)return;
    const {device:m,tick,duration,near,rider}=this.motion;
    const t=tick/duration;
    const pan=ease(t/.29)*ease((1-t)/.26);
    const offset=m.id==='coal'?1.7:m.id==='bars'||m.id==='balance'?m.travel/2:0;
    // Keep the descending bell in view until it meets the rising bridge.
    const x=m.target.x+(m.id==='chute'?m.width/2:m.id==='bell'?1.5:0);
    const y=m.id==='bell'?32-6*m.progress:m.deck.y+offset;
    return {x,y,
      pan:pan*(near && !rider ? .55 : 1),rider,tick,stop:Math.round(duration*.74)};
  }
  available(g:Game,m:Device){
    if(m.id!=='coal' && m.used)return false;
    if(m.id==='rack'){
      const {x,y}=m.stations[0],i=Math.floor(x)+y*g.cave.width;
      return !g.owned.has('pickaxe') && !g.cave.solid[i] && !g.cave.solid[i+g.cave.width];
    }
    return true;
  }
  nearby(g:Game){
    if(!this.devices.length || this.busy || g.dead || g.stunned)return;
    const p=g.player.translation();
    for(const m of this.devices){
      if(m.control==='plate'||!this.available(g,m))continue;
      for(const s of m.stations){
        const dx=(s.x-p.x)*g.facing;
        if(dx>=-.17 && dx<=1.65 && Math.abs(p.y-g.footOffset-s.y)<.8)return {m,s};
      }
    }
  }
  use(g:Game){
    const hit=this.nearby(g);
    if(!hit)return false;
    this.start(g,hit.m);
    return true;
  }
  trace(from:Point,dir:Point,limit:number){
    for(const m of this.devices){
      if(m.control!=='button'||m.used)continue;
      const s=m.stations[0],x=s.x-from.x,y=s.y+1-from.y;
      const chord=.53**2-(x*dir.y-y*dir.x)**2;
      if(chord<0)continue;
      const d=x*dir.x+y*dir.y,r=Math.sqrt(chord);
      if(d+r>=0 && d-r<=limit)return {m,distance:Math.max(0,d-r)};
    }
  }
  start(g:Game,m:Device){
    if(this.busy||!this.available(g,m))return;
    const p=g.player.translation();
    const rider=m.id==='coal' && Math.abs(p.x-m.deck.x)<m.width/2-.25 &&
      Math.abs(p.y-g.footOffset-m.deck.y)<.25;
    const near=Math.hypot(m.target.x-p.x,m.deck.y-p.y)<6 && m.id!=='coal' && m.id!=='chute';
    this.motion={device:m,tick:0,duration:m.used?68:near?76:148,from:m.progress,rider,near};
    m.used=true;
    if(g.expedition)g.expedition.revision++;
  }
  tick(g:Game){
    const a=this.motion!;
    const m=a.device,t=++a.tick/a.duration;
    const prev=m.deck.y,oldProgress=m.progress;
    m.progress=a.from+(1-2*a.from)*ease((t-.29)/.45);
    if(m.id==='coal'||m.id==='bell'||m.id==='timber'){
      m.deck.y=m.target.y+m.travel*m.progress;
      if(a.rider){
        const p=g.player.translation();
        g.player.setTranslation({x:p.x,y:p.y+m.deck.y-prev},true);
      }
    }
    if(m.id==='bars'||m.id==='balance'){
      const bottom=Math.floor(m.travel*oldProgress),lift=Math.floor(m.travel*m.progress)-bottom;
      if(lift>0)for(let i=0;i<m.width;i++)g.cave.openGate(m.target.x+i,m.target.y+bottom,lift);
    }
    if(m.id==='chute' && t>=.29){
      const n=Math.floor(m.progress*m.width);
      for(let i=0;i<n;i++)if(g.cave.solid[m.target.x+i+m.target.y*g.cave.width]===M.Bedrock)
        g.cave.openGate(m.target.x+i,m.target.y,1);
      if(a.tick%2===0)g.cave.flow();
    }
    if(t>=.74 && !m.latched)this.finish(g,m);
    if(t>=1)this.motion=undefined;
  }
  finish(g:Game,m:Device){
    if(m.id==='coal'||m.latched)return;
    m.latched=true;
    m.used=true;
    m.progress=1;
    const {x,y}=m.target;
    if(m.id==='bars'||m.id==='balance'){
      for(let i=0;i<m.width;i++)g.cave.openGate(x+i,y,m.travel);
      if(m.id==='balance')g.sealOpen=true;
    }
    if(m.id==='timber'||m.id==='bell'){
      m.deck.hearts=1;
      m.deck.y=y+m.travel;
    }
    if(m.id==='chute'){
      for(let i=0;i<m.width;i++)if(g.cave.solid[x+i+y*g.cave.width]===M.Bedrock)g.cave.openGate(x+i,y,1);
    }
  }
  weigh(g:Game){
    const m=this.devices.find(d=>d.id==='balance');
    if(!m || m.used)return;
    const s=m.stations[0];
    let load=0;
    for(let x=s.x-3;x<s.x+3;x++)for(let y=s.y;y<s.y+3 && g.cave.solid[x+y*g.cave.width]===M.Sand;y++)load++;
    if(load>=2)this.start(g,m);
  }
  blocked(g:Game,kind:string){
    return kind==='pickaxe' && !g.owned.has('pickaxe') && this.devices.some(d=>d.id==='rack' && !d.latched);
  }
}
