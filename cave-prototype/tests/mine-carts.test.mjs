import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,counter,mineWidth as w,mineHeight} from '../src/goldshaft.ts';
import {railY,grade,airborne,lip,wrecked,stoppedAtBreak} from '../src/mine-carts.ts';
import {Game} from '../src/game.ts';
await RAPIER.init();

test('seeded rails vary in span, slope and starting end and have room for a rider',()=>{
  const lengths=new Set(),directions=new Set(),ends=new Set();
  for(let seed=0;seed<16;seed++)for(const offset of [0,128,384,640,1024,1216,1600]){
    const mine=new Goldshaft(seed);
    mine.offset=offset;
    const {layout}=mine.level();
    const {tracks}=mine.carts;
    assert.equal(new Set(tracks.map(c=>c.id)).size,tracks.length);
    for(const c of tracks){
      lengths.add(c.right-c.left);
      directions.add(Math.sign(c.rise));
      ends.add(c.x===c.left);
      if(c.floor<5 || c.floor>mineHeight-9)continue;
      for(const x of [c.left-1,c.left,c.right,c.right+1]){
        assert.ok(layout.solid[Math.floor(x)+(c.floor-1)*w],'floating buffer on '+c.id);
      }
      for(let x=c.left;x<=c.right;x+=.25){
        if(!c.gaps.length)assert.ok(railY(c,x)-c.floor<=1);
        const top=Math.floor(railY(c,x)+1.85);
        for(let y=Math.floor(railY(c,x)+.22);y<=top;y++)
          assert.equal(layout.solid[Math.floor(x)+y*w],0,'seed '+seed+' rail '+c.id+' at '+x);
      }
    }
    const snapshot=structuredClone(tracks);
    mine.level();
    assert.deepEqual(mine.carts.tracks,snapshot);
  }
  assert.ok(lengths.size>=12);
  assert.equal(directions.size,2);
  assert.equal(ends.size,2);
});

