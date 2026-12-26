import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {Material as M} from '../src/generator.ts';
import {openWorld} from '../src/open-world.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {ammoBundle,capacity} from '../src/upgrades.ts';
import {supplies} from '../src/secret-rooms.ts';
await R.init();

const seed=1479;
function visit(t,x,y,gear=[],ammo){
  const {level}=openWorld(seed);
  level.spawn={x,y:y+.8};
  level.startingGear=gear;
  level.startingAmmo=ammo;
  const g=new Game(seed,level);
  t.after(()=>g.dispose());
  for(let i=0;i<6;i++)g.step(0);
  return g;
}
function restore(t,g){
  const saved=structuredClone(snapshot(g,seed,0,'hands'));
  const copy=resumeWorld(seed,saved).game;
  t.after(()=>copy.dispose());
  return copy;
}

test('the first stair landing awards Wall Jump and it survives reload',t=>{
  const g=visit(t,265,99);
  assert.ok(!g.expedition.relics.has('wallJump'));
  for(let i=0;i<22;i++)g.step(-1);
  assert.equal(g.expedition.newReward?.id,'wallJump');
  assert.ok(restore(t,g).expedition.relics.has('wallJump'));
});

test('a normal spin jump and Use cannot open a kick plate',t=>{
  const g=visit(t,288,79,['spin','jet']);
  g.jump();
  for(let i=0;i<65;i++){
    if(i===31)g.jump();
    g.step(-1);
    if(i>10)assert.equal(g.jumped,false);
    assert.equal(g.machinery.use(g),false);
  }
  assert.deepEqual(g.machinery.savedDevices,[]);
});

test('pushing back into the same wall cannot chain jumps',t=>{
  const g=visit(t,501,81,['spin']);
  g.expedition.relics.add('wallJump');
  g.jump();
  let jumps=0,returned=false;
  for(let i=0;i<110;i++){
    if(i>10 && g.player.translation().x>503.55){
      if(jumps===2) returned=true;
      g.jump();
    }
    g.step(1);
    if(g.jumped)jumps++;
    while(g.machinery.busy)g.step(0);
    if(i>10 && g.grounded)break;
  }
  assert.ok(returned);
  assert.equal(jumps,2);
});

test('existing expeditions gain sealed rooms without losing a mined passage',t=>{
  const {level}=openWorld(seed,32);
  const old=new Game(seed,level);
  t.after(()=>old.dispose());
  const save=structuredClone(snapshot(old,seed,0,'hands'));
  save.version=32;
  const width=old.cave.width,dug=save.solid.findIndex((m,i)=>i>100*width && m===M.Stone);
  save.solid[dug]=M.Air;
  const g=resumeWorld(seed,save).game;
  t.after(()=>g.dispose());
  assert.equal(g.cave.solid[dug],M.Air);
  for(const [x,y] of [[243,123],[289,83],[499,89]]){
    assert.equal(g.cave.solid[x+y*width],M.Bedrock);
    assert.equal(g.cave.solid[x-1+y*width],M.Air);
    assert.equal(g.cave.solid[x+1+y*width],M.Air);
  }
});

for(const [id,x,y,dir,heart,item,count] of [
  ['cryptLoft',288,79,-1,'heart11','crypt-bombs',1],
  ['iceSpire',501,81,1,'heart12','spire-arrows',3]
])test(id+' opens on a wall jump, rewards the climb and allows a safe return',t=>{
  const g=visit(t,x,y,['spin','bow','bombs']),e=g.expedition;
  e.relics.add('wallJump');
  let axis=dir,kicks=0;
  const left=id==='cryptLoft'?285:500;
  g.jump();
  for(let i=0;i<300 && !e.relics.has(heart);i++){
    const p=g.player.translation();
    if(i>10 && kicks<count && Math.abs(p.x-(axis>0?left+4:left))<.41)g.jump();
    g.step(axis);
    if(i && g.jumped){axis=-axis;kicks++;}
    for(let n=0;g.machinery.busy && n<180;n++)g.step(0);
  }
  assert.equal(kicks,count);
  assert.deepEqual(g.machinery.savedDevices,[id]);
  assert.ok(e.relics.has(heart));
  assert.ok(e.purse.taken.has(item));
  for(let i=0;i<140;i++){
    const p=g.player.translation();
    g.step((p.x-left-2)*dir<0?dir:0);
    if(p.y<y+1 && g.grounded)break;
  }
  assert.ok(g.grounded && g.player.translation().y<y+1);
  assert.equal(g.hearts,4);
  assert.equal(g.respawns,0);
  const copy=restore(t,g);
  assert.ok(copy.expedition.relics.has(heart));
  assert.ok(copy.expedition.purse.taken.has(item));
  assert.deepEqual(copy.ammo,g.ammo);
  assert.deepEqual(copy.machinery.savedDevices,[id]);
});

