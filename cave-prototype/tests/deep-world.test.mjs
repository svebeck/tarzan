import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {openWorld,worldWidth} from '../src/open-world.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {deepBolts,depth} from '../src/world-depth.ts';
import {passageBolts,passageCamps} from '../src/deep-passages.ts';
import {Material as M} from '../src/generator.ts';
import {glowcaps} from '../src/deep-materials.ts';
import {mapAir,mapMud} from '../src/exploration.ts';

await RAPIER.init();
const seed=1479;
// Start at the entrance to a branch with the gear earned upstairs. Use
// controller inputs for the entire traversal, including missed jumps.
function visit(x,y,gear,run){
  const {level}=openWorld(seed);
  level.spawn={x,y:y+.82};
  level.startingGear=gear;
  const g=new Game(seed,level);
  const pos=()=>g.player.translation();
  function step(n=1,axis=0,input={}){
    for(let i=0;i<n;i++)g.step(axis,input);
  }
  function walk(target,input={},fight=false){
    const dir=Math.sign(target-pos().x);
    const aim={x:dir,y:0};
    let nextSwing=6;
    for(let i=0;i<520 && (target-pos().x)*dir>.05;i++){
      // Let the veteran guards lower their blades between swings.
      if(fight && i>=nextSwing && !g.monsterTarget(aim,'pickaxe',true)?.monster.guarding){
        g.strikeMonster(aim,'pickaxe',true);
        nextSwing=i+21;
      }
      step(1,dir,input);
    }
    assert.ok(Math.abs(pos().x-target)<.2,'missed '+target+' at '+JSON.stringify(pos()));
  }
  try{
    step(10);
    run(g,g.expedition,pos,step,walk);
    assert.equal(g.respawns,0);
  }finally{g.dispose();}
}

test('the v13 material pass preserved passage clearance and structural materials',()=>{
  for(const s of [seed,1,98765]){
    const before=openWorld(s,12).level.layout.solid;
    const {solid}=openWorld(s,13).level.layout;
    const changes=new Set();
    for(let i=0;i<solid.length;i++)if(before[i]!==solid[i]){
      assert.ok([M.Stone,M.Clay,M.Gravel].includes(before[i]));
      assert.ok(solid[i]);
      if(solid[i]===M.Sand)assert.ok(solid[i-worldWidth]);
      changes.add(solid[i]);
    }
    assert.deepEqual(changes,new Set([M.Crystal,M.OilShale,M.Dirt,M.Sand,M.Obsidian]));
  }
});

test('natural banks vary in depth while keeping glowcaps rooted and fluids in open cells',()=>{
  for(const s of [seed,1,98765]){
    const {solid,water,lava,swamp}=openWorld(s).level.layout;
    for(const [x,y] of glowcaps){
      assert.equal(solid[x+y*worldWidth],M.Air);
      assert.ok(solid[x+(y-1)*worldWidth]);
    }
    for(let i=0;i<solid.length;i++){
      if(solid[i])assert.equal(water[i]+lava[i],0);
      if(swamp[i])assert.ok(swamp[i]<=water[i]);
    }
    for(const [left,right,surface] of [[115,161,46],[222,248,68],[363,382,17],[418,480,35]]){
      const heights=new Set();
      for(let x=left;x<right;x++){
        let y=surface;
        while(water[x+(y-1)*worldWidth])y--;
        heights.add(y);
      }
      assert.ok(heights.size>=4,'flat basin at '+left);
    }
  }
});

test('v13 tunnels survive reshaping and the chart forgets replaced banks',()=>{
  const old=new Game(seed,openWorld(seed,13).level);
  const i=122+41*worldWidth;
  let save;
  try{
    assert.ok(old.cave.solid[i]);
    old.cave.openGate(122,41,1);
    old.expedition.chart[i]=mapAir;
    old.expedition.chart[i+1]=old.cave.solid[i+1];
    save=structuredClone({...snapshot(old,seed,100,'hands'),version:13});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.equal(game.cave.solid[i],M.Air);
    assert.equal(game.expedition.chart[i],mapAir);
    assert.equal(game.cave.swamp[i+1],1);
    assert.equal(game.expedition.chart[i+1],0);
  }finally{game.dispose();}
});

