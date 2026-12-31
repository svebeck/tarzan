import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game,STEP} from '../src/game.ts';
import {BossIntroductions} from '../src/boss-intro.ts';
import {gameplayTheme,battleMusic} from '../src/score.ts';
import {resumeWorld} from '../src/open-world-save.ts';
import {storyChapter} from '../src/story.ts';

await RAPIER.init();

function reveal(director,g,act,chapter=null){
  const before=g.simulationTime,p=g.player.translation(),hearts=g.hearts;
  const intro=director.begin(g);
  assert.equal(intro?.act,act);
  assert.ok(intro.name && intro.title);
  assert.ok(intro.actors.every(a=>a.hearts>0));
  if(act==='guards')assert.equal(intro.cameraX(3.7),intro.actors[0].x);
  const track=gameplayTheme(g,chapter,p.x,p.y);
  assert.equal(track,act==='captain' ? 'captain' :
    ['king','guards','wizard','demon'].includes(act) ? 'usurper' : 'guardian');
  const cues=[];
  let presented=false;
  for(let i=0;i<240 && director.current;i++){
    const cue=director.advance(STEP);
    if(cue)cues.push(cue);
    if(intro.framing===1 && intro.pose===1 && intro.caption===1)presented=true;
  }
  if(act==='guards')assert.equal(intro.cameraX(3.7),intro.actors[1].x);
  assert.ok(presented);
  assert.deepEqual(cues,[act]);
  assert.equal(director.current,undefined);
  assert.equal(director.begin(g),undefined);
  assert.equal(g.simulationTime,before);
  assert.deepEqual(g.player.translation(),p);
  assert.equal(g.hearts,hearts);
}

test('Expedition has a timed reveal and combat music for each guardian and both stages of the court',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const d=new BossIntroductions();
  assert.equal(d.begin(g),undefined);
  for(const [act,x,y] of [
    ['webSpider',148,135],['bear',215,217],['captain',28,191],['pharaoh',370,59],
    ['serpent',439,191],['yeti',622,313],['wizard',307,135],['guards',322,13],['demon',278,3]
  ]){
    if(act==='serpent')g.expedition.relics.add('orchidHeart');
    if(act==='demon')g.expedition.won.add('king');
    g.player.setTranslation({x,y:y+.82},true);
    g.step(0);
    reveal(d,g,act);
    if(act==='guards'){
      for(const m of g.expedition.abyss.guards)m.setSummoned(false);
      reveal(d,g,'king');
    }
  }
});

test('Story waits until the player leaves camp and reveals each boss, including the two knights',t=>{
  const d=new BossIntroductions();
  for(const [id,act,x,y] of [
    [17,'webSpider',78,43],[39,'yeti',84,49],[155,'serpent',40,26],[171,'bear',45,26],
    [198,'pharaoh',45,26],[218,'captain',65,29],[29,'wizard',75,27]
  ]){
    const chapter=storyChapter(id),g=new Game(undefined,chapter.level);
    t.after(()=>g.dispose());
    const fire=g.fires[0];
    g.player.setTranslation({x:fire.x,y:fire.y+.82},true);
    assert.equal(d.begin(g),undefined);
    assert.ok(!battleMusic(gameplayTheme(g,chapter,fire.x,fire.y)));
    g.player.setTranslation({x,y:y+.82},true);
    g.step(0);
    reveal(d,g,act,chapter);
    if(act==='wizard'){
      g.duel.boss.hearts=0;
      g.keyDoor.unlocked=true;
      g.player.setTranslation({x:77,y:41.82},true);
      g.step(0);
      reveal(d,g,'guards',chapter);
      for(const m of g.monsters)if(m.kind==='knight' && !m.king)m.setSummoned(false);
      g.step(0);
      reveal(d,g,'king',chapter);
    }
  }
});

test('retreat restores the area music without replaying the entrance on every crossing',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const d=new BossIntroductions();
  const enter=()=>{g.player.setTranslation({x:216,y:217.81},true);g.step(0);};
  enter();
  reveal(d,g,'bear');
  g.player.setTranslation({x:207,y:217.81},true);
  g.step(0);
  assert.ok(!battleMusic(gameplayTheme(g,null,207,217.81)));
  enter();
  assert.equal(d.begin(g),undefined);
});
