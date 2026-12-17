import assert from 'node:assert/strict';
import test from 'node:test';
import { CAVE_BACK, LIQUID_FRONT, geology, liquidGeometry } from '../src/art.ts';
import { portalFrame } from '../src/emberdeep.ts';
import { Lagoon, islandCenterY, WATER_EDGE } from '../src/lagoon.ts';
import { CAMERA_DISTANCE, CAMERA_LIFT } from '../src/render-scale.ts';
import { rungLift } from '../src/climber.ts';
import { fluidPatches } from '../src/fluid-surface.ts';
import { Material, WIDTH, HEIGHT } from '../src/generator.ts';
import { AMBUSH_CHAPTER, LAST_CHAPTER, MOUNTAIN_CHAPTERS, STORY_ORDER, emberSceneFor, storyChapter } from '../src/story.ts';

test('Beach Island projects the full lagoon to the painted horizon at every camera height',()=>{
  const sea=new Lagoon();
  for(const height of [15.8,19,24]) {
    const spans=[23,28.3,31.3].map(cy=>{
      const center=islandCenterY(cy,-.65,height);
      sea.update(1,32,center,height*16/9,height);
      const horizon=sea.seaView.value.z;
      const row=(center+height/2-horizon)/height*941;
      assert.ok(Math.abs(row-545)<1e-6);
      return horizon-WATER_EDGE;
    });
    const [dive,standing,jump]=spans;
    assert.ok(dive>(LIQUID_FRONT-CAVE_BACK)*CAMERA_LIFT/CAMERA_DISTANCE);
    assert.ok(dive<standing);
    assert.ok(Math.abs(jump-standing-3)<1/22);
  }
});

test('opposite hands and boots stay planted on a rung while the other pair reaches',()=>{
  for(let y=0;y<22;y++) {
    const left=y+rungLift(y),right=y+rungLift((y+11)%22);
    if(y<=11) assert.equal(right,11);
    if(y>=11) assert.equal(left,22);
  }
});

test('every story map has a backdrop and its portal fits the passage',()=>{
  assert.equal(emberSceneFor(null),'cave');
  for(const id of STORY_ORDER) {
    const chapter=storyChapter(id);
    const home=id===0 || id===LAST_CHAPTER;
    assert.equal(emberSceneFor(chapter),chapter.environment ?? (home ? 'start' : MOUNTAIN_CHAPTERS.includes(id) ? 'snow' : 'cave'),chapter.name);
    const frame=portalFrame(chapter);
    if(id===LAST_CHAPTER) {
      assert.equal(frame,null);
      continue;
    }
    assert.equal(frame.x,chapter.portal.x);
    assert.ok(frame.center>frame.base && frame.scale>0 && frame.scale<=1);
    for(let row=0;row<Math.ceil(4.5*frame.scale);row++) {
      const tile=Math.floor(frame.x)+(Math.round(frame.base)+row)*WIDTH;
      assert.equal(chapter.level.layout.solid[tile],Material.Air,chapter.name);
    }
  }
});

test('mixed terrain keeps distinct shader masks on faces and exposed edges',()=>{
  const masks=new Set();
  for(const material of Object.values(Material)) {
    if(material===Material.Air) continue;
    const a={x:1,y:2,material},b={x:2,y:2,material},c={x:2,y:1,material};
    const geometry=geology({faces:[[a,b,c]],edges:[[a,b]],version:0});
    const signature=[];
    for(const key of ['minerals','ground','weather']) {
      const mask=geometry.getAttribute(key);
      assert.equal(mask.count,geometry.getAttribute('position').count);
      signature.push(...mask.array.slice(0,4));
      assert.deepEqual(mask.array.slice(0,4),mask.array.slice(4,8));
    }
    assert.ok(!masks.has(signature.join()),'duplicate mask for material '+material);
    masks.add(signature.join());
    geometry.dispose();
  }
});