test('oil carries momentum and the Hollow Roots mud stains the player and surveys as mud',()=>{
  for(const x of [180,186.5])visit(x,48,[],(g,e,pos,step)=>{
    step(26,1);step(12);
    if(x===180)assert.equal(g.player.linvel().x,0);
    else {
      assert.equal(g.groundMaterial,M.OilShale);
      assert.ok(g.player.linvel().x>4);
    }
  });
  visit(144,43,[],(g,e,pos,step)=>{
    step(110);
    assert.ok(g.inWater && g.mudStain>0);
    assert.equal(e.chart[144+44*worldWidth],mapMud);
  });
});

test('jet exhaust warns before the slick catches, spreads and burns down to ordinary stone',()=>{
  visit(188.5,48,['jet'],(g,e,pos,step)=>{
    const i=188+47*worldWidth;
    step(1,0,{jet:true});
    step(25);
    assert.ok(g.oil.tiles.get(i).age<0 && !g.onFire);
    step(15);
    assert.ok(g.onFire && g.oil.tiles.get(i).age>0);
    assert.ok(g.oil.tiles.get(i+1).age<0);
    assert.equal(g.oil.tiles.get(i-1).age,g.oil.tiles.get(i+1).age);
    step(60);
    assert.equal(g.hearts,2);
    const {game}=resumeWorld(seed,structuredClone(snapshot(g,seed,10,'hands')));
    try{
      assert.equal(game.oil.tiles.get(i).age,g.oil.tiles.get(i).age);
      for(let t=0;t<240;t++)game.step(0);
      for(let k=i-2;k<=i+2;k++)assert.equal(game.cave.solid[k],M.Stone);
      assert.equal(game.cave.solid[243+37*worldWidth],M.OilShale);
    }finally{game.dispose();}
  });
});

test('lava lights exposed shale, but fire cannot cross a cut and water douses it',()=>{
  visit(181,48,[],(g,e,pos,step)=>{
    const i=186+47*worldWidth;
    g.cave.openGate(188,47,1);
    // Brief contact only. A continuing lava flow can run through the
    // gap and ignite the far lip directly.
    g.cave.lava[i+worldWidth]=1;
    step(1);
    g.cave.lava[i+worldWidth]=0;
    assert.ok(g.oil.tiles.get(i).age<0);
    step(80);
    assert.ok(g.oil.tiles.get(i+1).age>0);
    assert.equal(g.oil.tiles.get(i+3).age,0);
    g.cave.water[i+1+worldWidth]=1;
    step(1);
    assert.equal(g.oil.tiles.get(i+1).age,0);
    assert.equal(g.cave.solid[i+1],M.OilShale);
  });
});

test('a burning miner can light a slick and a Thermo Suit absorbs its heat',()=>{
  visit(188.5,48,[],(g,e,pos,step)=>{
    g.onFire=true;
    step(1);
    g.onFire=false;
    e.relics.add('thermo');
    step(125);
    assert.ok(g.suitHeat>0 && !g.onFire && g.hearts===3);
  });
});

test('only a hot drill ignites the remaining oil on both edges of a cut',()=>{
  for(const hot of [false,true])visit(188.5,48,['drill'],(g,e,pos,step)=>{
    if(hot)g.drillHeat=.78;
    step(1,0,{drill:true,drillAim:{x:0,y:-1}});
    step(50);
    const i=188+47*worldWidth;
    assert.equal(g.oil.tiles.has(i),false);
    for(const k of [i-2,i+2])assert.equal(g.oil.tiles.get(k).age>0,hot);
  });
});

