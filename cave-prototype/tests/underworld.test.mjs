import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {Material as M} from '../src/cave.ts';
import {openWorld,worldVersion} from '../src/open-world.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';
import {lavaDepthAt} from '../src/fluid-surface.ts';
import {finds} from '../src/underworld.ts';

await RAPIER.init();

test('Haul Road and Silk Hollow fill to the lower bevel, including on an existing save',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,18).level);
  let save;
  try{
    const c=old.cave;
    assert.equal(c.waterSurfaceAt(218.5,176),177);
    c.water[218+176*c.width]=.25;
    save=structuredClone({...snapshot(old,seed,10,'hands'),version:18});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const c=game.cave;
    assert.equal(c.waterSurfaceAt(218.5,176),176.25,'keep prior changes to the water');
    c.focus({x:221,y:177});
    for(let i=0;i<30;i++)c.flow();
    for(const x of [222.5,224.5,227.5,229.5]){
      assert.equal(c.waterSurfaceAt(x,175),176.5);
      assert.ok(c.isWaterAt(x,176.49) && !c.isWaterAt(x,176.51));
    }
    const heat=y=>lavaDepthAt(c.lava,c.solid,c.width,c.height,0,{x:150.5,y});
    assert.equal(heat(129.6),null);
    assert.ok(heat(129.4)>0);
  }finally{game.dispose();}
});

// Isolate a return visit with the gear a player brings to each route.
// After entering the room, use normal movement and collision throughout.
function visit(x,y,gear,run,seed=1479){
  const {level}=openWorld(seed);
  level.spawn={x,y:y+96.8};
  level.startingGear=gear;
  const g=new Game(seed,level);
  const pos=()=>g.player.translation();
  function step(axis=0,input={},ticks=1){
    for(let i=0;i<ticks;i++){
      g.step(axis,input);
      assert.ok(!g.dead && !g.respawns,'unexpected death at '+JSON.stringify(pos()));
    }
  }
  try{step(0,{},6);run(g,step,pos);}finally{g.dispose();}
}

test('Amber Roots has the same one-tile clearance under dug clay and natural bedrock',()=>{
  visit(166.2,56,['shovel','roll'],(g,step,pos)=>{
    const {solid,width}=g.cave;
    const floor=Math.floor(pos().y);
    const target=g.digTarget(1,0,'shovel',true);
    assert.deepEqual(target,{x:167,y:floor});
    assert.ok(g.dig(target.x,target.y,'shovel',{x:1,y:0},true));
    assert.equal(solid[167+(floor+1)*width],M.Clay);
    assert.equal(solid[169+(floor+1)*width],M.Bedrock);
    step(1,{vertical:-1},60);
    assert.ok(g.crouching && pos().x<167.5);
    g.requestStance('roll');
    for(let i=0;i<60 && pos().x<168.35;i++)step(1);
    assert.ok(g.rolling && pos().x>=168.35);
    g.requestStance('stand');
    step(1,{vertical:-1},60);
    assert.ok(g.crouching && pos().x>168 && pos().x<169.5);
    g.requestStance('roll');
    step(1,{},24);
    assert.ok(g.rolling && pos().x>170);
  });
});

test('roll out of the nest, uncover the spool, install it and return through the forest arch',()=>{
  visit(183,56,['roll','pickaxe'],(g,step,pos)=>{
    const e=g.expedition;
    g.requestStance('roll');
    for(let i=0;i<180 && pos().x>168.4;i++)step(-1);
    step(0,{},22);
    assert.ok(e.relics.has('amber') && !e.relics.has('spool'));
    g.requestStance('stand');step(0,{},12);
    for(let f=0;f<210 && pos().x>162.1;f++){
      if(f%18===7){
        const t=g.digTarget(-1,0,'pickaxe',true);
        if(t)g.dig(t.x,t.y,'pickaxe',{x:-1,y:0},true);
      }
      step(-1);
    }
    step(0,{},18);
    assert.equal(e.newReward?.id,'spool');
    assert.match(e.hint(g,pos()),/install Silk spool/);
    assert.equal(e.usePortal(g),undefined);
    assert.deepEqual([...e.installed],['spool']);
    assert.ok(!e.discovered.has('grove'));
    const out=e.usePortal(g);
    assert.equal(out.to.id,'grove');
    assert.ok(g.crossPortal(out));
    step(0,{vertical:1},45);
    assert.ok(Math.abs(pos().x-138)<.1 && pos().y>194);
    assert.match(e.hint(g,pos()),/travel to Amber Roots/);
    assert.ok(g.crossPortal(e.usePortal(g)));
    step(0,{},15);
    assert.ok(Math.abs(pos().x-162)<.1 && pos().y>152);
    assert.ok(!e.discovered.has('keep') && !e.installed.has('amber'));
  });
});