function visit(t,depth=173,behind=0){
  const mine=new Goldshaft(1479);
  mine.offset=depth<=97 ? 0 : depth===123 ? 64 : 128;
  // Test the short ore run after its guard has been cleared.
  if(depth===123)mine.cleared.add('79/123');
  const level=mine.level();
  const cart=mine.carts.tracks.find(c=>mine.surface-c.floor===depth);
  const dir=cart.x===cart.left?1:-1;
  level.spawn={x:cart.x-dir*behind,y:cart.floor+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  for(let i=0;i<5;i++)game.step(0);
  return {mine,game,cart,dir};
}

// Timber drift, Drowned Arch, a plain side gallery and both ruins tracks.
for(const depth of [32,74,123,163,173])test('ride to both stops and get out at '+depth+' m',t=>{
  const {game,mine,cart,dir}=visit(t,depth);
  assert.ok(mine.carts.use(game));
  const fuel=game.fuel;
  for(const direction of [dir,-dir]){
    for(let i=0;i<220;i++)game.step(direction);
    const p=game.player.translation();
    assert.equal(cart.x,direction>0?cart.right:cart.left);
    assert.equal(cart.speed,0);
    assert.ok(Math.abs(p.x-cart.x)<.01 && Math.abs(p.y-railY(cart,cart.x)-1.03)<.02);
    assert.equal(mine.carts.riding,cart);
    assert.equal(game.fuel,fuel);
  }
  assert.ok(mine.carts.use(game));
  assert.equal(mine.carts.riding,undefined);
  for(let i=0;i<35;i++)game.step(0);
  assert.ok(game.grounded && game.hearts===game.maxHearts);
});

test('walk into a cart to push it, board, coast and jump clear with momentum',t=>{
  const {game,mine,cart,dir}=visit(t,173,2);
  const home=cart.x;
  assert.ok(!mine.carts.use(game));
  for(let i=0;i<45;i++)game.step(dir);
  assert.ok((cart.x-home)*dir>2 && !mine.carts.riding);
  assert.ok(mine.carts.use(game));
  for(let i=0;i<30;i++)game.step(dir);
  const before=cart.speed;
  game.step(0);
  assert.ok(cart.speed*dir>7 && Math.abs(cart.speed)<Math.abs(before));
  game.jump();
  game.step(dir);
  assert.equal(mine.carts.riding,undefined);
  assert.ok(game.player.linvel().y>7 && game.player.linvel().x*dir>7);
});

test('haul road links the stairs, gaining speed downhill and clearing both drops each way',t=>{
  const {game,mine,cart,dir}=visit(t,97);
  assert.ok(cart.right-cart.left>100);
  assert.equal(cart.gaps.length,2);
  assert.ok(mine.carts.use(game));
  for(const direction of [dir,-dir]){
    let jumps=0,downhill=0,uphill=0,peak=0;
    const goal=direction>0?cart.right:cart.left;
    for(let i=0;i<1300 && cart.x!==goal;i++){
      const jumped=airborne(cart);
      game.step(direction);
      if(!jumped && airborne(cart))jumps++;
      const slope=direction*grade(cart,cart.x);
      if(slope<-.45)downhill=Math.max(downhill,Math.abs(cart.speed));
      if(slope>.45)uphill++;
      peak=Math.max(peak,railY(cart,cart.x)-cart.floor);
      assert.equal(mine.carts.riding?.id,cart.id);
      assert.ok(Math.abs(game.player.translation().x-cart.x)<.05);
    }
    assert.ok(peak>3 && downhill>12 && uphill>0);
    assert.equal(jumps,2);
    assert.equal(cart.x,goal);
    assert.equal(game.hearts,game.maxHearts);
  }
});

test('a slow cart stops before the gap, can retry and resumes a saved jump',t=>{
  const {game,mine,cart,dir}=visit(t,97);
  const gap=dir>0?Math.min(...cart.gaps):Math.max(...cart.gaps);
  cart.x=cart.previous=gap-dir*(lip+.25);
  game.player.setTranslation({x:cart.x,y:railY(cart,cart.x)+1.03},true);
  assert.ok(mine.carts.use(game));
  for(let i=0;i<45;i++)game.step(dir);
  assert.equal(cart.x,gap-dir*lip);
  assert.equal(cart.speed,0);
  for(let i=0;i<38;i++)game.step(-dir);
  for(let i=0;i<140 && !airborne(cart);i++)game.step(dir);
  assert.ok(airborne(cart));
  const saved=structuredClone(mine.save(game));
  const loaded=new Goldshaft(mine.seed,saved);
  const resumed=new Game(mine.seed,loaded.level(saved));
  t.after(()=>resumed.dispose());
  const flying=loaded.carts.riding;
  assert.equal(flying.speed,cart.speed);
  for(let i=0;i<60 && airborne(flying);i++)resumed.step(-dir);
  assert.ok((flying.x-gap)*dir>=lip);
  assert.equal(loaded.carts.save().flights.length,0);
});

test('pre-rail saves keep their explored gallery floors and get new haul roads deeper down',t=>{
  const {game,mine}=visit(t,97);
  const old={...mine.save(game),railsFrom:undefined,best:110};
  const loaded=new Goldshaft(mine.seed,old);
  loaded.level(old);
  assert.equal(loaded.faults.find(f=>f.d===67).railway,false);
  assert.ok(loaded.railsFrom>110);
  for(let offset=128;offset<=1024;offset+=128){
    loaded.offset=offset;
    loaded.level();
    if(loaded.carts.tracks.some(c=>c.gaps.length))return;
  }
  assert.fail('new galleries should still generate railways');
});

test('three missing supports hold, the fourth breaks the rail and drops its rider',t=>{
  const {game,mine,cart}=visit(t,32);
  const col=Math.floor(cart.left),floor=cart.floor;
  assert.ok(mine.carts.use(game));
  // A blast high above the clay cuts just the three uppermost tiles.
  game.cave.blast(cart.left,floor+1.6);
  assert.equal(cart.unsupported.size,3);
  assert.equal(cart.broken.size,0);
  for(let i=0;i<60;i++)game.step(1);
  for(let i=0;i<60;i++)game.step(-1);
  assert.equal(cart.x,cart.left);
  assert.equal(mine.carts.riding,cart);
  game.cave.blast(cart.left+1,floor+1.6);
  assert.equal(cart.broken.size,4);
  assert.ok(cart.broken.has(col) && wrecked(cart));
  assert.equal(mine.carts.riding,undefined);
  assert.ok(!mine.carts.use(game));
  for(let i=0;i<24;i++)game.step(0);
  assert.ok(game.player.translation().y<floor+.81);
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  loaded.level(save);
  const restored=loaded.carts.tracks.find(c=>c.id===cart.id);
  assert.deepEqual(restored.broken,cart.broken);
  assert.ok(wrecked(restored));
});

test('a break ahead stops a cart from either side and leaves room to reverse',t=>{
  for(const fromRight of [false,true]){
    const {game,mine,cart}=visit(t,173);
    const mid=(cart.left+cart.right)/2;
    assert.ok(mine.carts.use(game));
    if(fromRight)for(let i=0;i<220;i++)game.step(1);
    const home=cart.x,dir=fromRight?-1:1;
    game.cave.blast(mid,cart.floor+.2);
    assert.ok(cart.broken.size>=4);
    for(let i=0;i<200;i++)game.step(dir);
    assert.ok((cart.x-home)*dir>3 && (mid-cart.x)*dir>2);
    assert.equal(cart.speed,0);
    assert.ok(stoppedAtBreak(cart));
    assert.equal(mine.carts.riding,cart);
    for(let i=0;i<200;i++)game.step(-dir);
    assert.equal(cart.x,home);
    mine.carts.release();
    const offset=mine.offset;
    mine.shift(game.cave,offset+512);
    mine.shift(game.cave,offset);
    assert.deepEqual(mine.carts.tracks.find(c=>c.id===cart.id).broken,cart.broken);
  }
});

test('destroying the landing mid-jump releases the rider when the cart reaches it',t=>{
  const {game,mine,cart,dir}=visit(t,97);
  assert.ok(mine.carts.use(game));
  for(let i=0;i<600 && !airborne(cart);i++)game.step(dir);
  assert.ok(airborne(cart));
  const gap=cart.gaps.find(g=>Math.abs(g-cart.x)<lip);
  game.cave.blast(gap+dir*4.5,cart.floor+.15);
  assert.ok(mine.carts.riding);
  for(let i=0;i<60 && airborne(cart);i++)game.step(dir);
  assert.ok(wrecked(cart));
  assert.equal(mine.carts.riding,undefined);
  assert.equal(mine.carts.save().flights.length,0);
});

test('parked carts persist through unloading and a mounted save resumes on the same rail',t=>{
  const {game,mine,cart,dir}=visit(t);
  mine.carts.use(game);
  for(let i=0;i<42;i++)game.step(dir);
  const saved=structuredClone(mine.save(game));
  const loaded=new Goldshaft(1479,saved);
  const resumed=new Game(1479,loaded.level(saved));
  t.after(()=>resumed.dispose());
  assert.equal(loaded.carts.riding.id,cart.id);
  assert.equal(loaded.carts.riding.x,cart.x);
  resumed.step(0);
  assert.ok(Math.abs(resumed.player.translation().x-cart.x)<.01);
  resumed.step(0,{jet:true});
  assert.ok(!loaded.carts.riding && resumed.jetting);
  mine.carts.release();
  const offset=mine.offset;
  mine.shift(game.cave,offset+512);
  assert.ok(!mine.carts.tracks.some(c=>c.id===cart.id));
  mine.shift(game.cave,offset);
  assert.equal(mine.carts.tracks.find(c=>c.id===cart.id).x,cart.x);
});

test('repair a collapse from either side and ride across the open hole after reloading',t=>{
  for(const dir of [1,-1]){
    const {mine,game,cart}=visit(t,173);
    mine.gold=35;
    assert.ok(mine.carts.use(game));
    if(dir<0)for(let i=0;i<220;i++)game.step(1);
    const mid=(cart.left+cart.right)/2;
    game.cave.blast(mid,cart.floor+.2);
    assert.ok(!mine.carts.quotes(game).some(o=>o.label.startsWith('Repair')));
    for(let i=0;i<200;i++)game.step(dir);
    const [repair]=mine.carts.quotes(game);
    assert.equal(repair.price,cart.broken.size);
    assert.ok(mine.carts.construct(game,repair));
    assert.equal(mine.gold,35-repair.price);
    assert.ok(!mine.carts.construct(game,repair));
    assert.equal(cart.broken.size,0);
    const save=mine.save(game);
    const loaded=new Goldshaft(mine.seed,save,mine.cuts);
    const resumed=new Game(mine.seed,loaded.level(save));
    t.after(()=>resumed.dispose());
    const fixed=loaded.carts.riding;
    assert.equal(fixed.bridges.size,repair.price);
    assert.equal(fixed.broken.size,0);
    assert.equal(resumed.cave.solid[Math.floor(mid)+(fixed.floor-1)*w],0);
    for(let i=0;i<200;i++)resumed.step(dir);
    assert.equal(loaded.carts.riding,fixed);
    assert.equal(fixed.x,dir>0?fixed.right:fixed.left);
  }
});

test('a destroyed cart comes back with the rail beneath it',t=>{
  const {mine,game,cart}=visit(t,32);
  game.cave.blast(cart.left,cart.floor+1.6);
  game.cave.blast(cart.left+1,cart.floor+1.6);
  assert.ok(wrecked(cart));
  const [repair]=mine.carts.quotes(game);
  assert.match(repair.label,/cart/);
  mine.gold=repair.price;
  assert.ok(mine.carts.construct(game,repair));
  assert.ok(!wrecked(cart) && mine.carts.use(game));
  for(let i=0;i<100;i++)game.step(1);
  assert.equal(cart.x,cart.right);
});

test('extend a generated line without shifting its curves or changing its starting stop on reload',t=>{
  const {mine,game,cart}=visit(t,173);
  const before=cart.profile.slice(),home=cart.x;
  const [extend]=mine.carts.quotes(game);
  assert.match(extend.label,/Extend left/);
  mine.gold=extend.price;
  assert.ok(mine.carts.construct(game,extend));
  assert.ok(mine.carts.use(game));
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  const resumed=new Game(mine.seed,loaded.level(save));
  t.after(()=>resumed.dispose());
  const line=loaded.carts.riding;
  assert.equal(line.x,home);
  assert.deepEqual(line.profile.slice(extend.price*4),before);
  for(let i=0;i<70;i++)resumed.step(-1);
  assert.equal(line.x,home-extend.price);
  assert.ok(Math.abs(resumed.player.translation().x-line.x)<.05);
});

test('only seeing track unlocks rail supplies, even without buying the map',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const cart=mine.carts.tracks.find(c=>mine.surface-c.floor===32);
  const railStalls=counter.filter(s=>s.kind==='cart' || s.kind==='rails');
  game.owned.add('pickaxe');
  mine.best=150;
  mine.survey(game.cave,mine.home());
  assert.equal(mine.carts.discovered,false);
  for(const s of railStalls)assert.equal(mine.stall(game,{...mine.home(),x:s.x}),undefined);
  mine.survey(game.cave,{x:cart.x,y:cart.floor+.81});
  assert.equal(mine.hasMap,false);
  assert.ok(mine.carts.discovered);
  for(const s of railStalls)assert.equal(mine.stall(game,{...mine.home(),x:s.x}),s);
  const save=mine.save(game);
  assert.ok(new Goldshaft(mine.seed,save).carts.discovered);
  delete save.carts.discovered;
  const old=new Goldshaft(mine.seed,save,new Map(),mine.chart);
  old.level(save);
  assert.ok(old.carts.discovered);
  save.carts.rails=2;
  assert.ok(new Goldshaft(mine.seed,save).carts.discovered);
});

