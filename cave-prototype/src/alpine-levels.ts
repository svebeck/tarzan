import { type Patrol } from './enemy-catalog.ts';
import type {AuthoredLevel} from './game.ts';
import {HEIGHT,WIDTH,Material as M,profile} from './generator.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';
import {AlpinePass,falls,drains,meltBasin,meltGate,watch,quarryLift,beaconLanding,hangingDrift} from './alpine-pass.ts';
import {slopeHeight} from './mountain-levels.ts';

export const alpineNames=[
  'Needle Pass','The Meltwater Shelf','Cracked Glacier','The Blue Quarry',
  'Cold Snap','The Hanging Drift','Frozen Beacon','Bearskin Tarn',
  'Knife Ridge','Glasswater','Whiteout Watch','The North Face'
] as const;

export function alpineLevel(id:number,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  const alpine=new AlpinePass(id);
  const drops:NonNullable<AuthoredLevel['mountain']>['drops'][number][]=[];
  const mountain:NonNullable<AuthoredLevel['mountain']>={drops,wind:10,phase:0};
  const patrols:Patrol[]=[];
  const level:AuthoredLevel={layout:{solid,water,lava:water.slice()},spawn:{x:7,y:0},
    startingGear,pickups:[],crates:[],leftBoundary:3.1,mountain,alpine,patrols};
  function block(a:number,b:number,y:number,top:number,m:number=M.Bedrock){
    for(let row=y;row<top;row++)solid.fill(m,a+row*WIDTH,b+row*WIDTH);
  }
  function shelf(a:number,b:number,y:number,m:number=M.Snow){
    block(a,b,0,y-1);
    block(a,b,y-1,y,m);
  }
  function ridge(stretches:readonly [left:number,right:number,start:number,end:number,cap:number][]){
    for(const [a,b,first,last,cap] of stretches)
      for(let x=a;x<b;x++)shelf(x,x+1,slopeHeight(x,a,b,first,last),cap);
  }
  function lake(a:number,b:number,y:number,top:number){
    for(let row=y;row<top;row++)for(let x=a;x<b;x++){
      const i=x+row*WIDTH;
      if(!solid[i])water[i]=1;
    }
  }
  function gear(kind:Upgrade,x:number,y:number){
    if(!startingGear.includes(kind))level.pickups.push({kind,x,y:y+.85});
  }
  function den(left:number,right:number,floor:number,ceiling:number){
    mountain.interior={left,right,floor,ceiling};
  }
  function voidBelow(bottom:number){
    drops.push({left:0,right:WIDTH,bottom,kind:'cloud'});
  }
  function route(y:number,x:number,exitY:number,objective:string):StoryChapter{
    level.spawn.y=y+.81;
    // Keep a player who overshoots on the snow with room to turn around.
    block(Math.max(98,Math.ceil(x+2)),WIDTH,0,HEIGHT);
    return {name:alpineNames[id-120],level,objective,portal:{x,y:exitY+.88},outdoors:true,mountain:id-112};
  }
  switch(id){
    case 120:{
      voidBelow(16);
      gear('spin',11,25);
      gear('shovel',15,25);
      shelf(3,17,25);
      for(const [a,b,y,cap] of [[19,24,27,M.Ice],[27,33,29,M.Snow],[35,39,31,M.Ice],
        [41,49,33,M.Snow],[51,55,32,M.Ice],[58,63,34,M.Snow],[65,69,36,M.Ice],
        [72,80,38,M.Snow],[84,98,40,M.Ice]])shelf(a,b,y,cap);
      block(45,53,37,39,M.Stone);
      level.key={x:60.5,y:33.81};
      patrols.push(
        {kind:'bat',x:26,y:36,left:23,right:30},
        {kind:'bat',x:49,y:43,left:45,right:53,icicle:true},
        {kind:'bat',x:73,y:46,left:69,right:77}
      );
      // Snow over the bedrock vault built by buildKeyExit. Leave the
      // approach clear so flyers can land by the lock and turn back.
      block(95,98,39,45);
      block(88,90,45,46,M.Snow);
      block(90,98,45,46);
      block(90,98,46,47,M.Snow);
      return route(25,92,40,'Dig for the key in the snow beyond the low arch.');
    }
    case 121:{
      // The portal sits inside the glacier. Even a flight over the ridge
      // leads back to the pools, never behind the shutter.
      const {left,right,floor,ceiling}=meltBasin;
      gear('pickaxe',11,40);
      ridge([[3,8,39,39,M.Snow],[8,12,39,40,M.Snow],[12,16,40,39,M.Ice]]);
      shelf(16,54,34,M.Bedrock);shelf(32,38,39,M.Ice);
      shelf(54,58,39,M.Ice);
      ridge([[58,61,41,41,M.Snow],[61,64,43,43,M.Ice],[64,69,46,46,M.Snow],
        [69,79,45,38,M.Ice],[79,85,38,38,M.Snow],[85,98,38,44,M.Snow]]);
      block(left,right,floor,ceiling,M.Air);
      block(meltGate.x-2,meltGate.x+2,meltGate.top,ceiling);
      block(right,75,24,32,M.Air);
      block(right,62,29,32);
      block(63,73,24,25,M.Ice);
      // Only shape the ceiling. The float reads the bottom four rows of water.
      profile(solid,29,ceiling,[-1,-1,-2,-3,-3,-2,-2,-1],M.Ice);
      profile(solid,39,ceiling,[-1,-2,-1,-1],M.Bedrock);
      profile(solid,62,32,[-2,-1,-1,0,0,-1,-1,-2,-2,-1],M.Ice);
      for(const x of drains){
        block(x,x+3,ceiling,33,M.Air);block(x,x+3,33,34,M.Stone);
      }
      lake(16,32,34,39);lake(38,54,34,39);
      level.ladders=[...drains.map(x=>({x:x+1.5,bottom:floor,top:39})),
        {x:31.32,bottom:34,top:39},{x:38.68,bottom:34,top:39},{x:right-.68,bottom:floor,top:24}];
      patrols.push({kind:'spider',x:35,left:34,right:36,y:39},
        {kind:'spider',x:67,left:65,right:69,y:25});
      den(left-1,76,floor-1,33);
      return route(39,72,25,'Find a way beneath the floating gate.');
    }
    case 122:{
      // Ice runs into snow banks. Leave solid footing for the plate, the
      // crate, and the two ledges that need a jump in opposite directions.
      block(3,4,0,HEIGHT);
      block(73,98,0,HEIGHT);
      ridge([
        [4,11,30,30,M.Snow],[11,16,30,30,M.Bedrock],[16,21,30,30,M.Ice],
        [21,27,30,30,M.Bedrock],[27,34,30,25,M.Ice],[34,39,25,25,M.Snow],
        [39,43,27,28,M.Bedrock],[43,47,28,29,M.Snow],[47,50,29,29,M.Bedrock],
        [50,54,27,27,M.Snow],[54,60,27,23,M.Ice],[60,63,23,23,M.Snow],
        [63,68,23,23,M.Bedrock],[68,73,23,26,M.Snow]
      ]);
      block(13,14,30,35);
      const icicles:NonNullable<AuthoredLevel['icicles']>[number][]=[];
      // Anchor each icicle to the actual underside of its ice seam.
      for(const [a,b,first,last,...spikes] of [
        [4,10,36,38],[10,14,38,35],[14,20,35,37],[20,26,37,35],
        [26,31,35,35,1.3,1.85],[31,35,35,31],[35,38,31,32,1.5],
        [38,43,33,36],[43,47,36,35,1.95],[47,51,35,36],
        [51,54,36,33],[54,59,33,32,1.45,2.1],[59,63,32,28],
        [63,68,28,30],[68,73,30,29]
      ]){
        for(let x=a;x<b;x++){
          const roof=slopeHeight(x,a,b,first,last);
          block(x,x+1,roof,HEIGHT);
          if(spikes.length)block(x,x+1,roof,roof+1,M.Ice);
        }
        spikes.forEach((length,i)=>{
          const x=Math.floor(a+(i+1)*(b-a)/(spikes.length+1));
          icicles.push({x:x+.5,y:slopeHeight(x,a,b,first,last)+.025,length});
        });
      }
      level.icicles=icicles;
      const crateHome={x:65,y:23.5};
      level.crates=[crateHome];
      level.crateGate={plate:{x:24.5,y:30},crateHome,tiles:{x:13,y:30,height:5}};
      level.spawn.x=19;
      den(3,73,21,40);
      const ch=route(30,8,30,'Bring the crate from the east cavern back to the plate.');
      ch.objectiveAfterGate='Leave the crate on the plate and go left through the bars.';
      return ch;
    }
    case 123:{
      gear('pickaxe',11,46);
      shelf(3,18,46);
      block(14,18,46,47,M.Snow);
      block(16,18,47,48,M.Snow);
      for(let i=0;i<5;i++){
        const x=18+7*i,y=i===0 ? 42 : 41-i*5;
        shelf(x,x+7,y,M.Stone);
        if(i%2===0)block(x+3,x+5,y,y+5,M.Stone);
      }
      shelf(53,68,16,M.Bedrock);

      block(55,57,16,21,M.Stone);
      block(59,60,16,18,M.Wood);
      ridge([[68,72,48,48,M.Snow],[72,79,48,44,M.Ice],[79,82,44,44,M.Snow],
        [82,88,45,48,M.Snow],[88,98,48,48,M.Bedrock]]);
      block(21,58,46,49);
      profile(solid,26,46,[-1,-2,-2,-1],M.Stone);
      profile(solid,35,46,[-1,-2,-3,-4,-4,-3,-2,-2,-1],M.Ice);
      profile(solid,49,46,[-2,-3,-5,-6,-5,-3,-2,-1],M.Stone);
      block(57,60,21,49);
      // The exposed ridge trades mining for jumps and slippery footing.
      block(26,34,49,50,M.Snow);
      block(28,32,50,51,M.Ice);
      block(32,34,49,50,M.Ice);
      block(34,37,47,49,M.Air);
      block(37,39,48,49,M.Air);
      block(36,39,47,48,M.Snow);
      block(42,53,49,50,M.Snow);
      block(45,50,50,51,M.Snow);
      level.key={x:61.5,y:quarryLift.bottom+.85};
      den(15,69,14,48);
      return route(46,92,48,'Take the quarry steps or cross the ridge. The key is at the bottom of the lift.');
    }
    case 124:{
      mountain.wind=15;
      // Leave both ends of each frozen waterfall level for boarding and dismount.
      ridge([[3,11,17,17,M.Snow],[11,16,17,19,M.Snow],[16,21,19,17,M.Ice],[21,24,17,17,M.Ice],
        [24,29,28,28,M.Snow],[29,36,28,24,M.Ice],[36,39,24,24,M.Snow],[39,45,24,28,M.Ice],
        [45,50,39,39,M.Snow],[50,56,39,39,M.Ice],[56,62,39,42,M.Snow],
        [62,68,42,39,M.Ice],[68,71,39,39,M.Ice],
        [71,76,50,50,M.Snow],[76,83,50,47,M.Ice],[83,88,47,50,M.Snow],[88,98,50,50,M.Snow]]);
      level.ladders=falls;
      patrols.push({kind:'spider',x:52,left:50,right:55,y:39},
        {kind:'gnome',x:27,y:28,left:26,right:28},
        {kind:'bat',x:36,y:31,left:31,right:40,icicle:true},
        {kind:'bat',x:62,y:44,left:58,right:66},
        {kind:'bat',x:80,y:54,left:77,right:86,icicle:true},
        {kind:'gnome',x:88.5,y:50,left:88,right:89});
      return route(17,92,50,'The jet pack is frozen. Climb each waterfall with Up while it’s solid.');
    }
    case 125:{
      const {left,right,top,bottom,bank,floor}=hangingDrift;
      gear('pickaxe',11,32);gear('shovel',15,32);
      ridge([[3,17,32,32,M.Snow],[17,22,32,35,M.Snow],[22,28,35,32,M.Ice],[28,32,32,32,M.Ice],
        [left,right,floor,floor,M.Bedrock],[49,59,32,32,M.Stone],[59,67,32,27,M.Ice],
        [67,72,27,27,M.Snow],[72,77,29,29,M.Stone],[77,87,29,34,M.Snow],[87,98,34,34,M.Ice]]);
      block(49,53,36,49);block(52,85,36,39,M.Stone);
      block(53,56,32,36,M.Snow);
      profile(solid,56,39,[1,2,2,3,4,4,3,3,2,1,1],M.Snow);
      profile(solid,62,36,[-1,-1,-2,-3,-4,-4,-3,-2,-1],M.Stone);
      profile(solid,73,36,[-1,-2,-2,-2,-1],M.Ice);
      level.icicles=[{x:74.5,y:34.025,length:1.55},{x:76.5,y:34.025,length:1.15}];
      // Only the fixed cliffs should leave a rock silhouette after the snow falls.
      mountain.backing=solid.slice();
      // The left post props up a timber span seated against the far cliff.
      block(left-1,left,bank,bottom,M.Wood);
      block(left,right,bottom-1,bottom,M.Wood);
      block(left,right,bottom,top,M.Snow);
      profile(solid,left+3,top,[-1,-1,-2,-2,-1,-1,0,0,-1,-1],M.Air);
      drops.push({left,right,bottom:floor,kind:'rock'});
      den(51,85,25,37);
      return route(32,91,34,'Break the timber from the left. Let the drift settle, then shovel through the far bank.');
    }
    case 126:{
      mountain.wind=6;
      voidBelow(25);
      ridge([[3,9,39,39,M.Snow],[9,14,39,41,M.Snow],[14,18,41,39,M.Ice]]);
      shelf(18,24,39,M.Ice);
      shelf(27,35,38);
      shelf(37,46,39,M.Ice);
      shelf(50,58,37);
      shelf(58,65,37,M.Ice);
      shelf(68,73,38,M.Ice);
      shelf(73,76,38);
      ridge([[80,82,beaconLanding,beaconLanding,M.Snow],[82,85,36,38,M.Snow],
        [85,94,38,38,M.Ice],[94,98,38,41,M.Snow]]);
      // Short landings on the first ridge fall into a lower traverse.
      block(24,46,31,34,M.Air);
      ridge([[24,28,34,34,M.Stone],[28,34,34,31,M.Ice],[34,38,31,31,M.Snow],[38,46,31,34,M.Stone]]);
      block(27,35,34,37,M.Air);
      block(37,46,34,37,M.Air);
      for(let x=46;x<50;x++)shelf(x,x+1,34+x-46);
      const chapter=route(39,92,38,'Build speed on the ice and land on the snow. The lower shelf rejoins before the two deep gaps.');
      chapter.portalEscape={kind:'pack',family:true};
      return chapter;
    }
    case 127:{
      gear('pickaxe',11,41);
      ridge([[3,6,42,41,M.Snow],[6,14,41,41,M.Snow],[14,16,41,41,M.Ice]]);
      ridge([[16,22,21,21,M.Bedrock],[22,28,21,19,M.Bedrock],[28,35,19,21,M.Bedrock],
        [35,45,21,21,M.Bedrock],[45,52,21,22,M.Ice],[52,60,22,20,M.Bedrock],[60,66,20,20,M.Bedrock],
        [66,70,41,41,M.Ice],[70,75,41,45,M.Snow],[75,79,45,45,M.Snow],
        [79,84,45,41,M.Ice],[84,98,41,41,M.Snow]]);
      block(24,56,26,47);
      block(34,44,26,31,M.Air);block(24,56,47,48,M.Snow);
      // The outlet keeps a breathing hole above the rising bubbles.
      block(16,24,40,41,M.Ice);
      profile(solid,16,40,[-2,-1,0,0,0,0,-1,-1],M.Ice);
      block(56,59,40,41,M.Ice);block(63,66,40,41,M.Ice);
      profile(solid,63,40,[0,-1,-2],M.Ice);
      profile(solid,16,21,[6,4,3,2,1],M.Bedrock);
      profile(solid,62,20,[1,2,4,6],M.Bedrock);
      profile(solid,34,31,[-2,-1],M.Bedrock);
      profile(solid,36,31,[0,1,1,2,1],M.Air);
      profile(solid,42,31,[-1,-2],M.Bedrock);
      profile(solid,24,48,[-5,-3,-1],M.Air);
      profile(solid,24,43,[-1,-2,-1],M.Ice);
      // Vary the width of the shafts while keeping both currents clear.
      block(16,17,29,38,M.Ice);block(17,18,32,36,M.Ice);
      block(23,24,26,32);block(22,23,27,30,M.Ice);
      block(56,57,27,37);block(57,58,29,34,M.Ice);
      block(65,66,24,32);block(64,65,26,30,M.Ice);
      block(54,56,44,48,M.Air);block(52,54,46,48,M.Air);
      block(52,54,45,46,M.Snow);block(54,56,43,44,M.Ice);
      profile(solid,27,48,[1,1,2,3,3,2,1,1],M.Snow);
      profile(solid,39,48,[1,2,3,3,4,4,4,3,2,1,1],M.Ice);
      profile(solid,24,26,[-2,-2,-1,0,0,-1,-1,0,0,-1],M.Ice);
      profile(solid,45,26,[-1,-2,-1,0,0,-1,0,-1,-2,-2,-1],M.Ice);
      lake(16,24,19,40);lake(24,56,19,26);lake(56,66,19,41);
      level.key={x:39,y:26.8};
      den(21,59,18,32);
      patrols.push({kind:'bear',x:77,left:75,right:79,y:45},
        {kind:'ram',x:92,left:84.5,right:93,y:41});
      return route(41,95,41,'Break through the ice and follow the bubbles under the ridge.');
    }
    case 128:{
      mountain.wind=9;mountain.phase=1.5;
      gear('roll',10,47);gear('spin',8.5,47);
      shelf(3,13,47);
      for(let x=13;x<23;x++)shelf(x,x+1,47-Math.floor((x-12)*.4),M.Ice);
      shelf(23,29,43,M.Ice);
      shelf(50,72,42,M.Ice);
      shelf(88,99,42);
      voidBelow(21);
      level.course=[
        {direction:1,lip:29,top:43,left:50,right:72,y:42,restart:12,restartY:47,takeoff:27},
        {direction:1,lip:72,top:42,left:88,right:99,y:42,restart:53,takeoff:63}
      ];
      return route(47,97,42,'Roll downhill. Launch at the first arrows and jump early on the second ridge.');
    }
    case 129:{
      gear('pickaxe',11,38);
      ridge([[3,13,38,38,M.Snow],[13,20,38,42,M.Snow],[20,66,28,28,M.Bedrock],
        [66,72,38,38,M.Ice],[72,82,38,44,M.Snow],[82,90,44,42,M.Ice],[90,98,42,46,M.Snow]]);
      block(20,54,32,38);
      block(42,54,37,38,M.Ice);
      block(22,42,33,37,M.Air);
      block(36,41,32,33,M.Ice);
      profile(solid,20,38,[4,4,4,3,2,2,1,1],M.Ice);
      // A ragged drift gives way to a long ice ramp down to the dive.
      profile(solid,29,38,[1,1,1,2,2,3,3,3,3,3,2,2,2],M.Snow);
      profile(solid,42,38,[2,3,4,4,4,3,3,2,1,1],M.Ice);
      profile(solid,42,40,[0,1,2,1],M.Snow);
      // The lake bed dips before the return swim over a low ice shelf.
      profile(solid,46,28,[-1,-2,-3,-3,-3,-2,-1,-1],M.Air);
      profile(solid,41,28,[1,1,1,1],M.Ice);
      profile(solid,47,32,[-1,-1,-2,-2,-1],M.Ice);
      profile(solid,26,32,[-1,-2,-1],M.Ice);
      profile(solid,22,37,[-1,-2,-1],M.Ice);
      profile(solid,30,33,[1,1,1],M.Snow);
      block(26,29,37,38,M.Air);
      block(26,29,38,39);
      level.ladders=[{x:36.68,bottom:28,top:33}];
      lake(20,54,25,32);lake(54,66,28,38);
      den(19,54,24,37);
      return route(38,27,33,'Dive at the far end. Swim back left and mine up through the blue window beneath the portal.');
    }
    case 130:{
      mountain.wind=26;mountain.phase=2.1;
      voidBelow(20);gear('spin',11,34);
      shelf(3,17,34);
      for(const [a,b,y] of [[20,32,35],[35,40,33],[43,55,34],[58,66,36],[69,82,35],[85,98,37]])
        shelf(a,b,y,b-a<10?M.Ice:M.Snow);
      for(const {x,y} of watch){
        block(x-3,x+3,y+4,y+5);
        block(x-2,x+2,y-1,y,M.Bedrock);
      }
      // Wind-packed snow on the shelters, clear landing strips on both sides.
      profile(solid,23,40,[1,1,1],M.Snow);
      profile(solid,47,39,[1,2,2,1],M.Snow);
      // Climb the windward step and jump back onto the last shelter.
      // Keep the key's perch intact even when the snow is dug away.
      profile(solid,72,40,[1,1,1],M.Snow);
      block(79,82,34,35);
      profile(solid,79,35,[1,2,2],M.Bedrock);
      level.key={x:76.5,y:40.85};
      profile(solid,12,34,[1,1,1],M.Snow);
      block(69,73,34,35,M.Ice);
      // buildKeyExit seals the portal into this ridge. The landing leaves
      // room to turn back for the key without fighting the wind at the door.
      block(90,98,41,43);
      profile(solid,90,43,[1,1,2,2,3,3,2,2],M.Snow);
      return route(34,94,37,'The key is on the last shelter roof. Climb from the right.');
    }
    case 131:{
      gear('grapple',11,16);
      ridge([[3,13,16,16,M.Snow],[13,18,16,13,M.Ice],[18,23,13,16,M.Snow],[23,26,16,16,M.Snow],
        [26,31,27,27,M.Ice],[31,35,27,29,M.Snow],[35,39,29,27,M.Ice],[39,41,27,27,M.Ice],
        [41,46,38,38,M.Snow],[46,51,38,36,M.Ice],[51,55,36,38,M.Snow],[55,58,38,38,M.Snow],
        [58,63,48,48,M.Ice],[63,68,48,46,M.Ice],[68,72,46,48,M.Snow],[72,75,48,48,M.Ice],
        [75,88,50,50,M.Snow],[88,92,50,52,M.Ice],[92,98,52,52,M.Snow]]);
      for(const [a,b,y] of [[19,29,31],[34,44,42],[51,62,52]]){
        block(a,b,y,y+2,M.Stone);
        block(a,b,y+2,y+3,M.Snow);
      }
      patrols.push({kind:'troll',x:83,left:80,right:87,y:50},
        {kind:'gnome',x:56,y:38,left:55,right:57});
      return route(16,93,52,startingGear.includes('jet') ?
        'Hook the striped rock and reel up, or fly to the next ledge.' :
        'Hook the striped rock. Reel up and jump right.');
    }
    default:throw Error('Unknown mountain pass '+id);
  }
}
