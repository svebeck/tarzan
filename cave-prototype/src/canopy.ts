import RAPIER from '@dimforge/rapier2d-compat';
import { type Patrol, type PatrolKind, patrolBetween, bossPatrol } from './enemy-catalog.ts';
import {WIDTH,HEIGHT,Material as M,profile,ridge} from './generator.ts';
import type {Game,AuthoredLevel} from './game.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';
import type {ForestPlan,Ladder,Zipline} from './woodlands.ts';

export const canopyNames=[
  'Birch Bells','The Fox Trail','Pine Needle Ridge','The Watch Platforms',
  'The Timber Lift','Old Crow Bridge','Mossy Crossings','The Night Watch',
  'Lightning Oak','Ropewalk Ridge','The Sentry Pines','Grizzly Clearing'
];

export function canopyLevel(id:number,name:string,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  const surface=new Uint8Array(WIDTH).fill(26);
  const forest:ForestPlan={id,slug:'canopy',surface,trees:[],decks:[],arrows:[],lights:[],afterKey:''};
  const ladders:Ladder[]=[],ziplines:Zipline[]=[],patrols:Patrol[]=[];
  const level:AuthoredLevel={layout:{solid,water,lava:water.slice()},spawn:{x:8.5,y:26.81},
    leftBoundary:5,startingGear,pickups:[],crates:[],patrols,ladders,ziplines};
  const portal={x:92.5,y:26.88};
  let objective='';
  function fill(a:number,b:number,y:number,top:number,m:number=M.Bedrock) {
    for(let row=y;row<top;row++) solid.fill(m,row*WIDTH+a,row*WIDTH+b);
  }
  function bank(a:number,b:number,y:number) {
    surface.fill(y,a,b);fill(a,b,0,y);fill(a,b,y-3,y-1,M.Dirt);fill(a,b,y-1,y,M.Grass);
    fill(a,b,y,HEIGHT,M.Air);
  }
  function lake(a:number,b:number,bottom:number,y:number){
    bank(a,b,bottom);
    for(let row=bottom;row<y;row++) water.fill(1,row*WIDTH+a,row*WIDTH+b);
  }
  const hill=(points:[number,number][])=>ridge(points,(x,y)=>bank(x,x+1,y));
  function deck(left:number,right:number,y:number,bridge=false) {
    forest.decks.push({left,right,y,bridge});fill(left,right,y-1,y,M.Wood);
  }
  function ladder(edge:number,bottom:number,top:number,side:'left'|'right'='left') {
    ladders.push({x:edge+(side==='left'?-.68:.68),bottom,top});forest.lights.push([edge,top]);
  }
  function line(left:number,top:number,right:number,low:number,jumpOff=false) {
    ziplines.push({left,right,start:top+3.45,end:low+3.45,jumpOff,signalX:right-(jumpOff ? 2.4 : 1.6)});
    forest.lights.push([left,top+1]);
    if(!jumpOff)forest.lights.push([right,low+1]);
  }
  function gear(kind:Upgrade,x:number,y:number){
    if(!startingGear.includes(kind)) level.pickups.push({kind,x,y:y+.85});
  }
  function guard(kind:PatrolKind,left:number,right:number,y:number) {
    patrols.push(patrolBetween(kind,left,right,y));
  }
  function treetop(left:number,right:number,y:number) {
    level.spawn={x:left+3.5,y:y+.81};
    deck(left,right,y);
    forest.lights.push([left+1,y]);
  }
  // With no bank below, missing the branches uses the normal pit respawn.
  function ravine() {
    surface.fill(0);
    solid.fill(M.Air);
  }
  bank(0,WIDTH,26);
  switch(id) {
    case 160:
      hill([[17,26],[22,23],[25,23],[28,26],[32,26],[36,25],[42,29],[46,29],[53,26],
        [56,26],[60,23],[65,22],[71,26]]);
      objective='Hold Up to ride. Jump right at the second lantern, then leap across to the lake cable.';
      lake(73,95,20,25);
      treetop(6,21,34);line(18,34,32,30);
      deck(30,38,30);ladder(37,30,44);deck(37,44,44);line(42,44,51,34,true);
      deck(54,62,35);deck(65,71,35);
      guard('jay',59,67,35.65);
      deck(44,68,30,true);ladder(44,30,44,'right');
      ladder(69,35,42);deck(69,74,42);line(71,42,89,31);
      deck(87,97,31);portal.y=31.88;
      // A missed lake crossing leads back to the launch side.
      ladder(30,26,30);ladder(73,20,26,'right');
      break;
    case 161:
      objective='Dig down through the bare soil at the foot of the ridge.';
      gear('shovel',15.5,26);
      bank(18,19,25);bank(19,23,24);bank(23,27,32);
      bank(27,30,33);bank(30,40,34);bank(40,54,33);
      bank(54,73,31);bank(73,84,29);bank(84,97,28);
      hill([[31,34],[37,37],[42,33],[50,33],[57,35],[65,31],[72,30]]);
      // The gully's visible dirt floor is the roof of the first passage.
      fill(19,23,23,24,M.Dirt);fill(19,31,20,23,M.Air);fill(24,31,23,25,M.Air);
      fill(31,35,19,24,M.Air);fill(35,39,18,24,M.Air);
      fill(39,45,17,26,M.Air);
      // Dig through the low passage or climb over it into the wolf's den.
      fill(45,70,16,20,M.Air);fill(49,53,16,17,M.Dirt);
      fill(49,60,18,20);
      fill(45,70,22,27,M.Air);fill(65,70,16,27,M.Air);
      profile(solid,48,27,[1,2,2,1,1],M.Air);
      profile(solid,56,27,[-1,-1,-2,-1,-1],M.Dirt);
      ladders.push({x:44.3,bottom:17,top:22},{x:65.7,bottom:16,top:22});
      guard('wolf',49,62,22);
      fill(70,75,15,20,M.Air);fill(75,78,14,20,M.Air);
      fill(78,82,13,19,M.Air);fill(82,94,12,18,M.Air);
      forest.lights.push([17,26],[27.5,20],[41.5,17],[53.5,22],[67.5,16],[86.5,12]);
      portal.x=89.5;portal.y=12.88;
      break;
    case 162:
      objective='Double-tap Down to roll. Jump at the arrows, drop left, then race downhill to the right.';
      surface.fill(0);fill(4,97,0,HEIGHT,M.Air);
      level.spawn={x:startingGear.includes('roll') && startingGear.includes('spin') ? 91 : 94,y:51.81};
      gear('spin',92.5,51);gear('roll',90.5,51);
      fill(76,97,48,51);fill(40,54,47,50);fill(10,21,46,49);
      fill(4,30,33,41);fill(4,9,41,44);fill(51,64,32,35);fill(85,97,29,32);
      for(let x=14;x<30;x++) fill(x,x+1,41-Math.min(5,Math.floor((x-14)/2)),41,M.Air);
      // The lower run restarts uphill so there is room to rebuild speed.
      level.course=[
        {direction:-1,lip:76,top:51,left:40,right:54,y:50,restart:94,takeoff:82},
        {direction:-1,lip:40,top:50,left:10,right:21,y:49,restart:52,takeoff:47},
        {direction:1,lip:30,top:36,left:51,right:64,y:35,restart:10,restartY:41,takeoff:25},
        {direction:1,lip:64,top:35,left:85,right:97,y:32,restart:52,takeoff:58}
      ];
      portal.y=32.88;
      break;
    case 163:
      objective='Run under each axe as it swings up. Jump at the cable lantern for the high route.';
      level.grove=new Grove('watch');
      hill([[59,26],[65,22],[71,22],[79,28],[85,26],[90,24],[96,26]]);
      fill(15,57,24,26);fill(15,56,33,HEIGHT);
      profile(solid,32,33,[1,2,3,3,2,1,1],M.Air);
      deck(23,30,32);deck(43,50,32);
      ladder(57,26,41);deck(57,66,41);line(64,41,77,35,true);
      deck(80,87,36);deck(90,97,37);portal.y=37.88;
      // A missed leap leads to a defended approach underneath the nest.
      deck(68,76,30);deck(76,92,30,true);ladder(68,22,30);
      guard('bandit',80,86,30);ladder(90,30,37);
      guard('jay',83,90,37.7);
      break;
    case 164:
      objective='Set the crate on the brass plate. Ride up, then hold F or Fly and move right.';
      level.grove=new Grove('lift');gear('pickaxe',65,44);
      level.crates=[{x:19.5,y:26.45}];
      fill(13,49,22,26);fill(40,46,25,26,M.Air);bank(46,66,44);deck(66,72,44,true);deck(72,77,44);deck(86,97,55);
      hill([[49,44],[53,46],[58,47],[64,44]]);
      guard('bandit',66,71,44);portal.y=55.88;
      gear('jet',73.5,44);
      // A missed first flight lands on a catwalk with a way back to the pack.
      deck(77,95,40,true);ladder(77,40,44,'right');
      forest.arrows.push({x:76,y:44,direction:'upRight'});
      forest.lights.push([88,55]);
      break;
    case 165:
      objective='Cut the striped support at the far end. Climb down the fallen bridge into the cliff.';
      level.grove=new Grove('bridge');gear('pickaxe',12,26);
      bank(0,30,44);level.spawn.y=44.81;
      for(const p of level.pickups) p.y=44.85;
      bank(30,48,25);bank(48,97,55);
      hill([[14,44],[19,47],[23,47],[28,44]]);
      hill([[32,25],[36,22],[40,21],[46,25]]);
      fill(30,48,43,44,M.Wood);fill(48,84,25,32,M.Air);
      profile(solid,52,25,[-1,-2,-2,-3,-3,-2,-2,-1],M.Air);
      profile(solid,54,32,[-1,-2,-3,-2,-1,-1],M.Bedrock);
      profile(solid,64,32,[1,1,2,3,3,2,1],M.Air);
      profile(solid,74,32,[-1,-2,-2,-1],M.Bedrock);
      fill(48,50,25,32);fill(46,48,44,46,M.Wood);
      guard('jay',31,41,44.55);
      ladder(30,25,44,'right');guard('wolf',62,73,25);
      portal.x=80;portal.y=25.88;
      break;
    case 166:
      objective='Keep running right against the rolling logs. Jump just past the top of each one.';
      level.grove=new Grove('logs');gear('spin',12,26);lake(18,86,20,26);ladder(18,20,26,'right');
      bank(86,97,30);portal.y=30.88;
      break;
    case 167:
      objective='Jump at the cable lantern. Fly to the next light and release Fly on the branch to refuel.';
      ravine();
      treetop(6,19,32);line(17,32,35,18,true);
      deck(38,49,19);gear('jet',45,19);
      deck(63,71,34);deck(84,97,49);portal.y=49.88;
      forest.arrows.push({x:48,y:19,direction:'upRight'},{x:70,y:34,direction:'upRight'});
      forest.lights.push([39,19],[64,34],[85,49]);
      guard('jay',75,83,49.55);
      break;
    case 168:
      objective='Climb inside the split oak. Move onto a side branch when the ladder sparks.';
      level.grove=new Grove('storm');
      bank(0,97,15);level.spawn.y=15.81;
      hill([[12,15],[17,17],[20,17],[25,14],[32,12],[36,12],[43,15]]);
      fill(18,48,22,HEIGHT);fill(61,97,15,51);
      profile(solid,23,22,[1,2,3,3,2,1],M.Air);
      profile(solid,32,22,[-1,-2,-3,-3,-2,-2,-1],M.Bedrock);
      profile(solid,68,51,[1,2,2,3,4,4,4,3,2,2,1,1],M.Bedrock);
      profile(solid,81,51,[-1,-1,-2,-2,-2,-1],M.Air);
      forest.trees.push({x:45,width:3,y:15,top:58},{x:61,width:4,y:15,top:58});
      for(let i=0;i<5;i++){
        const right=i%2===0,edge=right?56:48,y=21+i*6;
        deck(edge,edge+5,y);
        forest.lights.push([edge+2,y]);
      }
      guard('jay',79,88,51.55);
      ladders.push({x:54.5,bottom:15,top:51});deck(56,61,51,true);ladder(61,45,51);portal.y=51.88;
      break;
    case 169:
      objective='Pause or jump to regain balance. Hold Up to catch the rope if you slip.';
      level.grove=new Grove('rope');
      hill([[19,26],[26,29],[33,27],[42,19],[47,17],[53,17],[61,22],[66,22],[75,28],[80,26]]);
      treetop(6,29,39);deck(69,81,39);
      ladders.push({x:81.5,bottom:26,top:39,landing:true});
      forest.lights.push([82,39]);deck(82,96,39,true);portal.y=39.88;
      break;
    case 170:
      objective='Jump at the lantern to clear the sentry and collect the key.';
      ravine();
      treetop(6,18,50);line(16,50,46,33,true);
      deck(43,49,33);guard('bandit',44,48,33);
      deck(49,58,34);gear('jet',12,50);
      level.key={x:55,y:34.85};
      forest.afterKey='Fly up to the high branch. Jump past the jay to the gate.';
      forest.arrows.push({x:57,y:34,direction:'upRight'});
      forest.lights.push([50,34],[72,49],[86,49]);
      deck(71,81,49);deck(84,97,49);
      guard('jay',79,86,49.65);
      portal.y=49.88;
      break;
    case 171:
      objective='Jump the bear’s charge. Hit the scars on his back before he turns.';
      gear('pickaxe',12,26);gear('spin',14,26);
      // Put riders back on the valley path before the campfire.
      hill([[18,26],[23,23],[29,21],[34,26]]);
      ladder(16,26,38);deck(16,23,38);line(20,38,35,26);
      fill(40,97,20,26);fill(61,63,26,29,M.Wood);
      patrols.push(bossPatrol('bear',{x:77,y:26,left:46,right:90}));
      break;
  }
  fill(0,4,0,HEIGHT);fill(97,WIDTH,0,HEIGHT);
  return {level,name,portal,forest,outdoors:true,rain:level.grove?.kind==='storm',environment:'forest',objective,
    portalEscape:id===167 ? {kind:'pack',family:true} : undefined};
}

