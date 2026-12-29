import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, HEIGHT, SHELF, Material } from '../src/cave.ts';
import { generate } from '../src/generator.ts';
import { contour } from '../src/contour.ts';
import { geology, PACKED_SNOW_FRONT, ROCK_FRONT } from '../src/art.ts';
import { Game } from '../src/game.ts';
import { keyboardAim } from '../src/tool-aim.ts';
import { DigHints } from '../src/dig-hints.ts';

await RAPIER.init();

function gameWithPickaxe() {
  const game=new Game();
  game.owned.add('pickaxe');
  return game;
}

test('seeded cave layouts vary beyond the starting grotto and retain a solid rim', () => {
  const first = generate(1479), other = generate(1480);
  assert.deepEqual(first, generate(1479));
  let different = 0;
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    const i = x + y * WIDTH;
    if (x > 35 && !!first[i] !== !!other[i]) different++;
    if (!x || !y || x === WIDTH-1 || y === HEIGHT-1) assert.equal(first[i], Material.Bedrock);
  }
  assert.ok(different > 300);
});

test('all Unity square masks have the expected filled area and contour count', () => {
  const areas = [0,.125,.125,.5,.125,.75,.5,.875,.125,.5,.75,.875,.5,.875,.875,1];
  for (let mask = 0; mask < 16; mask++) {
    const solid = Uint8Array.from([1,2,8,4], bit => Number(!!(mask & bit)));
    const {faces, edges} = contour(solid, 2, 2, 0, 0, 0);
    let twiceArea = 0;
    for (const polygon of faces) for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i+1) % polygon.length];
      twiceArea += a.x*b.y - b.x*a.y;
    }
    assert.equal(Math.abs(twiceArea)/2, areas[mask]);
    assert.equal(edges.length, [0,15].includes(mask) ? 0 : [5,10].includes(mask) ? 2 : 1);
  }
});

test('the loose snow face overlaps the packed base on a slope', () => {
  const a={x:4,y:5,material:Material.Snow},b={x:4.5,y:5.5,material:Material.Snow};
  const geometry=geology({faces:[],edges:[[a,b]],version:0});
  const positions=geometry.getAttribute('position');
  for(const end of [a,b]) {
    const ys=[];
    for(let i=0;i<positions.count;i++) {
      if(positions.getZ(i)>1.4 && positions.getX(i)===end.x) ys.push(positions.getY(i));
    }
    assert.ok(Math.min(...ys)<end.y && Math.max(...ys)>end.y+.4);
  }
  geometry.dispose();
});

test('packed snow covers held tools below the lip, including mixed slopes in both directions',()=>{
  for(const direction of [-1,1]) {
    const a={x:4,y:5,material:Material.Snow};
    const b={x:4.5,y:5+.5*direction,material:Material.Snow};
    const c={x:4.5,y:4,material:Material.Ice};
    const chunk={faces:[[a,b,c]],edges:[[a,b]],version:0};
    const geometry=geology(chunk);
    const positions=geometry.getAttribute('position');
    for(let i=0;i<3;i++)assert.equal(positions.getZ(i),Math.fround(PACKED_SNOW_FRONT));
    assert.ok(PACKED_SNOW_FRONT>1.3 && PACKED_SNOW_FRONT<1.48);
    geometry.dispose();

    // Digging the drift away must also remove its foreground mask.
    a.material=b.material=Material.Ice;
    const exposed=geology(chunk);
    const face=exposed.getAttribute('position');
    for(let i=0;i<3;i++)assert.equal(face.getZ(i),Math.fround(ROCK_FRONT));
    exposed.dispose();
  }
});

test('mining at a four-chunk junction refreshes every touching contour', () => {
  const cave = new Cave();
  const x = 16, y = 16, i = x + y*WIDTH;
  assert.ok(cave.solid[i] > Material.Bedrock);
  const before = new Map(cave.chunks);
  for (let n=0; n<3 && cave.solid[i]; n++) cave.dig(x,y,x+.5,y+.5);
  assert.equal(cave.solid[i], Material.Air);
  const after = cave.chunks;
  for (const id of [0,1,cave.columns,cave.columns+1]) assert.notEqual(after.get(id),before.get(id));
  assert.equal(after.get(3),before.get(3));
});

test('mouse aim targets adjacent terrain at any cursor distance and stops at a one-tile gap', () => {
  const game=gameWithPickaxe();
  try {
    game.player.setTranslation({x:20.5,y:20.5},true);
    game.cave.solid.fill(Material.Air);
    const near=21+20*WIDTH, behind=22+20*WIDTH, distant=25+20*WIDTH;
    game.cave.solid[near]=game.cave.solid[behind]=game.cave.solid[distant]=Material.Clay;
    const target=game.digTarget(40,0);
    assert.deepEqual(target,{x:21,y:20});
    assert.deepEqual(game.digTarget(.25,0),target);
    assert.ok(game.dig(target.x,target.y,false,{x:40,y:0}));
    assert.equal(game.cave.solid[near],Material.Air);
    assert.equal(game.cave.solid[behind],Material.Clay);
    assert.equal(game.digTarget(40,0),null);
    assert.equal(game.digTarget(1,0,false,true),null);
    assert.equal(game.cave.dig(22,20,20.5,20.5),false);

    game.player.setTranslation({x:21.5,y:20.5},true);
    assert.deepEqual(game.digTarget(40,0),{x:22,y:20});
    game.player.setTranslation({x:20.5,y:20.5},true);

    game.cave.solid[near]=Material.Bedrock;
    assert.equal(game.digTarget(40,0),null);
    game.cave.solid[near]=game.cave.solid[behind]=Material.Air;
    assert.equal(game.digTarget(40,0),null);
  } finally { game.dispose(); }
});