test('surface supplies survive reload, pay for a new line and leave unused rails for extensions',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  function visitStall(kind){
    const {x}=counter.find(s=>s.kind===kind);
    game.player.setTranslation({x,y:mine.surface+.81},true);
    for(let i=0;i<5;i++)game.step(0);
    assert.equal(mine.stall(game)?.kind,kind);
  }
  mine.gold=26;
  const cart=mine.carts.tracks[0];
  mine.survey(game.cave,{x:cart.x,y:cart.floor+.81});
  game.owned.add('pickaxe');
  visitStall('cart');
  assert.ok(mine.buy(game));
  assert.ok(mine.buy(game));
  visitStall('rails');
  assert.ok(mine.buy(game));
  assert.ok(mine.buy(game));
  assert.ok(!mine.buy(game));
  assert.equal(mine.gold,0);
  const save=mine.save(game);
  const restored=new Goldshaft(mine.seed,save),level=restored.level(save);
  level.spawn={x:119.5,y:restored.surface-39+.81};
  const resumed=new Game(restored.seed,level);
  t.after(()=>resumed.dispose());
  for(let i=0;i<5;i++)resumed.step(0);
  const carts=restored.carts;
  assert.equal(carts.railStock,20);
  assert.equal(carts.cartStock,2);
  const [build]=carts.quotes(resumed);
  assert.equal(build.price,0);
  assert.ok(carts.construct(resumed,build));
  assert.equal(carts.railStock,3);
  assert.equal(carts.cartStock,1);
  assert.ok(carts.use(resumed));
  const [extend]=carts.quotes(resumed);
  assert.equal(extend.price,1);
  assert.ok(!carts.construct(resumed,extend));
  assert.equal(carts.railStock,3);
  restored.gold=1;
  assert.ok(carts.construct(resumed,extend));
  assert.equal(restored.gold,0);
  assert.equal(carts.railStock,0);
  assert.equal(carts.cartStock,1);
});