test('exposed edges blend both endpoints and rock overhangs leave the contour intact',()=>{
  const left={x:4.5,y:8,material:Material.Clay};
  const right={x:5.5,y:8,material:Material.Bedrock};
  const edges=[[right,left]];
  const original=structuredClone(edges);
  const geometry=geology({faces:[],edges,version:0});
  const position=geometry.getAttribute('position'),ore=geometry.getAttribute('minerals');
  const ground=geometry.getAttribute('ground');
  assert.deepEqual(edges,original);
  assert.equal(ore.count,position.count);
  assert.equal(ground.count,position.count);
  for(let i=0;i<position.count;i++){
    const clay=position.getX(i)===left.x;
    assert.equal(ore.getX(i),Number(clay));
    assert.equal(ground.getW(i),Number(!clay));
  }
  geometry.computeBoundingBox();
  assert.equal(geometry.boundingBox.min.y,left.y-.5);
  geometry.dispose();

  const floor=geology({faces:[],edges:[[left,right]],version:0});
  floor.computeBoundingBox();
  assert.equal(floor.boundingBox.max.y,left.y);
  floor.dispose();
});

test('bedrock chips extend into the passage on either wall and stay shallow underfoot',()=>{
  const left={x:3,y:6,material:Material.Bedrock};
  const right={...left,x:4},top={...left,y:7};
  function bounds(a,b) {
    const edges=[[a,b]],before=structuredClone(edges);
    const geometry=geology({faces:[],edges,version:0});
    assert.deepEqual(edges,before);
    const positions=geometry.getAttribute('position');
    const front=[],rear=[];
    for(let i=0;i<positions.count;i++){
      const points=positions.getZ(i)>0 ? front : rear;
      points.push({x:positions.getX(i),y:positions.getY(i)});
    }
    geometry.dispose();
    return {front,rear};
  }
  const west=bounds(left,top),east=bounds(top,left);
  assert.ok(west.front.some(p=>p.x<left.x) && west.front.every(p=>p.x<=left.x));
  assert.ok(east.front.some(p=>p.x>left.x) && east.front.every(p=>p.x>=left.x));
  const {front,rear}=bounds(left,right);
  const near=Math.max(...front.map(p=>p.y)),far=Math.max(...rear.map(p=>p.y));
  assert.ok(near>left.y && near<left.y+.15);
  assert.ok(far>near && far<left.y+.3);
});

test('The Tollworks uses the pool surface for lighting beneath the submerged launch ramp',()=>{
  const {water,solid}=storyChapter(AMBUSH_CHAPTER).level.layout;
  const patches=fluidPatches(water,solid,WIDTH,HEIGHT,0);
  const geometry=liquidGeometry(patches);
  const position=geometry.getAttribute('position'),depth=geometry.getAttribute('waterData');
  let underRamp=0;
  for(let i=0;i<position.count;i++) {
    if(position.getX(i)<50 || position.getX(i)>60 || position.getY(i)>30) continue;
    if(position.getX(i)<55) underRamp++;
    assert.equal(position.getY(i)+depth.getX(i),34);
  }
  assert.ok(underRamp>0);
  geometry.dispose();
});

test('water shading uses local depth and fluid type regardless of elevation',()=>{
  function pool(y,icy,mud) {
    const water=new Float32Array(8*50),swamp=new Float32Array(water.length);
    for(let row=y;row<y+3;row++) for(let x=2;x<6;x++) {
      water[row*8+x]=1;
      swamp[row*8+x]=mud;
    }
    const patches=fluidPatches(water,new Uint8Array(water.length),8,50,0,false,undefined,swamp);
    const geometry=liquidGeometry(patches,false,false,icy);
    const data=geometry.getAttribute('waterData');
    assert.equal(data.count,geometry.getAttribute('position').count);
    assert.equal(data.getY(0),mud);
    assert.equal(data.getZ(0),Number(icy));
    const depths=Array.from({length:data.count},(_,i)=>data.getX(i));
    geometry.dispose();
    return depths;
  }
  const shallow=pool(4,true,0);
  assert.ok(Math.max(...shallow)>2);
  assert.deepEqual(shallow,pool(38,false,0));
  pool(8,false,1);
});
