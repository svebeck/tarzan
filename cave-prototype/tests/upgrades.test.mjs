import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game, DEATH_TICKS, DRILL_COOLDOWN_SECONDS, STEP } from '../src/game.ts';
import { SHELF, WIDTH, Material } from '../src/cave.ts';
import { FUEL_SECONDS } from '../src/upgrades.ts';

await RAPIER.init();

function moveTo(game,x,y) {
  game.player.setTranslation({x,y},true);
  game.player.setLinvel({x:0,y:0},true);
}
function ticks(game,count,axis=0,input={}) {
  for(let i=0;i<count;i++) game.step(axis,input);
}
function collect(game,kind) {
  const pickup=game.pickups.find(p=>p.kind===kind);
  moveTo(game,pickup.x,pickup.y);
  game.step(0);
  assert.ok(game.owned.has(kind));
}

test('upgrades require contact and return to their ledges on death before a checkpoint', () => {
  const game=new Game(324);
  try {
    ticks(game,25,0,{roll:true,jet:true,drill:true});
    assert.equal(game.owned.size,0);
    assert.ok(!game.rolling && !game.jetting && !game.drilling);
    game.useGrapple({x:0,y:1});
    assert.equal(game.grapple.deployed,false);
    for(const pickup of game.pickups) collect(game,pickup.kind);
    game.useGrapple({x:0,y:1});
    assert.ok(game.grapple.deployed);
    game.grapple.release();
    moveTo(game,25,SHELF+.1);
    for(let i=0;i<180 && !game.dead;i++) game.step(0);
    assert.equal(game.deathCause,'lava');
    ticks(game,DEATH_TICKS);
    assert.equal(game.respawns,1);
    assert.equal(game.owned.size,0);
    collect(game,'jet');
    assert.deepEqual([...game.owned],['jet']);
    const fresh=new Game(324);
    try { assert.deepEqual(fresh.pickups,game.pickups); assert.equal(fresh.owned.size,0); }
    finally { fresh.dispose(); }
  } finally { game.dispose(); }
});

test('crouch follows held Down and releasing it waits for headroom to stand', () => {
  const game=new Game();
  try {
    const terrain=[];
    game.physics.forEachCollider(collider=>{if(!collider.parent()) terrain.push(collider);});
    for(const collider of terrain) game.physics.removeCollider(collider,true);
    game.physics.createCollider(RAPIER.ColliderDesc.cuboid(5,.25).setTranslation(15,41.75));
    moveTo(game,15,42.805);
    ticks(game,15);
    assert.ok(game.grounded);
    const floor=game.player.translation().y-game.footOffset;
    ticks(game,3,0,{vertical:-1});
    assert.ok(game.crouching && Math.abs(game.player.translation().y-game.footOffset-floor)<.02);
    game.step(0);
    assert.ok(!game.crouching);
    game.step(0,{vertical:-1});
    assert.ok(game.crouching);

    const roof=game.physics.createCollider(RAPIER.ColliderDesc.cuboid(2,.25).setTranslation(15,43.65));
    game.step(0,{vertical:-1});
    ticks(game,10);
    assert.ok(game.crouching);
    game.physics.removeCollider(roof,true);
    ticks(game,5);
    assert.ok(!game.crouching && !game.rolling);
  } finally { game.dispose(); }
});

test('ordinary one-tile gaps stop a crouched miner and keep Ball tucked until the exit', () => {
  for(const direction of [-1,1]) {
    const game=new Game();
    try {
      const terrain=[];
      game.physics.forEachCollider(c=>{if(!c.parent())terrain.push(c);});
      for(const c of terrain)game.physics.removeCollider(c,true);
      game.physics.createCollider(RAPIER.ColliderDesc.cuboid(8,.5).setTranslation(15,41.5));
      game.physics.createCollider(RAPIER.ColliderDesc.cuboid(2,.5).setTranslation(15,43.5));
      moveTo(game,15-direction*4,42.805);
      ticks(game,12);
      ticks(game,90,direction,{vertical:-1});
      assert.ok(game.crouching && (15-game.player.translation().x)*direction>2);
      game.owned.add('roll');
      game.requestStance('roll');
      for(let i=0;i<60 && (15-game.player.translation().x)*direction>0;i++)game.step(direction);
      assert.ok(game.rolling && Math.abs(15-game.player.translation().x)<.5);
      game.requestStance('stand');
      game.step(direction,{vertical:-1});
      assert.ok(game.rolling);
      for(let i=0;i<60 && game.rolling;i++)game.step(direction);
      assert.ok(!game.rolling && !game.crouching && (game.player.translation().x-15)*direction>2);
    } finally { game.dispose(); }
  }
});