type Challenge='oak'|'cage'|'branch'|'sluice'|'lift'|'bridge'|'logs'|'watch'|'storm'|'rope';
// The blades hang from the underside of the two watch platforms. The
// second swing is a little quicker, with a safe place to wait in between.
export const watchAxes=[
  {x:26,period:6,phase:.35},
  {x:46,period:5.5,phase:2.1}
] as const;
export const watchPivot=31.12,watchReach=4.94;
type WatchAxe=typeof watchAxes[number];
export function watchAngle(axe:WatchAxe,t:number){
  // A fast sweep near the floor and a long hang at each end of the arc.
  const s=Math.sin(2*Math.PI*t/axe.period+axe.phase);
  return 1.39*s*(1.45-.45*s*s);
}

function bladeHit(axe:WatchAxe,t:number,x:number,feet:number,head:number){
  if(Math.abs(x-axe.x)>watchReach+.32 || feet>watchPivot)return false;
  const angle=watchAngle(axe,t);
  // Three overlapping discs trace the curved edge. The handle is harmless.
  for(const arc of [-.16,0,.16]){
    const radius=arc===0 ? .54 : .45;
    const reach=watchReach-radius;
    const dx=Math.max(0,Math.abs(x-axe.x-reach*Math.sin(angle+arc))-.24);
    const y=watchPivot-reach*Math.cos(angle+arc);
    const dy=Math.max(0,feet-y,y-head);
    if(dx*dx+dy*dy<radius*radius)return true;
  }
  return false;
}
// Leave time to climb two ladder sections and step off before the next bolt.
// Negative during the approach, positive for the 300 ms live strike.
export function stormPhase(t:number){return t%4.5-4.2;}
export function thunderDue(previous:number,current:number){
  return stormPhase(previous)<.12 && stormPhase(current)>=.12;
}
export function ropeHeight(t:number,x:number){
  return 39-Math.sin(Math.PI*(x-29)/40)*(1.4+.55*Math.sin(t*2));
}

