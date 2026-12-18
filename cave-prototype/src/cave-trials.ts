import {Material as M, WIDTH, HEIGHT} from './generator.ts';
import type {Cave} from './cave.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';

export const shafts=[20,44];
export const faultSteps=[[28,41],[43,36],[59,31],[75,26],[86,21]];
export const bellX=30;
export const lateCaves=[
  [100,'Lantern Drift'],[101,'The Drowned Bell'],[102,'The Ember Vault'],[103,'The Last Fault']
] as const;
type Point={x:number;y:number};
type Trial='quarry'|'lantern'|'bell'|'vault'|'fault'|'basin'|'mine'|'seam'|'lock';
const tile=(x:number,y:number)=>x+y*WIDTH;

export class CaveTrial {
  readonly kind:Trial;
  readonly lights=[false,false];
  released=false;
  open=false;
  motion=0;
  front=4;
  turn=0;
  shield=false;
  get checkpoint(){
    if(this.kind==='bell' && this.open)return {x:bellX,y:35};
  }
  // The vault's bank carries momentum through a half-turn. Guide the
  // velocity along the inner rail and leave integration to Rapier.
  bank(p:Point,rolling:boolean,landings:number,dt:number){
    if(this.kind!=='vault'||landings!==2)return;
    if(!this.turn && p.x>=84 && p.x<85 && p.y>33 && p.y<35 && rolling)this.turn=(p.x-84)/12+Number.EPSILON;
    if(!this.turn)return;
    this.turn=Math.min(Math.PI,this.turn+17/12*dt);
    const x=84+12*Math.sin(this.turn),y=22.44+12*Math.cos(this.turn);
    if(this.turn===Math.PI)this.turn=0;
    return {vx:(x-p.x)/dt,vy:(y-p.y)/dt};
  }
  bellY=15;
  constructor(kind:Trial){this.kind=kind;}
  get locked(){return !this.open && ['quarry','bell','lantern','basin','fault'].includes(this.kind);}
  get hint() {
    switch(this.kind) {
      case 'quarry':return this.open?'Cross the block, drop down the far steps, then turn left beneath it.':
        this.lights.every(Boolean)?'Stand clear of the pit.':this.lights[0]?'Climb down the ladder and cut the lower brace.':
        this.lights[1]?'Climb up to cut the upper brace.':
        'Break both striped braces beside the suspended block.';
      case 'lantern':return this.open?'The gate is lit. Follow the lower gallery east.':
        this.released?'Dig down into the glowing rock between the two light shafts.':
        'Open both capped skylights from above. '+this.lights.filter(Boolean).length+'/2 lit';
      case 'bell':return this.open?'Swim right through the open sluice, then surface.':
        this.released?'Stay under the brass dome for air. Swim right when it docks.':
        'Dive down the left well. Break the clay pin inside the diving bell.';
      case 'fault':return this.open?'Keep moving! Jump the breaks and drop down the steps.':
        'Break the cracked foot of the pillar. Cross as soon as it lands.';
      case 'basin':return this.open?'Refuel on the drained shelf. Fly up, then skim left below the roof.':
        'Fly left into the pool. Drill left through the purple drain to expose a refuelling shelf.';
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
      this.motion=this.open?1:0;
    }
  }
  // Only terrain edits go through Cave, keeping collision, fluids and the
  // visible contour in sync. Return true when the collapse catches the player.
  step(cave:Cave,p:Point,dt:number){
    const empty=(x:number,y:number)=>!cave.solid[tile(x,y)];
    switch(this.kind){
      case 'quarry': {
        if(this.open)break;
        this.lights[0]=empty(19,42)||empty(19,43);
        this.lights[1]=empty(19,32)||empty(19,33);
        if(this.lights.every(Boolean) && (p.x<20.6 || p.x>32.4)){
          if(!this.released)for(let x=21;x<32;x++)cave.openGate(x,37,4);
          this.released=true;
          this.motion=Math.min(1,this.motion+dt*1.35);
          if(this.motion===1){
            for(let x=21;x<32;x++)cave.closeGate(x,28,4);
            this.open=true;
          }
        }
        break;
      }
      case 'lantern': {
        shafts.forEach((x,i)=>this.lights[i]=empty(x,38));
        this.released=this.lights.every(Boolean);
        if(!this.open && this.released && empty(32,26)){
          this.open=true;
          cave.openGate(53,27,8);
        }
        break;
      }
      case 'bell':
        if(!this.open && (empty(32,15)||empty(32,16)) && this.breathes(p)){
          this.released=true;
          this.bellY=Math.min(34,this.bellY+dt*3.2);
          if(this.bellY===34){
            this.open=true;
            cave.openGate(34,34,4);
          }
        }
        break;
      case 'basin':
        if(!this.open && empty(43,44) && cave.water[tile(46,44)]<.12){
          this.open=true;
          cave.openGate(41,44,10);
        }
        break;
      case 'fault':
        if(p.y<faultFloor(Math.floor(p.x))-7)return true;
        if(!this.released && (empty(18,46)||empty(18,47))){
          cave.openGate(18,46,1);
          this.released=true;
          cave.openGate(18,47,9);
        }
        if(this.released && !this.open){
          this.motion=Math.min(1,this.motion+dt*1.7);
          if(this.motion===1){
            for(let x=18;x<28;x++)cave.closeGate(x,44,2);
            this.open=true;
          }
        } else if(this.open && (p.x>=17 || this.motion>1)){
          this.motion+=dt;
          const limit=Math.min(86,Math.floor(10+(this.motion-1)*6.15));
          while(this.front<limit){
            const x=++this.front;
            cave.openGate(x,faultFloor(x)-2,2);
          }
          if(p.x<this.front+.3)return true;
        }
        break;
    }
    return false;
  }
}

