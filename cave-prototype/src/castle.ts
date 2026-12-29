import type {Cave} from './cave.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import { HEIGHT, WIDTH, Material } from './generator.ts';
import { KEEP, keepGates, type WizardDuel } from './wizard-duel.ts';
import { ARMOURY, THRONE, stairWindow, type UpperPlan } from './upper-castle.ts';
import { KeyDoor } from './key-door.ts';

const floor=KEEP.floor;
export const gates=[
  {name:'Gold',key:20.5,x:24.5},
  {name:'Sapphire',key:54.5,x:69.5}
] as const;
export const hatches=[27,48];
export const hatchWidth=3;
export const spikes=[{x:37,y:floor,width:1.75},...hatches.map(x=>({x:x+hatchWidth/2,y:floor-2,width:2.5}))];
export const keyHeight=floor+3.26;
export const axeLength=1.12,bladeRadius=.55;
export const axeMounts=[62,65.5];
type Point=RAPIER.Vector;
type Hazard='spikes'|'maiden'|'pendulum';
type Event={type:'key'|'open'|'drop'|'snap'|'swing'|'shatter'|'apparition'|'release';x:number;y:number};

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
  // Only the east ladder breaks through the throne room floor.
  for(let y=KEEP.throne-3;y<HEIGHT;y++){
    solid.fill(Material.Bedrock,y*WIDTH,(y+1)*WIDTH);
    if(y>=KEEP.throne && y<53)solid.fill(Material.Air,KEEP.portal-4+y*WIDTH,KEEP.wall+y*WIDTH);
    if(y>=KEEP.throne+4)solid[84+y*WIDTH]=Material.Bedrock;
    if(y<KEEP.throne)solid.fill(Material.Air,89+y*WIDTH,92+y*WIDTH);
  }
  for(const {x,y} of keepGates){
    const ceiling=y===floor ? KEEP.throne-3 : 53;
    for(let j=y+5;j<ceiling;j++)solid[Math.floor(x)+j*WIDTH]=Material.Bedrock;
  }
  for(let y=floor-1;y<HEIGHT;y++) solid.fill(Material.Bedrock,KEEP.wall+y*WIDTH,(y+1)*WIDTH);
}

export function hallLayout(upper?:UpperPlan) {
  const map=upper?.map;
  return {
    doors:map ? (map.gate===undefined ? [] : [{name:'Royal',x:map.gate,key:map.key,keyY:map.keyY}]) :
      gates.map(g=>({...g,keyY:keyHeight})),
    coffins:map ? [] : gates,
    hatches:upper ? upper.hatches ?? [] : hatches,
    spikes:upper ? upper.spikes ?? [] : spikes,
    axes:!map || map.id===ARMOURY.id ? axeMounts : upper?.axes ?? []
  };
}
export class CastleHall {
  readonly events:Event[]=[];
  readonly layout;
  readonly doors;
  readonly coffins;
  readonly panels;
  readonly axes;
  readonly upper?:UpperPlan;
  private clock=0;
  apparition=-1;
  private readonly floors:RAPIER.Collider[];
  readonly wards;

  constructor(world:RAPIER.World,upper?:UpperPlan) {
    this.upper=upper;
    this.layout=hallLayout(upper);
    this.doors=this.layout.doors.map(g=>Object.assign(new KeyDoor(world,g.x,floor),g,{taken:false}));
    this.coffins=this.layout.coffins.map(g=>({x:g.key,elapsed:-1,shut:0}));
    this.panels=this.layout.hatches.map(x=>({x,timer:-1,open:0}));
    this.axes=this.layout.axes.map(x=>({x,angle:0}));
    const box=(x:number,y:number,w:number,h:number)=>world.createCollider(
      RAPIER.ColliderDesc.cuboid(w/2,h/2).setTranslation(x,y).setFriction(0));
    this.wards=upper ? [] : keepGates.map(({x,y})=>{
      const barrier=box(x,y+2.5,.84,5);
      const closed=x===KEEP.prisonGate;
      barrier.setEnabled(closed);
      return {x,y,barrier,closed,lift:closed?0:1};
    });
    this.floors=this.panels.map(({x})=>box(x+hatchWidth/2,floor-.13,hatchWidth+.24,.26));
    for(const bar of upper?.bars ?? []) box(bar.x+.5,bar.y+bar.h/2,.84,bar.h);
  }

  // Seal the approach behind the player. A retry must clear the barrier
  // immediately, before the first movement step at the checkpoint.
  sealCourt(duel:WizardDuel,reset=false){
    for(const ward of this.wards){
      const closed=ward.x===KEEP.prisonGate ? duel.throne!=='won' :
        ward.x===KEEP.wizardGate ? duel.throne==='wizard' && duel.engaged :
        duel.throne==='guards' || duel.throne==='king';
      if(closed!==ward.closed){
        ward.closed=closed;
        ward.barrier.setEnabled(closed);
      }
      if(reset)ward.lift=closed?0:1;
    }
  }

