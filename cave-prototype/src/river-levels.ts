import {reinforceFloor} from './cave.ts';
import { type Patrol, type PatrolKind, patrol, bossPatrol } from './enemy-catalog.ts';
import {Material as M, WIDTH, HEIGHT, ridge} from './generator.ts';
import {environmentLevel} from './environments.ts';
import type {JunglePlan} from './jungle-levels.ts';
import type {Upgrade} from './upgrades.ts';
import {scales} from './temple-scales.ts';
import {RiverTrial,coilGate,goldenBloom,mangroveCell,briars,gardenBeds,ferryWidth,ferryStart} from './river-trial.ts';

// IDs are saved chapter IDs. Each river has its own cross section and route.
export function riverLevel(id:number,name:string,gear:readonly Upgrade[]) {
  const patrols:Patrol[]=[];
  const j:JunglePlan={id,name,slug:'river-'+id,ground:[],pools:[],vines:[],walls:[],thorns:[],
    objective:'',props:{reeds:[],fern:[],obelisk:[]},exit:92.5,hints:[],patrols,pickups:[],ladders:[]};
  const trial=new RiverTrial(id);
  const patches:number[][]=[];
  const fill=(x:number,end:number,y:number,top:number,material:number=M.Bedrock)=>patches.push([x,end,y,top,material]);
  const bank=(end:number,y:number,m:number=M.Grass)=>j.ground.push([end,y,m]);
  function slope(points:[number,number][],m:number=M.Grass) {
    ridge(points,(x,y)=>bank(x+1,y,m));
  }
  function pool(x:number,end:number,bottom=19,top=25) {
    bank(end,bottom,M.Bedrock);
    j.pools.push([x,end,top]);
  }
  function ladder(edge:number,base:number,top:number,right=false) {
    j.ladders!.push({x:edge+(right?.69:-.69),bottom:base,top});
  }
  function vine(x:number,y:number,end:number) {j.vines.push({x,y,length:y-end});}
  function curtain(x:number,bottom:number,top:number) {j.walls.push({x,bottom,top});}
  function key(x:number,y:number) {j.key={x,y:y+.85};}
  function enemy(kind:PatrolKind,x:number,y:number,r=2) {
    patrols.push(patrol(kind,x,y,r));
  }
  function supply(kind:Upgrade,x:number,y=26) {
    j.pickups.push({kind,x,y:y+.85});
  }
  let spawnY=26,spawnX=10.5,exitY=26;
  switch(id) {
    case 140:
      j.objective='Swing across the reeds. Missed a vine? Hold Up at the far bank to climb out.';
      bank(19,26);pool(19,29);bank(44,26);pool(44,59);bank(69,26);pool(69,79);bank(WIDTH,26);
      ladder(29,19,26);ladder(59,19,26);ladder(79,19,26);
      vine(23,35,26.4);vine(48,36,26.4);vine(55,37,26.6);vine(73,35,26.4);
      enemy('monkey',34,31,1);enemy('snake',83,26);curtain(64,26,34);
      break;
    case 141:
      j.objective='Weigh down each small lily to lift its partner. Jump to the white flower before it sinks.';
      bank(18,26);slope([[18,19],[21,19],[26,21],[34,19],[41,19],[45,17],[53,21],[57,21],[62,19]],M.Bedrock);
      j.pools.push([18,62,25]);bank(WIDTH,33);
      for(let i=0;i<4;i++) {
        trial.pad('lily',19.7+i*11,25.65+i*2,4.6);
        trial.pad('flower',25+i*11,24.6+i*2,4.6);
      }
      enemy('piranha',32,23,10);ladder(18,19,26,true);ladder(40,19,30,true);
      exitY=33;j.exit=73;
      break;
    case 142:
      j.objective='Cut the mooring. Duck under the briars and jump over the thorny root.';
      bank(20,26);slope([[20,19],[25,19],[32,17],[39,18],[46,20],[54,17],[65,20],[71,19],[73,19]],M.Bedrock);
      j.pools.push([20,73,25]);bank(WIDTH,26);
      curtain(19,26,30);
      trial.pad('raft',ferryStart,26,ferryWidth);
      // Only the escape scene brings the second raft into the river.
      trial.pad('raft',ferryStart+ferryWidth+.5,26,ferryWidth);
      trial.escapeRaft!.hearts=0;
      for(const x of briars) fill(x,x+3,28,33,M.Wood);
      enemy('piranha',45,23,17);ladder(20,19,26,true);ladder(73,19,26);
      j.exit=81;
      break;
    case 143:
      j.objective='Take the key on the hanging log. A crocodile bite can lower it.';
      bank(14,26);slope([[14,26],[18,29],[23,26],[25,26]]);pool(25,54);bank(WIDTH,34);
      fill(25,29,24,26,M.Wood);
      enemy('crocodile',32,24.5,3);enemy('piranha',44,23,6);
      trial.pad('log',33,33,7);vine(40,41,29);vine(48,43,30);
      ladder(25,19,26,true);ladder(33.69,19,26.6);ladder(54,19,34);
      key(33,33);j.exit=66;exitY=34;
      break;
    case 144:
      j.objective='Watch the gold eyes. Wait inside the stone shelters, then run between snapping jaws.';
      bank(18,26);bank(74,26,M.Bedrock);pool(74,81);bank(WIDTH,27);
      fill(18,74,31,HEIGHT);
      // Recesses between the jaws leave the bite zones and their timing intact.
      for(const [a,b,h] of [[25,29,33],[41,45,34],[56,60,32]]) {
        fill(a,b,31,h,M.Air);fill(a+1,b-1,h,h+1,M.Air);
        fill(a,b,25,26,M.Air);
      }
      for(const x of [30,46,61]) fill(x,x+5,29,31,M.Foundation);
      vine(77,35,26);ladder(81,19,27);exitY=27;
      break;
    case 145:
      j.objective='Jump across the exposed ribs to the key on the island.';
      j.afterKey='Swing across the second pool. The ladders lead back out of the water.';
      bank(24,26);pool(24,62,18);
      slope([[62,30],[64,30],[67,32],[70,32]]);bank(WIDTH,32);
      trial.pad('rib',27.5,26.5,3);trial.pad('rib',33.5,28,3);
      fill(38,44,18,29);fill(40,43,29,31,M.Foundation);
      fill(49,54,18,21);fill(50,53,21,23);
      ladder(24,18,26,true);ladder(38,18,29);ladder(44,18,29,true);ladder(62,18,30);
      vine(47,39,29);vine(56,42,28);key(41,31);
      enemy('piranha',30,22,5);enemy('piranha',48,22,3);
      j.exit=75;exitY=32;
      break;
    case 146:
      j.objective='Break the striped plug overhead to water the bud.';
      j.afterKey='Ride the flower back up and swing east across the hanging gardens.';
      bank(24,26);pool(24,54);bank(WIDTH,41);
      // Reach the cistern from below, then double back over its roof for the key.
      fill(0,23,29,37);fill(16,22,29,35,M.Air);
      fill(15,21,28,29,M.Foundation);fill(21,22,28,29,M.Wood);
      fill(22,23,28,29,M.Foundation);fill(13,17,37,38,M.Foundation);
      key(15,38);supply('pickaxe',14);
      trial.pad('bloom',25.9,26,5);
      ladder(24,19,26,true);ladder(28.39,19,26);
      vine(32,47,34);
      for(const {left,right,top} of gardenBeds)fill(left,right,top-2,top,M.Foundation);
      j.props.fern.push([17,37],[38,38],[49,40]);
      enemy('piranha',42,22,7);
      j.exit=64;exitY=41;
      break;
    case 147:
      j.objective='Stand under the cage. Dodge when the monkey throws so the coconut breaks it.';
      bank(17,26);pool(17,25);bank(27,26);
      slope([[27,26],[30,27],[34,27],[37,26],[46,26],[49,28],[52,26],[53,26]]);bank(WIDTH,36);
      ladder(25,19,26);vine(21,36,26);ladder(53,26,36);
      patrols.push({...patrol('monkey',32,31,1),attackFromX:25.5});key(40,29);
      fill(45,49,32,33,M.Wood);ladder(45,26,33);
      j.exit=61;exitY=36;
      break;
    case 148:
      j.objective='Keep moving across the sinking stones. Ladders lead back out of the river.';
      bank(17,26);
      slope([[17,18],[20,18],[26,21],[31,21],[40,18],[46,18],[50,21],[56,19],
        [63,17],[69,17],[74,18],[79,18],[83,21],[85,21]],M.Bedrock);
      j.pools.push([17,85,25]);bank(WIDTH,27);
      for(const [x,y,w] of [[19.8,25.65,7],[28,27,5],[36,28,4],[44,26,6],[53,25.8,5],[60,27,4],[68,28,5],[77,27,7]])
        trial.pad('slab',x,y,w);
      ladder(17,18,26,true);ladder(44,18,26);ladder(77,18,27);
      enemy('crocodile',36,24.5,6);enemy('piranha',63,22,8);
      exitY=27;
      break;
    case 149:
      j.objective='Cut the vines to release the magic. Jump across the glowing platforms.';
      bank(24,26);pool(24,48);bank(WIDTH,37);
      curtain(22,26,32);ladder(24,19,26,true);
      for(const [x,y] of [[27,28],[33,30],[39,32.5],[45,35]])trial.pad('rune',x,y,4);
      j.exit=61;exitY=37;
      break;
    case 150:
      j.objective='Dive beneath the falls. Press the gold button on the idol to lift the bars.';
      j.afterKey='Return to the waterfall. Climb the right ladder to the locked door.';
      bank(20,26);pool(20,40,21);bank(44,26);pool(44,59,21);
      bank(65,27,M.Bedrock);pool(65,74,16);bank(WIDTH,26);
      // The temple spans the middle pool. The only entrances are below the waterline.
      fill(31,36,24,HEIGHT);fill(52,56,24,HEIGHT);
      fill(30,37,24,26,M.Foundation);fill(51,57,24,26,M.Foundation);
      fill(30,37,32,HEIGHT);fill(50,57,33,HEIGHT);
      fill(35,53,37,HEIGHT);fill(36,39,34,37);fill(39,42,36,37);fill(47,51,35,37);
      fill(48,52,26,28,M.Foundation);fill(50,52,25,26,M.Foundation);
      // The key vault doubles back under the last landing.
      fill(59,65,26,27,M.Grass);
      j.rooms=[[55,65,16,19]];
      for(const [x,y,top] of [[20,21,26],[40,21,26],[44,21,26],[59,21,27],[65,16,27],[74,16,26]])
        ladder(x,y,top,x===20||x===44||x===65);
      supply('gravityBoots',15);
      key(57,16);
      j.exit=89;
      break;
    case 151:{
      const {left,door,floor,roof}=mangroveCell;
      j.objective='Follow the fireflies through the mangrove. Cut the living roots to reach the hidden key.';
      bank(18,26);
      slope([[18,45],[28,49],[35,47],[41,47],[48,44],[56,46],[60,49],[68,47],[74,44]],M.Bedrock);
      pool(74,81);bank(WIDTH,26);
      fill(18,38,26,30,M.Air);fill(32,38,26,40,M.Air);
      fill(21,67,36,40,M.Air);fill(47,52,30,40,M.Air);
      fill(23,29,40,42,M.Air);fill(25,28,42,44,M.Air);
      fill(39,45,40,41,M.Air);fill(55,63,40,42,M.Air);fill(58,62,42,43,M.Air);
      fill(21,24,30,32,M.Air);fill(68,71,31,33,M.Air);
      fill(left,61,floor,roof,M.Air);fill(47,50,32,33,M.Wood);fill(63,68,26,40,M.Air);fill(63,74,26,31,M.Air);fill(63,66,30,31,M.Wood);
      ladder(38,26,40);ladder(52,29,36);ladder(63,26,36,true);
      fill(26,27,26,30,M.Wood);fill(50,51,36,40,M.Wood);fill(door,door+1,floor,roof,M.Wood);
      key(42.4,floor);enemy('snake',58,36,3);
      vine(77,35,26);ladder(81,19,26);
      break;
    }
    case 152:
      j.objective='Descend the folding orchids. Land on the golden bloom to launch behind the falls.';
      spawnY=53;bank(18,53);pool(18,53,19,23);bank(WIDTH,36);
      for(const [x,y] of [[22,49],[28,44],[21,39],[27,34],[33,29]])
        trial.pad('orchid',x,y,6);
      trial.pad('spring',goldenBloom.x,goldenBloom.top,goldenBloom.width);
      j.ladders!.push({x:goldenBloom.x+.31,bottom:goldenBloom.bed,top:goldenBloom.top,spring:true});
      ladder(18,19,53,true);
      fill(53,68,41,HEIGHT);j.exit=62;exitY=36;
      break;
    case 153:
      j.objective='Roll right and jump the gap. The key is at the far bend.';
      j.afterKey='Race back left on the lower bank and jump to the door.';
      spawnY=47;spawnX=8;bank(5,29);pool(5,95,17,21);bank(WIDTH,29);
      fill(5,28,44,47);fill(52,90,43,46);fill(70,96,29,32);fill(96,100,29,56);fill(11,46,27,30);
      for(let x=74;x<96;x++) fill(x,x+1,32,32+Math.min(7,Math.floor((x-74)/3)));
      ladder(5,17,29,true);ladder(5,29,47);ladder(70,17,32);
      supply('spin',9.5,47);supply('roll',11,47);key(93,38);j.exit=14;exitY=30;
      break;
    case 154:
      j.objective='Use Hands to set the stone egg on the brass tray. Its weight lifts the far platform.';
      bank(36,26,M.Bedrock);
      fill(scales.x-scales.width/2,scales.x+scales.width/2,scales.top-scales.travel-1,26,M.Air);
      pool(36,50,scales.bed);bank(WIDTH,scales.boarding+scales.travel);
      // A stepped temple lintel leaves the egg's full carrying lane level.
      fill(0,30,36,39,M.Foundation);fill(0,25,34,36,M.Foundation);fill(0,18,33,34,M.Foundation);
      trial.pad('pan',scales.liftX,scales.boarding,8);ladder(36,scales.bed,26,true);
      j.exit=62;exitY=scales.boarding+scales.travel;
      break;
    case 155:
      j.objective='The serpent guards the key. Jump its rush and strike its gold head as it recovers.';
      j.afterKey='Take the key to the door at the far end of the bank.';
      bank(19,26);pool(19,34);bank(40,26);bank(WIDTH,26,M.Bedrock);
      vine(23,35,26);vine(30,37,26);ladder(34,19,26);
      // An unbroken temple wall above the entrance prevents grappling over the shutter.
      fill(coilGate.x,coilGate.x+1,coilGate.floor+coilGate.height,HEIGHT,M.Foundation);
      fill(36,coilGate.x,coilGate.floor+coilGate.height+1,HEIGHT,M.Foundation);
      patrols.push(bossPatrol('serpent',{x:76,left:coilGate.entry,right:87.5,y:26,attackFromX:coilGate.entry}));
      key(76,26);
      j.props.obelisk.push([94,26]);
      supply('grapple',15);
      break;
    default: throw new Error('Unknown jungle chapter '+id);
  }
  if(id!==153) {
    supply('spin',12,spawnY);
    if(j.walls.length || id===151 || id===155) supply('pickaxe',14,spawnY);
  }
  j.props.fern.push([8,spawnY],[j.exit+2,exitY]);
  for(const [x] of j.pools) if(x>15 && x<70 && id!==152) {
    const bank=j.ground.find(([end])=>end===x);
    if(bank) j.props.reeds.push([x-1,bank[1]]);
  }
  const chapter=environmentLevel(j,gear),level=chapter.level;
  level.spawn={x:spawnX,y:spawnY+.81};
  chapter.portal={x:j.exit,y:exitY+.88};
  level.river=trial;
  if(id===150){
    level.machines=[[26,21,31,21],[49.5,28,53,21],[70.5,16,64,16]].map(([x,y,gate,floor])=>{
      fill(gate,gate+1,floor,floor+3);
      return {id:'idol',control:'button',stations:[{x,y}],target:{x:gate,y:floor},width:1,travel:3};
    });
  }
  if(id===154)level.crates=[{x:16,y:26.45}];
  if(id===153) level.course=[
    {direction:1,lip:28,top:47,left:52,right:90,y:46,restart:8,takeoff:23},
    {direction:-1,lip:70,top:32,left:11,right:46,y:30,restart:93,restartY:38,takeoff:72}
  ];
  const {solid,water,swamp}=level.layout;
  for(const [a,b,y,top,m] of patches) for(let row=y;row<top;row++) {
    const start=row*WIDTH+a,end=row*WIDTH+b;
    solid.fill(m,start,end);water.fill(0,start,end);swamp!.fill(0,start,end);
  }
  if(id===146){
    // A finite volume above the swamp's water table. Only the wooden plug gives way.
    for(let y=29;y<34;y++)water.fill(1,16+y*WIDTH,22+y*WIDTH);
    // The runner drinks the spill just above the reflected swamp surface.
    level.layout.drains=[{x:23,y:26},{x:23,y:27}];
    reinforceFloor(level.layout,15,21,28,29);
    reinforceFloor(level.layout,22,23,28,29);
    reinforceFloor(level.layout,19,24,24,26);
    for(const {left,right,top} of gardenBeds)reinforceFloor(level.layout,left,right,top-2,top);
  }
  if(id===150){
    // The submerged key vault has a solid roof. Fill it up to that roof
    // without treating the ceiling as an outdoor reflection or rain surface.
    for(let y=16;y<19;y++)for(let x=59;x<65;x++){
      const i=x+y*WIDTH;
      if(!solid[i])water[i]=swamp![i]=1;
    }
    reinforceFloor(level.layout,30,57,24,28);
    reinforceFloor(level.layout,59,65,26,27);
  }
  if(id===155){
    reinforceFloor(level.layout,35,40,24,26);
    reinforceFloor(level.layout,36,coilGate.x+1,coilGate.floor+coilGate.height,HEIGHT);
  }
  return chapter;
}