test('glass formed beside lava stays on the survey and in a resumed world',()=>{
  visit(186.5,48,['pickaxe'],(g,e,pos,step)=>{
    const i=187+48*worldWidth;
    g.cave.closeGate(187,48,1,M.Sand);
    g.cave.closeGate(189,48,1,M.Stone);
    g.cave.lava[i+1]=1;
    step(70);
    assert.equal(g.cave.solid[i],M.Glass);
    assert.equal(e.chart[i],M.Glass);
    const {game}=resumeWorld(seed,structuredClone(snapshot(g,seed,10,'pickaxe')));
    try{
      assert.equal(game.cave.solid[i],M.Glass);
      assert.equal(game.expedition.chart[i],M.Glass);
    }finally{game.dispose();}
    assert.ok(g.dig(187,48,'pickaxe',{x:1,y:0}));
    step(12);
    assert.equal(g.cave.solid[i],M.Air);
    assert.notEqual(e.chart[i],M.Glass);
  });
});

test('pickaxe cuts through shale and harder crystal, updating the survey',()=>{
  for(const [x,y,tile,hits] of [[188,48,M.OilShale,2],[537,26,M.Crystal,3]]){
    visit(x+.5,y,['pickaxe','shovel'],(g,e,pos,step)=>{
      const i=x+(y-1)*worldWidth;
      assert.equal(e.chart[i],tile);
      assert.equal(g.dig(x,y-1,'shovel'),false);
      for(let hit=0;hit<hits;hit++){
        assert.equal(g.cave.solid[i],tile);
        assert.ok(g.dig(x,y-1,'pickaxe',{x:0,y:-1}));
        step(24);
      }
      assert.equal(g.cave.solid[i],M.Air);
      assert.equal(e.chart[i],mapAir);
    });
  }
});

test('v12 adds deposits around existing excavations without shifting pins',()=>{
  const old=new Game(seed,openWorld(seed,12).level);
  const i=188+47*worldWidth;
  let save;
  try{
    old.cave.openGate(188,47,1);
    old.expedition.pins.push({x:188,y:48});
    old.expedition.chart[i]=mapAir;
    old.expedition.chart[i+1]=old.cave.solid[i+1];
    save=structuredClone({...snapshot(old,seed,100,'hands'),version:12});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.equal(game.cave.solid[i],M.Air);
    assert.equal(game.cave.solid[i+1],M.OilShale);
    assert.equal(game.cave.swampAt(144,44),1);
    assert.equal(game.expedition.chart[i],mapAir);
    assert.equal(game.expedition.chart[i+1],0);
    assert.deepEqual(game.expedition.pins,[{x:188,y:48}]);
  }finally{game.dispose();}
});

test('Copper Run catches an ordinary roll in water and rewards a timed boost',()=>{
  for(const boost of [false,true])visit(185,88,boost?['roll','ballBoost']:['roll'],(g,e,pos,step)=>{
    g.requestStance('roll');
    let jumped=false;
    for(let i=0;i<255;i++){
      if(!jumped && pos().x>218.2){g.jump();jumped=true;}
      step(1,1);
    }
    assert.equal(e.relics.has('coil'),boost);
    assert.ok(boost ? pos().y>=85 : g.inWater);
    assert.equal(g.hearts,3);
  });
});

test('Hollow Roots crosses two gaps with consecutive grapples, without a jet pack',()=>{
  visit(110,69,['grapple'],(g,e,pos,step)=>{
    for(const [x,y,t,push,run,floor] of [[7,11,94,12,86,73],[1,.81,90,0,102,75]]){
      g.useGrapple({x,y});
      step(t,0,{grappleReel:1});step(push,1);
      assert.ok(g.grapple.attached);
      g.jump();step(run,1);step(12);
      assert.ok(g.grounded && Math.abs(pos().y-floor-.8)<.2);
    }
    assert.ok(pos().x>155 && !g.dead);
  });
});

test('the belfry high hoist takes a jump cast or a standing Longshot',()=>{
  for(const longshot of [false,true])visit(22,68,['grapple'],(g,e,pos,step)=>{
    if(longshot)g.grapple.range=22;
    function swing(x,y,reel,run,settle=15){
      g.useGrapple({x,y});
      step(reel,0,{grappleReel:1});
      assert.ok(g.grapple.attached);
      g.jump();step(run,1);step(settle);
      assert.ok(g.grounded);
    }
    swing(7,10,89,85);
    if(longshot)swing(5,15,115,75);
    else{
      g.useGrapple({x:5,y:15});
      assert.ok(!g.grapple.attached);
      g.jump();step(31);
      swing(5,13,89,75,25);
    }
    assert.ok(e.purse.taken.has('rafters'));
    if(longshot){
      swing(8,8,75,49);
      assert.ok(pos().x>72 && pos().y>78);
    }
  });
});

