import {reinforceFloor} from './cave.ts';
import { type Patrol, type PatrolKind, patrol, bossPatrol } from './enemy-catalog.ts';
import {HEIGHT,WIDTH,Material as M,ridge} from './generator.ts';
import type {StoryChapter} from './story.ts';
import type {AuthoredLevel} from './game.ts';
import type {Upgrade} from './upgrades.ts';
import type {Ladder} from './woodlands.ts';
import {IslandTrial,falls,powderDock} from './island-trial.ts';

export const islandNames=[
  'Timber Tide','Claw Cay','Raft Channel','Powder Beach','The Blue Cut','Shark Reef',
  'Cannon Cove','The Wrecking Bar','The Gun Decks','Dead Man’s Sandbar','The Flotilla',
  'Saltwind Strait','The Broken Wharf','Sawtooth Sound','Broadside Bay','The Raiders’ Anchorage',
  'Crossfire Strait','Devil’s Wake','The Black Gale'
];

// The sea extends behind every excavation. Build up from the seabed, then
// flood the remaining voids, including tunnels and the insides of wrecks.
export function islandLevel(id:number,name:string,gear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  const patrols:Patrol[]=[],ladders:Ladder[]=[];
  const island=new IslandTrial(id),driftwood:{x:number;y:number}[]=[];
  const level:AuthoredLevel={layout:{solid,water,lava:water.slice(),waterline:new Uint8Array(WIDTH).fill(25)},
    startingGear:gear,spawn:{x:8.5,y:26.81},leftBoundary:5,crates:[],pickups:[],patrols,ladders,island,driftwood};
  const portal={x:92.5,y:26.88};
  function block(x:number,end:number,y:number,top:number,m:number=M.Bedrock) {
    for(let row=y;row<top;row++) solid.fill(m,x+row*WIDTH,end+row*WIDTH);
  }
  function beach(x:number,end:number,h=26) {
    block(x,end,12,h-2,M.Clay);block(x,end,h-2,h,M.Sand);
  }
  // Build reefs before flooding, leaving channels at the recovery ladders.
  function reef(points:[number,number][]) {
    ridge(points,(x,top)=>block(x,x+1,12,top));
  }
  function deck(x:number,end:number,h:number,depth=1) {block(x,end,h-depth,h,M.Wood);}
  function ladder(x:number,bottom:number,top:number) {ladders.push({x,bottom,top});}
  function guard(kind:PatrolKind,x:number,y:number,r=0) {
    patrols.push(patrol(kind,x,y,r));
  }
  function supply(kind:Upgrade,x=11,h=26) {
    if(!gear.includes(kind))level.pickups.push({kind,x,y:h+.85});
  }
  function logs(...xs:number[]) {for(const x of xs)driftwood.push({x,y:25.48});}
  function exit(x:number,h:number) {portal.x=x;portal.y=h+.88;}
  function start(h:number) {level.spawn.y=h+.81;}
  block(0,WIDTH,0,12);block(0,4,12,HEIGHT);block(97,WIDTH,12,HEIGHT);
  let objective='';
  switch(id) {
    case 200:
      objective='Jump from the first log for the key. Sink with the timber to slip under the beam.';
      beach(4,16);beach(48,57);exit(54,26);
      ridge([[57,26],[63,30],[68,30],[76,26],[86,27],[97,26]],(x,h)=>beach(x,x+1,h));
      reef([[18,12],[23,16],[28,17],[31,21],[34,21],[39,15],[45,12]]);
      ladder(16.7,12,26);logs(19,24,29,36,41,46); level.key={x:19,y:28.2};
      deck(30,34,32,6);ladder(47.3,12,26);
      guard('puffer',26,21,3);
      guard('sunfin',39,23.7,2.7);
      break;
    case 201:
      objective='Bait a pinch by the striped rope. Drop the cargo net and jump onto it.';
      beach(4,15);deck(15,30,26,2);guard('crab',24,26,2);
      reef([[15,20],[20,18],[24,18],[29,12],[32,12],[36,16],[40,12],[44,12],[49,17],[51,12],[54,12],[62,21],[73,16]]);
      island.pad('net',36,36,9);deck(42,49,29);ladder(41.3,12,29);ladder(30.7,12,26);
      guard('puffer',45,21,2.4);
      deck(53,61,31);guard('pirate',58,31,1);ladder(52.3,12,31);ladder(61.7,21,31);exit(59.5,31);
      break;
    case 202: {
      objective='Step right of center to sail. Duck under the arch. Stand near the bow for the high fork.';
      const {top,lip,dock}=falls;
      level.spawn={x:dock,y:top+.55+.81};
      island.pad('raft',dock,top+.55,5);
      // Moor the escape craft past the shallow rock shelf. It can take
      // the low channel without crossing the starter raft's launch area.
      island.pad('skiff',46.2,top+.45,6);
      // A sealed head pool keeps the rapids supplied without flooding the
      // lower lagoon. The spill over the lip is drawn as a moving curtain.
      beach(4,14,top+1);block(14,15,12,top);
      block(15,lip,12,top-5);block(lip-1,lip,top-5,top);
      block(37,43,top-5,top);
      for(let y=top-5;y<top;y++)for(let x=15;x<lip-1;x++) {
        const i=x+y*WIDTH;
        if(!solid[i])water[i]=1;
      }
      ladder(15.7,top-5,top+1);ladder(36.3,top-5,top);ladder(43.7,top-5,top);
      block(28,33,top+2,top+8);block(29,32,top+8,top+9,M.Grass);
      block(48,56,top+3,top+5);guard('shark',24,top-3,5);
      beach(85,97,27);deck(82,85,27);
      reef([[lip+2,12],[69,14],[75,20],[80,12]]);
      ladder(81.3,12,27);ladder(lip+.7,12,top);
      exit(92,27);
      break;
    }
    case 203:
      objective='Let the first shot break the shield. Stay left of the keg for another shot, or pick through the fuse.';
      beach(4,16,30);start(30);supply('pickaxe',11,30);
      reef([[16,22],[22,15],[27,14],[35,19]]);
      deck(16,35,30,2);deck(23,24,31);deck(27,28,32,2);guard('gunner',32,30);
      block(powderDock.left,39,12,39);block(39,59,12,25);block(59,powderDock.right,12,34);
      for(let y=25;y<33;y++)water.fill(1,39+y*WIDTH,59+y*WIDTH);
      deck(44,55,35);deck(64,67,25);deck(67,68,26,2);deck(68,77,27,3);ladder(77.7,12,27);exit(74,27);
      break;
    case 204:
      objective='Dive under the cliff. Surface in the air pocket and shovel through the sand overhead.';
      beach(4,16);supply('shovel');block(16,65,12,20);ladder(16.7,20,26);
      ridge([[20,20],[26,18],[33,18],[39,17],[44,20]],(x,h)=>block(x,x+1,h,20,M.Air));
      block(23,32,23,41);block(32,44,26,41);block(39,43,26,27,M.Sand);block(39,43,27,41,M.Air);block(44,51,20,41);
      for(let y=27;y<38;y++)water.fill(1,39+y*WIDTH,43+y*WIDTH);
      // The landing used to end in a sheer drop with no way back to the blowhole.
      ridge([[51,38],[63,38],[68,40],[75,39],[86,42],[97,38]],(x,h)=>beach(x,x+1,h));
      exit(59,38);
      break;
    case 205:
      objective='Swim under the reef. Chop the red bait line to distract the sharks.';
      beach(4,16);supply('pickaxe');ladder(25.7,19,26);deck(16,25,26);deck(21,22,27);
      block(16,69,12,19);block(32,50,22,38);block(36,47,38,42);
      for(const x of [33,40,47])guard('shark',x,20.3,3);
      ridge([[28,19],[32,16],[36,16],[40,19],[46,15],[51,16],[57,19]],(x,h)=>block(x,x+1,h,19,M.Air));
      ridge([[32,22],[36,25],[40,22],[43,22],[47,24],[50,22]],(x,h)=>block(x,x+1,22,h,M.Air));
      beach(60,69);ladder(59.3,19,26);exit(66,26);
      ridge([[69,26],[75,29],[81,27],[85,27],[90,30],[97,26]],(x,h)=>beach(x,x+1,h));
      break;
    case 206:
      objective='Roll downhill. Launch at the foam arrows and land on both beaches above the guns.';
      start(39);supply('roll',11,39);
      for(let x=4;x<29;x++)beach(x,x+1,39-Math.min(5,Math.max(0,Math.floor((x-12)/2))));
      beach(49,67,31);beach(87,97,28);exit(94,28);
      reef([[29,20],[36,14],[41,14],[49,22]]);
      reef([[67,21],[74,17],[79,19],[84,17],[87,20]]);
      deck(33,38,31);deck(71,76,28);
      ladder(29.65,24,34);ladder(48.35,24,31);
      for(const [x,y] of [[36,31],[74,28]]) patrols.push({kind:'gunner',x,y,left:x,right:x,mortar:true});
      level.course=[
        {direction:1,lip:29,top:34,left:49,right:67,y:31,restart:9,restartY:39,takeoff:24},
        {direction:1,lip:67,top:31,left:87,right:97,y:28,restart:51,takeoff:62}
      ];
      break;
    case 207:
      objective='Break the striped ballast plug in the wreck. Climb the rising ribs to the crow’s nest.';
      beach(4,15);supply('pickaxe');deck(15,32,26);deck(28,30,27);
      reef([[15,19],[20,15],[25,17],[31,12],[34,12],[40,16],[48,15],[55,12],[58,12],[66,21],[73,17]]);
      for(let i=0;i<6;i++) island.pad('rib',33+4*i,25-i,3.8);
      deck(57,68,39,2);ladder(56.3,12,33);ladder(32.7,12,26);exit(65,39);
      break;
    case 208:
      objective='Climb the gun decks. Bait a shot to ride a recoil lift. A broken gun releases its lift too.';
      deck(4,48,26,2);supply('pickaxe');
      reef([[4,16],[14,20],[23,15],[33,12],[41,16],[45,16],[55,20],[62,12]]);
      for(const [i,x] of [33,19,36].entries()) {
        const h=26+i*7,side=i===1 ? -1 : 1;
        guard('gunner',x,h);island.pad('lift',x-4*side,h,4.6);
        ladder(x-4*side,h+3,h+7);
        deck(6,x-4*side-2,h+7,2);deck(x-4*side+2,48,h+7,2);
      }
      block(46,48,26,47,M.Wood);exit(41,47);
      break;
    case 209:
      objective='Follow the footprints at low tide. Press Up at the bell to call a ferry across the channel.';
      beach(4,15,29);start(29);
      for(let x=15;x<47;x++)beach(x,x+1,25+Math.floor(((x-31)/8)**2));
      block(28,32,12,28);ladder(27.3,24,28);beach(47,52,29);
      ladder(46.3,23,29);ladder(52.7,12,29);island.pad('ferry',73,25.6,6);
      beach(77,97,27);ladder(76.3,12,27);exit(83,27);
      reef([[54,12],[59,18],[62,18],[66,15],[70,16],[75,12]]);
      break;
    case 210:
      objective='Ride the blue boat. Jump from its mast to the passing red sail. Swimmers can climb the low jetty and spin jump up the steps.';
      deck(4,15,27,2);start(27);supply('spin',11,27);
      reef([[17,12],[26,18],[31,18],[38,14],[46,15],[51,20],[54,20],[63,13],[70,12]]);
      ladder(18,26,31);ladder(15.7,12,27);island.pad('sloop',18,26,9);island.pad('mast',18,31,2.4);
      island.pad('sail',70,33,8);island.pad('dinghy',30,25.4,5);
      // Flush risers keep a running jump from slipping under the next deck.
      deck(72,75,26);deck(75,78,29,3);deck(78,87,32,3);
      ladder(71.3,12,26);exit(84,32);
      break;
    case 211:
      objective='Take the gravity boots. Walk under the headwind to the brass release wheel. Press Up there.';
      beach(4,17);supply('gravityBoots');ladder(17.7,18,26);block(17,69,12,18);
      for(const [x,h] of [[22,20],[30,19],[38,20],[47,20]]){
        block(x,x+4,18,h);
        if(h>19)block(x-1,x,18,h-1);
      }
      block(51,56,21,30);
      // The winch draws the lower eight rows up into a stone gatehouse.
      block(62,63,18,31);block(65,69,18,31);ladder(64.3,18,31);
      block(51,52,21,23,M.Air);block(55,56,21,22,M.Air);
      block(56,58,27,29);block(57,61,28,29);block(61,62,26,30);
      deck(69,78,31);
      ridge([[78,31],[83,33],[91,30],[97,32]],(x,h)=>beach(x,x+1,h));
      exit(75,31);
      break;
    case 212:
      objective='Keep moving as you jump onto the brass switch. Divert a keg down the ramp to smash the gate.';
      beach(4,15,33);start(33);supply('spin',11,33);deck(15,27,33);ladder(27.7,12,33);ladder(39.3,12,33);
      reef([[15,21],[21,19],[26,12],[31,12],[35,15],[38,12],[41,12],[50,20],[55,18],[60,20],[66,12]]);
      for(let i=0;i<5;i++)island.pad('plank',27.5+i*3,33,3.3);
      deck(40,49,33);ladder(49.7,12,33);
      island.pad('switch',44.5,36,3.8);
      deck(59,65,33);block(60,62,24,32,M.Wood);
      block(72,73,27,35);
      guard('gunner',62,33);deck(68,79,27,2);ladder(67.3,12,27);
      // Foot the gate in the bank. A ladder behind it would bypass the diverter.
      block(72,79,12,25);reinforceFloor(level.layout,72,79,25,27);
      ridge([[79,27],[82,27],[87,30],[93,27],[97,28]],(x,h)=>beach(x,x+1,h));
      exit(76,27);
      break;
    case 213:
      objective='Jump over the reef in gravity boots. Step into the bubbling vent and ride it to the high pier.';
      beach(4,14);supply('gravityBoots');block(14,69,12,17);
      for(const x of [18,31,44]) {
        // Offset overhangs leave headroom over the three running jumps.
        const crown=x===31?41:x===18?36:38;
        ridge([[x-1,24],[x,20],[x+2,20],[x+4,25],[x+8,30],[x+11,34]],
          (u,h)=>block(u,u+1,h,crown));
        ridge([[x-1,crown-4],[x+3,crown+1],[x+7,crown-1],[x+11,crown-4]],
          (u,h)=>block(u,u+1,h,crown+1,M.Air));
        reef([[x+4,17],[x+6,19],[x+7,20],[x+8,19],[x+10,17]]);
      }
      block(53,57,20,37);block(62,67,17,37);deck(67,76,37);
      block(53,54,20,22,M.Air);block(56,57,20,23,M.Air);
      block(53,55,34,37,M.Air);block(55,56,36,37,M.Air);
      ridge([[76,37],[79,37],[85,40],[90,36],[97,38]],(x,h)=>beach(x,x+1,h));
      ladder(61.3,23,37);exit(73,37);
      break;
    case 214:
      objective='Press Up at either winch to raise a barricade. Cross between cannon shots.';
      deck(4,24,27,2);start(27);deck(27,46,27);deck(49,74,27,2);
      reef([[4,19],[11,20],[17,16],[23,12],[28,12],[33,17],[39,19],[47,12],
        [50,12],[59,17],[67,14],[77,21],[88,12]]);
      for(const x of [27,49])ladder(x-.7,12,27);
      ladder(24.7,12,27);ladder(74.7,19,27);exit(71,27);
      break;
    case 215:
      objective='Follow the anchor under the brig. Defeat the pirate. Take the key by the chart and climb through the skylight.';
      beach(4,15);block(15,65,12,18);
      ridge([[17,18],[21,15],[25,16],[29,18],[36,18],[41,14],[48,18]],(x,h)=>block(x,x+1,h,18,M.Air));
      deck(27,33,33,12);deck(33,65,33,2);deck(33,49,24);deck(53,65,24);
      deck(61,65,31,13);deck(33,42,38,2);deck(46,65,38,2);
      block(42,46,31,33,M.Air);ladder(49.7,18,24);ladder(43.5,24,38);
      reinforceFloor(level.layout,37,42,23,24);
      // A sealed timber cabin on the upper deck, open only through the door.
      deck(54,56,43);deck(55,61,44);deck(60,62,43);
      block(61,62,38,43,M.Wood);
      reinforceFloor(level.layout,54,62,36,44);
      level.keyDoor={x:54.5,y:38};
      level.key={x:39,y:24.85};
      guard('pirate',39,24,3);supply('pickaxe');exit(58,38);
      break;
    case 216:
      objective='Roll ahead of the powder keg. Jump at the arrows and land on both switch decks to blow the boom.';
      start(43);deck(4,25,43,2);supply('roll',11,43);
      reef([[4,15],[11,17],[23,12],[31,16],[37,16],[46,21],[57,13],[69,12],[84,19],[97,15]]);
      deck(44,60,39,2);deck(81,97,34,2);block(90,92,34,40,M.Wood);
      ladder(25.65,24,43);ladder(43.35,24,39);ladder(80.35,24,34);
      level.course=[
        {direction:1,lip:25,top:43,left:44,right:60,y:39,restart:8,takeoff:19},
        {direction:1,lip:60,top:39,left:81,right:90,y:34,restart:45,takeoff:55}
      ];exit(94,34);
      break;
    case 217:
      objective='Cross on the rising spars. Hook the gold lantern under the stern and reel up. Catch the lifeboat if you fall.';
      beach(4,16);supply('grapple');ladder(16.7,12,26);
      reef([[20,12],[28,19],[33,18],[38,12],[41,12],[47,17],[52,17],[59,12],[69,12],[77,19],[86,16]]);
      for(let i=0;i<7;i++)island.pad('spar',19+i*7,27+i*.42,4.2);
      ladder(39,12,27);ladder(60,12,28);
      island.pad('dinghy',20,25.25,6);
      deck(68,83,38,2);deck(65,68,41,2);ladder(67.3,12,34);exit(79,38);
      break;
    case 218:
      objective='Duck the pistol and parrot. Dodge grenades, defeat the captain, then fly up the stern.';
      beach(4,14);beach(30,36);block(14,97,12,17);supply('pickaxe',12);
      logs(16.7,22,27.3,38.25,42.75,47.25,51.75);
      guard('shark',22,23,6.5);guard('shark',45,23,7.5);
      ladder(29.32,17,26);ladder(53.32,17,29);
      block(54,97,26,28);deck(54,97,29);
      patrols.push({kind:'gunner',x:58,left:58,right:58,y:29,bowGun:true});
      guard('gunner',66,29);
      patrols.push(bossPatrol('captain',{vulnerableFromX:54,x:84,y:29,left:69,right:92}));
      supply('jet',90,29);deck(89,97,39,2);exit(94,39);
      reinforceFloor(level.layout,54,97,28,29);
      reinforceFloor(level.layout,89,97,37,39);
      break;
    default:throw new Error('Unknown island '+id);
  }
  for(let i=0;i<25*WIDTH;i++)if(!solid[i])water[i]=1;
  return {name,objective,level,portal,outdoors:true,environment:'island'};
}
