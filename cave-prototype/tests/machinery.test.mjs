import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {storyChapter,atStoryPortal,completeStoryMap,readStorySave,newStorySave} from '../src/story.ts';
import {storyFires} from '../src/story-fires.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {openWorld} from '../src/open-world.ts';
await R.init();

function drive(t,id,gear=debugMaps().find(m=>m.id===id)?.gear){
  const c=storyChapter(id,gear),g=new Game(undefined,c.level);
  t.after(()=>g.dispose());
  const p=()=>g.player.translation();
  function until(check,axis=0,input={},limit=900,action=()=>{}){
    for(let i=0;i<limit&&!check();i++){action(i);g.step(axis,input);}
    assert.ok(check(),c.name+' '+check+' '+JSON.stringify([p(),g.respawns,g.dead,g.hearts]));
  }
  function walk(x,action){
    const dir=Math.sign(x-p().x);
    until(()=>dir*(x-p().x)<.05,dir,{},900,action);
  }
  function place(x,y){
    g.player.setTranslation({x,y:y+.81},true);
    g.player.setLinvel({x:0,y:0},true);
  }
  function finish(){
    until(()=>atStoryPortal(c,p()),1);
    assert.ok(!g.trailLocked && !g.dead && !g.respawns);
  }
  function preview(){
    assert.ok(g.machinery.busy);
    const frame=g.frame,v=g.player.linvel(),foes=g.monsters.map(m=>m.x);
    let ticks=0;
    while(g.machinery.busy && ++ticks<180)g.step(1);
    assert.equal(g.frame,frame);
    assert.deepEqual(g.player.linvel(),v);
    assert.deepEqual(g.monsters.map(m=>m.x),foes);
    assert.ok(!g.machinery.busy);
    return ticks;
  }
  function fight(i){
    const enemy=g.monsters.find(m=>m.hearts && Math.abs(m.x-p().x)<1.9 && Math.abs(m.y-p().y)<1.5);
    if(enemy && i%18===0)g.strikeMonster({x:Math.sign(enemy.x-p().x),y:0},'pickaxe',true);
  }
  return {c,g,p,until,walk,place,finish,preview,fight};
}

test('Coal Lift calls, returns faster and carries the miner to a guarded key',t=>{
  const {g,p,walk,preview,finish,fight}=drive(t,223,[]);
  walk(32.8);
  assert.ok(g.machinery.use(g));
  const first=preview();
  assert.ok(g.machinery.use(g));
  assert.ok(preview()<first);
  walk(34.85);
  g.step(-1,{facing:-1});
  assert.ok(g.machinery.use(g));
  preview();
  assert.ok(Math.abs(p().y-39.8)<.1);
  walk(56,fight);
  assert.ok(g.castle.doors[0].taken);
  finish();
  assert.ok(g.castle.doors[0].unlocked);
});

test('Coal Lift pull chain works in both directions from the centre of the cage',t=>{
  const {g,p,walk,preview}=drive(t,223,[]);
  walk(36.5);
  for(const height of [39,27]){
    const hit=g.machinery.nearby(g);
    assert.equal(hit.s,hit.m.deck);
    assert.ok(g.machinery.use(g));
    assert.ok(g.machinery.preview.rider);
    preview();
    assert.ok(Math.abs(p().y-height-.8)<.1);
  }
});

test('Bell Tower hook crosses the shaft only after a clear hit, then the bridge carries the crossing',t=>{
  const {g,p,walk,until,preview,finish,fight}=drive(t,227,[]);
  walk(32);
  assert.ok(g.owned.has('grapple'));
  g.useGrapple({x:0,y:1});
  for(let i=0;i<60;i++)g.step(0);
  assert.ok(!g.machinery.busy);
  if(g.grapple.deployed)g.grapple.release();
  g.jump();
  g.step(0);
  g.useGrapple({x:1,y:0});
  until(()=>g.machinery.busy,0,{},90);
  assert.ok(!g.grapple.deployed);
  const mid=p();
  preview();
  assert.deepEqual(mid,p());
  until(()=>g.grounded);
  assert.equal(g.grapple.deployed,false);
  walk(61,fight);
  assert.ok(g.castle.doors[0].taken);
  finish();
});

