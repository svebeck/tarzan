import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Group,Texture} from 'three';
import {openWorld} from '../src/open-world.ts';
import {depth} from '../src/world-depth.ts';
import {trailScenery} from '../src/trail-art.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {WIDTH,Material as M} from '../src/generator.ts';
import {Game,MAX_HEARTS,OXYGEN_SECONDS} from '../src/game.ts';
import {desertMaps,duneChapters,oilState} from '../src/desert-maps.ts';
import {newStorySave,STORY_ORDER,LAST_CHAPTER,readStorySave,completeStoryMap,nextStoryChapter,storyChapter,atStoryPortal} from '../src/story.ts';

await RAPIER.init();
const maps=debugMaps();
function play(t,id) {
  const game=new Game(undefined,storyChapter(id,maps.find(m=>m.id===id).gear).level);
  t.after(()=>game.dispose());
  return game;
}
function place(game,x,y) {
  game.player.setTranslation({x,y},true);
  game.player.setLinvel({x:0,y:0},true);
}

test('the dune entrances lead to a usable ladder in both directions',t=>{
  for(const id of [185,194]) {
    const {level}=storyChapter(id,[]),g=new Game(undefined,level);
    t.after(()=>g.dispose());
    const ladder=level.ladders.reduce((a,b)=>a.x<b.x?a:b);
    const p=()=>g.player.translation();
    for(let i=0;i<240 && p().x<ladder.x-.25;i++)g.step(1);
    assert.ok(Math.abs(p().x-ladder.x)<.4,`${id} approach ${JSON.stringify(p())}`);
    for(let i=0;i<200 && p().y>ladder.bottom+1;i++)g.step(0,{vertical:-1});
    assert.ok(p().y<=ladder.bottom+1,`${id} descent ${JSON.stringify(p())}`);
    for(let i=0;i<200 && p().y<ladder.top+.65;i++)g.step(0,{vertical:1});
    for(let i=0;i<140 && p().x>13;i++)g.step(-1);
    assert.ok(p().x<=13 && p().y>26,`${id} return ${JSON.stringify(p())}`);
    assert.equal(g.respawns,0);
  }
});

test('Under the Sphinx lets the player climb out of the scorpion pit on either side',t=>{
  for(const direction of [-1,1]){
    const g=new Game(undefined,storyChapter(185,[]).level);
    t.after(()=>g.dispose());
    g.sarcophagi.random=()=>1;
    const ladder=g.ladders.find(l=>l.x>47 && l.x<58);
    const p=()=>g.player.translation();
    place(g,ladder.x,ladder.top+.81);
    for(let i=0;i<10;i++)g.step(0);
    assert.ok(g.grounded);
    for(let i=0;i<100;i++)g.step(0,{vertical:-1});
    assert.ok(p().y<ladder.bottom+1);
    for(let i=0;i<110;i++)g.step(0,{vertical:1});
    assert.ok(p().y>ladder.top+.65);
    for(let i=0;i<32;i++)g.step(direction);
    for(let i=0;i<25;i++)g.step(0);
    assert.ok(g.grounded && p().y>ladder.top && (p().x-ladder.x)*direction>2);
    assert.equal(g.hearts,MAX_HEARTS);
    assert.equal(g.respawns,0);
  }
});

test('both rails of every desert ladder clear permanent bedrock',()=>{
  for(const {id,name} of [...duneChapters,...desertMaps]){
    const {level}=storyChapter(id,[]);
    const chute=level.machines?.find(m=>m.id==='chute');
    for(const {x,bottom,top} of level.ladders){
      for(let y=bottom;y<top;y++)for(const u of [Math.floor(x-.59),Math.floor(x+.59)]){
        // The Scarab Key intentionally retracts a solid floor with a piston.
        if(chute && y===chute.target.y && u>=chute.target.x && u<chute.target.x+chute.width)continue;
        assert.notEqual(level.layout.solid[u+y*WIDTH],M.Bedrock,`${name} ladder at ${x} blocked at ${u},${y}`);
      }
    }
  }
});

