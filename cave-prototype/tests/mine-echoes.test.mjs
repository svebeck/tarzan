import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';
import {mapShell,mapMaw,mapAir} from '../src/survey.ts';
import {fossils,gazeFrames,mawPoses} from '../src/mine-echo-art.ts';
import {palette} from '../src/pixel-palette.ts';
await RAPIER.init();

function visit(t,seed=97,offset=768,x=83,y=121){
  const mine=new Goldshaft(seed);
  mine.offset=offset;
  const level=mine.level();
  level.spawn={x:x+.5,y:y+.81};
  level.startingGear.push('pickaxe');
  const game=new Game(seed,level);
  t.after(()=>game.dispose());
  const echoes=mine.echoes,sounds=[];
  echoes.onSound=(_,sound)=>sounds.push(sound);
  function run(n,dir=0){for(let i=0;i<n;i++)game.step(dir);}
  run(24);
  return {game,mine,echoes,sounds,run};
}

test('shells keep their tile size and the wider jaws open from a fixed crown',()=>{
  for(const rows of fossils.slice(0,2))assert.ok(rows.length===22 && rows.every(row=>row.length===22));
  for(const rows of mawPoses){
    assert.ok(rows.length===32 && rows.every(row=>row.length===44));
    assert.deepEqual(rows.slice(0,12),mawPoses[0].slice(0,12));
  }
});

test('the shell lights in place and the Sleeper uncovers a fixed iris',()=>{
  const mask=rows=>rows.join('').replace(/[^.]/g,'#');
  assert.equal(mask(fossils[0]),mask(fossils[1]));
  assert.notDeepEqual(fossils[0],fossils[1]);
  for(const rows of [...fossils,...gazeFrames]){
    for(const key of new Set(rows.join('')))assert.ok(key==='.' || palette[key],key);
  }
  const open=gazeFrames.at(-1).join('');
  assert.doesNotMatch(gazeFrames[0].join(''),/[YgywW]/);
  assert.match(open,/[YgywW]/);
  for(const frame of gazeFrames){
    assert.ok(frame.length===44 && frame.every(row=>row.length===104));
    const pixels=frame.join('');
    for(let i=0;i<pixels.length;i++){
      if(/[YgywW]/.test(pixels[i]))assert.equal(pixels[i],open[i]);
    }
  }
});

test('sites grow on exposed, mineable stone outside protected chambers',()=>{
  const count={maw:0,shell:0};
  for(const seed of [1479,3,7,532,593,1]){
    const mine=new Goldshaft(seed);
    mine.level();
    assert.equal(mine.echoes.sites.size,0);
    for(const offset of [512,768,1024]){
      mine.offset=offset;
      const {layout}=mine.level();
      for(const [i,s] of mine.echoes.sites){
        assert.ok(s.depth>=(s.kind==='shell'?520:720));
        assert.ok(layout.solid[i] && !mine.ore[i] && !mine.corruption.eyes.has(i));
        assert.ok(!mine.armour.has(i) && !mine.pools.reserved[i] && !mine.pools.protectedCells[i]);
        assert.ok(!mine.arenaTint(s.x,Math.floor(s.y)));
        if(s.kind==='maw')assert.ok(!layout.solid[i-w] && !layout.solid[i-2*w] && !layout.solid[i-3*w]);
        else assert.ok(!layout.solid[i-1] || !layout.solid[i+1]);
        count[s.kind]++;
      }
    }
  }
  assert.ok(count.maw>0 && count.shell>0);
});

test('a ceiling maw warns, hits once down its column, then rests',t=>{
  const {game,mine,echoes,run,sounds}=visit(t);
  const maw=echoes.strike.root;
  assert.equal(mine.mapped(83,maw.depth),mapMaw);
  run(35);
  assert.ok(echoes.gape>.7 && !echoes.strike.length);
  assert.deepEqual(sounds,['rattle']);
  assert.equal(game.hearts,3);
  run(21);
  assert.equal(game.hearts,2);
  assert.equal(game.lastDamage,'bite');
  assert.ok(echoes.strike.hit);
  run(65);
  assert.equal(game.hearts,2);
  assert.equal(echoes.strike.length,0);
  assert.deepEqual(sounds,['rattle','snap']);
});

