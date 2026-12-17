import RAPIER from '@dimforge/rapier2d-compat';
import { HEIGHT, WIDTH, Material } from './generator.ts';
import { KEEP } from './wizard-duel.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import { ARMOURY, THRONE, type UpperPlan } from './upper-castle.ts';

const floor=KEEP.floor;
export const gates=[
  {name:'Gold',key:20.5,x:24.5},
  {name:'Sapphire',key:54.5,x:69.5}
] as const;
export const hatches=[27,48];
export const hatchWidth=3;
export const spikes=[{x:37,y:floor,width:1.75},...hatches.map(x=>({x:x+hatchWidth/2,y:floor-2,width:2.5}))];
export const keyHeight=floor+3.26;
export const axeLength=1.31,bladeRadius=.55;
export const axeMounts=[62,65.5];
const arrowHeight=1.28;
const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED;
type Point=RAPIER.Vector;
type Hazard='spikes'|'maiden'|'pendulum'|'arrow';
type Event={type:'key'|'open'|'drop'|'snap'|'shoot'|'swing';x:number;y:number};

// Keep the gate jambs continuous down to bedrock, even with a drill or jet pack.
export function buildKeep(solid:Uint8Array) {
  for(let x=5;x<KEEP.wall;x++) {
    const pit=hatches.some(left=>x>=left && x<left+hatchWidth);
    if(pit) {
      solid[x+(floor-1)*WIDTH]=solid[x+(floor-2)*WIDTH]=Material.Air;
    }
    const top=pit ? floor-3 : floor-1;
    if(solid[x+top*WIDTH]) solid[x+top*WIDTH]=Material.Bedrock;
    const gate=gates.some(g=>Math.floor(g.x)===x);
    if(gate) for(let y=0;y<floor;y++) solid[x+y*WIDTH]=Material.Bedrock;
    if(gate || x>=60 && x<68) {
      for(let y=gate ? floor+4 : floor+3;y<HEIGHT;y++) solid[x+y*WIDTH]=Material.Bedrock;
    }
  }
  for(let y=floor-1;y<HEIGHT;y++) solid.fill(Material.Bedrock,KEEP.wall+y*WIDTH,(y+1)*WIDTH);
}

export function hallLayout(upper?:UpperPlan) {
  const map=upper?.map;
  return {
    doors:map ? [{name:'Royal',x:map.gate,key:map.key,keyY:map.keyY}] :
      gates.map(g=>({...g,keyY:keyHeight})),
    coffins:map ? [] : gates,
    hatches:map ? [] : hatches,
    spikes:map ? [] : spikes,
    axes:!map || map.id===ARMOURY.id ? axeMounts : []
  };
}
export class CastleHall {
  readonly layout;
  readonly doors;
  readonly coffins;
  readonly panels;
  readonly axes;
  readonly upper?:UpperPlan;
  readonly events:Event[]=[];
  readonly arrows:(Point & {vx:number})[]=[];
  private clock=0;
  private readonly barriers:RAPIER.Collider[];
  private readonly floors:RAPIER.Collider[];

  constructor(world:RAPIER.World,upper?:UpperPlan) {
    this.upper=upper;
    this.layout=hallLayout(upper);
    this.doors=this.layout.doors.map(g=>({...g,taken:false,lift:0}));
    this.coffins=this.layout.coffins.map(g=>({x:g.key,elapsed:-1,shut:0}));
    this.panels=this.layout.hatches.map(x=>({x,timer:-1,open:0}));
    this.axes=this.layout.axes.map(x=>({x,angle:0}));
    const box=(x:number,y:number,w:number,h:number)=>world.createCollider(
      RAPIER.ColliderDesc.cuboid(w/2,h/2).setTranslation(x,y).setFriction(0));
    this.barriers=this.doors.map(g=>box(g.x,floor+2,.84,4.2));
    this.floors=this.panels.map(({x})=>box(x+hatchWidth/2,floor-.13,hatchWidth+.24,.26));
    for(const bar of upper?.bars ?? []) box(bar.x+.5,bar.y+bar.h/2,.84,bar.h);
  }

  get checkpoint() {
    for(let i=this.doors.length-1;i>=0;i--)
      if(this.doors[i].lift>=1) return {x:this.doors[i].x+.9,y:floor+.81};
  }

  hint(x:number,y:number,spin=false) {
    if(this.upper) {
      const {map,hints}=this.upper;
      if(this.doors[0].taken) {
        if(map.id===THRONE.id) return y>33 ? 'Go left and drop through the gap. The stairs are below.' :
          'Take the key right to the dungeon stairs.';
        if(y<26) return 'Key found. Climb the ladder on the right to reach the gate.';
        return 'Key found. Follow the passage right to the locked door.';
      }
      if(map.id===THRONE.id && y>33.5 && !spin) return 'Too far to jump? Look on the balcony left of the ladder.';
      if(map.id===THRONE.id && y>33.5) return x>69 ? 'Get past the vampire to take the stair key.' :
        'Run toward each gap and press Jump while moving to spin across.';
      return hints.reduce((hint,[from,text])=>x>=from ? text : hint,hints[0][1]);
    }
    if(x>70) return 'Get past the vampire and face the wizard.';
    if(x>=59 && x<68) return 'Hold Down and walk under the swinging axes.';
    const door=this.doors.find(d=>d.lift<1);
    if(!door) return 'Pass through the open gate to the wizard.';
    if(!door.taken && x>door.key+1) return 'Go left. Jump above the iron maiden for the '+door.name+' key.';
    if(x>46 && x<52 || x>25 && x<31) return 'Jump the hinged floor panels. Spikes lie underneath.';
    if(x>31 && x<40) return 'Duck under arrows. Jump the spikes and lava.';
    return door.taken ? door.name+' key collected. Approach the matching door.' :
      'Leap over the iron maiden to grab the '+door.name+' key.';
  }

