import {Material as M, WIDTH, HEIGHT, profile} from './generator.ts';
import type {Cave} from './cave.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';

export const lanternRig={
  shafts:[20,44],
  sourceY:42.7,
  shutterY:38,
  mirrorY:30.3,
  prismX:32.5,
  receiverY:33.7,
  warmStart:.72,chainStart:1.75,liftStart:3.18,liftEnd:4.55,returnStart:4.92,previewSeconds:5.7,
  door:{x:53.5,bottom:27,top:32,width:.85}
} as const;
export const faultSteps=[[28,41],[43,36],[59,31],[75,26],[86,21]];
const faultBottom=5;
const faultRockHeight=2;
const faultCollapseSpeed=6.15;
export const faultBase=18;
export const faultLastBreak=86;
const faultDelay=1.5;
export const bellX=30;
export function basinSheet(t:{basinFlow:number;hoistTime:number}){
  const {plug,wheel}=basinRig;
  const power=Math.sqrt(t.basinFlow);
  const height=Math.min(plug.y-wheel.y,t.hoistTime*20);
  return {x:plug.x-.67,half:.41*power,top:plug.y,bottom:plug.y-height,power,landed:height>=plug.y-wheel.y};
}
export const basinRig={
  plug:{x:43,y:44},wheel:{x:43.9,y:40.6},
  door:{x:41.5,bottom:49,top:54,width:.9},
  previewSeconds:3.85
} as const;
export const quarryBraces=[42,32] as const;
const catchTime=.52;
export const vaultTube={x:84,y:22.44,radius:12} as const;
export const vaultTakeoffs=[
  {takeoff:20,top:31,direction:1},
  {takeoff:52,top:31,direction:1},
  {takeoff:66,top:10,direction:-1}
] as const;
export const lateCaves=[
  [100,'Lantern Drift'],[101,'The Drowned Bell'],[102,'The Ember Vault'],[103,'The Last Fault']
] as const;
type Point={x:number;y:number};
type Trial='quarry'|'lantern'|'bell'|'vault'|'fault'|'basin'|'mine';
const tile=(x:number,y:number)=>x+y*WIDTH;

