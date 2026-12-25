import test from 'node:test';
import assert from 'node:assert/strict';
import {EnemyAmbience} from '../src/enemy-ambience.ts';
import {enemySample,enemySampleRate} from '../src/enemy-sounds.ts';
import {PatrolMonster} from '../src/patrol-monster.ts';
import {patrol} from '../src/enemy-catalog.ts';

const listener={x:12,y:4};
const room=(wet=false)=>({width:30,solid:new Uint8Array(300),isWaterAt:()=>wet});
const monster=(kind,x=15)=>new PatrolMonster(kind,patrol(kind,x,3.5,2));
function firstCall(enemy,cave=room(),moving=false,roll=.2){
  const mix=new EnemyAmbience(()=>roll);
  assert.equal(mix.update(0,listener,[enemy],cave),undefined);
  if(moving)enemy.stride++;
  return mix.update(1,listener,[enemy],cave);
}

test('footsteps and gear noises follow movement, leaving room for attack warnings',()=>{
  assert.equal(firstCall(monster('mummy'),room(),true,.5).sound,'moan');
  for(const [kind,idle,step] of [['spider','hiss','scuttle'],['knight','steel','mail'],
    ['mummy','moan','drag'],['troll','grunt','grunt']]){
    const enemy=monster(kind);
    assert.equal(firstCall(enemy).sound,idle);
    assert.equal(firstCall(enemy,room(),true).sound,step);
    enemy.beginAttack(1);
    assert.equal(firstCall(enemy),undefined);
  }
});

test('ambient calls pan, fade with distance, and stop behind thick walls',()=>{
  const near=firstCall(monster('mummy',9));
  const far=firstCall(monster('mummy',20));
  assert.ok(near.pan<0 && far.pan>0 && far.strength<near.strength);
  assert.equal(firstCall(monster('mummy',25)),undefined);
  const cave=room();
  for(let y=0;y<10;y++)cave.solid[14+y*30]=1;
  assert.ok(firstCall(monster('mummy',20),cave).strength<far.strength);
  for(let y=0;y<10;y++)cave.solid[15+y*30]=1;
  assert.equal(firstCall(monster('mummy',20),cave),undefined);
});

test('dead, hidden, inactive and stranded creatures are quiet',()=>{
  const queen=monster('webSpider');
  assert.equal(firstCall(queen),undefined);
  const mix=new EnemyAmbience();
  mix.update(0,listener,[queen],room(),queen);
  assert.equal(mix.update(1,listener,[queen],room(),queen).sound,'hiss');
  const troll=monster('troll');
  troll.hearts=0;
  assert.equal(firstCall(troll),undefined);
  assert.equal(firstCall(monster('gnome')),undefined);
  assert.equal(firstCall(monster('eel')),undefined);
  assert.ok(firstCall(monster('eel'),room(true)).submerged);
});

test('a crowd shares one cooldown and pausing the clock produces no new calls',()=>{
  const enemies=Array.from({length:16},()=>monster('spider'));
  const mix=new EnemyAmbience(()=>0),cave=room();
  const times=[];
  for(let i=0;i<600;i++){
    const now=i/60;
    if(mix.update(now,listener,enemies,cave))times.push(now);
    assert.equal(mix.update(now,listener,enemies,cave),undefined);
  }
  assert.ok(times.length>=3 && times.length<=6);
  for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=1.65);
});

test('enemy sounds are short, audible and have headroom before mixing',()=>{
  for(const sound of ['grunt','hiss','scuttle','mail','steel','moan','bones','claws','rattle','buzz','drag',
    'squelch','snort','growl','current','squeak','chatter','flutter','rumble','chime','boots','bubbles',
    'breath','swish','rustle','bearRoar']){
    const data=enemySample(sound);
    const peak=data.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
    assert.ok(peak>.15 && peak<.9,sound);
    assert.ok(data.length<enemySampleRate*1.6,sound);
    assert.ok(Math.abs(data.at(-1))<.01,sound);
  }
});
