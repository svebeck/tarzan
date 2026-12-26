import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroDialogue } from '../src/hero-dialogue.ts';
import { STORY_ORDER, storyChapterName, storyChapter, emberSceneFor } from '../src/story.ts';

const heroes=['hearthkeeper','wayfarer','tinkerer'];
const chapter=name=>STORY_ORDER.find(id=>storyChapterName(id)===name);

test('Expedition observations wait for footing and never talk through a fight',()=>{
  for(const [x,y,gear] of [[141,195,[]],[140,195,['roll']],[201,215,['spin']],[41,192,['gravityBoots']],[530,27,[]]]) {
    const lines=heroes.map(hero=>{
      const speech=new HeroDialogue();
      speech.character=hero;
      const game={expedition:{won:new Set()},owned:new Set(gear)};
      const see=()=>speech.observeExpedition(game,{x,y});
      see();
      assert.equal(speech.text,'');
      game.grounded=true;
      see();
      const line=speech.text;
      assert.ok(line && line.length<55);
      game.activeBoss={};
      see();
      assert.equal(speech.text,'');
      game.activeBoss=undefined;
      see();
      assert.equal(speech.text,'');
      return line;
    });
    assert.equal(new Set(lines).size,heroes.length);
  }
});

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

test('each hero spots the quarry key from below and wonders about the braces on the way back',()=>{
  const id=chapter('The Old Quarry');
  const {level,portal}=storyChapter(id);
  const below={x:level.key.x-1,y:portal.y};
  const ladder={x:level.ladders[1].x,y:portal.y};
  const lines=new Set();
  for(const hero of heroes) {
    const speech=new HeroDialogue();
    speech.character=hero;
    speech.enter(id,true);
    speech.observeQuarry(ladder,level.ladders[1],false,true);
    speech.observeQuarry(level.key,level.ladders[1],true,true);
    speech.observeQuarry(below,level.ladders[1],false,true);
    assert.equal(speech.text,'');
    speech.observeQuarry(below,level.ladders[1],true,true);
    const keyLine=speech.text;
    assert.match(keyLine,/key/i);
    lines.add(keyLine);
    speech.observeQuarry(ladder,level.ladders[1],false,true);
    assert.equal(speech.text,keyLine);
    speech.tick(6);
    speech.observeQuarry(below,level.ladders[1],true,true);
    assert.equal(speech.text,'');
    speech.observeQuarry(ladder,level.ladders[1],false,true);
    assert.match(speech.text,/braces/i);
    lines.add(speech.text);
    speech.tick(6);
    speech.observeQuarry(ladder,level.ladders[1],false,true);
    assert.equal(speech.text,'');
  }
  assert.equal(lines.size,6);
  for(const line of lines) assert.ok(line.length<=64);
});

test('the quarry stays quiet when hints are off or the bridge is solved',()=>{
  const id=chapter('The Old Quarry');
  const {level,portal}=storyChapter(id);
  const below={x:level.key.x,y:portal.y};
  const speech=new HeroDialogue();
  speech.enter(id,true);
  speech.observeQuarry(below,level.ladders[1],true,false);
  assert.equal(speech.text,'');
  speech.observeQuarry(below,level.ladders[1],true,true);
  assert.match(speech.text,/key/i);
  speech.observeQuarry(below,level.ladders[1],true,false);
  assert.equal(speech.text,'');
  speech.observeQuarry({x:22,y:25},level.ladders[1],false,false);
  assert.equal(speech.text,'');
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
