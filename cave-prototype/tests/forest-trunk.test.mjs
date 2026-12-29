import test from 'node:test';
import assert from 'node:assert/strict';
import {paintTrunk} from '../src/forest-trunk.ts';
import {ART_PIXELS as S} from '../src/render-scale.ts';
import {lanternForest,woodlandLevel} from '../src/woodlands.ts';

const hill=woodlandLevel(lanternForest,[]).forest.surface.slice(54,62);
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
