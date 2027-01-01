import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {barkMargin,paintTrunk} from '../src/forest-trunk.ts';
import {cuttableOak} from '../src/woodland-art.ts';
import {Material} from '../src/generator.ts';
import {ART_PIXELS as S} from '../src/render-scale.ts';
import {lanternForest,woodlandLevel} from '../src/woodlands.ts';

const hill=woodlandLevel(lanternForest,[]).forest.surface.slice(54,62);
test('Crown Walk bark follows cuts from both sides and restores the original grain on reload',t=>{
  globalThis.document={createElement(){
    const canvas={};
    const ctx={
      fillRect(x,y,w,h){
        canvas.data??=new Array(canvas.width*canvas.height);
        for(let v=y;v<y+h;v++)canvas.data.fill(this.fillStyle,v*canvas.width+x,v*canvas.width+x+w);
      },
      drawImage(source){canvas.data=source.data.slice();},
      clearRect(x,y,w,h){
        for(let v=y;v<y+h;v++)canvas.data.fill(null,v*canvas.width+x,v*canvas.width+x+w);
      }
    };
    canvas.getContext=()=>ctx;
    return canvas;
  }};
  t.after(()=>delete globalThis.document);
  const root=new Group(),solid=new Uint8Array(4*7).fill(Material.Wood);
  const update=cuttableOak(root,{x:1,y:1,width:2,top:6},4,true);
  const [mesh]=root.children,map=mesh.material.map,canvas=map.image;
  update(solid);
  const intact=canvas.data.slice(),version=map.version;
  const at=(x,y)=>(canvas.height-y-1)*canvas.width+barkMargin+x;
  solid[0]=0;
  update(solid);
  assert.equal(map.version,version,'unrelated edits leave the texture alone');
  for(const column of [1,2]){
    solid.fill(Material.Wood);
    solid[4+column]=0;
    update(solid);
    for(let y=0;y<S;y++)for(let x=0;x<2*S;x++){
      assert.equal(!!canvas.data[at(x,y)],Math.floor(x/S)!==column-1);
    }
    const edge=at((column-1)*S,S);
    assert.notDeepEqual(canvas.data.slice(edge,edge+S),intact.slice(edge,edge+S));
  }
  update(solid.fill(0));
  assert.equal(mesh.visible,false);
  update(solid.fill(Material.Wood));
  assert.ok(mesh.visible);
  assert.deepEqual(canvas.data,intact);
});

for(const [name,profile] of [
  ['Lantern Forest hill',hill],
  ['reverse slope',hill.slice().reverse()],
  ['flat bank',new Uint8Array(8).fill(26)],
  ['cliff edge',Uint8Array.of(20,20,20,20,26,26,26,26)]
]){
  test('tree base reaches the soil across its width on the '+name,()=>{
    const cx=4*S,top=36*S,width=profile.length*S;
    const mask=new Uint8Array(width*top);
    paintTrunk((x,y,w,h,ink)=>{
      assert.ok(Number.isInteger(x+y+w+h) && w>0 && h>0 && ink);
      for(let v=y;v<y+h;v++)mask.fill(1,v*width+x,v*width+x+w);
    },profile,cx,top,false);
    for(let x=cx-S;x<cx+S;x++){
      const ground=profile[Math.floor(x/S)]*S;
      for(let y=ground-4;y<=ground+S;y++){
        assert.ok(mask[y*width+x],`gap at (${x},${y})`);
      }
    }
  });
}
