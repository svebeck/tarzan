import type {Game} from './game.ts';
import {Material as M} from './generator.ts';

type Point={x:number;y:number};
export type Machine={
  id:'chapel'|'gallery'|'bookcase'|'cistern'|'oilDrain'|'idol'|'coal'|'bell'|'balance'|'chute'|'toolGate'|'timber'|'bars'|'cryptLoft'|'iceSpire'|'hoistStore'|'sarcophagus'|'bowRack'|'powderStore'|'archery';
  control:'lever'|'button'|'plate'|'piston'|'pull'|'kick'|'bullseye';
  stations:Point[]; // feet of the operator
  target:Point; // deck centre or foot of gate
  width:number;
  travel:number;
  spillFloor?:number; // receiving channel beneath a suspended tank
};
// The bell accelerates for three tiles before hitting the floor and falls five more into the crypt.
export const chapelFall=(progress:number)=>8*progress*progress;
export function liftsBars(m:Machine){
  return m.id==='cistern'||m.id==='bookcase'||m.id==='idol' || m.id==='bars' || m.id==='balance' || m.id==='hoistStore' || m.id==='bowRack' || m.id==='powderStore' || m.id==='archery' || m.control==='kick';
}
function mechanism(m:Machine){
  return {...m,progress:0,extension:0,used:false,latched:false,deck:{...m.target,hearts:m.id==='coal'?1:0}};
}
type Device=ReturnType<typeof mechanism>;
function onCage(m:Device,p:Point,feet:number){
  return m.id==='coal' && Math.abs(p.x-m.deck.x)<m.width/2-.25 && Math.abs(feet-m.deck.y)<.25;
}
export const leverStroke=16/22;
const approachTicks=12,leverTicks=36;
function ease(t:number){
  t=Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}