test('A wall between the grapple and bell button stops the shot',t=>{
  const {g,walk}=drive(t,227,[]);
  walk(32);
  g.cave.closeGate(36,26,5);
  g.step(0);
  g.useGrapple({x:1,y:0});
  for(let i=0;i<60;i++)g.step(0);
  assert.ok(!g.machinery.devices[0].used);
});

test('Scarab piston opens a real drain and leaves a ladder clear on the far bank',t=>{
  const {g,p,walk,until,preview,finish,fight}=drive(t,190);
  walk(29.5,i=>{
    if(p().x>13 && p().x<16 && g.grounded)g.jump();
    fight(i);
  });
  assert.ok(g.keyHidden && g.machinery.use(g));
  preview();
  assert.ok(!g.machinery.use(g));
  walk(37,()=>{if(g.grounded)g.jump();});
  until(()=>p().y<19,1);
  walk(40,()=>{if(g.grounded)g.jump();});
  until(()=>g.hasKey);
  walk(42.4);
  until(()=>p().y>26.7,0,{vertical:1});
  walk(53,i=>{
    if(g.grounded)g.jump();
    fight(i);
  });
  walk(64,()=>{if(g.grounded)g.jump();});
  finish();
});

test('Sand Clock releases sand onto the plate and raises the grate',t=>{
  const {g,p,walk,until,preview,finish,fight}=drive(t,181);
  walk(22.6);
  until(()=>p().y<23);
  for(let i=0;i<20;i++)g.step(0);
  for(let i=0;i<125 && !g.machinery.busy;i++){
    if(g.grounded)g.jump();
    const x=[0,-.4,.4,-.7,.7][Math.floor(i/10)%5];
    const target=g.digTarget(x,1,'shovel',true);
    if(target)g.dig(target.x,target.y,'shovel',{x,y:1},true);
    g.step(0);
  }
  until(()=>g.machinery.busy,-1,{},80);
  while(g.machinery.devices[0].progress<.5)g.step(0);
  assert.equal(g.cave.solid[36+26*g.cave.width],0);
  assert.ok(g.cave.solid[36+32*g.cave.width]);
  preview();
  assert.ok(g.sealOpen);
  walk(30.3,()=>{
    if(g.digCooldown)return;
    for(const y of [0,1,-1,2,-2]){
      const target=g.digTarget(1,y,'shovel',true);
      if(target && g.dig(target.x,target.y,'shovel',{x:1,y},true))break;
    }
  });
  until(()=>p().y>26.7,0,{vertical:1});
  walk(50,i=>{
    if(p().x>34 && p().x<38 && g.grounded)g.jump();
    fight(i);
  });
  finish();
});

function continueAtHearth(t,chapter,g) {
  const saved=readStorySave(JSON.stringify({...newStorySave(),chapter,camp:g.campSave,gear:g.checkpointProgress.gear}));
  assert.equal(saved.camp.id,g.camp.id);
  const retry=drive(t,chapter,saved.gear);
  retry.g.resumeCamp(saved.camp);
  for(let i=0;i<120;i++)retry.g.step(0);
  assert.ok(Math.hypot(retry.p().x-g.camp.x,retry.p().y-g.camp.y-.8)<.15);
  assert.equal(retry.g.hearts,retry.g.maxHearts);
  assert.ok(!retry.g.combatStarted && !retry.g.dead && !retry.g.respawns);
}

test('the approach over the floating logs saves the Black Gale deck before combat and after defeat',t=>{
  const {g,p,until}=drive(t,218);
  for(let i=0;i<1200 && p().x<60;i++){
    if(g.grounded)g.jump();
    g.step(1,{vertical:g.inWater || g.ladder || p().y<25.9 ? 1 : 0});
    if(g.combatStarted)assert.equal(g.campSave?.id,'deck');
  }
  assert.ok(p().x>=60 && g.combatStarted && !g.respawns);
  until(()=>g.respawns===1,1,{},2400);
  assert.ok(!g.combatStarted && Math.abs(p().x-55)<.1 && p().y>29);
  assert.equal(g.hearts,g.maxHearts);
  continueAtHearth(t,218,g);
});