test('blocked tool strikes report the material on the reachable surface', () => {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Bedrock,0,20*WIDTH);
  for(let y=20;y<=23;y++) {
    solid[21+y*WIDTH]=Material.Stone;
    solid[22+y*WIDTH]=Material.Obsidian;
  }
  solid[22+20*WIDTH]=Material.Dirt;
  const game=new Game(undefined,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x:20.5,y:20.81},pickups:[],crates:[],startingGear:['shovel','drill']
  });
  try {
    game.step(0);
    assert.equal(game.digTarget(1,0,'shovel'),null);
    assert.equal(game.terrainImpact({x:1,y:0},1.55,true)?.material,Material.Stone);
    assert.equal(game.terrainImpact({x:-1,y:0},1.55,true),null);
    game.player.setTranslation({x:19.5,y:20.81},true);
    assert.equal(game.terrainImpact({x:1,y:0},1.55,true),null);
    game.step(0,{drill:true,vertical:-1});
    assert.equal(game.drillImpact?.material,Material.Bedrock);
    assert.equal(game.drilling,false);
  } finally { game.dispose(); }
});

test('tool thoughts match the blocked surface and equipment, and stay quiet while digging works',()=>{
  const {Stone,Clay,Obsidian,Tungsten,Bedrock,Ice}=Material;
  for(const [wall,tool,gear,expected] of [
    [Clay,'hands',['shovel','pickaxe'],'shovel'],
    [Stone,'shovel',['pickaxe','drill'],'pickaxe'],
    [Ice,'hands',['pickaxe'],'pickaxe'],
    [Obsidian,'shovel',['pickaxe','drill'],'drill'],
    [Obsidian,'shovel',['pickaxe'],'pickaxe'],
    [Obsidian,'pickaxe',['drill'],undefined],
    [Tungsten,'pickaxe',['drill'],'drill'],
    [Tungsten,'shovel',['pickaxe'],'drill'],
    [Bedrock,'shovel',['pickaxe','drill'],'bedrock'],
  ]){
    const solid=new Uint8Array(WIDTH*HEIGHT);
    solid.fill(Bedrock,0,20*WIDTH);
    for(let y=20;y<24;y++)solid[21+y*WIDTH]=wall;
    const game=new Game(undefined,{
      layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
      spawn:{x:20.5,y:20.81},pickups:[],crates:[],startingGear:tool==='hands'?gear:[tool,...gear]
    });
    try {
      game.step(0);
      const p=game.player.translation(),direction={x:1,y:0};
      const hit=tool==='shovel'?game.shovelImpact(direction):game.terrainImpact(direction,1.55,true);
      assert.equal(hit?.material,wall);
      for(const keyboard of [true,false]){
        const hints=new DigHints();
        const swing=t=>hints.blocked(game,tool,{direction,keyboard},hit,t);
        swing(0);
        assert.equal(hints.current(p,0),undefined);
        swing(.6);
        assert.equal(hints.current(p,.6),expected);
        for(let t=1;t<=4;t+=.5)swing(t);
        assert.equal(hints.current(p,4),undefined);
        swing(9);
        swing(9.6);
        assert.equal(hints.current(p,9.6),expected);
        assert.equal(hints.current({x:p.x-4,y:p.y},10),undefined);
        assert.equal(hints.current(p,10),undefined);
      }
    } finally { game.dispose(); }
  }
});

function diggingRoom(material,openAt) {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  for(let y=16;y<=24;y++)for(let x=16;x<=24;x++){
    if(!openAt(x,y))solid[x+y*WIDTH]=material;
  }
  const game=new Game(undefined,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x:20.5,y:20.81},pickups:[],crates:[],startingGear:['pickaxe','shovel','drill']
  });
  for(let i=0;i<60;i++)game.step(0);
  return game;
}

test('snow and sand take four pickaxe strikes or one shovel scoop, with a shovel thought on the first strike',()=>{
  for(const material of [Material.Snow,Material.Sand])for(const side of [-1,1]){
    for(const tool of ['pickaxe','shovel']){
      const solid=new Uint8Array(WIDTH*HEIGHT);
      solid.fill(Material.Stone,0,20*WIDTH);
      for(let y=20;y<=21;y++)solid[20+side+y*WIDTH]=material;
      const game=new Game(undefined,{
        layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
        spawn:{x:20.5,y:20.81},pickups:[],crates:[],startingGear:['pickaxe','shovel']
      });
      game.step(0);
      try{
        const p=game.player.translation(),hints=new DigHints(),direction={x:side,y:0};
        const strikes=tool==='pickaxe'?4:1;
        const target=game.digTarget(side,0,tool,true);
        assert.ok(target);
        const tile=target.x+target.y*WIDTH;
        for(let n=1;n<=strikes;n++){
          const before=game.cave.solid[tile];
          assert.equal(before,material);
          assert.ok(game.dig(target.x,target.y,tool,direction,true));
          hints.dug(tool,before,target.x+.5,target.y+.5,n*.4);
          assert.equal(hints.current(p,n*.4),tool==='pickaxe'?'shovel':undefined);
          assert.equal(game.cave.solid[tile],n===strikes?Material.Air:material);
          for(let t=0;t<15;t++)game.step(0);
        }
      }finally{game.dispose();}
    }
  }
});

