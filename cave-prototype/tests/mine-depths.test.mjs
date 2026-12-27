import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {Cave,Material as M} from '../src/cave.ts';
import {Game} from '../src/game.ts';
import {mapAcid,mapQuicksand,mapGlowcap} from '../src/survey.ts';
await RAPIER.init();

function chamber(t,index){
  const mine=new Goldshaft(1479),d=25+index*42;
  mine.offset=Math.floor((d-16)/64)*64;
  const level=mine.level();
  const b=mine.branches.find(b=>b.d===d);
  level.spawn={x:b.x(2)+.5,y:b.floor+.81};
  level.patrols=[];
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const tile=(u,h)=>b.x(u)+(b.floor+h)*w;
  return {mine,game,b,cave:game.cave,tile};
}

test('deep chambers meet the lower cache, have a dry treasure ledge and stream identically in either direction',()=>{
  for(const seed of [0,1479,841,0xffffffff]){
    const mine=new Goldshaft(seed),cave=new Cave(seed,mine.level().layout);
    const visited=new Map();
    for(const offset of [64,128,192,256,320,384,448,512,576,640,704,768,832,896,832,640,192,0]){
      mine.shift(cave,offset);
      const direct=new Goldshaft(seed);
      direct.offset=offset;
      const {layout}=direct.level();
      for(const field of ['solid','water','lava','swamp'])assert.deepEqual(cave[field],layout[field],field+' at '+offset);
      for(const b of mine.branches){
        if(b.bottom<1 || b.top>256)continue;
        visited.set(b.d,b.kind);
        for(let u=b.mouth-1;u<=2;u++){
          const i=b.x(u)+b.floor*w;
          assert.ok(cave.solid[i-w] && !cave.solid[i] && !cave.solid[i+w] && !cave.water[i] && !cave.lava[i]);
        }
        const i=b.x(b.width-3)+(b.floor+b.cache)*w;
        assert.equal(cave.solid[i-w],M.Bedrock);
        assert.ok(!cave.solid[i] && !cave.water[i] && !cave.lava[i] && !cave.solid[i+w],b.kind+":"+b.width+" "+b.d+" "+[cave.solid[i],cave.solid[i+w],cave.water[i],cave.lava[i]]);
      }
    }
    for(const start of [1,10])assert.equal(new Set(Array.from({length:9},(_,i)=>visited.get(25+42*(start+i)))).size,9);
  }
});

test('swim under the reservoir fin, collect the supplies and return to the lower walk from either direction',t=>{
  const sides=new Set();
  for(let seed=0;seed<20 && sides.size<2;seed++){
    const mine=new Goldshaft(seed),level=mine.level();
    const b=mine.branches[0];
    if(sides.has(b.side))continue;
    sides.add(b.side);
    level.spawn={x:b.x(b.mouth-3)+.5,y:b.floor+.81};
    const game=new Game(seed,level);
    t.after(()=>game.dispose());
    for(const dir of [1,-1]){
      let wet=false,across=false;
      for(let f=0;f<1700;f++){
        const p=game.player.translation(),u=(p.x-b.x(0)-.5)*b.side;
        if(dir>0 ? u>=b.width-3 : u<b.mouth-1){across=true;break;}
        const dive=Math.abs(u-b.mid)<5;
        const land=u<6 || u>b.width-7;
        wet ||= game.inWater;
        game.step(b.side*dir,{vertical:dive?-1:1,jet:!dive && (land || p.y<b.floor+2.7)});
      }
      assert.ok(wet && across && !game.dead,seed+' direction '+dir+' '+JSON.stringify(game.player.translation()));
      assert.ok(!mine.caches.some(c=>c.id==='deep/67'));
    }
  }
  assert.equal(sides.size,2);
});