test('sink through the west siphon, breathe in the bell and surface in the east current',()=>{
  visit(431,34,[],(g,e,pos,step)=>{
    step(180,0,{vertical:-1});
    assert.ok(pos().y>45);
  });
  visit(431,34,['gravityBoots'],(g,e,pos,step,walk)=>{
    e.relics.add('tank');
    step(200);walk(447);
    assert.ok(e.purse.taken.has('siphon'));
    const remaining=g.oxygen;
    g.toggleBoots();step(140,0,{vertical:1});
    assert.ok(g.oxygen>remaining && pos().y>16);
    g.toggleBoots();step(110);walk(465);
    g.toggleBoots();step(530,0,{vertical:1});
    assert.ok(pos().y>55 && g.oxygen>0 && !g.dead);
  });
});

test('the Lower Kiln can be crossed under both ribs without overheating',()=>{
  visit(151,26,['drill'],(g,e,pos,step,walk)=>{
    e.relics.add('thermo');
    const down={vertical:-1},up={vertical:1};
    step(190,0,down);walk(147);step(105,0,down);walk(141);
    assert.ok(pos().y<9 && g.suitHeat>0);
    step(96,0,up);walk(139.6,up);step(130);
    assert.equal(g.suitHeat,0);
    walk(134,{drill:true,drillAim:{x:-1,y:0}});
    assert.ok(e.purse.taken.has('kiln'));
    walk(131);step(116,0,down);walk(126);
    assert.ok(pos().y<9);
    step(105,0,up);walk(122,up);step(195,0,up);
    assert.ok(pos().y>26 && !g.onFire && g.hearts===3);
  });
});

test('boost twice from the Spires camp to reach the snowbank and its cache',()=>{
  visit(531,26,['roll','ballBoost'],(g,e,pos,step,walk)=>{
    walk(536);step(60);g.requestStance('roll');
    walk(552);g.jump();walk(579);
    assert.ok(pos().y>22);
    g.jump();step(135,1);step(40);
    assert.ok(pos().x>610 && pos().y>21);
    g.requestStance('stand');walk(607);
    assert.ok(e.purse.taken.has('skate'));
  });
});

test('missed ice jumps have return ladders and the start has steps back to camp',()=>{
  visit(535.5,22,['roll'],(g,e,pos,step,walk)=>{
    g.requestStance('roll');walk(552);g.jump();step(130,1);
    assert.ok(pos().y<16);
    g.requestStance('stand');walk(552);step(130,0,{vertical:1});
    assert.ok(pos().y>21 && !g.dead);
  });
  visit(575,22,[],(g,e,pos,step,walk)=>{
    step(140,1);
    assert.ok(pos().y<16);
    walk(578);step(130,0,{vertical:1});
    assert.ok(pos().y>22 && !g.dead);
  });
  visit(535.5,22,[],(g,e,pos,step)=>{
    g.jump();step(62,-1);
    assert.ok(pos().x<532 && pos().y>26);
  });
});

test('the Drowned City upwelling holds a swimmer up, boots sink, and switching off lets the swimmer return',()=>{
  for(const boots of [false,true])visit(41,65,boots?['gravityBoots']:[],(g,e,pos,step,walk)=>{
    e.relics.add('tank');
    step(95);
    if(!boots){assert.ok(pos().y>60);return;}
    assert.ok(pos().y<36);
    walk(31.5);
    assert.ok(e.relics.has('heart4'));
    g.toggleBoots();walk(41);
    step(390,0,{vertical:1});
    assert.ok(pos().y>=65 && !g.dead && g.oxygen>0);
  });
});

