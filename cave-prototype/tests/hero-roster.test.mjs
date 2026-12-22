import test from 'node:test';
import assert from 'node:assert/strict';
import {heroRoster} from '../src/hero-roster.ts';

test('a saved character preference cannot bypass the unlock requirement',()=>{
  const roster=heroRoster();
  for(const id of ['wayfarer','tinkerer','unknown',null]) {
    assert.equal(roster.selected(id),'hearthkeeper');
  }
});

for(const [first,other] of [['wayfarer','tinkerer'],['tinkerer','wayfarer']]) {
  test(first+' can be earned first and survives replacing the active run',()=>{
    const data=new Map();
    const profile={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
    const roster=heroRoster(profile);
    assert.equal(roster.unlock(first),true);
    assert.equal(roster.unlock(first),false);
    const restored=heroRoster(profile);
    assert.equal(restored.selected(first),first);
    assert.equal(restored.has(other),false);
    restored.unlock(other);
    const both=heroRoster(profile);
    for(const id of ['hearthkeeper',first,other])assert.equal(both.selected(id),id);
  });
}

test('blocked storage still allows unlocks for this session',()=>{
  const blocked=()=>{throw Error('Storage disabled')};
  const roster=heroRoster({getItem:blocked,setItem:blocked});
  assert.equal(roster.unlock('tinkerer'),true);
  assert.equal(roster.selected('tinkerer'),'tinkerer');
  assert.equal(roster.has('wayfarer'),false);
});
