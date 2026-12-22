import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {storyChapter,atStoryPortal,completeStoryMap,readStorySave,newStorySave} from '../src/story.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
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