test('only the Thermo Suit snuffs residual fire on the dry Ember island',()=>{
  for(const suited of [true,false])visit(211,14,[],(g,e,pos,step)=>{
    if(suited)e.relics.add('thermo');
    g.suitHeat=1;
    g.onFire=true;
    step(40);
    assert.ok(g.grounded && !g.inLava,JSON.stringify(pos()));
    assert.equal(g.onFire,!suited);
    if(suited)assert.ok(g.suitHeat<1 && !g.fireTicks);
  });
});

test('Thermo Suit overheats in nine seconds, the lining buys five more',()=>{
  for(const protection of [0,1,2])visit(279,14,[],(g,e,pos,step)=>{
    if(protection)e.relics.add('thermo');
    if(protection===2)e.relics.add('lining');
    step(50,0,{vertical:-1});
    assert.equal(g.onFire,!protection);
    if(!protection)return;
    step(495,0,{vertical:-1});
    assert.equal(g.onFire,protection===1);
    if(protection===2){
      assert.ok(g.suitHeat>.63 && g.suitHeat<.67);
      step(300,0,{vertical:-1});
      assert.ok(g.onFire);
    }
  });
});

test('descend the caldera ladder for the suit, Ember rune and lining',()=>{
  visit(240,38,['gravityBoots'],(g,e,pos,step,walk)=>{
    step(285,0,{vertical:-1});
    walk(241.5);
    assert.ok(e.relics.has('thermo'));
    step(65); // Let the first patrol pass before committing to the dives.
    for(const [entry,exit,island] of [[230,217,211],[205,196,186],[180,168,163]]){
      // The foundry bridge now spans the old drop. Jump from the
      // suit landing over the first ridge instead of climbing back up.
      if(entry===230){walk(238.5);g.jump();}
      walk(entry,{vertical:1});step(104,0,{vertical:-1});
      walk(exit);
      assert.ok(g.inLava && g.suitHeat>0);
      step(106,0,{vertical:1});walk(island,{vertical:1});step(200);
      assert.ok(g.grounded && !g.inLava && g.suitHeat===0);
    }
    assert.ok(e.relics.has('emberRune'));
    assert.ok(e.relics.has('lining') && g.hearts===3);
  });
});

test('a fall below the race reveals the glowcap cache on the return to the ladder',()=>{
  visit(577,13,[],(g,e,pos,step,walk)=>{
    const before=e.purse.coins;
    walk(572);
    assert.ok(e.purse.taken.has('geode'));
    walk(578);
    step(140,0,{vertical:1});
    assert.ok(pos().y>22.6);
    assert.equal(e.purse.coins,before+4);
  });
});

test('the westbound glider can follow the crystal steps to the lower fire without damage',()=>{
  visit(556,59,['jet','spin'],(g,e,pos,step)=>{
    e.relics.add('glider');
    let hit=false;
    for(const [x,y] of [[548,47],[540,37],[535,31],[530,26]]){
      for(let i=0;i<420;i++){
        step(1,Math.max(-1,Math.min(1,(x-pos().x)*1.5)),{stroke:true});
        if(g.hearts<3)hit=true;
        if(g.grounded && Math.abs(pos().x-x)<.25)break;
      }
      assert.ok(g.grounded && Math.abs(pos().y-y-.8)<.4,JSON.stringify(pos()));
    }
    assert.ok(!hit && e.checkpoint.x===530);
  });
});

test('Crystal Spires can be flown in seven stages on standard fuel',()=>{
  visit(539,26,['jet'],(g,e,pos,step,walk)=>{
    for(const [x,y] of [[557,34],[576,47],[559,59],[539,71],[555,85],[579,78],[594,94]]){
      if(y===78){walk(557.45);step(2);}
      const dir=Math.sign(x-pos().x);
      for(let i=0;i<275;i++){
        const dx=(x-pos().x)*dir;
        step(1,dx>.65?dir:0,{jet:pos().y<y+1.6 || (dx>4 && pos().y<y+3)});
        if(i>10 && g.grounded && dx<2)break;
      }
      // Counter-steer on the ice while refilling.
      for(let i=0;i<125;i++)step(1,Math.max(-1,Math.min(1,(x-pos().x)*.7)));
      assert.ok(g.grounded && Math.abs(pos().y-y-.8)<.4,'missed shelf at '+x);
    }
    walk(597);
    assert.ok(e.relics.has('heart5') && !g.dead);
  });
});

