import {HEIGHT,WIDTH,Material as M} from './generator.ts';
import {environmentLevel} from './environments.ts';
import type {Game} from './game.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';
import type {JunglePlan} from './jungle-levels.ts';
import type {ForestPlan} from './woodlands.ts';

export const millrace={id:172,name:'Millrace Leap'};
export const switchback={id:157,name:'Twinjaw Falls'};

// Water enters above the slope and leaves through a spillway downstream.
// Put the wheel on the slope itself, before the launch lip.
export type Chute={
  source:{x:number;y:number};
  drain:{x:number;y:number};
  wheel:{x:number;y:number;direction:1|-1;optional?:boolean};
};

export function watercourseHint(game:Game,x:number,y:number) {
  const {chutes,solid}=game.cave;
  if(!chutes.length) return '';
  if(game.jungle) {
    if(!game.hasKey) return x>58 && y<38 ? 'Climb the tall ladder to get back to the upper slide.' :
      'Follow the upper slide left to the key on the turning ledge.';
    if(x<55) return 'Ride the lower slide to the right.';
    if(y<23) return 'Climb the short ladder on the far bank.';
    return x<76 ? 'Jump at the arrow. Hold Up to catch a vine, then jump to the next.' :
      'Jump over the thorns to the door.';
  }
  if(game.hasKey) return x<78 ? 'Hold Up to grab the cable and ride to the far bank.' : 'Take the key to the door ahead.';
  const {source}=chutes[0];
  if(solid[source.x+source.y*WIDTH]) return 'Climb the ladder. Break the wooden dam with the pickaxe.';
  if(y<33 && !game.zipline && game.trailLocked && x>15) return 'Follow the tunnel left to the ladder for another run.';
  if(game.nextWheel) return 'Slide through the mill wheel. Jump at the arrow for the key.';
  return 'Jump from the slide to reach the brass key.';
}

export function millraceLevel(gear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  const surface=new Uint8Array(WIDTH).fill(25);
  const forest:ForestPlan={id:millrace.id,slug:'canopy',surface,trees:[],arrows:[{x:12.95,y:25,direction:'up'}],
    lights:[[10.5,25],[16,49],[22,48],[47,35],[54,35],[84,27]],
    decks:[{left:42,right:56,y:35,bridge:false},{left:78,right:87,y:27,bridge:false}],
    afterKey:'Ride the cable to the far bank.'};
  solid.fill(M.Bedrock,0,21*WIDTH);
  solid.fill(M.Dirt,21*WIDTH,24*WIDTH);
  solid.fill(M.Grass,24*WIDTH,25*WIDTH);
  // A dry return tunnel runs under the entire flume to the starting ladder.
  for(let x=15;x<39;x++) {
    const top=x<20 ? 49 : 48-Math.max(0,x-24);
    surface[x]=top;
    for(let y=31;y<top;y++) solid[x+y*WIDTH]=y===top-1 || y===31 ? M.Bedrock : M.Stone;
  }
  for(const deck of forest.decks) solid.fill(M.Wood,deck.left+(deck.y-1)*WIDTH,deck.right+(deck.y-1)*WIDTH);
  for(let y=48;y<50;y++) solid[24+y*WIDTH]=M.Wood;
  water.fill(.35,20+48*WIDTH,24+48*WIDTH);
  // A splash pool catches short jumps. Walk out to the left for a retry.
  for(let x=38;x<56;x++) for(let y=23;y<25;y++) {
    if(y===23 && (x===38 || x===55)) continue;
    solid[x+y*WIDTH]=M.Air;
    water[x+y*WIDTH]=y===24 ? .7 : 1;
  }
  const chutes:Chute[]=[{source:{x:24,y:48},drain:{x:38,y:34},
    wheel:{x:34,y:38.5,direction:1,optional:true}}];
  return {name:millrace.name,outdoors:true,environment:'forest',forest,portal:{x:92.5,y:25.88},
    objective:'Climb the ladder. Break the wooden dam with the pickaxe.',
    level:{layout:{solid,water,lava:new Float32Array(solid.length),chutes},spawn:{x:9.5,y:25.81},leftBoundary:5,
      startingGear:gear,crates:[],pickups:gear.includes('pickaxe') ? [] : [{kind:'pickaxe',x:11.5,y:25.85}],
      ladders:[{x:14.31,bottom:25,top:49}],
      key:{x:48.5,y:35.85},ziplines:[{left:53,right:82,start:38.45,end:30.45,signalX:80}],
      patrols:[{kind:'wolf',left:62,right:73,x:69,y:25}]}};
}

export function switchbackLevel(gear:readonly Upgrade[]):StoryChapter {
  // The upper channel runs west on the roof of the lower one. Its outlet
  // drops onto a turning shelf, so missing the turn never means a fatal fall.
  const plan:JunglePlan={...switchback,slug:'twinjaw',exit:91.5,
    objective:'Slide left to the key, then take the lower slide right.',
    key:{x:43.5,y:35.85},
    ground:[[42,56,M.Bedrock],[46,35,M.Grass],[58,23,M.Dirt],[76,17,M.Clay],[WIDTH,24,M.Grass]],
    pools:[[58,76,21]],walls:[],hints:[],pickups:[],thorns:[{x:84,y:24},{x:85,y:24}],
    vines:[{x:62,y:38,length:14.4,ceiling:true},{x:68,y:38,length:15.9,ceiling:true}],
    props:{reeds:[[77,24]],fern:[[68.5,53],[80,24]],obelisk:[[78,24]]},
    ladders:[{x:75.31,bottom:17,top:24},{x:73.69,bottom:17,top:53}],
    patrols:[{kind:'piranha',x:64,y:19.6,left:59,right:69},
      {kind:'crocodile',x:71,y:20.55,left:66,right:74}]};
  const chapter=environmentLevel(plan,gear),level=chapter.level;
  level.spawn={x:69.5,y:53.81};
  level.leftBoundary=40;
  const {solid}=level.layout;
  // Backstop at the launch. Leave the ladder landing clear on the far side.
  for(let y=53;y<55;y++)solid[71+y*WIDTH]=M.Bedrock;
  solid[45+34*WIDTH]=M.Bedrock;
  for(let x=46;x<73;x++) {
    const upper=40+Math.max(0,Math.min(13,x-52));
    for(let y=38;y<upper;y++) solid[x+y*WIDTH]=y===upper-1 && x>64 ? M.Grass : M.Bedrock;
    if(x<58) for(let y=17;y<81-x;y++) solid[x+y*WIDTH]=M.Bedrock;
  }
  // A shallow spring feeds the westbound chute. Leave the spawn and
  // ladder landing dry and fill the basin before the first frame.
  solid.fill(M.Air,65+52*WIDTH,68+52*WIDTH);
  level.layout.water.fill(.65,64+52*WIDTH,68+52*WIDTH);
  level.layout.chutes=[
    {source:{x:67,y:52},drain:{x:52,y:40},wheel:{x:56,y:43.5,direction:-1}},
    {source:{x:45,y:35},drain:{x:58,y:24},wheel:{x:54,y:27.5,direction:1}}
  ];
  return chapter;
}
