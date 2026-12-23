import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {Material} from '../src/generator.ts';
import {PatrolMonster} from '../src/patrol-monster.ts';
import {openWorld} from '../src/open-world.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';
import {wares} from '../src/mora.ts';
import {chambers} from '../src/forgotten-depths.ts';
await R.init();

function visit(x,y,gear,run){
  const {level}=openWorld(1479);
  level.spawn={x,y:y+.82};
  level.startingGear=gear;
  const g=new Game(1479,level),e=g.expedition,p=()=>g.player.translation();
  function step(n=1,axis=0,input={}){
    for(let i=0;i<n;i++)g.step(axis,input);
  }
  function walk(x,input={}){
    const d=Math.sign(x-p().x);
    for(let i=0;i<530 && (x-p().x)*d>.05;i++)step(1,d,input);
    assert.ok(Math.abs(p().x-x)<.25,'missed '+x+' from '+JSON.stringify(p()));
  }
  try{
    step(10);
    run({g,e,p,step,walk});
    assert.equal(g.respawns,0);
    assert.ok(!g.dead);
  }finally{g.dispose();}
}

for(const [x,y] of [[309,13],[194,48],[183,48],[489,66],[18,68],[167,48],[523,26],[447,54]]){
  test('ride from the bottom and return at '+x,()=>visit(x,y,[],({g,p,step})=>{
    const car=g.cars.find(c=>c.track.x===x);
    const top=car.track.stops.at(-1);
    let reached=false;
    for(let i=0;i<1800;i++){
      step(1,0,{vertical:reached?-1:1});
      if(!reached && p().y>=top+.72 && g.riding)reached=true;
      if(reached && p().y<=y+1)break;
    }
    assert.ok(reached && Math.abs(p().y-y-.8)<.25);
  }));
}

test('link both downhill cables from the timber shuttle',()=>visit(169.5,79,[],({p,g,step})=>{
  const lines=new Set();
  for(let i=0;i<270;i++){
    step(1,0,{vertical:1});
    if(g.zipline)lines.add(g.zipline.left);
  }
  assert.deepEqual([...lines],[169,175]);
  assert.ok(p().x>=180 && p().y<49);
}));

const up={vertical:1},down={vertical:-1},fly={jet:true};
function route(id,x,y,gear,run){
  const c=chambers.find(c=>c.id===id);
  test('reach '+c.name+' reward with '+gear.join(', '),()=>visit(x,y,gear,ctx=>{
    const {e,g}=ctx;
    // Test traversal independently of combat. Use the actual stealth effect.
    if(['hammer','heart6','cable','twin'].includes(id)){
      e.purse.active='ghost';
      e.purse.remaining=30;
    }
    run(ctx);
    assert.ok(e.relics.has(id),'missed '+id+' at '+JSON.stringify(ctx.p()));
    if(id.startsWith('heart'))assert.equal(g.maxHearts,4);
  }));
}

route('spade',196.5,69,['shovel'],({g,p,step,walk})=>{
  for(let i=0;i<500 && p().x<211.91;i++){
    if(!(i%12)){
      const t=g.digTarget(1,0,'shovel',true);
      if(t)g.dig(t.x,t.y,'shovel',{x:1,y:0},true);
    }
    step(1,1);
  }
  step(130,0,up);
  walk(215);
  assert.equal(g.swingRate('shovel'),1.3);
});
route('heart7',551,85,['roll','ballBoost'],({g,p,step})=>{
  step(290,0,up);
  step(16,-1);
  g.requestStance('roll');
  for(let i=0;i<240;i++){
    if(p().x>533.3 && p().x<533.7)g.jump();
    step(1,-1);
  }
});
route('mask',83,32,[],({g,e,step,walk})=>{
  e.relics.add('tank');
  const before=g.maxOxygen;
  walk(96);step(140,0,down);
  walk(104);step(60,0,up);
  walk(109);step(55,0,down);
  walk(116);
  assert.ok(e.relics.has('tideRune'));
  assert.equal(g.maxOxygen,before+6);
});
route('heart6',312,63,['pickaxe'],({g,p,step,walk})=>{
  for(const [x,d] of [[324,1],[313,-1]]){
    for(let i=0;i<350 && (x-p().x)*d>.05;i++){
      if(d===1 && g.machinery.nearby(g))g.machinery.use(g);
      if(!(i%12) && p().x>317 && p().x<323){
        const t=g.digTarget(d,0,'pickaxe',true);
        if(t)g.dig(t.x,t.y,'pickaxe',{x:d,y:0},true);
      }
      step(1,d);
    }
    step(120,0,up);
  }
  walk(324);
});
route('cooler',113,48,['drill','spin'],({g,step,walk})=>{
  step(329,0,down);step(12);
  for(const x of [122,137,149]){
    walk(x,{drill:true,drillAim:{x:1,y:0}});
    if(x<149){step(10);g.jump();walk(x+6);step(40);}
  }
});
route('hammer',264,48,['spin'],({g,step,walk})=>{
  walk(251);g.jump();step(73,-1);g.jump();step(83,-1);walk(230);
});
route('twin',612,64,['jet'],({g,e,step,walk})=>{
  walk(620);step(65,1,fly);walk(628);step(85);
  walk(623,fly);step(22,0,fly);walk(620);step(19);step(11,1);
  walk(623,fly);step(30,0,fly);walk(626,fly);step(130);
  step(48,0,fly);walk(631,fly);step(80);
  assert.ok(e.relics.has('frostRune'));
  assert.equal(g.maxFuel,4.5);
});
route('cable',154,92,['spin','jet'],({g,step,walk})=>{
  walk(144.3);g.jump();
  for(let i=0;i<129;i++)step(1,-1,{jet:i>39 && i<109});
  walk(130);step(40);walk(126.3);g.jump();step(90,-1);walk(112);
  assert.equal(g.grapple.range,22);
});