test('deep shortcuts resist the outside approach and stay open after an inside approach and reload',()=>{
  for(const {id,x,y,inside} of [...deepBolts,...passageBolts])for(const dir of [-1,1]){
    visit(x+dir*1.25,y,[],(g,e,pos,step)=>{
      step(40,-dir);
      const door=e.shortcuts.find(s=>s.id===id).door;
      assert.equal(door.needsKey,dir!==inside,id);
      assert.equal(door.unlocked,dir===inside,id);
      if(dir!==inside)return;
      assert.equal(door.lift,1);
      const {game}=resumeWorld(seed,structuredClone(snapshot(g,seed,10,'hands')));
      try{
        assert.equal(game.expedition.shortcuts.find(s=>s.id===id).door.lift,1);
      }finally{game.dispose();}
    });
  }
});

test('the crypt cage, bell crossing and west cut lead to the suit without drilling into lava',()=>{
  visit(260,109,['pickaxe','jet'],(g,e,p,step,walk)=>{
    walk(252);
    step(350,0,{vertical:-1});
    assert.ok(Math.abs(p().y-48.5)<.5);
    walk(251);
    walk(230,{jet:true},true);
    step(80);
    assert.ok(e.relics.has('hammer'));
    walk(216.5);
    assert.ok(e.shortcuts.find(s=>s.id==='bellExit').door.unlocked);
    step(20);
    walk(240,{},true);
    assert.equal(e.checkpoint.x,237);
    step(210,0,{vertical:-1});
    walk(241.5);
    assert.ok(e.relics.has('thermo') && !g.dead);
  });
});

test('the lower cable, freight stop and boosted jump return to the crypt with the tomb sealed',()=>{
  visit(110,69,['roll','ballBoost'],(g,e,p,step,walk)=>{
    const up={vertical:1};
    g.jump();
    step(140,0,up);
    assert.equal(g.zipline?.left,110);
    step(205,0,up);
    assert.ok(g.grounded && p().x>161);
    walk(183);
    assert.equal(e.checkpoint.x,174);
    for(let i=0;i<420 && p().y<88.7;i++)step(1,0,up);
    walk(186);
    step(30);
    g.requestStance('roll');
    let jumped=false;
    for(let i=0;i<380 && p().x<246;i++){
      if(!jumped && p().x>218.2){g.jump();jumped=true;}
      step(1,1);
    }
    g.requestStance('stand');
    step(25);
    assert.ok(e.shortcuts.find(s=>s.id==='copperLanding').door.unlocked);
    walk(251.7);
    step(160,0,up);
    walk(270);
    assert.ok(p().y>109 && !e.tomb.opened && !g.dead);
  });
});

test('the west cooling island leads through the Furnace to the dry cathedral approach',()=>{
  visit(161,20,['jet','drill','pickaxe'],(g,e,p,step,walk)=>{
    e.relics.add('thermo');
    walk(149,{jet:true},true);
    step(95);
    assert.ok(e.relics.has('cooler'));
    walk(115.7,{drill:true,drillAim:{x:-1,y:0}});
    walk(113);
    step(360,0,{vertical:1});
    walk(110);
    step(60);
    assert.equal(e.checkpoint.x,110);
    assert.ok(g.grounded && !g.dead);
  });
});

test('a v23 camp and old excavations survive opening the new routes',()=>{
  const old=new Game(seed,openWorld(seed,23).level);
  let save;
  const dig=187+47*worldWidth;
  try{
    old.expedition.resumeCamp(5);
    old.expedition.visited.add(5);
    assert.equal(old.cave.solid[dig],M.OilShale);
    old.cave.solid[dig]=M.Air;
    assert.ok(old.cave.solid[252+70*worldWidth]);
    save=structuredClone({...snapshot(old,seed,10,'hands'),version:23});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.deepEqual(game.expedition.checkpoint,{x:304,y:109.9});
    assert.ok(game.expedition.visited.has(5));
    assert.equal(game.cave.solid[dig],M.Air);
    assert.equal(game.cave.solid[252+70*worldWidth],M.Air);
    assert.ok(game.cars.some(c=>c.x===252));
    assert.ok(!game.expedition.tomb.opened);
  }finally{game.dispose();}
});