test('a shovel tip fades during repeated swings and clears on a different tool or material',()=>{
  const hints=new DigHints(),p={x:20,y:20};
  for(let t=0;t<4;t+=.4)hints.dug('pickaxe',Material.Sand,21,20,t);
  assert.equal(hints.current(p,4),undefined);
  hints.dug('pickaxe',Material.Snow,21,20,9);
  assert.equal(hints.current(p,9),'shovel');
  hints.dug('shovel',Material.Snow,21,20,9.4);
  assert.equal(hints.current(p,9.4),undefined);
  hints.dug('pickaxe',Material.Snow,21,20,10);
  hints.dug('pickaxe',Material.Ice,21,20,10.4);
  assert.equal(hints.current(p,10.4),undefined);
});

test('all eight directions cut the previewed terrain with keyboard and pointer aim',()=>{
  for(const [dx,dy] of [[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]]){
    const direction=keyboardAim(dx,dy,1);
    for(const tool of ['pickaxe','shovel','hands','drill'])for(const keyboard of [true,false]){
      if(tool==='drill' && !keyboard)continue;
      const game=diggingRoom(tool==='hands'?Material.Snow:Material.Clay,(x,y)=>x===20 && (y===20 || y===21));
      try {
        const label=JSON.stringify({tool,keyboard,dx,dy});
        const p=game.player.translation(),cave=game.cave,before=cave.solid.slice();
        let tiles;
        if(tool==='drill'){
          tiles=cave.drillTiles(p.x,p.y,direction.x,direction.y);
          game.step(0,{drill:true,drillAim:direction});
        }else{
          const target=game.digTarget(direction.x,direction.y,tool,keyboard);
          assert.ok(target,label);
          tiles=game.digTiles(target.x,target.y,tool,direction,keyboard);
          assert.ok(game.dig(target.x,target.y,tool,direction,keyboard),label);
        }
        assert.ok(tiles.some(i=>{
          const x=i%WIDTH,y=Math.floor(i/WIDTH);
          return (dx ? (x-20)*dx>0 : x===20) && (!dy || (y+.5-p.y)*dy>0);
        }),label);
        if(tool==='hands'){
          assert.ok(cave.damage[tiles[0]]>0,label);
        }else{
          for(const i of tiles)before[i]=Material.Air;
          assert.ok(before.every((m,i)=>cave.solid[i]===m),label);
        }
      } finally { game.dispose(); }
    }
  }
});

test('upward swings stop at a protected ceiling even with soft ground above it',()=>{
  const game=diggingRoom(Material.Clay,(_,y)=>y===20 || y===21);
  try {
    const ceiling=20+22*WIDTH;
    game.cave.solid[ceiling]=Material.Bedrock;
    for(const tool of ['pickaxe','shovel']){
      assert.equal(game.digTarget(0,1,tool,true),null);
      assert.deepEqual(game.digTiles(20,23,tool,{x:0,y:1},true),[]);
    }
    assert.equal(game.terrainImpact({x:0,y:1},1.55,true)?.material,Material.Bedrock);
  } finally { game.dispose(); }
});

test('a level shovel swing catches a head-height ledge before scooping the floor',()=>{
  for(const side of [-1,1]){
    const game=diggingRoom(Material.Clay,(x,y)=>y>=20 && (y===20 || (x-20)*side<1));
    try {
      assert.deepEqual(game.digTarget(side,0,'shovel',true),{x:20+side,y:21});
    } finally { game.dispose(); }
  }
});

function slopeMiner(side,offset,material=Material.Dirt) {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Dirt,0,20*WIDTH);
  const start=side>0 ? 21 : 0,end=side>0 ? WIDTH : 21;
  solid.fill(material,20*WIDTH+start,20*WIDTH+end);
  return new Game(undefined,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x:21-side*offset,y:21.9},pickups:[],crates:[],startingGear:['pickaxe','shovel']
  });
}

test('digging straight down catches the supporting slope and continues into the floor',()=>{
  for(const side of [-1,1]) for(const [tool,offset,crouch] of [
    ['pickaxe',.16,true],['pickaxe',.4,false],['shovel',.4,false]
  ]){
    const game=slopeMiner(side,offset);
    try {
      const step=()=>game.step(0,{vertical:crouch?-1:0});
      for(let i=0;i<60;i++)step();
      const start=game.player.translation();
      assert.ok(game.grounded && game.groundSlope*side>.9);
      assert.equal(game.crouching,crouch);
      const support={x:side>0?21:20,y:20};
      for(const keyboard of [true,false]){
        assert.deepEqual(game.digTarget(0,-1,tool,keyboard),support);
      }
      for(let i=0;i<6;i++){
        const target=game.digTarget(0,-1,tool,true);
        assert.ok(target);
        assert.ok(game.dig(target.x,target.y,tool,{x:0,y:-1},true));
        for(let j=0;j<35;j++)step();
      }
      assert.equal(game.cave.solid[support.x+support.y*WIDTH],Material.Air);
      assert.ok(game.player.translation().y<start.y-1);
    } finally { game.dispose(); }
  }
});