const faultGap=(x:number)=>x>=39&&x<43 || x>=69&&x<75;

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
    objective:trial.hint ?? 'Double-tap Down to roll. Jump at the gold arrows and land on all three glowing banks.'};
  const {level}=chapter;
  function item(kind:Upgrade,x:number,y:number){
    if(!startingGear.includes(kind))level.pickups.push({kind,x,y:y+.84});
  }
  if(trial.kind==='quarry'){
    spawn.x=11.5;spawn.y=42.81;portal.x=26.5;portal.y=24.88;
    fill(6,21,42,50);fill(13,17,32,43);fill(10,21,32,37);
    fill(21,32,28,37);fill(32,38,32,39);
    fill(38,43,29,37);fill(43,49,24,34);
    // Behind the pit the steps wrap under the dropped slab.
    fill(23,43,24,28);
    fill(19,20,42,44,M.Stone);fill(19,20,32,34,M.Stone);
    fill(20,21,42,50,M.Bedrock);
    level.ladders=[{x:16.4,bottom:32,top:42},{x:21.7,bottom:28,top:32}];
    level.spider={x:35,y:24,left:31,right:38};
    item('pickaxe',12.5,42);
  } else if(trial.kind==='lantern'){
    fill(5,51,39,46);fill(5,64,27,35);
    fill(6,8,27,40);fill(47,49,27,40);
    for(const x of shafts){
      fill(x,x+1,35,37);fill(x,x+1,38,39,x===20?M.Clay:M.Stone);
    }
    fill(29,36,26,27,M.Stone);fill(53,54,27,35,M.Bedrock);
    level.ladders=[7.4,47.6].map(x=>({x,bottom:27,top:39}));
    level.roosts=[{kind:'bat',x:38.5,roof:35}];
    item('pickaxe',15,39);
  } else if(trial.kind==='bell'){
    spawn.y=38.81;portal.x=49;portal.y=38.88;
    fill(5,19,38,45);fill(13,19,15,38,M.Air,water);
    fill(19,26,15,19,M.Air,water);fill(26,34,15,38,M.Air,water);
    fill(26,34,38,43);fill(32,33,15,17,M.Clay);
    fill(35,47,34,38,M.Air,water);fill(42,53,38,46);
    fill(47,48,36,38);
    item('shovel',10.5,38);
  } else if(trial.kind==='vault'){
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
    level.ladders=[{x:22.68,bottom:29,top:31},{x:54.68,bottom:29,top:31}];
    level.course=[
      {direction:1,lip:22,top:31,left:30,right:54,y:31,restart:8,takeoff:20},
      {direction:1,lip:54,top:31,left:71,right:84,y:34,restart:39,takeoff:52},
      {direction:-1,lip:64,top:10,left:8,right:42,y:10,restart:83,takeoff:66}
    ];
    item('roll',11,31);
  } else {
    spawn.y=46.81;portal.x=94;portal.y=21.88;
    fill(5,98,5,58);
    for(let x=5;x<98;x++){
      const y=faultFloor(x);
      if(x>=20&&x<28 || faultGap(x))continue;
      fill(x,x+1,y-2,y,M.Bedrock);
      if(x>=29)fill(x,x+1,y+11,58,M.Bedrock);
    }
    fill(18,19,46,48,M.Stone);fill(18,19,48,56,M.Bedrock);
    level.roosts=[{kind:'spider',x:54.5,roof:47},{kind:'bat',x:81.5,roof:37}];
    item('pickaxe',11,46);
    item('spin',14,46);
  }
  return chapter;
}