  step(world:RAPIER.World,monsters:readonly PatrolMonster[],p:Point,half:number,shape:RAPIER.Shape,dt:number) {
    this.events.length=0;
    this.clock+=dt;
    const feet=p.y-half,head=p.y+half;
    let impact:{cause:Hazard;away:number}|undefined;
    const hit=(cause:Hazard,x:number)=>impact??={cause,away:Math.sign(p.x-x)||-1};
    this.doors.forEach((door,i)=>{
      if(!door.taken && Math.hypot(p.x-door.key,p.y-door.keyY)<.94) {
        door.taken=true;
        this.events.push({type:'key',x:door.key,y:door.keyY});
      }
      if(!door.taken || door.lift>=1 || !door.lift && Math.abs(door.x-p.x)>1.65) return;
      if(!door.lift) this.events.push({type:'open',x:door.x,y:floor+1});
      door.lift=Math.min(1,door.lift+dt*2.7);
      if(door.lift===1) this.barriers[i].setEnabled(false);
    });
    // The cabinet shudders, snaps once and opens again before it can rearm.
    for(const c of this.coffins) {
      const near=Math.abs(c.x-p.x)<1.45 && feet<floor+2.35;
      if(c.elapsed<0 && near) c.elapsed=0;
      if(c.elapsed<0) continue;
      c.elapsed+=dt;
      if(c.elapsed>=.28 && c.elapsed-dt<.28) this.events.push({type:'snap',x:c.x,y:floor+1});
      c.shut=Math.max(0,Math.min(1,(c.elapsed-.2)/.08,(.97-c.elapsed)/.32));
      if(c.shut>.87 && Math.abs(c.x-p.x)<.88 && feet<floor+2.16) hit('maiden',c.x);
      if(c.elapsed>1.55) c.elapsed=-1;
    }
    this.panels.forEach((panel,i)=>{
      if(panel.timer<0 && p.x>=panel.x && p.x<panel.x+hatchWidth && Math.abs(feet-floor)<.06) panel.timer=0;
      if(panel.timer<0 || panel.open>=1) return;
      panel.timer+=dt;
      if(panel.timer<.18) return;
      if(!panel.open) {
        this.floors[i].setEnabled(false);
        this.events.push({type:'drop',x:panel.x+1.5,y:floor});
      }
      panel.open=Math.min(1,panel.open+dt*5);
    });
    for(const s of this.layout.spikes)
      if(Math.abs(p.x-s.x)<s.width/2+.1 && feet<s.y+.62 && head>s.y) hit('spikes',s.x);
    this.axes.forEach((axe,i)=>{
      const prev=axe.angle;
      axe.angle=Math.sin(this.clock*4.25+i*2.1)*1.04;
      if(prev*axe.angle<0 && Math.abs(axe.x-p.x)<6) this.events.push({type:'swing',x:axe.x,y:floor+1.3});
      const x=axe.x+axeLength*Math.sin(axe.angle),y=floor+3-axeLength*Math.cos(axe.angle);
      const dx=Math.max(0,Math.abs(x-p.x)-.24),dy=Math.max(0,y-head,feet-y);
      if(dx*dx+dy*dy<bladeRadius*bladeRadius) hit('pendulum',x);
    });
    for(const guard of monsters) {
      if(guard.kind!=='archer' || !guard.hearts) continue;
      const dx=p.x-guard.x,y=guard.y+arrowHeight;
      if(guard.canAttack && Math.abs(dx)<guard.rules.trigger && Math.abs(p.y-y)<3.5 &&
        !world.castRay(new RAPIER.Ray({x:guard.x,y},{x:Math.sign(dx)||1,y:0}),Math.abs(dx),true,fixed))
        guard.beginAttack(Math.sign(dx)||guard.facing);
      if(guard.strike()) {
        this.arrows.push({x:guard.x,y,vx:guard.facing*13});
        this.events.push({type:'shoot',x:guard.x,y});
      }
    }
    for(let i=this.arrows.length-1;i>=0;i--) {
      const arrow=this.arrows[i],ray=new RAPIER.Ray(arrow,{x:Math.sign(arrow.vx),y:0});
      const length=Math.abs(arrow.vx)*dt;
      const wall=world.castRay(ray,length,true,fixed);
      const contact=shape.castRay(ray,p,0,wall?.timeOfImpact ?? length,true)>=0;
      if(contact) impact={cause:'arrow',away:Math.sign(arrow.vx)};
      arrow.x+=arrow.vx*dt;
      if(contact || wall || arrow.x<0 || arrow.x>WIDTH) this.arrows.splice(i,1);
    }
    return impact;
  }
}