// The upper edge runs from the stump to the ladder. Art and collision
// share this transform so the landed oak needs no terrain underneath.
const run=5.6,rise=3.25,thickness=2.1;
export const windbreakLog={
  left:60.5,base:45,length:Math.hypot(run,rise),thickness,angle:Math.atan2(rise,run),
  pose(progress:number){
    const t=progress*progress;
    const angle=Math.PI/2+(this.angle-Math.PI/2)*t;
    const hinge=58.5-thickness/2;
    return {angle,x:hinge+(this.left-hinge)*t+this.length/2*Math.cos(angle)+thickness/2*Math.sin(angle),
      y:this.base+this.length/2*Math.sin(angle)-thickness/2*Math.cos(angle)};
  },
  surface(x:number){return this.base+(x-this.left)*rise/run;}
};

export const vaultRungs={x:66.31,top:49,bottom:29};
export const vaultFloor=24;
// The upper surface rolls back toward the starting bank. Match the speed
// of the bark at the crown to the drift applied to a standing rider.
export const mossRadius=1.94,mossSpeed=2.55;
const mossTop=(i:number)=>27.28+i*.34;
export function mossHeight(dx:number){
  return Math.sqrt(Math.max(0,mossRadius*mossRadius-dx*dx))-mossRadius;
}
export class Grove {
  readonly sluiceLadder?:Ladder;
  landedLog?:RAPIER.Collider;
  readonly kind:Challenge;
  readonly supports:{x:number;y:number;hearts:number;width:number;angle:number}[]=[];
  // Only a physical obstacle can lock the exit. Rope tricks and safe
  // landings on the far deck never need a separate completion trigger.
  get locked() {return !this.open && (this.kind==='oak' || this.kind==='cage' || this.kind==='branch' || this.kind==='lift' || this.kind==='bridge');}
  open=false;
  progress=0;
  balance=0;
  slipping=0;
  constructor(kind:Challenge) {
    this.kind=kind;
    const floor=(x:number,y:number,width:number)=>this.supports.push({x,y,width,hearts:1,angle:0});
    if(kind==='lift') floor(42,26.05,5);
    if(kind==='sluice'){
      floor(65.5,24.04,3.8);
      this.sluiceLadder={...vaultRungs};
    }
    if(kind==='logs') for(let i=0;i<7;i++) floor(25.75+9.1*i,mossTop(i),2*mossRadius);
    if(kind==='rope') floor(29,39,2);
  }