for(const [x,y,dir,prize,frames] of [[189,15,1,'whistle',203],[485,19,-1,'mill',167],[555,95,1,'runner',242]]){
  test(prize+' needs the powered jump to cross the gap from the runway',()=>{
    for(const boosted of [false,true]){
      visit(x,y,boosted?['roll','ballBoost']:['roll'],(g,step,pos)=>{
        g.requestStance('roll');
        let jump=dir<0;
        for(let i=0;i<frames && !g.expedition.relics.has(prize);i++){
          if(jump && pos().x<468.7){g.jump();jump=false;}
          step(dir);
        }
        assert.equal(g.expedition.relics.has(prize),boosted);
        const chest={whistle:'ore-cart',mill:'mill-loft',runner:'ice-flume'}[prize];
        if(boosted)step(dir,{},24);
        assert.equal(g.expedition.purse.taken.has(chest),boosted);
        if(!boosted)assert.ok(pos().y<96+y,'miss lands on a lower route');
      });
    }
  });
}

for(const [x,y,dir,id] of [[51,30,1,'bell'],[446,29,-1,'pearl'],[511,31,1,'conch']]){
  test('descend and cross the flooded passage for '+id,()=>{
    visit(x,y+10,['gravityBoots'],(g,step,pos)=>{
      g.expedition.relics.add('tank');g.oxygen=g.maxOxygen;
      step(0,{vertical:-1},165);
      assert.ok(g.inWater);
      for(let i=0;i<550 && !g.expedition.relics.has(id);i++){
        if(g.grounded && [63,438.2,526,427.7].some(n=>Math.abs(pos().x-n)<.1))g.jump();
        step(dir);
      }
      assert.ok(g.expedition.relics.has(id));
      assert.ok(g.oxygen>0 && g.oxygen<g.maxOxygen);
      assert.equal(g.castle,undefined,'story traps stay out of the ruins');
    });
  });
}

for(const [x,y,dir,id] of [[134,39,1,'feather'],[220,39,1,'kite'],[596,40,-1,'plume']]){
  test('reel up the beam and glide to '+id,()=>{
    const target=finds.find(f=>f.id===id);
    visit(x,y,['spin','grapple'],(g,step,pos)=>{
      g.expedition.relics.add('glider');
      g.useGrapple({x:0,y:1});step(0,{grappleReel:1},165);
      assert.ok(g.grapple.attached && pos().y>96+y+9);
      g.jump();
      let glided=false;
      for(let i=0;i<310 && !g.expedition.relics.has(id);i++){
        if(i===44 && g.grounded)g.jump();
        step(Math.abs(pos().x-target.x)>.45 ? dir : 0,{stroke:true});
        glided ||= g.expedition.gliding;
      }
      assert.ok(glided && g.expedition.relics.has(id));
    });
  });
}

test('shovel through the three soft seams and collect their buried finds',()=>{
  const {solid,width:w}=openWorld(1479).level.layout;
  for(const t of finds.filter(t=>t.icon==='gem')){
    let floor=Math.floor(t.y)+3;
    while(solid[t.x+(96+floor)*w])floor++;
    visit(t.x,floor,['shovel'],(g,step)=>{
      g.expedition.relics.add('echo');
      step();
      assert.ok(g.expedition.chart[t.x+(96+Math.floor(t.y))*w]);
      for(let i=0;i<420 && !g.expedition.relics.has(t.id);i++){
        const cell=g.digTarget(0,-1,'shovel');
        if(cell)g.dig(cell.x,cell.y,'shovel');
        step();
      }
      assert.ok(g.expedition.relics.has(t.id));
    });
  }
});

test('the three elevated exits reward a spin jump and a controlled landing',()=>{
  for(const [x,y,dir,ladderX] of [[65,39,-1,54],[433,40,1,443],[520,40,-1,514]]){
    visit(x,y,['spin'],(g,step,pos)=>{
      g.jump();step(dir,{},52);step(x===520 ? -dir : 0,{},38);
      assert.ok(g.grounded && pos().y>96+y+3);
      if(x===65){g.jump();step(dir,{},52);step(0,{},38);}
      const rung=g.ladders.find(l=>l.x===ladderX);
      for(let i=0;i<60 && Math.abs(pos().x-ladderX)>.45;i++)step(dir);
      step(0,{vertical:1},420);
      assert.ok(pos().y>rung.top,'missed the upper exit at '+x);
    });
  }
});

test('returning with the jet pack gives a direct flight to each high find',()=>{
  for(const [x,y,goal] of [[139,41,'feather'],[232,39,'kite'],[581,40,'plume']]){
    visit(x,y,['jet'],(g,step,pos)=>{
      const target=finds.find(t=>t.id===goal);
      for(let i=0;i<200 && !g.expedition.relics.has(goal);i++){
        const dx=target.x-pos().x;
        step(i<50 || Math.abs(dx)<.5 ? 0 : Math.sign(dx),{jet:pos().y<144 && i<119});
      }
      assert.ok(g.expedition.relics.has(goal));
    });
  }
});