test('Fallen Columns hides one extra healing heart deep under the starting cliff',t=>{
  const g=play(t,187);
  const hidden=()=>g.rewards.drops.filter(d=>d.placed && d.x<22);
  place(g,23.5,26.81);
  for(let f=0;f<80;f++){
    const tile=g.digTarget(0,-1,'shovel',true);
    if(tile)g.dig(tile.x,tile.y,'shovel',{x:0,y:-1},true);
    g.step(0);
  }
  for(let f=0;f<560 && g.player.translation().x>9;f++){
    if(!g.digCooldown)for(const y of [0,1,-.5]){
      const tile=g.digTarget(-1,y,'shovel',true);
      if(tile && g.dig(tile.x,tile.y,'shovel',{x:-1,y},true))break;
    }
    g.step(-1);
    if(g.player.translation().x>14)assert.equal(hidden().length,0);
  }
  assert.ok(g.player.translation().x<10,JSON.stringify([g.player.translation(),g.cave.mined,[...g.owned]]));
  assert.equal(hidden().length,1);
  assert.equal(g.rewards.drops.length,2);
  g.hearts=1;
  for(let i=0;i<55;i++)g.step(g.player.translation().x<10.5 ? 1 : 0);
  assert.equal(g.hearts,2);
  assert.equal(hidden().length,0);
  assert.equal(g.rewards.drops.length,1);
  g.resetPatrols();
  assert.equal(hidden().length,1);
  assert.equal(g.rewards.drops.length,2);
});

test('The Grain Vault has room to dig and cross with just the local shovel and Spin Jump',t=>{
  const chapter=storyChapter(183,[]),g=new Game(undefined,chapter.level);
  t.after(()=>g.dispose());
  for(let f=0;f<1000;f++){
    const p=g.player.translation();
    if(atStoryPortal(chapter,p))break;
    if(g.grounded && p.x>=30 && p.x<31)g.jump();
    if(f%12===0)for(const y of [0,1,-.5]){
      const tile=g.digTarget(1,y,'shovel',true);
      if(tile && tile.y>=26 && g.dig(tile.x,tile.y,'shovel',{x:1,y},true))break;
    }
    if(p.x>63 && f%21===5)g.strikeMonster({x:1,y:0},'shovel',true);
    g.step(1);
  }
  assert.ok(atStoryPortal(chapter,g.player.translation()));
  assert.ok(g.cave.mined>0 && !g.owned.has('roll') && !g.respawns);
});

test('a sarcophagus warns, waits for clearance and releases just one mummy per gallery',t=>{
  const g=play(t,185),events=[],initial=g.monsters.length;
  g.sarcophagi.random=()=>0;
  g.sarcophagi.onSound=(_,cue)=>events.push(cue);
  place(g,46,22.81);
  for(let i=0;i<36;i++)g.step(0);
  assert.deepEqual(events,['rattle']);
  const [lid]=g.sarcophagi.opened;
  assert.equal(lid.x,49);
  place(g,49,22.81);
  for(let i=0;i<48;i++)g.step(0);
  assert.equal(g.monsters.length,initial);
  place(g,46,22.81);
  g.step(0);
  const guard=g.monsters.at(-1);
  assert.deepEqual(events,['rattle','moan']);
  assert.equal(guard.kind,'mummy');
  assert.equal(guard.x,lid.x);
  assert.ok(guard.hearts && lid.released);
  guard.hearts=0;
  g.resetPatrols();
  place(g,55,22.81);
  for(let i=0;i<90;i++)g.step(0);
  assert.equal(g.sarcophagi.opened.length,1);
  assert.equal(g.monsters.length,initial+1);
  assert.equal(guard.hearts,0);
});

