import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {scores,scoreBar,barSeconds,expeditionTheme,gameplayTheme} from '../src/score.ts';
import {Game} from '../src/game.ts';
import {resumeWorld} from '../src/open-world-save.ts';
import {islands} from '../src/expedition.ts';
import {STORY_ORDER,storyChapter,emberSceneFor} from '../src/story.ts';
import {openWorld} from '../src/open-world.ts';

await RAPIER.init();

test('all Story environments have a score and the caves retain their recording',()=>{
  const themes=STORY_ORDER.map(id=>emberSceneFor(storyChapter(id)));
  assert.equal(themes.filter(theme=>theme==='cave').length,20);
  for(const theme of themes)assert.ok(theme==='cave' || theme in scores);
});

test('each arrangement fits the beat grid and returns to its first bar',()=>{
  for(const [name,song] of Object.entries(scores)){
    const steps=song.arp.length;
    assert.equal(song.chords.length,16,name);
    assert.equal(song.melody.length,16,name);
    for(const line of [...song.melody,song.bass,song.drums])assert.equal(line.length,steps,name);
    assert.ok(barSeconds(song)*32>50);
    for(let i=0;i<32;i++){
      const notes=scoreBar(song,i);
      assert.ok(notes.length>0);
      for(const note of notes){
        assert.ok(note.beat>=0 && note.beat<steps/2 && note.length>0,name);
        assert.ok(Number.isInteger(note.pitch) && note.pitch>=36 && note.pitch<=96,name);
      }
    }
    assert.deepEqual(scoreBar(song,32),scoreBar(song,0),name);
  }
});

test('Expedition follows the actual room above and below each surface',()=>{
  const {surface}=openWorld(1479).level;
  for(const [x,theme] of [[54,'island'],[136,'forest'],[250,'desert'],[420,'swamp'],[540,'snow']])
    assert.equal(expeditionTheme(surface,x,surface[x]+2),theme);
  for(const [x,y,theme] of [[141,180,'cave'],[17,61,'flooded'],[445,66,'flooded'],
    [228,18,'molten'],[300,205,'castle'],[300,125,'castle'],[305,59,'castle']])
    assert.equal(expeditionTheme(surface,x,y),theme);
});

test('the captain accelerates the ship melody and adds marching drums',()=>{
  assert.deepEqual(scores.ship.melody,scores.captain.melody);
  assert.ok(barSeconds(scores.captain)<barSeconds(scores.ship));
  assert.ok(scoreBar(scores.captain,3).some(n=>n.voice==='snare'));
  assert.ok(!scoreBar(scores.ship,3).some(n=>n.voice==='snare'));
});

test('Story plays the shanty on approach and after the captain falls',t=>{
  const chapter=storyChapter(islands.at(-1)),game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const theme=x=>{
    game.player.setTranslation({x,y:29.81},true);
    return gameplayTheme(game,chapter,x,29.81);
  };
  assert.equal(theme(54),'ship');
  assert.equal(theme(75),'captain');
  assert.equal(theme(59),'ship');
  game.worldBoss.hearts=0;
  assert.equal(theme(75),'ship');
});

test('Expedition switches between beach, boarding, fight and cleared deck',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const theme=(x,y)=>{
    game.player.setTranslation({x,y},true);
    game.step(0);
    return gameplayTheme(game,null,x,y);
  };
  assert.equal(theme(57,193),'island');
  assert.equal(theme(38,192),'ship');
  assert.equal(theme(22,192),'captain');
  assert.equal(theme(38,192),'ship');
  assert.equal(theme(22,192),'captain');
  game.activeBoss.hearts=0;
  assert.equal(theme(22,192),'ship');
  assert.equal(theme(17,202),'ship');
});
