import test from 'node:test';
import assert from 'node:assert/strict';
import {flamePixels,fireFrame} from '../src/fire-art.ts';

test('flame loops stay rooted, vary in shape and keep a hot core',()=>{
  for(const kind of ['torch','brazier','camp','rested','burn','crate','oil']){
    const silhouettes=new Set();
    for(let i=0;i<24;i++){
      const {pixels,w,h}=flamePixels(kind,i);
      assert.ok(pixels[w/2],kind+' detached from fuel');
      assert.ok(pixels.includes(7),kind+' lost its core');
      assert.equal(pixels.length,w*h);
      if(kind==='oil')assert.ok(pixels.slice(0,w).every(Boolean));
      silhouettes.add(pixels.map(Boolean).join(''));
    }
    assert.equal(silhouettes.size,24,kind);
  }
});

test('both checkpoint states share the anchor and active fires are visibly larger',()=>{
  for(let i=0;i<24;i++){
    const a=flamePixels('camp',i),b=flamePixels('rested',i);
    assert.equal(a.w,b.w);
    assert.equal(a.h,b.h);
    assert.ok(b.pixels.filter(Boolean).length>1.5*a.pixels.filter(Boolean).length);
  }
});

test('flame frames wrap cleanly for negative offsets and adjacent sources flicker independently',()=>{
  for(const x of [-11.4,-1.78,1.78,71]){
    const sequence=Array.from({length:48},(_,i)=>fireFrame((i+.5)/15,x));
    assert.deepEqual(sequence.slice(0,24),sequence.slice(24));
    assert.deepEqual([...new Set(sequence)].sort((a,b)=>a-b),Array.from({length:24},(_,i)=>i));
    assert.notEqual(fireFrame(0,x),fireFrame(0,x+1));
  }
});