test('ball form requires the upgrade and stays active until standing is requested', () => {
  const game=new Game();
  try {
    moveTo(game,17.5,SHELF+1);
    ticks(game,30);
    game.step(0,{vertical:-1});
    game.requestStance('roll');
    game.step(0,{vertical:-1});
    assert.ok(game.crouching && !game.rolling);

    game.owned.add('roll');
    game.requestStance('roll');
    game.step(0,{vertical:-1});
    ticks(game,20);
    assert.ok(game.rolling);
    game.requestStance('stand');
    ticks(game,5);
    assert.ok(!game.crouching && !game.rolling);
  } finally { game.dispose(); }
});

test('ball form fits both slopes and their flat approaches from standing or crouching',()=>{
  for(const side of [-1,1]) {
    const game=new Game();
    try {
      game.owned.add('roll');
      for(let x=42;x<=52;x++) for(let y=37;y<=44;y++) {
        const floor=side*(x+.5-47)>0 ? 41 : 40;
        game.cave.change(x,y,y<floor ? Material.Stone : Material.Air);
      }
      for(const offset of [0,-.65]) for(const crouch of [false,true]) {
        // At the toe of the bevel only the wider ball reaches the incline.
        const x=47+side*offset;
        moveTo(game,x,offset===0 ? 41.435 : 40.80);
        ticks(game,15);
        assert.ok(game.grounded);
        assert.ok(Math.abs(game.groundSlope-(offset===0 ? side : 0))<.01);
        const standingY=game.player.translation().y;
        if(crouch) {
          game.step(0,{vertical:-1});
          assert.ok(game.crouching);
        }
        game.requestStance('roll');
        game.step(0,crouch ? {vertical:-1} : {});
        assert.ok(game.rolling && game.grounded,'transform on the first tick');
        const p=game.player.translation();
        assert.ok(Math.abs(p.x-x)<.01);
        assert.ok(Math.abs((p.y-40.5-side*(p.x-47))/Math.SQRT2-game.footOffset)<.02);
        game.requestStance('stand');
        game.step(0);
        assert.ok(!game.rolling && !game.crouching && game.grounded);
        assert.ok(Math.abs(game.player.translation().y-standingY)<.025);
      }
    } finally { game.dispose(); }
  }
});

test('a wall beside the miner still blocks the wider ball',()=>{
  const game=new Game();
  try {
    game.owned.add('roll');
    moveTo(game,17.5,SHELF+1);
    ticks(game,30);
    const p=game.player.translation();
    const wall=game.physics.createCollider(RAPIER.ColliderDesc.cuboid(.25,2).setTranslation(p.x+.62,p.y));
    game.step(0);
    game.requestStance('roll');
    ticks(game,5);
    assert.ok(game.grounded && !game.rolling);
    game.physics.removeCollider(wall,true);
    ticks(game,2);
    assert.ok(game.rolling);
  } finally { game.dispose(); }
});

test('a midair double-tap roll latches without shifting the jump trajectory', () => {
  const game=new Game(),ordinary=new Game();
  try {
    for(const run of [game,ordinary]) {
      run.owned.add('roll');
      moveTo(run,17.5,SHELF+1);
      ticks(run,30);
      run.jump();
      ticks(run,7,1);
      assert.equal(run.grounded,false);
    }
    game.step(1,{vertical:-1,roll:true});
    ordinary.step(1);
    assert.ok(!game.crouching && !game.rolling);

    game.requestStance('roll');
    game.step(1,{vertical:-1});
    ordinary.step(1);
    assert.ok(game.rolling && !game.grounded);
    assert.ok(Math.abs(game.player.translation().y-ordinary.player.translation().y)<.02);
    assert.ok(Math.abs(game.player.linvel().y-ordinary.player.linvel().y)<.02);
    ticks(game,3,1);
    ticks(ordinary,3,1);
    assert.ok(game.rolling);

    game.requestStance('stand');
    game.step(1,{vertical:1});
    ordinary.step(1);
    assert.ok(!game.rolling && !game.crouching && !game.grounded);
    assert.ok(Math.abs(game.player.translation().y-ordinary.player.translation().y)<.02);
  } finally { game.dispose(); ordinary.dispose(); }
});