test('a downhill diagonal digs the lower landing or the slope crest on either side',()=>{
  for(const side of [-1,1])for(const tool of ['pickaxe','shovel'])for(const offset of [.16,-.25]){
    const game=slopeMiner(side,offset);
    try{
      for(let i=0;i<60;i++)game.step(0,{vertical:-1});
      const direction=keyboardAim(-side,-1,-side);
      const landing=offset>0 ? (side>0?19:22)+19*WIDTH : (side>0?21:20)+20*WIDTH;
      const target=game.digTarget(direction.x,direction.y,tool,true);
      assert.ok(target);
      assert.deepEqual(game.digTiles(target.x,target.y,tool,direction,true),[landing]);
      assert.ok(game.dig(target.x,target.y,tool,direction,true));
      assert.ok(game.cave.damage[landing] || !game.cave.solid[landing]);
    } finally { game.dispose(); }
  }
});

test('a downward swing on a hard slope reports the actual blocker without mining past it',()=>{
  const game=slopeMiner(1,.4,Material.Bedrock);
  try {
    for(let i=0;i<60;i++)game.step(0);
    for(const tool of ['pickaxe','shovel'])assert.equal(game.digTarget(0,-1,tool,true),null);
    assert.equal(game.terrainImpact({x:0,y:-1},1.55,true)?.material,Material.Bedrock);
    assert.equal(game.shovelImpact({x:0,y:-1})?.material,Material.Bedrock);
  } finally { game.dispose(); }
});

test('a crouched shovel can scoop the adjacent soft tile on a downward diagonal from flat ground', () => {
  for(const side of [-1,1]) {
    const solid=new Uint8Array(WIDTH*HEIGHT);
    solid.fill(Material.Stone,0,19*WIDTH);
    solid.fill(Material.Sand,19*WIDTH,20*WIDTH);
    const game=new Game(undefined,{
      layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
      spawn:{x:20.5-side*.43,y:20.81},pickups:[],crates:[],startingGear:['shovel']
    });
    try {
      for(let i=0;i<8;i++) game.step(0,{vertical:-1});
      assert.ok(game.crouching);
      const direction=keyboardAim(side,-1,side);
      const target=game.digTarget(direction.x,direction.y,'shovel',true);
      assert.deepEqual(target,{x:20+side,y:19});
      assert.ok(game.dig(target.x,target.y,'shovel',direction,true));
      assert.equal(game.cave.solid[20+19*WIDTH],Material.Sand);
    } finally { game.dispose(); }
  }
});

test('a level shovel swing can scoop dirt in front of the miner at boot height', () => {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Stone,0,20*WIDTH);
  solid[21+19*WIDTH]=Material.Dirt;
  const game=new Game(undefined,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x:20.2,y:20.81},pickups:[],crates:[],startingGear:['shovel']
  });
  try {
    game.step(0);
    assert.deepEqual(game.digTarget(1,0,'shovel',true),{x:21,y:19});
    assert.deepEqual(game.digTarget(40,0,'shovel'),{x:21,y:19});
    assert.equal(game.digTarget(-1,0,'shovel',true),null);
    game.player.setTranslation({x:19.2,y:20.81},true);
    assert.equal(game.digTarget(1,0,'shovel',true),null);
  } finally { game.dispose(); }
});

test('a downward keyboard diagonal hits two tiles side by side from flat ground', () => {
  for(const side of [-1,1]) {
    const game=gameWithPickaxe();
    try {
      game.cave.solid.fill(Material.Air);
      for(let x=17;x<=23;x++) {
        game.cave.solid[x+18*WIDTH]=Material.Clay;
        game.cave.solid[x+19*WIDTH]=Material.Clay;
      }
      game.player.setTranslation({x:20.5-side*.45,y:20.8},true);
      const direction=keyboardAim(side,-1,side);
      const tile=game.digTarget(direction.x,direction.y,false,true);
      assert.deepEqual(tile,{x:20+side,y:19});
      assert.ok(game.dig(tile.x,tile.y,false,direction,true));
      assert.equal(game.cave.solid[20+side+19*WIDTH],Material.Air);
      assert.equal(game.cave.solid[20+side*2+19*WIDTH],Material.Clay);
      assert.equal(game.cave.solid[20+side+18*WIDTH],Material.Clay);
      assert.equal(game.cave.solid[20+19*WIDTH],Material.Air);
      assert.equal(game.cave.mined,2);
    } finally { game.dispose(); }
  }
});

test('left and right pickaxe swings hit the nearest adjacent rows in the first column', () => {
  for(const side of [-1,1]) for(const height of [-1,1]) {
    const game=gameWithPickaxe();
    try {
      game.cave.solid.fill(Material.Air);
      game.player.setTranslation({x:20.5,y:20.5+height*.3},true);
      const direction=keyboardAim(side,0,side);
      const x=20+side,y=20,i=x+y*WIDTH;
      game.cave.solid[i-WIDTH]=game.cave.solid[i]=game.cave.solid[i+WIDTH]=Material.Clay;
      game.cave.solid[i+side]=Material.Clay;
      assert.deepEqual(game.digTarget(direction.x,direction.y,false,true),{x,y});
      const p=game.player.translation();
      assert.deepEqual(game.cave.digTiles(x,y,p.x,p.y,false,direction),[i,i+height*WIDTH]);
      assert.equal(game.cave.mined,0);
      assert.ok(game.dig(x,y,false,direction));
      assert.equal(game.cave.solid[i],Material.Air);
      assert.equal(game.cave.solid[i+height*WIDTH],Material.Air);
      assert.equal(game.cave.solid[i-height*WIDTH],Material.Clay);
      assert.equal(game.cave.solid[i+side],Material.Clay);
    } finally { game.dispose(); }
  }
});