  get checkpoint() {
    for(let i=this.doors.length-1;i>=0;i--)
      if(this.doors[i].lift>=1) return {x:this.doors[i].x+.9,y:floor+.81};
  }

  private shattered=false;
  strikeScreen(cave:Cave,x:number,y:number){
    const wall=this.upper?.crackedWall;
    if(!wall?.swoop || x<=wall.x-1.25 || x>=wall.x || y<wall.y || y>wall.y+wall.h ||
       !cave.solid[wall.x+wall.y*cave.width])return false;
    for(let i=0;i<wall.w;i++)cave.openGate(wall.x+i,wall.y,wall.h);
    this.shattered=true;
    return true;
  }

  hint(x:number,y:number,spin=false) {
    if(this.upper) {
      const {map,hints,highHint}=this.upper;
      if(highHint && y>=highHint[0])return highHint[1];
      if(this.doors[0]?.taken) {
        if(map.id>=220){
          if(!this.doors[0].unlocked)return 'Take the key to the brass lock on the right.';
          return map.id===228 ? hints.at(-1)![1] : 'Follow the passage right to the portal.';
        }
        if(map.id===THRONE.id) return y>33 ? 'Go left and drop through the gap. The stairs are below.' :
          'Take the key right to the dungeon stairs.';
        if(y<26) return 'Climb the ladder on the right to reach the gate.';
        return 'Follow the passage right to the locked door.';
      }
      if(map.id===THRONE.id && y>33.5 && !spin) return 'Too far to jump? Look on the balcony left of the ladder.';
      if(map.id===THRONE.id && y>33.5) return x>69 ? 'Get past the vampire to take the stair key.' :
        'Run toward each gap and press Jump while moving to spin across.';
      return hints.reduce((hint,[from,text])=>x>=from ? text : hint,hints[0][1]);
    }
    if(x>70) return 'Dodge the spells and face the wizard.';
    if(x>=59 && x<68) return 'Hold Down and walk under the swinging axes.';
    const door=this.doors.find(d=>d.lift<1);
    if(!door) return 'Pass through the open gate to the wizard.';
    if(!door.taken && x>door.key+1) return 'Go left. Jump above the iron maiden for the '+door.name+' key.';
    if(x>46 && x<52 || x>25 && x<31) return 'Jump the hinged floor panels. Spikes lie underneath.';
    if(x>31 && x<40) return 'Duck under arrows. Jump the spikes and lava.';
    return door.taken ? 'Take the '+door.name+' key to its lock.' :
      'Leap over the iron maiden to grab the '+door.name+' key.';
  }

  step(world:RAPIER.World,p:Point,half:number,dt:number) {
    this.events.length=0;
    if(this.shattered){
      const wall=this.upper!.crackedWall!;
      this.events.push({type:'shatter',x:wall.x,y:wall.y+wall.h/2});
      this.shattered=false;
    }
    this.clock+=dt;
    for(const w of this.wards){
      const before=w.lift;
      w.lift=w.closed ? Math.max(0,w.lift-dt*4) : Math.min(1,w.lift+dt*2);
      if(before>0 && !w.lift)this.events.push({type:'drop',x:w.x,y:w.y});
      if(!before && w.lift>0)this.events.push({type:'release',x:w.x,y:w.y});
    }
    if(this.upper?.map.id===235){
      // The wizard watches from the landing, then vanishes before we can reach him.
      if(this.apparition<0 && p.y>41.8 && p.x>37){
        this.apparition=0;
        this.events.push({type:'apparition',...stairWindow});
      }
      if(this.apparition>=0)this.apparition=Math.min(1.05,this.apparition+dt);
    }
    const feet=p.y-half,head=p.y+half;
    let impact:{cause:Hazard;away:number}|undefined;
    const hit=(cause:Hazard,x:number)=>impact??={cause,away:Math.sign(p.x-x)||-1};
    for(const door of this.doors) {
      if(!door.taken && Math.hypot(p.x-door.key,p.y-door.keyY)<.94) {
        door.taken=true;
        this.events.push({type:'key',x:door.key,y:door.keyY});
      }
      if(door.step(world,p,feet,door.taken,dt)) this.events.push({type:'open',x:door.x,y:door.y+1});
    }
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
      // The executioner's two leaves share a release. The far ladder
      // must be open even when the miner fell through the first leaf.
      const linked=this.upper?.map.id===234 && i===2 && this.panels[1].open>0;
      if(linked && panel.timer<0)panel.timer=0;
      if(panel.timer<0 && p.x>=panel.x && p.x<panel.x+hatchWidth && Math.abs(feet-floor)<.06) panel.timer=0;
      if(panel.timer<0 || panel.open>=1) return;
      if(!panel.timer && this.upper?.map.id===234 && !linked)
        this.events.push({type:'release',x:panel.x+hatchWidth/2,y:floor});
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
    return impact;
  }
}
