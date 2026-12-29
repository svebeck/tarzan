import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {storyChapter,atStoryPortal} from '../src/story.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {Game} from '../src/game.ts';

await RAPIER.init();

function run(t,id,carry){
  const gear=carry ? debugMaps().find(m=>m.id===id).gear : [];
  const chapter=storyChapter(id,gear);
  const g=new Game(undefined,chapter.level);
  t.after(()=>g.dispose());
  const p=()=>g.player.translation();
  function until(label,done,axis=0,input={},fight=false){
    for(let i=0;i<500 && !done() && !g.dead && !g.respawns;i++){
      if(fight && !g.digCooldown)g.strikeMonster({x:axis,y:0},'pickaxe',true);
      g.step(axis,input);
    }
    const {x,y}=p();
    assert.ok(done() && !g.dead && !g.respawns,label+' at '+x+','+y);
  }
  const walk=(x,dir=1)=>until('walk '+x,()=>dir*(p().x-x)>=0,dir,{},true);
  const up=y=>until('up '+y,()=>p().y>y+.87,0,{vertical:1});
  const jump=x=>{until('settle',()=>g.grounded);g.jump();until('jump '+x,()=>p().x>=x,1);};
  function finish(){
    until('portal',()=>atStoryPortal(chapter,p()),1,{},true);
    assert.ok(!g.trailLocked);
  }
  return {g,p,until,walk,up,jump,finish};
}

for(const carry of [false,true]){
  const mode=carry?'campaign gear':'local gear';
  test('Wolfroot Den from spawn with '+mode,t=>{
    const {g,p,until,walk,jump,finish}=run(t,31,carry);
    walk(44.2);
    assert.ok(g.owned.has('grapple') && !g.hasKey);
    g.useGrapple({x:0,y:1});
    until('key',()=>g.hasKey,0,{grappleReel:1});
    assert.ok(g.grapple.attached);
    g.useGrapple({x:0,y:1});
    walk(68.25);
    jump(72.5);until('first stump',()=>g.grounded);
    assert.ok(p().y>22);
    walk(75.25);
    jump(79.5);until('second stump',()=>g.grounded);
    assert.ok(p().y>21);
    walk(82.4);
    jump(86.7);
    finish();
    assert.ok(g.keyDoor.unlocked);
  });

  test('Bandit Lookout from spawn with '+mode,t=>{
    const {g,p,until,walk,up,jump,finish}=run(t,32,carry);
    walk(21);
    up(33);
    walk(41);
    assert.ok(g.owned.has('drill'));
    until('breach',()=>p().x>46,1,{drill:true,drillAim:{x:1,y:0}});
    walk(48);
    up(36);
    walk(56.5);
    if(carry){
      walk(58.5);
      until('fall to yard',()=>p().y<31);
      walk(48.5,-1);
      up(36);
      walk(56.5);
    }
    jump(60.4);
    walk(65);
    up(42);
    walk(55.45,-1);
    up(48);
    walk(61.5);
    const gate=g.machinery.devices[0];
    const gateCells=()=>Array.from({length:8},(_,i)=>g.cave.solid[88+i%2+(26+Math.floor(i/2))*g.cave.width]);
    assert.ok(gateCells().every(Boolean));
    assert.ok(!gate.used && g.machinery.use(g));
    until('gate',()=>gate.latched && !g.machinery.busy);
    assert.ok(gateCells().every(cell=>cell===0));
    until('escape',()=>!!g.zipline,1,{vertical:1});
    until('landing',()=>!g.zipline && g.grounded,1);
    finish();
  });
}

test('a missed jump in Wolfroot Den has a ladder back to each landing',t=>{
  const {g,p,walk,until}=run(t,31,true);
  walk(44);
  for(const [gap,landing,height] of [[70,73,22],[77,80,21],[84,87,22]]){
    walk(gap);
    until('enter brook',()=>g.inWater);
    until('climb out',()=>p().y>height+.87,1,{vertical:1,swim:true});
    walk(landing);
  }
});
