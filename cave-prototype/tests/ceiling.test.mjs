import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, Material, WIDTH, HEIGHT } from '../src/cave.ts';
import { sandboxRoosts } from '../src/ceiling.ts';
import { Game } from '../src/game.ts';
import { STORY_ORDER, storyChapter, emberdeepLevel } from '../src/story.ts';

await RAPIER.init();

function chamber(t,kind,wall=false) {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Bedrock,0,WIDTH*4);
  solid.fill(Material.Stone,WIDTH*11,WIDTH*12);
  if(wall) for(let y=4;y<11;y++) solid[15+y*WIDTH]=Material.Stone;
  const game=new Game(undefined,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x:8.5,y:4.81},crates:[],pickups:[],startingGear:['pickaxe'],roosts:[{kind,x:16.5,roof:11}]
  });
  t.after(()=>game.dispose());
  const move=x=>{
    game.player.setTranslation({x,y:4.81},true);
    game.player.setLinvel({x:0,y:0},true);
  };
  const tick=n=>{for(let i=0;i<n;i++) game.step(0);};
  tick(30);
  const enemy=game.monster;
  assert.equal(enemy.ceiling.phase,'rest');
  assert.equal(enemy.y,10);
  return {game,enemy,move,tick};
}

test('bats unfold, bite once on a dive and return to the roof',t=>{
  const {game,enemy,move,tick}=chamber(t,'bat');
  move(13.5);
  tick(10);
  assert.equal(enemy.ceiling.phase,'wake');
  assert.equal(enemy.y,10);
  tick(30);
  assert.equal(enemy.ceiling.phase,'dive');
  assert.ok(enemy.y<10);
  tick(80);
  assert.equal(game.hearts,2);
  assert.equal(game.lastDamage,'bite');
  assert.equal(enemy.ceiling.phase,'rest');
  assert.equal(enemy.y,10);
  assert.equal(enemy.x,16.5);
});

test('the warning locks the bat onto the original position, even during windup',t=>{
  const {game,enemy,move,tick}=chamber(t,'bat');
  move(13.5);
  tick(1);
  assert.equal(enemy.ceiling.launched,true);
  assert.equal(enemy.ceiling.phase,'wake');
  const aim=game.player.translation();
  move(19.5);
  for(let i=0;i<100 && enemy.ceiling.phase!=='return';i++){
    tick(1);
    assert.equal(enemy.ceiling.launched,false);
    assert.equal(enemy.facing,-1);
  }
  assert.equal(enemy.ceiling.phase,'return');
  assert.equal(enemy.x,aim.x);
  assert.ok(Math.abs(enemy.center.y-aim.y)<.15);
  assert.equal(game.hearts,3);

  // The next warning should take a fresh snapshot on the opposite side.
  for(let i=0;i<240 && !enemy.ceiling.launched;i++)tick(1);
  assert.equal(enemy.ceiling.launched,true);
  assert.equal(enemy.facing,1);
  tick(85);
  assert.equal(game.lastDamage,'bite');
});

test('sidestepping a committed dive avoids the bite',t=>{
  const {game,move,tick}=chamber(t,'bat');
  move(13.5);
  tick(26);
  move(17);
  tick(80);
  assert.equal(game.hearts,3);
});

test('an upward pickaxe hit can knock a diving bat out of the air',t=>{
  const {game,enemy,move,tick}=chamber(t,'bat');
  move(16.5);
  for(let i=0;i<60 && enemy.hearts;i++) {
    tick(1);
    game.strikeMonster({x:0,y:1},'pickaxe',true);
  }
  assert.equal(enemy.hearts,0);
  assert.equal(enemy.ceiling,undefined);
  tick(70);
  assert.equal(enemy.visible,false);
  assert.equal(game.hearts,3);
});

test('a spider lowers vertically on silk and patrols once it lands',t=>{
  const {enemy,move,tick}=chamber(t,'spider');
  move(13.5);
  tick(40);
  assert.equal(enemy.ceiling.phase,'lower');
  assert.equal(enemy.x,16.5);
  assert.ok(enemy.y<10 && enemy.y>4);
  tick(55);
  assert.equal(enemy.ceiling,undefined);
  assert.ok(Math.abs(enemy.y-4)<.02);
  assert.notEqual(enemy.x,16.5);
});

test('removing the silk anchor drops the spider even from outside detection range',t=>{
  const {game,enemy,tick}=chamber(t,'spider');
  game.cave.drillAhead(16.5,10,0,1);
  tick(8);
  assert.equal(enemy.ceiling.phase,'fall');
  tick(60);
  assert.equal(enemy.ceiling,undefined);
  assert.ok(Math.abs(enemy.y-4)<.02);
});

test('a wall between the miner and the roost prevents an ambush',t=>{
  for(const kind of ['bat','spider']) {
    const {move,tick,enemy}=chamber(t,kind,true);
    move(13.5);
    tick(50);
    assert.equal(enemy.ceiling.phase,'rest');
  }
});

test('story and sandbox roosts have solid anchors and room to drop',()=>{
  function check(solid,roosts) {
    for(const {x,roof} of roosts) {
      const top=Math.floor(x)+roof*WIDTH;
      assert.ok(solid[top]);
      for(let d=1;d<=4;d++) assert.equal(solid[top-d*WIDTH],Material.Air);
    }
  }
  for(const {level} of [...STORY_ORDER.map(id=>storyChapter(id)),emberdeepLevel()])
    check(level.layout.solid,level.roosts ?? []);
  const cave=new Cave();
  const roosts=sandboxRoosts(cave);
  assert.deepEqual(new Set(roosts.map(r=>r.kind)),new Set(['bat','spider']));
  check(cave.solid,roosts);
});
