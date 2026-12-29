import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {Material} from '../src/generator.ts';
import {PatrolMonster} from '../src/patrol-monster.ts';
import {openWorld} from '../src/open-world.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';
import {stock,wares,upgradesForSale,stallStanding} from '../src/mora.ts';
import {merchandise} from '../src/mora-art.ts';
import {palette} from '../src/pixel-palette.ts';
import {caches,chambers,stalls} from '../src/forgotten-depths.ts';
import {arenas} from '../src/exploration.ts';
import {portals} from '../src/relic-portals.ts';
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
  e.city.finish(g);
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

test('Mora leaves the action button free to release a hook or throw a snowball',()=>visit(144,147,['grapple'],({e,g,p})=>{
  const stall=e.purse.near(g);
  assert.ok(stall);
  g.grapple.toggle(p(),{x:1,y:0});
  assert.equal(e.purse.near(g),undefined);
  g.grapple.release();
  assert.equal(e.purse.near(g),stall);
  g.holdingSnowball=true;
  assert.equal(e.purse.near(g),undefined);
  g.holdingSnowball=false;
  assert.equal(e.purse.near(g),stall);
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
}));

test('each of Mora’s goods has a distinct, complete pixel icon',()=>{
  assert.equal(new Set(stock.map(item=>merchandise[item.id].join(''))).size,stock.length);
  for(const {id} of stock){
    const rows=merchandise[id];
    assert.ok(rows.every(row=>row.length===rows[0].length),id);
    for(const key of new Set(rows.join('')))assert.ok(key==='.' || palette[key],id+' '+key);
  }
});

test('Mora carries up to three distinct goods per location, with two sources for each upgrade',()=>{
  assert.equal(new Set(stalls.map(s=>[...s.items].sort().join(','))).size,stalls.length);
  for(const {id} of upgradesForSale)assert.equal(stalls.filter(s=>s.items.includes(id)).length,2,id);
  for(const s of stalls){
    assert.ok(s.items.length>0 && s.items.length<=3);
    assert.equal(new Set(s.items).size,s.items.length);
    visit(s.x,s.y,['jet','drill'],({g,e})=>{
      e.relics.add('map');
      const p=e.purse;
      for(const [i,item] of stock.entries()){
        p.reset();p.coins=40;g.hearts=1;
        const stocked=s.items.includes(item.id);
        assert.equal(p.buy(g,i),stocked,item.name+' at '+s.x);
        assert.equal(p.coins,stocked ? 40-item.cost : 40);
      }
    });
  }
});

for(const [i,w] of wares.entries()){
  const stall=stalls.find(s=>s.items.includes(w.id));
  test(w.name+' charges once and runs its course',()=>visit(stall.x,stall.y,['jet'],({e,g})=>{
    const p=e.purse;
    p.coins=40;g.hearts=1;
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
  }));
}

const offer=id=>stock.findIndex(item=>item.id===id);
test('Gold Lens finds the recovery deck and gives a lost backpack priority',()=>visit(144,147,[],({g,e})=>{
  const p=e.purse, stall=p.near(g);
  const perch={x:192.5,y:214.55};
  assert.equal(p.bearing(perch),'');
  assert.match(p.greeting(g,stall),/silk/);
  p.upgrades.add('lens');
  assert.equal(p.bearing(perch),'Gold ↓ 4 m');
  assert.equal(p.bearing({x:192.5,y:225}),'');
  p.lost={x:172.5,y:214,coins:3};
  assert.equal(p.bearing(perch),'Pack 3 G ← 20 m');
  assert.match(p.greeting(g,stall),/pack/);
  p.lost=undefined;
  p.taken.add('catch-net');
  assert.equal(p.bearing(perch),'');
  assert.ok(stalls.every(s=>s.items.length<=3 && s.items.length===new Set(s.items).size));
}));

test('Mora stays off ladders and portal sockets and her shelves have solid footing',()=>{
  assert.equal(new Set(caches.map(c=>c[0])).size,caches.length);
  for(const seed of [1,1479,88442]){
    const {level}=openWorld(seed);
    for(const s of stalls){
      assert.ok(stallStanding({cave:level.layout},s),'bad stall at '+s.x);
      assert.ok(!level.ladders.some(l=>Math.abs(s.x-l.x)<2 && s.y>=l.bottom && s.y<=l.top));
      assert.ok(!portals.some(({from})=>Math.hypot(s.x-from.x,s.y-from.y)<4));
    }
  }
});

test('Silk Hollow offers a permanent purchase for the two mine caches',()=>visit(144,147,[],({g,e,step})=>{
  const p=e.purse;
  p.coins=6;
  assert.ok(!p.buy(g,offer('lens')));
  e.relics.add('map');
  assert.ok(p.buy(g,offer('lens')));
  assert.equal(p.coins,0);
  assert.ok(!p.buy(g,offer('pocket')));
  const guardian=arenas.find(a=>a.id==='webSpider');
  e.victory(g,guardian);
  e.victory(g,guardian);
  assert.equal(p.coins,3);
  const save=structuredClone(snapshot(g,1479,3,'hands'));
  const restored=resumeWorld(1479,save).game;
  try{
    assert.equal(restored.expedition.purse.coins,3);
    assert.ok(restored.expedition.purse.upgrades.has('lens'));
    delete save.purse.upgrades;
    p.restore(save.purse);
    assert.equal(p.upgrades.size,0);
    assert.equal(p.coins,3);
  }finally{restored.dispose();}
  step(1);
}));

test('permanent equipment survives death, stacks with a brew and cannot be bought twice',()=>visit(325,173,[],({g,e})=>{
  const p=e.purse;
  p.coins=41;
  assert.ok(!p.buy(g,offer('quench')) && !p.buy(g,offer('bellows')));
  assert.ok(p.buy(g,offer('frog')));
  assert.ok(p.buy(g,offer('pocket')));
  assert.ok(!p.buy(g,offer('pocket')));
  assert.equal(p.active,'frog');
  assert.equal(p.coins,24);
  p.drop(g);
  assert.equal(p.coins,18);
  assert.equal(p.lost.coins,6);
  assert.ok(!p.active && p.upgrades.has('pocket'));
  assert.ok(!p.buy(g,offer('pocket')));
}));

test('Bellows stack with the coil and Quench Stone halves the drill lockout',()=>visit(307.5,109,['jet','drill'],({g,e,step})=>{
  const p=e.purse;
  p.coins=38;
  e.relics.add('coil');
  assert.ok(p.buy(g,offer('bellows')) && p.buy(g,offer('quench')));
  assert.equal(p.coins,0);
  g.fuel=0;
  step(10);
  assert.ok(Math.abs(g.fuel-.6)<.001);
  g.drillHeat=1;
  step(1,0,{drill:true});
  assert.ok(g.drillCoolingDown);
  step(74);assert.ok(g.drillCoolingDown);
  step(1);assert.ok(!g.drillCoolingDown);
}));