test('a level pickaxe swing clears the low overhang blocking the miner before the wall behind it', () => {
  for(const side of [-1,1]) for(const uphill of [false,true]) {
    const game=gameWithPickaxe();
    try {
      const column=x=>side===1 ? x : WIDTH-1-x;
      for(const crate of game.crates.active.values()) game.crates.smash(crate);
      for(let x=34;x<=64;x++) for(let y=36;y<=49;y++) {
        const floor=uphill && x>=47 ? 41 : 40;
        const roof=x>=49 ? floor : x>=47 ? 41 : 42;
        game.cave.change(column(x),y,y<floor ? Material.Bedrock : y>=roof ? Material.Stone : Material.Air);
      }
      game.player.setTranslation({x:column(43)+.5,y:40.8},true);
      for(let i=0;i<20;i++) game.step(0);
      for(let i=0;i<75;i++) game.step(side);
      const blockedAt=game.player.translation().x;
      assert.ok(game.grounded);
      const overhang={x:column(47),y:41};
      const direction=keyboardAim(side,0,side);
      for(let strike=0;strike<2;strike++) {
        assert.deepEqual(game.digTarget(side,0,false,true),overhang);
        assert.ok(game.dig(overhang.x,overhang.y,false,direction));
        for(let i=0;i<12;i++) game.step(side);
      }
      assert.equal(game.cave.solid[overhang.x+overhang.y*WIDTH],Material.Air);
      assert.equal(game.cave.solid[column(49)+(uphill ? 41 : 40)*WIDTH],Material.Stone);
      assert.ok((game.player.translation().x-blockedAt)*side>.15);
    } finally { game.dispose(); }
  }
});

test('mouse diagonals preview and hit the adjacent triangle even when the ray crosses a side tile first', () => {
  const game=gameWithPickaxe();
  try {
    for(const side of [-1,1]) for(const vertical of [-1,1]) for(const slope of [.4,2.5]) {
      game.cave.solid.fill(Material.Air);
      game.digCooldown=0;
      game.player.setTranslation({x:20.5+side*.4,y:20.5-vertical*.4},true);
      const direction={x:side,y:vertical*slope};
      const x=20+side,y=20+vertical,corner=x+y*WIDTH;
      const triangle=[corner,corner-side,corner-vertical*WIDTH];
      const beyond=[corner+side,corner+vertical*WIDTH];
      for(const tile of [...triangle,...beyond]) game.cave.solid[tile]=Material.Clay;
      assert.deepEqual(game.digTarget(direction.x,direction.y),{x,y});
      const p=game.player.translation();
      assert.deepEqual(game.cave.digTiles(x,y,p.x,p.y,false,direction),triangle);
      assert.ok(game.dig(x,y,false,direction));
      for(const tile of triangle) assert.equal(game.cave.solid[tile],Material.Air);
      for(const tile of beyond) assert.equal(game.cave.solid[tile],Material.Clay);
    }
  } finally { game.dispose(); }
});

test('slightly off-axis mouse aim keeps a horizontal column or a single vertical tile', () => {
  const game=gameWithPickaxe();
  try {
    game.cave.solid.fill(Material.Air);
    const p={x:20.5,y:20.8};
    game.player.setTranslation(p,true);
    const wall=19+20*WIDTH, corner=wall+WIDTH, ceiling=corner+1;
    for(const tile of [wall,corner,ceiling]) game.cave.solid[tile]=Material.Clay;
    const across={x:-1,y:.2}, up={x:-.2,y:1};
    assert.deepEqual(game.digTarget(across.x,across.y),{x:19,y:20});
    assert.deepEqual(game.cave.digTiles(19,20,p.x,p.y,false,across),[wall,corner]);
    assert.deepEqual(game.digTarget(up.x,up.y),{x:20,y:21});
    assert.deepEqual(game.cave.digTiles(20,21,p.x,p.y,false,up),[ceiling]);
  } finally { game.dispose(); }
});

test('a keyboard diagonal targets the corner first even when the ray crosses the side tile first', () => {
  for(const side of [-1,1]) for(const vertical of [-1,1]) {
    const game=gameWithPickaxe();
    try {
      game.cave.solid.fill(Material.Air);
      game.player.setTranslation({x:20.5+side*.4,y:20.5-vertical*.4},true);
      const direction=keyboardAim(side,vertical,side);
      const x=20+side,y=20+vertical,i=x+y*WIDTH;
      const triangle=[i,i-side,i-vertical*WIDTH];
      const beyond=[i+side,i+vertical*WIDTH];
      for(const tile of [...triangle,...beyond]) game.cave.solid[tile]=Material.Clay;
      assert.deepEqual(game.digTarget(direction.x,direction.y,false,true),{x,y});
      const p=game.player.translation();
      assert.deepEqual(game.cave.digTiles(x,y,p.x,p.y,false,direction,true),triangle);
      assert.ok(game.dig(x,y,false,direction,true));
      for(const tile of triangle) assert.equal(game.cave.solid[tile],Material.Air);
      for(const tile of beyond) assert.equal(game.cave.solid[tile],Material.Clay);
    } finally { game.dispose(); }
  }
});

