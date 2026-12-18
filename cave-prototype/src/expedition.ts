import {duneChapters,desertMaps,desertMap,type DesertMap} from './desert-maps.ts';
import {HEIGHT,WIDTH,Material as M} from './generator.ts';
import {environmentLevel} from './environments.ts';
import type {StoryChapter} from './story.ts';
import type {AuthoredLevel} from './game.ts';
import type {JunglePlan} from './jungle-levels.ts';
import type {Upgrade} from './upgrades.ts';
import type {Ladder,Zipline} from './woodlands.ts';

type World='cave'|'snow'|'swamp'|'forest'|'desert'|'island'|'castle';
type Route={id:number;world:World;name:string;rooms:string;index:number;desert?:DesertMap};
export const routes=new Map<number,Route>();
// Stable save IDs. Each row orders three encounters from the entrance to the exit.
function series(world:World,base:number,rows:string[]) {
  return rows.map((row,index)=>{
    const id=base+index,rooms=row.slice(0,3),name=row.slice(4);
    routes.set(id,{id,world,rooms,name,index});
    return id;
  });
}
export const caves=series('cave',100,[
  'wkl Lantern Drift','swh The Drowned Bell','lks The Ember Vault','hlw The Last Fault'
]);
export const snows=series('snow',120,[
  'ipi Needle Pass','swp The Meltwater Shelf','pit Cracked Glacier','ksi The Blue Quarry',
  'wti Cold Snap','pst The Hanging Drift','ikp Frozen Beacon','twk Bearskin Tarn',
  'spt Knife Ridge','wip Glasswater','tks Whiteout Watch','tip The North Face'
]);
export const swamps=series('swamp',140,[
  'mvs Reed Crossing','pcv Lily Narrows','tpm Thorn Ferry','vsc Mossback Lagoon',
  'cmt The Green Teeth','psp Fishbone Run','vtm The Hanging Garden','mpc Monkey Court',
  'ctv The Sunken Causeway','tsp Coiled Roots','pvm Flooded Idols','sct Mangrove Maze',
  'mvc Orchid Falls','ptc The Crooked Banks','cpm Temple of Scales','vbB The River Coil'
]);
export const forests=series('forest',160,[
  'hbl Birch Bells','lth The Fox Trail','bhh Pine Needle Ridge','thb The Watch Platforms',
  'hlt The Timber Lift','btl Old Crow Bridge','llb Mossy Crossings','tbh The Night Watch',
  'hth Lightning Oak','blt Ropewalk Ridge','tht The Sentry Pines','lbB Grizzly Clearing'
]);
export const deserts:number[]=duneChapters.map(map=>map.id);
duneChapters.forEach((map,index)=>{
  routes.set(map.id,{id:map.id,name:map.name,world:'desert',rooms:'',index,desert:map});
});
// Insert handcrafted stops without shifting any saved map IDs or the pharaoh finale.
for(const map of desertMaps) {
  const index=deserts.indexOf(map.after)+1;
  deserts.splice(index,0,map.id);
  routes.set(map.id,{id:map.id,name:map.name,world:'desert',rooms:'',index,desert:map});
}
export const islands=series('island',200,[
  'dpc Timber Tide','cpd Claw Cay','rdp Raft Channel','sgd Powder Beach',
  'pds The Blue Cut','crs Shark Reef','gdp Cannon Cove','drc The Wrecking Bar',
  'psg The Gun Decks','scr Dead Man’s Sandbar','rgd The Flotilla','dsp Saltwind Strait',
  'gcr The Broken Wharf','srd Sawtooth Sound','cgs Broadside Bay','rsg The Raiders’ Anchorage',
  'gdg Crossfire Strait','sds Devil’s Wake','dbB The Black Gale'
]);
export const castles=series('castle',220,[
  'whk The Servants’ Stairs','klw The Broken Gallery','hsk Guardroom Below','slk The Coal Lift',
  'khs The Cloisters','lkw Foundry Gate','swk The Cracked Chapel','hkl The Bell Tower',
  'ksw The Armour Vault','wlk The Red Arcade','shk The Watchtower','lhk The Iron Choir',
  'kls The Inner Ward','hkw The Black Library','lsk The Execution Hall','khw The Wizard’s Stair'
]);
export const setbacks=new Map<number,{items:Upgrade[];message:string}>([
  [swamps[0],{items:['jet'],message:'The vines tore off my jet pack! I’ll have to swing across.'}],
  [27,{items:['drill','jet'],message:'Sand in the motors! I’ll have to dig with my shovel.'}],
  [28,{items:['jet','gravityBoots'],message:'The tide took my gear! I’ll have to swim or use the driftwood.'}]
]);
export function entryGear(id:number,gear:readonly Upgrade[]) {
  const loss=setbacks.get(id);
  return gear.filter(item=>!loss?.items.includes(item));
}

