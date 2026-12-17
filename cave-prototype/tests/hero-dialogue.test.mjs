import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroDialogue } from '../src/hero-dialogue.ts';
import { STORY_ORDER, storyChapterName, storyChapter, emberSceneFor } from '../src/story.ts';

const heroes=['hearthkeeper','wayfarer','tinkerer'];
const chapter=name=>STORY_ORDER.find(id=>storyChapterName(id)===name);

test('each world entrance and gear loss has a distinct line for each hero',()=>{
  let previous;
  for(const id of STORY_ORDER) {
    const world=emberSceneFor(storyChapter(id));
    const name=storyChapterName(id);
    const shouldSpeak=world!==previous || name==='The Tollworks' || name==='The Old Throne Room';
    previous=world;
    const lines=heroes.map(hero=>{
      const speech=new HeroDialogue();
      speech.character=hero;
      speech.enter(id,true);
      assert.equal(!!speech.text,shouldSpeak,name);
      return speech.text;
    });
    if(shouldSpeak) assert.equal(new Set(lines).size,heroes.length,name);
  }
});

test('each hero reacts to the family, the chase, the puzzles and the actual stolen item',()=>{
  const dialogue=new HeroDialogue(),lines=new Set();
  for(const hero of heroes) {
    dialogue.character=hero;
    dialogue.enter(chapter('The Cottage'),true);
    lines.add(dialogue.morning);
    lines.add(dialogue.text);
    for(const cue of ['glimpse','bridge','pursuit','plate','tossed','rescue','stolen']) {
      assert.ok(dialogue.say(cue,'Grappling hook'));
      assert.ok(dialogue.text.length>0 && dialogue.text.length<=64);
      if(cue==='stolen') assert.match(dialogue.text,/grappling hook/);
      lines.add(dialogue.text);
    }
  }
  assert.equal(lines.size,heroes.length*9);
});

test('dialogue pauses, expires and stays quiet on repeated events and continued saves',()=>{
  const dialogue=new HeroDialogue();
  const id=chapter('Jungle Swamp');
  dialogue.enter(id,true);
  const arrival=dialogue.text;
  dialogue.tick(0);
  assert.equal(dialogue.text,arrival);
  dialogue.tick(2);
  assert.equal(dialogue.text,arrival);
  dialogue.tick(4);
  assert.equal(dialogue.text,'');
  assert.equal(dialogue.say('tossed'),true);
  dialogue.dismiss();
  assert.equal(dialogue.say('tossed'),false);
  assert.equal(dialogue.text,'');
  dialogue.enter(id,false);
  assert.equal(dialogue.text,'');
  dialogue.enter(id,true);
  assert.equal(dialogue.text,arrival);
});