export class Machinery {
  readonly devices:Device[];
  private motion?:{device:Device;tick:number;duration:number;delay:number;from:number;rider:boolean;near:boolean;start:Point};
  constructor(plans:Machine[]=[]){this.devices=plans.map(mechanism);}
  chapelImpact?:Point;
  get sluice(){
    return this.devices.find((d):d is Device & {spillFloor:number}=>d.spillFloor!==undefined);
  }
  get busy(){return !!this.motion;}
  get preview(){
    if(!this.motion)return;
    const {device:m,tick,duration,delay,near,rider}=this.motion;
    const t=(tick-delay)/duration;
    const pan=ease(t/.29)*ease((1-t)/.26);
    const offset=m.id==='coal'?1.7:liftsBars(m)||m.id==='toolGate'?m.travel/2:0;
    // Keep the descending bell in view until it meets the rising bridge.
    const x=m.target.x+(m.id==='chute'||m.id==='chapel'?m.width/2:m.id==='bell'?1.5:0);
    const y=m.id==='bell'?32-6*m.progress:m.id==='chapel'?m.target.y+4-3*m.progress:
      m.spillFloor!==undefined ? (m.target.y+2+m.spillFloor)/2 : m.deck.y+offset;
    return {x,y,
      pan:pan*(near && !rider ? .55 : 1),rider,tick,
      start:delay+Math.floor(duration*.29),stop:delay+Math.ceil(duration*.74)-1,
      closing:m.id==='toolGate' && this.motion.from===1};
  }
  available(g:Game,m:Device){
    if(m.id==='toolGate')return g.grounded && !g.rolling && !g.crouching && !g.carrying && !g.grapple.deployed;
    if(m.id!=='coal' && m.used)return false;
    return true;
  }
  nearby(g:Game){
    if(!this.devices.length || this.busy || g.dead || g.stunned)return;
    const p=g.player.translation();
    for(const m of this.devices){
      if(m.control==='plate'||m.control==='kick'||m.control==='bullseye'||!this.available(g,m))continue;
      if(onCage(m,p,p.y-g.footOffset))return {m,s:m.deck};
      for(const s of m.stations){
        if(m.id==='toolGate'){
          // The half-tile bevel at the wall lifts the miner above the flat
          // floor. At the socket the grip can also be behind the miner.
          const rise=p.y-g.footOffset-s.y,grip=s.x-leverStroke*m.extension;
          if(p.x>=s.x-1.85 && p.x<s.x+.5 && rise>-.2 && rise<=.5 &&
             (g.facing>0 || p.x>=grip-.32))return {m,s};
          continue;
        }
        if((m.id==='idol' || m.id==='sarcophagus' || m.id==='bowRack') && Math.abs(p.x-s.x)<=1.65 && Math.abs(p.y-g.footOffset-s.y)<.8)return {m,s};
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
  kick(g:Game,wall:Point){
    for(const m of this.devices){
      if(m.control!=='kick' || m.used)continue;
      const s=m.stations[0];
      if(Math.abs(wall.x-s.x)<.22 && Math.abs(wall.y-s.y-1)<1.15)this.start(g,m);
    }
  }
  trace(from:Point,dir:Point,limit:number,control:'button'|'bullseye'='button'){
    for(const m of this.devices){
      if(m.control!==control||m.used)continue;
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
    const rider=onCage(m,p,p.y-g.footOffset);
    const near=Math.hypot(m.target.x-p.x,m.deck.y-p.y)<6 && !['coal','chute','chapel'].includes(m.id);
    const duration=m.used?68:near?76:148;
    this.motion={device:m,tick:0,duration,delay:m.id==='toolGate'?leverTicks:0,from:m.progress,rider,near,start:p};
    if(m.id==='toolGate'){
      g.facing=1;
      g.player.setLinvel({x:0,y:0},true);
    }
    m.used=true;
    if(g.expedition)g.expedition.revision++;
  }
  tick(g:Game){
    this.chapelImpact=undefined;
    const a=this.motion!;
    const m=a.device;
    a.tick++;
    const t=(a.tick-a.delay)/a.duration;
    // Step to the grip, then move the player and handle together before panning.
    if(a.tick<=a.delay){
      m.extension=a.from+(1-2*a.from)*ease((a.tick-approachTicks)/(leverTicks-approachTicks));
      const grip=m.stations[0].x-leverStroke*m.extension;
      const step=ease(a.tick/approachTicks);
      const x=a.start.x+(grip-.68-a.start.x)*step;
      const y=a.start.y+(m.stations[0].y+g.footOffset-a.start.y)*step;
      g.player.setTranslation({x,y},true);
      return;
    }
    const prev=m.deck.y,oldProgress=m.progress;
    m.progress=a.from+(1-2*a.from)*ease((t-.29)/.45);
    if(m.id==='coal'||m.id==='bell'||m.id==='gallery'||m.id==='timber'){
      m.deck.y=m.target.y+m.travel*m.progress;
      if(a.rider){
        const p=g.player.translation();
        g.player.setTranslation({x:p.x,y:p.y+m.deck.y-prev},true);
      }
    }
    if(liftsBars(m)){
      const bottom=Math.floor(m.travel*oldProgress),lift=Math.floor(m.travel*m.progress)-bottom;
      if(lift>0)for(let i=0;i<m.width;i++)g.cave.openGate(m.target.x+i,m.target.y+bottom,lift);
    }
    if(m.id==='oilDrain' && g.desert)g.desert.oil[0].drain=m.progress;
    if(m.id==='chapel' && chapelFall(m.progress)>=3 && chapelFall(oldProgress)<3){
      this.chapelImpact={x:m.target.x+m.width/2,y:m.target.y+m.travel};
      for(let i=0;i<m.width;i++)g.cave.openGate(m.target.x+i,m.target.y,m.travel);
    }
    if(m.id==='chute' && t>=.29){
      const n=Math.floor(m.progress*m.width);
      for(let i=0;i<n;i++)if(g.cave.solid[m.target.x+i+m.target.y*g.cave.width]===M.Bedrock)
        g.cave.openGate(m.target.x+i,m.target.y,1);
      if(a.tick%2===0)g.cave.flow();
    }
    if(m.id==='toolGate'){
      // Only whole rows still behind the moving shutter block the passage.
      const bottom=Math.ceil(m.travel*oldProgress),next=Math.ceil(m.travel*m.progress);
      if(next>bottom)g.cave.openGate(m.target.x,m.target.y+bottom,next-bottom);
      if(next<bottom)g.cave.closeGate(m.target.x,m.target.y+next,bottom-next);
      m.latched=m.progress===1;
    }else if(t>=.74 && !m.latched)this.finish(g,m);
    if(t>=1)this.motion=undefined;
  }
  finish(g:Game,m:Device){
    if(m.id==='coal'||m.latched)return;
    m.latched=true;
    m.used=true;
    m.progress=1;
    const {x,y}=m.target;
    if(m.id==='oilDrain' && g.desert)g.desert.oil[0].drain=1;
    if(m.id==='toolGate'){
      m.extension=1;
      g.cave.openGate(x,y,m.travel);
    }
    if(liftsBars(m)){
      for(let i=0;i<m.width;i++)g.cave.openGate(x+i,y,m.travel);
      if(m.id==='balance')g.sealOpen=true;
    }
    if(m.id==='timber'||m.id==='bell'||m.id==='gallery'){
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
  get pulling(){
    const a=this.motion;
    return a?.device.id==='toolGate' && a.tick>=approachTicks-3 && a.tick<=leverTicks+4;
  }
  get toolDoorOpening(){
    return this.motion?.device.id==='toolGate' ? this.motion.from===0 : undefined;
  }
  get savedDevices(){
    return this.devices.filter(m=>m.id==='toolGate' ? this.toolDoorOpening ?? m.latched : m.used).map(m=>m.id);
  }
}