test('a shovel releases the hanging cistern, cools the vents and leaves obsidian after eviction and reload',t=>{
  const {mine,game,cave,b,tile}=chamber(t,3);
  assert.equal(b.kind,'vents');
  const x=b.x(10),y=b.floor+4;
  assert.ok(cave.dig(x,y,x+.5,y-.4,'shovel'));
  for(let n=0;n<150;n++)game.step(0);
  assert.ok(cave.cooled>0);
  assert.equal(cave.solid[tile(10,0)],M.Obsidian);
  assert.equal(cave.solid[tile(b.width-15,-1)],M.Glass);
  const old=mine.offset,save=mine.save(game);
  mine.shift(cave,old+320);
  mine.shift(cave,old);
  assert.equal(cave.solid[tile(10,0)],M.Obsidian);
  const fresh=new Goldshaft(mine.seed,save,mine.cuts).level(save).layout;
  assert.equal(fresh.solid[tile(10,4)],M.Air);
  assert.equal(fresh.solid[tile(10,0)],M.Obsidian);
  assert.equal(fresh.lava[tile(10,0)],0);
  assert.equal(fresh.solid[tile(b.width-15,-1)],M.Glass);
});

test('vitriol erodes clay and hurts on contact, diluted water is safe',t=>{
  const {game,mine,b,cave,tile}=chamber(t,7);
  assert.equal(b.kind,'acid');
  assert.equal(cave.solid[tile(b.mid,-3)],M.Clay);
  const p={x:b.x(9)+.5,y:b.floor+.1};
  game.player.setTranslation(p,true);
  for(let n=0;n<15;n++)game.step(0);
  assert.equal(game.hearts,2);
  assert.equal(game.lastDamage,'poison');
  assert.equal(cave.solid[tile(b.mid,-3)],M.Air);
  mine.survey(cave,p);
  assert.equal(mine.mapped(b.x(9),mine.surface-b.floor-1),mapAcid);
  for(let i=0;i<cave.swamp.length;i++)cave.swamp[i]*=.1;
  for(let n=0;n<120;n++)game.step(0);
  assert.equal(game.hearts,2);
});

test('drifts take one shovel stroke and quicksand lets a buried miner climb out',t=>{
  for(const index of [4,6]){
    const {mine,game,cave,b,tile}=chamber(t,index);
    const x=b.x(5),y=b.floor+3;
    assert.equal(cave.solid[tile(5,3)],index===4?M.Snow:M.Sand);
    assert.ok(cave.dig(x,y,x-b.side*.4,y+.5,'shovel'));
    assert.equal(cave.solid[tile(5,3)],M.Air);
    if(!b.pit)continue;
    const p={x:b.x(b.mid)+.5,y:b.floor+.8};
    game.player.setTranslation(p,true);
    for(let n=0;n<180;n++)game.step(0);
    assert.ok(game.player.translation().y<b.floor-1 && game.oxygen<game.maxOxygen);
    assert.equal(mine.mapped(b.x(b.mid),mine.surface-b.floor),mapQuicksand);
    let peak=0;
    for(let n=0;n<110;n++){game.step(0,{vertical:1});peak=Math.max(peak,game.player.translation().y);}
    assert.ok(peak>b.floor+1);
  }
});

test('oil is indexed on arrival and remains spent after returning from the surface',t=>{
  const {mine,game,b,cave,tile}=chamber(t,3);
  const at=tile(15,0),offset=mine.offset;
  assert.ok(game.oil.tiles.has(at));
  game.oil.contact(b.x(15)+.5,b.floor+1,false,true);
  for(let n=0;n<310;n++)game.step(0);
  assert.equal(cave.solid[at],M.Stone);
  mine.shift(cave,0);
  mine.shift(cave,offset);
  assert.equal(cave.solid[at],M.Stone);
});

test('glowcaps are surveyed only while rooted, and old saves start branching below explored terrain',t=>{
  const {mine,game,cave}=chamber(t,2);
  const {x,y}=mine.growths[0],d=mine.surface-y-1;
  mine.survey(cave,{x,y:y+.5});
  assert.equal(mine.mapped(Math.floor(x),d),mapGlowcap);
  const save={...mine.save(game),branchesFrom:undefined,best:215};
  const old=new Goldshaft(mine.seed,save);
  old.offset=192;
  old.level();
  assert.ok(old.branches.length && old.branches.every(r=>r.d>230));
});
