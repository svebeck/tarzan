import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {guardianTrial} from '../src/centipede-trial.ts';
import {BossIntroductions} from '../src/boss-intro.ts';

await RAPIER.init();

for(const dodge of [true,false]){
  test('vault sentries alternate charge, bell and high thrust against '+(dodge?'a dodging':'a stationary')+' player',t=>{
    const {game:g}=guardianTrial(1479,'sentries');
    t.after(()=>g.dispose());
    const [lance,bell]=g.expedition.abyss.guards;
    const moves=[],damage=[];
    const king=g.king;
    const director=new BossIntroductions();
    for(let i=0;i<720 && !g.dead;i++){
      const hp=g.hearts;
      const x=g.player.translation().x;
      const wave=bell.slam;
      const gap=Math.abs(x-wave.origin)-wave.radius;
      if(dodge && g.grounded && (lance.charging && lance.attackTime>.85 && lance.attackTime<1 ||
        wave.radius>=0 && gap>1.8 && gap<2.8))g.jump();
      g.step(0,{vertical:dodge && lance.attackTime!==null && !lance.charging?-1:0});
      if(!i)assert.equal(director.begin(g).name,'The Vault Sentries');
      assert.ok(lance.attackTime===null || bell.attackTime===null);
      for(const m of [lance,bell])if(m.attackTime===0){
        assert.ok(Math.abs(m.x-x)<5.2,'walk into the portrait view before attacking');
        moves.push(m===bell?'bell':m.charging?'charge':'thrust');
      }
      if(g.hearts<hp)damage.push(moves.at(-1));
      assert.equal(king.hearts,king.rules.hearts);
      assert.equal(king.slam.radius,-1);
    }
    assert.deepEqual(moves,['charge','bell','thrust']);
    assert.deepEqual(damage,dodge?[]:moves);
  });
}

test('retreat stops the bell wave and restores the lancer’s first turn',t=>{
  const {game:g}=guardianTrial(1479,'sentries');
  t.after(()=>g.dispose());
  const [lance,bell]=g.expedition.abyss.guards;
  for(let i=0;i<500 && bell.slam.radius<1;i++)g.step(0);
  assert.ok(bell.slam.radius>=1);
  g.player.setTranslation({x:317,y:13.8},true);
  g.step(0);
  assert.equal(bell.slam.radius,-1);
  assert.ok(!g.activeBoss);
  g.player.setTranslation({x:323,y:13.8},true);
  for(let i=0;i<50;i++)g.step(0);
  assert.ok(lance.charging && bell.attackTime===null);
});
