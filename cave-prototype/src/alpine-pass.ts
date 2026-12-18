import type {Game} from './game.ts';
import {Material,WIDTH} from './generator.ts';
import type {Ladder} from './woodlands.ts';

export const needles=[{x:30,y:29},{x:60,y:34}];
export const watch=[{x:26,y:35},{x:49,y:34},{x:75,y:35}];
export const drains=[24,45];
export const fractures=[30,41,54];
export const hooks=[{x:24,y:31},{x:39,y:42},{x:56,y:52}];
export const mirrors=[29,64];
export const falls=[
  {x:23.32,bottom:17,top:28},{x:44.32,bottom:28,top:39},{x:70.32,bottom:39,top:50}
];

type Point={x:number;y:number};
export class AlpinePass {
  readonly id:number;
  readonly lit=new Set<number>();
  readonly lift={x:64,y:16,hearts:1};
  checkpoint?:Point;
  open=false;
  released=false;
  drop=0;
  wind=0;
  time=0;
  private onIce=-1;
  readonly loads=fractures.map(()=>0);
  constructor(id:number){this.id=id;}
  get frozen(){return this.id===124 && !this.open;}
  get locked(){return [120,121,123,125,126,127,130,131].includes(this.id) && !this.open;}
  get whiteout(){return this.id===130 ? Math.min(1,Math.abs(this.wind)/20) : 0;}
  get hint(){
    switch(this.id){
      case 120:return this.open?'Follow the ice steps to the portal.':`Land a spin jump on both pennants. ${this.lit.size}/2`;
      case 121:return this.open?'Go down either drain. Swim right and climb to the portal.':
        `Mine down through both striped drains. Climb back up the rungs. ${this.lit.size}/2`;
      case 123:return this.open?'Leave the lift to the right.':this.released?'Stand on the lift and ride it through the key.':'Mine down the steps. Break the wooden brake at the bottom.';
      case 124:return this.open?'The pack has thawed. Head east.':'Hold Up to climb the ice. Amber means it’s about to thaw. Jet packs freeze here.';
      case 125:return this.open?'Cross the fallen drift and shovel through the snow.':this.released?'Stand back!':'Break the timber from the left. Let the drift settle.';
      case 126:return this.open?'Follow the beam to the open gate.':`Use Hands on snow. Throw at the brass mirrors from close range. ${this.lit.size}/2`;
      case 127:return this.open?'Ride the bubbles to the surface and jump onto the ice.':'Sink on the left. Surface for the key halfway under the lake. Swim east.';
      case 131:return this.open?'Get past the troll and enter the portal.':`Hook the three marked overhangs from below. Reel up and jump right. ${this.lit.size}/3`;
      case 130:return this.open?'Cross the last gap in a lull.':`Stand under the bells to ring them. Wait for the whiteout to pass. ${this.lit.size}/3`;
    }
  }
  // It takes about 2.4s to climb. Show amber rungs for the last three seconds.
  frozenSeconds(rung:Ladder){return 6-(this.time+falls.indexOf(rung)*2)%8;}
  solidFall(rung:Ladder){return this.frozenSeconds(rung)>0;}
  snowball(p:Point){
    if(this.id!==126)return false;
    const i=mirrors.findIndex(x=>Math.abs(p.x-x-.5)<1 && p.y>33.8 && p.y<36.5);
    if(i<0)return false;
    this.lit.add(i);
    return true;
  }
  current(p:Point,vy:number){
    if(this.id===129 && p.x>=54 && p.x<66 && p.y>30)return -4.5;
    if(this.id!==127)return vy;
    if(p.x<24 && p.y>23.5)return -5.8;
    if(this.open && p.x>=41 && p.x<44 && p.y>23.5)return -5.8;
    if(p.x>=56 && this.open)return Math.max(vy,6.4);
    return vy;
  }
  // The lift returns when the rider steps off. Only a ride to the top
  // energises the portal, even if a flyer picked up the key beforehand.
  moveLift(riding:boolean,dt:number){
    if(!this.released)return;
    const lift=this.lift;
    lift.y=Math.min(48,Math.max(16,lift.y+(riding?5:-7)*dt));
    if(lift.y===48)this.open=true;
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
      case 120:case 130:{
        const flags=this.id===120?needles:watch;
        if(!game.grounded || (this.id===120&&!game.spinning))break;
        flags.forEach(({x,y},i)=>{
          if(Math.abs(p.x-x)>2.6 || Math.abs(p.y-game.footOffset-y)>.6)return;
          if(this.lit.has(i))return;
          this.lit.add(i);
          // A flyer can skip a stop. Never respawn past an unfinished one.
          for(const [index,flag] of flags.entries()){
            if(!this.lit.has(index))break;
            this.checkpoint={x:flag.x,y:flag.y+.81};
          }
        });
        this.open=this.lit.size===flags.length;
        break;
      }
      case 121:
        drains.forEach((x,i)=>{
          if(!this.lit.has(i) && (empty(x,33)||empty(x+1,33)||empty(x+2,33))){
            this.lit.add(i);
            for(let u=x;u<x+3;u++)cave.openGate(u,33,1);
          }
        });
        this.open=this.lit.size===drains.length;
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
        if(!this.released && (empty(60,16)||empty(60,17))){
          cave.openGate(60,16,2);
          this.released=true;
        }
        break;
      case 124:if(p.y>=50 && p.x>71)this.open=true;break;
      case 125:{
        if(this.open)break;
        if(!this.released && (empty(31,32)||empty(31,33))){
          cave.openGate(31,32,6);
          for(let x=32;x<49;x++)cave.openGate(x,38,9);
          this.released=true;
        }
        if(this.released){
          this.drop=Math.min(1,this.drop+dt/1.3);
          if(this.drop===1){
            for(let x=32;x<49;x++)cave.closeGate(x,17,15,Material.Snow);
            this.open=true;
          }
          if(p.x>=32 && p.x<49 && p.y<47-15*this.drop*this.drop)return true;
        }
        break;
      }
      case 126:
        if(!this.open && this.lit.size===mirrors.length){
          this.open=true;
          for(const x of [76,77])cave.openGate(x,34,8);
        }
        break;
      case 129:
        if(!this.open && [36,37,38,39,40].some(x=>empty(x,32))){
          this.open=true;
          for(let x=36;x<41;x++)cave.openGate(x,32,1);
        }
        break;
      case 127:
        if(game.hasKey && !this.open){
          this.open=true;this.checkpoint={x:39,y:27.5};
        }
        break;
    }
    return false;
  }
}
