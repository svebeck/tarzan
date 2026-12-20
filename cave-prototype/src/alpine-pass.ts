import type {Game} from './game.ts';
import {Material,WIDTH} from './generator.ts';
import type {Ladder} from './woodlands.ts';

export const watch=[{x:26,y:35},{x:49,y:34},{x:75,y:35}];
export const drains=[24,45];
export const meltBasin={left:20,right:60,floor:20,ceiling:29} as const;
// The bottom of the timber shutter rests in a slot below the gallery floor.
export const meltGate={x:55,width:2,bottom:meltBasin.floor-1.55,top:26} as const;
export const fractures=[30,41,54];
export const hooks=[{x:24,y:31},{x:39,y:42},{x:56,y:52}];
export const beaconLanding=36;
export const hangingDrift={left:32,right:49,top:47,height:9,travel:15,floor:17};
export const falls=[
  {x:23.32,bottom:17,top:28},{x:44.32,bottom:28,top:39},{x:70.32,bottom:39,top:50}
];
export const quarryLift={x:64,bottom:16,top:48,width:7.8} as const;
export const tarnValve={x:41,y:26.85} as const;

type Point={x:number;y:number};
export class AlpinePass {
  readonly id:number;
  readonly lit=new Set<number>();
  readonly lift:{x:number;y:number;hearts:number}={x:quarryLift.x,y:quarryLift.top,hearts:1};
  private liftTarget:number=quarryLift.top;
  private liftBoarding=0;
  private wasOnLift=false;
  checkpoint?:Point;
  open=false;
  released=false;
  drop=0;
  gateRise=0;
  private lastPoolRevision=-1;
  private floatHeight=0;
  wind=0;
  time=0;
  private onIce=-1;
  readonly loads=fractures.map(()=>0);
  keyBuried:boolean;
  constructor(id:number){this.id=id;this.keyBuried=id===120;}
  get frozen(){return this.id===124 && !this.open;}
  get locked(){return [125,127,130,131].includes(this.id) && !this.open;}
  get whiteout(){return this.id===130 ? Math.min(1,Math.abs(this.wind)/20) : 0;}
  get hint(){
    switch(this.id){
      case 120:return this.checkpoint ? 'Take the key to the last ice ledge.' : undefined;
      case 124:return this.open?'The pack has thawed. Head east.':'Hold Up to climb the ice. Amber means it’s about to thaw. Jet packs freeze here.';
      case 125:return this.open?'Cross the fallen drift and shovel through the snow.':this.released?'Stand back!':'Break the timber from the left. Let the drift settle.';
      case 127:return this.open?'Ride the bubbles to the surface and jump onto the ice.':'Sink on the left. Surface for the key and valve in the air pocket.';
      case 131:return this.open?'Get past the troll and enter the portal.':`Hook the three marked overhangs from below. Reel up and jump right. ${this.lit.size}/3`;
      case 130:return this.open?'Cross the last gap in a lull.':`Stand under the bells to ring them. Wait for the whiteout to pass. ${this.lit.size}/3`;
    }
  }
  // It takes about 2.4s to climb. Show amber rungs for the last three seconds.
  frozenSeconds(rung:Ladder){return 6-(this.time+falls.indexOf(rung)*2)%8;}
  solidFall(rung:Ladder){return this.frozenSeconds(rung)>0;}
  current(p:Point,vy:number){
    if(this.id===129 && p.x>=54 && p.x<66 && p.y>30)return -4.5;
    if(this.id!==127)return vy;
    if(p.x<24 && p.y>23.5)return -5.8;
    if(this.open && p.x>=41 && p.x<44 && p.y>23.5)return -5.8;
    if(p.x>=56 && this.open)return Math.max(vy,6.4);
    return vy;
  }
  quarryHint(p:Point,hasKey:boolean,riding:boolean) {
    const {x,bottom,top}=quarryLift;
    if(hasKey && p.y>top-.5)return 'Take the key to the portal.';
    if(riding && this.lift.y===bottom && hasKey)return 'Press Up to ride the lift.';
    if(riding && this.lift.y===top && !hasKey)return 'Press Down to descend to the key.';
    if(riding)return hasKey ? 'Ride the lift to the surface.' : 'The key is at the bottom of the shaft.';
    if(!this.released && p.x>=55 && p.x<59 && p.y<20)return 'Break the timber barricade to reach the key.';
    if(Math.abs(x-p.x)<9)return hasKey ? 'Board the lift to go back up.' :
      p.y>top-3 ? 'Board the lift to reach the key below.' : 'Find the brass key at the foot of the lift.';
  }
  // Call the lift from either landing. Boarding starts a trip after a short
  // pause. Riders can stay aboard at the other end and use Up or Down to return.
  moveLift(p:Point,foot:number,riding:boolean,vertical:number,dt:number){
    const {x,bottom,top,width}=quarryLift;
    const atBottom=this.lift.y===bottom;
    const atTop=this.lift.y===top;
    if(riding){
      if(!this.wasOnLift && Math.abs(this.lift.y-this.liftTarget)<.25)this.liftBoarding=.65;
      if((vertical>0 && atBottom) || (vertical<0 && atTop)){
        this.liftTarget=vertical>0 ? top : bottom;
        this.liftBoarding=0;
      } else if(this.liftBoarding>0 && (atBottom || atTop)){
        this.liftBoarding-=dt;
        if(this.liftBoarding<=0)this.liftTarget=atBottom ? top : bottom;
      }
    } else {
      this.liftBoarding=0;
      const outsideDeck=Math.abs(p.x-x)>=width/2-.15;
      const nearShaft=Math.abs(p.x-x)<9;
      if(nearShaft && outsideDeck){
        if(foot>=top-.25 && foot<=top+2.25)this.liftTarget=top;
        if(Math.abs(foot-bottom)<.4)this.liftTarget=bottom;
      }
    }
    this.wasOnLift=riding;
    const delta=this.liftTarget-this.lift.y;
    const distance=Math.min(Math.abs(delta),8*dt);
    this.lift.y=distance===Math.abs(delta) ? this.liftTarget : this.lift.y+Math.sign(delta)*distance;
  }
  floatGate(game:Game,dt:number){
    // Measure the shared pool, so a wave at the shutter can't open it early.
    // Each reservoir holds 80 tiles of water over a 40-tile gallery.
    const cave=game.cave;
    if(cave.waterRevision!==this.lastPoolRevision){
      this.lastPoolRevision=cave.waterRevision;
      const {left,right,floor}=meltBasin;
      // The four unobstructed rows below the outlet share pressure. Spread
      // each row towards its mean without moving water out of the basin.
      // Above the pool, the two streams still fall normally.
      this.floatHeight=0;
      for(let y=floor;y<floor+4;y++){
        const start=y*WIDTH+left,end=y*WIDTH+right;
        let mass=0;
        for(let i=start;i<end;i++)mass+=cave.water[i];
        const mean=mass/(right-left);
        for(let i=start;i<end;i++)cave.water[i]+=(mean-cave.water[i])*.12;
        this.floatHeight+=mean;
      }
    }
    this.gateRise+=Math.max(-dt*2,Math.min(dt*2,this.floatHeight-this.gateRise));
  }
  step(game:Game,dt:number){
    const p=game.player.translation(),cave=game.cave;
    this.wind=game.wind;
    this.time=game.simulationTime;
    const empty=(x:number,y:number)=>!cave.solid[x+y*WIDTH];
    switch(this.id){
      case 131:{
        if(game.grapple.attached){
          const tip=game.grapple.points[0];
          hooks.forEach(({x,y},i)=>{
            if(Math.abs(tip.x-x)<5 && Math.abs(tip.y-y)<.65)this.lit.add(i);
          });
        }
        // Mining a grip away also frees the catch.
        if(cave.revision)hooks.forEach(({x,y},i)=>{if(empty(x,y))this.lit.add(i);});
        this.open=this.lit.size===hooks.length;
        break;
      }
      case 120:
        this.keyBuried=!!game.key && cave.solid[Math.floor(game.key.x)+Math.floor(game.key.y)*WIDTH]===Material.Snow;
        if(game.hasKey && !this.checkpoint && game.key)this.checkpoint={x:game.key.x,y:Math.floor(game.key.y)+.81};
        break;
      case 130:{
        if(!game.grounded)break;
        watch.forEach(({x,y},i)=>{
          if(Math.abs(p.x-x)>2.6 || Math.abs(p.y-game.footOffset-y)>.6)return;
          if(this.lit.has(i))return;
          this.lit.add(i);
          // A flyer can skip a stop. Never respawn past an unfinished one.
          for(const [index,flag] of watch.entries()){
            if(!this.lit.has(index))break;
            this.checkpoint={x:flag.x,y:flag.y+.81};
          }
        });
        this.open=this.lit.size===watch.length;
        break;
      }
      case 121:
        drains.forEach((x,i)=>{
          if(!this.lit.has(i) && (empty(x,33)||empty(x+1,33)||empty(x+2,33))){
            this.lit.add(i);
            for(let u=x;u<x+3;u++)cave.openGate(u,33,1);
          }
        });
        this.floatGate(game,dt);
        break;
      case 122:{
        const slab=fractures.findIndex(x=>p.x>=x && p.x<x+5 && game.grounded && p.y<33);
        if(slab>=0 && slab!==this.onIce && !this.lit.has(slab)){
          this.loads[slab]+=game.crates.carried?2:1;
          if(this.loads[slab]>=2){
            this.lit.add(slab);
            for(let x=fractures[slab];x<fractures[slab]+5;x++)cave.openGate(x,30,1);
          }
        }
        this.onIce=slab;
        break;
      }
      case 123:
        if(!this.released && (empty(59,16)||empty(59,17))){
          cave.openGate(59,16,2);
          this.released=true;
        }
        break;
      case 124:if(p.y>=50 && p.x>71)this.open=true;break;
      case 125:{
        if(this.open)break;
        const {left,right,top,height,travel,floor}=hangingDrift;
        if(!this.released && (empty(31,32)||empty(31,33))){
          cave.openGate(31,32,6);
          for(let x=left;x<right;x++)cave.openGate(x,top-height,height);
          this.released=true;
        }
        if(this.released){
          this.drop=Math.min(1,this.drop+dt/1.3);
          const crown=top-travel*this.drop*this.drop;
          const base=this.drop===1 ? floor : crown-height;
          if(this.drop===1){
            for(let x=left;x<right;x++)cave.closeGate(x,floor,crown-floor,Material.Snow);
            this.open=true;
          }
          if(p.x>=left && p.x<right && p.y-game.footOffset<crown && p.y+game.footOffset>base)return true;
        }
        break;
      }
      case 129:
        if(!this.open && [36,37,38,39,40].some(x=>empty(x,32))){
          this.open=true;
          for(let x=36;x<41;x++)cave.openGate(x,32,1);
        }
        break;
    }
    return false;
  }
}
