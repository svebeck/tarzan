import type {AuthoredLevel} from './game.ts';
import {HEIGHT,WIDTH,Material as M} from './generator.ts';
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
  const patrols:NonNullable<AuthoredLevel['patrols']>[number][]=[];
  const level:AuthoredLevel={layout:{solid,water,lava:water.slice()},spawn:{x:7,y:0},
    startingGear,pickups:[],crates:[],leftBoundary:3.1,mountain,alpine,patrols};
  function block(a:number,b:number,y:number,top:number,m:number=M.Bedrock){
    for(let row=y;row<top;row++)solid.fill(m,a+row*WIDTH,b+row*WIDTH);
  }
  function shelf(a:number,b:number,y:number,m:number=M.Snow){
    block(a,b,0,y-1);
    block(a,b,y-1,y,m);
  }
  function lake(a:number,b:number,y:number,top:number){
    for(let row=y;row<top;row++)water.fill(1,a+row*WIDTH,b+row*WIDTH);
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
    block(98,WIDTH,0,HEIGHT);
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
        {kind:'bat',x:49,y:43,left:45,right:53},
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
      gear('pickaxe',11,39);
      shelf(3,16,39);shelf(16,54,34,M.Bedrock);shelf(32,38,39,M.Ice);
      shelf(54,58,39,M.Ice);
      for(const [a,b,y] of [[58,61,41],[61,64,43],[64,69,46],[69,73,45],[73,77,43],[77,98,42]])
        shelf(a,b,y);
      block(left,right,floor,ceiling,M.Air);
      block(meltGate.x-2,meltGate.x+2,meltGate.top,ceiling);
      block(right,75,24,32,M.Air);
      block(right,62,29,32);
      block(63,73,24,25,M.Ice);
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
      for(const [a,b,first,last,cap] of [
        [4,11,30,30,M.Snow],[11,16,30,30,M.Bedrock],[16,21,30,30,M.Ice],
        [21,27,30,30,M.Bedrock],[27,34,30,25,M.Ice],[34,39,25,25,M.Snow],
        [39,43,27,28,M.Bedrock],[43,47,28,29,M.Snow],[47,50,29,29,M.Bedrock],
        [50,54,27,27,M.Snow],[54,60,27,23,M.Ice],[60,63,23,23,M.Snow],
        [63,68,23,23,M.Bedrock],[68,73,23,26,M.Snow]
      ]){
        for(let x=a;x<b;x++)shelf(x,x+1,slopeHeight(x,a,b,first,last),cap);
      }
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
      shelf(68,98,48);
      block(21,58,46,49);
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
      let from=3;
      for(const {x,bottom} of falls){
        shelf(from,Math.ceil(x),bottom,M.Ice);
        block(from,from+5,bottom-1,bottom,M.Snow);
        from=Math.ceil(x);
      }
      shelf(from,98,50);
      level.ladders=falls;
      patrols.push({kind:'spider',x:52,left:50,right:55,y:39});
      return route(17,92,50,'The jet pack is frozen. Climb each waterfall with Up while it’s solid.');
    }
    case 125:{
      gear('pickaxe',11,32);gear('shovel',15,32);
      shelf(3,32,32,M.Ice);shelf(32,49,17,M.Bedrock);shelf(49,98,32,M.Stone);
      block(31,32,32,38,M.Wood);
      block(28,32,38,42,M.Stone);
      block(49,53,36,49);block(52,85,36,39,M.Stone);
      block(53,56,32,36,M.Snow);
      // Only the fixed cliffs should leave a rock silhouette after the snow falls.
      mountain.backing=solid.slice();
      const {left,right,top,height,floor}=hangingDrift;
      block(left,right,top-height,top,M.Snow);
      drops.push({left,right,bottom:floor,kind:'rock'});
      den(51,85,30,37);
      return route(32,91,32,'Break the timber from the left. Let the drift settle, then shovel through the far bank.');
    }
    case 126:{
      mountain.wind=6;
      voidBelow(25);
      shelf(3,14,39);
      shelf(14,24,39,M.Ice);
      shelf(27,35,38);
      shelf(37,46,39,M.Ice);
      shelf(50,58,37);
      shelf(58,65,37,M.Ice);
      shelf(68,73,38,M.Ice);
      shelf(73,76,38);
      shelf(80,98,beaconLanding);
      // Short landings on the first ridge fall into a lower traverse.
      shelf(24,46,34,M.Stone);
      block(27,35,34,37,M.Air);
      block(37,46,34,37,M.Air);
      for(let x=46;x<50;x++)shelf(x,x+1,34+x-46);
      return route(39,90,beaconLanding,'Build speed on the ice and land on the snow. The lower shelf rejoins before the two deep gaps.');
    }
    case 127:{
      shelf(3,16,41);shelf(16,66,21,M.Bedrock);shelf(66,98,41,M.Ice);
      block(24,56,26,47);
      block(34,44,26,31,M.Air);block(24,56,47,48,M.Snow);
      lake(16,24,21,41);lake(24,56,21,26);lake(56,66,21,41);
      level.key={x:39,y:26.8};
      den(21,59,19,28);
      return route(41,90,41,'Follow the sinking bubbles under the lake. Collect the key and ride the far updraft.');
    }
    case 128:{
      mountain.wind=9;mountain.phase=1.5;
      gear('roll',10,47);gear('spin',8.5,47);
      shelf(3,13,47);
      for(let x=13;x<23;x++)shelf(x,x+1,47-Math.floor((x-12)*.4),M.Ice);
      shelf(23,29,43,M.Ice);
      shelf(50,72,42,M.Ice);
      shelf(88,98,42);
      voidBelow(21);
      level.course=[
        {direction:1,lip:29,top:43,left:50,right:72,y:42,restart:12,restartY:47,takeoff:27},
        {direction:1,lip:72,top:42,left:88,right:98,y:42,restart:53,takeoff:63}
      ];
      return route(47,97,42,'Roll downhill. Launch at the first arrows and jump early on the second ridge.');
    }
    case 129:{
      gear('pickaxe',11,38);
      shelf(3,20,38);shelf(20,66,28,M.Bedrock);shelf(66,98,38,M.Ice);
      block(20,54,32,38);
      block(42,54,37,38,M.Ice);
      block(22,42,33,37,M.Air);
      block(36,41,32,33,M.Ice);
      level.ladders=[{x:36.68,bottom:28,top:33}];
      lake(20,54,28,32);lake(54,66,28,38);
      den(19,54,26,42);
      return route(38,27,33,'Dive at the far end. Swim back left and mine up through the blue window beneath the portal.');
    }
    case 130:{
      mountain.wind=26;mountain.phase=2.1;
      voidBelow(20);gear('spin',11,34);
      shelf(3,17,34);
      for(const [a,b,y] of [[20,32,35],[35,40,33],[43,55,34],[58,66,36],[69,82,35],[85,98,37]])
        shelf(a,b,y,b-a<10?M.Ice:M.Snow);
      for(const {x,y} of watch){
        block(x-3,x+3,y+4,y+5,M.Wood);
        block(x-2,x+2,y-1,y,M.Bedrock);
      }
      return route(34,92,37,'Ring all three shelter bells. Read the pennants and move between whiteouts.');
    }
    case 131:{
      gear('grapple',11,16);
      shelf(3,26,16);shelf(26,41,27,M.Ice);shelf(41,58,38,M.Snow);
      shelf(58,75,48,M.Ice);shelf(75,98,50);
      for(const [a,b,y] of [[19,29,31],[34,44,42],[51,62,52]]){
        block(a,b,y,y+2,M.Stone);
        block(a,b,y+2,y+3,M.Snow);
      }
      patrols.push({kind:'troll',x:83,left:80,right:87,y:50});
      return route(16,93,50,'Hook the rock above each ledge. Reel up and jump off toward the next shelf.');
    }
    default:throw Error('Unknown mountain pass '+id);
  }
}