export class CaveTrial {
  readonly kind:Trial;
  readonly lights=[false,false];
  released=false;
  open=false;
  motion=0;
  hoistTime=0;
  basinFlow=0;
  private spillRevision=-1;
  private spilled=0;
  get hoistPreview(){
    return this.released && (this.kind==='basin' && this.hoistTime<basinRig.previewSeconds ||
      this.kind==='lantern' && this.hoistTime<lanternRig.previewSeconds);
  }
  quarryAge=0;
  readonly braceCutAt=[Infinity,Infinity];
  get bridgeFalling(){return this.kind==='quarry' && this.released && !this.open;}
  get bridgeCaught(){return this.quarryAge>=catchTime;}
  get bridgeY(){
    // Take up the slack, fall one tile onto the remaining stop, then drop eight.
    const slack=Math.min(1,Math.max(0,(this.quarryAge-.24)/(catchTime-.24)));
    return 37-slack*slack-8*this.motion*this.motion;
  }
  front=4;
  faultAge=0;
  private faultRetry=false;
  get faultImpact(){return this.kind==='fault' && this.open && !this.faultRetry;}
  turn=0;
  private vaultCheckpoint?:Point;
  get checkpoint(){
    if(this.kind==='bell' && this.open)return {x:bellX,y:35};
    return this.vaultCheckpoint;
  }
  rememberVaultBank(x:number,foot:number){
    if(this.kind!=='vault')return;
    if(x>=30.5 && x<53 && Math.abs(foot-31)<.25)this.vaultCheckpoint={x:39,y:31.81};
    if(x>=65 && x<90 && Math.abs(foot-10)<.25)this.vaultCheckpoint={x:83,y:10.81};
  }
  // The tube guides the rolling player around its bend. Rapier still integrates the motion.
  bank(p:Point,rolling:boolean,vx:number,dt:number){
    if(this.kind!=='vault')return;
    const {x,y,radius}=vaultTube;
    if(!rolling){this.turn=0;return;}
    if(!this.turn && vx>0 && p.x>=x && p.x<x+3 && Math.abs(Math.hypot(p.x-x,p.y-y)-radius)<.9 && p.y>y)
      this.turn=Math.atan2(p.x-x,p.y-y)+Number.EPSILON;
    if(!this.turn)return;
    this.turn=Math.min(Math.PI,this.turn+17/radius*dt);
    const nextX=x+radius*Math.sin(this.turn),nextY=y+radius*Math.cos(this.turn);
    if(this.turn===Math.PI)this.turn=0;
    return {vx:(nextX-p.x)/dt,vy:(nextY-p.y)/dt};
  }
  bellY=15;
  constructor(kind:Trial){this.kind=kind;}
  get locked(){return !this.open && ['lantern','fault'].includes(this.kind);}
  get keyBlocked(){return this.kind==='quarry' && !this.open;}
  hint(hasKey=false,y=Infinity) {
    switch(this.kind) {
      case 'quarry':return hasKey ? (y<28?'Head left to the door.':'Go down the steps on the right, then turn left to the door.') :
        this.open?(y>38?'Climb down to the bridge.':'Cross the bridge. The key is one ledge down.'):
        this.released?'The bridge is dropping!':
        y<32?'Climb the ladder beside the door. The key is across the pit.':
        this.lights.every(Boolean)?'Step left of the pit to drop the block into place.':
        this.lights[0]?(y>35?'Climb down to the last striped brace.':'Break the last striped brace with your pickaxe.'):
        this.lights[1]?(y<41?'Climb up to the last striped brace.':'Break the last striped brace with your pickaxe.'):
        'Break both striped braces with your pickaxe.';
      case 'lantern':
        if(this.open) return y>=38 ? 'Take the right ladder down to the open door.' : 'Go through the raised door.';
        if(this.released) return this.hoistTime<lanternRig.chainStart ? 'The receiver is warming up.' : 'The chain is pulling the door up.';
        if(y<34) return 'Climb back up to dig through the striped shutters.';
        return 'Dig through the striped shutters to power the door. '+this.lights.filter(Boolean).length+'/2';
      case 'bell':return this.open?'Swim right through the side passage, then surface.':
        this.released?'Stay under the brass dome for air. The side passage is near the top.':
        'Dive down the left well. Break the clay pin inside the diving bell.';
      case 'fault':return this.open?'Keep moving! Jump the breaks and drop down the steps.':
        'Break the striped base. Be ready to run.';
      case 'basin':return this.open?'Refuel in the basin. Fly up and left through the door.':
        this.released?'The waterwheel is lifting the door.':'Drill the striped plug to feed the waterwheel.';
      case 'mine':return 'Drill diagonally down through the purple vein, or mine across via the air pocket.';
    }
  }
  breathes(p:Point){
    return this.kind==='bell' && Math.abs(p.x-bellX)<2 && p.y>this.bellY-.3 && p.y<this.bellY+2.6;
  }
  // Buoyancy carries a swimmer inside the moving air pocket. Swimming out
  // sideways releases them immediately, and the shaft stays open for retries.
  lift(p:Point,vy:number){
    if(this.kind==='bell' && p.x>=13 && p.x<19 && p.y>16 && p.y<38 && vy<0)return -4.8;
    if(!this.breathes(p) || !this.released)return vy;
    return Math.max(vy,(this.open?0:3.2)+(this.bellY+.9-p.y)*3);
  }
  reset(cave:Cave){
    this.turn=0;
    if(this.kind==='bell' && !this.open){this.bellY=15;this.released=false;}
    if(this.kind==='fault'){
      for(let x=5;x<=this.front;x++)if(!faultGap(x))cave.closeGate(x,faultFloor(x)-2,2);
      this.front=4;
      this.faultRetry=this.open;
      this.faultAge=0;
      this.motion=this.open?1:0;
    }
  }
  isPitRock(groundY:number) {
    return this.kind==='fault' && groundY<=faultBottom+faultRockHeight+.01;
  }
  faultBreakAge(column:number) {
    if(!this.open || column<5 || column>this.front || faultGap(column))return Infinity;
    const age=this.faultAge-faultDelay-Math.abs(column-faultBase)/faultCollapseSpeed;
    return age>=0 ? age : Infinity;
  }
  faultCracked(column:number){
    return this.open && column>=5 && column<=faultLastBreak && !faultGap(column) &&
      this.faultAge>.04+Math.abs(column-faultBase)*.056 && this.faultBreakAge(column)===Infinity;
  }
  // The collapse removes footing. Only a landing can cause fall damage.
  step(cave:Cave,p:Point,dt:number){
    const empty=(x:number,y:number)=>!cave.solid[tile(x,y)];
    switch(this.kind){
      case 'quarry': {
        if(this.open)break;
        for(const [i,y] of quarryBraces.entries()){
          if(!this.lights[i] && (empty(19,y)||empty(19,y+1))){
            this.lights[i]=true;
            this.braceCutAt[i]=this.quarryAge;
            cave.openGate(19,y,2);
          }
        }
        if(!this.lights.some(Boolean))break;
        const caught=this.bridgeCaught;
        this.quarryAge+=dt;
        if(!this.bridgeCaught)break;
        if(!caught){
          for(let x=21;x<32;x++){
            cave.openGate(x,40,1);
            cave.closeGate(x,36,1);
          }
        }
        // The lower passage runs under the right bank. Keep the return
        // ladder clear until the player is safely on the left ledge.
        if(!this.released && this.lights.every(Boolean) && p.x<20.6){
          for(let x=21;x<32;x++)cave.openGate(x,36,4);
          this.released=true;
        }
        if(this.released){
          this.motion=Math.min(1,this.motion+dt*1.35);
          if(this.motion===1){
            for(let x=21;x<32;x++)cave.closeGate(x,28,4);
            this.open=true;
          }
        }
        break;
      }
      case 'lantern': {
        lanternRig.shafts.forEach((x,i)=>this.lights[i]=empty(x,lanternRig.shutterY));
        this.released=this.lights.every(Boolean);
        if(this.hoistPreview){
          const {liftStart,liftEnd}=lanternRig;
          this.hoistTime+=dt;
          const t=Math.max(0,Math.min(1,(this.hoistTime-liftStart)/(liftEnd-liftStart)));
          this.motion=t*t*(3-2*t);
          this.open=t===1;
        }
        break;
      }
      case 'bell':
        if(!this.open && (empty(32,15)||empty(32,16)) && this.breathes(p)){
          this.released=true;
          this.bellY=Math.min(34,this.bellY+dt*3.2);
          if(this.bellY===34)this.open=true;
        }
        break;
      case 'basin': {
        const {x,y}=basinRig.plug;
        // The fluid solver runs at half the physics rate. Count only water
        // that actually spills left over the lip, once per sweep.
        this.basinFlow=Math.max(0,this.basinFlow-2*dt);
        if(cave.waterRevision!==this.spillRevision){
          this.spillRevision=cave.waterRevision;
          if(empty(x,y)){
            const flow=cave.slopeFlow(x,y,-1);
            this.spilled+=flow;
            this.basinFlow=Math.max(this.basinFlow,Math.min(1,flow*3));
          }
        }
        if(!this.spilled)break;
        this.released=true;
        this.hoistTime+=dt;
        // The flywheel limits the hoist speed. Sixteen tiles of water
        // wind the full chain, leaving a little margin for the last trickle.
        if(this.hoistTime>.12 && !this.open){
          this.motion=Math.min(1,this.spilled/16,this.motion+dt*.32);
          this.open=this.motion===1;
        }
        break;
      }
      case 'fault':
        if(!this.released && (empty(18,46)||empty(18,47))){
          cave.openGate(18,46,1);
          this.released=true;
          cave.openGate(18,47,9);
        }
        if(this.released && !this.open){
          this.motion=Math.min(1,this.motion+dt*1.35);
          this.open=this.motion===1;
        } else if(this.open && (this.faultImpact || p.x>=17 || this.faultAge>0)){
          this.faultAge+=dt;
          if(this.faultAge<faultDelay)break;
          // The impact fractures the rock under the hinge first. Both
          // halves of the shelf then unzip away from the strike.
          const limit=Math.min(faultLastBreak,faultBase+Math.floor((this.faultAge-faultDelay)*faultCollapseSpeed));
          if(this.front<faultBase)this.front=faultBase-1;
          while(this.front<limit){
            const x=++this.front;
            if(!faultGap(x))cave.openGate(x,faultFloor(x)-2,2);
            const west=2*faultBase-x;
            if(west>=5 && west<x)cave.openGate(west,faultFloor(west)-2,2);
          }
        }
        break;
    }
  }
}