test('rolling accelerates across obsidian and launches off the ramp without jumping', () => {
  const game=new Game();
  try {
    collect(game,'roll');
    game.cave.dig(15,SHELF,15,SHELF);
    game.cave.dig(14,SHELF,14,SHELF);
    ticks(game,600);
    moveTo(game,18,SHELF+1);
    ticks(game,30);
    let topSpeed=0,flight=0;
    for(let i=0;i<100;i++){
      game.step(1,{roll:true});
      topSpeed=Math.max(topSpeed,game.player.linvel().x);
      if(game.player.translation().x>31 && !game.grounded && game.player.linvel().y>2) flight++;
    }
    assert.ok(game.rolling && topSpeed>14 && flight>15);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('directional spin extends airtime and a stationary jump stays ordinary', () => {
  function airtime(unlock,axis) {
    const game=new Game();
    try {
      if(unlock) collect(game,'spin');
      moveTo(game,17.5,SHELF+1);
      ticks(game,35);
      game.jump();game.step(axis);
      assert.equal(game.spinning,unlock && !!axis);
      let frames=0;
      while(!game.grounded && frames<160){game.step(0);frames++;}
      assert.ok(game.grounded && !game.spinning);
      return frames;
    } finally { game.dispose(); }
  }
  const ordinary=airtime(false,1);
  assert.ok(airtime(true,1)>ordinary*1.35);
  assert.ok(Math.abs(ordinary-airtime(true,0))<3);
});

test('jet fuel powers ascent, cuts thrust when empty, and refills on landing', () => {
  const game=new Game();
  try {
    collect(game,'jet');
    moveTo(game,18,SHELF+1); ticks(game,25);
    ticks(game,60,0,{jet:true});
    assert.ok(game.jetting && game.player.translation().y>SHELF+3);
    ticks(game,128,0,{jet:true});
    assert.equal(game.fuel,0); assert.equal(game.jetting,false);
    ticks(game,120,0,{jet:true});
    assert.ok(game.grounded && game.fuel===0);
    ticks(game,130);
    assert.equal(game.fuel,FUEL_SECONDS);
  } finally {game.dispose();}
});

test('jet thrust cuts out on entry, saves fuel underwater, and resumes after swimming clear', () => {
  const game=new Game();
  try {
    game.owned.add('jet');
    moveTo(game,9.5,SHELF+4.48);
    game.player.setLinvel({x:0,y:-11},true);
    game.step(0,{jet:true});
    assert.ok(game.inWater && !game.jetting);
    const fuel=game.fuel;
    ticks(game,30,0,{jet:true});
    assert.ok(game.inWater && !game.jetting && game.player.linvel().y<0);
    assert.equal(game.fuel,fuel);

    game.step(0,{jet:true,stroke:true});
    assert.equal(game.swimStrokeProgress,0);
    for(let i=0;i<75 && game.inWater;i++) {
      game.step(0,{jet:true,stroke:true});
      assert.equal(game.jetting,false);
      assert.equal(game.fuel,fuel);
    }
    assert.equal(game.inWater,false);
    game.step(0,{jet:true});
    assert.ok(game.jetting && game.fuel<fuel);
  } finally {game.dispose();}
});

test('Gravity Boots do not let the jet pack fire in swamp water', () => {
  const game=new Game();
  try {
    game.owned.add('jet');
    game.owned.add('gravityBoots');
    moveTo(game,53.5,26);
    ticks(game,15,0,{jet:true});
    const p=game.player.translation();
    assert.ok(game.cave.swampAt(p.x,p.y)>.9);
    assert.ok(game.inWater && !game.jetting && !game.swimming);
    assert.equal(game.fuel,FUEL_SECONDS);
  } finally {game.dispose();}
});

test('the drill locks a diagonal line through solid terrain, then re-aims and stops at bedrock', () => {
  const game=new Game();
  try {
    collect(game,'drill');
    moveTo(game,18.5,SHELF+.9); ticks(game,25);
    const start=game.player.translation();
    const revision=game.cave.revision;
    game.step(-1,{drill:true,vertical:-1});
    assert.ok(game.drillImpact);
    for(let i=0;i<42;i++) game.step(1,{drill:true,vertical:1});
    const end=game.player.translation(), dx=end.x-start.x,dy=end.y-start.y;
    assert.ok(dx< -3 && Math.abs(dx-dy)<.2);
    assert.ok(end.x<16 && game.cave.revision>revision);
    game.step(-1,{drill:true,drillRetarget:true});
    assert.deepEqual(game.drillDirection,{x:-1,y:0});
    game.step(0);
    assert.equal(game.drillDirection,null);
    assert.equal(game.drillImpact,null);
    game.step(0,{drill:true,vertical:1});
    assert.deepEqual(game.drillDirection,{x:0,y:1});
    game.step(0);
    ticks(game,240,0,{drill:true,vertical:-1});
    assert.deepEqual(game.drillDirection,{x:0,y:-1});
    assert.ok(game.player.translation().y>1.5 && game.respawns===0);
    assert.equal(game.cave.solid[Math.floor(end.x)+WIDTH],Material.Bedrock);
  } finally {game.dispose();}
});

test('overhead drilling cuts the ceiling without lifting the miner, even after steering from a live bore',()=>{
  for(const aim of [{x:0,y:1},{x:1,y:1},{x:-1,y:1}]){
    const g=new Game();
    try{
      g.owned.add('drill');
      for(let x=28;x<=50;x++)for(let y=36;y<=52;y++)
        g.cave.change(x,y,y<=39 ? Material.Bedrock : y>=42 || x===41 ? Material.Stone : Material.Air);
      moveTo(g,40.5,40.82);ticks(g,6);
      g.step(1,{drill:true,drillAim:{x:1,y:0}});
      assert.ok(g.drilling);
      const mined=g.cave.mined;
      for(let i=0;i<80;i++){
        g.step(0,{drill:true,drillAim:aim});
        assert.ok(g.player.translation().y<41 && !g.jetting);
      }
      assert.ok(g.cave.mined>mined);
      assert.ok(g.grounded);
    }finally{g.dispose();}
  }
});

test('holding the drill up midair cuts a roof and falls back under gravity',()=>{
  const game=new Game();
  try{
    game.owned.add('drill');
    for(let x=36;x<44;x++)for(let y=36;y<=54;y++)
      game.cave.change(x,y,y<=39 ? Material.Bedrock : y>=47 ? Material.Stone : Material.Air);
    moveTo(game,40.5,45.8);
    const mined=game.cave.mined;
    ticks(game,60,0,{drill:true,vertical:1});
    assert.ok(game.cave.mined>mined && game.grounded && game.player.translation().y<41);
  }finally{game.dispose();}
});

test('mouse aim steers a held drill without interrupting its thrust', () => {
  const game=new Game();
  try {
    collect(game,'drill');
    moveTo(game,18.5,SHELF+.9); ticks(game,25);
    game.step(0,{drill:true,drillAim:{x:-1,y:-1}});
    assert.ok(game.drilling && game.drillDirection.y<0);

    game.step(1,{drill:true,vertical:1,drillAim:{x:-1,y:0}});
    assert.deepEqual(game.drillDirection,{x:-1,y:0});
    assert.ok(game.drilling && game.player.linvel().x<0);

    game.step(0,{drill:true});
    assert.deepEqual(game.drillDirection,{x:-1,y:0});
  } finally { game.dispose(); }
});

test('drilling harder materials heats the bit more and the heat fades after cutting', () => {
  const heatAfterCut=[Material.Clay,Material.Stone,Material.Obsidian].map(material=>{
    const game=new Game();
    try {
      game.owned.add('drill');
      game.cave.solid.fill(Material.Air);
      moveTo(game,40.5,40.5);
      game.step(1,{drill:true});
      assert.equal(game.drillHeat,0);

      const tile=41+40*WIDTH;
      game.cave.solid[tile]=material;
      game.step(1,{drill:true});
      assert.equal(game.cave.solid[tile],Material.Air);
      assert.equal(game.drillImpact?.material,material);
      const heat=game.drillHeat;
      assert.ok(heat>0);

      game.step(1,{drill:true});
      assert.ok(game.drillHeat<heat);
      const coastingHeat=game.drillHeat;
      ticks(game,6);
      assert.ok(game.drillHeat>0 && game.drillHeat<coastingHeat);
      return heat;
    } finally { game.dispose(); }
  });
  assert.ok(heatAfterCut[0]<heatAfterCut[1] && heatAfterCut[1]<heatAfterCut[2]);
});

test('a sustained cut through ordinary stone can overheat the drill', () => {
  const game=new Game();
  try {
    game.owned.add('drill');
    for(let x=34;x<=68;x++) for(let y=36;y<=49;y++)
      game.cave.change(x,y,y<40 ? Material.Bedrock : x>=45 && y<=45 ? Material.Stone : Material.Air);
    moveTo(game,43.7,40.8);
    ticks(game,20);

    let warned=false;
    for(let i=0;i<140 && !game.drillCoolingDown;i++) {
      game.step(1,{drill:true});
      warned ||= game.drillHeatFraction>=.78 && game.drillHeatFraction<1;
    }
    assert.ok(warned);
    assert.ok(game.drillCoolingDown && !game.drilling);
    assert.ok(game.cave.mined>5);
  } finally { game.dispose(); }
});

test('a submerged drill keeps cutting obsidian without overheating', () => {
  const game=new Game();
  try {
    game.owned.add('drill');
    for(let x=34;x<=65;x++) for(let y=37;y<=47;y++) {
      const wall=x===34 || x===65 || y<40;
      game.cave.change(x,y,wall ? Material.Bedrock : y===40 ? Material.Obsidian : Material.Air);
      if(!wall && y>=41 && y<=44) game.cave.water[x+y*WIDTH]=1;
    }
    moveTo(game,38.5,41.82);
    for(let i=0;i<80;i++) {
      game.step(1,{drill:true,drillAim:{x:1,y:0}});
      assert.ok(!game.drillCoolingDown);
      assert.equal(game.drillHeat,0);
    }
    assert.ok(game.inWater && game.drilling);
    assert.ok(game.cave.mined>10);
    assert.ok(game.player.translation().x>48);
  } finally { game.dispose(); }
});

test('dipping the bit into water cools an overheated drill even above the waterline', () => {
  const game=new Game();
  try {
    game.owned.add('drill');
    for(let x=38;x<=49;x++) for(let y=38;y<=46;y++) {
      game.cave.change(x,y,x>=41 && y<=42 ? Material.Obsidian : Material.Air);
    }
    const bore={drill:true,drillAim:{x:1,y:0}};
    moveTo(game,40.5,40.5);
    for(let i=0;i<30 && !game.drillCoolingDown;i++) game.step(1,bore);
    assert.equal(game.drillHeat,1);

    for(let x=59;x<=66;x++) for(let y=37;y<=46;y++) {
      const wall=x===59 || x===66 || y<40;
      game.cave.change(x,y,wall ? Material.Bedrock : Material.Air);
      if(!wall && y<42) game.cave.water[x+y*WIDTH]=1;
    }
    const dip={drillAim:{x:0,y:-1}};
    const shortCooldown=Math.floor(DRILL_COOLDOWN_SECONDS/(4*STEP));
    for(let i=0;i<shortCooldown;i++) {
      moveTo(game,62.5,42.44);
      game.step(0,dip);
      assert.ok(!game.inWater);
    }
    assert.ok(!game.drillCoolingDown);
    assert.equal(game.drillHeat,0);

    const tile=63+41*WIDTH;
    game.cave.change(63,41,Material.Obsidian);
    moveTo(game,62.5,42.44);
    game.step(0,{...dip,drill:true});
    assert.equal(game.cave.solid[tile],Material.Air);
    assert.equal(game.drillHeat,0);
  } finally { game.dispose(); }
});

test('an overheated drill stops cutting and resumes after its cooldown even if held', () => {
  const game=new Game();
  try {
    game.owned.add('drill');
    game.cave.solid.fill(Material.Air);
    for(let x=41;x<=49;x++) for(let y=39;y<=42;y++) game.cave.solid[x+y*WIDTH]=Material.Obsidian;
    const bore={drill:true,drillAim:{x:1,y:0}};
    moveTo(game,40.5,40.5);
    for(let i=0;i<30 && !game.drillCoolingDown;i++) game.step(1,bore);
    assert.ok(game.drillCoolingDown && game.drillHeat===1 && !game.drilling);
    assert.equal(game.drillHeatFraction,1);
    assert.ok(game.cave.mined>0);

    const mined=game.cave.mined,tile=41+40*WIDTH;
    game.cave.solid[tile]=Material.Stone;
    const cooldownTicks=Math.round(DRILL_COOLDOWN_SECONDS/STEP);
    for(let i=0;i<cooldownTicks-1;i++) {
      moveTo(game,40.5,40.5);
      game.step(1,bore);
      assert.ok(game.drillCoolingDown && !game.drilling && !game.drillImpact);
      assert.equal(game.drillHeatFraction,(cooldownTicks-i-1)/cooldownTicks);
    }
    assert.equal(game.cave.mined,mined);
    assert.equal(game.cave.solid[tile],Material.Stone);
    assert.ok(game.drillHeat<.02);

    moveTo(game,40.5,40.5);
    game.step(1,bore);
    assert.ok(!game.drillCoolingDown && game.drilling);
    assert.equal(game.cave.solid[tile],Material.Air);
  } finally { game.dispose(); }
});