test('the Observatory bolt opens onto two refuelling perches and the exit ladder',()=>{
  visit(617,75,['jet'],(g,e,p,step,walk)=>{
    const fly={jet:true};
    function hold(x,n,input={}){
      for(let i=0;i<n;i++)step(1,Math.max(-1,Math.min(1,(x-p().x)*1.5)),input);
    }
    walk(609);
    assert.ok(e.shortcuts.find(s=>s.id==='iceFlue').door.unlocked);
    hold(607.1,70);
    hold(607.1,58,fly);hold(604,33,fly);hold(604,100);
    assert.ok(g.grounded && p().y>83);
    hold(605,59,fly);hold(608,37,fly);hold(608,100);
    assert.ok(g.grounded && p().y>89);
    hold(605,50,fly);walk(600,fly);step(80);
    assert.ok(g.grounded && p().y>94 && !g.dead);
  });
});

test('the new fires are dry, stable respawns and keep their identities on reload',()=>{
  for(const {x,y} of passageCamps){
    const {level}=openWorld(seed);
    level.spawn={x,y:y+.82};
    const g=new Game(seed,level);
    try{
      for(let i=0;i<20;i++)g.step(0);
      assert.deepEqual(g.expedition.checkpoint,{x,y:y+.9});
      g.takeDamage(10,'fall');
      for(let i=0;i<240 && !g.respawns;i++)g.step(0);
      assert.equal(g.respawns,1);
      assert.ok(Math.abs(g.player.translation().x-x)<.1);
      const {game}=resumeWorld(seed,structuredClone(snapshot(g,seed,10,'hands')));
      try{
        for(let i=0;i<120;i++)game.step(0);
        assert.deepEqual(game.expedition.checkpoint,g.expedition.checkpoint);
        assert.ok(game.grounded && !game.inWater && !game.inLava && game.hearts===game.maxHearts);
      }finally{game.dispose();}
    }finally{g.dispose();}
  }
});

test('the last forge camp only points back to the crypt while the royal key is missing',()=>{
  visit(305,13,['drill'],(g,e,pos)=>{
    assert.match(e.hint(g,pos()),/crypt/);
    g.restoreVault(true,false);
    assert.match(e.hint(g,pos()),/Drill through/);
    assert.match(e.hint(g,{x:317,y:14}),/royal key/);
    g.restoreVault(true,true);
    assert.match(e.hint(g,pos()),/throne room/);
  });
});

test('an opened crypt hatch supports a walk from camp and two deliberate ladder descents',()=>{
  const {level}=openWorld(seed);
  level.spawn={x:304,y:109.9};
  level.patrols=[]; // Isolate fall damage from the crypt guards.
  for(const x of [301,302])level.layout.solid[x+108*worldWidth]=M.Air;
  const g=new Game(seed,level);
  const pos=()=>g.player.translation();
  try{
    for(let i=0;i<80;i++)g.step(-1);
    assert.ok(pos().x<300 && pos().y>109);
    for(let i=0;i<90 && pos().x<301.9;i++)g.step(1);
    for(let i=0;i<160 && pos().y>100;i++)g.step(0,{vertical:-1});
    for(let i=0;i<42;i++)g.step(-1);
    assert.ok(pos().x<300 && pos().y>99 && pos().y<100);
    for(let i=0;i<60 && pos().x<299.9;i++)g.step(1);
    for(let i=0;i<410 && pos().y>80;i++)g.step(0,{vertical:-1});
    assert.ok(pos().y<80,JSON.stringify(pos()));
    assert.equal(g.hearts,3);
  }finally{g.dispose();}
});