export const faultGap=(x:number)=>x>=39&&x<43 || x>=69&&x<75;

export function faultFloor(x:number){
  let y=46;
  for(const [from,top] of faultSteps)if(x>=from)y=top;
  return y;
}

export function caveLevel(id:number,name:string,startingGear:readonly Upgrade[]):StoryChapter{
  const solid=new Uint8Array(WIDTH*HEIGHT).fill(M.Bedrock);
  const water=new Float32Array(solid.length),lava=water.slice();
  function fill(a:number,b:number,y:number,top:number,material:number=M.Air,liquid?:Float32Array){
    for(let row=y;row<top;row++){
      solid.fill(material,tile(a,row),tile(b,row));
      if(material!==M.Air){
        water.fill(0,tile(a,row),tile(b,row));
        lava.fill(0,tile(a,row),tile(b,row));
      } else liquid?.fill(1,tile(a,row),tile(b,row));
    }
  }
  const spawn={x:8.5,y:39.81},portal={x:57.5,y:27.88};
  const trial=new CaveTrial(id===12?'quarry':id===100?'lantern':id===101?'bell':id===102?'vault':'fault');
  const chapter:StoryChapter={name,level:{layout:{solid,water,lava},spawn,startingGear,crates:[],pickups:[],trial},portal,
    objective:trial.hint() ?? ''};
  const {level}=chapter;
  function item(kind:Upgrade,x:number,y:number){
    if(!startingGear.includes(kind))level.pickups.push({kind,x,y:y+.84});
  }
  if(trial.kind==='quarry'){
    spawn.x=11.5;spawn.y=42.81;portal.x=15.5;portal.y=24.88;
    fill(6,21,42,50);fill(13,17,32,43);fill(10,21,32,37);
    fill(21,32,28,37);fill(32,38,32,39);
    // The lower shelf is visible from the passage. Its low lip keeps a
    // running jump from skipping the key before the one-way drop.
    fill(38,41,29,37);fill(41,43,29,31);fill(43,49,24,34);
    level.key={x:41.25,y:29.95};
    // Both routes join at the ladder landing, outside the locked exit alcove.
    // Once it lands, cross it and take the far steps to the lower passage.
    fill(13,43,24,28);
    fill(14,17,28,29);
    // The bridge needs a flat socket, but the old haul road dips beneath it.
    profile(solid,23,24,[-1,-1,-2,-2,-2,-1,-1],M.Air);
    profile(solid,39,24,[1,1,1,1,1],M.Stone);
    profile(solid,44,34,[1,2,3,3,4],M.Air);
    profile(solid,6,50,[-3,-3,-2,-2,-1],M.Stone);
    profile(solid,15,50,[-1,-2,-1],M.Bedrock);
    level.keyDoor={x:19.5,y:24};
    for(const y of quarryBraces)fill(19,20,y,y+2,M.Stone);
    fill(20,21,42,50,M.Bedrock);
    level.ladders=[{x:16.4,bottom:32,top:42},{x:21.7,bottom:24,top:32}];
    level.spider={x:35,y:24,left:31,right:38};
    item('pickaxe',12.5,42);
  } else if(trial.kind==='lantern'){
    fill(5,51,39,46);fill(5,64,27,35);
    fill(6,8,27,40);fill(47,49,27,40);
    for(const x of lanternRig.shafts){
      fill(x,x+1,35,37);fill(x,x+1,38,39,x===20?M.Clay:M.Stone);
    }
    fill(53,55,lanternRig.door.top,35,M.Bedrock);
    // Arch over the upper walk. Keep the shafts, mirror feet, chain and
    // descending ladder clear, even with both shutters gone.
    profile(solid,5,46,[-2,-1,-1,0,0,-1,-2,-3,-3,-2,-1],M.Stone);
    profile(solid,23,46,[1,2,3,3,4,4,4,3,3,2,1],M.Air);
    profile(solid,35,46,[-1,-2,-2,-2,-3,-2,-1],M.Bedrock);
    profile(solid,47,46,[-1,-1,-2,-3],M.Stone);
    profile(solid,24,39,[1,1,2,3,3,3,2,2,1],M.Stone);
    profile(solid,35,39,[-1,-1,-2,-2,-1,-1],M.Air);
    profile(solid,9,27,[1,2,2,2,1,1],M.Stone);
    profile(solid,23,27,[-1,-2,-2,-2,-2,-1],M.Air);
    profile(solid,35,27,[1,1,2,2,2,1,1],M.Bedrock);
    profile(solid,58,35,[-1,-2,-2,-3,-3,-3],M.Stone);
    level.ladders=[7.4,47.6].map(x=>({x,bottom:27,top:39}));
    level.roosts=[{kind:'bat',x:39.5,roof:43}];
    item('pickaxe',15,39);
  } else if(trial.kind==='bell'){
    spawn.y=38.81;portal.x=49;portal.y=38.88;
    fill(5,19,38,45);fill(13,19,15,38,M.Air,water);
    fill(19,26,15,19,M.Air,water);fill(26,34,15,38,M.Air,water);
    fill(26,34,38,43);fill(32,33,15,17,M.Clay);
    fill(34,47,34,38,M.Air,water);fill(42,53,38,46);
    fill(47,48,36,38);
    // A flooded sump between the wells, with a shallower sill at the outlet.
    fill(18,25,14,15,M.Air,water);fill(20,24,13,14,M.Air,water);
    fill(21,24,18,19,M.Stone);
    fill(37,42,34,35,M.Stone);
    profile(solid,5,45,[-3,-3,-2,-2,-1,-1],M.Stone);
    profile(solid,13,45,[1,2,3,3,2,1],M.Air);
    profile(solid,43,46,[-1,-2,-2,-1,0,0,-1,-1,-2,-3],M.Bedrock);
    item('shovel',10.5,38);
  } else if(trial.kind==='vault'){
    chapter.objective='Double-tap Down to roll.';
    spawn.y=31.81;portal.x=11;portal.y=10.88;
    fill(4,98,31,49);fill(5,20,38,49,M.Bedrock);
    fill(19,30,35,49,M.Bedrock);
    fill(71,98,31,34,M.Bedrock);
    fill(84,98,43,49,M.Bedrock);
    // Catch short jumps on the near ramp. The far side drops into lava.
    for(const [lip,end] of [[22,30],[54,71]]){
      fill(lip,end,19,31);
      fill(lip,end,19,23,M.Air,lava);
      for(let x=lip;x<lip+6;x++)fill(x,x+1,23,29-Math.floor((x-lip)/2),M.Bedrock);
    }
    // The high bank curls back under the lake to a third, westbound leap.
    fill(5,98,10,17);
    fill(84,98,17,34);
    for(let x=84;x<94;x++){
      const height=Math.floor(Math.sqrt(100-(x-84)**2));
      fill(x,x+1,22-height,22+height,M.Bedrock);
    }
    fill(42,64,3,10);fill(42,64,3,6,M.Air,lava);
    // Runways stay level. Carve vaults above the racing line and leave
    // headroom below the lava beds for the westbound jump.
    profile(solid,6,38,[-3,-3,-2,-1,0,0,0,-1,-1,-2],M.Stone);
    profile(solid,30,49,[-6,-6,-5,-4,-4,-3,-2,-1],M.Bedrock);
    profile(solid,42,49,[-1,-2,-3,-5,-5,-5,-4,-3,-2,-2,-1],M.Stone);
    profile(solid,62,49,[-1,-2,-3,-3,-2,-1],M.Bedrock);
    profile(solid,75,49,[-1,-2,-3,-4,-5,-5,-5,-6,-6],M.Stone);
    profile(solid,5,17,[-3,-3,-2,-2,-1],M.Stone);
    profile(solid,13,17,[1,2,3,3,4,4,3,2,1],M.Air);
    profile(solid,25,17,[-1,-2,-2,-1],M.Bedrock);
    profile(solid,32,17,[1,1,2,2,2,1],M.Air);
    profile(solid,42,17,[1,2,3,4,4,5,6,6,5,4,3,2,1],M.Air);
    profile(solid,62,17,[1,1,1,1],M.Air);
    profile(solid,72,17,[-1,-2,-2,-1,-1],M.Stone);
    level.ladders=[{x:22.68,bottom:27,top:31},{x:54.68,bottom:27,top:31}];
    item('roll',11,31);
  } else {
    spawn.y=46.81;portal.x=94;portal.y=21.88;
    fill(5,98,faultBottom,58);
    // Exposed bedrock teeth mark the lethal floor below the broken bridge.
    for(let x=6;x<98;x+=2) {
      const height=x%6===0 ? faultRockHeight : 1;
      fill(x,x+1,faultBottom,faultBottom+height,M.Bedrock);
    }
    for(let x=5;x<98;x++){
      const y=faultFloor(x);
      if(faultGap(x))continue;
      fill(x,x+1,y-2,y,M.Bedrock);
      if(x>=29)fill(x,x+1,y+11,58,M.Bedrock);
    }
    fill(18,19,46,48,M.Stone);fill(18,19,48,56,M.Bedrock);
    profile(solid,5,58,[-5,-4,-4,-3,-2,-1],M.Stone);
    profile(solid,21,58,[-1,-2,-3,-4,-4,-5,-6,-7],M.Bedrock);
    profile(solid,44,47,[-1,-2,-2,-3,-4,-3,-2,-1],M.Stone);
    profile(solid,86,32,[-2,-2,-1,0,0,0,-1,-2,-3,-4,-4,-5],M.Bedrock);
    level.roosts=[{kind:'spider',x:54.5,roof:47},{kind:'bat',x:81.5,roof:37}];
    item('pickaxe',11,46);
    item('spin',14,46);
  }
  return chapter;
}