test('quiet sarcophagi never reroll and lost footing cancels an opening',t=>{
  for(const quiet of [true,false]){
    const g=play(t,185),initial=g.monsters.length;
    let rolls=0;
    g.sarcophagi.random=()=>{rolls++;return quiet?1:0;};
    place(g,46,22.81);
    g.step(0);
    if(!quiet)g.cave.solid[49+21*WIDTH]=M.Air;
    for(let i=0;i<90;i++)g.step(0);
    assert.equal(rolls,1);
    assert.equal(g.monsters.length,initial);
    assert.equal(g.sarcophagi.opened.length,quiet?0:1);
  }
});

test('Expedition ambushes use the raised tomb floor and stay separate from the boss army',t=>{
  const g=new Game(1479,openWorld(1479).level);
  t.after(()=>g.dispose());
  const initial=g.monsters.length;
  g.sarcophagi.random=()=>0;
  place(g,344,77+depth+.81);
  for(let i=0;i<75;i++)g.step(0);
  assert.equal(g.monsters.length,initial+1);
  const guard=g.monsters.at(-1);
  assert.equal(guard.kind,'mummy');
  assert.ok(guard.hearts && !g.army.includes(guard));
  assert.equal(g.sarcophagi.opened[0].y,77+depth);
});

test('desert temple panels at the same depth never overlap',()=>{
  for(const {id,name} of [...duneChapters,...desertMaps]) {
    const {ruins}=storyChapter(id,[]).level.desert;
    // The column textures extend one tile above and below each room.
    for(const [i,a] of ruins.entries())for(const b of ruins.slice(i+1)){
      assert.ok(a.right<=b.left || b.right<=a.left ||
        a.y+a.height+2<=b.y || b.y+b.height+2<=a.y,
        `${name} has overlapping columns at ${a.left} and ${b.left}`);
    }
  }
});

test('desert scenery can build and animate every map, including the oasis palms',t=>{
  let oilFrames=0;
  globalThis.document={createElement:()=>({
    getContext(){return {canvas:this,fillRect(){},clearRect(){},
      drawImage(sheet,x,y,w,h,dx,dy,dw,dh){
        assert.ok(x>=0 && x+w<=sheet.width && y>=0 && y+h<=sheet.height);
        assert.equal(dw,w);
        assert.equal(dh,h);
        oilFrames++;
      }
    };}
  })};
  t.after(()=>delete globalThis.document);
  for(const {id} of [...duneChapters,...desertMaps]) {
    const chapter=storyChapter(id,[]);
    const scenery=trailScenery(new Group(),'desert',new Texture(),
      ()=>({fire:new Group(),light:new Group(),update(){}}),chapter);
    scenery.terrainChanged(chapter.level.layout.solid);
    for(const time of [0,3,4]) scenery.update(time,50,26,50,15,false,0);
  }
  assert.ok(oilFrames>0,'the burner maps draw fire during the active phase');
});

