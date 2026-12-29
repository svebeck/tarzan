import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {fieldJournal,archState} from '../src/field-journal.ts';
import {arenas,mapAir} from '../src/exploration.ts';
import {portals,socketFor} from '../src/relic-portals.ts';
import {center,floor,tombRunes} from '../src/tomb.ts';
import {seals} from '../src/royal-seals.ts';

await RAPIER.init();
function start(t,save){
  const {game}=resumeWorld(1479,save);
  t.after(()=>game.dispose());
  return game;
}
const links=g=>fieldJournal(g).pages[2].entries;
const runes=g=>fieldJournal(g).pages[1].entries;
const guardian=(g,id)=>fieldJournal(g).pages[0].entries.find(entry=>entry.icon.id===id);

test('a fresh journal gives clues without exposing unknown positions or moving the player',t=>{
  const g=start(t),e=g.expedition;
  const p=g.player.translation(),chart=e.chart.slice();
  const {pages,initial}=fieldJournal(g);
  assert.equal(initial,0);
  assert.equal(pages[0].entries.length,6);
  assert.equal(pages[1].entries.length,3);
  assert.equal(links(g).length,0);
  for(const entry of pages.flatMap(page=>page.entries))assert.equal(entry.leads[0].focus,undefined);
  assert.deepEqual(e.chart,chart);
  assert.deepEqual(g.player.translation(),p);
  assert.equal(e.pins.length,0);
});

test('a guardian seal and its unclaimed prize are separate, including after reload',t=>{
  const g=start(t),e=g.expedition;
  for(const s of seals)e.victory(g,arenas.find(a=>a.id===s.id));
  const restored=start(t,structuredClone(snapshot(g,1479,10,'hands')));
  assert.equal(fieldJournal(restored).initial,0);
  assert.match(fieldJournal(restored).pages[0].summary,/left behind/);
  for(const s of seals){
    const a=arenas.find(a=>a.id===s.id);
    const entry=guardian(restored,s.id);
    assert.ok(entry.earned && !entry.fitted);
    if(s.id==='bear'){
      assert.equal(restored.expedition.bearskin,0);
      assert.equal(entry.unclaimed,'Bearskin Armour');
    }
    assert.match(entry.leads[0].text,/left behind/);
    assert.match(entry.leads[0].text,/guardian chest/);
    assert.equal(entry.leads[0].focus.x,a.x+2);
    restored.player.setTranslation(entry.leads[0].focus,true);
    assert.equal(restored.openGuardianChest().item,a.reward);
    assert.equal(guardian(restored,s.id).leads[0].focus,undefined);
  }
  restored.expedition.vaultSeen=true;
  assert.equal(fieldJournal(restored).initial,1);
  assert.equal(guardian(restored,'bear').leads[0].focus.x,restored.keyDoor.x);
});

test('rune clues adapt to gear, surveying, pickup and socket progress',t=>{
  const g=start(t),e=g.expedition;
  const early=runes(g);
  e.relics.add('thermo').add('tank');
  g.owned.add('jet');
  for(const [i,r] of tombRunes.entries()){
    e.chart[Math.floor(r.x)+Math.floor(r.y)*g.cave.width]=mapAir;
    const clue=runes(g)[i].leads[0];
    assert.notEqual(clue.text,early[i].leads[0].text);
    assert.deepEqual(clue.focus,{x:r.x,y:r.y});
    e.relics.add(r.id);
    assert.equal(runes(g)[i].leads[0].focus,undefined);
  }
  e.chart[center+floor*g.cave.width]=mapAir;
  assert.deepEqual(runes(g)[0].leads[0].focus,{x:center,y:floor});
  e.tomb.restore(['tideRune']);
  const r=start(t,structuredClone(snapshot(g,1479,10,'hands')));
  assert.deepEqual(runes(r).map(x=>x.fitted),[true,false,false]);
  assert.ok(runes(r).every(x=>x.earned));
  r.expedition.tomb.restore(tombRunes.map(entry=>entry.id));
  assert.equal(fieldJournal(r).initial,0);
});

test('surveying a return arch does not reveal the artifact or visit its far socket',t=>{
  const g=start(t),e=g.expedition;
  const gate=portals.find(g=>g.from.id==='grove');
  e.chart[gate.from.x+g.cave.width*(gate.from.y+1)]=mapAir;
  const [entry]=links(g);
  assert.equal(entry.icon,undefined);
  assert.equal(entry.leads.length,1);
  assert.ok(archState(g,gate).hidden);
  assert.doesNotMatch(entry.leads[0].text,/Amber Roots|spool/i);
  assert.equal(e.discovered.size,0);
  assert.equal(e.installed.size,0);
});

test('only known ends can be focused and blocked links are identified per direction',t=>{
  const g=start(t),e=g.expedition,gate=socketFor('spool');
  const {from,to}=gate;
  e.relics.add('spool');
  assert.equal(links(g)[0].leads[0].focus,undefined);
  e.discovered.add(from.id);
  assert.match(links(g)[0].leads[0].text,/Install/);
  e.installed.add('spool');
  const [entry]=links(g);
  assert.equal(entry.leads.length,1);
  assert.ok(archState(g,gate).hidden);
  assert.doesNotMatch(entry.leads[0].text,/Forest clearing/);
  e.arrive(gate);
  assert.deepEqual(links(g)[0].leads.map(l=>l.focus.x),[from.x,to.x]);
  const r=start(t,structuredClone(snapshot(g,1479,10,'hands')));
  assert.deepEqual(links(r),links(g));
  r.cave.water[to.x+r.cave.width*to.y]=1;
  assert.match(links(r)[0].leads[0].text,/blocked/);
  assert.match(links(r)[0].leads[1].text,/Linked/);
  assert.equal(r.expedition.pins.length,0);
});
