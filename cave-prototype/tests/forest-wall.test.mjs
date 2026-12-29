import test from 'node:test';
import assert from 'node:assert/strict';
import {ART_PIXELS as S} from '../src/render-scale.ts';
import {forestWall} from '../src/forest-wall.ts';
import {lanternForest,woodlandLevel,woods} from '../src/woodlands.ts';

function render(map){
  const {forest}=woodlandLevel(map,[]);
  const width=forest.surface.length*S;
  const pixels=new Uint8Array(width*Math.max(...forest.surface)*S);
  forestWall((x,y,w,h,ink)=>{
    if(!ink)throw new Error('Missing rock colour');
    for(let v=y;v<y+h;v++)pixels.fill(1,v*width+x,v*width+x+w);
  },forest);
  return (x,y)=>pixels[y*width+x];
}

for(const [slug,left,right,floor,lip] of [
  ['oak',72,75,29,38],['vault',64,67,24,41]
]){
  const map=woods.find(m=>m.slug===slug);
  test(map.name+' has continuous rock behind the ladder and an uneven open rim',()=>{
    const painted=render(map);
    const heights=new Set();
    for(let x=left*S;x<right*S;x++){
      let y=floor*S;
      while(painted(x,y))y++;
      assert.ok(y>=(lip-1.5)*S,`sky visible underground at ${x},${y}`);
      heights.add(y);
    }
    assert.ok(heights.size>=5);
  });
}

test('Lantern Forest keeps the lake and open ravine clear',()=>{
  const painted=render(lanternForest);
  assert.equal(painted(30*S,24*S),0);
  assert.equal(painted(73*S,13*S),0);
});