test('the mine lever opens the shutter from the ladder side',t=>{
  const g=visit(t,235,125,['bombs']);
  for(let i=0;i<80 && g.player.translation().x<239.2;i++)g.step(1);
  for(let i=0;i<12;i++)g.step(0);
  assert.ok(g.machinery.use(g));
  for(let i=0;i<200;i++)g.step(0);
  assert.deepEqual(g.machinery.savedDevices,['hoistStore']);
  for(let i=0;i<100;i++)g.step(1);
  assert.equal(g.ammo.bombs,5);
  assert.ok(g.expedition.purse.taken.has('hoist-store'));
});

test('the drill cache has room to bore in and walk out again',t=>{
  const g=visit(t,395.6,86,['drill','bow','bombs']);
  for(let i=0;i<260 && g.player.translation().x<406;i++)g.step(1,{drill:g.player.translation().x<401,drillAim:{x:1,y:0}});
  assert.deepEqual(g.ammo,{bow:14,bombs:5});
  assert.ok(g.expedition.purse.taken.has('deep-vein'));
  for(let i=0;i<160 && g.player.translation().x>396;i++)g.step(-1);
  assert.ok(g.grounded && g.player.translation().y>86 && g.player.translation().x<397);
});

test('secret ammo waits for its weapon, independently of gold',t=>{
  const g=visit(t,194,40);
  for(let i=0;i<22;i++)g.step(1);
  assert.ok(g.expedition.purse.taken.has('silver-seam'));
  assert.ok(!g.expedition.purse.taken.has('seam-arrows'));
  assert.deepEqual(g.maxAmmo,capacity);
});

for(const {x,y,id,kind} of supplies)test(id+' adds five permanent slots once, even at full ammo',t=>{
  const g=visit(t,x,y,[kind],capacity);
  const max=capacity[kind]+5;
  assert.ok(g.expedition.purse.taken.has(id));
  assert.deepEqual(g.maxAmmo,{...capacity,[kind]:max});
  assert.equal(g.ammo[kind],capacity[kind]+ammoBundle[kind]);
  const copy=restore(t,g);
  assert.deepEqual(copy.maxAmmo,g.maxAmmo);
  assert.deepEqual(copy.ammo,g.ammo);
  // Ordinary drops can fill the new slots but never expand them.
  g.rewards.random=()=>0;
  const p=g.player.translation();
  const enemy={kind:'cactus',center:p};
  g.ammo[kind]=max-1;
  g.rewards.defeat(g,enemy);
  assert.equal(g.rewards.drops[0]?.ammo,kind);
  for(let i=0;i<60;i++)g.rewards.step(g,p,1/60);
  assert.equal(g.ammo[kind],max);
  assert.equal(g.maxAmmo[kind],max);
  g.rewards.defeat(g,enemy);
  assert.equal(g.rewards.drops.length,0);
});

test('previously claimed secret bundles stack independently on restore',t=>{
  const g=visit(t,265,99,['bow','bombs']);
  const save=structuredClone(snapshot(g,seed,0,'hands'));
  save.purse.taken=supplies.map(s=>s.id);
  save.ammo={bow:99,bombs:99};
  const copy=resumeWorld(seed,save).game;
  t.after(()=>copy.dispose());
  assert.deepEqual(copy.maxAmmo,{bow:45,bombs:25});
  assert.deepEqual(copy.ammo,copy.maxAmmo);
  assert.deepEqual(g.maxAmmo,{bow:30,bombs:10});
});

test('mining around the three shutters cannot bypass their controls',()=>{
  for(const seed of [1479,42,8091]){
    const {solid,width}=openWorld(seed).level.layout;
    for(const [x,y] of [[249,123],[293,83],[495,89]]){
      // Assume every tile except bedrock can be dug, even with late gear.
      const seen=new Set([x+y*width]);
      for(const i of seen){
        assert.ok(seen.size<80,'unsealed chamber at '+x);
        for(const n of [i-1,i+1,i-width,i+width])if(solid[n]!==M.Bedrock)seen.add(n);
      }
    }
  }
});
