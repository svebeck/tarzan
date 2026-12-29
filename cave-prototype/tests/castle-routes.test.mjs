import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {castleLook,ARMOURY,THRONE} from '../src/upper-castle.ts';
import {Game} from '../src/game.ts';
import {sluicePatches} from '../src/fluid-surface.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {storyChapter,atStoryPortal} from '../src/story.ts';
import {SWING_TICKS} from '../src/tool-swing.ts';
await RAPIER.init();
const maps=debugMaps().filter(m=>m.id>=220 && m.id<=235);

test('Castle framing keeps the miner and the next target on a narrow phone',()=>{
  const w=4.5,h=6;
  for(const [id,x,y,target] of [[227,31,27.8,37],[233,23,32.8,28],[THRONE.id,26.3,33,22],[ARMOURY.id,57,34.8,62]]){
    const button=storyChapter(id).level.machines?.[0].stations[0];
    const {dx,dy}=castleLook(id,x,y,w,h,false,button);
    assert.ok(Math.abs(dx)<=w-1.6 && Math.abs(target-x-dx)<w-1);
    if(id===ARMOURY.id)assert.ok(y+dy-h<27 && y+dy+h>y+1);
    if(button)assert.equal(castleLook(id,x,y,17,10,false,button).dx,1);
  }
  assert.equal(castleLook(THRONE.id,26.3,33,w,h,true).dx,1);
  const tall=castleLook(227,32,27.8,3.5,7.6,false,{x:37,y:27});
  assert.ok(5-tall.dx<3 && tall.dx<2.5,'full catch and miner fit a tall phone');
});

test('Foundry Gate pours through open slats from the cistern to the cooling channel',t=>{
  const g=new Game(undefined,storyChapter(225).level);
  t.after(()=>g.dispose());
  const c=g.cave,gate=g.machinery.sluice;
  const {target:{x,y},width,spillFloor}=gate;
  const render=()=>sluicePatches(c,gate);
  assert.ok(!render().some(p=>p.fall));
  g.machinery.start(g,gate);
  let reached=false,full=false;
  while(g.machinery.busy){
    g.step(0);
    const before=c.water.slice();
    const patches=render();
    assert.deepEqual(c.water,before);
    const falls=patches.filter(p=>p.fall);
    const lanes=new Set();
    for(const {face} of falls){
      const lane=Math.floor(face.reduce((sum,v)=>sum+v.x,0)/face.length);
      assert.ok(lane>=x && lane<x+width && !c.solid[lane+y*c.width]);
      lanes.add(lane);
    }
    for(const lane of lanes){
      const column=falls.flatMap(p=>p.face).filter(v=>v.x===lane+.5);
      assert.ok(Math.max(...column.map(v=>v.y))>=y+1,'stream reaches the lip');
      if(Math.min(...column.map(v=>v.y))<spillFloor+1)reached=true;
    }
    if(lanes.size===width)full=true;
    assert.ok(patches.every(p=>!p.surface || p.surface.every(v=>v.y<=spillFloor+2 || v.y>=y+1)),
      'no hovering puddle in the fall');
  }
  assert.ok(reached && full);
  for(let col=24;col<38;col++)assert.ok(c.solid[col+(spillFloor-1)*c.width],'continuous crossing');
  for(let i=0;i<480;i++)g.step(0);
  assert.ok(!render().some(p=>p.fall),'the empty cistern stops pouring');
});

