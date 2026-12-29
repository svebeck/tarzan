import type {Game} from './game.ts';
import {Material,WIDTH} from './generator.ts';
import type {Ladder} from './woodlands.ts';

export const watch=[{x:26,y:35},{x:49,y:34},{x:75,y:35}];
export const drains=[24,45];
export const meltBasin={left:20,right:60,floor:20,ceiling:29} as const;
// The bottom of the timber shutter rests in a slot below the gallery floor.
export const meltGate={x:55,width:2,bottom:meltBasin.floor-1.55,top:26} as const;
export const hooks=[{x:24,y:31},{x:39,y:42},{x:56,y:52}];
export const beaconLanding=36;
export const hangingDrift={left:32,right:49,top:47,bottom:38,bank:32,floor:23};
export const falls=[
  {x:23.32,bottom:17,top:28},{x:44.32,bottom:28,top:39},{x:70.32,bottom:39,top:50}
];
export const quarryLift={x:64,bottom:16,top:48,width:7.8} as const;
export const tarnValve={x:41,y:26.85} as const;
// Rendering and physics share the same bubble columns.
export const tarnStreams=[
  {x:20,bottom:23.5,top:40,before:-5.8,after:-5.8},
  {x:38.5,bottom:22,top:26,before:4.2,after:4.2},
  {x:42.5,bottom:23,top:26,before:0,after:-5.8},
  {x:61,bottom:22,top:41,before:-5.8,after:6.4}
] as const;
export const streamRadius=1.25;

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
  fallingSnow?:Uint8Array;
  get driftDistance(){return (hangingDrift.bottom-hangingDrift.floor)*this.drop*this.drop;}
  gateRise=0;
  private lastPoolRevision=-1;
  private floatHeight=0;
  wind=0;
  time=0;
  keyBuried:boolean;
  constructor(id:number){this.id=id;this.keyBuried=id===120;}
  get frozen(){return this.id===124 && !this.open;}
  get whiteout(){return this.id===130 ? Math.min(1,Math.abs(this.wind)/20) : 0;}
  get hint(){
    switch(this.id){
      case 120:return this.checkpoint ? 'Take the key to the last ice ledge.' : undefined;
      case 124:return this.open?'The pack has thawed. Head east.':'Hold Up to climb the ice. Amber means it’s about to thaw. Jet packs freeze here.';
      case 125:return this.open?'Cross the fallen drift and shovel through the snow.':this.released?'Stand back!':'Break the striped post. Let the snow settle.';
      case 127:return this.open?'Ride the eastern bubbles up through the ice.':'Pick through the ice. Look for an air pocket under the ridge.';
    }
  }
  // It takes about 2.4s to climb. Show amber rungs for the last three seconds.
  frozenSeconds(rung:Ladder){return 6-(this.time+falls.indexOf(rung)*2)%8;}
  solidFall(rung:Ladder){return this.frozenSeconds(rung)>0;}
  current(p:Point,vy:number){
    if(this.id===129 && Math.abs(p.x-56)<=streamRadius && p.y>30)return -4.5;
    if(this.id!==127)return vy;
    for(const stream of tarnStreams){
      if(Math.abs(p.x-stream.x)>streamRadius || p.y<stream.bottom || p.y>stream.top)continue;
      const speed=this.open ? stream.after : stream.before;
      if(speed)return speed>0 ? Math.max(vy,speed) : speed;
    }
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
        // Retire the marker if the supporting rock was mined away.
        if(cave.revision)hooks.forEach(({x,y},i)=>{if(empty(x,y))this.lit.add(i);});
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
          if(!this.checkpoint || x>this.checkpoint.x)this.checkpoint={x,y:y+.81};
        });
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
      case 123:
        if(!this.released && (empty(59,16)||empty(59,17))){
          cave.openGate(59,16,2);
          this.released=true;
        }
        break;
      case 124:if(p.y>=50 && p.x>71)this.open=true;break;
      case 125:{
        if(this.open)break;
        const {left,right,top,bottom,bank}=hangingDrift;
        if(!this.fallingSnow){
          if(!cave.revision)break;
          let intact=!empty(left-1,bank-1);
          for(let y=bank;y<bottom;y++)if(empty(left-1,y))intact=false;
          for(let x=left;x<right;x++)if(empty(x,bottom-1))intact=false;
          if(intact)break;
          // Carry the actual remaining snow through the fall, including any
          // cuts the player made before knocking out the timber support.
          this.fallingSnow=new Uint8Array(cave.solid.length);
          cave.openGate(left-1,bank,bottom-bank);
          for(let x=left;x<right;x++){
            for(let y=bottom;y<top;y++){
              const i=x+y*WIDTH;
              if(cave.solid[i]===Material.Snow)this.fallingSnow[i]=Material.Snow;
            }
            cave.openGate(x,bottom-1,top-bottom+1);
          }
          this.released=true;
        }
        const snow=this.fallingSnow;
        this.drop=Math.min(1,this.drop+dt/1.3);
        const distance=this.driftDistance;
        const x=Math.floor(p.x);
        let hit=false;
        if(x>=left && x<right){
          for(let y=bottom;y<top;y++)if(snow[x+y*WIDTH] &&
            p.y-game.footOffset<y+1-distance && p.y+game.footOffset>y-distance)hit=true;
        }
        if(this.drop===1){
          for(let x=left;x<right;x++)for(let y=bottom;y<top;y++){
            if(snow[x+y*WIDTH])cave.closeGate(x,y-distance,1,Material.Snow);
          }
          this.fallingSnow=undefined;
          this.open=true;
        }
        if(hit)return true;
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