test('a keyboard diagonal can still clear the two sides of an empty corner', () => {
  const game=gameWithPickaxe();
  try {
    game.cave.solid.fill(Material.Air);
    game.player.setTranslation({x:20.5,y:20.5},true);
    const direction=keyboardAim(1,1,1);
    const sides=[20+21*WIDTH,21+20*WIDTH];
    for(const tile of sides) game.cave.solid[tile]=Material.Clay;
    game.cave.solid[20+22*WIDTH]=Material.Clay;
    game.cave.solid[20+19*WIDTH]=Material.Clay;
    const target=game.digTarget(direction.x,direction.y,false,true);
    assert.deepEqual(target,{x:21,y:21});
    assert.deepEqual(game.cave.digTiles(target.x,target.y,20.5,20.5,false,direction,true),sides);
    assert.ok(game.dig(target.x,target.y,false,direction,true));
    for(const tile of sides) assert.equal(game.cave.solid[tile],Material.Air);
    assert.equal(game.cave.solid[20+22*WIDTH],Material.Clay);
    assert.equal(game.cave.solid[20+19*WIDTH],Material.Clay);
    assert.equal(game.digTarget(direction.x,direction.y,false,true),null);
  } finally { game.dispose(); }
});

test('a keyboard diagonal cuts a bevel that protrudes into an adjacent empty tile', () => {
  for(const side of [-1,1]) for(const vertical of [-1,1]) for(const transpose of [false,true]) {
    const game=gameWithPickaxe();
    try {
      game.cave.solid.fill(Material.Air);
      game.player.setTranslation({x:20.5,y:20.5},true);
      const direction=keyboardAim(side,vertical,side);
      const tile=(u,v)=>20+(transpose ? v : u)*side+(20+(transpose ? u : v)*vertical)*WIDTH;
      const corner=tile(1,1), sideTile=tile(1,0), missing=tile(0,1), bevel=tile(0,2), backing=tile(1,2);
      for(const i of [corner,sideTile,bevel,backing]) game.cave.solid[i]=Material.Clay;
      const [x,y]=[corner%WIDTH,Math.floor(corner/WIDTH)];
      const expected=transpose ? [corner,sideTile,bevel] : [corner,bevel,sideTile];
      assert.equal(game.cave.solid[missing],Material.Air);
      assert.deepEqual(game.cave.digTiles(x,y,20.5,20.5,false,direction,true),expected);
      assert.ok(game.dig(x,y,false,direction,true));
      for(const i of expected) assert.equal(game.cave.solid[i],Material.Air);
      assert.equal(game.cave.solid[backing],Material.Clay);
    } finally { game.dispose(); }
  }
});

test('upward diagonals keep clearing the headroom after the clay bevel breaks', () => {
  for(const side of [-1,1]) {
    const game=gameWithPickaxe();
    try {
      const column=x=>side===1 ? x : WIDTH-1-x;
      const tile=(x,y)=>column(x)+y*WIDTH;
      const p={x:column(38)+.5+side*.17,y:29.8};
      game.player.setTranslation(p,true);
      game.cave.solid.fill(Material.Air);
      const ledge=tile(38,31), roof=tile(39,31), corner=tile(39,30), wall=tile(39,29);
      game.cave.solid[ledge]=Material.Clay;
      game.cave.solid[roof]=game.cave.solid[corner]=game.cave.solid[wall]=Material.Stone;
      const direction=keyboardAim(side,1,side);
      const target=game.digTarget(direction.x,direction.y,false,true);
      assert.deepEqual(target,{x:column(39),y:30});
      assert.deepEqual(game.diagonalDigHits(target.x,target.y,direction).map(hit=>hit.tile),[ledge,roof,corner]);
      assert.ok(game.dig(target.x,target.y,false,direction,true));
      assert.equal(game.cave.solid[ledge],Material.Air);
      assert.deepEqual(game.diagonalDigHits(target.x,target.y,direction).map(hit=>hit.tile),[roof,corner]);
      game.digCooldown=0;
      assert.ok(game.dig(target.x,target.y,false,direction,true));
      assert.equal(game.cave.solid[roof],Material.Air);
      assert.equal(game.cave.solid[corner],Material.Air);
      assert.equal(game.cave.solid[wall],Material.Stone);
    } finally { game.dispose(); }
  }
});

test('a straight up or down pickaxe swing hits only the first tile', () => {
  for(const vertical of [-1,1]) {
    const game=gameWithPickaxe();
    try {
      game.cave.solid.fill(Material.Air);
      game.player.setTranslation({x:20.5,y:20.5},true);
      const direction=keyboardAim(0,vertical,1);
      const x=20,y=20+vertical,i=x+y*WIDTH;
      game.cave.solid[i-WIDTH]=game.cave.solid[i]=game.cave.solid[i+WIDTH]=Material.Clay;
      game.cave.solid[i-1]=game.cave.solid[i+1]=Material.Clay;
      // Keep the miner's own tile open on the approach to the target.
      game.cave.solid[20+20*WIDTH]=Material.Air;
      assert.deepEqual(game.digTarget(direction.x,direction.y,false,true),{x,y});
      assert.ok(game.dig(x,y,false,direction));
      assert.equal(game.cave.solid[i],Material.Air);
      assert.equal(game.cave.solid[i+vertical*WIDTH],Material.Clay);
      assert.equal(game.cave.solid[i-1],Material.Clay);
      assert.equal(game.cave.solid[i+1],Material.Clay);
      assert.equal(game.cave.mined,1);
    } finally { game.dispose(); }
  }
});

