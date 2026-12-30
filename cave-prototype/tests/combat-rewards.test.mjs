import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game,STEP} from '../src/game.ts';
import {Material,WIDTH,HEIGHT} from '../src/cave.ts';
import {patrol} from '../src/enemy-catalog.ts';
import {lifeChance} from '../src/combat-rewards.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';

await RAPIER.init();

function room(t,count=1){
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Bedrock,0,WIDTH*4);
  const g=new Game(1,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x:10,y:4.81},crates:[],pickups:[],startingGear:['pickaxe'],
    patrols:Array.from({length:count},(_,i)=>patrol('caveHopper',11.4+i*3,4))
  });
  t.after(()=>g.dispose());
  return g;
}

function kill(g,m){
  m.hearts=1;
  assert.ok(g.damageMonster(m,1,'pickaxe'));
  assert.equal(m.hearts,0);
}

test('health drops use four tiers and exclude bosses and summons',()=>{
  for(const [kind,chance] of [['bat',.1],['caveHopper',.1],['swordsman',.2],['troll',.35],['knight',.5]])
    assert.equal(lifeChance({kind}),chance);
  assert.equal(lifeChance({kind:'mummy',summoned:true}),0);
  assert.equal(lifeChance({kind:'knight',bossId:'king'}),0);
});

test('a boss burst fans out, then heals two hearts without increasing capacity',t=>{
  const g=room(t,0),p=g.player.translation(),loot=g.rewards;
  g.hearts=1;
  const slots=[];
  loot.onHeal=(_p,slot,permanent)=>{assert.ok(!permanent);slots.push(slot);};
  loot.bossBurst(p,false);
  for(let n=0;n<24;n++)loot.step(g,p,STEP);
  assert.equal(loot.drops.length,4);
  assert.ok(loot.drops[0].x<p.x-1 && loot.drops[3].x>p.x+1);
  for(let n=0;n<100;n++)loot.step(g,p,STEP);
  assert.deepEqual(slots,[1,1,2,2]);
  assert.equal(g.hearts,3);
  assert.equal(g.maxHearts,3);
  assert.equal(loot.drops.length,0);
});

test('full health skips the roll, below half doubles it and a third critical kill guarantees a drop',t=>{
  const g=room(t,6),loot=g.rewards;
  let rolls=0;
  loot.random=()=>{rolls++;return .15;};
  kill(g,g.monsters[0]);
  assert.equal(rolls,0);
  g.hearts=1.5;
  kill(g,g.monsters[1]);
  assert.equal(loot.drops.length,0);
  g.hearts=1;
  kill(g,g.monsters[2]);
  assert.equal(loot.drops.length,1);
  loot.random=()=>.999;
  kill(g,g.monsters[3]);
  kill(g,g.monsters[4]);
  assert.equal(loot.drops.length,1);
  kill(g,g.monsters[5]);
  assert.equal(loot.drops.length,2);
});

test('an actual hit releases one half-heart, flies to the right slot and leaves the Story kill intact',t=>{
  const g=room(t);
  g.hearts=2.5;
  const slots=[];
  g.rewards.onHeal=(_,slot)=>slots.push(slot);
  g.rewards.random=()=>0;
  g.step(0);
  assert.ok(g.strikeMonster({x:1,y:0},'pickaxe',true));
  assert.equal(g.rewards.drops.length,1);
  for(let i=0;i<60;i++)g.step(0);
  assert.deepEqual(slots,[2]);
  assert.equal(g.hearts,3);
  assert.equal(g.rewards.drops.length,0);
  g.frame+=181/STEP;
  g.rewards.step(g,{x:65,y:4},STEP);
  assert.equal(g.monster.hearts,0);
});

test('a heart bounces, respects a wall, then homes after digging an opening',t=>{
  const g=room(t);
  g.hearts=1;
  g.rewards.random=()=>0;
  g.monster.x=12.2;
  for(let y=4;y<8;y++)g.cave.change(11,y,Material.Stone);
  kill(g,g.monster);
  for(let i=0;i<75;i++)g.step(0);
  const [heart]=g.rewards.drops;
  assert.ok(heart.bounced && heart.y>=4 && heart.y<4.5);
  assert.equal(g.hearts,1);
  for(let y=4;y<8;y++)g.cave.change(11,y,Material.Air);
  for(let i=0;i<30;i++)g.step(0);
  assert.equal(g.hearts,1.5);
  assert.equal(g.rewards.drops.length,0);
});

test('defeated Expedition elites stay cleared at camp, after death and on Continue',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const elites=g.monsters.filter(m=>m.eliteId);
  assert.equal(elites.length,3);
  const [west,east]=elites.filter(m=>m.kind==='knight');
  const fiend=elites.find(m=>m.kind==='vaultFiend');
  kill(g,west);
  kill(g,fiend);
  g.resetPatrols({x:100,y:180});
  g.resetPatrols();
  assert.equal(west.hearts+fiend.hearts,0);
  const {game:continued}=resumeWorld(1479,structuredClone(snapshot(g,1479,0,'hands')));
  t.after(()=>continued.dispose());
  for(const enemy of continued.monsters.filter(m=>m.eliteId)){
    assert.equal(enemy.hearts,enemy.eliteId===east.eliteId ? east.rules.hearts : 0);
  }
});

test('Expedition torch drops are collectible at full health and stop at pack capacity',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const e=g.expedition,loot=g.rewards;
  const [a,b,c]=g.monsters.filter(m=>m.kind==='troll' && !m.bossId);
  e.torchStock=5;
  loot.random=()=>.2;
  kill(g,a);
  assert.equal(loot.drops.length,0);
  loot.random=()=>.19;
  kill(g,b);
  assert.equal(loot.drops[0]?.torch,true);
  assert.equal(e.torchStock,5);
  const origin={...b.center};
  for(let i=0;i<80;i++)loot.step(g,origin,STEP);
  assert.equal(e.torchStock,6);
  assert.equal(g.hearts,g.maxHearts);
  kill(g,c);
  assert.equal(loot.drops.length,0);
});

test('Expedition wildlife waits three minutes and stays dead near its home or on camera',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const bat=g.monsters.find(m=>m.kind==='bat'),troll=g.monsters.find(m=>m.kind==='troll');
  const far={x:-100,y:0};
  kill(g,bat);
  kill(g,troll);
  g.frame+=179/STEP;
  g.rewards.step(g,far,STEP);
  assert.equal(bat.hearts,0);
  g.frame+=1/STEP;
  g.rewards.step(g,bat.spawnPoint,STEP);
  assert.equal(bat.hearts,0);
  g.rewards.inView=()=>true;
  g.rewards.step(g,far,STEP);
  assert.equal(bat.hearts,0);
  g.rewards.inView=()=>false;
  g.rewards.step(g,far,STEP);
  assert.equal(bat.hearts,bat.rules.hearts);
  assert.equal(bat.ceiling.phase,'rest');
  assert.equal(troll.hearts,0);
  g.resetPatrols(troll.spawnPoint);
  assert.equal(troll.hearts,0);
  g.rewards.step(g,far,STEP);
  assert.equal(troll.hearts,troll.rules.hearts);
});