test('jumping over the tomb fire saves before the Sun King engages',t=>{
  const {g,p,walk,until}=drive(t,198);
  walk(26);g.jump();walk(31);g.jump();
  until(()=>g.camp,1);
  assert.ok(!g.grounded && p().y-g.footOffset>g.camp.y+1.65 && !g.combatStarted);
  walk(46);
  assert.ok(g.combatStarted && g.campSave?.id==='tomb');
  until(()=>g.respawns===1,1,{},2400);
  assert.ok(!g.combatStarted && Math.abs(p().x-36)<.1 && p().y>26);
  assert.equal(g.hearts,g.maxHearts);
  continueAtHearth(t,198,g);
});

for(const surface of [false,true])test('Sunken Court saves at the dry hearth · '+(surface?'surface':'stay submerged'),t=>{
  const {g,p,walk,until,finish}=drive(t,194);
  const up={vertical:1,swim:true};
  walk(19);until(()=>p().y<15,0,{vertical:-1});walk(28.3);
  until(()=>p().y>=17.88,0,up);g.jump();walk(33);
  const drill={drill:true,drillAim:{x:1,y:0}};
  until(()=>g.camp,1,drill);
  assert.ok(g.inWater && p().y<16 && g.campSave.id==='court');
  const {g:retry,p:rest}=drive(t,194);
  retry.resumeCamp(g.campSave);
  retry.step(0);
  assert.ok(!retry.inWater && rest().y>21 && Math.abs(rest().x-43)<.1);
  if(surface){
    until(()=>p().y>21,0,up);
    walk(43);
    assert.ok(!g.inWater && g.campSave.id==='court');
    walk(46);until(()=>p().y<15,0,{vertical:-1});
  }
  until(()=>p().x>77.8,1,drill);until(()=>p().y>=26.9,0,up);g.jump();finish();
});

for(const [id,sites] of Object.entries(storyFires))for(const f of sites){
  test(f.id+' heals once, survives Continue and restores a safe landing',t=>{
    const chapter=Number(id),{g,place}=drive(t,chapter);
    for(const door of g.castle?.doors??[]){door.taken=true;door.restoreOpen();}
    if(f.id==='aqueduct')g.hasKey=true;
    if(f.id==='throne'){g.duel.boss.setSummoned(false);g.hasKey=true;g.keyDoor.restoreOpen();}
    g.hearts=1;
    place(f.x,f.y);
    for(let i=0;i<180;i++)g.step(0);
    assert.equal(g.camp?.id,f.id);
    assert.equal(g.hearts,g.maxHearts);
    g.hearts=2;g.step(0);assert.equal(g.hearts,2);
    const saved=readStorySave(JSON.stringify({...newStorySave(),camp:g.campSave,gear:g.checkpointProgress.gear,elapsedMs:38456,chapter}));
    assert.equal(saved.camp.id,f.id);
    assert.equal(saved.elapsedMs,38456);
    const {g:r,p}=drive(t,chapter,saved.gear);
    r.resumeCamp(saved.camp);
    assert.equal(r.hasKey,g.hasKey);
    for(const retry of [false,true]){
      if(retry){r.player.setTranslation({x:f.x,y:-3},true);r.step(0);}
      for(let i=0;i<180;i++)r.step(0);
      assert.ok(Math.hypot(p().x-f.x,p().y-f.y-.8)<.15,JSON.stringify(p()));
      assert.equal(r.hearts,r.maxHearts);
      assert.equal(r.oxygen,r.maxOxygen);
      assert.equal(r.activeBoss,null);
    }
    assert.ok(!completeStoryMap(saved).camp);
  });
}

test('Keep fires save overhead crossings and the Wizard seals the way back until a retry',t=>{
  const {g,place,until,p}=drive(t,29);
  for(const d of g.castle.doors){d.taken=true;d.restoreOpen();}
  const [gate]=g.castle.wards;
  place(71,30);g.step(0);
  assert.equal(g.camp.id,'keep');
  assert.ok(!gate.barrier.isEnabled());
  place(75,27);g.step(0);
  assert.ok(gate.barrier.isEnabled());
  for(let i=0;i<40;i++)g.step(-1);
  assert.ok(p().x>gate.x && gate.lift===0);
  place(75,-4);g.step(0);
  until(()=>!g.dead);
  assert.ok(!gate.barrier.isEnabled() && gate.lift===1);
  assert.ok(p().x<gate.x);
  g.duel.boss.setSummoned(false);g.step(0);
  g.keyDoor.restoreOpen();
  place(81,44);g.step(0);
  assert.equal(g.camp.id,'throne');
});

