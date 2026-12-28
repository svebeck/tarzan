import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {guardianTrial} from '../src/centipede-trial.ts';
import {BossIntroductions} from '../src/boss-intro.ts';
import {defeatGuardian,defeatLocksmith} from './defeat-guardian.mjs';
import {finishBoss} from './finish-boss.mjs';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';

await RAPIER.init();

test('the Locksmith commits each drop and recalls his low key above a crouch',t=>{
  const {game:g}=guardianTrial(1479,'locksmith');
  t.after(()=>g.dispose());
  g.step(0);
  const m=g.activeBoss,b=m.guardian;
  for(const phase of [1,2]){
    b.reset();
    m.hearts=m.rules.hearts/phase;
    let marks=0,casts=0,recalls=0,target=m.x-6;
    for(let i=0;i<1100;i++){
      const before=b.phase;
      b.step(m,1/60,target);
      const key=b.shots[0];
      if(b.phase==='mark' && b.cue){
        marks++;
        assert.equal(key.x,target);
        target+=1;
      }
      if(b.phase==='drop')assert.equal(key.x,target-1);
      if(b.phase==='cast' && before==='draw'){
        casts++;
        assert.ok(!b.contact(m,key.x,m.y+1,m.y+2.6));
        assert.equal(b.contact(m,key.x,m.y,m.y+1.6).cause,'vaultKey');
      }
      if(b.phase==='recall' && before==='turn'){
        recalls++;
        assert.ok(!b.contact(m,key.x,m.y,m.y+1.25));
        assert.equal(b.contact(m,key.x,m.y,m.y+1.6).cause,'vaultKey');
      }
      if(b.open && recalls)break;
    }
    assert.deepEqual([marks,casts,recalls],[3,1,1]);
  }
});

test('the gallery can be beaten with a pickaxe and saves the unclaimed key after the finale',t=>{
  const {game:g}=guardianTrial(1479,'locksmith');
  t.after(()=>g.dispose());
  g.step(0);
  const m=g.activeBoss;
  defeatLocksmith(g,(_,axis,input)=>g.step(axis,input));
  assert.equal(m.hearts,0);
  assert.equal(g.hearts,3);
  assert.ok(g.simulationTime>=30 && g.simulationTime<90);
  assert.ok(g.bossEnding && !g.expedition.available('key'));
  finishBoss(g);
  assert.ok(g.expedition.available('key'));
  const save=snapshot(g,1479,g.simulationTime,'pickaxe');
  save.answered=[1,3];
  const {game:back}=resumeWorld(1479,save);
  t.after(()=>back.dispose());
  assert.equal(back.monsters.find(a=>a.guardian?.kind==='locksmith').hearts,0);
  assert.ok(back.expedition.available('key'));
  assert.deepEqual(snapshot(back,1479,0,'pickaxe').answered,[1,3]);
});

test('the exposed venom gland follows the jaw and closes after recovery',t=>{
  const {game:g}=guardianTrial(1479,'orchid');
  t.after(()=>g.dispose());
  g.step(0);
  const m=g.activeBoss,b=m.guardian;
  for(let i=0;i<260 && !b.open;i++)g.step(0);
  assert.ok(b.open);
  const high=m.damageCenter.y;
  for(let i=0;i<18;i++)g.step(0);
  assert.ok(m.damageCenter.y<high-1);
  const point=new RAPIER.Ball(.03);
  for(const direction of [-1,1]){
    m.facing=direction;
    assert.ok(m.touches(point,{x:m.x+.76*direction,y:m.y+1.05}));
    assert.ok(!m.touches(point,{x:m.x-.76*direction,y:m.y+1.05}));
  }
  const full=m.hearts;
  m.hit(1,'pickaxe');
  assert.ok(m.hearts<full);
  const wounded=m.hearts;
  for(let i=0;i<220 && b.open;i++)g.step(0);
  assert.ok(!b.open && m.ready);
  m.hit(1,'pickaxe');
  assert.equal(m.hearts,wounded);
});

