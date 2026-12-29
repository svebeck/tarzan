import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {Material,WIDTH} from '../src/generator.ts';
import {islandPiers} from '../src/pier-art.ts';
import {storyChapter} from '../src/story.ts';
import {LAGOON_Y} from '../src/environments.ts';

test('pier braces and submerged piles attach to the underside of the original timber',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>{delete globalThis.document;});
  for(const id of [201,203,205,207,210,212,214]){
    const {solid}=storyChapter(id).level.layout;
    const anchors=[],root=new Group();
    islandPiers(root,solid,anchors);
    assert.ok(anchors.length>0);
    for(const {group,cell} of anchors){
      assert.equal(solid[cell],Material.Wood);
      assert.equal(solid[cell-WIDTH],Material.Air);
      assert.equal(Math.floor(group.position.x),cell%WIDTH);
      if(group.material.transparent){
        const h=group.geometry.parameters.height;
        assert.equal(group.position.y+h/2,LAGOON_Y);
        const bottom=group.position.y-h/2;
        assert.ok(solid[cell%WIDTH+(bottom-1)*WIDTH]);
        assert.ok(anchors.some(a=>a.cell===cell && !a.group.material.transparent));
      }
    }
  }
});