test('Losing either throne stage brings back both guards and keeps the wizard defeated',t=>{
  const {g,place}=drive(t,29);
  for(const d of g.castle.doors){d.taken=true;d.restoreOpen();}
  place(71,27);g.step(0);
  g.duel.boss.setSummoned(false);g.step(0);
  function reloadKeep(){
    const save=readStorySave(JSON.stringify({...newStorySave(),camp:g.campSave,gear:g.checkpointProgress.gear,chapter:29}));
    const {g:r}=drive(t,29,save.gear);
    r.resumeCamp(save.camp);
    r.step(0);
    assert.ok(!r.duel.boss.hearts && !r.keyHidden);
    assert.equal(r.hasKey,g.hasKey);
    assert.equal(r.keyDoor.unlocked,g.keyDoor.unlocked);
    assert.equal(r.keysCarried,g.keysCarried);
  }
  assert.ok(g.campSave.wizardDown);
  reloadKeep();
  place(71,-4);g.step(0);
  assert.equal(g.duel.boss.hearts,0);
  place(g.key.x,27);g.step(0);
  assert.ok(g.campSave.hasKey);
  reloadKeep();
  place(85.7,41);g.step(0);
  assert.ok(g.campSave.opened);
  reloadKeep();
  place(81,41);g.step(0);
  const guards=g.monsters.filter(m=>m.kind==='knight'&&!m.king);
  for(const count of [1,2,2]){
    place(76,41);g.step(0);
    assert.equal(g.duel.throne,'guards');
    assert.equal(g.king.hearts,0);
    assert.equal(guards.length,2);
    assert.ok(guards.every(m=>m.hearts===m.rules.hearts));
    for(const m of guards.slice(0,count))m.setSummoned(false);
    g.step(0);
    if(count===2){
      assert.equal(g.duel.throne,'king');
      assert.equal(g.king.hearts,g.king.rules.hearts);
      g.king.hearts=1;
    }
    g.hearts=1;place(81,41);g.step(0);assert.equal(g.hearts,1);
    place(76,-4);g.step(0);
    assert.equal(g.camp.id,'throne');
    assert.ok(g.keyDoor.unlocked && !g.duel.boss.hearts);
  }
});

test('the mine lever can be pulled and pushed from the bevel against the wall',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const door=g.machinery.devices.find(m=>m.id==='toolGate'),s=door.stations[0];
  g.player.setTranslation({x:s.x-1.4,y:s.y+g.footOffset},true);
  for(const open of [true,false]){
    for(let i=0;i<100;i++)g.step(1);
    const p=g.player.translation();
    assert.ok(g.grounded && p.x>s.x && p.y-g.footOffset>s.y+.2);
    assert.equal(g.machinery.nearby(g)?.m,door);
    // A pointer aimed back at the handle can face the miner away from the wall.
    if(!open)g.step(0,{facing:-1});
    assert.ok(g.machinery.use(g));
    for(let i=0;i<12;i++)g.step(0);
    assert.ok(g.machinery.pulling);
    assert.equal(g.facing,1);
    while(g.machinery.busy)g.step(0);
    assert.ok(Math.abs(g.player.translation().y-g.footOffset-s.y)<.01);
    assert.equal(door.latched,open);
  }
});