function marsh({id,name,rooms,index}:Route,gear:readonly Upgrade[]) {
  const boss=rooms.endsWith('B');
  const plan:JunglePlan={id,name,slug:'marsh-'+id,ground:[],pools:[],vines:[],walls:[],thorns:[],
    objective:boss?'Dodge the river serpent’s rush. Strike its head to free the portal.':
      'Swing over the pools. Cut the tangles and find the brass key.',
    props:{reeds:[],fern:[],obelisk:[]},exit:92.5,hints:[],patrols:[],
    pickups:[{kind:'pickaxe',x:12,y:26.8},{kind:'spin',x:15,y:26.8}]};
  const patrols:JunglePlan['patrols'][number][]=[];
  for(let i=0;i<(boss?1:3);i++) {
    const code=rooms[i],a=19+i*24+(index+i)%3,b=a+(code==='v'?15:code==='p'?13:10);
    plan.ground.push([a,26,M.Grass],[b,19,M.Dirt]);
    // The summit can leave the player wearing gravity boots. Provide a dry way out.
    (plan.ladders??=[]).push({x:b-.7,bottom:19,top:26});
    plan.pools.push([a,b,25]);
    plan.vines.push({x:a+4,y:35+i%2,length:8.6+i%2});
    if(b-a>11) plan.vines.push({x:b-4,y:37,length:10.4});
    plan.props.reeds.push([a-1,26]);
    plan.props.fern.push([b+1,26]);
    if(code==='p'||code==='c') patrols.push({kind:code==='p'?'piranha':'crocodile',x:a+5,y:code==='p'?23.4:24.6,left:a+1,right:b-1});
    if(code==='m') patrols.push({kind:'monkey',x:b+3,y:31,left:b+2,right:b+4});
    if(code==='s') patrols.push({kind:'snake',x:b+4,y:26,left:b+1,right:b+7});
    if(code==='t') plan.thorns.push({x:b+2,y:26},{x:b+3,y:26});
    if(code==='v'||code==='t') plan.walls.push({x:b+5,bottom:26,top:34});
  }
  if(boss) {
    patrols.push({kind:'snake',boss:'serpent',x:76,left:48,right:89,y:26});
    plan.props.obelisk.push([46,26],[90,26]);
  } else plan.key={x:85.5,y:26.85};
  plan.ground.push([WIDTH,26,M.Grass]);
  plan.patrols=patrols;
  return environmentLevel(plan,gear);
}