  update(g:Game,ride:{x:number;y:number}|undefined,axis:number,vertical:number) {
    const {x,y}=g.player.translation(),t=g.simulationTime,foot=y-g.footOffset;
    const {cave}=g,tile=(u:number,v:number)=>cave.solid[u+v*WIDTH];
    const [platform]=this.supports;
    switch(this.kind) {
      case 'oak':
        if(!this.open && x>41 && x<58 && y<30) {
          this.open=true;
          for(let u=72;u<75;u++) cave.openGate(u,35,2);
        }
        break;
      case 'cage':
        if(!tile(69,44) || !tile(69,45)) this.open=true;
        if(this.open && g.key) {
          g.key.y=Math.max(44.9,g.key.y-.14);
          this.progress=52-g.key.y;
        }
        break;
      case 'branch':
        if(!this.open && ![57,58,59].some(u=>tile(u,45)&&tile(u,46))) {
          this.open=true;
          for(let u=57;u<60;u++) cave.openGate(u,45,9);
        }
        if(this.open && this.progress<1) {
          this.progress=Math.min(1,this.progress+.036);
          if(this.progress===1) {
            const log=windbreakLog,pose=log.pose(1);
            this.landedLog=g.physics.createCollider(RAPIER.ColliderDesc.cuboid(log.length/2,log.thickness/2)
              .setRotation(pose.angle).setTranslation(pose.x,pose.y).setFriction(0));
            // Catch a runner at the hinge without moving anyone below the log.
            const top=log.surface(x);
            if(x>=log.left-.25 && x<=log.left+run && foot<top && y>top-log.thickness)
              g.player.setTranslation({x,y:top+g.footOffset},true);
          }
        }
        break;
      case 'sluice': {
        // On a return trip after drowning, leave a way back into the flooded shaft.
        if(this.progress && x<63 && tile(63,24)) cave.openGate(63,24,3);
        if(!this.progress && x>64.5 && x<67 && y<30) {
          this.progress=1;
          cave.closeGate(63,24,6);
        }
        if(this.progress===1 && [24,25,26,27].some(row=>!tile(67,row))) {
          this.progress=2;
          cave.openGate(67,24,17);
        }
        const surface=cave.waterSurfaceAt(65,24.1);
        if(surface>24) platform.y=Math.min(surface+.16,platform.y+.19);
        // Contact with the log releases a rope extension for a fallen rider.
        // Gravity Boots keep the miner on the bottom after a missed transfer.
        const ladder=this.sluiceLadder!;
        if(platform.y>=vaultRungs.bottom)this.open=true;
        if(this.open)ladder.bottom=Math.max(vaultFloor,ladder.bottom-.1);
        break;
      }
      case 'lift': {
        if(!g.crates.active.size && Math.abs(x-19.5)>1.5) g.crates.spawn({x:19.5,y:26.45});
        for(const box of g.crates.active.values()) {
          const p=box.body.translation();
          if(box!==g.crates.carried && Math.abs(p.x-36)<1.7 && Math.abs(p.y-26.35)<.2 &&
            Math.abs(box.body.linvel().x)<.4) this.open=true;
        }
        if(this.open) {
          // Wait for boarding at the bottom. Return automatically for a missed ride.
          if(this.progress || ride===platform) this.progress=(this.progress+1)%570;
          platform.y=26.05+18*Math.min(1,this.progress/225,(570-this.progress)/225);
        }
        break;
      }
      case 'bridge':
        if(!this.progress && (!tile(46,44)||!tile(47,44)||!tile(46,43))) {
          for(let u=30;u<48;u++) cave.openGate(u,43,3);
          this.progress=.01;
        }
        if(this.progress && !this.open) {
          this.progress=Math.min(1,this.progress+.023);
          if(this.progress===1) {
            this.open=true;
            for(const u of [48,49]) cave.openGate(u,25,7);
            g.ladders.push({x:47.35,bottom:25,top:44});
          }
        }
        break;
      case 'logs':
        this.supports.forEach((s,i)=>{
          s.angle=i*1.6+t*mossSpeed/mossRadius;
          s.y=mossTop(i)+.13*Math.sin(t*2+i);
        });
        break;
      case 'watch':
        if(watchAxes.some(axe=>bladeHit(axe,t,x,foot,y+g.footOffset)))return 'pendulum';
        break;
      case 'storm':
        if(stormPhase(t)>0 && Math.abs(x-54.5)<1.5 && foot<51) return 'magic';
        break;
      case 'rope': {
        platform.x=x;platform.y=ropeHeight(t,x);
        const over=x>28.8 && x<69.2;
        if(!over || foot<platform.y-2 || g.jumped) {
          this.slipping=this.balance=0;
        }else if(ride===platform && !this.slipping){
          // A short stop near the middle is enough to cross at walking speed.
          if(Math.abs(axis)<.1)this.balance-=Math.sign(this.balance)*Math.min(.04,Math.abs(this.balance));
          else this.balance+=.0038*(axis+.55*Math.sin(2*t));
          if(Math.abs(this.balance)>1)this.slipping=1;
        }
        if(this.slipping && vertical>0 && foot>=platform.y-1.6) {
          this.slipping=this.balance=0;
          g.player.setTranslation({x,y:platform.y+g.footOffset},true);
          g.player.setLinvel({x:0,y:0},true);
        }
        platform.hearts=over && !this.slipping ? 1 : 0;
        break;
      }
    }
  }
}