test('additional tiles in a pickaxe swing must also be reachable and mineable', () => {
  const cave=new Cave();
  cave.solid.fill(Material.Air);
  const x=21,y=21,i=x+y*WIDTH;
  const direction={x:1,y:1};
  cave.solid[i]=cave.solid[i+1]=cave.solid[i+1+WIDTH]=Material.Clay;
  assert.ok(cave.dig(x,y,20.5,20.5,false,direction));
  assert.equal(cave.solid[i],Material.Air);
  assert.equal(cave.solid[i+1],Material.Clay);
  assert.equal(cave.solid[i+1+WIDTH],Material.Clay);

  cave.solid[i]=Material.Clay;
  cave.solid[i-WIDTH]=cave.solid[i-1]=Material.Bedrock;
  assert.ok(cave.dig(x,y,20.5,20.5,false,direction));
  assert.equal(cave.solid[i],Material.Air);
  assert.equal(cave.solid[i-WIDTH],Material.Bedrock);
  assert.equal(cave.solid[i-1],Material.Bedrock);
});

test('releasing Up makes a keyboard dig choose the wall at player height', () => {
  const game=new Game();
  try {
    game.cave.solid.fill(Material.Air);
    game.player.setTranslation({x:20.5,y:20.8},true);
    game.cave.solid[19+21*WIDTH]=Material.Clay;
    game.cave.solid[19+20*WIDTH]=Material.Stone;
    const diagonal=keyboardAim(-1,1,-1);
    assert.deepEqual(game.digTarget(diagonal.x,diagonal.y,false,true),{x:19,y:21});
    const left=keyboardAim(-1,0,-1);
    assert.deepEqual(game.digTarget(left.x,left.y,false,true),{x:19,y:20});
    game.cave.solid[19+20*WIDTH]=Material.Air;
    assert.equal(game.digTarget(left.x,left.y,false,true),null);
  } finally { game.dispose(); }
});

test('foot probes sample the cave slope under each sole and miss beyond a ledge', () => {
  const game=new Game();
  try {
    for(let x=43;x<=50;x++) for(let y=37;y<=44;y++) {
      const floor=x>=47 ? 41 : 40;
      game.cave.change(x,y,x<50 && y<floor ? Material.Stone : Material.Air);
    }
    game.step(0);
    const lower=game.footGround(46.75,40.5),upper=game.footGround(47.25,40.5);
    assert.ok(lower && upper);
    assert.ok(Math.abs(upper.y-lower.y-.5)<.001);
    assert.ok(Math.abs(lower.angle-Math.PI/4)<.001);
    assert.ok(Math.abs(upper.angle-lower.angle)<.001);
    assert.equal(game.footGround(50.5,41),null);
  } finally { game.dispose(); }
});

test('releasing movement skids farther at running speed and stops without drifting', () => {
  const game=new Game();
  try {
    for(let x=42;x<=53;x++) for(let y=37;y<=44;y++) {
      game.cave.change(x,y,y<40 ? Material.Stone : Material.Air);
    }
    const resetPosition=()=>{
      game.player.setTranslation({x:47.5,y:40.8},true);
      game.player.setLinvel({x:0,y:0},true);
      for(let i=0;i<20;i++) game.step(0);
      assert.ok(game.grounded);
    };
    const skidDistance=(direction,steps)=>{
      resetPosition();
      for(let i=0;i<steps;i++) game.step(direction);
      const start=game.player.translation().x;
      game.step(0);
      assert.equal(Math.sign(game.slideSpeed),direction);
      for(let i=0;i<16;i++) game.step(0);
      assert.equal(game.slideSpeed,0);
      const stop=game.player.translation().x;
      for(let i=0;i<20;i++) game.step(0);
      assert.ok(Math.abs(game.player.translation().x-stop)<.001);
      return (stop-start)*direction;
    };
    const slow=skidDistance(-1,2),fast=skidDistance(1,20);
    assert.ok(slow>0 && slow<.12);
    assert.ok(fast>.35 && fast<.55);

    resetPosition();
    for(let i=0;i<20;i++) game.step(1);
    game.jump();
    game.step(0);
    assert.ok(game.player.linvel().y>0);
    assert.equal(game.slideSpeed,0);
  } finally { game.dispose(); }
});

test('the miner stays grounded at a slope edge while resting or pushing uphill into a wall', () => {
  const game=new Game();
  try {
    for(let x=34;x<=42;x++) for(let y=26;y<=35;y++) {
      const ledge=x>=38 || (x===37 && y===28);
      game.cave.change(x,y,ledge ? Material.Stone : Material.Air);
    }
    game.player.setTranslation({x:37.681,y:30.17},true);
    for(let i=0;i<20;i++) game.step(0);
    for(const axis of [0,1,0]) {
      const start=game.player.translation();
      for(let i=0;i<70;i++) {
        game.step(axis);
        assert.ok(game.grounded);
        assert.ok(Math.abs(game.player.translation().y-start.y)<.06);
      }
    }
  } finally { game.dispose(); }
});

test('the miner runs up the starter slope, jumps the gap and excavates a tunnel across a chunk seam', () => {
  const game = new Game();
  try {
    for (let i=0;i<50;i++) game.step(0);
    const base = game.player.translation().y;
    assert.ok(game.grounded);
    const floor=game.digTarget(0,-1);
    assert.ok(floor);
    assert.equal(game.dig(floor.x,floor.y),false);
    for (let i=0;i<22;i++) game.step(1);
    assert.ok(game.player.translation().y > base+1);
    assert.ok(game.grounded && Math.abs(game.player.linvel().y)<1);
    game.jump();
    for(let i=0;i<60;i++) game.step(1);
    assert.ok(game.owned.has('pickaxe'));
    const original = game.cave.solid.slice();
    let reachedExcavation = false;
    for (let i=0;i<550;i++) {
      const tile = game.digTarget(1,0,false,true);
      if(tile) game.dig(tile.x,tile.y,false,{x:1,y:0});
      game.step(1);
      const p=game.player.translation(), cell=Math.floor(p.x)+Math.floor(p.y)*WIDTH;
      if (p.x>64 && original[cell] && !game.cave.solid[cell]) reachedExcavation = true;
    }
    assert.ok(reachedExcavation);
    assert.ok(game.cave.mined>=5);
    assert.equal(game.respawns,0);
    assert.ok(game.player.translation().y > SHELF-10);
  } finally { game.dispose(); }
});

