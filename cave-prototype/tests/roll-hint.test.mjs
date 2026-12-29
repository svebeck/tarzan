import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {RollHint} from '../src/roll-hint.ts';
import {vaultTakeoffs} from '../src/cave-trials.ts';
import {Game} from '../src/game.ts';
import {storyChapter} from '../src/story.ts';
import {debugMaps} from '../src/debug-maps.ts';

await RAPIER.init();

test('walking up to the Ember Vault jump shows one thought and rolling dismisses it',t=>{
  const g=new Game(1479,storyChapter(102,['roll']).level);
  t.after(()=>g.dispose());
  const hint=new RollHint();
  const shown=()=>hint.update(g,g.player.translation(),g.simulationTime,true);
  let first;
  for(let i=0;i<180 && g.player.translation().x<19.5;i++){
    g.step(1);
    if(shown())first??=g.player.translation().x;
  }
  assert.ok(first>14 && first<17);
  assert.ok(shown());
  g.requestStance('roll');
  g.step(0);
  assert.ok(g.rolling);
  assert.equal(shown(),false);
  g.requestStance('stand');
  g.step(0);
  assert.equal(shown(),false);
});

test('both runway directions use the actual Story markers and rearm after leaving',()=>{
  let checked=0;
  for(const {id,gear,name} of debugMaps()){
    const level=storyChapter(id,gear).level;
    const course=level.course ?? level.desert?.jumps;
    const markers=level.trial?.kind==='vault' ? vaultTakeoffs : course;
    if(!markers)continue;
    const hint=new RollHint();
    const g={course,trial:level.trial,owned:new Set(gear),grounded:true,footOffset:.81,hasKey:true};
    for(const [i,m] of markers.entries()){
      checked++;
      g.landings=course ? i : 0;
      const at=(distance,time,enabled=true,height=0)=>hint.update(g,{
        x:m.takeoff-distance*m.direction,y:m.top+.81+height
      },time,enabled);
      assert.equal(at(3,0,false),false,name);
      assert.equal(at(3,1,true,-4),false,name);
      assert.equal(at(-3,2),false,name);
      assert.equal(at(4,3),true,name);
      assert.equal(at(0,4),true,name);
      assert.equal(at(0,6),false,name);
      assert.equal(at(9,7),false,name);
      assert.equal(at(2,8),true,name);
      if(course){
        g.landings++;
        assert.equal(at(2,8.1),false,name);
      }
    }
  }
  assert.ok(checked>=27);
});

test('wait for the ball, a free speech bubble and solid ground',()=>{
  const hint=new RollHint(),p={x:19,y:31.81};
  const g={owned:new Set(),grounded:true,footOffset:.81,trial:{kind:'vault'},landings:0};
  assert.equal(hint.update(g,p,0,true),false);
  g.owned.add('roll');
  for(const flag of ['rolling','climbing','inWater','dead']){
    g[flag]=true;
    assert.equal(hint.update(g,p,1,true),false);
    g[flag]=false;
  }
  g.grounded=false;
  assert.equal(hint.update(g,p,2,true),false);
  g.grounded=true;
  assert.equal(hint.update(g,p,3,false),false);
  assert.ok(hint.update(g,p,6,true));
});
