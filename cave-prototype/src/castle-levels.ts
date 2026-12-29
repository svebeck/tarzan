import {type Patrol,type PatrolKind,patrol} from './enemy-catalog.ts';
import {reinforceFloor} from './cave.ts';
import {HEIGHT,WIDTH,Material as M} from './generator.ts';
import type {StoryChapter} from './story.ts';
import type {AuthoredLevel} from './game.ts';
import type {Upgrade} from './upgrades.ts';
import type {Ladder} from './woodlands.ts';
import type {UpperPlan} from './upper-castle.ts';

// Save IDs 220–235 are fixed. The Furnace Stair (236) is inserted after Foundry Gate.
export const castleNames=[
  'The Servants’ Stairs','The Broken Gallery','Guardroom Below','The Coal Lift',
  'The Cloisters','Foundry Gate','The Cracked Chapel','The Bell Tower',
  'The Armour Vault','The Red Arcade','The Watchtower','The Iron Choir',
  'The Inner Ward','The Black Library','The Execution Hall','The Wizard’s Stair'
] as const;

export function castleLevel(id:number,name:string,gear:readonly Upgrade[]):StoryChapter{
  const solid=new Uint8Array(WIDTH*HEIGHT).fill(M.Bedrock);
  const water=new Float32Array(solid.length),lava=water.slice();
  const patrols:Patrol[]=[],ladders:Ladder[]=[];
  const upper:UpperPlan={map:{id},bars:[],arrows:[],lights:[],hints:[]};
  const level:AuthoredLevel={layout:{solid,water,lava},upper,startingGear:gear,
    spawn:{x:8.5,y:27.81},leftBoundary:5,crates:[],pickups:[],patrols,ladders};
  const portal={x:0,y:0};
  function rect(left:number,right:number,bottom:number,top:number,material:number=M.Bedrock){
    for(let y=bottom;y<top;y++)solid.fill(material,left+y*WIDTH,right+y*WIDTH);
  }
  function air(a:number,b:number,y:number,top:number){rect(a,b,y,top,M.Air);}
  function hall(a:number,b:number,y=27,h=8){
    air(a,b,y,y+h);
    for(let j=1;j<=3;j++)air(a+j,b-j,y+h+j-1,y+h+j);
    upper.lights.push([a+2,y+4],[b-2,y+4]);
  }
  function stairs(x:number,y:number,count:number,dir=1){
    for(let i=0;i<count;i++)air(x+i*dir,x+i*dir+1,y+i,y+i+7);
  }
  function liquid(fluid:Float32Array,a:number,b:number,y:number,top:number){
    air(a,b,y,top);
    for(let j=y;j<top;j++)fluid.fill(1,a+j*WIDTH,b+j*WIDTH);
  }
  function ladder(x:number,bottom:number,top:number){ladders.push({x,bottom,top});}
  function guard(kind:PatrolKind,x:number,y=27,r=2){patrols.push(patrol(kind,x,y,r));}
  function supply(kind:Upgrade,x:number,y=27){
    if(!gear.includes(kind))level.pickups.push({kind,x,y:y+.85});
  }
  function exit(x:number,y=27){portal.x=x;portal.y=y+.88;}
  function lock(gate:number,key:number,y=27){
    rect(Math.floor(gate),Math.floor(gate)+1,31,HEIGHT);
    upper.map={id,gate,key,keyY:y+.85};
  }
  function crack(x:number,y:number,w:number,h:number,swoop=false){
    rect(x,x+w,y,y+h,M.Stone);
    upper.crackedWall={x,y,w,h,swoop};
  }
  function hint(x:number,text:string){upper.hints.push([x,text]);}
  function beam(left:number,y:number){
    rect(left,left+4,y,y+1,M.Wood);
    reinforceFloor(level.layout,left,left+4,y,y+1);
    (upper.beams??=[]).push({x:left+2,y});
  }
  supply('pickaxe',11);
  switch(id){
    case 220: // A short service stair teaches the high key and a safe descent.
      hall(4,26);hall(26,62,27,13);
      rect(20,22,27,HEIGHT);crack(20,27,2,4);
      rect(32,43,32,33);ladder(31.32,27,33);
      guard('vampire',37,33,2);
      rect(43,47,27,30);rect(47,50,27,28);
      lock(55.5,41,33);exit(59);
      hint(0,'Mine the cracked mortar below the arch.');
      hint(20,'Climb past the vampire for the key. Descend the steps on the far side.');
      break;
    case 221: // A winch on a side balcony hoists the deck out of the gulf.
      hall(4,38,27,12);hall(38,70);
      rect(19,31,31,32);ladder(18.32,27,32);
      air(33,48,22,39);ladder(33.7,22,27);
      level.machines=[{id:'gallery',control:'lever',stations:[{x:28,y:32}],
        target:{x:40.5,y:22},width:15,travel:5}];
      liquid(lava,53,58,24,27);guard('archer',63,27,0);exit(67);
      hint(0,'Climb to the winch above the broken span.');
      hint(32,'Use the ladder on the left to get back to the winch.');
      break;
    case 222: // Descend into the cells. The surface corridor ends at the jail bars.
      hall(4,30);upper.bars.push({x:25,y:27,h:11});
      air(14,18,22,27);crack(14,25,4,2);upper.arrows.push({x:16,y:27});
      air(11,46,22,25);air(30,45,25,27);
      guard('swordsman',23,22);
      rect(33,34,22,HEIGHT);
      level.machines=[{id:'bars',control:'piston',stations:[{x:29,y:22}],
        target:{x:33,y:22},width:1,travel:4}];
      air(41,45,22,35);ladder(44.32,22,29);hall(45,64,29);
      guard('axeman',52,29);exit(60,29);
      hint(0,'Break the floor by the sign. The cell release is below the bars.');
      hint(18,'Pull the piston inside the cells and climb the east shaft.');
      break;
    case 223:
      hall(4,34);air(34,39,27,47);air(39,60,39,47);
      level.machines=[{id:'coal',control:'lever',stations:[{x:33.7,y:27},{x:39.3,y:39}],
        target:{x:36.5,y:27},width:5,travel:12}];
      upper.lights.push([42,44],[57,44]);
      guard('swordsman',48,39,3);
      for(let x=60;x<80;x++)air(x,x+1,39-Math.round((x-59)*.6),47-Math.round((x-59)*.6));
      hall(80,97);lock(87.5,55,39);exit(92.5);
      hint(0,'Ride the coal cage to the guarded balcony.');
      hint(30,'Use the pull chain inside the cage. The levers on the landings call it back.');
      break;
    case 224:
      hall(4,35,27,10);hall(35,61);
      rect(21,26,27,29);ladder(20.32,27,29);guard('gargoyle',25,29,0);
      rect(30,32,27,HEIGHT);crack(30,27,2,4,true);
      rect(39,45,27,29);ladder(38.32,27,29);guard('swordsman',42,29,1);
      lock(54.5,44,29);exit(58);
      hint(0,'Draw the winged statue toward the cracked screen. Your pickaxe works too.');
      hint(31,'Take the key behind the guard on the second dais.');
      break;
    case 225:
      hall(4,58,27,8);
      liquid(lava,24,38,24,27);
      // A narrow throat keeps the falling sheet attached to the tank while
      // both banks feed it. Leave air above the waterline as it drains.
      rect(23,39,33,HEIGHT);air(24,38,36,37);liquid(water,24,38,34,36);
      level.machines=[{id:'chute',control:'lever',stations:[{x:21,y:27}],
        target:{x:29,y:33},width:3,travel:1,spillFloor:27}];
      guard('axeman',46);exit(54);
      hint(0,'Open the sluice. Let the falling water cool the molten channel.');
      hint(24,'Cross the cooled stone and clear the foundry guard.');
      break;
    case 226:
      hall(4,36,27,12);air(24,56,22,25);
      rect(24,36,25,27);rect(34,36,27,HEIGHT);
      level.machines=[{id:'chapel',control:'lever',stations:[{x:23,y:27}],
        target:{x:27,y:25},width:5,travel:2}];
      guard('vampire',40,22,3);
      air(51,55,22,36);ladder(54.32,22,30);hall(55,69,30);exit(65,30);
      hint(0,'Release the great bell to break the chapel floor.');
      hint(27,'Drop into the crypt. Follow the undercroft to the far ladder.');
      break;
    case 227:
      hall(4,33);air(33,46,16,39);air(46,66,27,37);hall(66,78);
      ladder(33.82,16,27);supply('grapple',24);
      level.machines=[{id:'bell',control:'button',stations:[{x:37,y:27}],
        target:{x:39.5,y:17},width:13,travel:10}];
      guard('axeman',55);lock(68.5,60);exit(74);
      hint(0,'Hook the brass button across the bell shaft.');
      break;
    case 228: {
      hall(4,31);hall(31,60);
      rect(15,21,27,29);ladder(14.32,27,29);guard('swordsman',18,29,1);
      lock(26.5,20,29);
      const crateHome={x:33.5,y:27.5};
      level.crates=[crateHome];
      rect(49,50,27,HEIGHT);
      level.crateGate={crateHome,plate:{x:42.5,y:27},tiles:{x:49,y:27,height:5},catchOffering:true};
      exit(56);
      hint(0,'The guard keeps the vault key on the dais.');
      hint(25,'Carry the vault crate to the brass plate. Set it down to hold the grille up.');
      break;
    }
    case 229:
      hall(4,36);hall(36,71);
      // Duck beneath the arrow slits, then leap from cover over the coals.
      guard('archer',27,27,0);guard('archer',57,27,0);
      for(const x of [15,39,49])rect(x,x+3,29,HEIGHT);
      liquid(lava,32,37,24,27);liquid(lava,60,65,24,27);exit(68);
      hint(0,'Crouch under the volleys. Move in as the archers draw again.');
      hint(27,'Clear the coals, then duck under the next volley.');
      break;
    case 230:
      hall(4,23,27,11);air(20,30,27,47);
      hall(30,45,34,11);beam(26,37);
      air(42,52,34,55);hall(52,68,41);beam(48,44);
      guard('gargoyle',59,41,0);exit(64,41);supply('grapple',15);
      hint(0,'Stand beneath the timber beam. Hook straight up, reel in and jump right.');
      hint(31,'Use the second beam to reach the watchtower roof.');
      break;
    case 231:
      hall(4,38);hall(38,67);hall(67,97);
      upper.axes=[20,23.5,44,47.5,51];
      rect(18,26,30,HEIGHT);rect(42,54,30,HEIGHT);
      guard('vampire',34);guard('swordsman',66);
      lock(87.5,71);exit(92.5);
      hint(0,'Crouch beneath the swinging axes. Stand up by the organ pipes.');
      hint(54,'Pass the sentry to take the choir key. Follow the pipes to the lock.');
      break;
    case 232:
      hall(4,22);hall(22,52,33,8);hall(52,74);
      air(18,22,27,36);ladder(21.32,27,33);
      air(52,56,23,36);ladder(52.68,23,33);ladder(55.32,23,27);
      // Two approaches converge beyond the curtain wall.
      air(14,52,23,26);air(14,18,23,27);
      rect(14,18,25,27,M.Clay);rect(34,37,23,26,M.Stone);
      upper.arrows.push({x:16,y:27});
      guard('archer',34,33,0);guard('axeman',46,33);
      lock(68.5,63);exit(71);
      hint(0,'Climb the exposed parapet or shovel through the clay into the old drain.');
      hint(32,'Both routes meet beyond the wall. The key is on the far bank.');
      break;
    case 233:
      hall(4,43,27,12);hall(43,62);
      rect(16,25,31,32);ladder(15.32,27,32);
      rect(38,40,27,HEIGHT);supply('grapple',13);
      level.machines=[{id:'bookcase',control:'button',stations:[{x:28,y:32}],
        target:{x:38,y:27},width:2,travel:5}];
      guard('gargoyle',49,27,0);exit(58);
      hint(0,'Climb to the reading balcony. Hook the hanging catch to turn the bookshelf.');
      hint(38,'Follow the passage behind the bookcase.');
      break;
    case 234:
      hall(4,24);hall(24,56);hall(56,69);
      upper.hatches=[18,42,51];upper.axes=[30,33.5];
      rect(28,36,30,HEIGHT);air(18,21,24,27);ladder(18.61,24,27);
      // The first drop is harmless. Later traps open above a lower escape passage.
      air(42,45,22,27);air(51,54,22,27);air(42,54,22,26);
      ladder(53.32,22,27);
      upper.spikes=[{x:49,y:22,width:1.55}];exit(65);
      hint(0,'Jump the hinged planks. The ladder lets you retry the first drop.');
      hint(25,'Duck under the blades. Jump the trapdoors or brave the spikes below.');
      break;
    case 235:
      hall(4,16,27,6);stairs(16,27,9);air(25,42,35,42);
      air(39,44,35,49);ladder(38.68,35,44);
      air(38,39,35,49);hall(24,38,44,5);stairs(23,44,7,-1);hall(5,17,50,6);
      guard('swordsman',31,35);
      // The top flight runs back above the entrance.
      exit(9,50);
      hint(0,'Ascend the east stair. Climb the ladder beyond the sentry.');
      hint(30,'Turn back at the landing. The last stair winds west over the entrance.');
      upper.highHint=[44,'Follow the upper flight left to the portal.'];
      break;
    default:throw new Error('Unknown castle hall '+id);
  }
  return {level,name,portal,outdoors:true,objective:upper.hints[0][1],environment:'castle'};
}