test('snow slows walking, and ice and gravel keep different amounts of momentum', () => {
  function run(material) {
    const solid=new Uint8Array(WIDTH*HEIGHT);
    solid.fill(material,0,10*WIDTH);
    const layout={solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)};
    const game=new Game(undefined,{layout,spawn:{x:12.5,y:10.81},pickups:[],crates:[],startingGear:[]});
    try {
      for(let i=0;i<60;i++) game.step(1);
      assert.equal(game.groundMaterial,material);
      const speed=game.player.linvel().x,start=game.player.translation().x;
      for(let i=0;i<30;i++) game.step(0);
      return {speed,skid:game.player.translation().x-start};
    } finally { game.dispose(); }
  }
  const stone=run(Material.Stone),snow=run(Material.Snow),gravel=run(Material.Gravel),ice=run(Material.Ice);
  assert.ok(snow.speed<stone.speed*.7);
  assert.ok(gravel.skid>stone.skid*2);
  assert.ok(ice.skid>gravel.skid*1.5);
});

test('the sandbox materials can be reached from spawn and the swamp can be swum across', () => {
  const game=new Game();
  try {
    const ground=new Set();
    let reachedSwamp=false;
    for(let i=0;i<380 && game.player.translation().x<58;i++) {
      game.step(1,{swim:reachedSwamp,stroke:reachedSwamp});
      const p=game.player.translation();
      ground.add(game.groundMaterial);
      if(game.inWater && game.cave.swampAt(p.x,p.y-.35)>.9) reachedSwamp=true;
    }
    for(const material of [Material.Snow,Material.Ice,Material.Gravel,Material.Wood]) assert.ok(ground.has(material));
    assert.ok(reachedSwamp);
    assert.ok(game.player.translation().x>=58 && game.respawns===0);
  } finally { game.dispose(); }
});

test('every solid has a tool or obstruction thought from above and below, even without gear',()=>{
  const answers={
    Bedrock:'bedrock',Clay:'shovel',Obsidian:'pickaxe',Stone:'pickaxe',Grass:'shovel',
    Dirt:'shovel',Sand:'shovel',Snow:'shovel',Foundation:'pickaxe',Ice:'pickaxe',
    Wood:'pickaxe',Gravel:'shovel',Tungsten:'drill',Crystal:'pickaxe',OilShale:'pickaxe',
    Glass:'pickaxe',Granite:'steel',DenseObsidian:'diamond',Starstone:'plasma',Uraninite:'pickaxe',Blaststone:'pickaxe'
  };
  const solid=new Uint8Array(WIDTH*HEIGHT),p={x:20.5,y:20.8};
  solid.fill(Material.Stone,19*WIDTH,20*WIDTH);
  solid.fill(Material.Stone,21*WIDTH,22*WIDTH);
  const game=new Game(5,{layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:p,pickups:[],crates:[],startingGear:[]});
  try{
    for(const [name,material] of Object.entries(Material)){
      if(material===Material.Air)continue;
      assert.ok(answers[name],name);
      for(const y of [-1,1]){
        const direction={x:0,y},tile={x:20,y:20+y};
        game.cave.solid[tile.x+tile.y*WIDTH]=material;
        for(const keyboard of [true,false]){
          const hints=new DigHints(),hit={tile,material,x:p.x,y:tile.y+.5};
          const tool=['Sand','Snow'].includes(name)?'shovel':'hands';
          for(const t of [0,.5])hints.blocked(game,tool,{keyboard,direction},hit,t);
          assert.equal(hints.current(p,.5),game.cave.mineable(tile.x+tile.y*WIDTH,tool)?undefined:answers[name],name);
        }
      }
    }
  }finally{game.dispose();}
});

test('blocked drills explain the missing tier and protected tiles without suggesting unusable tools',()=>{
  const solid=new Uint8Array(WIDTH*HEIGHT),spawn={x:20.5,y:20.81};
  const i=21+20*WIDTH,reinforced=new Map(),miningGear={pickLevel:0,drillLevel:0};
  solid.fill(Material.Stone,0,20*WIDTH);
  solid[i]=solid[i+WIDTH]=Material.DenseObsidian;
  const game=new Game(5,{layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length),reinforced,miningGear},
    spawn,pickups:[],crates:[],startingGear:['drill']});
  const aim={keyboard:true,direction:{x:1,y:0}},hints=new DigHints();
  function use(){
    game.step(0,{drill:true,drillAim:aim.direction});
    assert.ok(game.drillImpact?.tile);
    hints.blocked(game,'drill',aim,game.drillImpact,0);
    return hints.current(game.player.translation(),0);
  }
  try{
    game.step(0);
    assert.equal(use(),'diamond');
    miningGear.drillLevel=1;
    assert.equal(use(),'diamond');
    reinforced.set(i,Material.DenseObsidian);
    assert.equal(use(),'reinforced');
    reinforced.clear();
    miningGear.drillLevel=2;
    assert.equal(use(),undefined);
    assert.equal(game.cave.solid[i],Material.Air);
  }finally{game.dispose();}
});