export function expedition(route:Route,gear:readonly Upgrade[]):StoryChapter {
  const {world,name,rooms,index,id}=route;
  if(route.desert) return desertMap(route.desert,gear);
  if(world==='swamp') return marsh(route,gear);
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length),lava=water.slice();
  function fill(a:number,b:number,low:number,high:number,m:number=M.Bedrock) {
    for(let y=low;y<high;y++) {
      solid.fill(m,a+y*WIDTH,b+y*WIDTH);
      if(m!==M.Air) water.fill(0,a+y*WIDTH,b+y*WIDTH);
    }
  }
  function pool(a:number,b:number,low:number,high:number,fluid=water) {
    fill(a,b,low,high,M.Air);
    for(let y=low;y<high;y++) fluid.fill(1,a+y*WIDTH,b+y*WIDTH);
  }
  const patrols:NonNullable<AuthoredLevel['patrols']>[number][]=[],ladders:Ladder[]=[];
  const base=world==='castle'?27:world==='snow'?35:26;
  const level:AuthoredLevel={layout:{solid,water,lava},spawn:{x:8.5,y:base+.81},leftBoundary:5,
    startingGear:gear,crates:[],pickups:[],patrols,ladders};
  const portal={x:92.5,y:base+.88},boss=rooms.endsWith('B');
  const chapter:StoryChapter={level,name,portal,outdoors:world!=='cave',objective:'',
    environment:world==='cave'||world==='snow'?undefined:world};
  function item(kind:Upgrade,x:number,y=base) {
    if(!gear.includes(kind)) level.pickups.push({kind,x,y:y+.85});
  }
  function guard(kind:typeof patrols[number]['kind'],x:number,y=base,r=2) {
    patrols.push({kind,x,y,left:x-r,right:x+r});
  }
  function ladder(x:number,bottom:number,top:number) {
    ladders.push({x:x-.68,bottom,top});
  }
  const chambers=(build:(code:string,x:number,i:number)=>void)=>{
    for(let i=0;i<(boss?1:3);i++) build(rooms[i],14+i*24+(index+2*i)%3,i);
  };
  fill(0,WIDTH,0,base);
  fill(97,WIDTH,base,HEIGHT);
  fill(0,4,base,HEIGHT);
  if(boss) item('pickaxe',12);
  if(world==='forest') {
    const ziplines:Zipline[]=[],surface=new Uint8Array(WIDTH).fill(base);
    level.ziplines=ziplines;
    const forest:NonNullable<StoryChapter['forest']>={id,slug:'canopy',surface,trees:[],decks:[],arrows:[],lights:[],afterKey:''};
    chapter.forest=forest;
    chapter.objective=boss?'Ride to the clearing. Jump the bear’s charge and hit it as it stops.':
      'Climb the marked ladders. Hold Up to ride each cable through its lantern.';
    fill(0,97,23,26,M.Dirt);fill(0,97,25,26,M.Grass);
    function deck(left:number,right:number,y:number,bridge=false) {
      forest.decks.push({left,right,y,bridge});
      fill(left,right,y-1,y,M.Wood);
    }
    chambers((code,x,i)=>{
      const high=(code==='h'?44:code==='l'?36:40)+(index+i)%3;
      const low=(code==='h'?32:code==='t'?35:30)+(index*2+i)%3;
      const start=x+2,end=x+(code==='b'?15:18);
      ladder(x,base,high);
      forest.arrows.push({x:x-.7,y:base+2});
      ladder(end+(code==='b'?8:3)+1,base,low);
      deck(x,x+5,high);
      deck(end-2,end+3,low);
      if(code==='b') deck(end+3,end+8,low,true);
      if(code==='t') guard('bandit',end+1,low,1);
      if(code==='l') guard('wolf',x+11);
      if(code==='b' && !boss) guard('spider',end+5,low,1.4);
      forest.lights.push([start,high+1],[end,low+1]);
      ziplines.push({left:start,right:end,start:high+3.45,end:low+3.45,signalX:end-1.6});
    });
    if(boss) patrols.push({kind:'wolf',boss:'bear',x:77,y:26,left:46,right:90});
    if(index===7) item('jet',87);
  } else if(world==='island') {
    chapter.objective=boss?'Leap past the cannons and defeat the captain aboard the Black Gale.':
      'Jump before the driftwood sinks. Watch for sharks and cannon fire.';
    level.layout.waterline=new Uint8Array(WIDTH).fill(25);
    fill(0,97,19,24,M.Clay); fill(0,97,24,26,M.Sand);
    const logs:NonNullable<AuthoredLevel['driftwood']>=[];
    level.driftwood=logs;
    function crossing(a:number,b:number,count:number,boarding=false) {
      fill(a,b,25,26,M.Air);
      pool(a,b,17,25);
      if(!boarding) ladder(b,17,26);
      for(let j=0;j<count;j++) logs.push({x:a+(j+.5)*(b-a)/count,y:25.48});
      guard('shark',(a+b)/2,23,(b-a)/2-1.5);
    }
    chambers((code,x,i)=>{
      const span=code==='r'?20:code==='c'?10:code==='p'?12:16;
      crossing(x,x+span,code==='r'?5:code==='c'?2:3);
      if(code==='p') {
        // Leave the central log clear for the key jump.
        fill(x,x+3,26,27,M.Wood);
        logs.splice(logs.length-3,1);
      }
      if(!boss && i===index%3) {
        const mid=Math.floor(x+span/2);
        // The key hangs above the channel, outside swimming reach.
        level.key={x:mid+.5,y:28.2};
        chapter.objective='Jump from the driftwood to snatch the brass key above the water.';
      }
      if(code==='g'||code==='s') guard(code==='g'?'gunner':'pirate',x+span+2,26,code==='g'?0:1.2);
      if(code==='c') guard('crab',x+14);
    });
    if(boss) {
      crossing(36,54,4,true);fill(54,97,25,26,M.Air);pool(54,97,17,25);
      fill(54,97,26,28,M.Bedrock);fill(54,97,28,29,M.Wood);
      ladder(54,17,29);portal.y=29.88;
      patrols.push({kind:'gunner',x:56,left:56,right:56,y:29,bowGun:true});
      guard('gunner',66,29,0);
      patrols.push({kind:'pirate',boss:'captain',x:84,y:29,left:69,right:92});
    }
    if(index===11) item('gravityBoots',87);
    if(boss) item('jet',90,29);
  } else if(world==='snow') {
    chapter.mountain=8+index;
    const drops:NonNullable<AuthoredLevel['mountain']>['drops'][number][]=[];
    level.mountain={wind:1+index%4,phase:index*.71,drops};
    fill(0,97,23,34,M.Stone);fill(0,97,34,35,M.Snow);
    chapter.objective=rooms.includes('k')?'Climb to the beacon key. Time your jumps between gusts.':
      'Cross the frozen ridge. Use snowballs to clear the way.';
    item('spin',11);
    chambers((code,x)=>{
      if(code==='w') {pool(x+2,x+16,31,35);fill(x+8,x+11,31,35,M.Ice);ladder(x+16,31,35);}
      if(code==='i'||code==='p') {
        fill(x,x+19,33,35,M.Ice);
        for(const offset of [2,8,14]) {
          fill(x+offset,x+offset+3,0,35,M.Air);
          drops.push({left:x+offset,right:x+offset+3,bottom:23,kind:'cloud'});
        }
        if(code==='p') fill(x+5,x+8,35,36,M.Snow);
      }
      if(code==='t') guard('troll',x+10,35,6);
      if(code==='s') {guard('spider',x+8,35,5);guard('spider',x+16,35,2);}
      if(code==='k') {
        fill(x+6,x+13,35,41,M.Ice);ladder(x+6,35,41);
        level.key={x:x+9,y:41.85};ladder(x+13.99,35,41);
      }
    });
  } else {
    const castle=world==='castle';
    const y=base;
    fill(0,WIDTH,y+11,HEIGHT);
    item('pickaxe',11);
    chapter.objective=castle?'Find the brass key and unlock the stair gate. Strike cracked bricks with the pickaxe.':
      'Breach the seams and cross the flooded shafts. Look for keys on upper ledges.';
    let key={x:84.5,y:y+.86};
    let wall:NonNullable<AuthoredLevel['upper']>['crackedWall'];
    chambers((code,x)=>{
      if(code==='k') {
        fill(x+6,x+16,y+5,y+6);ladder(x+6,y,y+6);
        key={x:x+14,y:y+6.85};guard(castle?'swordsman':'spider',x+10,y+6);
      } else if(code==='w'&&!castle) {
        pool(x+1,x+18,y-5,y);fill(x+6,x+13,y-1,y+11);
        ladder(x+18,y-5,y);
      } else if(code==='l') {
        for(const dx of [2,8,14]) pool(x+dx,x+dx+3,y-3,y,lava);
        if(castle) guard('archer',x+19,y,0);
      } else if(code==='s'||code==='w') {
        if(castle) wall={x:x+8,y,w:3,h:4};
        fill(x+8,x+11,y,y+11,M.Stone);
        fill(x+8,x+11,y+4,y+11);
        guard(castle?'axeman':'spider',x+15);
      } else {
        fill(x+5,x+15,y,y+4);ladder(x+5,y,y+4);ladder(x+15.99,y,y+4);
        guard(castle?'vampire':'spider',x+10,y+4);
      }
    });
    if(castle) {
      fill(86,89,31,38);
      level.upper={crackedWall:wall,map:{id,gate:87.5,key:key.x,keyY:key.y},bars:[],arrows:[],
        lights:[[10,31],[35,31],[59,31],[83,31]],hints:[[0,chapter.objective]]};
    } else if(rooms.includes('k')) level.key=key;
  }
  return chapter;
}
