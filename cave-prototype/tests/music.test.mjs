import test from 'node:test';
import assert from 'node:assert/strict';
import {scores,scoreBar,barSeconds,expeditionTheme} from '../src/score.ts';
import {STORY_ORDER,storyChapter,emberSceneFor} from '../src/story.ts';
import {openWorld} from '../src/open-world.ts';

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