test('the entire Echo pocket stays sealed even after mining every pickaxe tile, including diagonals',()=>{
  for(const seed of [0,1479,27456,0xffffffff]){
    const {solid,width:w}=openWorld(seed).level.layout;
    // Flood outward from the crystal. Treat every tile except bedrock and
    // tungsten as empty, and allow even a one-cell diagonal to escape.
    const inside=new Set([112+135*w]);
    for(const i of inside){
      const x=i%w,y=Math.floor(i/w);
      assert.ok(x>=110 && x<=114 && y>=135 && y<149,`leak at ${x},${y} in seed ${seed}`);
      for(const d of [1,-1,w,-w,w+1,w-1,-w+1,-w-1]){
        if(solid[i+d]!==M.Bedrock && solid[i+d]!==M.Tungsten)inside.add(i+d);
      }
    }
    assert.ok(inside.has(113+148*w));
    for(let x=108;x<=117;x++)for(let y=131;y<=133;y++)assert.equal(solid[x+y*w],M.Air);
  }
});

test('drill into Root Loft from either approach, pick up Echo and leave through the other seam',()=>{
  for(const above of [true,false]){
    visit(above?113:118,above?55:39,['pickaxe','drill'],(g,step,pos)=>{
      const climb={vertical:1},down={vertical:-1};
      const bore=(x,y)=>({drill:true,drillAim:{x,y}});
      step(above?0:-1,above?down:{},30);
      assert.ok(above ? pos().y>151 : pos().x>116);
      assert.ok(!g.expedition.relics.has('echo'));
      if(above){
        step(0,bore(0,-1),35);
        step(0,down,220);
      }else step(-1,bore(-1,0),28);
      step(-1,{},40);
      assert.ok(g.expedition.relics.has('echo'));
      for(let f=0;f<50 && pos().x<112.9;f++)step(1);
      if(above){
        step(1,bore(1,0),55);
        assert.ok(pos().x>117);
      }else{
        step(0,climb,220);
        step(0,bore(0,1),32);
        step(0,climb,140);
        assert.ok(pos().y>151);
      }
    });
  }
});

test('old Root Loft bypasses close on upgrade without taking Echo or restoring drilled ore',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,28).level);
  let save;
  try{
    old.expedition.relics.add('echo');
    old.cave.change(111,149,M.Air);
    old.cave.change(112,149,M.Air);
    old.cave.change(110,149,M.Air);
    save=structuredClone({...snapshot(old,seed,10,'hands'),version:28});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const {solid,width}=game.cave;
    assert.equal(solid[111+149*width],M.Bedrock);
    assert.equal(solid[112+149*width],M.Air);
    assert.equal(solid[110+149*width],M.Air);
    assert.ok(game.expedition.relics.has('echo'));
  }finally{game.dispose();}
});

test('each ore lift stops at solid rock, then climbs both ways after boring through',()=>{
  for(const [x,y] of [[113,39],[463,39],[235,20],[449,21],[574,47]]){
    visit(x,y,['drill'],(g,step,pos)=>{
      const {top}=g.ladders.find(l=>l.x===x && l.bottom===96+y);
      step(0,{vertical:1},220);
      assert.ok(pos().y<top-2);
      step(0,{drill:true,drillAim:{x:0,y:1}},32);
      step(0,{vertical:1},300);
      assert.ok(pos().y>top,'stuck climbing at '+x);
      step(0,{vertical:-1},500);
      assert.ok(pos().y<96+y+1,'stuck descending at '+x);
    });
  }
});

test('upgrade an old world once, preserving excavations, pins and surveyed cells',()=>{
  const seed=1479,{level}=openWorld(seed,1);
  const old=new Game(seed,level);
  let data;
  try{
    old.cave.change(141,97,M.Air);
    old.expedition.chart[141+640*97]=242;
    old.expedition.pins.push({x:141,y:97});
    old.owned.add('roll');
    data=structuredClone({...snapshot(old,seed,130,'hands'),version:1});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.cave.solid[141+640*193],M.Air);
    assert.ok(game.owned.has('roll') && game.expedition.chart[141+640*193]);
    assert.deepEqual(game.expedition.pins,[{x:141,y:193}]);
    assert.equal(game.cave.water[61+640*128],1);
    game.expedition.relics.add('bell');
    game.cave.change(82,126,M.Air);
    const saved=structuredClone(snapshot(game,seed,131,'hands'));
    assert.equal(saved.version,worldVersion);
    const restored=resumeWorld(seed,saved).game;
    try{
      assert.equal(restored.cave.solid[82+640*126],M.Air);
      assert.equal(restored.expedition.findsCount,1);
      assert.ok(!restored.expedition.available('bell'));
    }finally{restored.dispose();}
  }finally{game.dispose();}
});
