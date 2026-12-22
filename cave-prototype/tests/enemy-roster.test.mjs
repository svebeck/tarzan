import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import { Scene } from 'three';
import { Game } from '../src/game.ts';
import { Material, WIDTH, HEIGHT } from '../src/cave.ts';
import { patrol, patrolBetween, bossPatrol } from '../src/enemy-catalog.ts';
import { spawnEnemies } from '../src/enemy-roster.ts';
import { enemyViews, projectileArt } from '../src/enemy-art.ts';
import { resumeWorld } from '../src/open-world-save.ts';
import { storyChapter,emberdeepLevel } from '../src/story.ts';
import { openWorld } from '../src/open-world.ts';

await RAPIER.init();

function room(t,x,plan){
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Bedrock,0,WIDTH*4);
  const game=new Game(1,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x,y:4.81},crates:[],pickups:[],startingGear:[],...plan
  });
  t.after(()=>game.dispose());
  assert.equal(game.castle,undefined);
  assert.equal(game.jungle,null);
  assert.equal(game.expedition,undefined);
  return game;
}

for(const [x,cause] of [[11,'arrow'],[32,'coconut'],[54,'cannon']]){
  test(cause+' works alongside other ranged enemies in a plain room',t=>{
    const game=room(t,x,{patrols:[patrol('archer',15,4),patrol('monkey',36,4),patrol('gunner',58,4)]});
    for(let i=0;i<180 && game.hearts===3;i++)game.step(0);
    assert.equal(game.lastDamage,cause);
    assert.equal(game.hearts,2);
  });
}

test('cave maggots hurt on contact without stopping or winding up an attack',t=>{
  const game=room(t,16,{patrols:[patrol('maggot',14,4)]});
  const bug=game.monsters[0];
  for(let i=0;i<20;i++)game.step(0);
  assert.equal(game.hearts,3);
  for(let i=0;i<85;i++)game.step(0);
  assert.equal(game.hearts,2);
  assert.equal(game.lastDamage,'spikes');
  assert.equal(bug.attackTime,null);
  assert.equal(bug.canAttack,false);
  assert.ok(bug.x>16.5);
});

test('a maggot circles both faces and walls of a ledge across a chunk seam, then falls if mined out',t=>{
  const game=room(t,7,{patrols:[patrol('maggot',15,11)]});
  const {cave,monsters:[bug]}=game;
  for(let x=13;x<19;x++)for(let y=8;y<11;y++)cave.change(x,y,Material.Stone);
  const faces=new Set();
  for(let i=0;i<740;i++){
    game.step(0);
    if(bug.x>19)faces.add('east');
    if(bug.x<13)faces.add('west');
    if(bug.center.y<8)faces.add('roof');
    if(faces.has('west') && bug.center.y>11 && bug.x>15)break;
  }
  assert.equal(faces.size,3);
  assert.ok(bug.center.y>11);
  for(let x=13;x<19;x++)for(let y=8;y<11;y++)cave.change(x,y,Material.Air);
  for(let i=0;i<100;i++)game.step(0);
  assert.ok(Math.abs(bug.y-4)<.02);
  const x=bug.x;
  for(let i=0;i<30;i++)game.step(0);
  assert.ok(bug.x>x+.6);
});

test('lava flies orbit without attacking, hurt on touch and can be killed',t=>{
  const game=room(t,16,{patrols:[patrol('lavaFly',16,6.1,2)]});
  const fly=game.monsters[0];
  for(let i=0;i<240;i++)game.step(0);
  assert.equal(game.hearts,3);
  assert.equal(fly.attackTime,null);
  assert.equal(fly.canAttack,false);
  game.player.setTranslation(fly.center,true);
  game.step(0);
  assert.equal(game.lastDamage,'lavaFly');
  assert.equal(game.hearts,2);
  assert.equal(fly.attackTime,null);
  assert.ok(fly.hit(1,'pickaxe'));
  for(let i=0;i<100;i++)game.step(0);
  assert.equal(fly.hearts,0);
  assert.equal(game.hearts,2);
});

test('cave encounters span game modes and each flight path clears the banks over lava',()=>{
  for(const level of [undefined,emberdeepLevel().level,storyChapter(9).level,
      storyChapter(11).level,storyChapter(17).level,openWorld(1479).level]){
    const game=new Game(1479,level);
    try{
      if(!level?.webSpider)assert.ok(game.monsters.some(m=>m.kind==='maggot'));
      const {width,solid,lava}=game.cave;
      const flies=game.monsters.filter(m=>m.kind==='lavaFly');
      assert.ok(flies.length);
      for(const fly of flies){
        const x0=fly.x,y0=fly.y;
        let left=false,right=false,high=false;
        for(let i=0;i<900;i++){
          fly.step(game.physics,1/60,game.cave);
          left ||= fly.x<x0-.6;
          right ||= fly.x>x0+.6;
          high ||= fly.y>y0+1;
          for(const x of [fly.x-.4,fly.x+.4])for(const y of [fly.y,fly.y+.56])
            assert.equal(solid[Math.floor(x)+width*Math.floor(y)],0);
          const cell=Math.floor(fly.x)+Math.floor(fly.y)*width;
          assert.ok([1,2,3,4,5,6].some(d=>lava[cell-d*width]));
        }
        assert.ok(left && right && high);
      }
    }finally{game.dispose();}
  }
});