test('returning players visit just the new desert stops in order and keep their old times',()=>{
  const existing=STORY_ORDER.filter(id=>id!==LAST_CHAPTER && !desertMaps.some(map=>map.id===id));
  const mapTimes=Object.fromEntries(existing.map(id=>[id,875]));
  let save=readStorySave(JSON.stringify({...newStorySave(),chapter:LAST_CHAPTER,mapTimes}));
  for(const map of desertMaps) {
    assert.equal(save.chapter,map.id);
    assert.equal(STORY_ORDER[STORY_ORDER.indexOf(map.after)+1],map.id);
    save=completeStoryMap({...save,elapsedMs:500});
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  for(const id of existing) assert.equal(save.mapTimes[id],875);
  assert.deepEqual(readStorySave(JSON.stringify(save)),save);
});

test('quicksand pulls the player down, drains air and allows escape with Up or Jump',t=>{
  for(const jump of [false,true]) {
    const g=play(t,240);
    place(g,18,26.8);
    for(let i=0;i<160;i++) g.step(0);
    assert.ok(g.player.translation().y<25 && g.oxygen<OXYGEN_SECONDS && !g.inWater);
    let peak=0;
    for(let i=0;i<100;i++) {
      if(jump && i%18===0) g.jump();
      g.step(0,{vertical:jump?0:1});
      peak=Math.max(peak,g.player.translation().y);
    }
    assert.ok(peak>27);
    assert.equal(g.oxygen,OXYGEN_SECONDS);
  }
});

test('a scorpion winds up before delivering a poisonous sting',t=>{
  const g=play(t,241);
  place(g,19,26.81);
  for(let i=0;i<22;i++) g.step(0);
  assert.equal(g.hearts,MAX_HEARTS);
  assert.ok(g.monsters[0].attackTime>0);
  for(let i=0;i<55;i++) g.step(0);
  assert.equal(g.hearts,MAX_HEARTS-1);
  assert.equal(g.lastDamage,'poison');
});

test('the wind lifts a stationary rider high enough to steer onto every upper ledge',t=>{
  for(const id of [242,246]) {
    const g=play(t,id);
    assert.ok(!g.owned.has('jet'));
    for(const w of g.desert.winds) {
      place(g,w.x,w.y+.81);
      const direction=id===246 && w===g.desert.winds[1] ? -1 : 1;
      let steer=false;
      for(let f=0;f<185;f++) {
        if(g.player.translation().y>w.y+w.height-.5) steer=true;
        g.step(steer?direction:0);
        if(steer && g.grounded) break;
      }
      const p=g.player.translation();
      assert.ok(g.grounded && (p.x-w.x)*direction>3 && p.y>w.y+w.height-2,JSON.stringify({w,p}));
      assert.equal(g.hearts,MAX_HEARTS);
    }
  }
});

test('oil warns before it ignites, and bathing in a spring puts the fire out',t=>{
  const g=play(t,243),oil=g.desert.oil[0];
  place(g,20,26.82);
  while(oilState(oil,g.simulationTime)!=='sparks') g.step(0);
  assert.ok(!g.onFire);
  while(oilState(oil,g.simulationTime)!=='fire') g.step(0);
  assert.ok(g.onFire);
  for(let i=0;i<61;i++) g.step(0);
  assert.equal(g.hearts,2);
  place(g,45,24);
  g.step(0);
  assert.ok(!g.onFire && g.inWater);
});

test('the oasis heals and has a swimmable passage under the arch',t=>{
  const g=play(t,244);
  g.hearts=1;
  place(g,40,20.8);
  for(let i=0;i<170;i++) g.step(i>70?1:0);
  assert.equal(g.hearts,MAX_HEARTS);
  assert.ok(!g.hasKey && g.trailLocked,'the upper swim no longer collects the key');
});

for(const east of [false,true])test('Hidden Oasis · retrace the submerged shrine via the '+(east?'east':'west')+' shaft',t=>{
  const id=244,c=storyChapter(id,maps.find(m=>m.id===id).gear);
  const g=new Game(undefined,c.level),p=()=>g.player.translation();
  t.after(()=>g.dispose());
  function until(check,axis=1,vertical=0){
    for(let i=0;i<450&&!check();i++){
      if(p().x>62 && i%18===0)g.strikeMonster({x:1,y:0},'pickaxe',true);
      g.step(axis,{vertical,swim:vertical>0});
    }
    assert.ok(check(),String(check)+' '+JSON.stringify(p()));
  }
  until(()=>p().x>=15.5);g.jump();until(()=>p().x>=24);
  g.jump();until(()=>p().x>=48);
  until(()=>p().y<17,0,-1);
  assert.ok(!g.hasKey && g.inWater);
  until(()=>g.hasKey,-1);
  assert.equal(g.keysCarried,1);
  until(()=>p().x>=(east?56.9:49.9));
  until(()=>p().y>(east?26.75:20.8),0,1);
  if(!east){
    until(()=>p().x>=57);
    until(()=>p().y>26.75,0,1);
  }
  g.jump();until(()=>p().x>=73.45);
  g.jump();until(()=>p().x>=88);
  until(()=>p().y>26.75,0,1);g.jump();
  until(()=>atStoryPortal(c,p()));
  assert.ok(!g.dead && !g.respawns && g.keyDoor.unlocked && !g.trailLocked);
});

test('a ladder descends into the first tomb without fall damage',t=>{
  const g=play(t,245);
  place(g,22,26.8);
  for(let i=0;i<160;i++) g.step(0,{vertical:-1});
  assert.ok(g.player.translation().y<15 && g.hearts===MAX_HEARTS);
  assert.ok(g.trailLocked && g.key.x>60);
});

for(const drain of [false,true])test('Tomb of the Twins · '+(drain?'drain the east trench':'time the oil jets')+' and unlock the exit',t=>{
  const chapter=storyChapter(245,['pickaxe']),game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  function reach(check,limit,axis=1,input={},shovel=false) {
    for(let i=0;i<limit && !check();i++) {
      if(shovel && !game.digCooldown) {
        for(const y of [-1,0,1]) {
          const target=game.digTarget(1,y,'shovel',true);
          if(target && game.dig(target.x,target.y,'shovel',{x:1,y},true))break;
        }
      } else if(!shovel)game.strikeMonster({x:1,y:0},'pickaxe',true);
      game.step(axis,input);
    }
    assert.ok(check(),JSON.stringify(p()));
  }
  reach(()=>p().x>=22,170);
  reach(()=>p().y<15,220,0,{vertical:-1});
  assert.ok(game.trailLocked && !game.keyDoor.unlocked);
  if(drain){
    reach(()=>p().x>=37.5,240);
    assert.ok(game.machinery.use(game));
    const time=game.simulationTime;
    reach(()=>game.machinery.preview?.pan>.95,65,0);
    assert.equal(game.machinery.preview.x,52.5);
    reach(()=>game.desert.oil[0].drain>.35,80,0);
    assert.ok(game.desert.oil[0].drain<1);
    reach(()=>!game.machinery.busy,120,0);
    assert.equal(game.simulationTime,time);
    assert.equal(oilState(game.desert.oil[0],3),'dry');
  }
  reach(()=>p().x>=39.7,240);
  reach(()=>p().x>45,300,1,{vertical:-1},true);
  reach(()=>p().x>=46.8,100);
  const [oil]=game.desert.oil;
  // Cross during the burn phase if the player has emptied the trench.
  const phase=()=>(game.simulationTime+oil.phase)%5.5;
  reach(()=>drain ? phase()>3.8 && phase()<3.9 : phase()<.3,350,0);
  reach(()=>game.hasKey,440);
  assert.ok(game.trailLocked && !game.keyDoor.unlocked);
  reach(()=>atStoryPortal(chapter,p()),280);
  assert.ok(game.keyDoor.unlocked && !game.trailLocked);
  assert.equal(game.cave.solid[78+24*WIDTH],M.Bedrock);
  assert.equal(game.hearts,MAX_HEARTS);
  assert.equal(game.respawns,0);
});

test('the sand seal responds to the falling sand',t=>{
  const g=play(t,181);
  const {x,y}=g.desert.seal,gate=x+y*WIDTH;
  for(let i=0;i<180;i++)g.step(0);
  assert.ok(!g.trailLocked && !g.sealOpen && g.cave.solid[gate]===M.Bedrock);
  for(let x=22;x<24;x++)for(let y=24;y<=25;y++)g.cave.breakTile(x+y*WIDTH);
  for(let i=0;i<360 && !g.sealOpen;i++)g.step(0);
  assert.ok(!g.trailLocked && g.sealOpen && g.cave.solid[gate]===M.Air);
});

test('Buried Cistern can be cleared through the drain and guarded lower vault',t=>{
  const chapter=storyChapter(182,[]);
  const game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  function reach(check,limit,axis=0,input={},dig) {
    for(let i=0;i<limit && !check();i++) {
      if(dig && !game.digCooldown) {
        const target=game.digTarget(dig.x,dig.y,'shovel',true);
        if(target)game.dig(target.x,target.y,'shovel',dig,true);
      } else if(axis) {
        game.strikeMonster({x:axis,y:0},game.owned.has('pickaxe')?'pickaxe':'shovel',true);
      }
      game.step(axis,input);
    }
    assert.ok(check(),JSON.stringify(p()));
  }
  assert.deepEqual(game.monsters.map(monster=>monster.kind),['scorpion','mummy','scorpion']);
  assert.equal(game.trailLocked,false);
  reach(()=>p().x>=35.25,620,1,{swim:true});
  reach(()=>p().y<23,260);
  reach(()=>p().y<21.5,160,0,{}, {x:0,y:-1});
  reach(()=>p().x>=61.5,690,1,{swim:true});
  reach(()=>p().x>62.2,100,1);
  reach(()=>p().y<13,200,0,{vertical:-1});
  reach(()=>atStoryPortal(chapter,p()),350,1);
  assert.ok(game.monsters.every(monster=>monster.hearts===0));
  assert.equal(game.cave.solid[62+24*WIDTH],M.Bedrock);
  assert.equal(game.hearts,MAX_HEARTS);
  assert.equal(game.respawns,0);
});

test('a saved Sealed Spring checkpoint advances to Dune Passage with its gear',()=>{
  assert.ok(!maps.some(map=>map.id===188));
  assert.equal(nextStoryChapter(242),189);
  const save=readStorySave(JSON.stringify({...newStorySave(),chapter:188,elapsedMs:800,
    gear:['shovel'],equippedTool:'shovel',mapTimes:{182:3200,188:4500}}));
  assert.equal(save.chapter,189);
  assert.deepEqual(save.gear,['shovel']);
  assert.equal(save.equippedTool,'shovel');
  assert.equal(save.elapsedMs,0);
  assert.deepEqual(save.mapTimes,{182:3200});
});

test('every desert jump is reachable from rest at its checkpoint',t=>{
  for(const [id,count] of [[189,6],[195,4]]) {
    const g=play(t,id);
    assert.equal(g.desert.jumps.length,count);
    for(const [i,j] of g.desert.jumps.entries()) {
      const {restart,top,takeoff,direction}=j;
      assert.equal(g.landings,i);
      assert.ok(g.trailLocked);
      assert.ok(direction>0 ? j.left-j.lip>=18 : j.lip-j.right>=18);
      // Isolate each runway from the previous landing's momentum and the transfers.
      place(g,restart,top+.81);
      for(let f=0;f<12;f++) g.step(0);
      g.requestStance('roll');
      for(let f=0;f<210 && g.landings===i;f++) {
        if(g.grounded && direction*(g.player.translation().x-takeoff)>=0) g.jump();
        g.step(direction);
      }
      assert.equal(g.landings,i+1,`course ${id}, jump ${i+1}`);
      assert.equal(g.respawns,0);
      g.requestStance('stand');
    }
    assert.equal(g.trailLocked,false);
  }
});

test('a missed jump in Dune Passage can land on a lower tier before an empty gap leads into the abyss',t=>{
  const game=play(t,189);
  for(let i=0;i<12;i++)game.step(0);
  game.requestStance('roll');
  for(let i=0;i<220 && game.landings===0;i++)game.step(1);
  assert.equal(game.landings,3);
  assert.equal(game.lastDamage,'fall');
  assert.equal(game.hearts,1);
  assert.equal(game.respawns,0);
  let lowest=game.player.translation().y;
  for(let i=0;i<230 && !game.respawns;i++) {
    game.step(1);
    lowest=Math.min(lowest,game.player.translation().y);
  }
  assert.ok(lowest<0);
  assert.equal(game.respawns,1);
  assert.equal(game.landings,3);
  assert.ok(game.player.translation().y>32);
});

test('lowering the offering by one tile opens the gate without breaking the box',t=>{
  const g=play(t,196);
  for(let f=0;f<80;f++) g.step(0);
  assert.ok(!g.crateGateOpen);
  const {plate}=g.crateGate;
  const sand=Math.floor(plate.x)+plate.y*WIDTH;
  assert.equal(g.cave.solid[sand],M.Sand);
  // Approach from the left so the box clears the bevel of the bank.
  for(let i=3;i>=0;i--) g.cave.breakTile(sand-i);
  for(let f=0;f<90;f++) g.step(0);
  assert.ok(g.crateOnPlate && g.crateGateOpen);
});

test('The Last Offering · a smashed crate returns and the catch works while running',t=>{
  const g=play(t,196),p=()=>g.player.translation();
  g.sarcophagi.random=()=>1;
  for(let i=0;i<240 && p().x<28.25;i++)g.step(1);
  const [box]=g.crates.active.values();
  assert.ok(g.crates.strike(box,g.player));
  for(let i=0;i<45;i++)g.step(-1);
  const [replacement]=g.crates.active.values();
  assert.ok(replacement && replacement!==box);
  for(let i=0;i<200 && !g.crateOnPlate;i++){
    const target=g.digTarget(1,0,'shovel',true);
    if(target && !g.digCooldown)g.dig(target.x,target.y,'shovel',{x:1,y:0},true);
    g.step(1);
  }
  assert.ok(g.crateOnPlate);
  assert.ok(!g.crates.strike(replacement,g.player));
  for(let i=0;i<40;i++)g.step(1);
  assert.equal(g.crateGateLift,1);
});

for(const ambush of [false,true])test('The Last Offering · cross the secured crate '+(ambush?'during an ambush':'in a quiet gallery'),t=>{
  const chapter=storyChapter(196,maps.find(m=>m.id===196).gear);
  const g=new Game(undefined,chapter.level),p=()=>g.player.translation();
  t.after(()=>g.dispose());
  g.sarcophagi.random=()=>ambush?0:1;
  for(let x=26;x<=29;x++){
    for(let i=0;i<300 && p().x<x-.7;i++)g.step(1);
    for(let i=0;i<60 && g.cave.solid[26*WIDTH+x];i++){
      const target=g.digTarget(1,0,'shovel',true);
      if(target && !g.digCooldown)g.dig(target.x,target.y,'shovel',{x:1,y:0},true);
      g.step(0);
    }
    for(let i=0;i<25;i++)g.step(0);
  }
  for(let i=0;i<90;i++)g.step(0);
  assert.ok(g.crateOnPlate && g.crateGateLift===1);
  const [box]=g.crates.active.values();
  assert.ok(!g.crates.grab(box));
  for(let i=0;i<600&&!atStoryPortal(chapter,p());i++){
    if(i%18===0)g.strikeMonster({x:1,y:0},'pickaxe',true);
    if(g.grounded && p().x>29 && p().x<32)g.jump();
    g.step(1);
    assert.ok(g.crateOnPlate && g.crateGateLift===1,'offering moved after the altar latched');
  }
  assert.ok(atStoryPortal(chapter,p()) && !g.respawns && !g.dead,JSON.stringify(p()));
});

test('the pharaoh counters the third drill hit and resets the count on respawn',t=>{
  const g=play(t,198),boss=g.worldBoss;
  function strike() {
    for(let f=0;f<60 && !boss.ready;f++) g.step(0);
    assert.ok(boss.hit(1,'drill'));
  }
  strike();
  strike();
  const hearts=boss.hearts;
  strike();
  assert.ok(boss.countering && boss.blockFlash);
  assert.equal(boss.hearts,hearts);
  assert.equal(boss.hit(1,'drill'),false);
  boss.resetBoss();
  strike();
  boss.resetBoss();
  strike();
  strike();
  assert.equal(boss.hearts,hearts);
});
