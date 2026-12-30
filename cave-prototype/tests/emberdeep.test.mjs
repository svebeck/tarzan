import assert from 'node:assert/strict';
import test from 'node:test';
import { CAVE_BACK, LIQUID_FRONT, geology, liquidGeometry } from '../src/art.ts';
import { Group } from 'three';
import { stormParticles } from '../src/storm-art.ts';
import { Weather } from '../src/weather.ts';
import { monsoon } from '../src/jungle-levels.ts';
import { portalFrame } from '../src/emberdeep.ts';
import { Lagoon, WATER_EDGE } from '../src/lagoon.ts';
import { environmentLevel } from '../src/environments.ts';
import { CAMERA_DISTANCE, CAMERA_LIFT } from '../src/render-scale.ts';
import { rungLift } from '../src/climber.ts';
import { fluidPatches } from '../src/fluid-surface.ts';
import { Material, WIDTH, HEIGHT } from '../src/generator.ts';
import { AMBUSH_CHAPTER, LAST_CHAPTER, MOUNTAIN_CHAPTERS, STORY_ORDER, emberSceneFor, storyChapter } from '../src/story.ts';

test('Beach Island projects the full lagoon to the painted horizon at every camera height',()=>{
  const sea=new Lagoon();
  for(const height of [15.8,19,24]) {
    const spans=[23,28.3,31.3].map(cy=>{
      const center=sea.centerY(32,cy,-.65,height);
      sea.update(1,32,center,height*16/9,height,null);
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

test('foreground waves cover both banks and share the moving horizon and weather',()=>{
  const sea=new Lagoon();
  for(const id of STORY_ORDER) {
    const chapter=storyChapter(id);
    if(chapter.environment!=='island' && chapter.environment!=='swamp')continue;
    sea.setSwamp(chapter.level.jungle,chapter.rain);
    const front=sea.foreground(chapter.level.island?.dryDock);
    // Only the raised dock keeps the ocean surface off its stone floor.
    const dock=front.material.uniforms.dryDock.value;
    assert.deepEqual(dock.toArray(),id===203 ? [35,64] : [0,0]);
    const {material,position,geometry}=front;
    const {width,height}=geometry.parameters;
    assert.ok(position.z>.65 && position.z<1);
    assert.ok(position.x-width/2<=0 && position.x+width/2>=WIDTH);
    const top=position.y+height/2-position.z*CAMERA_LIFT/CAMERA_DISTANCE;
    assert.ok(top>=Math.max(sea.banks.value.z,sea.banks.value.w));
    assert.equal(material.depthWrite,false);
    assert.ok(material.transparent);
    for(const key of ['seaView','seaTime','seaMap','rainMix','banks']) {
      assert.equal(material.uniforms[key],sea[key]);
    }
    geometry.dispose();material.dispose();
  }
});

test('swamp reflections span each pool to the temple waterline, including the raised pools',()=>{
  const sea=new Lagoon();
  for(const id of STORY_ORDER) {
    const chapter=storyChapter(id);
    if(chapter.environment!=='swamp') continue;
    const {pools}=chapter.level.jungle;
    sea.setSwamp(chapter.level.jungle);
    assert.ok(sea.marsh.value);
    for(const [i,[left,right,surface]] of pools.entries()) {
      const cx=(left+right)/2,height=19;
      const edge=surface-LIQUID_FRONT*CAMERA_LIFT/CAMERA_DISTANCE;
      assert.equal(sea.banks.value.getComponent(Math.min(i,1)+2),edge);
      const [dive,standing,jump]=[-4,4,7].map(offset=>{
        const center=sea.centerY(cx,surface+offset,-.65,height);
        sea.update(1,cx,center,height*16/9,height,null);
        const horizon=sea.seaView.value.z;
        assert.ok(Math.abs((center+height/2-horizon)/height*941-586)<1e-6);
        return horizon-edge;
      });
      assert.ok(dive>(LIQUID_FRONT-CAVE_BACK)*CAMERA_LIFT/CAMERA_DISTANCE);
      assert.ok(dive<standing);
      assert.ok(Math.abs(jump-standing-3)<1/22);
    }
  }
  sea.setSwamp();
  assert.equal(sea.marsh.value,false);
  assert.equal(sea.banks.value.w,WATER_EDGE);
  assert.equal(sea.shoreUV.value,1-545/941);
});

test('muddy water tints the player green in the jungle and brown in the forest creek',()=>{
  for(const environment of ['swamp','forest']) {
    const {water,solid,swamp}=environmentLevel(environment).level.layout;
    const patches=fluidPatches(water,solid,WIDTH,HEIGHT,0,false,undefined,swamp);
    assert.ok(patches.some(p=>p.mud===1));
    const tint=liquidGeometry(patches,false,true,false,environment==='swamp');
    const color=tint.getAttribute('color');
    assert.equal(color.getY(0)>color.getX(0),environment==='swamp');
    tint.dispose();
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
    assert.equal(emberSceneFor(chapter),chapter.environment ?? (home ? 'start' : chapter.mountain!==undefined ? 'snow' : 'cave'),chapter.name);
    const frame=portalFrame(chapter);
    if(id===LAST_CHAPTER) {
      assert.equal(frame,null);
      continue;
    }
    assert.equal(frame.x,chapter.portal.x);
    assert.equal(frame.center,frame.base+1.6);
    for(let col=Math.floor(frame.x)-1;col<=Math.floor(frame.x)+1;col++) {
      for(let row=0;row<5;row++) {
        const y=Math.round(frame.base)+row;
        assert.equal(chapter.level.layout.solid[col+y*WIDTH],Material.Air,
          `${chapter.name} obstructs the full-size portal at ${col},${y}`);
      }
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
    const deposit=geometry.getAttribute('deposits');
    // Signed strata must reach the shader as -1, never 255.
    const negative=[Material.Granite,Material.DenseObsidian,Material.Starstone,Material.Uraninite].indexOf(material);
    const positive=[Material.Tungsten,Material.Crystal,Material.OilShale,Material.Glass].indexOf(material);
    for(let i=0;i<deposit.count;i++)for(let lane=0;lane<4;lane++){
      assert.equal(deposit.array[i*4+lane],lane===negative?-1:lane===positive?1:0);
    }
    for(const key of ['minerals','ground','weather','deposits']) {
      const mask=geometry.getAttribute(key);
      assert.equal(mask.count,geometry.getAttribute('position').count);
      const n=mask.itemSize;
      signature.push(...mask.array.slice(0,n));
      assert.deepEqual(mask.array.slice(0,n),mask.array.slice(n,2*n));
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

test('natural walls extend their actual texture past the bank across mixed strata',()=>{
  for(const [a,b] of [[Material.Sand,Material.Sand],[Material.Sand,Material.Stone],
    [Material.Stone,Material.Bedrock],[Material.Clay,Material.Gravel],
    [Material.Foundation,Material.Foundation],[Material.Wood,Material.Wood]]){
    for(const dy of [-1,1]){
      const edge=[{x:5,y:7,material:a},{x:5,y:7+dy,material:b}];
      const mesh=geology({faces:[],edges:[edge],version:0});
      const {position,minerals}=mesh.attributes;
      assert.equal(position.count,12,'reuse the original edge strip');
      const natural=a!==Material.Foundation && a!==Material.Wood;
      for(let i=0;i<position.count;i++){
        const extension=(5-position.getX(i))*dy;
        if(extension>0)assert.equal(minerals.getZ(i),6);
      }
      mesh.computeBoundingBox();
      const outer=dy>0 ? mesh.boundingBox.min.x : mesh.boundingBox.max.x;
      assert.equal((5-outer)*dy>0,natural);
      mesh.dispose();
    }
  }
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
    assert.equal(position.getY(i)+depth.getX(i),33.5);
  }
  assert.ok(underRamp>0);
  geometry.dispose();
});

test('submerged banks use the existing pool channel on both sides and at diagonal cuts',()=>{
  const width=10, height=10;
  for(const material of [Material.Sand,Material.Stone]){
    const water=new Float32Array(width*height),solid=new Uint8Array(width*height).fill(material);
    for(let y=2;y<9;y++)for(let x=2;x<8;x++){
      if(x===2 && y===2)continue;
      solid[x+y*width]=0;
      if(y<7)water[x+y*width]=1;
    }
    const patches=fluidPatches(water,solid,width,height,0);
    const body=liquidGeometry(patches),tint=liquidGeometry(patches,false,true);
    const {position,waterData}=body.attributes;
    const contacts=new Set();
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const value=waterData.getW(i);
      assert.ok(value>=0 && value<=1);
      if(z!==Math.fround(LIQUID_FRONT) || x>=3 && x<=7 && y>=3)assert.ok(value===0);
      if(value===1)contacts.add(`${x},${y}`);
    }
    for(const point of ['2,4.5','8,4.5','4.5,2','2.5,3','3,2.5'])assert.ok(contacts.has(point),point);
    // The foreground tint must fade at the same terrain edge as the pool.
    const tintData=tint.attributes.waterData,tintPosition=tint.attributes.position;
    const tintContacts=new Set();
    for(let i=0;i<tintData.count;i++)if(tintData.getW(i)===1)
      tintContacts.add(`${tintPosition.getX(i)},${tintPosition.getY(i)}`);
    assert.deepEqual(tintContacts,contacts);
    body.dispose();
    tint.dispose();
  }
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

test('Monsoon rain stops at the river and the vault roof, and the next lagoon clears',()=>{
  const sea=new Lagoon(),root=new Group();
  const rain=stormParticles(root),storm=new Weather(storyChapter(monsoon.id)),drops=root.children[0];
  sea.setSwamp(monsoon,true);
  sea.update(4.23,30,27,24,16,null);
  assert.ok(sea.monsoonLight.value>0);
  for(const [x,y,top] of [[30,24,25-LIQUID_FRONT/7],[51,30,32]]) {
    rain(4.23,x,y,2,6,storm);
    assert.ok(drops.count>0);
    for(let i=0;i<drops.count;i++) {
      const m=drops.instanceMatrix.array,j=i*16;
      assert.ok(m[j+13]-m[j+14]/7-m[j+5]/2>=top-1/22);
    }
  }
  sea.setSwamp(storyChapter(25).level.jungle);
  sea.update(4.23,30,27,24,16,null);
  assert.equal(sea.monsoonLight.value,-1);
});