test('eel shock needs contact, briefly stuns and respects damage recovery',t=>{
  const game=room(t,20,{patrols:[patrol('eel',16,6,3)]});
  const eel=game.monsters[0];
  game.cave.water.fill(1,4*WIDTH,10*WIDTH);
  for(let i=0;i<60;i++)game.step(0);
  assert.equal(game.hearts,3);
  assert.equal(eel.canAttack,false);
  assert.equal(eel.attackTime,null);
  assert.ok(eel.x<16);
  const touch=()=>{
    game.player.setTranslation(eel.center,true);
    game.player.setLinvel({x:0,y:0},true);
    game.step(0);
  };
  touch();
  assert.equal(game.lastDamage,'shock');
  assert.equal(game.hearts,2);
  assert.equal(game.stunned,true);
  assert.ok(!game.onFire);
  for(let i=0;i<20;i++)touch();
  assert.equal(game.stunned,false);
  assert.equal(game.hearts,2);
  assert.ok(eel.hit(1,'pickaxe'));
  assert.ok(!eel.guarding);
});

test('an eel loses its shock on a dry floor and resumes its patrol after refilling',t=>{
  const game=room(t,25,{patrols:[patrol('eel',16,6,3)]});
  const eel=game.monsters[0];
  game.cave.water.fill(1,4*WIDTH,10*WIDTH);
  for(let i=0;i<40;i++)game.step(0);
  game.cave.water.fill(0);
  for(let i=0;i<90;i++)game.step(0);
  assert.ok(Math.abs(eel.y-4)<.05);
  game.player.setTranslation({x:eel.x,y:4.8},true);
  for(let i=0;i<15;i++)game.step(0);
  assert.equal(game.hearts,3);
  game.player.setTranslation({x:25,y:4.8},true);
  game.cave.water.fill(1,4*WIDTH,10*WIDTH);
  for(let i=0;i<90;i++)game.step(0);
  assert.ok(eel.y>5.5 && game.cave.isWaterAt(eel.x,eel.center.y));
});

test('the king uses his own arena floor and walls outside the vault',t=>{
  const game=room(t,16,{patrols:[{...patrolBetween('knight',12,30,4),king:true}]});
  const king=game.king;
  assert.equal(game.activeBoss,king);
  assert.equal(king.slam.floor,4);
  assert.equal(king.slam.left,12);
  for(let i=0;i<140 && game.hearts===3;i++)game.step(0);
  assert.equal(game.lastDamage,'knight');
  assert.ok(king.slam.radius>0);
});

test('shared plans keep variants, boss identity and health local to each game',()=>{
  const plan={patrols:[
    patrol('bear',12,4,3),bossPatrol('bear',{x:40,y:4,left:30,right:48}),
    {...patrol('spider',18,4,2),icy:false}
  ],roosts:[{kind:'bat',x:10,roof:12}],wizard:{floor:4,west:55,east:61}};
  const cold=spawnEnemies(plan,()=>true),warm=spawnEnemies(plan);
  assert.deepEqual(cold.monsters.map(m=>m.bossId),[undefined,'bear',undefined,'wizard',undefined]);
  assert.equal(cold.duel.boss.x,61);
  assert.equal(cold.monsters[2].icy,false);
  assert.equal(cold.monsters.at(-1).icy,true);
  assert.equal(warm.monsters.at(-1).icy,false);
  cold.monsters[0].hit(1,'pickaxe');
  assert.equal(warm.monsters[0].hearts,3);
  assert.equal(warm.monsters[1].hearts,10);
});

test('changing rooms reuses enemy models and hides leftover actors and shots',t=>{
  // Exercise the real rigs without decoding textures or creating a WebGL context.
  globalThis.document={
    createElement:()=>({getContext:()=>({fillRect(){}})}),
    createElementNS:()=>({addEventListener(){}})
  };
  t.after(()=>delete globalThis.document);
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const scene=new Scene(),views=enemyViews(scene);
  views.bind(game.monsters);
  assert.equal(views.active.length,game.monsters.length-3); // King, wizard and yeti have separate rigs.
  for(const {monster,view} of views.active)view.update(monster,1,0);
  const actors=scene.children.length;
  views.bind([]);
  assert.ok(scene.children.every(group=>!group.visible));
  views.bind(game.monsters);
  assert.equal(scene.children.length,actors);
  const shots=projectileArt();
  game.projectiles.arrows.push({x:4,y:5,vx:13});
  game.projectiles.coconuts.push({x:6,y:7,age:0,vx:0,vy:1});
  shots.update(game.projectiles);
  const visible=[];
  shots.group.traverseVisible(mesh=>{if(mesh.isMesh)visible.push(mesh);});
  assert.deepEqual(visible.map(mesh=>[mesh.position.x,mesh.position.y]),[[4,5],[6,7]]);
  game.projectiles.reset();
  shots.update(game.projectiles);
  assert.ok(visible.every(mesh=>!mesh.visible));
});