test('fragile ice warns, drops onto the recovery shelf and resets when clear',()=>visit(521.5,100,[],({g,step,p,walk})=>{
  const slab=g.cars.find(c=>c.track.kind==='crumble');
  assert.ok(slab.shaking);
  step(120);
  assert.equal(slab.y,94);
  assert.ok(Math.abs(p().y-94.8)<.2);
  walk(526);step(110);
  assert.equal(slab.y,100);
}));

test('v14 excavations and gear survive the addition of the lifts and shop',()=>{
  const {level}=openWorld(1479,14);
  const old=new Game(1479,level);
  const cell=old.cave.solid.findIndex((v,i)=>i>100*old.cave.width && v===Material.Stone);
  assert.ok(cell>0);
  old.cave.solid[cell]=0;
  old.owned.add('shovel');
  old.expedition.relics.add('map');
  const save=structuredClone(snapshot(old,1479,50,'shovel'));
  old.dispose();
  save.version=14;
  delete save.purse;
  const {game}=resumeWorld(1479,save);
  try{
    assert.ok(game.cars.some(c=>c.track.x===194));
    assert.ok(game.expedition.relics.has('map') && game.owned.has('shovel'));
    assert.equal(game.cave.solid[cell],0);
    assert.equal(game.expedition.purse.coins,0);
  }finally{game.dispose();}
});

test('enhanced tools change mining, combat and heat',()=>visit(319,63,['pickaxe'],({e,g})=>{
  const tile=320+63*g.cave.width;
  assert.equal(g.cave.solid[tile],Material.Stone);
  e.relics.add('hammer');
  assert.ok(g.dig(320,63,'pickaxe',{x:1,y:0},true));
  assert.equal(g.cave.solid[tile],Material.Air);
  const target=new PatrolMonster('swordsman',{x:319,y:63,left:318,right:320});
  assert.ok(target.hit(1,'shovel',true));
  assert.equal(target.stagger,.6);
  assert.equal(target.hitFlash,1);
  for(let i=0;i<18;i++)target.step(g.physics,1/60,g.cave);
  assert.ok(!target.ready && target.hitFlash===0);
  g.heatDrill(Material.Stone);
  const heat=g.drillHeat;
  e.relics.add('cooler');
  g.drillHeat=0;
  g.heatDrill(Material.Stone);
  assert.ok(heat>0 && Math.abs(g.drillHeat-.65*heat)<.00001);
}));

test('Mora trades once, charges gold and persists the purse and upgrades',()=>visit(171.5,65,['jet'],({e,g,step})=>{
  const p=e.purse;
  assert.equal(p.coins,4);
  assert.ok(!p.buy(g,0));
  g.hearts=1;
  assert.ok(p.buy(g,4));
  assert.equal(g.hearts,3);
  assert.equal(p.coins,0);
  step(12);
  e.relics.add('cable');
  e.relics.add('heart6');
  const restored=resumeWorld(1479,structuredClone(snapshot(g,1479,3,'hands'))).game;
  try{
    assert.equal(restored.maxHearts,4);
    assert.equal(restored.grapple.range,22);
    assert.deepEqual(restored.expedition.purse.save(),p.save());
  }finally{restored.dispose();}
  for(const [i,w] of wares.entries()){
    p.reset();p.coins=40;g.hearts=1;
    assert.ok(p.buy(g,i));
    assert.equal(p.coins,40-w.cost);
    assert.ok(!p.buy(g,i));
    if(w.id==='gold'){
      g.takeDamage(1,'fall');
      assert.equal(p.bonus,1);
      assert.equal(g.hearts,1);
    }else{
      p.tick(g,w.seconds);
      assert.equal(p.active,undefined);
      if(w.id==='storm')assert.equal(p.lock,5);
    }
  }
}));