// Coal Lift and Bell Tower have dedicated full routes in machinery.test.mjs.
// Use the campaign loadout and inputs from spawn, including failed attempts.
function cross(t,map,alternate=false){
  const c=storyChapter(map.id,map.gear),g=new Game(undefined,c.level);
  t.after(()=>g.dispose());
  const p=()=>g.player.translation(),right={x:1,y:0};
  let ticks=0,ready=0,impacts=0,glimpses=0;
  const releases=[];
  function step(axis=0,vertical=0,dig=null,reel=0){
    const {x,y}=p();
    if(ticks>=ready && !g.machinery.busy && !g.carrying){
      const foe=g.monsters.find(m=>!(alternate && m.gargoyle) && m.ready && !m.guarding && Math.abs(m.x-x)<1.72 && Math.abs(m.y-y)<1.65);
      if(foe && g.strikeMonster({x:Math.sign(foe.x-x),y:0},'pickaxe',true))ready=ticks+SWING_TICKS;
      else if(dig){
        const tool=dig.tool??'pickaxe';
        for(const aim of dig.x?[dig,{x:1,y:1}]:[dig]){
          const target=g.digTarget(aim.x,aim.y,tool,true);
          if(target && g.dig(target.x,target.y,tool,aim,true)){ready=ticks+SWING_TICKS;break;}
        }
      }
    }
    ticks++;
    g.step(axis,{vertical,grappleReel:reel});
    if(g.machinery.chapelImpact)impacts++;
    for(const cue of g.castle.events){
      if(cue.type==='apparition')glimpses++;
      if(cue.type==='release')releases.push(cue.x);
    }
    assert.notEqual(g.lastDamage,'fall','Hard landing at '+JSON.stringify(p()));
    assert.ok(!g.dead && !g.respawns,'Died at '+JSON.stringify([p(),g.lastDamage]));
  }
  function until(done,...args){
    const limit=ticks+800;
    while(!done() && ticks<limit) step(...args);
    assert.ok(done(),done+' stalled at '+JSON.stringify([p(),g.lastDamage,g.hearts]));
  }
  const walk=(x,v=0,mine=null)=>{
    const dir=Math.sign(x-p().x);
    until(()=>dir*(x-p().x)<.05,dir,v,mine);
  };
  const climb=(x,y)=>{walk(x);until(()=>p().y>=y+.84,0,1);};
  const leap=(x,end)=>{walk(x);g.jump();walk(end);};
  const wait=n=>{for(let i=0;i<n;i++)step();};
  function use(x){
    walk(x);
    assert.ok(g.machinery.use(g),'out of reach at '+JSON.stringify(p()));
    until(()=>!g.machinery.busy);
    assert.ok(g.machinery.devices[0].latched);
  }
  function hookUp(x,y){
    walk(x);wait(12);g.useGrapple({x:0,y:1});
    until(()=>p().y>y+1,0,0,null,1);
    assert.ok(g.grapple.attached);
    g.jump();walk(x+4);
  }
  switch(map.id){
    case 220:
      walk(29,0,right);climb(31.3,33);walk(50);break;
    case 221:
      if(alternate){walk(37);until(()=>p().y<23);climb(33.7,27);walk(30);}
      climb(18.3,32);use(27);walk(31);leap(52.3,60);break;
    case 222:
      walk(15.6);until(()=>p().y<23,0,-1,{x:0,y:-1});use(28);climb(44.3,29);break;
    case 224:
      climb(20.3,29);walk(27);
      if(alternate){walk(29.5);until(()=>!g.cave.solid[30+27*g.cave.width]);}
      walk(36,0,right);climb(38.3,29);break;
    case 225:
      use(20);until(()=>g.cave.cooled>0);wait(60);break;
    case 226:
      use(22);assert.equal(impacts,1);walk(29);until(()=>p().y<23);climb(54.3,30);break;
    case 228:{
      climb(14.3,29);walk(32.3);
      const box=g.crates.target(g.player,right,'hands');
      assert.ok(box && g.crates.grab(box));
      if(alternate){
        walk(42.4);wait(18);assert.ok(g.cratePlatePressed && !g.crateOnPlate);
        walk(46);wait(20);assert.ok(!g.crateGateOpen && !g.crateOnPlate);
        walk(40);
      }
      walk(41.3);wait(18);assert.ok(g.crates.drop(g.player,1));
      until(()=>g.crateOnPlate);break;
    }
    case 229:
      walk(25,-1);leap(31.3,38);walk(56,-1);leap(59.3,66);break;
    case 230:
      hookUp(27.5,34);hookUp(49.5,41);break;
    case 231:
      walk(17);walk(27,-1);walk(41);walk(55,-1);break;
    case 232:
      if(alternate){
        walk(15.6);until(()=>p().y<24,0,-1,{x:0,y:-1,tool:'shovel'});
        walk(54,0,right);climb(55.3,27);
      }else{
        climb(21.3,33);walk(52.6);until(()=>p().y<24,0,-1);climb(55.3,27);
      }
      break;
    case 233:
      climb(15.3,32);walk(23);wait(10);g.useGrapple(right);
      until(()=>g.machinery.busy);until(()=>!g.machinery.busy);break;
    case 234:
      if(alternate){
        walk(19.2);until(()=>p().y<25);climb(18.6,27);
      }else leap(16,25);
      walk(27);walk(37,-1);
      if(alternate){
        walk(43);until(()=>p().y<23);leap(46,53.3);climb(53.3,27);
        assert.notEqual(g.lastDamage,'spikes');
        assert.deepEqual(releases,[19.5,43.5]);
      }else{leap(40,47);leap(49,56);}
      break;
    case 235:
      climb(38.7,44);walk(10);
      assert.equal(glimpses,1);
      assert.equal(g.castle.apparition,1.05);break;
    default:assert.fail('Unscripted castle route');
  }
  until(()=>atStoryPortal(c,p()),map.id===235?-1:1);
  assert.ok(!g.trailLocked && g.castle.doors.every(d=>d.taken && d.lift===1));
}
for(const map of maps){
  if([223,227].includes(map.id))continue;
  test(map.name+' · full route',t=>cross(t,map));
  const variant={
    221:'recover after missing the winch',
    224:'statue breaks the wall',
    228:'walking off the plate shuts the grille',
    232:'lower drain',
    234:'fall through the traps'
  }[map.id];
  if(variant)test(map.name+' · '+variant,t=>cross(t,map,true));
}