test('the wall lever moves with the miner, reverses and saves the actual shutter state',t=>{
  const seed=1479,{game:g}=resumeWorld(seed);
  t.after(()=>g.dispose());
  const door=g.machinery.devices.find(m=>m.id==='toolGate');
  const tool=g.pickups.find(item=>item.kind==='pickaxe'),start={...tool};
  function checkGate(game,open){
    for(let i=0;i<door.travel;i++)
      assert.equal(!game.cave.solid[door.target.x+(door.target.y+i)*game.cave.width],open);
  }
  checkGate(g,false);
  g.player.setTranslation({x:138.5,y:182.81},true);
  for(let i=0;i<12;i++)g.step(1);
  for(const open of [true,false,true]){
    assert.ok(g.machinery.use(g));
    for(let i=0;i<12;i++)g.step(0);
    const from=g.player.translation().x;
    for(let i=0;i<24;i++)g.step(0);
    const delta=g.player.translation().x-from;
    assert.ok(open ? delta<-.7 : delta>.7);
    assert.equal(door.extension,Number(open));
    checkGate(g,!open);
    let seats=0;
    while(g.machinery.busy){
      const view=g.machinery.preview;
      assert.equal(view.closing,!open);
      g.step(0);
      if(view.tick===view.stop){
        seats++;
        checkGate(g,open);
      }
    }
    assert.equal(seats,1);
    checkGate(g,open);
    assert.deepEqual(tool,start);
    assert.ok(!g.owned.has('pickaxe'));
    const save=structuredClone(snapshot(g,seed,0,'hands'));
    const {game:r}=resumeWorld(seed,save);
    try{
      checkGate(r,open);
      assert.equal(r.machinery.devices.find(m=>m.id==='toolGate').extension,Number(open));
    }finally{r.dispose();}
  }
});

test('ladder jumps enter the tool room only with the door raised, across several rungs',()=>{
  for(const height of [181.8,182.5,184])for(const open of [false,true]){
    const {game:g}=resumeWorld(1479);
    try{
      const door=g.machinery.devices.find(m=>m.id==='toolGate');
      if(open)g.machinery.finish(g,door);
      g.player.setTranslation({x:151,y:179.1},true);
      for(let f=0;f<120 && g.player.translation().y<height;f++)g.step(0,{vertical:1});
      assert.ok(g.climbing);
      g.jump();
      for(let i=0;i<75;i++)g.step(-1);
      assert.equal(g.owned.has('pickaxe'),open,'jump from '+height);
    }finally{g.dispose();}
  }
});

test('the wall lever inherits a pulled cart in an older save',t=>{
  const seed=1479,old=new Game(seed,openWorld(seed,27).level);
  t.after(()=>old.dispose());
  const save=structuredClone(snapshot(old,seed,0,'hands'));
  save.version=27;
  save.machines=['rack'];
  const {game:g}=resumeWorld(seed,save);
  t.after(()=>g.dispose());
  assert.ok(!g.owned.has('pickaxe'));
  assert.ok(g.machinery.devices.find(m=>m.id==='toolGate').latched);
  assert.equal(g.cave.solid[149+182*g.cave.width],0);
  assert.ok(g.cave.solid[141+182*g.cave.width]);
});

test('Expedition hardware persists before taking the pickaxe and after a basic hook shot',t=>{
  const seed=1479,{game:g}=resumeWorld(seed);
  t.after(()=>g.dispose());
  g.owned.add('shovel');
  g.player.setTranslation({x:138.5,y:182.8},true);
  for(let i=0;i<12;i++)g.step(1);
  assert.ok(g.machinery.use(g));
  while(g.machinery.busy)g.step(0);
  g.owned.add('grapple');
  g.player.setTranslation({x:145,y:92.8},true);
  g.step(0);
  g.useGrapple({x:-1,y:0});
  for(let i=0;i<220;i++)g.step(0);
  const save=structuredClone(snapshot(g,seed,0,'shovel'));
  assert.deepEqual(save.machines,['toolGate','timber']);
  const {game:r}=resumeWorld(seed,save);
  t.after(()=>r.dispose());
  assert.equal(r.machinery.devices.find(m=>m.id==='timber').deck.y,92);
  r.player.setTranslation({x:146.5,y:182.81},true);r.step(0);
  assert.ok(r.owned.has('pickaxe'));
  const old=structuredClone(snapshot(r,seed,0,'pickaxe'));
  old.version=19;
  const length=openWorld(seed,19).level.layout.solid.length;
  for(const key of ['chart','solid','water','swamp','lava'])old[key]=old[key].slice(0,length);
  delete old.machines;
  const {game:migrated}=resumeWorld(seed,old);
  t.after(()=>migrated.dispose());
  assert.ok(migrated.owned.has('pickaxe'));
  assert.ok(migrated.machinery.devices.find(m=>m.id==='toolGate').latched);
});