test('a miner with just a pickaxe can escape the shaft pool and reopen the boarded crypt floor',()=>{
  visit(362,15,['pickaxe'],(g,e,pos,step,walk)=>{
    step(170,0,{vertical:1});
    for(const [x,y] of [[355,36],[329,58],[347,89],[326,107]]){
      // Clear the guards on the haulway with the same pickaxe.
      walk(x,{},true);
      step(12);
      for(let i=0;i<350 && pos().y<y+.5;i++)step(1,0,{vertical:1});
    }
    for(const x of [326,325])for(let i=0;i<3;i++){
      assert.ok(g.dig(x,108,'pickaxe',{x:0,y:1}));
      step(24,0,{vertical:1});
    }
    assert.ok(pos().y>109 && g.hearts===3);
  });
});

test('v11 carries terrain edits, exploration, pins and the crypt camp into the raised world',()=>{
  const old=new Game(seed,openWorld(seed,11).level);
  const tile=184+69*worldWidth,shift=depth*worldWidth;
  let save;
  try{
    const e=old.expedition;
    e.camp=5;e.visited.add(5);
    e.pins.push({x:184,y:69});
    old.cave.solid[tile]=0;
    old.cave.water[tile]=.5;
    e.chart[tile]=101;
    save=structuredClone({...snapshot(old,seed,5,'hands'),version:11});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.equal(game.cave.height,256);
    assert.equal(game.cave.water[tile+shift],.5);
    assert.equal(game.expedition.chart[tile+shift],101);
    assert.deepEqual(game.expedition.pins,[{x:184,y:69+depth}]);
    assert.ok(Math.abs(game.player.translation().y-109.9)<.1);
    assert.equal(game.expedition.chart[tile],0);
  }finally{game.dispose();}
});

test('dive through the bellkeeper’s arch, collect the tolls and swim back out',()=>{
  visit(45,21,['gravityBoots'],(g,e,p,step,walk)=>{
    step(150);walk(36);
    g.toggleBoots();step(90,0,{vertical:1});walk(29,{vertical:1});
    assert.ok(e.purse.taken.has('tolls') && e.purse.coins===12);
    walk(36);g.toggleBoots();step(90);walk(45);
    g.toggleBoots();step(180,0,{vertical:1});
    assert.ok(p().y>20 && g.oxygen>0 && !g.dead);
  });
});

test('roll into the Glassworks, climb without fuel and return with the extra heart',()=>{
  visit(515,12,['roll'],(g,e,p,step,walk)=>{
    g.requestStance('roll');walk(501);g.requestStance('stand');step(50);
    walk(495);step(40);
    for(const ledge of [490,485,479]){
      g.jump();walk(ledge);step(40);
    }
    assert.ok(e.relics.has('heart9') && g.maxHearts===4);
    walk(496);step(45);g.jump();walk(502);step(45);
    g.requestStance('roll');walk(515);
    assert.ok(p().y>12);
    const {game}=resumeWorld(seed,structuredClone(snapshot(g,seed,10,'hands')));
    try{assert.equal(game.maxHearts,4);}finally{game.dispose();}
  });
});

test('a pre-settlement save gains the new passages and keeps excavated rock',()=>{
  const old=new Game(seed,openWorld(seed,26).level);
  const dug=486+8*worldWidth,flue=508+12*worldWidth;
  let save;
  try{
    save=structuredClone(snapshot(old,seed,10,'hands'));
    save.version=26;
    assert.ok(save.solid[dug] && save.solid[flue]);
    save.solid[dug]=M.Air;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.equal(game.cave.solid[dug],M.Air);
    assert.equal(game.cave.solid[flue],M.Air);
    assert.ok(game.cave.water[45+8*worldWidth]>0);
  }finally{game.dispose();}
});

test('drop from the upper hamlet to the weaver’s cache and exit into the stream',()=>{
  visit(129,73,['grapple'],(g,e,p,step,walk)=>{
    walk(134);step(32);step(27,-1);
    assert.ok(e.purse.taken.has('weaver') && e.purse.coins===6);
    step(170,1);
    assert.ok(p().y<47 && p().x>140 && !g.dead);
  });
});