test('repairing collapsed rails uses packed track and salvages the original cart',t=>{
  const {mine,game,cart}=visit(t,32);
  game.cave.blast(cart.left,cart.floor+1.6);
  game.cave.blast(cart.left+1,cart.floor+1.6);
  const [old]=mine.carts.quotes(game);
  mine.carts.cartStock=1;
  mine.carts.railStock=10;
  mine.gold=50;
  assert.ok(!mine.carts.construct(game,old));
  const [repair]=mine.carts.quotes(game);
  assert.ok(mine.carts.construct(game,repair));
  assert.equal(mine.gold,50);
  assert.equal(mine.carts.railStock,10-old.price);
  assert.equal(mine.carts.cartStock,1);
  assert.ok(mine.carts.use(game));
});

test('construction rechecks the quote if floor, headroom or water changes',t=>{
  const mine=new Goldshaft(1479),level=mine.level();
  const floor=mine.surface-39;
  level.spawn={x:119.5,y:floor+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  for(let i=0;i<5;i++)game.step(0);
  const [build]=mine.carts.quotes(game);
  const i=floor*w+124;
  mine.gold=80;
  for(const [cells,index,value] of [[game.cave.solid,i-w,0],[game.cave.solid,i+2*w,1],
    [game.cave.water,i,1],[game.cave.lava,i,1]]){
    const previous=cells[index];
    cells[index]=value;
    assert.ok(!mine.carts.construct(game,build));
    assert.equal(mine.gold,80);
    cells[index]=previous;
  }
});

test('build, ride, extend and reload a new rail line facing either way',t=>{
  for(const dir of [-1,1]){
    const mine=new Goldshaft(1479),level=mine.level();
    const floor=mine.surface-39;
    level.spawn={x:dir>0?119.5:131.5,y:floor+.81};
    const game=new Game(mine.seed,level);
    t.after(()=>game.dispose());
    for(let i=0;i<5;i++)game.step(0);
    const [build]=mine.carts.quotes(game);
    assert.match(build.label,dir>0?/Build right/:/Build left/);
    assert.equal(build.price,23);
    assert.ok(!mine.carts.construct(game,build));
    mine.gold=60;
    assert.ok(mine.carts.construct(game,build));
    assert.equal(mine.gold,37);
    assert.ok(!mine.carts.construct(game,build));
    assert.ok(mine.carts.use(game));
    const cart=mine.carts.riding;
    const [extend]=mine.carts.quotes(game);
    assert.equal(extend.price,4);
    assert.ok(mine.carts.construct(game,extend));
    assert.equal(mine.gold,33);
    for(const axis of [dir,-dir]){
      for(let i=0;i<155;i++)game.step(axis);
      assert.equal(cart.x,axis>0?134.5:116.5);
      assert.equal(mine.carts.riding,cart);
    }
    const save=mine.save(game);
    const loaded=new Goldshaft(mine.seed,save,mine.cuts);
    loaded.level(save);
    assert.equal(loaded.carts.riding.x,cart.x);
    assert.deepEqual(loaded.carts.riding.profile,cart.profile);
    mine.carts.release();
    mine.shift(game.cave,512);
    assert.ok(!mine.carts.tracks.some(c=>c.id===cart.id));
    mine.shift(game.cave,0);
    assert.equal(mine.carts.tracks.find(c=>c.id===cart.id).x,cart.x);
  }
});