test('Bellwing rings three times, sweeps both banks and doubles the flyby at half health',t=>{
  const {game:g}=guardianTrial(1479,'bellwing');
  t.after(()=>g.dispose());
  g.step(0);
  const m=g.activeBoss,b=m.guardian;
  const {x,y}=m.spawnPoint;
  for(const passes of [1,2]){
    b.reset();
    m.hearts=m.rules.hearts/passes;
    let tolls=0,dives=0,hits=0;
    const swept=new Set(),crests=new Set();
    for(let i=0;i<1300;i++){
      const before=b.phase;
      b.step(m,1/60,x-5);
      if(b.cue==='toll')tolls++;
      for(const s of b.shots){
        if(s.x<x-7 && s.y>1)crests.add('west');
        if(s.x>x+6.6 && s.y>2)crests.add('east');
      }
      if(b.phase==='swoop'){
        if(before!=='swoop')dives++;
        for(const [dx,h] of [[-8,1],[-4,0],[5.9,1.5]]){
          if(Math.abs(m.x-x-dx)>.12 || swept.has(dx))continue;
          assert.equal(b.contact(m,x+dx,y+h,y+h+1.25),undefined);
          swept.add(dx);
        }
        if(m.x<=x-8 && hits<dives){
          hits++;
          assert.ok(b.contact(m,x-8,y+1,y+2.6));
          assert.equal(b.contact(m,x-8,y+1,y+2.6),undefined);
        }
      }
      if(dives && b.open)break;
    }
    assert.equal(crests.size,2);
    assert.equal(tolls,3);
    assert.equal(swept.size,3);
    assert.equal(dives,passes);
    assert.equal(hits,passes);
    assert.ok(b.open);
  }
});

for(const [kind,id,name] of [['scarab','pharaoh','The Sun Scarab'],['orchid','serpent','The Orchid Viper'],['bellwing','yeti','The Bellwing'],['locksmith','wizard','The Royal Locksmith']]){
  test(kind+' deflects early hits and clears attacks when the player retreats',t=>{
    const {game:g}=guardianTrial(1479,kind);
    t.after(()=>g.dispose());
    g.step(0);
    const m=g.activeBoss,b=m.guardian;
    assert.equal(new BossIntroductions().begin(g).name,name);
    assert.ok(m.hit(1,'pickaxe') && m.blockFlash);
    assert.equal(m.hearts,m.rules.hearts);
    for(let i=0;i<200 && !b.shots.length;i++)g.step(0);
    assert.ok(b.shots.length);
    g.expedition.leave(g);
    assert.equal(b.shots.length,0);
    assert.equal(m.x,m.spawnPoint.x);
    assert.equal(m.y,m.spawnPoint.y);
    assert.equal(b.active,false);
  });

  if(kind==='bellwing'||kind==='locksmith')continue; // Covered by the connected routes in open-progression.
  test(kind+' has two attack patterns, then awards the existing seal and saves it',t=>{
    const {game:g}=guardianTrial(1479,kind);
    t.after(()=>g.dispose());
    const phases=defeatGuardian(g,kind,(axis,input)=>g.step(axis,input));
    assert.ok(phases.has('rest') && phases.has(kind==='scarab'?'pulse':'spit'));
    assert.ok(phases.has(kind==='scarab'?'rush':'snap'));
    assert.ok(g.simulationTime>=30 && g.simulationTime<90);
    assert.equal(g.respawns,0);
    assert.ok(g.bossEnding && !g.expedition.won.has(id));
    finishBoss(g);
    assert.ok(g.expedition.won.has(id));
    const {game:back}=resumeWorld(1479,snapshot(g,1479,g.simulationTime,'pickaxe'));
    t.after(()=>back.dispose());
    assert.equal(back.expedition.sealCount,1);
    assert.equal(back.monsters.find(m=>m.boss===id).hearts,0);
    assert.ok(back.expedition.won.has(id));
  });
}
