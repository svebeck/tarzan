import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {openWorld,worldWidth} from '../src/open-world.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {deepBolts,depth} from '../src/world-depth.ts';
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
    for(let i=0;i<520 && (target-pos().x)*dir>.05;i++){
      if(fight && i%21===6)g.strikeMonster({x:dir,y:0},'pickaxe',true);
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
  for(const {id,x,y,inside} of deepBolts)for(const dir of [-1,1]){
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