test('stepping aside dodges the barb and a torch interrupts the wind-up',t=>{
  const dodge=visit(t);
  dodge.run(20,1);
  dodge.run(50);
  assert.ok(dodge.game.player.translation().x>84.2);
  assert.deepEqual(dodge.sounds,['rattle','snap']);
  assert.equal(dodge.game.hearts,3);
  const light=visit(t);
  assert.equal(light.game.torches.toggle(light.game),'Torch placed');
  light.run(110);
  assert.ok(!light.echoes.strike);
  assert.equal(light.game.hearts,3);
  assert.deepEqual(light.sounds,['rattle']);
  light.game.torches.toggle(light.game);
  light.run(1);
  assert.ok(light.echoes.strike && light.echoes.gape<.1);
});

test('a new barrier between the maw and the miner stops a strike',t=>{
  for(const barrier of ['solid','water','lava']){
    const {game,echoes}=visit(t);
    const p=game.player.translation();
    game.cave[barrier][83+123*w]=1;
    for(let i=0;i<80;i++){
      assert.equal(echoes.step(game,p,STEP),undefined);
      assert.ok(echoes.strike.length<=2);
    }
    assert.ok(!echoes.strike.hit);
  }
});

test('torchlight wakes a choir shell and reveals real deposits in distance order',t=>{
  const {game,echoes,run,sounds}=visit(t,3,512,159,146);
  assert.ok(echoes.shell && !echoes.lit);
  assert.equal(game.torches.toggle(game),'Torch placed');
  run(175);
  assert.ok(echoes.lit && echoes.notes.length>0 && echoes.notes.length<=12);
  for(const [i,n] of echoes.notes.entries()){
    assert.ok(game.goldshaft.ore[Math.floor(n.x)+Math.floor(n.y)*w]);
    if(i)assert.ok(n.delay>=echoes.notes[i-1].delay);
  }
  assert.equal(echoes.gaze,0);
  assert.deepEqual(sounds,['song','knock','knock','knock']);
  game.torches.toggle(game);
  run(1);
  assert.equal(echoes.notes.length,0);
});

test('removing the torch interrupts the reply and relighting starts a fresh sequence',t=>{
  const {game,echoes,run,sounds}=visit(t,3,512,159,146);
  game.torches.toggle(game);
  run(36);
  assert.deepEqual(sounds,['song','knock']);
  game.torches.toggle(game);
  run(75);
  assert.equal(echoes.song,0);
  assert.deepEqual(sounds,['song','knock']);
  game.torches.toggle(game);
  run(83);
  assert.deepEqual(sounds,['song','knock','song','knock','knock','knock']);
});

test('the Sleeper answers deep shells and mining the shell ends the vision permanently',t=>{
  const {game,mine,echoes,run,sounds}=visit(t,1479,1024,129,96);
  game.torches.toggle(game);
  run(177);
  assert.deepEqual(sounds,['song','knock','knock','knock','answer']);
  assert.equal(echoes.gaze,1);
  const s=echoes.shell,x=Math.floor(s.x),y=Math.floor(s.y),i=x+y*w;
  assert.equal(mine.mapped(x,s.depth),mapShell);
  for(let n=0;n<3 && game.cave.solid[i];n++){
    assert.ok(game.dig(x,y,'pickaxe',{x:0,y:-1},true));
    if(game.cave.solid[i])run(12);
  }
  assert.equal(echoes.gaze,0);
  assert.equal(mine.mapped(x,s.depth),mapAir);
  assert.equal(mine.looseOre.filter(d=>d.gold===30).length,1);
  const keys=()=>[...echoes.sites.keys()].sort((a,b)=>a-b);
  const before=keys();
  mine.shift(game.cave,1088);
  mine.shift(game.cave,1024);
  assert.deepEqual(keys(),before);
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  loaded.level(save);
  assert.ok(!loaded.echoes.sites.has(i));
  delete save.echoesFrom;
  const legacy=new Goldshaft(mine.seed,save,mine.cuts);
  legacy.level(save);
  for(const site of legacy.echoes.sites.values())assert.ok(site.depth>save.best);
});
